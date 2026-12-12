// pnpm smoke <baseUrl> [--token <admin token>] [--read-only] [--no-reset]
// Walks: health, parse the stage brief s01, shortlist, create two offers from the shortlist,
// view, counter, accept, fetch that deal and check its totals, reset, the cmp_demo totals.
// The two offers live in their own campaign (cmp_smoke_*). The reset at the end restores the seed
// with the demo campaign, so cmp_demo is checked on a known state; it needs the admin token when
// the server has one (--token, or the ADMIN_TOKEN variable). --no-reset leaves the store as it is.
// --read-only only reads: health, offers list, the cmp_demo totals.
import {
  AdminResetResponseSchema,
  DealDocumentsSchema,
  HealthSchema,
  MetaSchema,
  OfferSchema,
  OffersResponseSchema,
  ParseResponseSchema,
  ShortlistSchema,
  type CreateOfferRequest,
  type Offer,
  type RosterItem,
} from "../shared/contracts";
import { offerBreakdown, offerTotals } from "../shared/money";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const tokenAt = args.indexOf("--token");
const token = tokenAt >= 0 ? args[tokenAt + 1] : process.env.ADMIN_TOKEN;
const positional = args.filter((arg, i) => !arg.startsWith("--") && (tokenAt < 0 || i !== tokenAt + 1));
const base = (positional[0] ?? `http://localhost:${process.env.PORT || 8787}`).replace(/\/+$/, "");
const readOnly = flag("read-only");
const noReset = flag("no-reset");

