// Layer 2 with scripted adapters: no network, short timings.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
import type { ContentInput, SongInput } from "./input";
import { finishScene, SCENE_PROMPT_VERSION, SCENE_SYSTEM, sceneRequest, type SceneContext } from "./preview-scene";
import { ProductReferences } from "./product-refs";
import { createElevenLabsVoiceAdapter, loadPronunciation, spokenText, voiceAdapterFromEnv, type VoiceAdapter } from "./voice";
import { HOME_TERMS, worldForDeal, worldForSong } from "./world";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { conceptHash, SavedClips } from "./saved-clips";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz");
const SCENE: FakeStep = {
  kind: "ok",
  data: { still: "A hand holds a plain matte can next to a set list on a rehearsal room table, one lamp on.", motion: "The hand opens the can and lifts it out of frame." },
};

const ANY_PLACE: SceneContext = { subject: "", never: [], world: { place: "a table", homeAllowed: true }, product: null };

function fakes(states: VideoState[] = ["queued", "rendering", "completed"]) {
  const calls = { image: [] as string[], references: [] as Array<Buffer | null>, submit: [] as string[], status: 0, download: 0, voice: [] as string[] };
  const image: ImageAdapter = {
    async generate({ prompt, reference }) {
      calls.image.push(prompt);
      calls.references.push(reference ?? null);
      return JPEG;
    },
  };
  const voice: VoiceAdapter = {
    kind: "placeholder",
    async synthesize({ text }) {
      calls.voice.push(text);
      return Buffer.from("ID3-fake-mp3-bytes");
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
  return { image, video, voice, calls };
}

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "preview-test-"));

async function appWith(options: { states?: VideoState[]; capMs?: number; ceiling?: number; text?: FakeStep[]; noAdapters?: boolean; voice?: boolean; faces?: boolean } = {}) {
  const f = fakes(options.states);
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    adapters: [fakeAdapter(options.text ?? [SCENE])],
    // Plans are written from the templates (cache_only), so the scripted text model answers only
    // the scene description; `live()` switches the model step on before a preview is asked for.
    env: { ...FAKE_ENV, AI_MODE: "cache_only" },
    preview: { image: options.noAdapters ? null : f.image, video: options.noAdapters ? null : f.video, voice: options.voice ? f.voice : null, faces: options.faces, pollMs: 10, capMs: options.capMs ?? 2_000, ceiling: options.ceiling, runtimeDir: tmp() },
  });
  const get = (url: string, headers?: Record<string, string>) => app.inject({ method: "GET", url, headers });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const planUrl = (id: string) => `/api/offers/${id}/content-plan`;
  const live = async () => {
    await post("/api/admin/ai-mode", { mode: "live" });
  };
  // The manager's view: the brand is given nothing of a preview before it is shared.
  const plan = async (id: string) => ContentPlanSchema.parse((await get(`${planUrl(id)}?viewer=manager`)).json());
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
    const request = sceneRequest(concept, { ...ANY_PLACE, subject: "a product clip", never: ["ZMEU Energy", "TAVO"] });
    expect(request).toMatchObject({ task: "preview", system: SCENE_SYSTEM, timeoutMs: 8_000 });
    expect(request.user).toContain("beat 2: b");
    expect(request.user).toContain('"ZMEU Energy"');
    expect(SCENE_SYSTEM).not.toMatch(/gpt-|wan|fal\b/i);
  });

  it("code removes forbidden names and always adds the fixed rules", () => {
    const scene = finishScene(
      { still: "TAVO's hand holds a ZMEU Energy can by a window in Bucharest.", motion: "The hand opens the zmeu energy can." },
      { ...ANY_PLACE, never: ["ZMEU Energy", "TAVO"] },
    );
    expect(scene.still).not.toMatch(/zmeu|tavo/i);
    expect(scene.motion).not.toMatch(/zmeu/i);
    for (const rule of ["No face", "No text", "no logos"]) {
      expect(scene.still).toContain(rule);
    }
    expect(scene.still).toContain("Vertical 9:16 phone photo");
    expect(scene.still).toContain("Place: a table.");
    expect(scene.motion).toContain("Handheld phone footage");
    expect(scene.motion).toContain("No face");
  });
});

