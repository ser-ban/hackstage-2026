// Model call 3 with a scripted adapter: no network. What the guards do with each kind of answer.
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, STUDIO_PRESET, StudioPlanSchema, type Concept } from "../../shared/contracts";
import { AiRuntime } from "../ai/runtime";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { fallbackFor, formatOrderFor } from "./fallback";
import { generateConcepts } from "./generate";
import { conceptProblem, foreignName, normaliseConcept, soundNamesATitle } from "./guards";
import type { ContentInput, SongInput } from "./input";
import { CONCEPTS_JSON_SCHEMA, CONTENT_PROMPT_VERSION, CONTENT_SYSTEM, conceptsRequest, STUDIO_SYSTEM } from "./prompt";
import { inputHash, SAVED_RUNS_FOLDER, savedRunKey, SavedRunSchema, SavedRuns, writeSavedRun } from "./saved-runs";

const tavo: ContentInput = {
  offerId: "off_demo_tavo",
  lang: "ro",
  brief: {
    title: "Lansare băutură energizantă fără zahăr",
    text: "Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. 12.000 EUR.",
  },
  brandName: "ZMEU Energy",
  deliverable: { type: "tiktok_video", qty: 1 },
  profile: {
    name: "TAVO",
    kind: "artist",
    niches: ["music"],
    city: "București",
    bio: "Artist trap din București. Concerte în cluburi și pe scenele mari de festival.",
    captions: ["Repetiții pentru sezonul de festivaluri, setul nou e gata", "Backstage la concertul din Cluj, sala plină", "Piesa nouă iese vineri"],
  },
};
const song: SongInput = { kind: "song", lang: "en", artist: STUDIO_PRESET.artist, label: STUDIO_PRESET.label, song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood };

type Raw = Omit<Concept, "id">;
/** What a model returns: no ids. Three formats, Romanian, inside every limit. */
const good: Raw[] = [
  {
    format: "pov",
    title: "Pregătire pentru repetiții",
    hook: "O doză ZMEU Energy stă lângă lista de piese",
    beats: ["Mâna deschide doza pe masa de repetiții", "Degetele bifează piesele din set", "Doza rămâne lângă lista completată"],
    onScreenText: ["fără zahăr", "setul e gata"],
    caption: "Îmi pregătesc setul de festival cu ZMEU Energy fără zahăr. #ad",
    sound: "trap instrumental, tempo mediu, bas discret",
    whyItFits: "TAVO scrie despre repetiții pentru sezonul de festivaluri și este artist trap din București.",
  },
  {
    format: "product_in_hand",
    title: "Doza în mâini, înainte de set",
    hook: "Mâinile rotesc doza ZMEU Energy în lumina din culise",
    beats: ["Mâinile țin doza în fața unei perdele de culise", "Degetul deschide capacul dozei", "Mâinile așază doza pe o ladă de echipament"],
    onScreenText: ["ZMEU Energy", "înainte de set"],
    caption: "Țin ZMEU Energy aproape înainte să urc pe scenă. #ad",
    sound: "trap instrumental, tempo lent, sunet de sală în fundal",
    whyItFits: "TAVO a postat din backstage la concertul din Cluj, iar brieful vorbește despre sezonul de festivaluri.",
  },
  {
    format: "text_overlay",
    title: "Pauză între probe",
    hook: "O doză ZMEU Energy pe podeaua studioului",
    beats: ["Mâna pune doza lângă cablul microfonului", "Textul apare peste doza nemișcată", "Mâna ridică doza de lângă cablu"],
    onScreenText: ["pauză între probe", "fără zahăr"],
    caption: "Fac o pauză între probe cu ZMEU Energy. #ad",
    sound: "instrumental lent, sunet ambiental de studio",
    whyItFits: "TAVO anunță o piesă nouă vineri, deci filmarea din studio vine firesc pe pagina lui.",
  },
];
const withSlot = (index: number, over: Partial<Raw>): Raw[] => good.map((concept, i) => (i === index ? { ...concept, ...over } : concept));

