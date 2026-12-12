// Likeness on demand, a voice and a persona for every fictional creator, and the retries of the
// provider calls. Scripted adapters and local servers only: no network.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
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
import { FaceReferences } from "./face-refs";
import { contentInputFor } from "./input";
import { CLONED_VOICE, Personas } from "./personas";
import { AvatarAtlas, isFictionalRosterProfile, PORTRAIT_SIZE, portraitPlace, portraitPrompt } from "./portrait";
import { createOpenAiImageAdapter, falQueue, fetchWithRetry, TALK_STILL_SIZE, type ImageAdapter, type ImageReference, type TalkAdapter } from "./preview-adapters";
import { conceptProblem } from "./guards";
import { conceptsRequest } from "./prompt";
import { inputHash } from "./saved-runs";
import { ffmpegAvailable } from "./transcode";
import { createElevenLabsVoiceAdapter, type CreatorVoice, type VoiceAdapter } from "./voice";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("talking-clip-bytes-0123456789");
const MP3 = Buffer.from("ID3-fake-mp3-bytes");
const TALK: FakeStep = { kind: "ok", data: { setting: "A backpack and a suitcase handle stand beside them on a station platform, in soft daylight." } };
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "on-demand-test-"));
const dataset = loadDataset();
const personas = new Personas(DEFAULT_DATA_DIR);
// An accepted deal of the seed whose creator has no face reference in the repository.
const OANA = { offer: "off_seed_oana", creator: "instagram:calator.solitar.ro" };
const NO_WAIT = { busy: 1, other: 1 };

function fakes(options: { imageFailsOnce?: boolean } = {}) {
  const calls = { image: [] as Array<{ prompt: string; size?: string; references: ImageReference[] }>, voice: [] as Array<{ text: string; voice: CreatorVoice | null }>, talk: 0 };
  let failed = false;
  const image: ImageAdapter = {
    async generate({ prompt, references, size }) {
      calls.image.push({ prompt, size, references: references ?? [] });
      if (options.imageFailsOnce && !failed) {
        failed = true;
        throw new Error("The image provider answered 500.");
      }
      return JPEG;
    },
  };
  const voice: VoiceAdapter = {
    kind: "cloned",
    async synthesize({ text, voice: own }) {
      calls.voice.push({ text, voice: own ?? null });
      return MP3;
    },
  };
  const job = { requestId: "req", statusUrl: "https://example.invalid/status", responseUrl: "https://example.invalid/result" };
  const talk: TalkAdapter = {
    audio: "inline",
    async submit() {
      calls.talk += 1;
      return job;
    },
    async status() {
      return "completed";
    },
    async download() {
      return MP4;
    },
  };
  return { image, voice, talk, calls };
}

async function appWith(options: { persistDir?: string; atlas?: AvatarAtlas | null; imageFailsOnce?: boolean } = {}) {
  const f = fakes(options);
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    persistDir: options.persistDir,
    adapters: [fakeAdapter([TALK])],
    env: { ...FAKE_ENV, AI_MODE: "cache_only" },
    preview: { image: f.image, video: null, voice: f.voice, talk: f.talk, sound: null, atlas: options.atlas ?? null, publicBaseUrl: "https://app.example", pollMs: 5, capMs: 2_000, runtimeDir: tmp() },
  });
  const get = (url: string) => app.inject({ method: "GET", url });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const planUrl = (id: string) => `/api/offers/${id}/content-plan`;
  const plan = async (id: string) => ContentPlanSchema.parse((await get(`${planUrl(id)}?viewer=manager`)).json());
  /** Allows generated media and approves the first concept that puts the creator on camera; the model step goes live. */
  const prepare = async (id: string) => {
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await plan(id)).concepts.find((item) => !item.previewable)!;
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
    await post("/api/admin/ai-mode", { mode: "live" });
  };
  const until = async (id: string, done: (preview: ContentPreview) => boolean): Promise<ContentPlan> => {
    for (let i = 0; i < 400; i += 1) {
      const now = await plan(id);
      if (done(now.preview)) return now;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error(`the preview of ${id} did not reach the expected state`);
  };
  const preview = (id: string) => post(`${planUrl(id)}/preview`, { actor: "manager" });
  return { app, get, post, plan, prepare, until, preview, calls: f.calls };
}

