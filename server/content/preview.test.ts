// Layer 2 with scripted adapters: no network, short timings.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, StudioPlanSchema, type Concept, type ContentPlan, type ContentPreview } from "../../shared/contracts";
import { AiRuntime } from "../ai/runtime";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import type { ImageAdapter, VideoAdapter, VideoState } from "./preview-adapters";
import { previewAdaptersFromEnv } from "./preview-adapters";
import { PreviewRunner } from "./preview-runner";
import { finishScene, SCENE_PROMPT_VERSION, SCENE_SYSTEM, sceneRequest } from "./preview-scene";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { conceptHash, SavedClips } from "./saved-clips";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz");
const SCENE: FakeStep = {
  kind: "ok",
  data: { still: "A hand holds a plain matte can next to a set list on a rehearsal room table, one lamp on.", motion: "The hand opens the can and lifts it out of frame." },
};

function fakes(states: VideoState[] = ["queued", "rendering", "completed"]) {
  const calls = { image: [] as string[], submit: [] as string[], status: 0, download: 0 };
  const image: ImageAdapter = {
    async generate({ prompt }) {
      calls.image.push(prompt);
      return JPEG;
    },
  };
  const video: VideoAdapter = {
    async submit({ prompt }) {
      calls.submit.push(prompt);
      return { requestId: `req_${calls.submit.length}`, statusUrl: "https://example.invalid/status", responseUrl: "https://example.invalid/result" };
    },
    async status() {
      const state = states[Math.min(calls.status, states.length - 1)];
      calls.status += 1;
      return state;
    },
    async download() {
      calls.download += 1;
      return MP4;
    },
  };
  return { image, video, calls };
}

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "preview-test-"));

async function appWith(options: { states?: VideoState[]; capMs?: number; ceiling?: number; text?: FakeStep[]; noAdapters?: boolean } = {}) {
  const f = fakes(options.states);
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    adapters: [fakeAdapter(options.text ?? [SCENE])],
    // Plans are written from the templates (cache_only), so the scripted text model answers only
    // the scene description; `live()` switches the model step on before a preview is asked for.
    env: { ...FAKE_ENV, AI_MODE: "cache_only" },
    preview: { image: options.noAdapters ? null : f.image, video: options.noAdapters ? null : f.video, pollMs: 10, capMs: options.capMs ?? 2_000, ceiling: options.ceiling, runtimeDir: tmp() },
  });
  const get = (url: string, headers?: Record<string, string>) => app.inject({ method: "GET", url, headers });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const planUrl = (id: string) => `/api/offers/${id}/content-plan`;
  const live = async () => {
    await post("/api/admin/ai-mode", { mode: "live" });
  };
  const plan = async (id: string) => ContentPlanSchema.parse((await get(planUrl(id))).json());
  /** Allows generated media and approves the first concept that is, or is not, previewable. */
  const prepare = async (id: string, previewable = true): Promise<Concept> => {
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await plan(id)).concepts.find((item) => item.previewable === previewable)!;
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
    await live();
    return concept;
  };
  const until = async (id: string, done: (preview: ContentPreview) => boolean): Promise<ContentPlan> => {
    for (let i = 0; i < 400; i += 1) {
      const now = await plan(id);
      if (done(now.preview)) return now;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`the preview of ${id} did not reach the expected state`);
  };
  return { app, get, post, planUrl, plan, prepare, until, live, ...f };
}

describe("the scene description", () => {
  const concept = { id: "k1", format: "pov", previewable: true, title: "t", hook: "TAVO deschide doza", voiceover: ["v"], beats: ["a", "b", "c"], onScreenText: ["x"], caption: "c. #ad", sound: "s", whyItFits: "w" } as Concept;

  it("is asked for under the task preview, with the beats and the names to leave out", () => {
    const request = sceneRequest(concept, { subject: "a product clip", never: ["ZMEU Energy", "TAVO"] });
    expect(request).toMatchObject({ task: "preview", system: SCENE_SYSTEM, timeoutMs: 8_000 });
    expect(request.user).toContain("beat 2: b");
    expect(request.user).toContain('"ZMEU Energy"');
    expect(SCENE_SYSTEM).not.toMatch(/gpt-|wan|fal\b/i);
  });

  it("code removes forbidden names and always adds the fixed rules", () => {
    const scene = finishScene(
      { still: "TAVO's hand holds a ZMEU Energy can by a window in Bucharest.", motion: "The hand opens the zmeu energy can." },
      { subject: "", never: ["ZMEU Energy", "TAVO"] },
    );
    expect(scene.still).not.toMatch(/zmeu|tavo/i);
    expect(scene.motion).not.toMatch(/zmeu/i);
    for (const rule of ["No face", "No text", "no logos"]) {
      expect(scene.still).toContain(rule);
    }
    expect(scene.still).toContain("Vertical 9:16 phone photo");
    expect(scene.motion).toContain("Handheld phone footage");
    expect(scene.motion).toContain("No face");
  });
});

