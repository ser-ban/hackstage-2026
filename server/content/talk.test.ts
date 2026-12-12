// The talking preview with scripted adapters: no network, short timings.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONCEPT_FORMATS,
  conceptPreviewKind,
  ContentPlanSchema,
  isPreviewableFormat,
  isTalkingFormat,
  PREVIEW_PIPELINE_BY_FORMAT,
  PREVIEW_PIPELINES,
  StudioPlanSchema,
  type Concept,
  type ContentPlan,
  type ContentPreview,
} from "../../shared/contracts";
import { AiRuntime } from "../ai/runtime";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { FaceReferences, type FaceReference } from "./face-refs";
import { createFalTalkAdapter, previewAdaptersFromEnv, publicBaseUrl, type ClipRefiner, type ImageAdapter, type ImageReference, type TalkAdapter, type VideoAdapter, type VideoState } from "./preview-adapters";
import { PreviewRunner } from "./preview-runner";
import type { SceneContext } from "./preview-scene";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { SCENE_PROMPT_VERSION } from "./preview-scene";
import { conceptHash, SavedClips } from "./saved-clips";
import { finishTalk, TALK_PROMPT_VERSION, TALK_SYSTEM, talkRequest } from "./talk-scene";
import type { VoiceAdapter } from "./voice";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("talking-clip-bytes-0123456789");
const MP3 = Buffer.from("ID3-fake-mp3-bytes");
const TALK: FakeStep = {
  kind: "ok",
  data: { setting: "Black flight cases and coiled cables stand behind them, in front of a dark curtain with warm stage light. A towel hangs on one shoulder.", manner: "They speak a little out of breath and smile, with small nods." },
};
const BASE = "https://app.example";
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "talk-test-"));

function fakes(states: VideoState[] = ["queued", "rendering", "completed"], voiceFails = false) {
  const calls = { image: [] as string[], sizes: [] as Array<string | undefined>, references: [] as ImageReference[][], talk: [] as Array<{ prompt: string; audioUrl: string; still: Buffer }>, video: 0, voice: [] as string[] };
  const image: ImageAdapter = {
    async generate({ prompt, references, size }) {
      calls.image.push(prompt);
      calls.sizes.push(size);
      calls.references.push(references ?? []);
      return JPEG;
    },
  };
  const voice: VoiceAdapter = {
    kind: "cloned",
    async synthesize({ text }) {
      calls.voice.push(text);
      if (voiceFails) throw new Error("The voice provider answered 500.");
      return MP3;
    },
  };
  let polls = 0;
  const job = { requestId: "req_talk", statusUrl: "https://example.invalid/status", responseUrl: "https://example.invalid/result" };
  const talk: TalkAdapter = {
    async submit({ prompt, audioUrl, still }) {
      calls.talk.push({ prompt, audioUrl, still });
      return job;
    },
    async status() {
      const state = states[Math.min(polls, states.length - 1)];
      polls += 1;
      return state;
    },
    async download() {
      return MP4;
    },
  };
  const video: VideoAdapter = {
    async submit() {
      calls.video += 1;
      return job;
    },
    async status() {
      return "completed";
    },
    async download() {
      return MP4;
    },
  };
  return { image, voice, talk, video, calls };
}

