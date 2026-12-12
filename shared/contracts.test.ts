import { describe, expect, it } from "vitest";
import {
  CoverageSchema,
  CreatorCardSchema,
  CreatorProfileSchema,
  DealDocumentsSchema,
  IndexItemSchema,
  OfferSchema,
  ParsedBriefSchema,
  RosterItemSchema,
  ShortlistSchema,
} from "./contracts";

// The examples of docs/04-contracts.md, transcribed.

export const tavoCard = {
  id: "tiktok:tavo",
  lane: "roster",
  platform: "tiktok",
  handle: "tavo",
  name: "TAVO",
  kind: "artist",
  followers: 1187400,
  tier: "macro",
  niches: ["music"],
  city: "București",
  engagementPct: 3.5,
  manager: { id: "mgr_label", name: "Velar Music", type: "label" },
} as const;

export const adaCard = {
  id: "tiktok:ada.solc",
  lane: "roster",
  platform: "tiktok",
  handle: "ada.solc",
  name: "Ada Solc",
  kind: "creator",
  followers: 205300,
  tier: "mid",
  niches: ["fitness", "lifestyle"],
  city: "Cluj",
  engagementPct: 4.1,
  manager: null,
} as const;

const parsedBrief = {
  kind: "brief",
  lang: "en",
  title: "ZMEU Energy summer launch",
  summary:
    "Launch of a sugar-free energy drink for students and young gym-goers; TikTok first, Bucharest and Cluj.",
  product: "sugar-free energy drink",
  niches: ["music", "fitness"],
  platforms: ["tiktok"],
  platformStrict: false,
  cities: ["Bucharest", "Cluj"],
  audience: "18-24",
  budgetCents: 1200000,
  creatorCount: 2,
  tiers: [],
  talent: "any",
  keywords: ["energie", "sala", "antrenament", "festival", "studenti"],
  outOfScope: null,
};

const coverage = {
  level: "thin",
  strictMatches: 4,
  considered: 40,
  rosterSize: 302,
  indexSize: 0,
  relaxed: ["platform"],
  message: "Thin coverage for this brief. Showing the closest matches.",
};

const rosterItem = {
  rank: 1,
  creator: adaCard,
  fitLevel: "strong",
  reason: "Films early gym sessions for students, the audience this launch is aimed at.",
  reasonSource: "ai",
  evidence: [
    { kind: "caption", label: "\"6 dimineața, sala goală, cel mai bun antrenament\"" },
    { kind: "city", label: "Cluj" },
  ],
  caveat: null,
  deliverable: { type: "tiktok_video", qty: 1 },
  estimate: { lowCents: 130000, midCents: 150000, highCents: 180000 },
  anchorCents: 150000,
  anchorKind: "rate_card",
  inBudgetPick: true,
};

export const tavoOffer = {
  id: "off_demo_tavo",
  campaignId: "cmp_demo",
  version: 4,
  status: "accepted",
  awaiting: null,
  createdAt: "2026-12-12T14:04:11.000Z",
  updatedAt: "2026-12-12T14:12:30.000Z",
  brand: { name: "ZMEU Energy", contact: "Ilinca Pop, Brand Manager" },
  brief: {
    title: "Lansare băutură energizantă fără zahăr",
    summary:
      "Lansare înainte de sezonul de festivaluri; public 18-24, TikTok întâi; București, Cluj și Constanța.",
    text: "Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta. 12.000 EUR.",
    lang: "ro",
  },
  budgetCents: 1200000,
  creator: tavoCard,
  managerId: "mgr_label",
  payee: "company",
  fit: {
    level: "strong",
    reason: "Artist trap cu public 18-24 și sezon de festivaluri în față.",
    reasonSource: "template",
    evidence: [],
    caveat: null,
  },
  deliverable: { type: "tiktok_video", qty: 1 },
  dueDate: "2027-01-20",
  message: "Un clip de lansare în ianuarie.",
  anchorCents: 400000,
  anchorKind: "rate_card",
  proposedPriceCents: 350000,
  currentPriceCents: 400000,
  agreedPriceCents: 400000,
  events: [
    { type: "sent", actor: "brand", at: "2026-12-12T14:04:11.000Z", priceCents: 350000, note: null },
    { type: "viewed", actor: "manager", at: "2026-12-12T14:05:02.000Z", priceCents: null, note: null },
    {
      type: "countered",
      actor: "manager",
      at: "2026-12-12T14:09:40.000Z",
      priceCents: 400000,
      note: "Tariful pentru un clip dedicat.",
    },
    { type: "accepted", actor: "brand", at: "2026-12-12T14:12:30.000Z", priceCents: 400000, note: null },
  ],
};