describe("a portrait made on demand", () => {
  const row = dataset.byId.get(OANA.creator)!.row;

  it("is written from the profile: presentation, age band, niche and their own place; nothing of the bio, the name or the handle", () => {
    const prompt = portraitPrompt(row, { subject: "She", age: "30s" }, false);
    expect(prompt).toMatch(/^A portrait photo of a fictional person for an example profile: a woman in their thirties from Romania who posts about travel\./);
    expect(prompt).toContain(`Background: ${portraitPlace(row)}.`);
    expect(portraitPlace(row)).toMatch(/station platform|city street/);
    expect(prompt).toContain("a relaxed, friendly resting expression: a slight smile with the lips together, the eyes open and bright");
    expect(prompt).toContain("One person only. No text, no letters, no logos anywhere.");
    for (const never of [row.name, row.handle, "Oana", "Lisabona", row.bio.slice(0, 20)]) expect(prompt).not.toContain(never);
    // A profile with no niche of its own place gets a plain room.
    expect(portraitPlace({ ...row, niches: ["comedy"] })).toBe("a room at home with a shelf and a window, daylight");
    expect(portraitPrompt({ ...row, kind: "artist" }, { subject: "He", age: "20s" }, false)).toContain("a man in their twenties from Romania who makes music");
    expect(portraitPrompt(row, null, false)).toContain("an adult from Romania");
  });

  it("with the avatar as a reference the person is the one on the card, and the age is the one the avatar shows", () => {
    const prompt = portraitPrompt(row, { subject: "She", age: "30s" }, true);
    expect(prompt).toContain("The person is the same person as in the reference image: the same hair, the same age, the same complexion and the same face shape.");
    expect(prompt).toContain("Any cap, hat or headband is plain, with no print.");
    expect(prompt).not.toContain("in their thirties");
  });

  it("only a synthetic profile of the example roster may get one: never the index lane, an unknown id or a real row", () => {
    const profile = dataset.byId.get(OANA.creator)!;
    expect(isFictionalRosterProfile(profile)).toBe(true);
    expect(isFictionalRosterProfile(undefined)).toBe(false);
    expect(isFictionalRosterProfile({ card: { lane: "index" }, row: { synthetic: true } })).toBe(false);
    expect(isFictionalRosterProfile({ card: { lane: "roster" }, row: { synthetic: false } })).toBe(false);
    for (const item of dataset.roster) expect(isFictionalRosterProfile(item), item.card.id).toBe(true);
  });
});

describe("the avatar atlas", () => {
  it("a checkout without the folder, the picture or the map has none", () => {
    expect(AvatarAtlas.load(path.join(tmp(), "nowhere"))).toBeNull();
    const dir = tmp();
    writeFileSync(path.join(dir, "map.ts"), "export const FACE_CELL = 96;\nexport const FACE_COLS = 2;\n");
    expect(AvatarAtlas.load(dir)).toBeNull();
    writeFileSync(path.join(dir, "faces.jpeg"), JPEG);
    // A map with no profile in it is no atlas either.
    expect(AvatarAtlas.load(dir)).toBeNull();
  });

  it.skipIf(!ffmpegAvailable())("cuts one creator's cell out of the picture and draws it larger; a creator with no cell has no avatar", () => {
    const dir = tmp();
    execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "color=red:s=96x96", "-f", "lavfi", "-i", "color=blue:s=96x96", "-filter_complex", "hstack", "-frames:v", "1", path.join(dir, "faces.jpeg")]);
    writeFileSync(path.join(dir, "map.ts"), `export const FACE_CELL = 96;\nexport const FACE_COLS = 2;\nexport const FACE_OF = {\n  "Velar Music": 0,\n  "${OANA.creator}": 1,\n};\n`);
    const atlas = AvatarAtlas.load(dir)!;
    expect(atlas.size).toBe(2);
    expect(atlas.has(OANA.creator)).toBe(true);
    const png = atlas.crop(OANA.creator)!;
    expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([384, 384]);
    expect(atlas.crop("tiktok:nobody")).toBeNull();
  });
});