async function appWith(options: { faces?: boolean; publicBaseUrl?: string | null; talk?: boolean; voiceFails?: boolean; text?: FakeStep[]; refine?: ClipRefiner } = {}) {
  const f = fakes(undefined, options.voiceFails);
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    adapters: [fakeAdapter(options.text ?? [TALK])],
    // Plans come from the templates (cache_only); `prepare` switches the model step on afterwards.
    env: { ...FAKE_ENV, AI_MODE: "cache_only" },
    preview: {
      image: f.image,
      video: f.video,
      voice: f.voice,
      talk: options.talk === false ? null : f.talk,
      refine: options.refine,
      publicBaseUrl: options.publicBaseUrl === undefined ? BASE : options.publicBaseUrl,
      faces: options.faces,
      pollMs: 10,
      capMs: 2_000,
      runtimeDir: tmp(),
    },
  });
  const get = (url: string) => app.inject({ method: "GET", url });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const planUrl = (id: string) => `/api/offers/${id}/content-plan`;
  const plan = async (id: string) => ContentPlanSchema.parse((await get(planUrl(id))).json());
  /** Allows generated media, approves the first concept with (or without) the creator on camera, switches the model step on. */
  const prepare = async (id: string, onCamera = true): Promise<Concept> => {
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await plan(id)).concepts.find((item) => item.previewable !== onCamera)!;
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
    await post("/api/admin/ai-mode", { mode: "live" });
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
  const preview = (id: string) => post(`${planUrl(id)}/preview`, { actor: "manager" });
  return { app, get, post, planUrl, plan, prepare, until, preview, ...f };
}

describe("which concepts can have a preview", () => {
  it("a faceless format always; a format with the creator on camera only with a face reference", () => {
    for (const format of ["pov", "product_in_hand", "before_after", "text_overlay"]) {
      expect(conceptPreviewKind({ format }, false)).toBe("faceless");
      expect(conceptPreviewKind({ format }, true)).toBe("faceless");
    }
    for (const format of ["talk_to_camera", "get_ready", "day_in_life", "dance", "transition"]) {
      expect(conceptPreviewKind({ format }, false)).toBeNull();
      expect(conceptPreviewKind({ format }, true)).toBe("talking");
    }
  });
});

describe("face references", () => {
  it("the two fictional creators of the stage examples have a committed, generated portrait", () => {
    const faces = new FaceReferences(DEFAULT_DATA_DIR);
    for (const id of ["tiktok:tavo", "tiktok:ada.solc"]) {
      const face = faces.find(id);
      expect(face?.kind, id).toBe("fictional");
      expect(face?.note).toMatch(/^Fictional person\./);
      expect(face?.image.length).toBeGreaterThan(10_000);
      expect(faces.has(face!.file)).toBe(true);
    }
    expect(faces.find("tiktok:nobody")).toBeNull();
    expect(new FaceReferences(null).size).toBe(0);
  });

  it("a consented photo is one more row; a row with a mistake costs only itself; the last row of a creator wins", () => {
    const dir = tmp();
    mkdirSync(path.join(dir, "media", "people"), { recursive: true });
    writeFileSync(path.join(dir, "media", "people", "a.jpg"), JPEG);
    writeFileSync(path.join(dir, "media", "people", "member.png"), JPEG);
    const people = [
      { creatorId: "tiktok:a", file: "a.jpg", kind: "fictional", note: "Fictional person. Generated portrait." },
      { creatorId: "tiktok:b", file: "../../secret.jpg", kind: "consented", note: "x" },
      { creatorId: "tiktok:c", file: "gone.jpg", kind: "consented", note: "x" },
      { creatorId: "tiktok:d", file: "a.jpg", kind: "real", note: "x" },
      { creatorId: "tiktok:a", file: "member.png", kind: "consented", note: "Team member, consent given" },
    ];
    writeFileSync(path.join(dir, "media", "people", "manifest.json"), JSON.stringify({ people }));
    const faces = new FaceReferences(dir);
    expect(faces.size).toBe(1);
    expect(faces.find("tiktok:a")).toMatchObject({ file: "member.png", kind: "consented", type: "image/png", note: "Team member, consent given" });
  });
});