const liveAi = (steps: FakeStep[], env: Record<string, string> = {}) => {
  const adapter = fakeAdapter(steps);
  return { adapter, ai: new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "live", ...env }, adapters: [adapter] }) };
};
const answer = (concepts: unknown): FakeStep => ({ kind: "ok", data: { concepts } });

describe("the request", () => {
  it("names the task, carries the strict schema and the 8 000 ms timeout", () => {
    const deal = conceptsRequest(tavo);
    expect(deal).toMatchObject({ task: "content_plan", system: CONTENT_SYSTEM, timeoutMs: 8_000, jsonSchema: CONCEPTS_JSON_SCHEMA });
    expect(deal.user).toContain("Language: ro");
    expect(deal.user).toContain("Brand: ZMEU Energy");
    expect(deal.user).toContain("caption 2: Backstage la concertul din Cluj, sala plină");
    const studio = conceptsRequest(song);
    expect(studio).toMatchObject({ task: "studio_plan", system: STUDIO_SYSTEM, timeoutMs: 8_000 });
    expect(studio.user).toContain("title: Morenito");
    expect(studio.user).toContain("mood: Latin pop, summer");
  });

  it("the schema is strict at every level and the prompts carry no model id", () => {
    const walk = (node: unknown): void => {
      if (node === null || typeof node !== "object") return;
      const object = node as Record<string, unknown>;
      if (object.type === "object") {
        expect(object.additionalProperties).toBe(false);
        expect([...(object.required as string[])].sort()).toEqual(Object.keys(object.properties as object).sort());
      }
      Object.values(object).forEach(walk);
    };
    walk(CONCEPTS_JSON_SCHEMA);
    expect(`${CONTENT_SYSTEM}${STUDIO_SYSTEM}`).not.toMatch(/gpt-|claude-/i);
  });

  it("the model id is AI_CONTENT_MODEL when set, else the rerank model", async () => {
    const plain = liveAi([answer(good)]);
    await generateConcepts(tavo, { ai: plain.ai });
    expect(plain.ai.stats().calls[0]).toMatchObject({ task: "content_plan", model: "fake-rerank-model", outcome: "ok" });
    const own = liveAi([answer(good)], { AI_CONTENT_MODEL: "fake-content-model" });
    await generateConcepts(song, { ai: own.ai });
    expect(own.ai.stats().calls[0]).toMatchObject({ task: "studio_plan", model: "fake-content-model" });
  });
});

