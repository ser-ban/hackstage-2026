// The talking clip's recipe from the study of 12 Dec (docs/15-content-addon.md section 21): how
// the spoken line is written and repaired, how a take of the voice is picked among eight, and
// what the still and the motion prompt ask for. Scripted adapters; one real voice file.
import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, type ContentPlan, type ContentPreview } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { inspectConcepts } from "./guards";
import { contentInputFor } from "./input";
import type { ImageAdapter, TalkAdapter } from "./preview-adapters";
import { CONTENT_SYSTEM } from "./prompt";
import { SavedRuns } from "./saved-runs";
import { LINE_RULES, sentencesForVoice, sentencesOf, talkingLineProblems, withoutBreakingCommas } from "./spoken-line";
import { syllablesOf, syllablesOfWord } from "./syllables";
import { judgeTake, measureFromSilences, measureTake, MORE_TAKE_SEEDS, pickTake, TAKE_SEEDS, type TakeMeasure } from "./take-pick";
import { ffmpegAvailable } from "./transcode";
import { DEFAULT_TALK_MOTION, talkMotionStyle } from "./talk-scene";
import { loadPronunciation, talkSpokenText, type VoiceAdapter } from "./voice";

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "recipe-test-"));
const APPROVED = ["Mai trec o dată prin set înainte de repetiție.", "Zmeu Energy, fără zahăr!", "Îmi iau doza asta când repet piesele!"];
const CRITICISED = ["Sunt la Hackstage, în București.", "Zmeu Energy, fără zahăr!", "Asta mă ține treaz până dimineață!"];

describe("syllables, counted roughly", () => {
  it("counts a diphthong once, a final short i not at all, and the brand words as they are said", () => {
    // A rough count: "repetiție" has five and is counted as four, which is close enough to tell a fragment from a sentence.
    expect(["doza", "București", "ochi", "repetiție", "zahăr", "treaz", "dimineață", "Energy", "Hackstage", "Zmeu"].map(syllablesOfWord)).toEqual([2, 3, 1, 4, 2, 1, 4, 3, 2, 1]);
    // The numbers of the study.
    expect(syllablesOf("Sunt la Hackstage în București.")).toBe(8);
    expect(syllablesOf("Zmeu Energy, fără zahăr!")).toBe(8);
    expect(syllablesOf("Asta mă ține treaz până dimineață!")).toBe(12);
    expect(syllablesOf("Momentul 1 din ziua mea.")).toBe(9);
    expect(syllablesOf("")).toBe(0);
  });
});