describe("a talking preview for a fictional creator who has no face reference", () => {
  it("makes the portrait first, keeps it, and the creator has that face from then on", async () => {
    const dir = tmp();
    const t = await appWith({ persistDir: dir });
    try {
      await t.prepare(OANA.offer);
      const before = await t.plan(OANA.offer);
      // The face she will have: named, not made yet, and nothing is served under it without an atlas.
      expect(before.faceReference).toEqual({ url: "/api/media/person/instagram-calator-solitar-ro.jpg", kind: "fictional", onDemand: true });
      expect((await t.get("/api/media/person/instagram-calator-solitar-ro.jpg")).statusCode).toBe(404);
      // The brand is told nothing of a face before a preview is shared.
      expect(ContentPlanSchema.parse((await t.get(`/api/offers/${OANA.offer}/content-plan`)).json()).faceReference).toBeNull();
      expect(before.likenessConsent).toBe("preview");
      expect(before.preview.available).toBe(true);

      const started = ContentPlanSchema.parse((await t.preview(OANA.offer)).json());
      expect(started.preview).toMatchObject({ status: "queued", clipKind: "talking", face: "fictional" });
      const done = await t.until(OANA.offer, (preview) => preview.status === "ready");
      // A stock voice of the data file spoke: a placeholder, whatever the voice of the environment is.
      expect(done.preview).toMatchObject({ clipKind: "talking", face: "fictional", voice: "placeholder", released: false });
      expect(done.faceReference).toEqual({ url: "/api/media/person/instagram-calator-solitar-ro.jpg", kind: "fictional" });

      // Two image calls: the portrait from the profile alone (no atlas here), then the still from the portrait.
      expect(t.calls.image).toHaveLength(2);
      expect(t.calls.image[0]).toMatchObject({ size: PORTRAIT_SIZE, references: [] });
      expect(t.calls.image[0].prompt).toMatch(/^A portrait photo of a fictional person for an example profile: a woman /);
      expect(t.calls.image[1].size).toBe(TALK_STILL_SIZE);
      expect(t.calls.image[1].references[0]).toMatchObject({ type: "image/jpeg", name: "person.jpg" });
      expect(t.calls.image[1].references[0].image.equals(JPEG)).toBe(true);
      expect(t.calls.voice).toEqual([{ text: expect.any(String), voice: personas.stockVoice(OANA.creator) }]);
      expect(t.calls.talk).toBe(1);

      // Served, kept under DATA_DIR with a manifest row, and on file in the likeness record.
      const served = await t.get("/api/media/person/instagram-calator-solitar-ro.jpg");
      expect(served.statusCode).toBe(200);
      expect(served.headers["content-type"]).toBe("image/jpeg");
      expect(served.rawPayload.equals(JPEG)).toBe(true);
      const manifest = JSON.parse(readFileSync(path.join(dir, "people", "manifest.json"), "utf8")) as { people: unknown[] };
      expect(manifest.people).toEqual([{ creatorId: OANA.creator, file: "instagram-calator-solitar-ro.jpg", kind: "fictional", note: "Fictional person. Generated face. Made when a preview was first asked for, from the profile.", subject: "She" }]);
      expect(existsSync(path.join(dir, "people", "instagram-calator-solitar-ro.jpg"))).toBe(true);
    } finally {
      await t.app.close();
    }

    // The next process reads it back: the face is there before any job, and no second portrait is made.
    const next = await appWith({ persistDir: dir });
    try {
      expect((await next.plan(OANA.offer)).faceReference).toEqual({ url: "/api/media/person/instagram-calator-solitar-ro.jpg", kind: "fictional" });
      // The admin reset clears the plans, never a likeness that was made.
      await next.post("/api/admin/reset");
      await next.prepare(OANA.offer);
      await next.preview(OANA.offer);
      await next.until(OANA.offer, (preview) => preview.status === "ready");
      expect(next.calls.image).toHaveLength(1);
      expect(next.calls.image[0].size).toBe(TALK_STILL_SIZE);
    } finally {
      await next.app.close();
    }
  });

  it.skipIf(!ffmpegAvailable())("with the avatar atlas in the checkout, the creator's avatar is the portrait's loose reference", async () => {
    const dir = tmp();
    execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "color=gray:s=96x96", "-frames:v", "1", path.join(dir, "faces.jpeg")]);
    writeFileSync(path.join(dir, "map.ts"), `export const FACE_CELL = 96;\nexport const FACE_COLS = 18;\nexport const FACE_OF = {\n  "${OANA.creator}": 0,\n};\n`);
    const t = await appWith({ atlas: AvatarAtlas.load(dir) });
    try {
      await t.prepare(OANA.offer);
      // Before the portrait exists, its address answers with the avatar.
      const standIn = await t.get("/api/media/person/instagram-calator-solitar-ro.jpg");
      expect([standIn.statusCode, standIn.headers["content-type"]]).toEqual([200, "image/png"]);
      await t.preview(OANA.offer);
      await t.until(OANA.offer, (preview) => preview.status === "ready");
      expect((await t.get("/api/media/person/instagram-calator-solitar-ro.jpg")).headers["content-type"]).toBe("image/jpeg");
      expect(t.calls.image[0].references).toHaveLength(1);
      expect(t.calls.image[0].references[0]).toMatchObject({ type: "image/png", name: "avatar.png" });
      expect(t.calls.image[0].prompt).toContain("The person is the same person as in the reference image");
      // With no DATA_DIR the portrait lives in memory and is served all the same.
      expect((await t.get("/api/media/person/instagram-calator-solitar-ro.jpg")).statusCode).toBe(200);
    } finally {
      await t.app.close();
    }
  });

  it("a portrait that fails leaves the preview failed and askable again; the second try makes it", async () => {
    const t = await appWith({ imageFailsOnce: true });
    try {
      await t.prepare(OANA.offer);
      await t.preview(OANA.offer);
      const failed = await t.until(OANA.offer, (preview) => preview.status === "failed");
      expect(failed.preview).toMatchObject({ status: "failed", clipKind: "talking", available: true, url: null });
      expect(failed.faceReference).toMatchObject({ kind: "fictional", onDemand: true });
      expect(t.calls.talk).toBe(0);
      await t.preview(OANA.offer);
      const done = await t.until(OANA.offer, (preview) => preview.status === "ready");
      expect(done.faceReference).toEqual({ url: "/api/media/person/instagram-calator-solitar-ro.jpg", kind: "fictional" });
      expect(t.calls.image).toHaveLength(3);
    } finally {
      await t.app.close();
    }
  });

  it("the consent gate still holds: a creator left at none gets no portrait and no clip", async () => {
    const t = await appWith();
    try {
      const creatorId = "instagram:anamaria.yoga.sibiu";
      const seed = loadSeedRows(DEFAULT_DATA_DIR).find((row) => row.id === OANA.offer)!;
      const created = await t.post("/api/offers", { id: "off_test_gate", campaignId: "cmp_test_gate", creatorId, brand: seed.brand, brief: seed.brief, budgetCents: seed.budgetCents, fit: seed.fit, deliverable: { type: "ig_reel", qty: 1 }, dueDate: seed.dueDate, message: null, priceCents: 30000 });
      expect(created.statusCode).toBe(201);
      expect((await t.post("/api/offers/off_test_gate/actions", { actor: "manager", type: "accept" })).statusCode).toBe(200);
      await t.prepare("off_test_gate");
      const plan = await t.plan("off_test_gate");
      expect(plan.likenessConsent).toBe("none");
      expect(plan.preview.available).toBe(false);
      const res = await t.preview("off_test_gate");
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("consent_required");
      expect(t.calls.image).toHaveLength(0);
      expect(t.calls.voice).toHaveLength(0);
    } finally {
      await t.app.close();
    }
  });

  it("the folder of made portraits never holds a real person: a consented row in it is not read", () => {
    const dir = tmp();
    writeFileSync(path.join(dir, "x.jpg"), JPEG);
    writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ people: [{ creatorId: "team:someone", file: "x.jpg", kind: "consented", note: "A real person." }, { creatorId: OANA.creator, file: "x.jpg", kind: "fictional", note: "Fictional person. Generated face." }] }));
    const faces = new FaceReferences(DEFAULT_DATA_DIR, dir);
    expect(faces.find("team:someone")).toBeNull();
    expect(faces.find(OANA.creator)).toMatchObject({ kind: "fictional", runtime: true });
    // A portrait of the repository wins over a made one, and a creator who has a face keeps it.
    expect(faces.find("tiktok:tavo")?.runtime).toBeUndefined();
    expect(faces.keep({ creatorId: "tiktok:tavo", note: "Fictional person. Generated face." }, JPEG).file).toBe("tavo.jpg");
  });
});