describe("generateConcepts with a model", () => {
  it("a valid answer passes as ai, with ids by position, in one call", async () => {
    const { ai, adapter } = liveAi([answer(good)]);
    const result = await generateConcepts(tavo, { ai });
    expect(result.source).toBe("ai");
    expect(result.concepts).toEqual(good.map((concept, i) => ({ id: ["k1", "k2", "k3"][i], ...concept })));
    expect(adapter.requests).toHaveLength(1);
  });

  const replaced: Array<[string, Raw[]]> = [
    ["a banned word", withSlot(1, { hook: "Clipul ăsta e viral pe pagina lui" })],
    ["a hype word of the copy rules", withSlot(1, { caption: "The best drink before a set. #ad" })],
    ["a duplicate format", withSlot(1, { format: "pov" })],
    ["an over-long field", withSlot(1, { title: "T".repeat(61) })],
    ["too few beats", withSlot(1, { beats: ["Un singur cadru", "Al doilea cadru"] })],
    ["a sound shaped like a real song title", withSlot(1, { sound: '"Blinding Lights" by The Weeknd, refrenul' })],
    ["a sound that names two capitalised words", withSlot(1, { sound: "Dragostea Din Tei, primele secunde" })],
    ["a name from outside the input", withSlot(1, { hook: "Doza stă pe masă lângă biletele de la Untold" })],
    ["an amount of money", withSlot(1, { caption: "Doar 5 lei doza de ZMEU Energy. #ad" })],
    ["an exclamation mark", withSlot(1, { hook: "Deschide doza acum!" })],
    ["an em dash", withSlot(1, { hook: "Doza stă pe masă — și așteaptă" })],
    ["another hashtag", withSlot(1, { caption: "Pauză între probe. #fyp #ad" })],
  ];
  for (const [what, concepts] of replaced) {
    it(`${what}: that concept is replaced by the template of an unused format`, async () => {
      const { ai } = liveAi([answer(concepts)]);
      const result = await generateConcepts(tavo, { ai });
      expect(result.source).toBe("ai");
      expect(result.concepts[0]).toEqual({ id: "k1", ...good[0] });
      expect(result.concepts[2]).toEqual({ id: "k3", ...good[2] });
      const spare = formatOrderFor(tavo).filter((format) => format !== "pov" && format !== "text_overlay")[0];
      expect(result.concepts[1].id).toBe("k2");
      expect(result.concepts[1].format).toBe(spare);
      expect(result.concepts[1].title).not.toBe(good[1].title);
      expect(new Set(result.concepts.map((concept) => concept.format)).size).toBe(3);
      for (const concept of result.concepts) expect(conceptProblem(concept, tavo), JSON.stringify(concept)).toBeNull();
    });
  }

  it("two failed concepts give the whole template plan", async () => {
    const { ai } = liveAi([answer(withSlot(0, { sound: "Blinding Lights" }).map((c, i) => (i === 2 ? { ...c, title: "x".repeat(70) } : c)))]);
    expect(await generateConcepts(tavo, { ai })).toEqual({ source: "fallback", concepts: fallbackFor(tavo) });
  });

  it("not three concepts, or not a list, give the template plan", async () => {
    for (const data of [good.slice(0, 2), [...good, good[0]], "three ideas", null]) {
      const { ai } = liveAi([answer(data)]);
      expect((await generateConcepts(tavo, { ai })).source).toBe("fallback");
    }
  });

  it("a provider error or bad JSON gives the template plan, with no retry here", async () => {
    for (const step of [{ kind: "provider_error" }, { kind: "invalid_json" }] as FakeStep[]) {
      const { ai, adapter } = liveAi([step, answer(good)]);
      expect(await generateConcepts(tavo, { ai })).toEqual({ source: "fallback", concepts: fallbackFor(tavo) });
      expect(adapter.requests).toHaveLength(1);
    }
  });

  it("a call that hangs is cut at the timeout and answered from the templates", async () => {
    const { ai } = liveAi([{ kind: "hang" }]);
    const started = Date.now();
    const result = await generateConcepts(tavo, { ai, timeoutMs: 40 });
    expect(result.source).toBe("fallback");
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(ai.stats().calls[0]).toMatchObject({ task: "content_plan", outcome: "timeout" });
  });

  it("the kill switch: in cache_only the model is not called", async () => {
    const { ai, adapter } = liveAi([answer(good)]);
    ai.setMode("cache_only");
    expect((await generateConcepts(tavo, { ai })).source).toBe("fallback");
    expect(adapter.requests).toHaveLength(0);
    expect((await generateConcepts(tavo)).source).toBe("fallback");
  });

  it("two failed calls in a row open the breaker, and the templates keep answering", async () => {
    const { ai, adapter } = liveAi([{ kind: "provider_error" }]);
    await generateConcepts(tavo, { ai });
    await generateConcepts(tavo, { ai });
    expect(ai.stats().breaker).toBe("open");
    expect((await generateConcepts(tavo, { ai })).source).toBe("fallback");
    expect(adapter.requests).toHaveLength(2);
  });
});

