import { describe, expect, it } from "vitest";
import {
  consentInForce,
  ContentPlanSchema,
  LIKENESS_CONSENTS,
  LIKENESS_EXCLUSIONS,
  LikenessPatchRequestSchema,
  LikenessRosterItemSchema,
  LikenessRosterSchema,
  LikenessSchema,
} from "./contracts";

const concept = {
  id: "k1",
  format: "pov",
  title: "Înainte de scenă",
  hook: "POV: mai sunt 10 minute până urci pe scenă.",
  voiceover: ["Mai am zece minute până urc pe scenă."],
  beats: ["Culise, lumină slabă", "Deschide doza", "Tăietură pe luminile scenei"],
  onScreenText: ["fără zahăr"],
  caption: "Ritualul dinainte de scenă. #ad",
  sound: "instrumental trap, ritm rar",
  whyItFits: "Publicul lui vine pentru culise și concerte.",
};
const contentPlan = {
  offerId: "off_demo_tavo",
  source: "ai",
  lang: "ro",
  concepts: [concept, { ...concept, id: "k2", format: "day_in_life" }, { ...concept, id: "k3", format: "text_overlay" }],
  approvedConceptId: null,
  approvedAt: null,
  preview: { status: "none", kind: null, url: null, posterUrl: null, saved: false },
  createdAt: "2026-12-12T12:00:00.000Z",
};

const record = {
  consent: "licensed",
  faceOnFile: true,
  faceKind: "fictional",
  voiceOnFile: false,
  excluded: ["gambling"],
  until: "2027-06-30",
  updatedAt: "2026-12-12T12:40:00.000Z",
};
const item = { creatorId: "tiktok:tavo", name: "TAVO", handle: "tavo", tier: "macro", platform: "tiktok", authority: 88, ...record };

describe("likeness and consent: the shapes", () => {
  it("three levels and five categories, in this order", () => {
    expect(LIKENESS_CONSENTS).toEqual(["none", "preview", "licensed"]);
    expect(LIKENESS_EXCLUSIONS).toEqual(["alcohol", "gambling", "politics", "tobacco", "crypto"]);
  });

  it("a record parses; a creator with no record has no update time", () => {
    expect(LikenessSchema.parse(record)).toEqual(record);
    const empty = { consent: "none", faceOnFile: false, faceKind: null, voiceOnFile: false, excluded: [], until: null, updatedAt: null };
    expect(LikenessSchema.parse(empty)).toEqual(empty);
  });

  it("refuses an unknown level, an unknown or repeated category and a day that does not exist", () => {
    expect(LikenessSchema.safeParse({ ...record, consent: "full" }).success).toBe(false);
    expect(LikenessSchema.safeParse({ ...record, excluded: ["sugar"] }).success).toBe(false);
    expect(LikenessSchema.safeParse({ ...record, excluded: ["alcohol", "alcohol"] }).success).toBe(false);
    expect(LikenessSchema.safeParse({ ...record, until: "2027-02-30" }).success).toBe(false);
    expect(LikenessSchema.safeParse({ ...record, until: "30.06.2027" }).success).toBe(false);
    expect(LikenessSchema.safeParse({ ...record, faceKind: "photo" }).success).toBe(false);
  });

  it("a roster item is the record and the creator, and nothing else: no money field fits", () => {
    expect(LikenessRosterItemSchema.parse(item)).toEqual(item);
    expect(LikenessRosterItemSchema.safeParse({ ...item, anchorCents: 400000 }).success).toBe(false);
    expect(LikenessRosterSchema.parse({ managerId: "mgr_label", creators: [item] }).creators).toHaveLength(1);
    expect(LikenessRosterSchema.safeParse({ managerId: "mgr_other", creators: [] }).success).toBe(false);
  });

  it("a change names at least one of the three fields and nothing that is on file", () => {
    expect(LikenessPatchRequestSchema.parse({ consent: "preview" })).toEqual({ consent: "preview" });
    expect(LikenessPatchRequestSchema.parse({ excluded: ["crypto", "tobacco"] })).toEqual({ excluded: ["crypto", "tobacco"] });
    expect(LikenessPatchRequestSchema.parse({ until: null })).toEqual({ until: null });
    expect(LikenessPatchRequestSchema.parse({ consent: "licensed", excluded: [], until: "2027-12-31" })).toEqual({ consent: "licensed", excluded: [], until: "2027-12-31" });
    expect(LikenessPatchRequestSchema.safeParse({}).success).toBe(false);
    expect(LikenessPatchRequestSchema.safeParse({ consent: "preview", faceOnFile: true }).success).toBe(false);
    expect(LikenessPatchRequestSchema.safeParse({ voiceOnFile: true }).success).toBe(false);
    expect(LikenessPatchRequestSchema.safeParse({ consent: "yes" }).success).toBe(false);
    expect(LikenessPatchRequestSchema.safeParse({ until: "2027-13-01" }).success).toBe(false);
    expect(LikenessPatchRequestSchema.safeParse({ excluded: ["alcohol", "weapons"] }).success).toBe(false);
  });

  it("the level in force: the recorded one through its last day, none after it", () => {
    expect(consentInForce({ consent: "preview", until: null }, "2026-12-12")).toBe("preview");
    expect(consentInForce({ consent: "licensed", until: "2027-06-30" }, "2027-06-30")).toBe("licensed");
    expect(consentInForce({ consent: "licensed", until: "2027-06-30" }, "2027-07-01")).toBe("none");
    expect(consentInForce({ consent: "none", until: "2020-01-01" }, "2026-12-12")).toBe("none");
  });

  it("the content plan carries the level beside the face reference; a plan without it still parses", () => {
    expect(ContentPlanSchema.parse(contentPlan).likenessConsent).toBeUndefined();
    expect(ContentPlanSchema.parse({ ...contentPlan, likenessConsent: "preview" }).likenessConsent).toBe("preview");
    expect(ContentPlanSchema.safeParse({ ...contentPlan, likenessConsent: "all" }).success).toBe(false);
  });
});