describe("a line that counts its own words", () => {
  it("is refused by the guard, so a plan with one is answered by a template", () => {
    const run = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "cache", "content", "off_seed_larma_rares.json"), "utf8")) as { concepts: Array<{ id: string; voiceover: string[]; caption: string }> };
    const offer = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "test" }).get("off_seed_larma_rares")!;
    const input = contentInputFor(offer, dataset);
    const concept = run.concepts[0];
    expect(conceptProblem(concept, input)).toBeNull();
    expect(conceptProblem({ ...concept, voiceover: [concept.voiceover[0], "What would you try first? Count: 20 words."] }, input)).toMatch(/word count/);
    expect(conceptProblem({ ...concept, caption: `Three days of food (18 words) ${concept.caption}` }, input)).toMatch(/word count/);
    // Counting something else is fine.
    expect(conceptProblem({ ...concept, voiceover: [concept.voiceover[0], "I count three stalls I want to try."] }, input)).toBeNull();
  });
});

describe("a voice and a persona for every fictional creator (data/voices.json)", () => {
  it("has one row for each of the 302 creators of the roster and for nobody else", () => {
    expect(personas.size).toBe(302);
    for (const profile of dataset.roster) expect(personas.find(profile.card.id), profile.card.id).not.toBeNull();
  });

  it("the voice is one of the listed stock voices of the creator's presentation; TAVO keeps the cloned one and the recorded clips keep theirs", () => {
    const raw = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "voices.json"), "utf8")) as { creators: Record<string, { voice: string }> };
    expect(personas.voices.length).toBeGreaterThanOrEqual(4);
    expect(personas.voices.length).toBeLessThanOrEqual(6);
    expect(Object.entries(raw.creators).filter(([, row]) => row.voice === CLONED_VOICE).map(([id]) => id)).toEqual(["tiktok:tavo"]);
    expect(personas.stockVoice("tiktok:tavo")).toBeNull();
    expect(personas.stockVoice("tiktok:nobody")).toBeNull();
    // The voice Ada Solc's saved clip was recorded with is hers alone.
    const ada = personas.stockVoice("tiktok:ada.solc")!.id;
    expect(Object.values(raw.creators).filter((row) => row.voice === ada)).toHaveLength(1);
    for (const profile of dataset.roster) {
      const id = profile.card.id;
      const persona = personas.find(id)!;
      if (id === "tiktok:tavo" || id === "tiktok:ada.solc") continue;
      const voice = personas.voices.find((item) => item.id === persona.voice);
      expect(voice, id).toBeDefined();
      expect(voice!.presentation, id).toBe(persona.subject === "She" ? "woman" : "man");
    }
    // The voices of the four saved talking clips are the ones their manifest rows name.
    const clips = (JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "manifest.json"), "utf8")) as { clips: Array<{ key: string; kind: string; voiceId?: string }> }).clips.filter((clip) => clip.kind === "talking" && clip.voiceId);
    expect(clips).toHaveLength(4);
    const deals = new Map(loadSeedRows(DEFAULT_DATA_DIR).map((row) => [row.id, row.creatorId]));
    for (const clip of clips) expect(personas.stockVoice(deals.get(clip.key)!)?.id, clip.key).toBe(clip.voiceId);
  });

  it("the voices are spread: no voice has more than a third of the roster, and neighbours of a saved shortlist rarely share one", () => {
    const counts = new Map<string, number>();
    for (const profile of dataset.roster) counts.set(personas.find(profile.card.id)!.voice, (counts.get(personas.find(profile.card.id)!.voice) ?? 0) + 1);
    for (const [voice, count] of counts) expect(count, voice).toBeLessThan(302 / 3);
    const dir = path.join(DEFAULT_DATA_DIR, "cache");
    let pairs = 0;
    let shared = 0;
    for (const name of readdirSync(dir).filter((file) => /^s\d+\.json$/.test(file))) {
      const list = (JSON.parse(readFileSync(path.join(dir, name), "utf8")) as { shortlist: { roster: Array<{ creator: { id: string } }> } }).shortlist.roster.map((item) => item.creator.id);
      for (let i = 1; i < list.length; i += 1) {
        pairs += 1;
        if (personas.find(list[i - 1])!.voice === personas.find(list[i])!.voice) shared += 1;
      }
    }
    expect(pairs).toBe(42);
    expect(shared).toBeLessThanOrEqual(4);
  });

  it("the notes are short, plain and name nobody", () => {
    for (const profile of dataset.roster) {
      const persona = personas.find(profile.card.id)!;
      expect(persona.delivery, profile.card.id).toMatch(/^[a-z][a-z ,'-]{2,38}[a-z]$/);
      expect(persona.delivery.split(",").length, profile.card.id).toBeLessThanOrEqual(3);
      expect(persona.persona, profile.card.id).toMatch(/^[\x20-\x7E]{8,140}$/);
      expect(persona.persona.toLowerCase(), profile.card.id).not.toContain("authentic");
    }
  });

  it("the persona note reaches the prompt that writes the creator's words, and a saved run does not depend on it", () => {
    const offer = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "test" }).get(OANA.offer)!;
    const plain = contentInputFor(offer, dataset);
    const noted = contentInputFor(offer, dataset, personas.find(OANA.creator)!.persona);
    expect(conceptsRequest(plain).user).not.toContain("how they talk");
    expect(conceptsRequest(noted).user).toContain(`how they talk (write their spoken lines, on-screen texts and caption in this manner): ${personas.find(OANA.creator)!.persona}`);
    expect(conceptsRequest(noted).system).toBe(conceptsRequest(plain).system);
    expect(inputHash(noted)).toBe(inputHash(plain));
  });
});

