// The sound bed of a faceless clip and the music slot, with scripted adapters: no network.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, StudioPlanSchema, type Concept, type ContentPlan, type ContentPreview } from "../../shared/contracts";
import { AiRuntime } from "../ai/runtime";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import type { ImageAdapter, VideoAdapter } from "./preview-adapters";
import { PreviewRunner } from "./preview-runner";
import { SCENE_PROMPT_VERSION, type SceneContext } from "./preview-scene";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { conceptHash, SavedClips } from "./saved-clips";
import { createFalSoundAdapter, soundAdapterFromEnv, soundPrompt, type SoundAdapter } from "./sound";
import { songSlug } from "./studio";
import type { VoiceAdapter } from "./voice";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("clip-bytes-0123456789");
const BED = Buffer.from("clip-with-a-bed-as-its-sound");
const SCENE: FakeStep = { kind: "ok", data: { still: "A hand holds a plain matte can next to a set list on a rehearsal room table, one lamp on.", motion: "The hand opens the can and sets it down." } };
const BASE = "https://app.example";
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "sound-test-"));

function fakes(soundFails = false) {
  const calls = { sound: [] as Array<{ videoUrl: string; prompt: string; seconds: number }> };
  const image: ImageAdapter = { generate: async () => JPEG };
  const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
  const video: VideoAdapter = { submit: async () => job, status: async () => "completed", download: async () => MP4 };
  const voice: VoiceAdapter = { kind: "cloned", synthesize: async () => Buffer.from("ID3-fake-mp3-bytes") };
  const sound: SoundAdapter = {
    async make({ videoUrl, prompt, seconds }) {
      calls.sound.push({ videoUrl, prompt, seconds });
      if (soundFails) throw new Error("The sound provider reported a failure.");
      return BED;
    },
  };
  return { image, video, voice, sound, calls };
}

async function appWith(options: { sound?: boolean; soundFails?: boolean; publicBaseUrl?: string | null } = {}) {
  const f = fakes(options.soundFails);
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    adapters: [fakeAdapter([SCENE])],
    env: { ...FAKE_ENV, AI_MODE: "cache_only", FAL_VIDEO_SECONDS: "7" },
    preview: { image: f.image, video: f.video, voice: f.voice, sound: options.sound === false ? null : f.sound, publicBaseUrl: options.publicBaseUrl === undefined ? BASE : options.publicBaseUrl, pollMs: 5, capMs: 2_000, runtimeDir: tmp() },
  });
  const get = (url: string) => app.inject({ method: "GET", url });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const url = "/api/offers/off_demo_tavo/content-plan";
  // The manager's view: the brand is given nothing of a preview before it is shared.
  const plan = async () => ContentPlanSchema.parse((await get(`${url}?viewer=manager`)).json());
  const start = async () => {
    await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await plan()).concepts.find((item) => item.previewable)!;
    await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
    await post("/api/admin/ai-mode", { mode: "live" });
    await post(`${url}/preview`, { actor: "manager" });
  };
  const until = async (done: (preview: ContentPreview) => boolean): Promise<ContentPlan> => {
    for (let i = 0; i < 400; i += 1) {
      const now = await plan();
      if (done(now.preview)) return now;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error("the preview did not reach the expected state");
  };
  return { app, get, start, until, plan, ...f };
}

describe("the sound prompt", () => {
  it("names the place without its list of objects, then the sounds of the action; no music, no speech", () => {
    expect(soundPrompt("a band rehearsal room: guitar amplifiers, cables on the floor", "The hand opens the can and sets it down.")).toBe(
      "quiet ambience of a band rehearsal room, the sounds of this action: The hand opens the can and sets it down. No music, no speech.",
    );
    expect(soundPrompt("a gym: rubber floor", "")).toBe("quiet ambience of a gym. No music, no speech.");
  });
});

