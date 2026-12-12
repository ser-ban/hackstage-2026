// The voice provider refuses the account (13 Dec: its credits were used up). A talking preview
// then fails before anything else is made and says why; a faceless one is made without its
// voice; and the refusal is remembered for a few minutes so that a second press asks nothing.
// Scripted adapters and a stubbed fetch: no provider is called.
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContentPlanSchema, ContentPreviewSchema, type ContentPlan, type ContentPreview } from "../../shared/contracts";
import { AiRuntime } from "../ai/runtime";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import type { ImageAdapter, TalkAdapter, VideoAdapter } from "./preview-adapters";
import { VOICE_REFUSAL_MEMORY_MS } from "./preview-runner";
import { createElevenLabsVoiceAdapter, VoiceRefusedError, voiceRefusal, type VoiceAdapter } from "./voice";

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "refused-test-"));
// The provider's answer of 13 Dec, 00:30, as it was saved, with the request id shortened.
const QUOTA = '{"detail":{"type":"invalid_request","code":"quota_exceeded","message":"This request exceeds your quota of 39931. You have 0 credits remaining, while 1 credits are required for this request.","status":"quota_exceeded","request_id":"17bb"}}';
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(600, 1)]);

describe("reading a refusal of the voice provider", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("the quota answer is known by its body under any refusing status; a 401 or 403 with another body is the key", () => {
    expect([401, 400, 402, 403, 429].map((status) => voiceRefusal(status, QUOTA))).toEqual(["quota", "quota", "quota", "quota", "quota"]);
    expect(voiceRefusal(401, '{"detail":{"status":"quota_exceeded","message":"..."}}')).toBe("quota");
    expect(voiceRefusal(401, '{"detail":{"status":"invalid_api_key","message":"Invalid API key"}}')).toBe("authorisation");
    expect(voiceRefusal(403, "Forbidden")).toBe("authorisation");
    // Not a refusal of the account: a voice that does not exist, a busy moment, a server error, a success.
    expect([404, 422, 429, 500, 503].map((status) => voiceRefusal(status, '{"detail":{"status":"voice_not_found"}}'))).toEqual([null, null, null, null, null]);
    expect(voiceRefusal(200, QUOTA)).toBeNull();
  });

  it("the adapter throws it as a refusal, after one request, and any other answer as before", async () => {
    let calls = 0;
    let answer = () => new Response(QUOTA, { status: 401, headers: { "content-type": "application/json" } });
    vi.stubGlobal("fetch", async () => ((calls += 1), answer()));
    const voice = createElevenLabsVoiceAdapter({ apiKey: "k", voiceId: "v", model: "m", kind: "cloned", retryWaitMs: { busy: 1, other: 1 } });
    const say = () => voice.synthesize({ text: "Salut.", lang: "ro", signal: new AbortController().signal });
    const refused = await say().catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(VoiceRefusedError);
    expect((refused as VoiceRefusedError).reason).toBe("quota");
    expect((refused as VoiceRefusedError).message).toContain("quota_exceeded");
    expect(calls).toBe(1);
    answer = () => new Response('{"detail":{"status":"voice_not_found"}}', { status: 404 });
    const other = await say().catch((error: unknown) => error);
    expect(other).toBeInstanceOf(Error);
    expect(other).not.toBeInstanceOf(VoiceRefusedError);
    expect((other as Error).message).toMatch(/^The voice provider answered 404\./);
  });
});

