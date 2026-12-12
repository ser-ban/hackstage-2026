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
import { createFalTalkAdapter, previewAdaptersFromEnv, publicBaseUrl, talkShapeFor, type ImageAdapter, type ImageReference, type TalkAdapter, type VideoAdapter, type VideoState } from "./preview-adapters";
import { PreviewRunner } from "./preview-runner";
import type { SceneContext } from "./preview-scene";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { SCENE_PROMPT_VERSION } from "./preview-scene";
import { conceptHash, SavedClips } from "./saved-clips";
import { finishTalk, productNoun, TALK_PROMPT_VERSION, TALK_SYSTEM, talkMotion, talkRequest } from "./talk-scene";
import { loadPronunciation, TALK_PREVIOUS_TEXT, talkSpokenText, voiceAdapterFromEnv, type VoiceAdapter } from "./voice";
import { driftFilter } from "./drift";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("talking-clip-bytes-0123456789");
const MP3 = Buffer.from("ID3-fake-mp3-bytes");
const TALK: FakeStep = {
  kind: "ok",
  data: { setting: "Black flight cases and coiled cables stand behind them, in front of a dark curtain with warm stage light. A towel hangs on one shoulder." },
};
const BASE = "https://app.example";
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "talk-test-"));

function fakes(states: VideoState[] = ["queued", "rendering", "completed"], voiceFails = false, audio: "inline" | "url" = "inline") {
  const calls = {
    image: [] as string[],
    sizes: [] as Array<string | undefined>,
    references: [] as ImageReference[][],
    talk: [] as Array<{ prompt: string; audio: Buffer; audioUrl: string | null; still: Buffer }>,
    video: 0,
    voice: [] as string[],
  };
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
    audio,
    async submit({ prompt, audio: track, audioUrl, still }) {
      calls.talk.push({ prompt, audio: track, audioUrl, still });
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

async function appWith(options: { faces?: boolean; publicBaseUrl?: string | null; talk?: boolean; voiceFails?: boolean; text?: FakeStep[]; audio?: "inline" | "url" } = {}) {
  const f = fakes(undefined, options.voiceFails, options.audio);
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
  // The manager's view: the brand is given nothing of a preview before it is shared.
  const plan = async (id: string) => ContentPlanSchema.parse((await get(`${planUrl(id)}?viewer=manager`)).json());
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
    // A real person who agreed is one more row, with the note that says so. He is no roster profile, so no deal uses his face.
    expect(faces.find("team:serban")).toMatchObject({ kind: "consented", file: "serban.jpg", subject: "He", note: "Serban Stirosu, team captain. Face and voice from samples he gave, with his consent." });
    expect(faces.find("tiktok:tavo")?.subject).toBe("He");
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

  it("code writes the person, the framing and the product in the hand; names and a home are removed; the motion prompt asks for a body at rest with one or two gestures", () => {
    const scene = finishTalk({ setting: "TAVO stands by flight cases. A sofa sits in the living room. Warm light falls on a curtain." }, context);
    expect(scene.still).toMatch(/^Place: backstage at a concert venue\./);
    expect(scene.still).toContain("exactly the one in the first reference image");
    // The still shows what should move: the body from the knees up and both hands.
    expect(scene.still).toContain("seen from the knees up");
    expect(scene.still).toContain("the head is about one tenth of the frame's height");
    expect(scene.still).toContain("The other arm hangs loose at the side with the hand open and relaxed. Both hands are in the frame.");
    expect(scene.still).not.toMatch(/chest up|selfie|arm's length/);
    expect(scene.still).toContain("a slight smile");
    expect(scene.still).toContain("the eyes open");
    expect(scene.still).toContain("five fingers");
    expect(scene.still).toContain("label facing the camera");
    expect(scene.still).toContain("second reference image");
    expect(scene.still).not.toMatch(/tavo|zmeu|sofa|living room/i);
    expect(scene.motion).toBe(
      "The person talks to the camera with energy and a friendly smile, standing relaxed like a person chatting with a friend. The person keeps facing the camera and looking into it for the whole clip. Most of the time both arms are at rest: the hand with the can stays against their lower chest and does not bounce, and the other hand hangs at their side. Once, when they name the drink, they raise the can a little toward the camera and bring it back down. Later they make one small open-palm gesture with their free hand and let it hang again. The person shifts their weight from one leg to the other two or three times over the clip, so their shoulders move a little from side to side, and they lean slightly toward the camera once. Their head makes only small natural movements: a slight tilt, a small nod near the end. No repeated or rhythmic movements, no turning away.",
    );
    // The wording that made a stiff body and a hand beating time is gone, and nothing asks for a turn.
    expect(scene.motion).not.toMatch(/stays still|head turns|turns? (a little )?to/);
    // The subject word is the creator's own, from the face reference.
    expect(finishTalk({ setting: "Flight cases and cables behind them." }, context, "He").motion).toMatch(/^He talks to the camera with energy/);
    // With no product photo nothing is held, so no made-up product appears.
    const bare = finishTalk({ setting: "Flight cases and cables behind them." }, { ...context, product: null });
    expect(bare.still).toContain("hold nothing");
    expect(bare.motion).not.toMatch(/the hand with|raise/);
    expect(bare.motion).toContain("both arms are at rest and the hands hang at their sides");
    expect(productNoun("a clear glass bottle with a white cap")).toBe("bottle");
    expect(productNoun("something else")).toBe("product");
    expect(talkMotion("a small paper box")).toContain("the hand with the box stays against their lower chest and does not bounce");
    // A clip under six seconds has room for one gesture and one shift of weight; the place is named.
    const short = talkMotion("a tall slim can", "She", { seconds: 5.1, place: "a gym: rubber floor, a dumbbell rack" });
    expect(short).toMatch(/^She talks to the camera with energy and a friendly smile, standing relaxed like a person chatting with a friend\. The place: a gym\. She keeps facing/);
    expect(short).toContain("Once, when she names the drink, she raises the can a little toward the camera and brings it back down.");
    expect(short).not.toContain("Later she makes");
    expect(short).toContain("She shifts her weight from one leg to the other once over the clip");
    expect(talkMotion("a tall slim can", "He", { seconds: 7.2 })).toContain("Later he makes one small open-palm gesture with his free hand and lets it hang again. He shifts his weight from one leg to the other two or three times");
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
      // Every live job asks for a friendly resting face: a neutral still gave a flat clip.
      expect(t.calls.image[0]).toContain("a relaxed, friendly resting expression: a slight smile with the lips together, the eyes open and bright");
      expect(t.calls.image[0]).not.toMatch(/neutral expression/);
      // The person stands at middle distance, so the still is made large enough for the face.
      expect(t.calls.sizes).toEqual(["1152x2048"]);
      expect(`${t.calls.image[0]} ${t.calls.talk[0].prompt}`).not.toMatch(/zmeu|tavo/i);

      // The talking model: the still, the prompt that keeps the hand still, the voice as bytes and at a public URL of this app.
      expect(t.calls.talk).toHaveLength(1);
      expect(t.calls.video).toBe(0);
      expect(t.calls.talk[0].still.equals(JPEG)).toBe(true);
      expect(t.calls.talk[0].prompt).toContain("the hand with the can stays against his lower chest and does not bounce");
      expect(t.calls.talk[0].prompt).not.toContain("stays still");
      expect(t.calls.talk[0].audio.equals(MP3)).toBe(true);
      expect(t.calls.talk[0].audioUrl).toMatch(/^https:\/\/app\.example\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+\.mp3$/);
      const audio = await t.get(t.calls.talk[0].audioUrl!.slice(BASE.length));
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

  it("no talking model, or a model that fetches the voice itself and no public URL: 409 preview_unavailable and the control does not exist", async () => {
    for (const options of [{ publicBaseUrl: null, audio: "url" as const }, { talk: false }]) {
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

  it("a model that takes the voice inline needs no public URL at all", async () => {
    const t = await appWith({ publicBaseUrl: null });
    try {
      await t.prepare("off_demo_tavo");
      expect((await t.plan("off_demo_tavo")).preview.available).toBe(true);
      await t.preview("off_demo_tavo");
      const done = await t.until("off_demo_tavo", (preview) => preview.status === "ready" || preview.status === "failed");
      expect(done.preview).toMatchObject({ status: "ready", clipKind: "talking", voice: "cloned" });
      expect(t.calls.talk[0].audio.equals(MP3)).toBe(true);
      expect(t.calls.talk[0].audioUrl).toBeNull();
    } finally {
      await t.app.close();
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
        preview: { status: "ready", kind: "video", url: "/api/media/preview/off_x-k2.mp4", posterUrl: "/api/media/preview/off_x-k2.jpg", saved: true, available: false, audioUrl: null, voice: "cloned", clipKind: "talking", face: "fictional", bed: false, bedUrl: null, music: false },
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
  it("the request shapes: motion_prompt with the voice inline at 1080p; prompt with the voice as a URL at 720p", async () => {
    const seen: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: { headers: Record<string, string>; body: string }) => {
      seen.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ request_id: "r1", status_url: "https://queue.example/s", response_url: "https://queue.example/r" }), { status: 200 });
    }) as unknown as typeof fetch;
    const signal = new AbortController().signal;
    const image = `data:image/jpeg;base64,${JPEG.toString("base64")}`;
    try {
      const inline = createFalTalkAdapter({ apiKey: "k", endpoint: "owner/talk-model", shape: "motion_prompt" });
      expect(inline.audio).toBe("inline");
      const job = await inline.submit({ prompt: "talks", still: JPEG, audio: MP3, audioUrl: null, signal });
      expect(job).toEqual({ requestId: "r1", statusUrl: "https://queue.example/s", responseUrl: "https://queue.example/r" });
      expect(seen[0].url).toBe("https://queue.fal.run/owner/talk-model");
      expect(seen[0].headers.authorization).toBe("Key k");
      expect(seen[0].body).toEqual({ motion_prompt: "talks", image_url: image, audio_url: `data:audio/mpeg;base64,${MP3.toString("base64")}`, resolution: "1080p" });

      const byUrl = createFalTalkAdapter({ apiKey: "k", endpoint: "owner/other-model", shape: "prompt" });
      expect(byUrl.audio).toBe("url");
      await byUrl.submit({ prompt: "talks", still: JPEG, audio: MP3, audioUrl: "https://app.example/a.mp3", signal });
      expect(seen[1].body).toEqual({ prompt: "talks", image_url: image, audio_url: "https://app.example/a.mp3", resolution: "720p" });
      await expect(byUrl.submit({ prompt: "talks", still: JPEG, audio: MP3, audioUrl: null, signal })).rejects.toThrow(/public address/);
    } finally {
      globalThis.fetch = original;
    }
  });

  it("the text of a talking clip: one paragraph per sentence, a full stop after the first, the brand in title case", () => {
    const table = loadPronunciation(DEFAULT_DATA_DIR);
    expect(talkSpokenText(["Mai trec o dată prin set înainte de repetiție!", "ZMEU Energy, fără zahăr!", "Îmi iau doza asta când repet piesele!"], table)).toBe(
      "Mai trec o dată prin set înainte de repetiție.\n\nZmeu Energy, fără zahăr!\n\nÎmi iau doza asta când repet piesele!",
    );
    // Two sentences in one line are two paragraphs; a line with no end mark is kept whole.
    expect(talkSpokenText(["Am ieșit de pe scenă. Încă aud setul în cap", "N-are zahăr"])).toBe("Am ieșit de pe scenă.\n\nÎncă aud setul în cap N-are zahăr");
    expect(talkSpokenText([])).toBe("");
    expect(TALK_PREVIOUS_TEXT.ro).toBe("Salut, ce faceți?! Azi am ceva foarte tare pentru voi, nu vă vine să credeți!");
    expect(TALK_PREVIOUS_TEXT.en.length).toBeLessThan(100);
  });

  it("the camera drift of a saved clip: the approved filter, at the clip's own size", () => {
    expect(driftFilter(1080, 1920)).toBe(
      "scale=iw*1.025:ih*1.025,crop=1080:1920:x='(iw-1080)/2+(iw-1080)/2*(0.5*sin(2*PI*0.07*t+0.4)+0.5*pow(max(0\\,sin(2*PI*0.19*t+1.1))\\,6)*sin(2*PI*1.3*t))':y='(ih-1920)/2+(ih-1920)/2*(0.5*sin(2*PI*0.05*t+2.0)+0.5*pow(max(0\\,sin(2*PI*0.13*t+3.0))\\,6)*sin(2*PI*1.1*t+0.7))'",
    );
    expect(driftFilter(704, 1248)).toContain("crop=704:1248:x='(iw-704)/2+");
  });

  it("the shape of an endpoint: FAL_TALK_SHAPE, else its family, else none and no adapter", () => {
    expect(talkShapeFor("heygen/some-model/image-to-video")).toBe("motion_prompt");
    expect(talkShapeFor("fal-ai/bytedance/some-model")).toBe("prompt");
    expect(talkShapeFor("owner/unknown")).toBeNull();
    expect(talkShapeFor("owner/unknown", "prompt")).toBe("prompt");
    expect(talkShapeFor("heygen/some-model", "nonsense")).toBe("motion_prompt");
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "owner/unknown" }).talk).toBeNull();
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "owner/unknown", FAL_TALK_SHAPE: "motion_prompt" }).talk?.audio).toBe("inline");
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "heygen/some-model" }).talk?.audio).toBe("inline");
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "fal-ai/bytedance/some-model" }).talk?.audio).toBe("url");
  });

  it("the voice of a talking clip: its own model and settings from the environment, never a style tag", async () => {
    const seen: Array<Record<string, unknown>> = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      seen.push(JSON.parse(init.body));
      return new Response(Buffer.alloc(2000, 1), { status: 200 });
    }) as unknown as typeof fetch;
    const env = { ELEVENLABS_API_KEY: "k", ELEVENLABS_VOICE_ID: "v", ELEVENLABS_MODEL: "lively", ELEVENLABS_VOICE_SETTINGS: '{"stability":0}', ELEVENLABS_STYLE_TAG: "upbeat", ELEVENLABS_VOICE_CLONED: "true" };
    const signal = new AbortController().signal;
    try {
      await voiceAdapterFromEnv(env)!.synthesize({ text: "Salut.", lang: "ro", signal });
      expect(seen[0]).toEqual({ text: "[upbeat] Salut.", model_id: "lively", language_code: "ro", voice_settings: { stability: 0 } });
      // With no _TALK variable the talking voice falls back to the same model and settings, without
      // the tag. The greeting that sets the energy goes as previous_text: it is never spoken.
      await voiceAdapterFromEnv(env, "talking")!.synthesize({ text: "Salut.", lang: "ro", signal });
      expect(seen[1]).toEqual({ text: "Salut.", model_id: "lively", language_code: "ro", voice_settings: { stability: 0 }, previous_text: TALK_PREVIOUS_TEXT.ro });
      const talk = voiceAdapterFromEnv({ ...env, ELEVENLABS_MODEL_TALK: "faithful", ELEVENLABS_VOICE_SETTINGS_TALK: '{"stability":0.35,"style":0,"speed":1.08}', ELEVENLABS_SEED_TALK: "47" }, "talking")!;
      expect(talk.kind).toBe("cloned");
      await talk.synthesize({ text: "Hi.", lang: "en", signal });
      expect(seen[2]).toEqual({ text: "Hi.", model_id: "faithful", language_code: "en", voice_settings: { stability: 0.35, style: 0, speed: 1.08 }, previous_text: TALK_PREVIOUS_TEXT.en, seed: 47 });
      // A take can name its own seed: the same seed gives the same take.
      await talk.synthesize({ text: "Hi.", lang: "en", signal, seed: 11 });
      expect(seen[3].seed).toBe(11);
      seen.splice(3, 1);
      // The faceless voice is untouched by the _TALK variables.
      await voiceAdapterFromEnv({ ...env, ELEVENLABS_MODEL_TALK: "faithful" })!.synthesize({ text: "Salut.", lang: "ro", signal });
      expect(seen[3].model_id).toBe("lively");
      expect(voiceAdapterFromEnv({ ELEVENLABS_API_KEY: "k", ELEVENLABS_VOICE_ID: "v", ELEVENLABS_MODEL_TALK: "faithful" })).toBeNull();
      expect(voiceAdapterFromEnv({ ELEVENLABS_API_KEY: "k", ELEVENLABS_VOICE_ID: "v", ELEVENLABS_MODEL_TALK: "faithful" }, "talking")).not.toBeNull();
    } finally {
      globalThis.fetch = original;
    }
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
    expect(previewAdaptersFromEnv({ FAL_TALK_ENDPOINT: "heygen/talk-model" }).talk).toBeNull();
    expect(previewAdaptersFromEnv({ FAL_KEY: "k", FAL_TALK_ENDPOINT: "heygen/talk-model" }).talk).not.toBeNull();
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