describe("the creator's world", () => {
  const tavo: ContentInput = {
    offerId: "off_demo_tavo",
    lang: "ro",
    brief: { title: "Lansare băutură energizantă fără zahăr", text: "Lansăm o băutură energizantă fără zahăr." },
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
  const ada: ContentInput = {
    ...tavo,
    offerId: "off_demo_ada",
    profile: { name: "Ada Solc", kind: "creator", niches: ["fitness", "lifestyle"], city: "Cluj", bio: "Antrenamente scurte înainte de cursuri.", captions: ["6 dimineața, sala goală"] },
  };
  const rehearsal = { hook: "TAVO deschide doza lângă notițele setului.", beats: ["TAVO răsfoiește notițele setului", "TAVO bea din doză", "TAVO încercuiește următoarea piesă"] };

  it("TAVO is in a rehearsal room, backstage or a studio, by what the concept says, and never at home", () => {
    expect(worldForDeal(tavo, rehearsal)).toMatchObject({ homeAllowed: false });
    expect(worldForDeal(tavo, rehearsal).place).toMatch(/rehearsal room/);
    expect(worldForDeal(tavo, { hook: "TAVO își ridică doza în culisele concertului.", beats: ["a", "b", "c"] }).place).toMatch(/backstage/);
    expect(worldForDeal(tavo, { hook: "TAVO își așază căștile în studio.", beats: ["apasă butonul de înregistrare", "b", "c"] }).place).toMatch(/recording studio/);
    // Nothing in the concept about a place: the profile's own captions decide.
    expect(worldForDeal(tavo, { hook: "TAVO deschide doza.", beats: ["a", "b", "c"] }).place).toMatch(/rehearsal room|backstage/);
    for (const hook of [rehearsal.hook, "TAVO deschide doza.", "TAVO bea pe canapea."]) {
      expect(worldForDeal(tavo, { hook, beats: ["a", "b", "c"] }).place).not.toMatch(HOME_TERMS);
    }
  });

  it("the TAVO scene text names the rehearsal room and drops whatever the model wrote about a home", () => {
    const context: SceneContext = { subject: "", never: ["ZMEU Energy", "TAVO"], world: worldForDeal(tavo, rehearsal), product: "a matte black can" };
    const scene = finishScene(
      {
        still: "A hand holds the can from the reference photo. The table stands in a bright living room with house plants on the windowsill. A set list lies next to an amplifier.",
        motion: "The hand opens the can beside the sofa. It lifts the can out of frame.",
      },
      context,
    );
    expect(scene.still).toMatch(/rehearsal room/);
    expect(scene.still).toMatch(/amplifiers|flight cases|microphone stand/);
    expect(scene.still).toContain("A set list lies next to an amplifier.");
    for (const text of [scene.still, scene.motion]) expect(text).not.toMatch(HOME_TERMS);
    expect(scene.motion).toContain("It lifts the can out of frame.");
    expect(scene.motion).toMatch(/keep their exact shape/);
    // The request tells the model the place and that it is not a home.
    const request = sceneRequest({ ...rehearsal, id: "k1", format: "pov" } as Concept, context);
    expect(request.user).toMatch(/^Place: a band rehearsal room.* This is not a home\./);
    expect(request.user).toContain("Product: the one in the reference photo (a matte black can).");
  });

  it("Ada Solc is in a gym, on campus, or packing at home when the concept packs a bag", () => {
    expect(worldForDeal(ada, { hook: "Ada Solc deschide doza lângă banca de antrenament.", beats: ["a", "b", "c"] })).toMatchObject({ homeAllowed: false });
    expect(worldForDeal(ada, { hook: "Ada Solc deschide doza lângă banca de antrenament.", beats: ["a", "b", "c"] }).place).toMatch(/^a gym/);
    expect(worldForDeal(ada, { hook: "Ada Solc pune caietul pe banca din amfiteatru.", beats: ["a", "b", "c"] }).place).toMatch(/campus/);
    const packing = worldForDeal(ada, { hook: "Ada Solc pune ZMEU Energy în rucsacul deschis.", beats: ["a", "b", "c"] });
    expect(packing.homeAllowed).toBe(true);
    expect(packing.place).toMatch(/backpack/);
  });

  it("a song concept gets the place and light its mood line implies", () => {
    const song: SongInput = { kind: "song", lang: "en", artist: "INNA", label: "Global Records", song: "Morenito", mood: "Latin pop, summer" };
    expect(worldForSong(song).place).toMatch(/city pavement on a summer evening/);
    expect(worldForSong({ ...song, mood: "dark club night" }).place).toMatch(/at night/);
    expect(worldForSong(song).homeAllowed).toBe(false);
  });
});

describe("the product reference", () => {
  it("the example brand has a committed photo; another brand has none", () => {
    const products = new ProductReferences(DEFAULT_DATA_DIR);
    const zmeu = products.find("zmeu energy");
    expect(zmeu).toMatchObject({ brand: "ZMEU Energy", file: "zmeu-energy.jpg" });
    expect(zmeu!.image.subarray(0, 2).equals(Buffer.from([0xff, 0xd8]))).toBe(true);
    expect(zmeu!.description).toMatch(/matte black/);
    expect(products.find("Corvitta")).toBeNull();
    // The sample brands of the gallery clips have a photo each.
    for (const brand of ["Brumela", "Fuguța", "Miau Bun", "Larma Fest"]) expect(products.find(brand)?.image.subarray(0, 2).equals(Buffer.from([0xff, 0xd8])), brand).toBe(true);
    expect(new ProductReferences(null).find("ZMEU Energy")).toBeNull();
  });

  it("with a reference the still keeps the product's marking; without one every surface is plain", () => {
    const withProduct = finishScene({ still: "A hand holds the can from the reference photo by a mic stand.", motion: "The hand lifts it." }, { ...ANY_PLACE, product: "a matte black can" });
    expect(withProduct.still).toContain("exactly the one in the reference photo");
    expect(withProduct.still).not.toContain("plain and unmarked");
    const plain = finishScene({ still: "A hand holds a can by a mic stand.", motion: "The hand lifts it." }, ANY_PLACE);
    expect(plain.still).toContain("plain and unmarked");
  });
});

describe("the voice", () => {
  const table = loadPronunciation(DEFAULT_DATA_DIR);

  it("the pronunciation table: capitals become title case, loanwords stay as written, acronyms stay", () => {
    expect(table.entries).toEqual([{ written: "ZMEU Energy", spoken: "Zmeu Energy" }]);
    expect(spokenText(["Am luat ZMEU Energy în pauza dintre repetiții.", "Acum verific ordinea pieselor."], table)).toBe(
      "Am luat Zmeu Energy în pauza dintre repetiții. Acum verific ordinea pieselor.",
    );
    expect(spokenText(["TAVO face un challenge pe TikTok cu un outfit nou."], table)).toBe("Tavo face un challenge pe TikTok cu un outfit nou.");
    expect(spokenText(["Un POV cu ȘTIRI și un DJ."], table)).toBe("Un POV cu Știri și un DJ.");
    expect(spokenText(["ZMEU singur."], { entries: [], acronyms: [] })).toBe("Zmeu singur.");
    expect(loadPronunciation(null)).toEqual({ entries: [], acronyms: [] });
  });

  it("the adapter exists only with the key, the voice id and the model; a clone is claimed only when the environment says so", () => {
    expect(voiceAdapterFromEnv({})).toBeNull();
    expect(voiceAdapterFromEnv({ ELEVENLABS_API_KEY: "k", ELEVENLABS_VOICE_ID: "v" })).toBeNull();
    const env = { ELEVENLABS_API_KEY: "k", ELEVENLABS_VOICE_ID: "v", ELEVENLABS_MODEL: "m" };
    expect(voiceAdapterFromEnv(env)?.kind).toBe("placeholder");
    expect(voiceAdapterFromEnv({ ...env, ELEVENLABS_VOICE_CLONED: "true" })?.kind).toBe("cloned");
    expect(voiceAdapterFromEnv({ ...env, ELEVENLABS_VOICE_SETTINGS: "not json" })?.kind).toBe("placeholder");
  });

  it("the request: the style tag in brackets before the text, the settings passed through, the key in xi-api-key", async () => {
    const seen: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: { headers: Record<string, string>; body: string }) => {
      seen.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return new Response(Buffer.alloc(2000, 1), { status: 200 });
    }) as unknown as typeof fetch;
    try {
      const adapter = createElevenLabsVoiceAdapter({ apiKey: "k", voiceId: "voice 1", model: "m", kind: "cloned", settings: { stability: 0.4 }, styleTag: "[calm]" });
      const audio = await adapter.synthesize({ text: "Salut.", lang: "ro", signal: new AbortController().signal });
      expect(audio).toHaveLength(2000);
      expect(seen[0].url).toBe("https://api.elevenlabs.io/v1/text-to-speech/voice%201?output_format=mp3_44100_128");
      expect(seen[0].headers["xi-api-key"]).toBe("k");
      expect(seen[0].body).toEqual({ text: "[calm] Salut.", model_id: "m", language_code: "ro", voice_settings: { stability: 0.4 } });
      const plain = createElevenLabsVoiceAdapter({ apiKey: "k", voiceId: "v", model: "m", kind: "placeholder" });
      await plain.synthesize({ text: "Salut.", lang: "ro", signal: new AbortController().signal });
      expect(seen[1].body).toEqual({ text: "Salut.", model_id: "m", language_code: "ro" });
    } finally {
      globalThis.fetch = original;
    }
  });

  it("a deal preview gets the lines as audio, made once, with the label kind; the card text is untouched", async () => {
    const t = await appWith({ voice: true });
    try {
      const concept = await t.prepare("off_demo_tavo");
      await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      const done = await t.until("off_demo_tavo", (preview) => preview.status === "ready");
      expect(done.preview.voice).toBe("placeholder");
      expect(done.preview.audioUrl).toMatch(/^\/api\/media\/preview\/off_demo_tavo-k\d-[A-Za-z0-9]+\.mp3$/);
      const audio = await t.get(done.preview.audioUrl!);
      expect(audio.statusCode).toBe(200);
      expect(audio.headers["content-type"]).toBe("audio/mpeg");
      expect(t.calls.voice).toEqual([spokenText(concept.voiceover, table)]);
      expect(t.calls.voice[0]).toContain("Zmeu Energy");
      expect(done.concepts.find((item) => item.id === concept.id)!.voiceover.join(" ")).toContain("ZMEU Energy");
      // The example brand has a product photo: the still was made from it, and the page gets its address.
      expect(t.calls.references[0]?.subarray(0, 2).equals(Buffer.from([0xff, 0xd8]))).toBe(true);
      expect(t.calls.image[0]).toContain("exactly the one in the reference photo");
      expect(t.calls.image[0]).toMatch(/Place: (a band rehearsal room|backstage|a small recording studio)/);
      expect(done.productPhotoUrl).toBe("/api/media/product/zmeu-energy.jpg");
      const photo = await t.get(done.productPhotoUrl!);
      expect(photo.headers["content-type"]).toBe("image/jpeg");
      expect((await t.get("/api/media/product/other.jpg")).statusCode).toBe(404);
    } finally {
      await t.app.close();
    }
  });

  it("without a voice adapter the preview has no audio; the studio never makes a voice", async () => {
    const silent = await appWith();
    try {
      await silent.prepare("off_demo_tavo");
      await silent.post(`${silent.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
      expect((await silent.until("off_demo_tavo", (preview) => preview.status === "ready")).preview).toMatchObject({ audioUrl: null, voice: null });
    } finally {
      await silent.app.close();
    }
    const t = await appWith({ voice: true });
    try {
      const made = StudioPlanSchema.parse((await t.post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang: "en", output: "preview_allowed" })).json());
      await t.live();
      const plan = StudioPlanSchema.parse((await t.get(`/api/studio/plans/${made.planId}`)).json());
      await t.post(`/api/studio/plans/${plan.planId}/preview`, { conceptId: plan.previewAvailableFor![0] });
      let now = plan;
      for (let i = 0; i < 300 && now.preview?.status !== "ready"; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        now = StudioPlanSchema.parse((await t.get(`/api/studio/plans/${plan.planId}`)).json());
      }
      expect(now.preview).toMatchObject({ status: "ready", audioUrl: null, voice: null });
      expect(t.calls.voice).toHaveLength(0);
      expect(t.calls.references[0]).toBeNull();
      expect(t.calls.image[0]).toMatch(/Place: a city pavement on a summer evening/);
    } finally {
      await t.app.close();
    }
  });
});

describe("POST /api/offers/:id/content-plan/preview with scripted providers", () => {
  it("happy path: queued, rendering, ready; the clip and its still are served; the job shows in the stats", async () => {
    const t = await appWith();
    try {
      const concept = await t.prepare("off_demo_tavo");
      expect((await t.plan("off_demo_tavo")).preview).toMatchObject({ status: "none", available: true });

      const res = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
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
      const second = await t.post(`${t.planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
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

  it("a concept with the creator on camera, for a creator with no face reference: 409 not_previewable, nothing is generated", async () => {
    const t = await appWith({ faces: false });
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
      const result = runner.start({ planKey: "off_x", savedKey: "off_x", concept, context: ANY_PLACE, update: (preview) => seen.push(preview) > 0 });
      expect(result).toEqual({ ok: true, preview: { status: "ready", kind: "video", url: "/api/media/preview/off_x-k1.mp4", posterUrl: "/api/media/preview/off_x-k1.jpg", saved: true, available: false, audioUrl: null, voice: null, clipKind: "faceless", face: null, bed: false, bedUrl: null, music: false } });
      expect(seen).toHaveLength(1);
      expect(calls.image).toHaveLength(0);
      expect(runner.jobsStarted).toBe(0);
    }
  });

  it("with the kill switch on and no saved clip, nothing is available", () => {
    const { runner } = runnerWith(new SavedClips(null), "cache_only");
    expect(runner.available("off_x", concept)).toBe(false);
    expect(runner.start({ planKey: "off_x", savedKey: "off_x", concept, context: ANY_PLACE, update: () => true })).toEqual({ ok: false, reason: "switched_off" });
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
  const manifest = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "manifest.json"), "utf8")) as {
    clips: Array<{ key: string; conceptId: string; file: string; audio: string | null; voice: string | null; kind?: "faceless" | "talking"; faceKind?: string }>;
  };

  it("with no key at all, every clip of the manifest answers ready for its concept, under 5 MB", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    const get = (url: string) => app.inject({ method: "GET", url });
    const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
    try {
      for (const clip of manifest.clips) {
        let preview: ContentPreview | undefined;
        if (clip.key.startsWith("off_")) {
          // One concept is approved per plan: each clip of an offer is asked for on a fresh plan.
          await post("/api/admin/reset");
          const url = `/api/offers/${clip.key}/content-plan`;
          const seeded = ContentPlanSchema.parse((await get(url)).json());
          if (seeded.preview.status === "ready") {
            // A deal of the gallery: the seed has its concept approved and its preview shared.
            expect(seeded, clip.file).toMatchObject({ approvedConceptId: clip.conceptId, mediaPolicy: "preview_allowed", preview: { released: true } });
            expect(seeded.productPhotoUrl, clip.file).toMatch(/^\/api\/media\/product\/[a-z-]+\.jpg$/);
            preview = seeded.preview;
          } else {
            await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
            await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: clip.conceptId });
            const before = ContentPlanSchema.parse((await get(url)).json());
            expect(before.preview.available, clip.file).toBe(true);
            expect(before.productPhotoUrl).toBe("/api/media/product/zmeu-energy.jpg");
            preview = ContentPlanSchema.parse((await post(`${url}/preview`, { actor: "manager" })).json()).preview;
          }
        } else {
          const lang = clip.key.split("_")[1];
          const studio = StudioPlanSchema.parse((await post("/api/studio/plan", { song: "Morenito", mood: "Latin pop, summer", lang, output: "preview_allowed" })).json());
          expect(studio.previewAvailableFor, clip.file).toContain(clip.conceptId);
          preview = StudioPlanSchema.parse((await post(`/api/studio/plans/${studio.planId}/preview`, { conceptId: clip.conceptId })).json()).preview;
          // A studio clip may carry a stock placeholder voice, never a cloned one.
          expect(clip.voice === "cloned").toBe(false);
        }
        expect(preview, clip.file).toMatchObject({ status: "ready", kind: "video", saved: true, url: `/api/media/preview/${clip.file}` });
        const served = await get(preview!.url!);
        expect(served.statusCode).toBe(200);
        expect(served.headers["content-type"]).toBe("video/mp4");
        expect(served.rawPayload.length).toBeLessThan(5 * 1024 * 1024);
        expect((await get(preview!.posterUrl!)).headers["content-type"]).toBe("image/jpeg");
        expect(preview?.clipKind, clip.file).toBe(clip.kind ?? "faceless");
        if (clip.kind === "talking") {
          // The voice is inside a talking clip: no separate track, and the face is labelled by its kind.
          expect(preview).toMatchObject({ audioUrl: null, voice: clip.voice, face: clip.faceKind });
          expect(clip.key.startsWith("off_")).toBe(true);
        } else if (clip.audio) {
          expect(preview).toMatchObject({ audioUrl: `/api/media/preview/${clip.audio}`, voice: clip.voice });
          expect((await get(preview!.audioUrl!)).headers["content-type"]).toBe("audio/mpeg");
        } else {
          expect(preview).toMatchObject({ audioUrl: null, voice: null });
        }
      }
      expect((await get("/api/studio/preview")).json()).toEqual({ available: manifest.clips.some((clip) => clip.key.startsWith("studio_")) });
    } finally {
      await app.close();
    }
  });
});

describe("previewAdaptersFromEnv", () => {
  it("builds an adapter only when its key and its model variable are both set", () => {
    expect(previewAdaptersFromEnv({})).toEqual({ image: null, video: null, talk: null });
    expect(previewAdaptersFromEnv({ OPENAI_API_KEY: "k", FAL_KEY: "k" })).toEqual({ image: null, video: null, talk: null });
    expect(previewAdaptersFromEnv({ AI_IMAGE_MODEL: "m", FAL_VIDEO_ENDPOINT: "e", FAL_TALK_ENDPOINT: "t" })).toEqual({ image: null, video: null, talk: null });
    const both = previewAdaptersFromEnv({ OPENAI_API_KEY: "k", AI_IMAGE_MODEL: "m", FAL_KEY: "k", FAL_VIDEO_ENDPOINT: "owner/model" });
    expect(both.image).not.toBeNull();
    expect(both.video).not.toBeNull();
  });
});