export const demoDeal = {
  campaignId: "cmp_demo",
  state: "ready",
  brand: { name: "ZMEU Energy", contact: "Ilinca Pop, Brand Manager" },
  briefTitle: "Lansare băutură energizantă fără zahăr",
  openOffers: 0,
  lines: [
    {
      offerId: "off_demo_tavo",
      creator: { id: "tiktok:tavo", name: "TAVO", handle: "tavo", platform: "tiktok" },
      deliverable: { type: "tiktok_video", qty: 1 },
      dueDate: "2027-01-20",
      feeCents: 400000,
      payee: "company",
      contractType: "services_agreement",
      viaManager: "Velar Music",
      withheldCents: 0,
      netToPayeeCents: 400000,
      managerCommissionCents: 80000,
      toTalentCents: 320000,
    },
    {
      offerId: "off_demo_ada",
      creator: { id: "tiktok:ada.solc", name: "Ada Solc", handle: "ada.solc", platform: "tiktok" },
      deliverable: { type: "tiktok_video", qty: 1 },
      dueDate: "2027-01-20",
      feeCents: 150000,
      payee: "individual",
      contractType: "copyright_assignment",
      viaManager: null,
      withheldCents: 9000,
      netToPayeeCents: 141000,
      managerCommissionCents: null,
      toTalentCents: null,
    },
  ],
  totals: {
    creators: 2,
    documents: 2,
    subtotalCents: 550000,
    platformFeeBps: 1000,
    platformFeeCents: 55000,
    totalCents: 605000,
    withheldTotalCents: 9000,
    copyrightContracts: 1,
    servicesAgreements: 1,
    budgetCents: 1200000,
    budgetUsedCents: 605000,
    budgetLeftCents: 595000,
  },
  vatNote: "+ VAT where applicable",
  invoice: { number: "LM-2026-0001", issueDate: "2026-12-12", dueDate: "2026-12-27" },
  disclaimer: "Example documents from a prototype. Templates, not legal or tax advice. No payment is processed.",
};

describe("contract examples of 04-contracts.md", () => {
  it("CreatorCard", () => {
    expect(CreatorCardSchema.parse(tavoCard)).toEqual(tavoCard);
    expect(CreatorCardSchema.parse(adaCard)).toEqual(adaCard);
  });

  it("ParsedBrief", () => {
    expect(ParsedBriefSchema.parse(parsedBrief)).toEqual(parsedBrief);
  });

  it("Coverage", () => {
    expect(CoverageSchema.parse(coverage)).toEqual(coverage);
  });

  it("RosterItem", () => {
    expect(RosterItemSchema.parse(rosterItem)).toEqual(rosterItem);
  });

  it("Shortlist", () => {
    const shortlist = {
      roster: [rosterItem],
      index: [],
      coverage: { level: "good", strictMatches: 14, considered: 40, rosterSize: 302, indexSize: 0, relaxed: [], message: "" },
      source: "ai",
      provider: "openai",
      tookMs: 5210,
      cached: false,
    };
    expect(ShortlistSchema.parse(shortlist)).toEqual(shortlist);
  });

  it("Offer", () => {
    expect(OfferSchema.parse(tavoOffer)).toEqual(tavoOffer);
    expect(OfferSchema.safeParse({ ...tavoOffer, id: "demo_tavo" }).success).toBe(false);
    expect(OfferSchema.safeParse({ ...tavoOffer, campaignId: "off_x" }).success).toBe(false);
  });

  it("DealDocuments", () => {
    expect(DealDocumentsSchema.parse(demoDeal)).toEqual(demoDeal);
  });

  it("an index shape with a money field fails validation", () => {
    const indexCard = { ...adaCard, id: "tiktok:someone", handle: "someone", lane: "index", manager: null };
    const indexItem = {
      rank: 1,
      creator: indexCard,
      fitLevel: "partial",
      reason: "Fitness creator on TikTok.",
      reasonSource: "template",
      evidence: [{ kind: "niche", label: "fitness" }],
      caveat: null,
      status: "Public profile. Not on Lyren Market yet. Not contacted.",
    };
    expect(IndexItemSchema.safeParse(indexItem).success).toBe(true);
    expect(IndexItemSchema.safeParse({ ...indexItem, anchorCents: 150000 }).success).toBe(false);
    expect(IndexItemSchema.safeParse({ ...indexItem, estimate: rosterItem.estimate }).success).toBe(false);
    expect(IndexItemSchema.safeParse({ ...indexItem, creator: adaCard }).success).toBe(false);

    const indexProfile = {
      ...indexCard,
      bio: "",
      recentCaptions: [],
      synthetic: false,
      status: "Public profile. Not on Lyren Market yet. Not contacted.",
    };
    expect(CreatorProfileSchema.safeParse(indexProfile).success).toBe(true);
    expect(CreatorProfileSchema.safeParse({ ...indexProfile, anchorCents: 150000 }).success).toBe(false);

    const rosterProfile = {
      ...adaCard,
      bio: "Antrenamente scurte înainte de cursuri.",
      recentCaptions: ["6 dimineața, sala goală, cel mai bun antrenament"],
      synthetic: true,
      deliverable: { type: "tiktok_video", qty: 1 },
      estimate: rosterItem.estimate,
      anchorCents: 150000,
      anchorKind: "rate_card",
    };
    expect(CreatorProfileSchema.safeParse(rosterProfile).success).toBe(true);
  });
});
