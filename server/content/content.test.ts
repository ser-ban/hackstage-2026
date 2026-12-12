import { describe, expect, it } from "vitest";
import { CONCEPT_IDS, CONCEPT_LIMITS, ConceptSchema, isPreviewableFormat, type Concept } from "../../shared/contracts";
import { loadDataset } from "../store/dataset";
import { generateConcepts } from "./generate";
import { BANNED_WORDS, conceptTexts, guardConcepts, hasBannedWord } from "./guards";
import type { ContentInput } from "./input";
import { clamp, DEAL_TEMPLATE_FORMATS, fallbackConcepts, formatsFor, templateConcept } from "./templates";

const tavo: ContentInput = {
  offerId: "off_demo_tavo",
  lang: "ro",
  brief: { title: "Lansare băutură energizantă fără zahăr", text: "Lansăm o băutură energizantă fără zahăr." },
  brandName: "ZMEU Energy",
  deliverable: { type: "tiktok_video", qty: 1 },
  profile: {
    name: "TAVO",
    kind: "artist",
    niches: ["music"],
    city: "București",
    bio: "Artist trap din București.",
    captions: ["Repetiții pentru sezonul de festivaluri, setul nou e gata", "Backstage la concertul din Cluj, sala plină", "Piesa nouă iese vineri"],
  },
};

/** The worst case the contracts allow: every inserted value at its maximum length. */
const longest: ContentInput = {
  ...tavo,
  offerId: "off_longest",
  brandName: "B".repeat(80),
  profile: { ...tavo.profile, name: "N".repeat(60), niches: ["pets"], captions: ["c".repeat(140), "d ".repeat(70).trim(), "e".repeat(140)] },
};

const everyInput = (): ContentInput[] => {
  const dataset = loadDataset();
  const inputs: ContentInput[] = [tavo, longest];
  for (const lang of ["ro", "en"] as const) {
    for (const type of ["tiktok_video", "ig_reel", "yt_integration"] as const) {
      inputs.push({ ...longest, lang, deliverable: { type, qty: 3 } });
    }
    for (const profile of dataset.roster) {
      inputs.push({
        offerId: `off_${profile.row.handle.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20) || "x"}`,
        lang,
        brief: tavo.brief,
        brandName: "ZMEU Energy",
        deliverable: { type: "tiktok_video", qty: 1 },
        profile: {
          name: profile.row.name,
          kind: profile.row.kind,
          niches: profile.row.niches,
          city: profile.row.city,
          bio: profile.row.bio,
          captions: profile.row.recentCaptions,
        },
      });
    }
  }
  return inputs;
};

const allTemplateConcepts = (input: ContentInput): Concept[] =>
  DEAL_TEMPLATE_FORMATS.map((format, i) => templateConcept(format, CONCEPT_IDS[i % 3], input, i));

describe("format choice", () => {
  it("three distinct formats, the same for the same offer id", () => {
    for (const id of ["off_demo_tavo", "off_demo_ada", "off_seed_oana", "off_a", "off_Zx9_-q"]) {
      const formats = formatsFor(id);
      expect(new Set(formats).size).toBe(3);
      expect(formatsFor(id)).toEqual(formats);
      expect(new Set(formatsFor(id, 5)).size).toBe(5);
      expect(formatsFor(id, 5).slice(0, 3)).toEqual(formats);
    }
  });

  it("every fallback plan mixes a faceless format with one that has the creator on camera", () => {
    for (let i = 0; i < 200; i += 1) {
      const kinds = formatsFor(`off_mix${i}`).map(isPreviewableFormat);
      expect(kinds).toContain(true);
      expect(kinds).toContain(false);
    }
    for (const concept of fallbackConcepts(tavo)) expect(concept.previewable).toBe(isPreviewableFormat(concept.format));
  });

  it("different offers do not all get the same three", () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => formatsFor(`off_n${i}`).join(",")));
    expect(seen.size).toBeGreaterThan(5);
  });
});

