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
import { adaCard, coverage, demoDeal, parsedBrief, rosterItem, tavoCard, tavoOffer } from "./fixtures.test-data";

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