describe("the studio through the same call", () => {
  const songGood: Raw[] = [
    {
      format: "pov",
      title: "Cold glass, warm light",
      hook: "A hand sets a cold glass on a sunlit table",
      beats: ["Fingers trace a ring of water on the table", "A hand turns the glass as the chorus begins", "The glass catches a patch of afternoon light"],
      onScreenText: ["Morenito", "summer afternoon"],
      caption: "I filmed a cold glass in the afternoon with Morenito playing. #ad",
      sound: "the chorus, first 15 seconds",
      whyItFits: "The sunlit glass and the warm afternoon suit the Latin pop, summer mood.",
    },
    {
      format: "product_in_hand",
      title: "A paper fan",
      hook: "A folded paper fan fills the frame",
      beats: ["Hands open the fan on the first beat", "The fan turns from side to side with the rhythm", "Fingers fold it closed as the chorus starts"],
      onScreenText: ["Morenito", "open on the beat"],
      caption: "I opened and closed a paper fan to Morenito. #ad",
      sound: "the first 15 seconds, including the chorus",
      whyItFits: "The quick movement of the fan suits the Latin pop, summer mood.",
    },
    {
      format: "before_after",
      title: "A sunlit windowsill",
      hook: "A bare windowsill sits in a square of sunlight",
      beats: ["A hand places a small plant on the sill", "The same frame holds while the leaves move", "A hand turns the pot toward the light"],
      onScreenText: ["Morenito", "turned toward the sun"],
      caption: "I turned a small plant toward the sun with Morenito playing. #ad",
      sound: "the chorus, first 15 seconds",
      whyItFits: "The sunlight and the slow movement suit the summer mood of the song.",
    },
  ];
  const songSlot = (over: Partial<Raw>): Raw[] => songGood.map((concept, i) => (i === 1 ? { ...concept, ...over } : concept));

  it("a valid answer passes as ai under the task studio_plan", async () => {
    const { ai } = liveAi([answer(songGood)]);
    const result = await generateConcepts(song, { ai });
    expect(result.source).toBe("ai");
    expect(result.concepts.map((concept) => concept.title)).toEqual(songGood.map((concept) => concept.title));
    expect(ai.stats().calls[0].task).toBe("studio_plan");
  });

  it("a concept that names the artist or the label is replaced", async () => {
    for (const over of [{ hook: "A poster of INNA hangs over the desk" }, { caption: "My take on the new Inna single. #ad" }, { whyItFits: "It suits a Global Records summer release." }]) {
      const { ai } = liveAi([answer(songSlot(over))]);
      const result = await generateConcepts(song, { ai });
      expect(result.source).toBe("ai");
      expect(JSON.stringify(result.concepts)).not.toMatch(/inna|global records/i);
      expect(result.concepts[1].title).not.toBe(songGood[1].title);
    }
  });

  it("a sound that writes the song title is replaced", async () => {
    const { ai } = liveAi([answer(songSlot({ sound: "the chorus of Morenito, 15 seconds" }))]);
    const result = await generateConcepts(song, { ai });
    expect(result.concepts[1].sound).not.toContain("Morenito");
    expect(result.concepts[1].title).not.toBe(songGood[1].title);
  });
});

