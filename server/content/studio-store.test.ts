// Studio plans survive a restart: the file under DATA_DIR, what comes back at boot, the cap.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { StudioPlanSchema, STUDIO_PRESET, type StudioPlan } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import type { SongInput } from "./input";
import type { ImageAdapter, VideoAdapter } from "./preview-adapters";
import { songFallbackConcepts } from "./song-templates";
import { studioPlanPersistence, StudioPlanStore } from "./studio";

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "studio-store-test-"));
const input: SongInput = { kind: "song", lang: "en", artist: STUDIO_PRESET.artist, label: STUDIO_PRESET.label, song: "Morenito", mood: "Latin pop, summer" };
const planOf = (planId: string, over: Partial<StudioPlan> = {}): StudioPlan =>
  StudioPlanSchema.parse({ artist: input.artist, label: input.label, song: input.song, mood: input.mood, lang: "en", source: "fallback", concepts: songFallbackConcepts(input), planId, mediaPolicy: "preview_allowed", ...over });
const ready = { status: "ready", kind: "video", url: "/api/media/preview/sp_a-k3-abc.mp4", posterUrl: "/api/media/preview/sp_a-k3-abc.jpg", saved: false, clipKind: "faceless" };

describe("the studio plan file", () => {
  it("every change is written; a new store reads the plans back in order", () => {
    const dir = tmp();
    const store = new StudioPlanStore(50, studioPlanPersistence(dir, () => true));
    store.add("sp_a", planOf("sp_a"), input);
    store.add("sp_b", planOf("sp_b"), input);
    store.update("sp_a", { preview: StudioPlanSchema.parse(planOf("sp_a", { preview: ready } as Partial<StudioPlan>)).preview, previewConceptId: "k3" });
    expect(existsSync(path.join(dir, "studio-plans.json"))).toBe(true);

    const again = new StudioPlanStore(50, studioPlanPersistence(dir, () => true));
    expect(again.size).toBe(2);
    expect(again.get("sp_a")?.plan).toMatchObject({ planId: "sp_a", previewConceptId: "k3", preview: { status: "ready", url: ready.url, posterUrl: ready.posterUrl } });
    expect(again.get("sp_a")?.input).toEqual(input);
    expect(again.get("sp_b")?.plan.concepts).toHaveLength(3);

    again.clear();
    expect(JSON.parse(readFileSync(path.join(dir, "studio-plans.json"), "utf8"))).toEqual([]);
    expect(new StudioPlanStore(50, studioPlanPersistence(dir, () => true)).size).toBe(0);
  });

  it("a clip whose file is gone, or a job that was running when the process stopped, comes back with no preview", () => {
    const dir = tmp();
    const store = new StudioPlanStore(50, studioPlanPersistence(dir, () => true));
    const withPreview = (planId: string, status: string) => planOf(planId, { preview: { ...ready, status }, previewConceptId: "k3" } as Partial<StudioPlan>);
    store.add("sp_gone", withPreview("sp_gone", "ready"), input);
    store.add("sp_running", withPreview("sp_running", "rendering"), input);
    store.add("sp_failed", withPreview("sp_failed", "failed"), input);
    store.add("sp_kept", planOf("sp_kept", { preview: { ...ready, url: "/api/media/preview/kept.mp4" }, previewConceptId: "k3" } as Partial<StudioPlan>), input);

    const again = new StudioPlanStore(50, studioPlanPersistence(dir, (url) => url.endsWith("kept.mp4")));
    for (const id of ["sp_gone", "sp_running", "sp_failed"]) {
      expect(again.get(id)?.plan, id).toMatchObject({ previewConceptId: null, preview: { status: "none", url: null, posterUrl: null, audioUrl: null, music: false } });
      expect(again.get(id)?.plan.concepts, id).toHaveLength(3);
    }
    expect(again.get("sp_kept")?.plan).toMatchObject({ previewConceptId: "k3", preview: { status: "ready", url: "/api/media/preview/kept.mp4" } });
  });

  it("the newest 50 are kept; a broken file or a plan that no longer fits the contract costs only itself", () => {
    const dir = tmp();
    const store = new StudioPlanStore(50, studioPlanPersistence(dir, () => true));
    for (let i = 0; i < 53; i += 1) store.add(`sp_${i}`, planOf(`sp_${i}`), input);
    const again = new StudioPlanStore(50, studioPlanPersistence(dir, () => true));
    expect(again.size).toBe(50);
    expect(again.get("sp_2")).toBeUndefined();
    expect(again.get("sp_3")).toBeDefined();
    expect(again.get("sp_52")).toBeDefined();

    const file = path.join(dir, "studio-plans.json");
    const stored = JSON.parse(readFileSync(file, "utf8")) as unknown[];
    writeFileSync(file, JSON.stringify([{ planId: "sp_old", plan: { concepts: [] }, input }, ...stored.slice(0, 2)]));
    expect(new StudioPlanStore(50, studioPlanPersistence(dir, () => true)).size).toBe(2);
    writeFileSync(file, "{ not json");
    expect(new StudioPlanStore(50, studioPlanPersistence(dir, () => true)).size).toBe(0);
    expect(studioPlanPersistence(undefined, () => true)).toBeUndefined();
  });
});

