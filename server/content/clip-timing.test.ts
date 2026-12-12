// One timeline per clip, on the server: the voice is made first and the video is asked for a
// length that covers it. And the format guard: a faceless concept asks only for what hands and a
// product can show. Scripted adapters; the mp3s are files of the repository.
import { mkdtempSync, readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, type ContentPlan, type ContentPreview } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { mp3DurationMs } from "./captions";
import { CLIP_MAX_SECONDS, CLIP_TAIL_SECONDS, clipSecondsFor, holdSecondsFor } from "./clip-timing";
import { faceOnlyInShot, faceOnlyInSpeech, formatFitProblem, repairForFormat, withoutFaceActions } from "./format-fit";
import { conceptProblem, inspectConcepts, VOICEOVER_WORDS_FACELESS } from "./guards";
import { contentInputFor } from "./input";
import { createFalVideoAdapter, previewAdaptersFromEnv, promptExpansionFor, type ImageAdapter, type VideoAdapter } from "./preview-adapters";
import { finishScene, SCENE_SYSTEM } from "./preview-scene";
import { CONTENT_SYSTEM } from "./prompt";
import type { SoundAdapter } from "./sound";
import type { ClipTranscoder } from "./transcode";
import type { VoiceAdapter } from "./voice";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("clip-bytes-0123456789");
const SCENE: FakeStep = { kind: "ok", data: { still: "A hand holds a plain matte can next to a set list on a rehearsal room table, one lamp on.", motion: "The hand opens the can and holds it in frame." } };
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "timing-test-"));
// A real voice track of the repository: 5.5 s. Two of them end to end are a voice of 11 s.
const VOICE = readFileSync(path.join(DEFAULT_DATA_DIR, "media", "off_demo_tavo-k1.mp3"));
const VOICE_S = (mp3DurationMs(VOICE) as number) / 1000;

describe("the length the video is asked for", () => {
  it("covers the voice and a short tail, in whole seconds, inside what the model offers", () => {
    expect(clipSecondsFor(null)).toBe(5);
    expect(clipSecondsFor(0)).toBe(5);
    expect(clipSecondsFor(3_000)).toBe(5);
    expect(clipSecondsFor(4_600)).toBe(5);
    expect(clipSecondsFor(4_700)).toBe(6);
    // The three takes measured on 12 Dec: 6.5, 6.9 and 7.3 s. A clip of 5 s looped under each of them.
    expect([6_531, 6_922, 7_314].map((ms) => clipSecondsFor(ms))).toEqual([7, 8, 8]);
    expect(clipSecondsFor(9_600)).toBe(10);
    expect(clipSecondsFor(12_000)).toBe(CLIP_MAX_SECONDS);
    // The configured length is the shortest clip; a longest one can be set too.
    expect(clipSecondsFor(3_000, 7)).toBe(7);
    expect(clipSecondsFor(7_314, 7)).toBe(8);
    expect(clipSecondsFor(9_000, 5, 8)).toBe(8);
    expect(clipSecondsFor(null, 12, 10)).toBe(10);
  });

  it("a voice that the longest clip does not cover is held: the picture lasts as long as the voice and its tail", () => {
    expect(holdSecondsFor(null, 5)).toBeNull();
    expect(holdSecondsFor(6_531, 7)).toBeNull();
    expect(holdSecondsFor(6_600, 7)).toBeNull();
    expect(holdSecondsFor(11_000, 10)).toBeCloseTo(11 + CLIP_TAIL_SECONDS, 2);
    expect(holdSecondsFor(6_531, 5)).toBeCloseTo(6.93, 2);
  });
});

