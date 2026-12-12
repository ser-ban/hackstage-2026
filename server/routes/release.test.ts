// The talent side sees a preview first (docs/15-content-addon.md section 15): the manager shares
// a finished preview, and until then the brand is given its status and nothing of the clip.
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { ContentPlanActionRequestSchema, ContentPlanSchema, ContentPreviewSchema, StudioPlanSchema, type ContentPlan } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter } from "../ai/testing";
import { buildApp } from "../app";
import { contentInputFor } from "../content/input";
import { ContentPlanStore } from "../content/plans";
import type { ImageAdapter, VideoAdapter, VideoState } from "../content/preview-adapters";
import { NO_PREVIEW } from "../content/preview-runner";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";

const URL = "/api/offers/off_demo_tavo/content-plan";
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "release-test-"));

function helpers(app: FastifyInstance, url = URL) {
  const post = (path: string, payload?: unknown) => app.inject({ method: "POST", url: path, payload: payload as object | undefined });
  const as = async (viewer: "manager" | "brand" | null) => ContentPlanSchema.parse((await app.inject({ method: "GET", url: viewer ? `${url}?viewer=${viewer}` : url })).json());
  const act = (actor: string, body: object) => post(`${url}/actions`, { actor, ...body });
  const release = (actor = "manager") => act(actor, { type: "release_preview" });
  /** Generated media allowed, one concept approved. */
  const prepare = async (conceptId: string) => {
    await act("manager", { type: "set_media_policy", mediaPolicy: "preview_allowed" });
    await act("manager", { type: "approve", conceptId });
  };
  const start = () => post(`${url}/preview`, { actor: "manager" });
  return { post, as, act, release, prepare, start };
}

/** What the brand is given of a preview that has not been shared: its status, nothing of the clip. */
const WITHHELD = { url: null, posterUrl: null, audioUrl: null, bedUrl: null, voice: null, clipKind: null, face: null, saved: false, available: false, released: false };

describe("the contract of the release step", () => {
  it("the action carries no field of its own; a preview without the flag reads as not shared", () => {
    expect(ContentPlanActionRequestSchema.parse({ actor: "manager", type: "release_preview" })).toEqual({ actor: "manager", type: "release_preview" });
    expect(ContentPlanActionRequestSchema.safeParse({ actor: "label", type: "release_preview" }).success).toBe(false);
    // A plan stored or sent before the step existed still parses.
    const older = ContentPreviewSchema.parse({ status: "ready", kind: "video", url: "/api/media/preview/a.mp4", posterUrl: null, saved: true });
    expect(older.released).toBeUndefined();
    expect(ContentPreviewSchema.parse({ ...older, released: true }).released).toBe(true);
    expect(ContentPreviewSchema.safeParse({ ...older, released: "yes" }).success).toBe(false);
  });
});