describe("a studio plan across a restart of the app", () => {
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
  const MP4 = Buffer.from("clip-bytes-0123456789");
  const SCENE: FakeStep = { kind: "ok", data: { still: "Shoes step onto plain grey paving slabs in warm low sun, a kerb at the edge.", motion: "The shoes take three steps forward." } };
  const boot = (persistDir: string, runtimeDir: string) => {
    const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
    const image: ImageAdapter = { generate: async () => JPEG };
    const video: VideoAdapter = { submit: async () => job, status: async () => "completed", download: async () => MP4 };
    return buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      persistDir,
      adapters: [fakeAdapter([SCENE])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only" },
      preview: { image, video, voice: null, sound: null, pollMs: 5, capMs: 2_000, runtimeDir },
    });
  };

  it("the strategy and its finished clip are still there; without the clip file the preview can be asked again; a reset clears them", async () => {
    const [persistDir, runtimeDir] = [tmp(), tmp()];
    let app = await boot(persistDir, runtimeDir);
    const get = (url: string) => app.inject({ method: "GET", url });
    const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
    const studio = StudioPlanSchema.parse((await post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
    const concept = studio.concepts.find((item) => item.previewable)!;
    await post("/api/admin/ai-mode", { mode: "live" });
    await post(`/api/studio/plans/${studio.planId}/preview`, { conceptId: concept.id });
    let plan = studio;
    for (let i = 0; i < 400 && plan.preview?.status !== "ready"; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      plan = StudioPlanSchema.parse((await get(`/api/studio/plans/${studio.planId}`)).json());
    }
    expect(plan.preview?.status).toBe("ready");
    const clipUrl = plan.preview!.url!;
    await app.close();

    // A redeploy: a new process on the same volume.
    app = await boot(persistDir, runtimeDir);
    const after = StudioPlanSchema.parse((await get(`/api/studio/plans/${studio.planId}`)).json());
    expect(after.concepts).toEqual(studio.concepts);
    expect(after).toMatchObject({ planId: studio.planId, song: "Morenito", mediaPolicy: "preview_allowed", previewConceptId: concept.id, preview: { status: "ready", url: clipUrl, saved: false } });
    expect((await get(clipUrl)).rawPayload.equals(MP4)).toBe(true);
    await app.close();

    // The clip file is lost: the plan stays, the preview is none and can be asked for again.
    rmSync(path.join(runtimeDir, clipUrl.split("/").pop()!));
    app = await boot(persistDir, runtimeDir);
    await post("/api/admin/ai-mode", { mode: "live" });
    const lost = StudioPlanSchema.parse((await get(`/api/studio/plans/${studio.planId}`)).json());
    expect(lost.preview).toMatchObject({ status: "none", url: null });
    expect(lost.previewConceptId ?? null).toBeNull();
    expect(lost.previewAvailableFor).toContain(concept.id);
    expect(lost.concepts).toEqual(studio.concepts);

    // The admin reset clears the studio plans, also on disk.
    expect((await post("/api/admin/reset")).statusCode).toBe(200);
    expect((await get(`/api/studio/plans/${studio.planId}`)).statusCode).toBe(404);
    await app.close();
    app = await boot(persistDir, runtimeDir);
    expect((await get(`/api/studio/plans/${studio.planId}`)).statusCode).toBe(404);
    await app.close();
  });
});