/** A local server that answers each request with the next scripted reply; the last one repeats. */
async function server(replies: Array<{ status: number; body: Buffer | string; type?: string }>) {
  const seen: Array<{ url: string; body: string }> = [];
  const app = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const reply = replies[Math.min(seen.length, replies.length - 1)];
      seen.push({ url: req.url ?? "", body: Buffer.concat(chunks).toString("utf8") });
      res.writeHead(reply.status, { "content-type": reply.type ?? "application/json" });
      res.end(reply.body);
    });
  });
  await new Promise<void>((resolve) => app.listen(0, "127.0.0.1", resolve));
  return { seen, base: `http://127.0.0.1:${(app.address() as AddressInfo).port}`, close: () => new Promise<void>((resolve) => app.close(() => resolve())) };
}

describe("one more try for a provider call that failed in passing", () => {
  const answer = (status: number) => new Response(status === 204 ? null : "x", { status });
  const signal = () => new AbortController().signal;

  it("tries again after 429, 408 and 5xx, and after a connection that failed; not after an answer that will not change", async () => {
    for (const status of [429, 408, 500, 503]) {
      let sent = 0;
      const res = await fetchWithRetry(async () => answer((sent += 1) === 1 ? status : 200), signal(), NO_WAIT);
      expect([status, sent, res.status]).toEqual([status, 2, 200]);
    }
    let sent = 0;
    const afterError = await fetchWithRetry(
      async () => {
        sent += 1;
        if (sent === 1) throw new TypeError("fetch failed");
        return answer(200);
      },
      signal(),
      NO_WAIT,
    );
    expect([sent, afterError.status]).toEqual([2, 200]);
    for (const status of [200, 400, 401, 403, 404, 422]) {
      let calls = 0;
      const res = await fetchWithRetry(async () => answer(((calls += 1), status)), signal(), NO_WAIT);
      expect([status, calls, res.status]).toEqual([status, 1, status]);
    }
  });

  it("tries once more and no further, and never for a call the caller gave up on", async () => {
    let sent = 0;
    const still = await fetchWithRetry(async () => answer(((sent += 1), 503)), signal(), NO_WAIT);
    expect([sent, still.status]).toEqual([2, 503]);
    const controller = new AbortController();
    let tries = 0;
    const gaveUp = fetchWithRetry(
      async () => {
        tries += 1;
        controller.abort();
        throw new Error("aborted");
      },
      controller.signal,
      NO_WAIT,
    );
    await expect(gaveUp).rejects.toThrow("aborted");
    expect(tries).toBe(1);
  });

  it("the voice: a 429 of the provider's limit on calls at the same moment is tried again; the creator's voice and delivery are in the request", async () => {
    const audio = Buffer.alloc(600, 7);
    const s = await server([{ status: 429, body: '{"detail":"too many concurrent requests"}' }, { status: 200, body: audio, type: "audio/mpeg" }]);
    try {
      const tagged = createElevenLabsVoiceAdapter({ apiKey: "k", voiceId: "env-voice", model: "m", kind: "cloned", styleTag: "casual, upbeat", baseURL: s.base, retryWaitMs: NO_WAIT });
      expect((await tagged.synthesize({ text: "Salut.", lang: "ro", signal: signal(), voice: { id: "stock-voice", delivery: "warm, quick" } })).equals(audio)).toBe(true);
      expect(s.seen).toHaveLength(2);
      expect(s.seen[1].url).toMatch(/^\/v1\/text-to-speech\/stock-voice\?/);
      expect(JSON.parse(s.seen[1].body).text).toBe("[warm, quick, talking to a phone camera] Salut.");
      // Without a creator's voice: the voice and the tag of the environment. A model that reads no tags gets none.
      await tagged.synthesize({ text: "Salut.", lang: "ro", signal: signal() });
      expect(s.seen[2].url).toMatch(/^\/v1\/text-to-speech\/env-voice\?/);
      expect(JSON.parse(s.seen[2].body).text).toBe("[casual, upbeat] Salut.");
      const plain = createElevenLabsVoiceAdapter({ apiKey: "k", voiceId: "env-voice", model: "m", kind: "cloned", baseURL: s.base, retryWaitMs: NO_WAIT });
      await plain.synthesize({ text: "Salut.", lang: "ro", signal: signal(), voice: { id: "stock-voice", delivery: "warm, quick" } });
      expect(JSON.parse(s.seen[3].body).text).toBe("Salut.");
    } finally {
      await s.close();
    }
  });

  it("the still: a 500 is tried again; an answer that says no is not", async () => {
    const ok = JSON.stringify({ data: [{ b64_json: JPEG.toString("base64") }] });
    const s = await server([{ status: 500, body: '{"error":"busy"}' }, { status: 200, body: ok }]);
    try {
      const image = createOpenAiImageAdapter({ apiKey: "k", model: "m", baseURL: s.base, retryWaitMs: NO_WAIT });
      expect((await image.generate({ prompt: "a still", signal: signal() })).equals(JPEG)).toBe(true);
      expect(s.seen).toHaveLength(2);
    } finally {
      await s.close();
    }
    const refused = await server([{ status: 400, body: '{"error":"refused"}' }]);
    try {
      await expect(createOpenAiImageAdapter({ apiKey: "k", model: "m", baseURL: refused.base, retryWaitMs: NO_WAIT }).generate({ prompt: "a still", signal: signal() })).rejects.toThrow(/400/);
      expect(refused.seen).toHaveLength(1);
    } finally {
      await refused.close();
    }
  });

  it("a video job: a refused submit is sent once more; a job the provider accepted is never sent twice", async () => {
    const accepted = JSON.stringify({ request_id: "r1", status_url: "https://example.invalid/s", response_url: "https://example.invalid/r" });
    const busy = await server([{ status: 503, body: '{"detail":"busy"}' }, { status: 200, body: accepted }]);
    try {
      expect((await falQueue({ apiKey: "k", endpoint: "some/model", baseURL: busy.base, retryWaitMs: NO_WAIT }).submit({ prompt: "p" }, signal())).requestId).toBe("r1");
      expect(busy.seen).toHaveLength(2);
    } finally {
      await busy.close();
    }
    const fine = await server([{ status: 200, body: accepted }]);
    try {
      await falQueue({ apiKey: "k", endpoint: "some/model", baseURL: fine.base, retryWaitMs: NO_WAIT }).submit({ prompt: "p" }, signal());
      expect(fine.seen).toHaveLength(1);
    } finally {
      await fine.close();
    }
    // An account that is locked (403) is not a passing failure: one call, and the reason is in the error.
    const locked = await server([{ status: 403, body: '{"detail":"User is locked. Reason: Exhausted balance."}' }]);
    try {
      await expect(falQueue({ apiKey: "k", endpoint: "some/model", baseURL: locked.base, retryWaitMs: NO_WAIT }).submit({ prompt: "p" }, signal())).rejects.toThrow(/403.*Exhausted balance/);
      expect(locked.seen).toHaveLength(1);
    } finally {
      await locked.close();
    }
  });
});