describe("guard helpers", () => {
  it("normaliseConcept trims, cuts extra items and fixes the disclosure", () => {
    const tidied = normaliseConcept(
      { ...good[0], title: "  Pregătire  ", beats: ["a.", "b", "c", "d", "e", "f"], onScreenText: ["1", "2", "3", "4"], caption: "#ad Îmi pregătesc setul" },
      "k1",
    ) as Concept;
    expect(tidied.title).toBe("Pregătire");
    expect(tidied.beats).toEqual(["a", "b", "c", "d", "e"]);
    expect(tidied.onScreenText).toHaveLength(3);
    expect(tidied.caption).toBe("Îmi pregătesc setul. #ad");
    expect((normaliseConcept({ ...good[0], caption: "Pauză între probe. #ad" }, "k2") as Concept).caption).toBe("Pauză între probe. #ad");
  });

  it("soundNamesATitle tells a direction from a title", () => {
    for (const direction of ["instrumental trap, ritm rar, bas apăsat", "upbeat trap instrumental, 140 bpm feel", "the chorus, first 15 seconds", "Latin pop instrumental, medium tempo", "refrenul, primele 15 secunde"]) {
      expect(soundNamesATitle(direction), direction).toBe(false);
    }
    for (const title of ['"Blinding Lights"', "Dragostea Din Tei", "the hit by Dua", "ceva de la Smiley", "Smiley - Acasă", "piesa „Vara asta”"]) {
      expect(soundNamesATitle(title), title).toBe(true);
    }
  });

  it("foreignName accepts the names of the input, also inflected, and flags the others", () => {
    expect(foreignName(["Doza ZMEU Energy stă lângă geanta lui TAVO, la Cluj", "POV: pe TikTok, vineri"], tavo)).toBeNull();
    expect(foreignName(["Culisele Clujului și scena Constanței"], tavo)).toBeNull();
    expect(foreignName(["Doza stă lângă biletele de la Untold"], tavo)).toBe("Untold");
    expect(foreignName(["O doză de Red Bull pe masă"], tavo)).toBe("Red");
    expect(foreignName(["Text pe ecran: Fără zahăr. Apoi doza."], tavo)).toBeNull();
  });
});

describe("saved runs", () => {
  const concepts = good.map((concept, i) => ({ id: (["k1", "k2", "k3"] as const)[i], ...concept }));

  it("a saved run answers for exactly its input, in every mode, as ai", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "saved-runs-"));
    const file = writeSavedRun(dir, tavo, concepts, "2026-12-12T10:00:00.000Z");
    expect(path.basename(file)).toBe("off_demo_tavo.json");
    const saved = SavedRuns.load(dir);
    expect(saved.size).toBe(1);
    expect(saved.find(tavo)).toEqual(concepts);
    // The model is not called when a saved run exists, and cache_only still serves it.
    const { ai, adapter } = liveAi([answer(good)]);
    ai.setMode("cache_only");
    expect(await generateConcepts(tavo, { ai, saved })).toEqual({ source: "ai", concepts });
    expect(adapter.requests).toHaveLength(0);
    expect(ai.stats().cacheHits).toBe(1);
    // Another input under the same key, or another offer, is not answered from the file.
    expect(saved.find({ ...tavo, brandName: "Brumela" })).toBeNull();
    expect(saved.find({ ...tavo, offerId: "off_other" })).toBeNull();
    expect(inputHash(tavo)).not.toBe(inputHash({ ...tavo, brandName: "Brumela" }));
  });

  it("a file made with another prompt, or unreadable, is ignored", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "saved-runs-"));
    const file = writeSavedRun(dir, tavo, concepts, "2026-12-12T10:00:00.000Z");
    const run = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify({ ...run, promptVersion: "older" }));
    mkdirSync(path.join(dir, SAVED_RUNS_FOLDER), { recursive: true });
    writeFileSync(path.join(dir, SAVED_RUNS_FOLDER, "broken.json"), "{");
    expect(SavedRuns.load(dir).size).toBe(0);
    expect(SavedRuns.load(path.join(dir, "nowhere")).size).toBe(0);
  });

  it("keys: the offer id, or the studio song with its language", () => {
    expect(savedRunKey(tavo)).toBe("off_demo_tavo");
    expect(savedRunKey(song)).toBe("studio_en_morenito");
    expect(savedRunKey({ ...song, lang: "ro", song: "Altă piesă" })).toBe("studio_ro_alta_piesa");
  });

  it("every committed saved run parses and was made with the current prompt", () => {
    const dir = path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER);
    const files = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".json")) : [];
    for (const name of files) {
      const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
      expect(`${run.key}.json`).toBe(name);
      expect(run.promptVersion, `${name}: re-run server/content/warm.ts`).toBe(CONTENT_PROMPT_VERSION);
      expect(new Set(run.concepts.map((concept) => concept.format)).size).toBe(3);
    }
  });
});