let failed = 0;
function check(label: string, ok: boolean, detail = ""): boolean {
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? `  ${detail}` : ""}`);
  return ok;
}

async function call(method: string, path: string, body?: unknown, admin = false): Promise<{ status: number; json: unknown; ms: number }> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (admin && token) headers["x-admin-token"] = token;
  const started = Date.now();
  const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: response.status, json, ms: Date.now() - started };
}

const errorCode = (json: unknown): string | undefined => (json as { error?: { code?: string } } | null)?.error?.code;

async function checkDemoCampaign(): Promise<void> {
  const deal = await call("GET", "/api/campaigns/cmp_demo/deal");
  const body = DealDocumentsSchema.safeParse(deal.json);
  if (!check("GET /api/campaigns/cmp_demo/deal", deal.status === 200 && body.success) || !body.success) return;
  const t = body.data.totals;
  check("cmp_demo subtotal 5 500 EUR", t.subtotalCents === 550000, String(t.subtotalCents));
  check("cmp_demo platform fee 550 EUR", t.platformFeeCents === 55000, String(t.platformFeeCents));
  check("cmp_demo total 6 050 EUR", t.totalCents === 605000, String(t.totalCents));
  check("cmp_demo withheld 90 EUR", t.withheldTotalCents === 9000, String(t.withheldTotalCents));
  check("cmp_demo 5 410 EUR to the payees", t.netToPayeesCents === 541000, String(t.netToPayeesCents));
  check("cmp_demo 1 copyright contract + 1 services agreement", t.copyrightContracts === 1 && t.servicesAgreements === 1);
  check("cmp_demo 5 950 EUR left of 12 000", t.budgetLeftCents === 595000 && t.budgetCents === 1200000, String(t.budgetLeftCents));
}

async function main(): Promise<void> {
  console.log(`smoke: ${base}${readOnly ? " (read-only)" : ""}`);

  const health = await call("GET", "/api/health");
  const healthBody = HealthSchema.safeParse(health.json);
  check("GET /api/health", health.status === 200 && healthBody.success, healthBody.success ? `roster ${healthBody.data.rosterSize}, sha ${healthBody.data.sha.slice(0, 7)}, ai ${healthBody.data.aiMode}` : "");

  const list = await call("GET", "/api/offers");
  const listBody = OffersResponseSchema.safeParse(list.json);
  check("GET /api/offers", list.status === 200 && listBody.success, listBody.success ? `${listBody.data.offers.length} offers` : "");

  if (readOnly) {
    await checkDemoCampaign();
    return;
  }

  // Parse the stage brief and shortlist it.
  const meta = MetaSchema.safeParse((await call("GET", "/api/meta")).json);
  const s01 = meta.success ? meta.data.sampleBriefs.find((sample) => sample.id === "s01") : undefined;
  if (!check("GET /api/meta has the stage brief s01", Boolean(s01)) || !s01) return;

  const parse = await call("POST", "/api/briefs/parse", { text: s01.text });
  const parsed = ParseResponseSchema.safeParse(parse.json);
  if (!check("POST /api/briefs/parse (s01)", parse.status === 200 && parsed.success && parsed.data.brief.kind === "brief" && parsed.data.candidates.length > 0,
    parsed.success ? `${parsed.data.source}${parsed.data.cached ? ", cached" : ""}, ${parsed.data.candidates.length} candidates, ${parse.ms} ms` : `status ${parse.status}`) || !parsed.success) return;

  const short = await call("POST", "/api/shortlists", { brief: parsed.data.brief, candidateIds: parsed.data.candidates.map((c) => c.id) });
  const shortlist = ShortlistSchema.safeParse(short.json);
  if (!check("POST /api/shortlists", short.status === 200 && shortlist.success && shortlist.data.roster.length >= 2,
    shortlist.success ? `${shortlist.data.source}${shortlist.data.cached ? ", cached" : ""}, ${shortlist.data.roster.length} roster items, ${short.ms} ms` : `status ${short.status}`) || !shortlist.success) return;
  const ids = shortlist.data.roster.map((item) => item.creator.id);
  check("the shortlist holds tiktok:tavo and tiktok:ada.solc", ids.includes("tiktok:tavo") && ids.includes("tiktok:ada.solc"), ids.slice(0, 4).join(", "));
  check("the shortlist holds a managed profile and an independent", shortlist.data.roster.some((i) => i.creator.manager) && shortlist.data.roster.some((i) => !i.creator.manager));

  // Two offers from the shortlist: one managed profile, one independent.
  const managed = shortlist.data.roster.find((item) => item.creator.manager !== null);
  const independent = shortlist.data.roster.find((item) => item.creator.manager === null);
  if (!managed || !independent) return;
  const suffix = Date.now().toString(36);
  const campaignId = `cmp_smoke_${suffix}`;
  const request = (id: string, item: RosterItem, priceCents: number): CreateOfferRequest => ({
    id,
    campaignId,
    brand: { name: "Smoke Test", contact: "pnpm smoke" },
    brief: { title: parsed.data.brief.title, summary: parsed.data.brief.summary, text: s01.text, lang: parsed.data.brief.lang },
    budgetCents: parsed.data.brief.budgetCents,
    creatorId: item.creator.id,
    fit: { level: item.fitLevel, reason: item.reason, reasonSource: item.reasonSource, evidence: item.evidence, caveat: item.caveat },
    deliverable: item.deliverable,
    dueDate: "2027-02-15",
    message: null,
    priceCents,
  });
  const act = async (id: string, body: unknown) => call("POST", `/api/offers/${id}/actions`, body);
  const offer = (json: unknown): Offer | null => {
    const result = OfferSchema.safeParse(json);
    return result.success ? result.data : null;
  };

  // Offer A: the brand offers one step under the anchor, the manager counters at the anchor, the brand accepts.
  const idA = `off_smoke_a_${suffix}`;
  const lowA = Math.max(5000, managed.anchorCents - 5000);
  const createdA = await call("POST", "/api/offers", request(idA, managed, lowA));
  const a = offer(createdA.json);
  check("create offer A (managed profile): 201, sent, payee company", createdA.status === 201 && a?.status === "sent" && a.payee === "company" && a.anchorCents === managed.anchorCents, `${managed.creator.id}`);
  check("create offer A again: 200, the same offer", (await call("POST", "/api/offers", request(idA, managed, lowA))).status === 200);
  const viewedA = offer((await act(idA, { actor: "manager", type: "view" })).json);
  check("A: view -> viewed", viewedA?.status === "viewed" && viewedA.version === 2);
  const early = await act(idA, { actor: "brand", type: "accept" });
  check("A: brand accept before its turn -> 409 not_your_turn", early.status === 409 && errorCode(early.json) === "not_your_turn");
  const counterPrice = lowA === managed.anchorCents ? managed.anchorCents + 5000 : managed.anchorCents;
  const counteredA = offer((await act(idA, { actor: "manager", type: "counter", priceCents: counterPrice, note: "Rate card." })).json);
  check("A: counter -> countered, awaiting brand", counteredA?.status === "countered" && counteredA.awaiting === "brand" && counteredA.currentPriceCents === counterPrice);
  const acceptedA = offer((await act(idA, { actor: "brand", type: "accept" })).json);
  check("A: accept -> accepted at the countered price", acceptedA?.status === "accepted" && acceptedA.agreedPriceCents === counterPrice);

  // Offer B: at the anchor, accepted by the independent's side straight away (implicit view).
  const idB = `off_smoke_b_${suffix}`;
  const createdB = await call("POST", "/api/offers", request(idB, independent, independent.anchorCents));
  const b = offer(createdB.json);
  check("create offer B (independent): 201, sent, payee individual", createdB.status === 201 && b?.status === "sent" && b.payee === "individual", `${independent.creator.id}`);

  const partial = DealDocumentsSchema.safeParse((await call("GET", `/api/campaigns/${campaignId}/deal`)).json);
  check("deal while B is open: partial, 1 line, 1 open offer", partial.success && partial.data.state === "partial" && partial.data.lines.length === 1 && partial.data.openOffers === 1);

  const acceptedB = offer((await act(idB, { actor: "manager", type: "accept" })).json);
  check("B: accept on a sent offer -> accepted, version 3", acceptedB?.status === "accepted" && acceptedB.version === 3 && acceptedB.agreedPriceCents === independent.anchorCents);

  const inbox = OffersResponseSchema.safeParse((await call("GET", `/api/offers?campaignId=${campaignId}`)).json);
  check("both offers are listed for the campaign", inbox.success && inbox.data.offers.length === 2);

  // The deal of the smoke campaign, against the shared money functions.
  const deal = DealDocumentsSchema.safeParse((await call("GET", `/api/campaigns/${campaignId}/deal`)).json);
  const expected = offerTotals([counterPrice, independent.anchorCents], parsed.data.brief.budgetCents);
  const withheld = offerBreakdown(independent.anchorCents, "individual").withheldCents;
  check(
    "deal: ready, 2 lines, totals equal the shared arithmetic",
    deal.success &&
      deal.data.state === "ready" &&
      deal.data.lines.length === 2 &&
      deal.data.totals.subtotalCents === expected.subtotalCents &&
      deal.data.totals.platformFeeCents === expected.platformFeeCents &&
      deal.data.totals.totalCents === expected.totalCents &&
      deal.data.totals.withheldTotalCents === withheld &&
      deal.data.totals.budgetLeftCents === expected.budgetLeftCents &&
      deal.data.totals.copyrightContracts === 1 &&
      deal.data.totals.servicesAgreements === 1,
    `subtotal ${expected.subtotalCents}, fee ${expected.platformFeeCents}, total ${expected.totalCents}, withheld ${withheld}`,
  );

  if (!noReset) {
    const reset = await call("POST", "/api/admin/reset", { includeDemoCampaign: true }, true);
    const resetBody = AdminResetResponseSchema.safeParse(reset.json);
    check("POST /api/admin/reset restores the seed", reset.status === 200 && resetBody.success,
      reset.status === 401 ? "401: pass the admin token with --token" : resetBody.success ? `${resetBody.data.offers} offers` : `status ${reset.status}`);
    const gone = await call("GET", `/api/offers/${idA}`);
    check("the smoke offers are gone after the reset", gone.status === 404);
  }
  await checkDemoCampaign();
}

main()
  .then(() => {
    console.log(failed === 0 ? "smoke: all checks passed" : `smoke: ${failed} check(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  })
  .catch((error) => {
    console.error("smoke: could not reach the server.", error);
    process.exit(1);
  });