describe("POST /api/offers/:id/content-plan/preview with scripted providers", () => {
  it("happy path: queued, rendering, ready; the clip and its still are served; the job shows in the stats", async () => {
    const t = await appWith();
    try {
      const concept = await t.prepare("off_demo_tavo");
      expect((await t.plan("off_demo_tavo")).preview).toMatchObject({ status: "none", available: true });

      const res = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "brand" });
      expect(res.statusCode).toBe(200);
      expect(ContentPlanSchema.parse(res.json()).preview).toMatchObject({ status: "queued", kind: "video", saved: false, available: false });

      const seen = new Set<string>();
      const done = await t.until("off_demo_tavo", (preview) => {
        seen.add(preview.status);
        return preview.status === "ready";
      });
      expect(seen.has("queued") || seen.has("rendering")).toBe(true);
      expect(done.preview).toMatchObject({ status: "ready", kind: "video", saved: false, available: false });
      expect(done.preview.url).toMatch(/^\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+\.mp4$/);
      expect(done.approvedConceptId).toBe(concept.id);

      // The prompts that left the server: English scene, no brand, no profile name, the fixed rules.
      expect(t.calls.image).toHaveLength(1);
      expect(t.calls.submit).toHaveLength(1);
      expect(t.calls.image[0]).toContain("No face");
      expect(`${t.calls.image[0]} ${t.calls.submit[0]}`).not.toMatch(/zmeu|tavo/i);

      const clip = await t.get(done.preview.url!);
      expect(clip.statusCode).toBe(200);
      expect(clip.headers["content-type"]).toBe("video/mp4");
      expect(clip.headers["accept-ranges"]).toBe("bytes");
      expect(clip.rawPayload.equals(MP4)).toBe(true);
      const part = await t.get(done.preview.url!, { range: "bytes=2-5" });
      expect(part.statusCode).toBe(206);
      expect(part.headers["content-range"]).toBe(`bytes 2-5/${MP4.length}`);
      expect(part.payload).toBe("2345");
      expect((await t.get(done.preview.url!, { range: "bytes=999-" })).statusCode).toBe(416);
      const still = await t.get(done.preview.posterUrl!);
      expect(still.headers["content-type"]).toBe("image/jpeg");
      expect(still.rawPayload.equals(JPEG)).toBe(true);

      const stats = (await t.get("/api/admin/stats")).json();
      expect(stats.calls.some((call: { task: string; outcome: string }) => call.task === "preview" && call.outcome === "ok")).toBe(true);

      // A finished preview is not made twice.
      expect(ContentPlanSchema.parse((await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" })).json()).preview.status).toBe("ready");
      expect(t.calls.submit).toHaveLength(1);
    } finally {
      await t.app.close();
    }
  });

  it("one job per plan at a time", async () => {
    const t = await appWith({ states: ["rendering"], capMs: 300 });
    try {
      await t.prepare("off_demo_tavo");
      await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      const second = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "brand" });
      expect(second.statusCode).toBe(200);
      await t.until("off_demo_tavo", (preview) => preview.status === "failed");
      expect(t.calls.submit).toHaveLength(1);
    } finally {
      await t.app.close();
    }
  });

  it("a job that never finishes is failed at the cap, and one retry starts a new job", async () => {
    const t = await appWith({ states: ["queued", "rendering"], capMs: 150 });
    try {
      await t.prepare("off_demo_tavo");
      await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      const failed = await t.until("off_demo_tavo", (preview) => preview.status === "failed");
      expect(failed.preview).toMatchObject({ status: "failed", url: null, available: true });
      const retry = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      expect(ContentPlanSchema.parse(retry.json()).preview.status).toBe("queued");
      await t.until("off_demo_tavo", (preview) => preview.status === "failed");
      expect(t.calls.submit).toHaveLength(2);
    } finally {
      await t.app.close();
    }
  });

  it("a provider failure, or a text model that cannot describe the scene, gives failed and never a 5xx", async () => {
    for (const options of [{ states: ["failed"] as VideoState[] }, { text: [{ kind: "provider_error" }] as FakeStep[] }]) {
      const t = await appWith(options);
      try {
        await t.prepare("off_demo_ada");
        const res = await t.post(`${t.planUrl("off_demo_ada")}/preview`, { actor: "manager" });
        expect(res.statusCode).toBe(200);
        expect((await t.until("off_demo_ada", (preview) => preview.status === "failed")).preview.status).toBe("failed");
      } finally {
        await t.app.close();
      }
    }
  });

  it("policy off: 409 preview_not_allowed, and switching it off again removes the preview", async () => {
    const t = await appWith();
    try {
      expect((await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" })).json().error.code).toBe("preview_not_allowed");
      await t.prepare("off_demo_tavo");
      await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      await t.until("off_demo_tavo", (preview) => preview.status === "ready");
      await t.post(`${t.planUrl("off_demo_tavo")}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "strategy_only" });
      expect((await t.plan("off_demo_tavo")).preview).toMatchObject({ status: "none", url: null, available: false });
      expect(t.calls.image).toHaveLength(1);
    } finally {
      await t.app.close();
    }
  });

  it("a concept with the creator on camera: 409 not_previewable, nothing is generated", async () => {
    const t = await appWith();
    try {
      await t.prepare("off_demo_tavo", false);
      expect((await t.plan("off_demo_tavo")).preview.available).toBe(false);
      const res = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("not_previewable");
      expect(t.calls.image).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("the kill switch refuses a live job", async () => {
    const t = await appWith();
    try {
      await t.prepare("off_demo_tavo");
      await t.post("/api/admin/ai-mode", { mode: "cache_only" });
      expect((await t.plan("off_demo_tavo")).preview.available).toBe(false);
      const res = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("preview_unavailable");
      expect(t.calls.image).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("the ceiling of live jobs per process", async () => {
    const t = await appWith({ ceiling: 1 });
    try {
      await t.prepare("off_demo_tavo");
      await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      await t.until("off_demo_tavo", (preview) => preview.status === "ready");
      await t.prepare("off_demo_ada");
      expect((await t.plan("off_demo_ada")).preview.available).toBe(false);
      const res = await t.post(`${t.planUrl("off_demo_ada")}/preview`, { actor: "manager" });
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("preview_unavailable");
      expect(t.calls.submit).toHaveLength(1);
    } finally {
      await t.app.close();
    }
  });

  it("with no provider configured the preview is unavailable and the control does not exist", async () => {
    const t = await appWith({ noAdapters: true });
    try {
      await t.prepare("off_demo_tavo");
      expect((await t.plan("off_demo_tavo")).preview.available).toBe(false);
      expect((await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" })).json().error.code).toBe("preview_unavailable");
      expect((await t.get("/api/studio/preview")).json()).toEqual({ available: false });
      expect((await t.get("/api/media/preview/nothing.mp4")).statusCode).toBe(404);
      expect((await t.get("/api/media/preview/..%2F..%2Fpackage.json")).statusCode).toBe(404);
    } finally {
      await t.app.close();
    }
  });
});

describe("the studio preview", () => {
  it("opt-in by the output choice; a chosen faceless concept gets a clip; the plan is polled by its id", async () => {
    const t = await appWith();
    try {
      expect((await t.get("/api/studio/preview")).json()).toEqual({ available: false });
      const body = { song: "Morenito", mood: "Latin pop, summer", lang: "en" };
      const plain = StudioPlanSchema.parse((await t.post("/api/studio/plan", body)).json());
      const written = StudioPlanSchema.parse((await t.post("/api/studio/plan", { ...body, output: "preview_allowed" })).json());
      expect(written.previewAvailableFor).toEqual([]);
      await t.live();
      expect((await t.get("/api/studio/preview")).json()).toEqual({ available: true });

      expect(plain.mediaPolicy).toBe("strategy_only");
      expect(plain.previewAvailableFor).toEqual([]);
      expect((await t.post(`/api/studio/plans/${plain.planId}/preview`, { conceptId: "k1" })).json().error.code).toBe("preview_not_allowed");

      const plan = StudioPlanSchema.parse((await t.get(`/api/studio/plans/${written.planId}`)).json());
      const faceless = plan.concepts.filter((concept) => concept.previewable).map((concept) => concept.id);
      expect(faceless.length).toBeGreaterThan(0);
      expect(plan.previewAvailableFor).toEqual(faceless);
      const onCamera = plan.concepts.find((concept) => !concept.previewable)!;
      expect((await t.post(`/api/studio/plans/${plan.planId}/preview`, { conceptId: onCamera.id })).json().error.code).toBe("not_previewable");

      const started = StudioPlanSchema.parse((await t.post(`/api/studio/plans/${plan.planId}/preview`, { conceptId: faceless[0] })).json());
      expect(started.preview).toMatchObject({ status: "queued" });
      expect(started.previewConceptId).toBe(faceless[0]);
      expect(started.previewAvailableFor).toEqual([]);
      let now = started;
      for (let i = 0; i < 300 && now.preview?.status !== "ready"; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        now = StudioPlanSchema.parse((await t.get(`/api/studio/plans/${plan.planId}`)).json());
      }
      expect(now.preview).toMatchObject({ status: "ready", saved: false });
      expect((await t.get(now.preview!.url!)).statusCode).toBe(200);
      // The artist, the label and the song never reach the image or video model.
      expect(`${t.calls.image[0]} ${t.calls.submit[0]}`).not.toMatch(/inna|global records|morenito/i);
      expect((await t.get("/api/studio/plans/sp_unknown")).statusCode).toBe(404);
    } finally {
      await t.app.close();
    }
  });
});

describe("saved clips", () => {
  const concept = { id: "k1", format: "pov", previewable: true, title: "t", hook: "h", voiceover: ["v"], beats: ["a", "b", "c"], onScreenText: ["x"], caption: "c. #ad", sound: "s", whyItFits: "w" } as Concept;
  const withManifest = (over: Record<string, unknown> = {}) => {
    const dir = tmp();
    mkdirSync(path.join(dir, "media"), { recursive: true });
    writeFileSync(path.join(dir, "media", "off_x-k1.mp4"), MP4);
    writeFileSync(path.join(dir, "media", "off_x-k1.jpg"), JPEG);
    const clip = {
      key: "off_x",
      conceptId: "k1",
      conceptHash: conceptHash(concept),
      contentPromptVersion: CONTENT_PROMPT_VERSION,
      scenePromptVersion: SCENE_PROMPT_VERSION,
      file: "off_x-k1.mp4",
      poster: "off_x-k1.jpg",
      savedAt: "2026-12-12T10:00:00.000Z",
      madeWith: "test",
      ...over,
    };
    writeFileSync(path.join(dir, "media", "manifest.json"), JSON.stringify({ clips: [clip] }));
    return new SavedClips(dir);
  };
  const runnerWith = (saved: SavedClips, mode: "live" | "cache_only") => {
    const f = fakes();
    const ai = new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "live" }, adapters: [fakeAdapter([SCENE])] });
    ai.setMode(mode);
    return { runner: new PreviewRunner({ ai, image: f.image, video: f.video, saved, runtimeDir: tmp(), pollMs: 5, capMs: 500 }), ...f };
  };

  it("a saved clip answers ready at once, saved: true, also with the kill switch on, and no provider is called", () => {
    for (const mode of ["live", "cache_only"] as const) {
      const { runner, calls } = runnerWith(withManifest(), mode);
      const seen: ContentPreview[] = [];
      expect(runner.available("off_x", concept)).toBe(true);
      const result = runner.start({ planKey: "off_x", savedKey: "off_x", concept, context: { subject: "", never: [] }, update: (preview) => seen.push(preview) > 0 });
      expect(result).toEqual({ ok: true, preview: { status: "ready", kind: "video", url: "/api/media/preview/off_x-k1.mp4", posterUrl: "/api/media/preview/off_x-k1.jpg", saved: true, available: false } });
      expect(seen).toHaveLength(1);
      expect(calls.image).toHaveLength(0);
      expect(runner.jobsStarted).toBe(0);
    }
  });

  it("with the kill switch on and no saved clip, nothing is available", () => {
    const { runner } = runnerWith(new SavedClips(null), "cache_only");
    expect(runner.available("off_x", concept)).toBe(false);
    expect(runner.start({ planKey: "off_x", savedKey: "off_x", concept, context: { subject: "", never: [] }, update: () => true })).toEqual({ ok: false, reason: "switched_off" });
  });

  it("a clip answers only for the concept and the prompts it was made with", () => {
    const saved = withManifest();
    expect(saved.find("off_x", concept)?.file).toBe("off_x-k1.mp4");
    expect(saved.find("off_x", { ...concept, beats: ["a", "b", "other"] })).toBeNull();
    expect(saved.find("off_x", { ...concept, id: "k2" })).toBeNull();
    expect(saved.find("off_y", concept)).toBeNull();
    expect(withManifest({ scenePromptVersion: "older" }).size).toBe(0);
    expect(withManifest({ file: "missing.mp4" }).size).toBe(0);
    expect(withManifest({ file: "../secret.mp4" }).size).toBe(0);
  });
});

describe("the committed clips of the stage examples", () => {
  it("with no key at all: off_demo_tavo and the studio preset answer ready from data/media, under 5 MB each", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    const get = (url: string) => app.inject({ method: "GET", url });
    const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
    try {
      const url = "/api/offers/off_demo_tavo/content-plan";
      await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      const plan = ContentPlanSchema.parse((await get(url)).json());
      const pov = plan.concepts.find((concept) => concept.format === "pov")!;
      await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: pov.id });
      expect(ContentPlanSchema.parse((await get(url)).json()).preview.available).toBe(true);
      const ready = ContentPlanSchema.parse((await post(`${url}/preview`, { actor: "brand" })).json());
      expect(ready.preview).toMatchObject({ status: "ready", kind: "video", saved: true, url: `/api/media/preview/off_demo_tavo-${pov.id}.mp4` });
      const clip = await get(ready.preview.url!);
      expect(clip.statusCode).toBe(200);
      expect(clip.headers["content-type"]).toBe("video/mp4");
      expect(clip.rawPayload.length).toBeLessThan(5 * 1024 * 1024);
      expect((await get(ready.preview.posterUrl!)).headers["content-type"]).toBe("image/jpeg");
      // Another concept of the same plan has no saved clip and, with no provider, no preview.
      await post("/api/admin/reset");
      await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      const other = plan.concepts.find((concept) => concept.id !== pov.id)!;
      await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: other.id });
      expect(ContentPlanSchema.parse((await get(url)).json()).preview.available).toBe(false);

      expect((await get("/api/studio/preview")).json()).toEqual({ available: true });
      const studio = StudioPlanSchema.parse((await post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
      expect(studio.previewAvailableFor).toHaveLength(1);
      const shown = StudioPlanSchema.parse((await post(`/api/studio/plans/${studio.planId}/preview`, { conceptId: studio.previewAvailableFor![0] })).json());
      expect(shown.preview).toMatchObject({ status: "ready", saved: true });
      expect((await get(shown.preview!.url!)).rawPayload.length).toBeLessThan(5 * 1024 * 1024);
    } finally {
      await app.close();
    }
  });
});

describe("previewAdaptersFromEnv", () => {
  it("builds an adapter only when its key and its model variable are both set", () => {
    expect(previewAdaptersFromEnv({})).toEqual({ image: null, video: null });
    expect(previewAdaptersFromEnv({ OPENAI_API_KEY: "k", FAL_KEY: "k" })).toEqual({ image: null, video: null });
    expect(previewAdaptersFromEnv({ AI_IMAGE_MODEL: "m", FAL_VIDEO_ENDPOINT: "e" })).toEqual({ image: null, video: null });
    const both = previewAdaptersFromEnv({ OPENAI_API_KEY: "k", AI_IMAGE_MODEL: "m", FAL_KEY: "k", FAL_VIDEO_ENDPOINT: "owner/model" });
    expect(both.image).not.toBeNull();
    expect(both.video).not.toBeNull();
  });
});