describe("the spoken line of a talking clip", () => {
  it("a comma that would make the voice stop and start is taken out of what is sent; the brand phrase keeps its own", () => {
    expect(withoutBreakingCommas("Sunt la Hackstage, în București.", true)).toBe("Sunt la Hackstage în București.");
    expect(withoutBreakingCommas("Zmeu Energy, fără zahăr!", false, "ZMEU Energy")).toBe("Zmeu Energy, fără zahăr!");
    expect(withoutBreakingCommas("Mai trag un set, ultimul!", false)).toBe("Mai trag un set ultimul!");
    expect(withoutBreakingCommas("Cu Fuguța, mi-am luat prânzul înainte să ies.", false, "Fuguța")).toBe("Cu Fuguța mi-am luat prânzul înainte să ies.");
    // One comma too many: both go when each leaves a fragment; a comma between two full halves stays.
    expect(withoutBreakingCommas("Am luat Zmeu Energy, fără zahăr, și setlistul.", false, "ZMEU Energy")).toBe("Am luat Zmeu Energy fără zahăr și setlistul.");
    expect(withoutBreakingCommas("Cu Zmeu Energy fără zahăr, îmi pregătesc geanta de sală.", false)).toBe("Cu Zmeu Energy fără zahăr, îmi pregătesc geanta de sală.");
    expect(withoutBreakingCommas("Nicio virgulă aici.", false)).toBe("Nicio virgulă aici.");
    // Measured for Romanian only: an English line is sent as written.
    expect(sentencesForVoice(["Honestly, I needed this.", "Fine, one more take."], "en")).toEqual(["Honestly, I needed this.", "Fine, one more take."]);
  });

  it("the text sent to the voice: the table, one sentence per paragraph, a full stop first, and the repaired commas", () => {
    const table = loadPronunciation(DEFAULT_DATA_DIR);
    expect(talkSpokenText(CRITICISED, table, { lang: "ro", brand: "ZMEU Energy" })).toBe("Sunt la Hackstage în București.\n\nZmeu Energy, fără zahăr!\n\nAsta mă ține treaz până dimineață!");
    expect(talkSpokenText(["Recunosc, am emoții azi!", "Cu ZMEU Energy, fără zahăr, mai pun una pe beat."], table, { lang: "ro", brand: "ZMEU Energy" })).toBe("Recunosc am emoții azi.\n\nCu Zmeu Energy fără zahăr mai pun una pe beat.");
    // Without a language nothing is repaired: the saved takes were made from the text as written.
    expect(talkSpokenText(CRITICISED, table)).toBe("Sunt la Hackstage, în București.\n\nZmeu Energy, fără zahăr!\n\nAsta mă ține treaz până dimineață!");
    expect(talkSpokenText(["Honestly, I needed this!", "Fine, one more take."], table, { lang: "en" })).toBe("Honestly, I needed this.\n\nFine, one more take.");
  });

  it("what no comma repairs is a problem: an opening outside 8 to 16 syllables, a sentence that is a fragment, one too long for a breath", () => {
    expect(LINE_RULES).toMatchObject({ openingMin: 8, openingMax: 16, sentenceMin: 8, fragmentMin: 5 });
    expect(talkingLineProblems(APPROVED, "ro")).toEqual([]);
    expect(talkingLineProblems(CRITICISED, "ro")).toEqual([]);
    expect(sentencesOf(["Sunt la sală, după birou. Mai trag un set, ultimul!"])).toEqual(["Sunt la sală, după birou.", "Mai trag un set, ultimul!"]);
    expect(talkingLineProblems(["Sunt la sală, după birou.", "Mai trag un set, ultimul!"], "ro")).toEqual(['a sentence of 7 syllables is a fragment: "Mai trag un set, ultimul!"']);
    expect(talkingLineProblems(["Gata.", "Am luat ZMEU Energy în geantă pentru drum."], "ro")[0]).toMatch(/^the opening sentence has 2 syllables, not 8 to 16/);
    expect(talkingLineProblems(["Iar plec în ultima clipă.", "Hai că ajung!"], "ro")).toEqual(['a sentence of 4 syllables is a fragment: "Hai că ajung!"']);
    expect(talkingLineProblems(["Iar plec în ultima clipă.", "Măcar am doza asta în geanta de sală și în rucsacul de festival pentru drumul de mâine dimineață."], "ro")[0]).toMatch(/too long for one breath/);
    // English is not judged: nothing was measured for it.
    expect(talkingLineProblems(["Fine.", "Go!"], "en")).toEqual([]);
  });

  const dataset = loadDataset();
  const offer = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "test" }).get("off_demo_tavo")!;
  const input = contentInputFor(offer, dataset);

  it("the guard: a concept with the creator on camera whose lines are fragments is replaced; a faceless one is not judged by this rule; saved runs still answer", () => {
    const saved = SavedRuns.load(DEFAULT_DATA_DIR).find(input)!;
    expect(saved).not.toBeNull();
    const flowing = [
      ["Iar plec în ultima clipă.", "Măcar am ZMEU Energy în geacă.", "Hai că ajung la timp de data asta!"],
      ["Vreau doar cinci minute de pauză.", "Cu ZMEU Energy lângă mine, în studio.", "Voi ce faceți în pauza dintre probe?"],
    ];
    const plan = saved.map((concept, i) => (concept.previewable ? concept : { ...concept, voiceover: flowing[i % 2] }));
    expect(inspectConcepts(plan, input)).toMatchObject({ source: "ai", problems: [] });
    const onCamera = plan.find((concept) => !concept.previewable)!;
    const choppy = plan.map((concept) => (concept.id === onCamera.id ? { ...concept, voiceover: ["Iar plec în ultima clipă.", "Măcar am ZMEU Energy.", "Hai că ajung!"] } : concept));
    const report = inspectConcepts(choppy, input);
    expect(report.problems).toHaveLength(1);
    expect(report.problems[0]).toMatch(new RegExp(`^${onCamera.id}: a sentence of \\d syllables is a fragment`));
    // The same short lines off camera are a voice-over, which is another voice and another rule.
    const faceless = plan.find((concept) => concept.previewable)!;
    const short = plan.map((concept) => (concept.id === faceless.id ? { ...concept, voiceover: ["Repetițiile lungi au regula lor.", "Pauză cu ZMEU Energy.", "Și gata!"] } : concept));
    expect(inspectConcepts(short, input).problems).toEqual([]);
  });

  it("the prompt asks for it: full sentences that flow, an opening with no comma, the brand inside a sentence", () => {
    expect(CONTENT_SYSTEM).toContain("With the creator on camera the lines are spoken in the clip in one take, and a voice reads short fragments as hard stops.");
    expect(CONTENT_SYSTEM).toContain("the opening sentence is one clause with no comma, 4 to 8 words");
    expect(CONTENT_SYSTEM).toContain('("Mai trag un set, ultimul!" is wrong)');
    expect(CONTENT_SYSTEM).toContain("Carry the brand inside a flowing sentence with a connective");
  });
});