describe("a live faceless preview is made on one timeline", () => {
  async function run(voiceTrack: Buffer | null, env: Record<string, string> = {}) {
    const order: string[] = [];
    const seen = { seconds: [] as Array<number | undefined>, bed: [] as number[], hold: [] as Array<number | null | undefined> };
    const image: ImageAdapter = { generate: async () => (order.push("still"), JPEG) };
    const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
    const video: VideoAdapter = {
      submit: async ({ seconds }) => {
        order.push("video");
        seen.seconds.push(seconds);
        return job;
      },
      status: async () => "completed",
      download: async () => MP4,
    };
    const voice: VoiceAdapter | null = voiceTrack
      ? {
          kind: "cloned",
          synthesize: async () => {
            await new Promise((resolve) => setTimeout(resolve, 20));
            order.push("voice");
            return voiceTrack;
          },
        }
      : null;
    const sound: SoundAdapter = { make: async ({ seconds }) => (seen.bed.push(seconds), MP4) };
    const transcode: ClipTranscoder = { slim: async (clip, { holdTo }) => (seen.hold.push(holdTo), clip), padVoice: async (mp3) => mp3 };
    const app = await buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      adapters: [fakeAdapter([SCENE])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only", ...env },
      preview: { image, video, voice, sound, transcode, publicBaseUrl: "https://app.example", pollMs: 5, capMs: 2_000, runtimeDir: tmp() },
    });
    try {
      const url = "/api/offers/off_demo_tavo/content-plan";
      const post = (to: string, payload?: unknown) => app.inject({ method: "POST", url: to, payload: payload as object | undefined });
      const plan = async (): Promise<ContentPlan> => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=manager` })).json());
      await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: (await plan()).concepts.find((item) => item.previewable)!.id });
      await post("/api/admin/ai-mode", { mode: "live" });
      await post(`${url}/preview`, { actor: "manager" });
      let preview: ContentPreview | undefined;
      for (let i = 0; i < 400 && !(preview?.status === "ready" && (preview.bed || seen.bed.length === 0 || i > 100)); i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        preview = (await plan()).preview;
      }
      return { order, seen, preview: preview as ContentPreview };
    } finally {
      await app.close();
    }
  }

  it("the voice is made before the video is asked for, and the video and its bed are as long as the voice needs", async () => {
    expect(VOICE_S).toBeGreaterThan(5.4);
    expect(VOICE_S).toBeLessThan(5.7);
    const { order, seen, preview } = await run(VOICE);
    expect(order.indexOf("voice")).toBeGreaterThanOrEqual(0);
    expect(order.indexOf("voice")).toBeLessThan(order.indexOf("video"));
    // 5.5 s of voice and 0.4 s of tail: six seconds, not the five of the default.
    expect(seen.seconds).toEqual([6]);
    expect(seen.bed).toEqual([6]);
    expect(seen.hold).toEqual([null]);
    expect(preview).toMatchObject({ status: "ready", voice: "cloned", audioUrl: expect.stringMatching(/\.mp3$/) });
  });

  it("the configured length is the shortest clip; with no voice the clip has that length", async () => {
    expect((await run(VOICE, { FAL_VIDEO_SECONDS: "8" })).seen.seconds).toEqual([8]);
    expect((await run(null)).seen.seconds).toEqual([5]);
    expect((await run(null, { FAL_VIDEO_SECONDS: "7" })).seen.seconds).toEqual([7]);
  });

  it("a voice longer than the longest clip: the longest clip is asked for and the last frame is held to the end of the voice", async () => {
    const long = Buffer.concat([VOICE, VOICE]);
    const { seen } = await run(long);
    expect(seen.seconds).toEqual([10]);
    expect(seen.bed).toEqual([10]);
    expect(seen.hold[0]).toBeCloseTo(2 * VOICE_S + CLIP_TAIL_SECONDS, 1);
    // A lower ceiling from the environment is kept.
    expect((await run(VOICE, { FAL_VIDEO_MAX_SECONDS: "5" })).seen).toMatchObject({ seconds: [5], hold: [expect.closeTo(VOICE_S + CLIP_TAIL_SECONDS, 1)] });
  });
});

describe("a faceless concept asks only for what hands and a product can show", () => {
  it("finds a sip, a taste, a smile and a look to the camera, in both languages, and leaves ordinary shots alone", () => {
    for (const shot of [
      "TAVO deschide doza și ia o gură",
      "Radu Pe Bară bea din doză, cu mâinile în cadru",
      "Ea gustă și revine la notițe",
      "Soarbe din pahar lângă amplificator",
      "Zâmbește și ridică doza",
      "Se uită în cameră și deschide doza",
      "Duce doza la gură",
      "Își verifică fața în oglindă",
    ]) {
      expect(faceOnlyInShot(shot, "ro"), shot).not.toBeNull();
    }
    for (const shot of ["He opens the can and takes a sip", "She tastes it and nods", "He drinks from the can", "She smiles at the phone", "He looks into the camera", "She lifts the can to her lips", "He takes a bite and pauses before reacting"]) {
      expect(faceOnlyInShot(shot, "en"), shot).not.toBeNull();
    }
    for (const shot of [
      "TAVO deschide doza lângă amplificator",
      "O aduce înăuntru și îi desface gura",
      "Mâna lui pune doza în fața amplificatorului",
      "Ce face TAVO înainte de repetiție",
      "Pune prosopul și doza în geantă",
    ]) {
      expect(faceOnlyInShot(shot, "ro"), shot).toBeNull();
    }
    for (const shot of ["Her hands lift the lid of a small plain box", "He sets the can down beside the amplifier", "The hands face the bag towards the lens", "She presses one drop onto the back of her hand"]) {
      expect(faceOnlyInShot(shot, "en"), shot).toBeNull();
    }
    // A creator may say that they drink the thing; they may not tell of a sip or a smile the clip cannot show.
    expect(faceOnlyInSpeech("Beau ZMEU Energy între seturi.", "ro")).toBeNull();
    expect(faceOnlyInSpeech("Iau o gură și o iau de la capăt.", "ro")).toBe("Iau o gură");
    expect(faceOnlyInSpeech("I take a sip and start again.", "en")).toBe("take a sip");
  });

  it("the repair drops the part a face would have to do and keeps the rest of the shot", () => {
    expect(withoutFaceActions("TAVO deschide doza și ia o gură", "ro")).toBe("TAVO deschide doza");
    expect(withoutFaceActions("O deschide și bea o gură, filmat de la nivelul pieptului", "ro")).toBe("O deschide");
    expect(withoutFaceActions("Deschide doza lângă bancă și ia o gură.", "ro")).toBe("Deschide doza lângă bancă.");
    expect(withoutFaceActions("He opens the can, then takes a sip and sets it down", "en")).toBe("He opens the can and sets it down");
    expect(withoutFaceActions("TAVO deschide doza lângă amplificator", "ro")).toBe("TAVO deschide doza lângă amplificator");
    // Nothing is left to film: the shot cannot be repaired.
    expect(withoutFaceActions("Ia o gură din doză", "ro")).toBeNull();
    expect(withoutFaceActions("Radu Pe Bară bea din doză, cu mâinile în cadru", "ro")).toBeNull();
    // Only a faceless format is repaired: the creator on camera may drink and smile.
    const onCamera = { format: "talk_to_camera", hook: "TAVO deschide doza și ia o gură", beats: ["Zâmbește spre telefon"] };
    expect(repairForFormat(onCamera, "ro")).toEqual(onCamera);
    expect(repairForFormat({ format: "pov", hook: "TAVO deschide doza și ia o gură", beats: ["Ia o gură din doză", "Pune doza jos"] }, "ro")).toEqual({ format: "pov", hook: "TAVO deschide doza", beats: ["Ia o gură din doză", "Pune doza jos"] });
  });

  const dataset = loadDataset();
  const offer = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "test" }).get("off_demo_tavo")!;
  const input = contentInputFor(offer, dataset);
  // The saved plan of the stage deal, as if the model had just written it. Its on-camera lines were recorded before
  // the rules for lines spoken in one take existed, so here they are two sets that follow them.
  const FLOWING = [
    ["Iar plec în ultima clipă.", "Măcar am ZMEU Energy în geacă.", "Hai că ajung la timp de data asta!"],
    ["Vreau doar cinci minute de pauză.", "Cu ZMEU Energy lângă mine, în studio.", "Voi ce faceți în pauza dintre probe?"],
  ];
  const saved = (JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "cache", "content", "off_demo_tavo.json"), "utf8")) as { concepts: Array<Record<string, unknown> & { id: string; format: string; beats: string[]; voiceover: string[] }> }).concepts.map(
    (concept, i) => (concept.format === "pov" ? concept : { ...concept, voiceover: FLOWING[i % 2] }),
  );

  it("the case of the demo: the shot list asked for a sip in a point-of-view clip. The plan is repaired, and what cannot be repaired is replaced", () => {
    const pov = saved.find((concept) => concept.format === "pov")!;
    expect(conceptProblem(pov, input)).toBeNull();
    // As the model wrote it on the demo: step 2 of the shot list.
    const asWritten = saved.map((concept) => (concept.id === pov.id ? { ...concept, beats: [pov.beats[0], "TAVO deschide doza și ia o gură", pov.beats[2]] } : concept));
    const repaired = inspectConcepts(asWritten, input);
    expect(repaired.problems).toEqual([]);
    expect(repaired.source).toBe("ai");
    expect(repaired.concepts.find((concept) => concept.id === pov.id)!.beats[1]).toBe("TAVO deschide doza");
    // A shot that is nothing but the sip cannot be repaired: that concept alone is replaced by a template.
    const unrepairable = saved.map((concept) => (concept.id === pov.id ? { ...concept, beats: [pov.beats[0], "Ia o gură din doză", pov.beats[2]] } : concept));
    const replaced = inspectConcepts(unrepairable, input);
    expect(replaced.problems).toHaveLength(1);
    expect(replaced.problems[0]).toMatch(/^k1: a faceless shot asks for what only a face can do \("Ia o gură"\)/);
    expect(replaced.concepts).toHaveLength(3);
    for (const concept of replaced.concepts) expect(formatFitProblem(concept, "ro"), concept.id).toBeNull();
    // A spoken line that tells of the sip fails the concept as well.
    expect(conceptProblem({ ...pov, voiceover: [pov.voiceover[0], "Iau o gură de ZMEU Energy și o iau de la capăt."] }, input)).toMatch(/a spoken line of a faceless concept/);
    // The same shot is fine where the creator is on camera.
    const onCamera = saved.find((concept) => concept.format !== "pov" && !["product_in_hand", "before_after", "text_overlay"].includes(concept.format))!;
    expect(conceptProblem({ ...onCamera, beats: [onCamera.beats[0], "TAVO deschide doza și ia o gură", onCamera.beats[2]] }, input)).toBeNull();
  });

  it("the spoken lines of a faceless concept fit the longest clip: 26 words at most", () => {
    const pov = saved.find((concept) => concept.format === "pov")!;
    const words = (count: number) => [Array.from({ length: count - 4 }, () => "mai").join(" "), "ZMEU Energy e aici."];
    expect(VOICEOVER_WORDS_FACELESS).toBe(26);
    expect(conceptProblem({ ...pov, voiceover: ["Repetițiile lungi au regula lor, mereu, mereu.", "Pauză doar cu ZMEU Energy, fără zahăr, fără grabă.", "Apoi o luăm de la capăt, de fiecare dată!"] }, input)).toBeNull();
    expect(words(27).join(" ").split(/\s+/)).toHaveLength(27);
    expect(conceptProblem({ ...pov, voiceover: [words(27)[0].split(" ").slice(0, 11).join(" "), words(27)[0].split(" ").slice(11).join(" "), "ZMEU Energy e aici."] }, input)).toMatch(/faceless concept of more than 26 words/);
  });

  it("the prompts say it: no sip and no face in a faceless concept, a word budget that fits the clip, and the product in frame for the whole clip", () => {
    expect(CONTENT_SYSTEM).toContain("A faceless concept asks only for what hands and the product can show.");
    expect(CONTENT_SYSTEM).toContain("never have anyone drink, sip, taste, bite or eat");
    expect(CONTENT_SYSTEM).toContain("at most 9 words a line and 20 words together, about seven seconds when spoken");
    // The lines of a concept with the creator on camera keep their budget: that recipe is not this pass's to change.
    expect(CONTENT_SYSTEM).toContain("Each line is at most 10 words and all of them together at most 26 words.");
    expect(CONTENT_SYSTEM).not.toContain("about six seconds");
    expect(SCENE_SYSTEM).toContain("The product stays in the frame for the whole clip. Nobody drinks, eats or tastes");
    expect(SCENE_SYSTEM).not.toMatch(/out of the top of the frame/);
    const scene = finishScene({ still: "A hand holds the can from the reference photo beside an amplifier.", motion: "The hand opens the can at chest height." }, { subject: "a clip", never: [], world: { place: "a band rehearsal room", homeAllowed: false }, product: "a tall slim can" });
    expect(scene.motion).toContain("The product stays inside the frame from the first frame to the last: it is never lifted out of the frame and never brought towards a mouth.");
    expect(scene.motion).not.toMatch(/to drink/);
    // The object holds: a can that turned shorter and wider in the middle of the stage clip is what this is for.
    expect(scene.motion).toContain("The product keeps its shape and proportions for the whole clip: it is as tall, as wide and as far from the lens in the last frame as in the first, and its label and markings stay at the same height on it.");
    expect(scene.motion).toContain("What closes it (a tab, a cap, a lid, a seal) is closed in the first frame and stays closed until a finger opens it.");
    // Every faceless clip, with or without a product photo: nothing changes size.
    const plain = finishScene({ still: "A hand holds a plain can beside an amplifier.", motion: "The hand opens the can." }, { subject: "a clip", never: [], world: { place: "a band rehearsal room", homeAllowed: false }, product: null });
    expect(plain.motion).toContain("every object keep their exact shape, size, proportions, pattern and markings from the first frame to the last");
    expect(SCENE_SYSTEM).toContain("A product that is held stays where it is in the frame while the other hand acts on it, so that it does not change size.");
    expect(scene.still).not.toMatch(/\bring\b/);
  });
});

describe("the request to the video model", () => {
  async function bodyOf(endpoint: string, options: { seconds?: number; promptExpansion?: boolean | null }, asked?: number) {
    const seen: string[] = [];
    const server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        seen.push(Buffer.concat(chunks).toString("utf8"));
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ request_id: "r", status_url: "https://example.invalid/s", response_url: "https://example.invalid/r" }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    try {
      const adapter = createFalVideoAdapter({ apiKey: "k", endpoint, baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, ...options });
      await adapter.submit({ prompt: "The hand opens the can.", still: JPEG, ...(asked ? { seconds: asked } : {}), signal: new AbortController().signal });
      return JSON.parse(seen[0]) as Record<string, unknown>;
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }

  it("carries the length that covers the voice, else the configured one, else five seconds", async () => {
    expect((await bodyOf("some/model", {}, 8)).duration).toBe(8);
    expect((await bodyOf("some/model", { seconds: 7 })).duration).toBe(7);
    expect((await bodyOf("some/model", { seconds: 7 }, 9)).duration).toBe(9);
    expect((await bodyOf("some/model", {})).duration).toBe(5);
  });

  it("switches the model's own prompt rewriting off where the model has the switch: our prompt is written out in full and its rules must hold", async () => {
    expect(promptExpansionFor("alibaba/wan-3.0/image-to-video", undefined)).toBe(false);
    expect(promptExpansionFor("fal-ai/wan/v2.2/image-to-video", "")).toBe(false);
    expect(promptExpansionFor("alibaba/wan-3.0/image-to-video", "on")).toBe(true);
    expect(promptExpansionFor("some/other-model", undefined)).toBeNull();
    expect(promptExpansionFor("some/other-model", "off")).toBe(false);
    expect((await bodyOf("alibaba/wan-3.0/image-to-video", { promptExpansion: false })).enable_prompt_expansion).toBe(false);
    expect((await bodyOf("alibaba/wan-3.0/image-to-video", { promptExpansion: true })).enable_prompt_expansion).toBe(true);
    expect("enable_prompt_expansion" in (await bodyOf("some/other-model", { promptExpansion: null }))).toBe(false);
    // From the environment: the family decides, the variable overrides.
    const submitted = (env: Record<string, string>) => previewAdaptersFromEnv({ FAL_KEY: "k", ...env }).video !== null;
    expect(submitted({ FAL_VIDEO_ENDPOINT: "alibaba/wan-3.0/image-to-video" })).toBe(true);
  });
});

describe("the saved clips are on one timeline", () => {
  const manifest = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "manifest.json"), "utf8")) as {
    clips: Array<{ key: string; conceptId: string; file: string; audio: string | null; durationS: number; kind?: string }>;
    captions: Record<string, { cues: Array<{ endMs: number }> }>;
    consented: { audio: string; durationS: number };
  };

  it("no sound file is longer than its clip, and no caption runs past the end of the clip", () => {
    expect(manifest.clips.length).toBeGreaterThanOrEqual(18);
    for (const clip of manifest.clips) {
      if (clip.kind !== "talking" && clip.audio) {
        const sound = (mp3DurationMs(readFileSync(path.join(DEFAULT_DATA_DIR, "media", clip.audio))) as number) / 1000;
        // An mp3 pads its end by a frame or two: 0.15 s is one length for the player.
        expect(sound, clip.file).toBeLessThanOrEqual(clip.durationS + 0.15);
      }
      const cues = manifest.captions[`${clip.key}-${clip.conceptId}.mp3`]?.cues ?? [];
      for (const cue of cues) expect(cue.endMs / 1000, clip.file).toBeLessThanOrEqual(clip.durationS + 0.05);
    }
    for (const cue of manifest.captions[manifest.consented.audio].cues) expect(cue.endMs / 1000).toBeLessThanOrEqual(manifest.consented.durationS + 0.05);
  });
});
