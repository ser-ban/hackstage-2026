import { describe, expect, it } from "vitest";
import {
  ConceptSchema,
  ContentPlanActionRequestSchema,
  ContentPlanSchema,
  ContentPreviewRequestSchema,
} from "./contracts";

// The example of docs/15-content-addon.md section 3. The document shows one concept of the three.
const k1 = {
  id: "k1",
  format: "pov",
  title: "Înainte de scenă",
  hook: "POV: mai sunt 10 minute până urci pe scenă.",
  voiceover: ["Mai am zece minute până urc pe scenă."],
  beats: [
    "Culise, lumină slabă, mâna ia doza din frigider",
    "Deschide doza, sunetul în prim-plan",
    "Text pe ecran: fără zahăr, cu tot cu energie",
    "Tăietură pe luminile scenei",
  ],
  onScreenText: ["10 minute până la show", "fără zahăr"],
  caption: "Ritualul dinainte de scenă. #ad",
  sound: "instrumental trap, ritm rar, bas apăsat",
  whyItFits: "Publicul lui vine pentru culise și concerte; produsul apare ca parte din ritual.",
};

const planOf = (concepts: unknown[]) => ({
  offerId: "off_demo_tavo",
  source: "ai",
  lang: "ro",
  concepts,
  approvedConceptId: null,
  approvedAt: null,
  preview: { status: "none", kind: null, url: null, posterUrl: null, saved: false },
  createdAt: "2026-12-12T12:00:00.000Z",
});

const three = [k1, { ...k1, id: "k2", format: "product_in_hand" }, { ...k1, id: "k3", format: "text_overlay" }];

describe("content plan contract (docs/15-content-addon.md section 3)", () => {
  it("the example concept parses unchanged", () => {
    // `previewable` is worked out from the format: a point-of-view concept is faceless.
    expect(ConceptSchema.parse(k1)).toEqual({ ...k1, previewable: true });
    expect(ConceptSchema.parse({ ...k1, format: "dance" }).previewable).toBe(false);
    expect(ConceptSchema.parse({ ...k1, format: "get_ready", previewable: true }).previewable).toBe(false);
    for (const format of ["transition", "talk_to_camera", "day_in_life"]) expect(ConceptSchema.safeParse({ ...k1, format }).success).toBe(true);
  });

  it("the example plan parses once it holds its three concepts", () => {
    const plan = planOf(three);
    // The example predates the media policy: a plan without one is strategy only.
    expect(ContentPlanSchema.parse(plan)).toEqual({
      ...plan,
      mediaPolicy: "strategy_only",
      preview: { ...plan.preview, available: false, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false },
      productPhotoUrl: null,
      faceReference: null,
      concepts: three.map((concept) => ({ ...concept, previewable: true })),
    });
    expect(ContentPlanSchema.parse({ ...plan, mediaPolicy: "preview_allowed" }).mediaPolicy).toBe("preview_allowed");
    expect(ContentPlanSchema.safeParse({ ...plan, mediaPolicy: "anything" }).success).toBe(false);
  });

  it("exactly three concepts, three formats, three ids", () => {
    expect(ContentPlanSchema.safeParse(planOf([k1])).success).toBe(false);
    expect(ContentPlanSchema.safeParse(planOf([k1, { ...k1, id: "k2" }, { ...k1, id: "k3", format: "text_overlay" }])).success).toBe(false);
    expect(ContentPlanSchema.safeParse(planOf([k1, { ...k1, format: "day_in_life" }, { ...k1, id: "k3", format: "text_overlay" }])).success).toBe(false);
  });

  it("length limits and the #ad ending", () => {
    expect(ConceptSchema.safeParse({ ...k1, title: "x".repeat(61) }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, hook: "x".repeat(121) }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, beats: ["a", "b"] }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, beats: ["a", "b", "x".repeat(111)] }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, onScreenText: [] }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, onScreenText: ["x".repeat(41)] }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, caption: "Ritualul dinainte de scenă." }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, sound: "x".repeat(81) }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, whyItFits: "x".repeat(181) }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, format: "talking_head" }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, voiceover: [] }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, voiceover: ["a", "b", "c", "d"] }).success).toBe(false);
    expect(ConceptSchema.safeParse({ ...k1, voiceover: ["x".repeat(111)] }).success).toBe(false);
    const { voiceover: _voiceover, ...silent } = k1;
    expect(ConceptSchema.safeParse(silent).success).toBe(false);
  });

  it("the action and preview requests", () => {
    expect(ContentPlanActionRequestSchema.parse({ actor: "manager", type: "approve", conceptId: "k2" })).toEqual({
      actor: "manager",
      type: "approve",
      conceptId: "k2",
    });
    expect(ContentPlanActionRequestSchema.safeParse({ actor: "manager", type: "approve", conceptId: "k4" }).success).toBe(false);
    expect(ContentPlanActionRequestSchema.safeParse({ actor: "manager", type: "edit", conceptId: "k1" }).success).toBe(false);
    const policy = { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" };
    expect(ContentPlanActionRequestSchema.parse(policy)).toEqual(policy);
    expect(ContentPlanActionRequestSchema.safeParse({ actor: "manager", type: "set_media_policy", mediaPolicy: "on" }).success).toBe(false);
    expect(ContentPlanActionRequestSchema.safeParse({ actor: "manager", type: "set_media_policy" }).success).toBe(false);
    expect(ContentPreviewRequestSchema.parse({ actor: "brand" })).toEqual({ actor: "brand" });
  });
});
