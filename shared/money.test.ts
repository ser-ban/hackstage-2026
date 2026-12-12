import { describe, expect, it } from "vitest";
import { DealDocumentsSchema, OfferSchema, type Offer } from "./contracts";
import { demoDeal, tavoOffer } from "./fixtures.test-data";
import { computeDeal, offerBreakdown, offerTotals, platformFeeCents, withholdingCents } from "./money";

const tavo: Offer = OfferSchema.parse(tavoOffer);
const ada: Offer = OfferSchema.parse({
  ...tavoOffer,
  id: "off_demo_ada",
  version: 3,
  createdAt: "2026-12-12T14:05:00.000Z",
  updatedAt: "2026-12-12T14:11:00.000Z",
  creator: {
    id: "tiktok:ada.solc", lane: "roster", platform: "tiktok", handle: "ada.solc", name: "Ada Solc",
    kind: "creator", followers: 205300, tier: "mid", niches: ["fitness", "lifestyle"], city: "Cluj",
    engagementPct: 4.1, authority: 84, manager: null,
  },
  managerId: null,
  payee: "individual",
  message: null,
  anchorCents: 150000,
  proposedPriceCents: 150000,
  currentPriceCents: 150000,
  agreedPriceCents: 150000,
  events: [
    { type: "sent", actor: "brand", at: "2026-12-12T14:05:00.000Z", priceCents: 150000, note: null },
    { type: "viewed", actor: "manager", at: "2026-12-12T14:08:00.000Z", priceCents: null, note: null },
    { type: "accepted", actor: "manager", at: "2026-12-12T14:11:00.000Z", priceCents: 150000, note: null },
  ],
});

describe("worked example B12, to the cent", () => {
  it("offerBreakdown", () => {
    expect(offerBreakdown(400000, "company")).toEqual({
      feeCents: 400000, commissionCents: 80000, withheldCents: 0, netCents: 320000,
    });
    expect(offerBreakdown(150000, "individual")).toEqual({
      feeCents: 150000, commissionCents: null, withheldCents: 9000, netCents: 141000,
    });
  });

  it("offerTotals", () => {
    expect(offerTotals([400000, 150000], 1200000)).toEqual({
      subtotalCents: 550000, platformFeeCents: 55000, totalCents: 605000, budgetLeftCents: 595000,
    });
    expect(offerTotals([400000, 150000], null).budgetLeftCents).toBeNull();
    expect(offerTotals([], 1200000)).toEqual({
      subtotalCents: 0, platformFeeCents: 0, totalCents: 0, budgetLeftCents: 1200000,
    });
  });

  it("rounded lines", () => {
    expect(platformFeeCents(550000)).toBe(55000);
    expect(withholdingCents(150000, "individual")).toBe(9000);
    expect(withholdingCents(400000, "company")).toBe(0);
    expect(platformFeeCents(5005)).toBe(501);
  });

  it("the cmp_demo deal equals the document exactly", () => {
    const deal = computeDeal("cmp_demo", [ada, tavo]);
    expect(deal).toEqual(demoDeal);
    expect(DealDocumentsSchema.parse(deal)).toEqual(demoDeal);
  });
});

describe("deal states", () => {
  it("an unknown campaign is empty, with zero totals and no invoice", () => {
    const deal = DealDocumentsSchema.parse(computeDeal("cmp_none", [tavo, ada]));
    expect(deal.state).toBe("empty");
    expect(deal.lines).toEqual([]);
    expect(deal.brand).toBeNull();
    expect(deal.briefTitle).toBeNull();
    expect(deal.invoice).toBeNull();
    expect(deal.totals.totalCents).toBe(0);
    expect(deal.totals.budgetCents).toBeNull();
    expect(deal.totals.budgetLeftCents).toBeNull();
  });

  it("no accepted offer: empty, brand and budget from the most recent offer", () => {
    const open: Offer = { ...tavo, status: "sent", awaiting: "manager", agreedPriceCents: null, events: [tavo.events[0]], version: 1 };
    const deal = computeDeal("cmp_demo", [open]);
    expect(deal.state).toBe("empty");
    expect(deal.openOffers).toBe(1);
    expect(deal.brand).toEqual(tavo.brand);
    expect(deal.totals.budgetCents).toBe(1200000);
    expect(deal.totals.budgetLeftCents).toBe(1200000);
    expect(deal.invoice).toBeNull();
  });

  it("some accepted, some open: partial; declined offers produce no line", () => {
    const open: Offer = { ...ada, status: "countered", awaiting: "brand", agreedPriceCents: null };
    expect(computeDeal("cmp_demo", [tavo, open]).state).toBe("partial");
    const declined: Offer = { ...ada, status: "declined", awaiting: null, agreedPriceCents: null };
    const deal = computeDeal("cmp_demo", [tavo, declined]);
    expect(deal.state).toBe("ready");
    expect(deal.lines).toHaveLength(1);
    expect(deal.totals.totalCents).toBe(440000);
  });
});
