// pnpm smoke <baseUrl> [--read-only]
// Walks health, offers, create, view, counter, accept, deal, and asserts the cmp_demo totals.
// The walk creates one offer in its own campaign (cmp_smoke_*); --read-only skips the walk.
import {
  DealDocumentsSchema,
  HealthSchema,
  OfferSchema,
  OffersResponseSchema,
  type CreateOfferRequest,
} from "../shared/contracts";

const args = process.argv.slice(2);
const readOnly = args.includes("--read-only");
const base = (args.find((arg) => !arg.startsWith("--")) ?? `http://localhost:${process.env.PORT || 8787}`).replace(/\/+$/, "");

let failed = 0;
function check(label: string, ok: boolean, detail = ""): void {
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? `  ${detail}` : ""}`);
}

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: unknown }> {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: response.status, json };
}

async function main(): Promise<void> {
  console.log(`smoke: ${base}${readOnly ? " (read-only)" : ""}`);

  const health = await call("GET", "/api/health");
  const healthBody = HealthSchema.safeParse(health.json);
  check("GET /api/health", health.status === 200 && healthBody.success, healthBody.success ? `roster ${healthBody.data.rosterSize}, sha ${healthBody.data.sha}` : "");

  const list = await call("GET", "/api/offers");
  const listBody = OffersResponseSchema.safeParse(list.json);
  check("GET /api/offers", list.status === 200 && listBody.success, listBody.success ? `${listBody.data.offers.length} offers` : "");

  const deal = await call("GET", "/api/campaigns/cmp_demo/deal");
  const dealBody = DealDocumentsSchema.safeParse(deal.json);
  check("GET /api/campaigns/cmp_demo/deal", deal.status === 200 && dealBody.success);
  if (dealBody.success) {
    const t = dealBody.data.totals;
    check("cmp_demo subtotal 5 500 EUR", t.subtotalCents === 550000, String(t.subtotalCents));
    check("cmp_demo platform fee 550 EUR", t.platformFeeCents === 55000, String(t.platformFeeCents));
    check("cmp_demo total 6 050 EUR", t.totalCents === 605000, String(t.totalCents));
    check("cmp_demo withheld 90 EUR", t.withheldTotalCents === 9000, String(t.withheldTotalCents));
    check("cmp_demo 1 copyright contract + 1 services agreement", t.copyrightContracts === 1 && t.servicesAgreements === 1);
    check("cmp_demo 5 950 EUR left of 12 000", t.budgetLeftCents === 595000 && t.budgetCents === 1200000, String(t.budgetLeftCents));
  }

  if (!readOnly) {
    const suffix = Date.now().toString(36);
    const id = `off_smoke_${suffix}`;
    const campaignId = `cmp_smoke_${suffix}`;
    const request: CreateOfferRequest = {
      id,
      campaignId,
      brand: { name: "Smoke Test", contact: "pnpm smoke" },
      brief: { title: "Smoke test", summary: "An offer created by the smoke script.", text: "Smoke test brief.", lang: "en" },
      budgetCents: 500000,
      creatorId: "tiktok:ada.solc",
      fit: { level: "strong", reason: "Smoke test.", reasonSource: "template", evidence: [], caveat: null },
      deliverable: { type: "tiktok_video", qty: 1 },
      dueDate: "2027-02-15",
      message: null,
      priceCents: 100000,
    };
    const created = await call("POST", "/api/offers", request);
    const createdBody = OfferSchema.safeParse(created.json);
    check("POST /api/offers creates (201, sent)", created.status === 201 && createdBody.success && createdBody.data.status === "sent", id);

    const again = await call("POST", "/api/offers", request);
    check("POST /api/offers again is idempotent (200)", again.status === 200);

    const act = (body: unknown) => call("POST", `/api/offers/${id}/actions`, body);
    const viewed = OfferSchema.safeParse((await act({ actor: "manager", type: "view" })).json);
    check("view -> viewed", viewed.success && viewed.data.status === "viewed" && viewed.data.version === 2);

    const early = await act({ actor: "brand", type: "accept" });
    check("brand accept before its turn -> 409 not_your_turn", early.status === 409 && (early.json as { error?: { code?: string } })?.error?.code === "not_your_turn");

    const countered = OfferSchema.safeParse((await act({ actor: "manager", type: "counter", priceCents: 150000, note: "Rate card." })).json);
    check("counter -> countered, awaiting brand", countered.success && countered.data.status === "countered" && countered.data.awaiting === "brand" && countered.data.currentPriceCents === 150000);

    const accepted = OfferSchema.safeParse((await act({ actor: "brand", type: "accept" })).json);
    check("accept -> accepted at the countered price", accepted.success && accepted.data.status === "accepted" && accepted.data.agreedPriceCents === 150000);

    const inbox = OffersResponseSchema.safeParse((await call("GET", `/api/offers?inbox=independent&campaignId=${campaignId}`)).json);
    check("the offer is in the independent inbox", inbox.success && inbox.data.offers.length === 1 && inbox.data.offers[0].id === id);

    const own = DealDocumentsSchema.safeParse((await call("GET", `/api/campaigns/${campaignId}/deal`)).json);
    check(
      "its deal: ready, 1 500 + 150 = 1 650 EUR, 90 withheld",
      own.success && own.data.state === "ready" && own.data.totals.subtotalCents === 150000 && own.data.totals.platformFeeCents === 15000 && own.data.totals.totalCents === 165000 && own.data.totals.withheldTotalCents === 9000,
    );
  }

  console.log(failed === 0 ? "smoke: all checks passed" : `smoke: ${failed} check(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("smoke: could not reach the server.", error);
  process.exit(1);
});