describe("picking a take of the voice", () => {
  // The two takes of the study, as silencedetect gave them: stretches of speech and the pauses between.
  const take = (chunks: number[], pauses: number[], lead = 0.1): TakeMeasure => {
    let at = lead;
    const out: TakeMeasure = { chunks: [], pauses };
    chunks.forEach((length, i) => {
      out.chunks.push({ start: at, end: at + length });
      at += length + (pauses[i] ?? 0);
    });
    return out;
  };
  const approved = take([2.15, 0.75, 0.61, 1.69], [0.27, 0.17, 0.21]);
  const criticised = take([0.86, 0.52, 0.82, 0.57, 1.55], [0.18, 0.47, 0.26, 0.19]);

  it("the take the lead approved passes the five checks and the one he called robotic fails them", () => {
    const good = judgeTake(approved, APPROVED.join("\n\n"));
    expect(good).toMatchObject({ passes: true, reasons: [] });
    expect(good.pauseShare).toBeCloseTo(0.111, 2);
    expect(good.rate).toBeCloseTo(5.98, 1);
    const bad = judgeTake(criticised, "Sunt la Hackstage în București.\n\nZmeu Energy, fără zahăr!\n\nAsta mă ține treaz până dimineață!");
    expect(bad.passes).toBe(false);
    expect(bad.reasons).toEqual(["longest pause 0.47 s", "pauses are 20% of the line", "4 short stretches in a row", "5 stretches for 3 sentences and 1 commas", "5.17 syllables a second"]);
    expect(bad.score).toBeGreaterThan(good.score);
  });

  it("stretches under 0.08 s are not speech, and silences at the ends are not pauses", () => {
    const measured = measureFromSilences([[0, 0.12], [2.27, 2.54], [2.56, 2.9], [4.0, 4.5]], 4.5);
    expect(measured.chunks).toEqual([{ start: 0.12, end: 2.27 }, { start: 2.9, end: 4.0 }]);
    expect(measured.pauses.map((pause) => Number(pause.toFixed(2)))).toEqual([0.63]);
  });

  it("the lowest score among the takes that pass; with none passing, the lowest score of all; a take that could not be measured is last", () => {
    const verdict = (passes: boolean, score: number) => ({ passes, reasons: passes ? [] : ["x"], score, pauseShare: 0.1, rate: 6 });
    expect(pickTake([verdict(false, 0.5), verdict(true, 1.4), verdict(true, 1.1), null])).toBe(2);
    expect(pickTake([verdict(false, 2.5), verdict(false, 1.9), null])).toBe(1);
    expect(pickTake([null, verdict(false, 9)])).toBe(1);
    expect(pickTake([null, null])).toBe(-1);
    expect(pickTake([])).toBe(-1);
    expect(TAKE_SEEDS).toEqual([47, 11, 12, 7, 3, 21, 33, 58]);
    expect(new Set([...TAKE_SEEDS, ...MORE_TAKE_SEEDS]).size).toBe(16);
  });

  it.skipIf(!ffmpegAvailable())("measured with ffmpeg, the approved file gives the numbers of the study", () => {
    const measured = measureTake(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "consented-serban.mp3")))!;
    const near = (got: number[], want: number[]) => got.length === want.length && got.every((value, i) => Math.abs(value - want[i]) < 0.03);
    expect(near(measured.chunks.map((chunk) => chunk.end - chunk.start), [2.15, 0.75, 0.61, 1.69])).toBe(true);
    expect(near(measured.pauses, [0.27, 0.17, 0.21])).toBe(true);
    expect(judgeTake(measured, APPROVED.join("\n\n"))).toMatchObject({ passes: true });
    expect(measureTake(Buffer.from("not-a-take"))).toBeNull();
  });
});