describe("template fallback", () => {
  it("the plan for the stage offer: three concepts, Romanian, filled from the offer", () => {
    const concepts = fallbackConcepts(tavo);
    expect(concepts.map((concept) => concept.id)).toEqual(["k1", "k2", "k3"]);
    expect(new Set(concepts.map((concept) => concept.format)).size).toBe(3);
    const text = concepts.flatMap(conceptTexts).join("\n");
    expect(text).toContain("ZMEU Energy");
    expect(text).toContain("TAVO postează despre muzică");
    expect(text).toContain("clip TikTok");
    expect(text).toContain("Repetiții pentru sezonul de festivaluri, setul nou e gata");
    expect(fallbackConcepts(tavo)).toEqual(concepts);
  });

  it("English when the brief is in English", () => {
    // Captions are quoted as the profile wrote them; everything around them is English.
    const text = fallbackConcepts({ ...tavo, lang: "en", profile: { ...tavo.profile, captions: [] } }).flatMap(conceptTexts).join("\n");
    expect(text).toContain("TAVO posts about music");
    expect(text).toContain("TikTok video");
    expect(text).not.toMatch(/[ăâîșț]/i);
  });

  it("every template, for every roster profile and the longest values, fits the contract", () => {
    for (const input of everyInput()) {
      for (const concept of allTemplateConcepts(input)) {
        const parsed = ConceptSchema.safeParse(concept);
        expect(parsed.success, `${input.offerId} ${input.lang} ${concept.format}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
        expect(concept.title.length).toBeLessThanOrEqual(CONCEPT_LIMITS.title);
        expect(concept.hook.length).toBeLessThanOrEqual(CONCEPT_LIMITS.hook);
        for (const beat of concept.beats) expect(beat.length).toBeLessThanOrEqual(CONCEPT_LIMITS.beat);
        for (const line of concept.onScreenText) expect(line.length).toBeLessThanOrEqual(CONCEPT_LIMITS.onScreenText);
        expect(concept.caption.length).toBeLessThanOrEqual(CONCEPT_LIMITS.caption);
        expect(concept.caption.endsWith("#ad")).toBe(true);
        expect(concept.sound.length).toBeLessThanOrEqual(CONCEPT_LIMITS.sound);
        expect(concept.whyItFits.length).toBeLessThanOrEqual(CONCEPT_LIMITS.whyItFits);
      }
    }
  });

  it("banned words never appear, even when the offer carries them", () => {
    const loaded: ContentInput = {
      ...tavo,
      brandName: "Viral Drinks",
      profile: { ...tavo.profile, name: "Top Performing Tavi", captions: ["Clipul ăsta a ajuns viral", "Trending acum pe pagină", "Top-performing din toate"] },
    };
    // 610 inputs, seven templates each, about fourteen texts a template: some 60 000 texts. One
    // `expect` per text and per banned word was 240 000 assertions, and that alone took the test
    // past vitest's 5 s on a slow machine. The offenders are collected and asserted once; the
    // loop itself is what remains, so the test also has room.
    const offenders: string[] = [];
    for (const input of [...everyInput(), loaded, { ...loaded, lang: "en" as const }]) {
      for (const concept of allTemplateConcepts(input)) {
        for (const text of conceptTexts(concept)) {
          const lower = text.toLowerCase();
          if (hasBannedWord(text) || BANNED_WORDS.some((word) => lower.includes(word))) offenders.push(`${input.offerId} ${concept.format}: ${text}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  }, 20_000);

  it("no euro amount in any template text", () => {
    for (const input of [tavo, { ...tavo, lang: "en" as const }]) {
      for (const text of allTemplateConcepts(input).flatMap(conceptTexts)) expect(text).not.toMatch(/€|\bEUR\b|\beuro\b/i);
    }
  });

  it("clamp cuts at a word and never exceeds the limit", () => {
    expect(clamp("short", 10)).toBe("short");
    expect(clamp("alpha beta gamma delta", 18)).toBe("alpha beta gamma…");
    expect(clamp("x".repeat(50), 10)).toHaveLength(10);
  });
});

describe("the seam and the guards", () => {
  it("generateConcepts answers from the templates today", async () => {
    expect(await generateConcepts(tavo)).toEqual({ source: "fallback", concepts: fallbackConcepts(tavo) });
  });

  const ai = (id: "k1" | "k2" | "k3", format: Concept["format"], over: Partial<Concept> = {}): Concept => ({
    ...templateConcept(format, id, tavo),
    title: `Model ${id}`,
    ...over,
  });

  it("a clean answer is kept as ai", () => {
    const answer = [ai("k1", "pov"), ai("k2", "day_in_life"), ai("k3", "text_overlay")];
    expect(guardConcepts(answer, tavo)).toEqual({ source: "ai", concepts: answer });
  });

  it("one failed concept is replaced by the template of an unused format", () => {
    for (const bad of [
      ai("k2", "before_after", { hook: "Sunetul ăsta e viral acum." }),
      ai("k2", "before_after", { title: "x".repeat(61) }),
      ai("k2", "pov"),
      { id: "k2" },
    ]) {
      const result = guardConcepts([ai("k1", "pov"), bad, ai("k3", "text_overlay")], tavo);
      expect(result.source).toBe("ai");
      expect(result.concepts.map((concept) => concept.id)).toEqual(["k1", "k2", "k3"]);
      expect(new Set(result.concepts.map((concept) => concept.format)).size).toBe(3);
      expect(result.concepts[0].title).toBe("Model k1");
      expect(result.concepts[1].title).not.toBe("Model k2");
      expect(result.concepts.flatMap(conceptTexts).some(hasBannedWord)).toBe(false);
    }
  });

  it("two failures, or not three concepts, give the whole fallback", () => {
    const fallback = { source: "fallback", concepts: fallbackConcepts(tavo) };
    expect(guardConcepts([ai("k1", "pov"), ai("k2", "pov"), ai("k3", "pov")], tavo)).toEqual(fallback);
    expect(guardConcepts([ai("k1", "pov"), ai("k2", "before_after")], tavo)).toEqual(fallback);
    expect(guardConcepts(null, tavo)).toEqual(fallback);
    expect(guardConcepts([ai("k1", "pov", { caption: "Top performing. #ad" }), ai("k2", "day_in_life", { sound: "trending sound" }), ai("k3", "text_overlay")], tavo)).toEqual(fallback);
  });
});