describe("the saved clips of the stage example follow the same rule", () => {
  it("a saved talking clip: the manager is given the clip, the brand its status alone, until the manager shares it", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    const t = helpers(app);
    try {
      const talking = (await t.as("manager")).concepts.find((concept) => concept.format === "day_in_life")!;
      // Before any preview: the plan is the same for both sides, but for the face reference.
      expect((await t.as("manager")).faceReference).toEqual({ url: "/api/media/person/tavo.jpg", kind: "fictional" });
      expect((await t.as("brand")).faceReference).toBeNull();
      expect({ ...(await t.as("brand")), faceReference: null }).toEqual({ ...(await t.as("manager")), faceReference: null });
      await t.prepare(talking.id);

      // Nothing to share before a preview exists.
      const early = await t.release();
      expect(early.statusCode).toBe(409);
      expect(early.json().error.code).toBe("preview_not_ready");

      const started = ContentPlanSchema.parse((await t.start()).json());
      expect(started.preview).toMatchObject({ status: "ready", saved: true, clipKind: "talking", released: false });
      expect(started.preview.url).toMatch(/\.mp4$/);

      const manager = await t.as("manager");
      expect(manager.preview).toMatchObject({ status: "ready", saved: true, clipKind: "talking", face: "fictional", voice: "cloned", released: false });
      expect(manager.preview.url).toMatch(/^\/api\/media\/preview\/off_demo_tavo-k2\.mp4$/);
      expect(manager.preview.posterUrl).toMatch(/\.jpg$/);
      expect(manager.preview.captions!.length).toBeGreaterThan(0);
      expect(manager.faceReference).toEqual({ url: "/api/media/person/tavo.jpg", kind: "fictional" });

      // The brand: the same plan, the status of the preview, and nothing of the clip or of the face it was made from.
      for (const viewer of ["brand", null] as const) {
        const brand = await t.as(viewer);
        expect(brand.preview).toMatchObject({ status: "ready", kind: "video", ...WITHHELD });
        expect(brand.preview.captions).toBeUndefined();
        expect(brand.faceReference).toBeNull();
        expect(JSON.stringify(brand)).not.toMatch(/\.mp4|\.mp3|off_demo_tavo-k2|tavo\.jpg/);
        expect({ ...brand, preview: null, faceReference: null }).toEqual({ ...manager, preview: null, faceReference: null });
      }

      // The brand cannot share it, and its refusal does not carry the clip either.
      const refused = await t.release("brand");
      expect(refused.statusCode).toBe(409);
      expect(refused.json().error).toMatchObject({ code: "not_your_turn", message: "Only the manager shares a preview." });
      expect(JSON.stringify(refused.json())).not.toMatch(/\.mp4|tavo\.jpg/);
      expect((await t.as("brand")).preview.released).toBe(false);
      // Nor does the brand's refused request for a preview.
      const asked = await t.post(`${URL}/preview`, { actor: "brand" });
      expect(asked.statusCode).toBe(409);
      expect(JSON.stringify(asked.json())).not.toMatch(/\.mp4|tavo\.jpg/);

      const shared = await t.release();
      expect(shared.statusCode).toBe(200);
      expect(ContentPlanSchema.parse(shared.json()).preview).toMatchObject({ status: "ready", released: true, url: manager.preview.url });

      // Now the brand is given what the manager is.
      const after = await t.as("brand");
      expect(after).toEqual(await t.as("manager"));
      expect(after.preview).toMatchObject({ released: true, url: manager.preview.url, posterUrl: manager.preview.posterUrl, clipKind: "talking" });
      expect(after.preview.captions).toEqual(manager.preview.captions);
      expect(after.faceReference).toEqual(manager.faceReference);

      // Sharing twice changes nothing.
      const again = await t.release();
      expect(again.statusCode).toBe(200);
      expect(ContentPlanSchema.parse(again.json())).toEqual(after);
    } finally {
      await app.close();
    }
  });

  it("a saved faceless clip with a voice: its sound and its captions are withheld with it", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    const t = helpers(app);
    try {
      await t.prepare("k1");
      await t.start();
      const manager = await t.as("manager");
      expect(manager.preview).toMatchObject({ status: "ready", saved: true, clipKind: "faceless", released: false });
      expect(manager.preview.audioUrl).toMatch(/\.mp3$/);
      expect(manager.preview.captions!.length).toBeGreaterThan(0);
      const brand = await t.as("brand");
      expect(brand.preview).toMatchObject({ status: "ready", ...WITHHELD, bed: false });
      expect(brand.preview.captions).toBeUndefined();
      await t.release();
      expect(await t.as("brand")).toEqual(await t.as("manager"));
    } finally {
      await app.close();
    }
  });

  it("switching generated media off takes the preview away, and the same clip started again is not shared", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    const t = helpers(app);
    try {
      await t.prepare("k1");
      await t.start();
      await t.release();
      expect((await t.as("brand")).preview).toMatchObject({ status: "ready", released: true });

      await t.act("manager", { type: "set_media_policy", mediaPolicy: "strategy_only" });
      expect((await t.as("brand")).preview).toMatchObject({ status: "none", released: false, url: null });
      await t.act("manager", { type: "set_media_policy", mediaPolicy: "preview_allowed" });
      expect(ContentPlanSchema.parse((await t.start()).json()).preview).toMatchObject({ status: "ready", saved: true, released: false });
      expect((await t.as("brand")).preview).toMatchObject({ status: "ready", ...WITHHELD });
    } finally {
      await app.close();
    }
  });

  it("with a folder to write to, what was shared stays shared after a restart", async () => {
    const dir = tmp();
    const first = await buildApp({ webDist: "/nonexistent", persistDir: dir });
    try {
      const t = helpers(first);
      await t.prepare("k1");
      await t.start();
      await t.release();
    } finally {
      await first.close();
    }
    const second = await buildApp({ webDist: "/nonexistent", persistDir: dir });
    try {
      expect((await helpers(second).as("brand")).preview).toMatchObject({ status: "ready", released: true });
      expect((await helpers(second).as("brand")).preview.url).toMatch(/\.mp4$/);
    } finally {
      await second.close();
    }
  });

  it("the studio has no brand side: its preview carries no such step", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    try {
      const post = (url: string, payload: unknown) => app.inject({ method: "POST", url, payload: payload as object });
      const made = StudioPlanSchema.parse((await post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
      const conceptId = made.previewAvailableFor![0];
      const plan = StudioPlanSchema.parse((await post(`/api/studio/plans/${made.planId}/preview`, { conceptId })).json());
      expect(plan.preview).toMatchObject({ status: "ready", saved: true });
      expect(plan.preview!.url).toMatch(/\.mp4$/);
      expect(plan.preview!.released).toBeUndefined();
    } finally {
      await app.close();
    }
  });
});