describe("a live talking preview with the recipe", () => {
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
  const TALK: FakeStep = { kind: "ok", data: { setting: "Black flight cases and coiled cables stand behind them, in front of a dark curtain with warm stage light." } };
  // A real voice file, so the clip's length is known: 5.5 s.
  const VOICE = readFileSync(path.join(DEFAULT_DATA_DIR, "media", "off_demo_tavo-k1.mp3"));

  async function run(shares: (seed: number) => number | null, withTakes = true, env: Record<string, string> = {}) {
    const calls = { seeds: [] as Array<number | undefined>, texts: [] as string[], running: 0, most: 0, talk: [] as Array<{ prompt: string; audio: Buffer }>, sizes: [] as Array<string | undefined>, stills: [] as string[] };
    const tagged = (seed: number | undefined) => Buffer.concat([VOICE, Buffer.from(`seed:${seed ?? "none"}`)]);
    const image: ImageAdapter = { generate: async ({ prompt, size }) => (calls.stills.push(prompt), calls.sizes.push(size), JPEG) };
    const voice: VoiceAdapter = {
      kind: "cloned",
      async synthesize({ text, seed }) {
        calls.running += 1;
        calls.most = Math.max(calls.most, calls.running);
        await new Promise((resolve) => setTimeout(resolve, 15));
        calls.running -= 1;
        calls.seeds.push(seed);
        calls.texts.push(text);
        if (seed === 12) throw new Error("The voice provider answered 500.");
        return tagged(seed);
      },
    };
    const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
    const talk: TalkAdapter = { audio: "inline", submit: async ({ prompt, audio }) => (calls.talk.push({ prompt, audio }), job), status: async () => "completed", download: async () => Buffer.from("clip") };
    // The fake measure reads the seed back from the take and answers what the test scripted for it.
    const takes = (mp3: Buffer): TakeMeasure | null => {
      const seed = Number(/seed:(\d+)$/.exec(mp3.subarray(-12).toString("latin1"))?.[1]);
      const share = shares(seed);
      if (share === null) return null;
      // Three even stretches at six syllables a second with two equal pauses: only the pause share differs between takes.
      const span = syllablesOf(calls.texts[0]) / 6;
      const pause = (share * span) / 2;
      const speech = (span - 2 * pause) / 3;
      return { chunks: [0, 1, 2].map((i) => ({ start: i * (speech + pause), end: i * (speech + pause) + speech })), pauses: [pause, pause] };
    };
    const app = await buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      adapters: [fakeAdapter([TALK])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only", ...env },
      preview: { image, video: null, voice, talk, sound: null, takes: withTakes ? takes : null, publicBaseUrl: "https://app.example", pollMs: 5, capMs: 2_000, runtimeDir: tmp() },
    });
    try {
      const url = "/api/offers/off_demo_tavo/content-plan";
      const post = (to: string, payload?: unknown) => app.inject({ method: "POST", url: to, payload: payload as object | undefined });
      const plan = async (): Promise<ContentPlan> => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=manager` })).json());
      await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      const concept = (await plan()).concepts.find((item) => !item.previewable)!;
      await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
      await post("/api/admin/ai-mode", { mode: "live" });
      await post(`${url}/preview`, { actor: "manager" });
      let preview: ContentPreview | undefined;
      for (let i = 0; i < 400 && preview?.status !== "ready" && preview?.status !== "failed"; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        preview = (await plan()).preview;
      }
      return { calls, preview: preview as ContentPreview, concept, tagged };
    } finally {
      await app.close();
    }
  }

  it("eight takes, three at a time, each with its seed and the same text; the best of those that pass goes to the talking model", async () => {
    // Seed 12 fails to arrive, seed 7 cannot be measured, 21 is the best of the passing ones, 47 has a long pause.
    const { calls, preview, concept, tagged } = await run((seed) => (seed === 7 ? null : seed === 21 ? 0.06 : seed === 47 ? 0.3 : 0.1));
    expect(preview.status).toBe("ready");
    expect([...calls.seeds].sort((a, b) => (a as number) - (b as number))).toEqual([...TAKE_SEEDS].sort((a, b) => a - b));
    expect(calls.most).toBeLessThanOrEqual(3);
    expect(new Set(calls.texts).size).toBe(1);
    // The text as sent: each sentence a paragraph, the commas repaired for the voice, the brand as it is said.
    expect(calls.texts[0]).toBe(talkSpokenText(concept.voiceover, loadPronunciation(DEFAULT_DATA_DIR), { lang: "ro", brand: "ZMEU Energy" }));
    expect(calls.texts[0].split("\n\n")).toHaveLength(concept.voiceover.length);
    expect(calls.texts[0].split("\n\n")[0]).not.toContain(",");
    expect(calls.talk).toHaveLength(1);
    expect(calls.talk[0].audio.equals(tagged(21))).toBe(true);
  });

  it("when none of the eight passes, eight more are made once, and then the lowest score is used", async () => {
    const { calls, tagged } = await run((seed) => (seed === 29 ? 0.16 : 0.4));
    expect(calls.seeds).toHaveLength(16);
    expect(calls.talk[0].audio.equals(tagged(29))).toBe(true);
    // The number of takes in a round is a setting; one take switches the picking off.
    const three = await run((seed) => (seed === 11 ? 0.05 : 0.1), true, { ELEVENLABS_TALK_TAKES: "3" });
    expect([...three.calls.seeds].sort()).toEqual([11, 12, 47]);
    expect(three.calls.talk[0].audio.equals(three.tagged(11))).toBe(true);
    expect((await run(() => 0.1, true, { ELEVENLABS_TALK_TAKES: "1" })).calls.seeds).toEqual([undefined]);
  });

  it("without a way to measure a take (no ffmpeg) there is one take with no seed, as before", async () => {
    const { calls, tagged } = await run(() => null, false);
    expect(calls.seeds).toEqual([undefined]);
    expect(calls.talk[0].audio.equals(tagged(undefined))).toBe(true);
  });

  it("the still shows the body and both hands, and the motion is worded for the length of the voice and the place", async () => {
    const { calls } = await run(() => 0.1);
    expect(calls.sizes).toEqual(["1152x2048"]);
    expect(calls.stills[0]).toContain("seen from the knees up");
    expect(calls.stills[0]).toContain("Both hands are in the frame.");
    const motion = calls.talk[0].prompt;
    // A voice of 5.5 s: a short clip, one gesture and one shift of weight.
    expect(motion).toMatch(/^He talks to the camera with energy and a friendly smile, standing relaxed like a person chatting with a friend\. The place: /);
    expect(motion).toContain("Once, when he names the drink, he raises the can a little toward the camera and brings it back down.");
    expect(motion).not.toContain("Later he makes");
    expect(motion).toContain("from one leg to the other once over the clip");
    expect(motion).toContain("No repeated or rhythmic movements, no turning away.");
    // The alternatives are one setting away: the wordings of the two candidates, and the one before the study.
    const palm = (await run(() => 0.1, true, { FAL_TALK_MOTION: "palm" })).calls.talk[0].prompt;
    expect(palm).toContain("With his free hand he makes one small open-palm gesture near the middle of the clip and then lets it hang at his side again.");
    expect(palm).not.toContain("raises the can");
    const raise = (await run(() => 0.1, true, { FAL_TALK_MOTION: "raise" })).calls.talk[0].prompt;
    expect(raise).toContain("He shifts his weight from one leg to the other once, in the middle of the clip.");
    expect(raise).not.toContain("open-palm");
    expect((await run(() => 0.1, true, { FAL_TALK_MOTION: "still" })).calls.talk[0].prompt).toBe("He talks to the camera with energy and a natural, friendly smile, small natural head movement, lively eyes. The hand holding the can stays still.");
    expect(talkMotionStyle(undefined)).toBe(DEFAULT_TALK_MOTION);
    expect(DEFAULT_TALK_MOTION).toBe("gestures");
    expect(talkMotionStyle("nonsense")).toBe("gestures");
  });
});