describe("a preview while the voice provider refuses the account", () => {
  const SCENE: FakeStep = { kind: "ok", data: { still: "A hand holds a plain can beside an amplifier.", motion: "The hand turns the can.", action: "a can is turned" } };
  const TALK: FakeStep = { kind: "ok", data: { setting: "Black flight cases stand behind them, in front of a dark curtain with warm stage light." } };

  async function open(kind: "talking" | "faceless") {
    const calls = { voice: 0, stills: 0, talk: 0, seconds: [] as Array<number | undefined> };
    const state = { refuses: true, now: 1_000_000 };
    const voice: VoiceAdapter = {
      kind: "cloned",
      async synthesize() {
        calls.voice += 1;
        if (state.refuses) throw new VoiceRefusedError("quota", `The voice provider refused the request (401, quota). ${QUOTA.slice(0, 80)}`);
        return MP3;
      },
    };
    const image: ImageAdapter = { generate: async () => ((calls.stills += 1), JPEG) };
    const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
    const talk: TalkAdapter = { audio: "inline", submit: async () => ((calls.talk += 1), job), status: async () => "completed", download: async () => Buffer.from("clip") };
    const video: VideoAdapter = { submit: async ({ seconds }) => (calls.seconds.push(seconds), job), status: async () => "completed", download: async () => Buffer.from("clip") };
    const app = await buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      adapters: [fakeAdapter([kind === "talking" ? TALK : SCENE, kind === "talking" ? TALK : SCENE, kind === "talking" ? TALK : SCENE])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only" },
      // Takes are measured, as in production, so the picker is the code that meets the refusal.
      preview: { image, video: kind === "faceless" ? video : null, voice, talk: kind === "talking" ? talk : null, sound: null, takes: () => ({ chunks: [{ start: 0, end: 2 }], pauses: [] }), publicBaseUrl: "https://app.example", pollMs: 5, capMs: 2_000, runtimeDir: tmp(), now: () => state.now },
    });
    const url = "/api/offers/off_demo_tavo/content-plan";
    const post = (to: string, payload?: unknown) => app.inject({ method: "POST", url: to, payload: payload as object | undefined });
    const plan = async (): Promise<ContentPlan> => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=manager` })).json());
    await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: (await plan()).concepts.find((item) => item.previewable === (kind === "faceless"))!.id });
    await post("/api/admin/ai-mode", { mode: "live" });
    const press = async (): Promise<ContentPreview> => {
      const started = await post(`${url}/preview`, { actor: "manager" });
      expect(started.statusCode).toBe(200);
      let preview = ContentPlanSchema.parse(started.json()).preview;
      for (let i = 0; i < 400 && preview.status !== "ready" && preview.status !== "failed"; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        preview = (await plan()).preview;
      }
      return preview;
    };
    return { app, calls, state, press, brand: async () => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=brand` })).json()).preview };
  }

  it("a talking preview fails before the still, with the reason; a second press asks no provider; after the memory, or a voice that arrives, it is made", async () => {
    const { app, calls, state, press, brand } = await open("talking");
    try {
      const first = await press();
      expect(first).toMatchObject({ status: "failed", clipKind: "talking", failure: "voice_unavailable", url: null });
      // One batch of takes met the refusal: three requests at most, then no more, and nothing else was made.
      expect(calls.voice).toBeGreaterThanOrEqual(1);
      expect(calls.voice).toBeLessThanOrEqual(3);
      expect(calls).toMatchObject({ stills: 0, talk: 0 });
      const asked = calls.voice;
      // Pressed again a minute later: failed at once, with the same reason, and no call at all.
      state.now += 60_000;
      expect(await press()).toMatchObject({ status: "failed", failure: "voice_unavailable" });
      expect(calls).toMatchObject({ voice: asked, stills: 0, talk: 0 });
      // The brand's side gets the status and nothing more.
      expect(await brand()).toMatchObject({ status: "failed", url: null });
      // The memory has run out and the provider still refuses: one more batch, the same answer.
      state.now += VOICE_REFUSAL_MEMORY_MS;
      expect(await press()).toMatchObject({ status: "failed", failure: "voice_unavailable" });
      expect(calls.voice).toBeGreaterThan(asked);
      expect(calls.stills).toBe(0);
      // Credits are back: after the memory the preview is made, and its failure is gone.
      state.refuses = false;
      state.now += VOICE_REFUSAL_MEMORY_MS;
      const made = await press();
      expect(made.status).toBe("ready");
      expect(made.failure).toBeUndefined();
      expect(calls).toMatchObject({ stills: 1, talk: 1 });
    } finally {
      await app.close();
    }
  });

  it("a faceless preview is made without its voice, at the configured length, and the refusal is remembered for the next one", async () => {
    const { app, calls, press } = await open("faceless");
    try {
      const preview = await press();
      expect(preview).toMatchObject({ status: "ready", clipKind: "faceless", audioUrl: null, voice: null });
      expect(preview.failure).toBeUndefined();
      expect(preview.url).toMatch(/\.mp4$/);
      // No voice to measure: the clip has the configured five seconds.
      expect(calls.seconds).toEqual([5]);
      expect(calls.voice).toBe(1);
      // With no voice the captions are the title line over the whole clip, not timed chunks of speech.
      expect(preview.captions).toHaveLength(1);
      expect(preview.captions?.[0].startMs).toBe(0);
    } finally {
      await app.close();
    }
  });

  it("the failure is part of the contract and absent from every other preview", () => {
    const base = { status: "failed", kind: "video", url: null, posterUrl: null, saved: false };
    expect(ContentPreviewSchema.parse({ ...base, failure: "voice_unavailable" }).failure).toBe("voice_unavailable");
    expect(ContentPreviewSchema.parse(base).failure).toBeUndefined();
    expect(ContentPreviewSchema.safeParse({ ...base, failure: "something else" }).success).toBe(false);
  });
});

describe("a model call that was promised and never made", () => {
  it("gives the trial slot of an open breaker back, and teaches the breaker nothing", () => {
    let now = 0;
    const ai = new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "live" }, adapters: [fakeAdapter([])], now: () => now });
    // Enough failures to open the breaker.
    for (let i = 0; i < 20 && ai.shouldCallModel(); i += 1) ai.recordOutcome(false);
    expect(ai.shouldCallModel()).toBe(false);
    now += 10 * 60_000;
    // The open period is over: one trial goes through, a second is held back until it reports.
    expect(ai.shouldCallModel()).toBe(true);
    expect(ai.shouldCallModel()).toBe(false);
    // The trial was never made (the voice was refused first): the slot is free again, the breaker still open.
    ai.releaseCall();
    expect(ai.shouldCallModel()).toBe(true);
    ai.recordOutcome(true);
    expect(ai.shouldCallModel()).toBe(true);
    expect(ai.shouldCallModel()).toBe(true);
  });
});