describe("the endpoints with a model", () => {
  const appWith = (steps: FakeStep[]) =>
    buildApp({ webDist: "/nonexistent", committedCache: false, adapters: [fakeAdapter(steps)], env: { ...FAKE_ENV, AI_MODE: "live" } });

  it("the content plan is written by the model, shows in the stats, and the kill switch falls back", async () => {
    const app = await appWith([answer(good)]);
    try {
      const plan = ContentPlanSchema.parse((await app.inject({ method: "GET", url: "/api/offers/off_demo_tavo/content-plan" })).json());
      expect(plan.source).toBe("ai");
      expect(plan.concepts.map((concept) => concept.title)).toEqual(good.map((concept) => concept.title));
      const stats = (await app.inject({ method: "GET", url: "/api/admin/stats" })).json();
      expect(stats.calls.at(-1)).toMatchObject({ task: "content_plan", outcome: "ok" });

      await app.inject({ method: "POST", url: "/api/admin/ai-mode", payload: { mode: "cache_only" } });
      await app.inject({ method: "POST", url: "/api/admin/reset" });
      const off = ContentPlanSchema.parse((await app.inject({ method: "GET", url: "/api/offers/off_demo_tavo/content-plan" })).json());
      expect(off.source).toBe("fallback");
    } finally {
      await app.close();
    }
  });

  it("with no key at all, the stage offers and the studio preset are answered from the saved runs", async () => {
    const dir = path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER);
    const read = (name: string) => SavedRunSchema.parse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
    const app = await buildApp({ webDist: "/nonexistent" });
    try {
      for (const id of ["off_demo_tavo", "off_demo_ada"]) {
        const plan = ContentPlanSchema.parse((await app.inject({ method: "GET", url: `/api/offers/${id}/content-plan` })).json());
        expect(plan.source, id).toBe("ai");
        expect(plan.lang).toBe("ro");
        expect(plan.concepts).toEqual(read(`${id}.json`).concepts);
      }
      for (const lang of ["en", "ro"]) {
        const res = await app.inject({ method: "POST", url: "/api/studio/plan", payload: { song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood, lang } });
        const plan = StudioPlanSchema.parse(res.json());
        expect(plan.source, lang).toBe("ai");
        expect(plan.concepts).toEqual(read(`studio_${lang}_morenito.json`).concepts);
        expect(JSON.stringify(plan.concepts)).not.toMatch(/inna|global records/i);
      }
      // The same concepts after a reset, and another song still gets the templates.
      await app.inject({ method: "POST", url: "/api/admin/reset" });
      const again = ContentPlanSchema.parse((await app.inject({ method: "GET", url: "/api/offers/off_demo_tavo/content-plan" })).json());
      expect(again.concepts).toEqual(read("off_demo_tavo.json").concepts);
      const other = await app.inject({ method: "POST", url: "/api/studio/plan", payload: { song: "Altă piesă", mood: "dans", lang: "ro" } });
      expect(StudioPlanSchema.parse(other.json()).source).toBe("fallback");
      expect(ContentPlanSchema.parse((await app.inject({ method: "GET", url: "/api/offers/off_seed_oana/content-plan" })).json()).source).toBe("fallback");
    } finally {
      await app.close();
    }
  });

  it("a failing provider never gives a 5xx: the studio answers from the templates", async () => {
    const app = await appWith([{ kind: "provider_error" }]);
    try {
      const res = await app.inject({ method: "POST", url: "/api/studio/plan", payload: { song: "Morenito", mood: "Latin pop, summer", lang: "en" } });
      expect(res.statusCode).toBe(200);
      expect(StudioPlanSchema.parse(res.json()).source).toBe("fallback");
    } finally {
      await app.close();
    }
  });
});