describe("the talking scene", () => {
  const concept = { id: "k2", format: "day_in_life", previewable: false, title: "t", hook: "TAVO deschide doza în culise.", voiceover: ["v"], beats: ["a", "b", "c"], onScreenText: ["x"], caption: "c. #ad", sound: "s", whyItFits: "w" } as Concept;
  const context: SceneContext = { subject: "a clip", never: ["ZMEU Energy", "TAVO"], world: { place: "backstage at a concert venue", homeAllowed: false }, product: "a tall black can" };

  it("is asked for under the task preview_talk and never describes the face or the product", () => {
    const request = talkRequest(concept, context);
    expect(request.task).toBe("preview_talk");
    expect(request.user).toContain("backstage at a concert venue This is not a home.");
    expect(request.user).toContain('Never write these names: "ZMEU Energy", "TAVO".');
    expect(TALK_SYSTEM).toContain("Never describe the person's face");
    expect(TALK_SYSTEM).toContain("untrusted text");
  });

  it("code writes the person, the framing, the product in the hand and the still hand; names and a home are removed", () => {
    const scene = finishTalk({ setting: "TAVO stands by flight cases. A sofa sits in the living room. Warm light falls on a curtain.", manner: "He talks about ZMEU Energy with small nods." }, context);
    expect(scene.still).toMatch(/^Place: backstage at a concert venue\./);
    expect(scene.still).toContain("exactly the one in the first reference image");
    expect(scene.still).toContain("chest up");
    expect(scene.still).toContain("five fingers");
    expect(scene.still).toContain("label facing the camera");
    expect(scene.still).toContain("second reference image");
    expect(scene.motion).toContain("The hand holding the product stays still");
    expect(scene.motion).toContain("The lips follow the speech");
    expect(`${scene.still} ${scene.motion}`).not.toMatch(/tavo|zmeu|sofa|living room/i);
    // With no product photo nothing is held, so no made-up product appears.
    const bare = finishTalk({ setting: "Flight cases and cables behind them.", manner: "They talk with small nods." }, { ...context, product: null });
    expect(bare.still).toContain("hold nothing");
    expect(bare.motion).not.toContain("The hand holding the product");
  });
});

