import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { CONCEPT_IDS, ConceptSchema, STUDIO_PRESET, StudioPlanSchema, type Concept } from "../../shared/contracts";
import { buildApp } from "../app";
import { generateConcepts } from "./generate";
import { conceptTexts, guardConcepts, hasBannedWord } from "./guards";
import type { SongInput } from "./input";
import { SONG_GROUPS, SONG_TEMPLATE_FORMATS, songFallbackConcepts, songFormatsFor, songTemplateConcept } from "./song-templates";

const preset: SongInput = { kind: "song", lang: "en", artist: STUDIO_PRESET.artist, label: STUDIO_PRESET.label, song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood };
const all = (input: SongInput): Concept[] => SONG_TEMPLATE_FORMATS.map((format, i) => songTemplateConcept(format, CONCEPT_IDS[i % 3], input));

describe("song templates", () => {
  it("three distinct formats, the same for the same song", () => {
    expect(new Set(songFormatsFor("Morenito")).size).toBe(3);
    expect(songFormatsFor(" morenito ")).toEqual(songFormatsFor("Morenito"));
    const concepts = songFallbackConcepts(preset);
    expect(concepts.map((concept) => concept.id)).toEqual(["k1", "k2", "k3"]);
    expect(songFallbackConcepts(preset)).toEqual(concepts);
  });

  it("a fallback song plan is one movement, one routine and one faceless format", () => {
    for (const title of ["Morenito", "Altă piesă", "x", "Summer Song 2", "a b c"]) {
      const formats = songFormatsFor(title);
      for (const group of Object.values(SONG_GROUPS)) expect(formats.filter((format) => (group as readonly string[]).includes(format))).toHaveLength(1);
      expect(new Set(songFormatsFor(title, 5)).size).toBe(5);
    }
  });

  it("every template fits the contract, in both languages, also with the longest values", () => {
    const longest = { ...preset, song: "S".repeat(80), mood: "m ".repeat(60).trim() };
    for (const input of [preset, { ...preset, lang: "ro" as const }, longest, { ...longest, lang: "ro" as const }]) {
      for (const concept of all(input)) {
        const parsed = ConceptSchema.safeParse(concept);
        expect(parsed.success, `${input.lang} ${concept.format}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
      }
    }
  });

  it("no concept names the artist or the label, none carries a banned word or an amount", () => {
    for (const input of [preset, { ...preset, lang: "ro" as const }]) {
      for (const text of all(input).flatMap(conceptTexts)) {
        expect(text).not.toContain(STUDIO_PRESET.artist);
        expect(text).not.toContain(STUDIO_PRESET.label);
        expect(hasBannedWord(text), text).toBe(false);
        expect(text).not.toMatch(/€|\bEUR\b|\beuro\b/i);
      }
      // The plan is interface copy: no exclamation mark. The creator's own words may carry one.
      for (const concept of all(input)) {
        for (const text of [concept.title, concept.hook, ...concept.beats, concept.sound, concept.whyItFits]) expect(text).not.toMatch(/[!?]/);
      }
    }
  });

  it("whyItFits rests on the mood line; the sound is a direction, not the title", () => {
    for (const concept of all(preset)) {
      expect(concept.whyItFits).toContain('The mood is "Latin pop, summer".');
      expect(concept.sound).not.toContain("Morenito");
    }
    expect(all({ ...preset, lang: "ro" })[0].whyItFits).toContain("Starea piesei: „Latin pop, summer”.");
  });

  it("a typed song or mood with a banned word is not repeated", () => {
    const input = { ...preset, song: "Viral Hit", mood: "the best trending summer sound" };
    for (const text of all(input).flatMap(conceptTexts)) expect(hasBannedWord(text), text).toBe(false);
  });

  it("the seam and the guards take the song input", async () => {
    expect(await generateConcepts(preset)).toEqual({ source: "fallback", concepts: songFallbackConcepts(preset) });
    const [a, b, c] = songFormatsFor(preset.song, 5);
    const answer = [songTemplateConcept(a, "k1", preset), { id: "k2" }, songTemplateConcept(c, "k3", preset)];
    const guarded = guardConcepts(answer, preset);
    expect(guarded.source).toBe("ai");
    expect(new Set(guarded.concepts.map((concept) => concept.format)).size).toBe(3);
    expect(guarded.concepts[1].format).toBe(b);
    expect(guardConcepts([], preset)).toEqual({ source: "fallback", concepts: songFallbackConcepts(preset) });
  });
});

describe("POST /api/studio/plan", () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({ webDist: "/nonexistent", committedCache: false });
  });
  afterAll(async () => {
    await app.close();
  });
  const plan = (payload: unknown) => app.inject({ method: "POST", url: "/api/studio/plan", payload: payload as object });

  it("the preset: three concepts, the artist and label from the preset, no offer involved", async () => {
    const res = await plan({ song: "Morenito", mood: "Latin pop, summer", lang: "en" });
    expect(res.statusCode).toBe(200);
    const body = StudioPlanSchema.parse(res.json());
    expect(body).toMatchObject({ artist: "INNA", label: "Global Records", song: "Morenito", mood: "Latin pop, summer", source: "fallback", lang: "en" });
    expect(new Set(body.concepts.map((concept) => concept.format)).size).toBe(3);
    expect(JSON.stringify(body.concepts)).toContain("Morenito");
    expect(JSON.stringify(body.concepts)).not.toContain("INNA");
    // Layer 2 fields: kept under an id, strategy only unless the label opts in.
    expect(body).toMatchObject({ mediaPolicy: "strategy_only", previewConceptId: null, previewAvailableFor: [], preview: { status: "none" } });
    expect(body.planId).toMatch(/^sp_/);
  });

  it("another song and mood, in Romanian; the input is trimmed", async () => {
    const res = await plan({ song: "  Altă piesă  ", mood: " dans, noapte ", lang: "ro" });
    const body = StudioPlanSchema.parse(res.json());
    expect(body).toMatchObject({ artist: "INNA", song: "Altă piesă", mood: "dans, noapte", lang: "ro" });
    expect(body.concepts[0].whyItFits).toContain("Starea piesei: „dans, noapte”.");
  });

  it("the artist cannot be changed by the request", async () => {
    const body = StudioPlanSchema.parse((await plan({ song: "Morenito", mood: "Latin pop, summer", lang: "en", artist: "Someone Else" })).json());
    expect(body.artist).toBe("INNA");
  });

  it("a request outside the limits answers 400", async () => {
    for (const payload of [
      { song: "", mood: "x", lang: "en" },
      { song: "   ", mood: "x", lang: "en" },
      { song: "x".repeat(81), mood: "x", lang: "en" },
      { song: "x", mood: "y".repeat(121), lang: "en" },
      { song: "x", mood: "y", lang: "fr" },
      { song: "x", lang: "en" },
    ]) {
      const res = await plan(payload);
      expect(res.statusCode, JSON.stringify(payload)).toBe(400);
      expect(res.json().error.code).toBe("invalid_request");
    }
  });
});