describe("the sound bed of a live faceless preview", () => {
  it("is made after the clip is ready, from the clip at this app's public address, and arrives as its own track", async () => {
    const t = await appWith();
    try {
      await t.start();
      const done = await t.until((preview) => preview.status === "ready" && preview.bed);
      expect(done.preview).toMatchObject({ status: "ready", clipKind: "faceless", bed: true, music: false, voice: "cloned" });
      expect(done.preview.bedUrl).toMatch(/^\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+-bed\.mp4$/);
      expect((await t.get(done.preview.bedUrl!)).rawPayload.equals(BED)).toBe(true);
      expect(t.calls.sound).toHaveLength(1);
      expect(t.calls.sound[0].videoUrl).toBe(`${BASE}${done.preview.url}`);
      expect(t.calls.sound[0].seconds).toBe(7);
      expect(t.calls.sound[0].prompt).toMatch(/^quiet ambience of /);
      expect(t.calls.sound[0].prompt).toContain("The hand opens the can and sets it down");
      expect(t.calls.sound[0].prompt).not.toMatch(/zmeu|tavo/i);
    } finally {
      await t.app.close();
    }
  });

  it("a bed that fails, no sound model, or no public address: the clip is ready without a bed", async () => {
    for (const options of [{ soundFails: true }, { sound: false }, { publicBaseUrl: null }]) {
      const t = await appWith(options);
      try {
        await t.start();
        await t.until((preview) => preview.status === "ready");
        await new Promise((resolve) => setTimeout(resolve, 40));
        expect((await t.plan()).preview).toMatchObject({ status: "ready", bed: false, bedUrl: null });
        expect(t.calls.sound).toHaveLength(options.soundFails ? 1 : 0);
      } finally {
        await t.app.close();
      }
    }
  });
});

describe("a saved clip with a bed, and the music slot", () => {
  const concept = { id: "k3", format: "pov", previewable: true, title: "t", hook: "h", voiceover: ["v"], beats: ["a", "b", "c"], onScreenText: ["x"], caption: "c. #ad", sound: "s", whyItFits: "w" } as Concept;
  const context: SceneContext = { subject: "", never: [], world: { place: "a street", homeAllowed: false }, product: null };
  const setup = (over: Record<string, unknown>, musicOnDisk: boolean) => {
    const dir = tmp();
    mkdirSync(path.join(dir, "media"), { recursive: true });
    for (const name of ["s-k3.mp4", "s-k3.jpg", "s-k3-mix.mp3", "s-k3-bed.mp3"]) writeFileSync(path.join(dir, "media", name), MP4);
    const clip = { key: "s", conceptId: "k3", conceptHash: conceptHash(concept), contentPromptVersion: CONTENT_PROMPT_VERSION, scenePromptVersion: SCENE_PROMPT_VERSION, file: "s-k3.mp4", poster: "s-k3.jpg", savedAt: "2026-12-12T10:00:00.000Z", madeWith: "test", ...over };
    writeFileSync(path.join(dir, "media", "manifest.json"), JSON.stringify({ clips: [clip] }));
    const musicDir = path.join(tmp(), "songs");
    mkdirSync(musicDir, { recursive: true });
    if (musicOnDisk) writeFileSync(path.join(musicDir, "song.mp3"), MP4);
    const saved = new SavedClips(dir);
    const f = fakes();
    const ai = new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "live" }, adapters: [fakeAdapter([SCENE])] });
    return { saved, runner: new PreviewRunner({ ai, image: f.image, video: f.video, saved, musicDir, runtimeDir: tmp() }) };
  };

  it("the bed is inside the clip's audio file: one track, labelled as a bed, with or without a voice", () => {
    const withVoice = setup({ audio: "s-k3-mix.mp3", voice: "cloned", bed: "s-k3-bed.mp3" }, false).runner.savedPreview("s", concept);
    expect(withVoice).toMatchObject({ audioUrl: "/api/media/preview/s-k3-mix.mp3", voice: "cloned", bed: true, bedUrl: null, music: false });
    const alone = setup({ audio: "s-k3-bed.mp3", voice: null, bed: "s-k3-bed.mp3" }, false).runner.savedPreview("s", concept);
    expect(alone).toMatchObject({ audioUrl: "/api/media/preview/s-k3-bed.mp3", voice: null, bed: true, music: false });
    expect(setup({ audio: "s-k3-mix.mp3", voice: "cloned" }, false).runner.savedPreview("s", concept)).toMatchObject({ bed: false });
  });

  it("the music slot: an uploaded file under the songs folder becomes the clip's sound; without the file the clip plays as before", () => {
    const row = { audio: "s-k3-bed.mp3", voice: null, bed: "s-k3-bed.mp3", music: "song.mp3" };
    const there = setup(row, true);
    expect(there.runner.savedPreview("s", concept)).toMatchObject({ status: "ready", saved: true, audioUrl: "/api/media/songs/song.mp3", music: true, bed: false, voice: null });
    expect(setup(row, false).runner.savedPreview("s", concept)).toMatchObject({ audioUrl: "/api/media/preview/s-k3-bed.mp3", music: false, bed: true });
    expect(setup({ ...row, music: "../secret.mp3" }, true).saved.size).toBe(0);
    // A start answers from the saved clip either way.
    expect(there.runner.start({ planKey: "s", savedKey: "s", concept, context, update: () => true })).toMatchObject({ ok: true, preview: { music: true } });
  });
});