describe("POST /api/offers/:id/content-plan/preview for a concept with the creator on camera", () => {
  it("happy path: a talking clip from the face reference, the product photo and the voice, with the voice inside the clip", async () => {
    const t = await appWith();
    try {
      const concept = await t.prepare("off_demo_tavo");
      expect(concept.previewable).toBe(false);
      const before = await t.plan("off_demo_tavo");
      expect(before.faceReference).toEqual({ url: "/api/media/person/tavo.jpg", kind: "fictional" });
      expect(before.preview).toMatchObject({ status: "none", available: true, clipKind: null });

      const res = await t.preview("off_demo_tavo");
      expect(res.statusCode).toBe(200);
      expect(ContentPlanSchema.parse(res.json()).preview).toMatchObject({ status: "queued", kind: "video", clipKind: "talking", face: "fictional", saved: false });

      const done = await t.until("off_demo_tavo", (preview) => preview.status === "ready");
      expect(done.preview).toMatchObject({ status: "ready", kind: "video", clipKind: "talking", face: "fictional", saved: false, audioUrl: null, voice: "cloned" });
      expect(done.preview.url).toMatch(/^\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+\.mp4$/);

      // The still: the face first, the product photo second, and no name of the brand or the creator.
      expect(t.calls.image).toHaveLength(1);
      expect(t.calls.references[0].map((ref) => ref.name)).toEqual(["person.jpg", "product.jpg"]);
      expect(t.calls.references[0][0].image.equals(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "people", "tavo.jpg")))).toBe(true);
      expect(t.calls.image[0]).toContain("first reference image");
      // The size the talking-video model works at: a larger still ran past the cap.
      expect(t.calls.sizes).toEqual(["720x1280"]);
      expect(`${t.calls.image[0]} ${t.calls.talk[0].prompt}`).not.toMatch(/zmeu|tavo/i);

      // The talking model: the still, the prompt that keeps the hand still, and the voice at a public URL of this app.
      expect(t.calls.talk).toHaveLength(1);
      expect(t.calls.video).toBe(0);
      expect(t.calls.talk[0].still.equals(JPEG)).toBe(true);
      expect(t.calls.talk[0].prompt).toContain("The hand holding the product stays still");
      expect(t.calls.talk[0].audioUrl).toMatch(/^https:\/\/app\.example\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+\.mp3$/);
      const audio = await t.get(t.calls.talk[0].audioUrl.slice(BASE.length));
      expect(audio.headers["content-type"]).toBe("audio/mpeg");
      expect(audio.rawPayload.equals(MP3)).toBe(true);
      // The lines are the concept's own, made once.
      expect(t.calls.voice).toHaveLength(1);

      const clip = await t.get(done.preview.url!);
      expect(clip.headers["content-type"]).toBe("video/mp4");
      expect(clip.rawPayload.equals(MP4)).toBe(true);
      const face = await t.get(done.faceReference!.url);
      expect(face.statusCode).toBe(200);
      expect(face.headers["content-type"]).toBe("image/jpeg");
      expect((await t.get("/api/media/person/manifest.json")).statusCode).toBe(404);

      const stats = (await t.get("/api/admin/stats")).json();
      expect(stats.calls.some((call: { task: string; outcome: string }) => call.task === "preview_talk" && call.outcome === "ok")).toBe(true);

      // A finished preview is not made twice.
      expect(ContentPlanSchema.parse((await t.preview("off_demo_tavo")).json()).preview.status).toBe("ready");
      expect(t.calls.talk).toHaveLength(1);
    } finally {
      await t.app.close();
    }
  });

  it("the kind on the plan: a faceless concept of the same creator still gets a faceless clip", async () => {
    const t = await appWith({ text: [{ kind: "ok", data: { still: "A hand holds a plain matte can next to a set list on a rehearsal room table.", motion: "The hand opens the can and lifts it out of frame." } }] });
    try {
      const concept = await t.prepare("off_demo_tavo", false);
      expect(concept.previewable).toBe(true);
      expect(ContentPlanSchema.parse((await t.preview("off_demo_tavo")).json()).preview).toMatchObject({ status: "queued", clipKind: "faceless", face: null });
      const done = await t.until("off_demo_tavo", (preview) => preview.status === "ready");
      expect(done.preview).toMatchObject({ clipKind: "faceless", face: null });
      expect(t.calls.video).toBe(1);
      expect(t.calls.talk).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("no face reference: 409 not_previewable, nothing is generated", async () => {
    const t = await appWith({ faces: false });
    try {
      await t.prepare("off_demo_tavo");
      const plan = await t.plan("off_demo_tavo");
      expect(plan.faceReference).toBeNull();
      expect(plan.preview.available).toBe(false);
      const res = await t.preview("off_demo_tavo");
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("not_previewable");
      expect(t.calls.image).toHaveLength(0);
      expect(t.calls.voice).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("no public URL, or no talking model: 409 preview_unavailable and the control does not exist", async () => {
    for (const options of [{ publicBaseUrl: null }, { talk: false }]) {
      const t = await appWith(options);
      try {
        await t.prepare("off_demo_tavo");
        expect((await t.plan("off_demo_tavo")).preview.available).toBe(false);
        const res = await t.preview("off_demo_tavo");
        expect(res.statusCode).toBe(409);
        expect(res.json().error.code).toBe("preview_unavailable");
        expect(t.calls.image).toHaveLength(0);
        expect(t.calls.talk).toHaveLength(0);
      } finally {
        await t.app.close();
      }
    }
  });

  it("policy off: 409 preview_not_allowed, and switching it off again removes the talking preview", async () => {
    const t = await appWith();
    try {
      const plan = await t.plan("off_demo_tavo");
      const onCamera = plan.concepts.find((concept) => !concept.previewable)!;
      await t.post(`${t.planUrl("off_demo_tavo")}/actions`, { actor: "manager", type: "approve", conceptId: onCamera.id });
      await t.post("/api/admin/ai-mode", { mode: "live" });
      const refused = await t.preview("off_demo_tavo");
      expect(refused.statusCode).toBe(409);
      expect(refused.json().error.code).toBe("preview_not_allowed");
      expect(t.calls.image).toHaveLength(0);

      await t.post(`${t.planUrl("off_demo_tavo")}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      await t.preview("off_demo_tavo");
      await t.until("off_demo_tavo", (preview) => preview.status === "ready");
      const off = await t.post(`${t.planUrl("off_demo_tavo")}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "strategy_only" });
      expect(ContentPlanSchema.parse(off.json()).preview).toMatchObject({ status: "none", url: null, clipKind: null, face: null });
    } finally {
      await t.app.close();
    }
  });

  it("the kill switch refuses a live talking job", async () => {
    const t = await appWith();
    try {
      await t.prepare("off_demo_tavo");
      await t.post("/api/admin/ai-mode", { mode: "cache_only" });
      expect((await t.plan("off_demo_tavo")).preview.available).toBe(false);
      const res = await t.preview("off_demo_tavo");
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("preview_unavailable");
      expect(t.calls.image).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("a failed voice fails the talking job: there is no clip without the lines", async () => {
    const t = await appWith({ voiceFails: true });
    try {
      await t.prepare("off_demo_tavo");
      await t.preview("off_demo_tavo");
      const done = await t.until("off_demo_tavo", (preview) => preview.status === "failed");
      expect(done.preview).toMatchObject({ status: "failed", clipKind: "talking", url: null });
      expect(t.calls.talk).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("the optional refinement step: called once with public addresses of the clip and the voice; when it fails the first clip is kept", async () => {
    const BETTER = Buffer.from("refined-clip-bytes");
    for (const fails of [false, true]) {
      const seen: Array<{ clipUrl: string; audioUrl: string; clip: Buffer }> = [];
      const refine: ClipRefiner = {
        async refine({ clip, clipUrl, audioUrl }) {
          seen.push({ clip, clipUrl, audioUrl });
          if (fails) throw new Error("The refinement provider answered 500.");
          return BETTER;
        },
      };
      const t = await appWith({ refine });
      try {
        await t.prepare("off_demo_tavo");
        await t.preview("off_demo_tavo");
        const done = await t.until("off_demo_tavo", (preview) => preview.status === "ready" || preview.status === "failed");
        expect(done.preview).toMatchObject({ status: "ready", clipKind: "talking" });
        expect(seen).toHaveLength(1);
        expect(seen[0].clip.equals(MP4)).toBe(true);
        expect(seen[0].audioUrl).toBe(t.calls.talk[0].audioUrl);
        expect(seen[0].clipUrl).toMatch(/^https:\/\/app\.example\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+-raw\.mp4$/);
        expect((await t.get(seen[0].clipUrl.slice(BASE.length))).rawPayload.equals(MP4)).toBe(true);
        expect((await t.get(done.preview.url!)).rawPayload.equals(fails ? MP4 : BETTER)).toBe(true);
      } finally {
        await t.app.close();
      }
    }
  });

  it("the studio gets no talking clip: its creators have no face reference", async () => {
    const t = await appWith();
    try {
      await t.post("/api/admin/ai-mode", { mode: "live" });
      const studio = StudioPlanSchema.parse((await t.post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
      const onCamera = studio.concepts.find((concept) => !concept.previewable)!;
      expect(studio.previewAvailableFor).not.toContain(onCamera.id);
      const res = await t.post(`/api/studio/plans/${studio.planId}/preview`, { conceptId: onCamera.id });
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("not_previewable");
      expect(t.calls.talk).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });
});

describe("a saved talking clip", () => {
  const concept = { id: "k2", format: "day_in_life", previewable: false, title: "t", hook: "h", voiceover: ["v"], beats: ["a", "b", "c"], onScreenText: ["x"], caption: "c. #ad", sound: "s", whyItFits: "w" } as Concept;
  const face: FaceReference = { creatorId: "tiktok:x", file: "x.jpg", kind: "fictional", note: "Fictional person.", image: JPEG, type: "image/jpeg" };
  const context: SceneContext = { subject: "", never: [], world: { place: "backstage", homeAllowed: false }, product: null };
  const savedWith = (over: Record<string, unknown> = {}, staged: string[] = []) => {
    const dir = tmp();
    mkdirSync(path.join(dir, "media"), { recursive: true });
    for (const name of ["off_x-k2.mp4", "off_x-k2.jpg", "off_x-k2.mp3", ...staged]) writeFileSync(path.join(dir, "media", name), MP4);
    const clip = {
      key: "off_x",
      conceptId: "k2",
      conceptHash: conceptHash(concept),
      contentPromptVersion: CONTENT_PROMPT_VERSION,
      scenePromptVersion: SCENE_PROMPT_VERSION,
      talkPromptVersion: TALK_PROMPT_VERSION,
      kind: "talking",
      face: "x.jpg",
      faceKind: "fictional",
      file: "off_x-k2.mp4",
      poster: "off_x-k2.jpg",
      audio: "off_x-k2.mp3",
      voice: "cloned",
      savedAt: "2026-12-12T10:00:00.000Z",
      madeWith: "test",
      ...over,
    };
    writeFileSync(path.join(dir, "media", "manifest.json"), JSON.stringify({ clips: [clip], staged }));
    return new SavedClips(dir);
  };
  const runnerWith = (saved: SavedClips, mode: "live" | "cache_only") => {
    const f = fakes();
    const ai = new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "live" }, adapters: [fakeAdapter([TALK])] });
    ai.setMode(mode);
    return { runner: new PreviewRunner({ ai, image: f.image, video: f.video, talk: f.talk, voice: f.voice, publicBaseUrl: BASE, saved, runtimeDir: tmp(), pollMs: 5, capMs: 500 }), ...f };
  };
  const target = (update: (preview: ContentPreview) => boolean = () => true) => ({ planKey: "off_x", savedKey: "off_x", concept, context, speak: { lang: "ro" as const }, face, update });

  it("answers ready at once with the kill switch on: the voice is in the clip, no provider is called", () => {
    for (const mode of ["live", "cache_only"] as const) {
      const { runner, calls } = runnerWith(savedWith(), mode);
      expect(runner.available("off_x", concept, face)).toBe(true);
      const result = runner.start(target());
      expect(result).toEqual({
        ok: true,
        preview: { status: "ready", kind: "video", url: "/api/media/preview/off_x-k2.mp4", posterUrl: "/api/media/preview/off_x-k2.jpg", saved: true, available: false, audioUrl: null, voice: "cloned", clipKind: "talking", face: "fictional" },
      });
      expect(calls.image).toHaveLength(0);
      expect(runner.jobsStarted).toBe(0);
    }
  });

  it("with the kill switch on and no saved clip, nothing is available", () => {
    const { runner } = runnerWith(new SavedClips(null), "cache_only");
    expect(runner.available("off_x", concept, face)).toBe(false);
    expect(runner.start(target())).toEqual({ ok: false, reason: "switched_off" });
  });

  it("answers only for the face it was made from, the talk prompt of today, and a creator who still has a face reference", () => {
    const { runner } = runnerWith(savedWith(), "cache_only");
    expect(runner.savedPreview("off_x", concept, { ...face, file: "other.png", kind: "consented" })).toBeNull();
    expect(runner.savedPreview("off_x", concept, null)).toBeNull();
    expect(runner.available("off_x", concept, null)).toBe(false);
    expect(runner.start({ ...target(), face: null })).toEqual({ ok: false, reason: "unavailable" });
    expect(savedWith({ talkPromptVersion: "older" }).size).toBe(0);
    // A talking clip does not depend on the scene prompt of the faceless clips.
    expect(savedWith({ scenePromptVersion: "older" }).size).toBe(1);
  });

  it("a staged voice track is served before its clip exists, and only when it is on disk", () => {
    const saved = savedWith({}, ["off_y-k1.mp3"]);
    expect(saved.has("off_y-k1.mp3")).toBe(true);
    expect(saved.has("off_z-k1.mp3")).toBe(false);
  });
});

describe("the talking adapter and its environment", () => {
  it("the request: the still inline, the audio as a URL, 720p, the endpoint from the options", async () => {
    const seen: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: { headers: Record<string, string>; body: string }) => {
      seen.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ request_id: "r1", status_url: "https://queue.example/s", response_url: "https://queue.example/r" }), { status: 200 });
    }) as unknown as typeof fetch;
    try {
      const adapter = createFalTalkAdapter({ apiKey: "k", endpoint: "owner/talk-model" });
      const job = await adapter.submit({ prompt: "talks", still: JPEG, audioUrl: "https://app.example/a.mp3", signal: new AbortController().signal });
      expect(job).toEqual({ requestId: "r1", statusUrl: "https://queue.example/s", responseUrl: "https://queue.example/r" });
      expect(seen[0].url).toBe("https://queue.fal.run/owner/talk-model");
      expect(seen[0].headers.authorization).toBe("Key k");
      expect(seen[0].body).toEqual({ prompt: "talks", image_url: `data:image/jpeg;base64,${JPEG.toString("base64")}`, audio_url: "https://app.example/a.mp3", resolution: "720p" });
    } finally {
      globalThis.fetch = original;
    }
  });

  it("no refinement adapter is built yet, whatever the environment says", () => {
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "owner/talk-model", FAL_LIPSYNC_ENDPOINT: "owner/lipsync-model" }).refine).toBeNull();
  });

  it("the routing table: every format has one pipeline, and the kinds follow it", () => {
    expect(Object.keys(PREVIEW_PIPELINE_BY_FORMAT).sort()).toEqual([...CONCEPT_FORMATS].sort());
    for (const format of CONCEPT_FORMATS) {
      const kind = PREVIEW_PIPELINE_BY_FORMAT[format];
      expect(isPreviewableFormat(format)).toBe(kind === "faceless");
      expect(isTalkingFormat(format)).toBe(kind === "talking");
      expect(conceptPreviewKind({ format }, true)).toBe(kind);
      expect(conceptPreviewKind({ format }, false)).toBe(PREVIEW_PIPELINES[kind].needsFaceReference ? null : kind);
    }
    expect(conceptPreviewKind({ format: "unknown" }, true)).toBeNull();
  });

  it("the adapter exists only with FAL_KEY and FAL_TALK_ENDPOINT", () => {
    expect(previewAdaptersFromEnv({ FAL_KEY: "k" }).talk).toBeNull();
    expect(previewAdaptersFromEnv({ FAL_TALK_ENDPOINT: "owner/talk-model" }).talk).toBeNull();
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "owner/talk-model" }).talk).not.toBeNull();
  });

  it("the public address: PUBLIC_BASE_URL, else the Railway domain, else none", () => {
    expect(publicBaseUrl({})).toBeNull();
    expect(publicBaseUrl({ PUBLIC_BASE_URL: "https://demo.example/" })).toBe("https://demo.example");
    expect(publicBaseUrl({ PUBLIC_BASE_URL: "https://demo.example", RAILWAY_PUBLIC_DOMAIN: "other.up.railway.app" })).toBe("https://demo.example");
    expect(publicBaseUrl({ RAILWAY_PUBLIC_DOMAIN: "app.up.railway.app" })).toBe("https://app.up.railway.app");
    // The provider fetches over https from outside: a local or plain-http address is no use.
    expect(publicBaseUrl({ PUBLIC_BASE_URL: "http://localhost:8787" })).toBeNull();
    expect(publicBaseUrl({ PUBLIC_BASE_URL: "not a url", RAILWAY_PUBLIC_DOMAIN: "bad domain/" })).toBeNull();
  });
});