// A live job with scripted adapters: no network, short timings.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("clip-bytes-0123456789");

async function liveApp(states: VideoState[]) {
  let polls = 0;
  let jobs = 0;
  const job = { requestId: "req", statusUrl: "https://example.invalid/status", responseUrl: "https://example.invalid/result" };
  const image: ImageAdapter = { generate: async () => JPEG };
  const video: VideoAdapter = {
    async submit() {
      jobs += 1;
      polls = 0;
      return job;
    },
    async status() {
      const state = states[Math.min(polls, states.length - 1)];
      polls += 1;
      return state;
    },
    download: async () => MP4,
  };
  const scene = { kind: "ok" as const, data: { still: "A hand holds a plain can on a table.", motion: "The hand lifts the can." } };
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    adapters: [fakeAdapter([scene, scene, scene])],
    env: { ...FAKE_ENV, AI_MODE: "cache_only" },
    preview: { image, video, voice: null, talk: null, sound: null, publicBaseUrl: null, pollMs: 15, capMs: 2_000, runtimeDir: tmp() },
  });
  const t = helpers(app);
  const prepare = async () => {
    await t.act("manager", { type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await t.as("manager")).concepts.find((item) => item.previewable)!;
    await t.act("manager", { type: "approve", conceptId: concept.id });
    await t.post("/api/admin/ai-mode", { mode: "live" });
  };
  const until = async (done: (plan: ContentPlan) => boolean) => {
    for (let i = 0; i < 400; i += 1) {
      const now = await t.as("manager");
      if (done(now)) return now;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error("the preview did not reach the expected state");
  };
  return { app, ...t, prepare, until, jobs: () => jobs };
}

describe("a live render and the release step", () => {
  it("while it renders the brand is given the status and not the still; a clip that is not ready cannot be shared", async () => {
    const t = await liveApp(["queued", "rendering", "rendering", "rendering", "completed"]);
    try {
      await t.prepare();
      expect(ContentPlanSchema.parse((await t.start()).json()).preview.status).toBe("queued");
      const rendering = await t.until((plan) => plan.preview.status === "rendering");
      // The manager already sees the still the clip is made from.
      expect(rendering.preview.posterUrl).toMatch(/\.jpg$/);
      const brand = await t.as("brand");
      expect(["rendering", "ready"]).toContain(brand.preview.status);
      expect(brand.preview).toMatchObject({ kind: "video", ...WITHHELD });

      if ((await t.as("manager")).preview.status !== "ready") {
        const early = await t.release();
        expect(early.statusCode).toBe(409);
        expect(early.json().error.code).toBe("preview_not_ready");
        expect(ContentPlanSchema.parse(early.json().error.details.plan).preview.released).toBe(false);
      }

      const ready = await t.until((plan) => plan.preview.status === "ready");
      expect(ready.preview).toMatchObject({ status: "ready", saved: false, released: false });
      expect((await t.as("brand")).preview).toMatchObject({ status: "ready", ...WITHHELD });
      expect((await t.release()).statusCode).toBe(200);
      expect((await t.as("brand")).preview).toMatchObject({ status: "ready", released: true, url: ready.preview.url, posterUrl: ready.preview.posterUrl });
    } finally {
      await t.app.close();
    }
  });

  it("a failed job tells the brand it failed; the retry is a new render and starts unshared", async () => {
    const t = await liveApp(["failed"]);
    try {
      await t.prepare();
      await t.start();
      await t.until((plan) => plan.preview.status === "failed");
      expect((await t.as("brand")).preview).toMatchObject({ status: "failed", ...WITHHELD });
      const refused = await t.release();
      expect(refused.statusCode).toBe(409);
      expect(refused.json().error.code).toBe("preview_not_ready");
      expect(t.jobs()).toBe(1);
    } finally {
      await t.app.close();
    }
  });
});

describe("ContentPlanStore: who says a preview is shared", () => {
  const dataset = loadDataset();
  const offers = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "test" });
  const input = contentInputFor(offers.get("off_demo_tavo")!, dataset);
  const READY = { ...NO_PREVIEW, status: "ready" as const, kind: "video" as const, url: "/api/media/preview/a.mp4", clipKind: "faceless" as const };

  it("only the manager's action shares; the runner cannot, and a later part of the same clip keeps what the manager said", async () => {
    const plans = new ContentPlanStore();
    const plan = await plans.getOrCreate(input);
    expect(plans.releasePreview("off_nope")).toBeNull();
    expect(plans.releasePreview(plan.offerId)).toMatchObject({ ok: false });
    plans.setMediaPolicy(plan.offerId, "preview_allowed");

    // A runner that claims the clip is shared is not believed.
    expect(plans.setPreview(plan.offerId, plan.createdAt, { ...READY, released: true })).toBe(true);
    expect(plans.get(plan.offerId)!.preview.released).toBe(false);

    expect(plans.releasePreview(plan.offerId)).toMatchObject({ ok: true, plan: { preview: { released: true } } });
    // The sound bed of a live clip arrives after the clip: the same render, still shared.
    plans.setPreview(plan.offerId, plan.createdAt, { ...READY, bedUrl: "/api/media/preview/a-bed.mp3", bed: true });
    expect(plans.get(plan.offerId)!.preview).toMatchObject({ released: true, bedUrl: "/api/media/preview/a-bed.mp3" });

    // A new render passes through another state and starts unshared, also when it ends on the same file.
    plans.setPreview(plan.offerId, plan.createdAt, { ...NO_PREVIEW, status: "queued", kind: "video" });
    expect(plans.get(plan.offerId)!.preview.released).toBe(false);
    expect(plans.releasePreview(plan.offerId)).toMatchObject({ ok: false });
    plans.setPreview(plan.offerId, plan.createdAt, READY);
    expect(plans.get(plan.offerId)!.preview).toMatchObject({ status: "ready", released: false });
  });
});