describe("the committed song clip", () => {
  it("plays with its bed and no voice; after an excerpt named in its music slot is uploaded, it plays the song", async () => {
    const app = await buildApp({ webDist: "/nonexistent", persistDir: tmp() });
    const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
    const studioClip = async () => {
      const studio = StudioPlanSchema.parse((await post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
      return StudioPlanSchema.parse((await post(`/api/studio/plans/${studio.planId}/preview`, { conceptId: "k3" })).json()).preview;
    };
    try {
      expect(await studioClip()).toMatchObject({ status: "ready", saved: true, audioUrl: "/api/media/preview/studio_en_morenito-k3-bed.mp3", voice: null, bed: true, music: false });
      const upload = await app.inject({ method: "PUT", url: "/api/admin/media/songs/morenito.mp3", headers: { "content-type": "audio/mpeg" }, payload: Buffer.from("ID3-an-excerpt") });
      expect(upload.statusCode).toBe(200);
      const withSong = await studioClip();
      expect(withSong).toMatchObject({ status: "ready", saved: true, audioUrl: "/api/media/songs/morenito.mp3", voice: null, bed: false, music: true });
      expect((await app.inject({ method: "GET", url: withSong!.audioUrl! })).headers["content-type"]).toBe("audio/mpeg");
    } finally {
      await app.close();
    }
  });
});

describe("a live studio preview and the uploaded song", () => {
  // What `music` answered before the clip was ready, per run of `liveStudio`.
  const early: { atPlan: boolean | null; atStart: boolean | null; status: string | null }[] = [];
  const liveStudio = async (title: string, upload: { name: string; type: string } | null) => {
    const f = fakes();
    const app = await buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      persistDir: tmp(),
      adapters: [fakeAdapter([SCENE])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only" },
      preview: { image: f.image, video: f.video, voice: f.voice, sound: null, pollMs: 5, capMs: 2_000, runtimeDir: tmp() },
    });
    const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
    if (upload) {
      const put = await app.inject({ method: "PUT", url: `/api/admin/media/songs/${upload.name}`, headers: { "content-type": upload.type }, payload: Buffer.from("an-excerpt-of-the-song") });
      expect(put.statusCode, upload.name).toBe(200);
    }
    const studio = StudioPlanSchema.parse((await post("/api/studio/plan", { song: title, mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
    const concept = studio.concepts.find((item) => item.previewable)!;
    await post("/api/admin/ai-mode", { mode: "live" });
    const started = StudioPlanSchema.parse((await post(`/api/studio/plans/${studio.planId}/preview`, { conceptId: concept.id })).json());
    early.push({ atPlan: studio.preview?.music ?? null, atStart: started.preview?.music ?? null, status: started.preview?.status ?? null });
    let preview: ContentPreview | undefined;
    for (let i = 0; i < 400 && preview?.status !== "ready"; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      preview = StudioPlanSchema.parse((await app.inject({ method: "GET", url: `/api/studio/plans/${studio.planId}` })).json()).preview;
    }
    return { app, preview: preview!, voiceCalls: f.calls };
  };

  it("a file named after the song's slug is the clip's sound: music, the song's address, no voice", async () => {
    const { app, preview } = await liveStudio("Morenito", { name: "morenito.mp3", type: "audio/mpeg" });
    try {
      expect(preview).toMatchObject({ status: "ready", saved: false, clipKind: "faceless", music: true, audioUrl: "/api/media/songs/morenito.mp3", voice: null, bed: false, bedUrl: null });
      // The song is on disk, so the plan says so from the start; the address waits for the clip.
      expect(early.at(-1)).toEqual({ atPlan: true, atStart: true, status: "queued" });
      expect((await app.inject({ method: "GET", url: preview.audioUrl! })).headers["content-type"]).toBe("audio/mpeg");
    } finally {
      await app.close();
    }
  });

  it("no file for this title: the clip is sent as before, silent and without a voice", async () => {
    for (const upload of [null, { name: "another-song.mp3", type: "audio/mpeg" }]) {
      const { app, preview } = await liveStudio("Morenito", upload);
      try {
        expect(preview).toMatchObject({ status: "ready", music: false, audioUrl: null, voice: null });
        expect(early.at(-1)).toMatchObject({ atPlan: false, atStart: false });
      } finally {
        await app.close();
      }
    }
  });

  it("a title with diacritics and spaces is matched by its slug, also as m4a", async () => {
    expect(songSlug("Morenito")).toBe("morenito");
    expect(songSlug("  Dor de tine, încă o dată!  ")).toBe("dor-de-tine-inca-o-data");
    expect(songSlug("Țară & Mare (Remix) 2026")).toBe("tara-mare-remix-2026");
    expect(songSlug("!!!")).toBe("");
    expect(songSlug("a".repeat(60)).length).toBe(40);
    const { app, preview } = await liveStudio("Dor de tine, încă o dată", { name: "dor-de-tine-inca-o-data.m4a", type: "audio/mp4" });
    try {
      expect(preview).toMatchObject({ status: "ready", music: true, audioUrl: "/api/media/songs/dor-de-tine-inca-o-data.m4a", voice: null });
    } finally {
      await app.close();
    }
  });
});

describe("the sound adapter", () => {
  it("exists only with FAL_KEY and FAL_SOUND_ENDPOINT", () => {
    expect(soundAdapterFromEnv({})).toBeNull();
    expect(soundAdapterFromEnv({ FAL_KEY: "k" })).toBeNull();
    expect(soundAdapterFromEnv({ FAL_SOUND_ENDPOINT: "owner/sound-model" })).toBeNull();
    expect(soundAdapterFromEnv({ FAL_KEY: "k", FAL_SOUND_ENDPOINT: "owner/sound-model" })).not.toBeNull();
  });

  it("the request: the clip's address, the prompt, no music and no speech, as long as the clip", async () => {
    const seen: Array<{ url: string; body: Record<string, unknown> | null }> = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init?: { body?: string }) => {
      seen.push({ url, body: init?.body ? JSON.parse(init.body) : null });
      if (url === "https://queue.fal.run/owner/sound-model") return new Response(JSON.stringify({ request_id: "r1", status_url: "https://queue.example/s", response_url: "https://queue.example/r" }), { status: 200 });
      if (url === "https://queue.example/s") return new Response(JSON.stringify({ status: "COMPLETED" }), { status: 200 });
      if (url === "https://queue.example/r") return new Response(JSON.stringify({ video: { url: "https://media.example/bed.mp4" } }), { status: 200 });
      return new Response(BED, { status: 200 });
    }) as unknown as typeof fetch;
    try {
      const adapter = createFalSoundAdapter({ apiKey: "k", endpoint: "owner/sound-model", pollMs: 1 });
      const bed = await adapter.make({ videoUrl: "https://app.example/clip.mp4", prompt: "quiet ambience of a gym. No music, no speech.", seconds: 7, signal: new AbortController().signal });
      expect(bed.equals(BED)).toBe(true);
      expect(seen[0].body).toEqual({ video_url: "https://app.example/clip.mp4", prompt: "quiet ambience of a gym. No music, no speech.", negative_prompt: "music, speech, voice, singing", duration: 7, num_steps: 25, cfg_strength: 4.5 });
    } finally {
      globalThis.fetch = original;
    }
  });
});
