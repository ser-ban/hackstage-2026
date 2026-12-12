// The content plan of an accepted offer (docs/15-content-addon.md section 3): read (created on
// the first call), the manager's actions (approve once, the media policy), and the generated
// preview of layer 2. The song studio of section 10: its plan, and the preview of one of its
// concepts. And the route that serves the preview clips and their stills.
import { createReadStream, existsSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { FastifyInstance, FastifyReply } from "fastify";
import { nanoid } from "nanoid";
import {
  ConsentedClipSchema,
  ContentPlanActionRequestSchema,
  ContentPlanSchema,
  ContentPlanViewerSchema,
  ContentPreviewRequestSchema,
  StudioPlanRequestSchema,
  StudioPlanSchema,
  StudioPreviewAvailabilitySchema,
  StudioPreviewRequestSchema,
  STUDIO_PRESET,
  conceptPreviewKind,
  type Actor,
  type Concept,
  type ContentPlan,
  type Offer,
  type StudioPlan,
} from "../../shared/contracts";
import { conceptGenerator } from "../content/generate";
import { contentInputFor, type ContentInput, type SongInput } from "../content/input";
import { ContentPlanStore } from "../content/plans";
import { ConsentedClips } from "../content/consented";
import { FaceReferences } from "../content/face-refs";
import { clipSeconds, previewAdaptersFromEnv, publicBaseUrl, type ImageAdapter, type TalkAdapter, type VideoAdapter } from "../content/preview-adapters";
import { MEDIA_ROUTE, NO_PREVIEW, PreviewRunner, SONG_ROUTE, type StartResult } from "../content/preview-runner";
import { SONGS_FOLDER } from "./songs";
import { soundAdapterFromEnv, type SoundAdapter } from "../content/sound";
import { clipTranscoder, type ClipTranscoder } from "../content/transcode";
import type { SceneContext } from "../content/preview-scene";
import { isMediaFileName, SavedClips } from "../content/saved-clips";
import { ProductReferences, type ProductReference } from "../content/product-refs";
import { savedRunKey, SavedRuns } from "../content/saved-runs";
import { songInputFor, songSlug, studioPlan, studioPlanPersistence, StudioPlanStore } from "../content/studio";
import { planPersistence } from "../store/plan-file";
import { loadPronunciation, voiceAdapterFromEnv, type VoiceAdapter } from "../content/voice";
import { worldForDeal, worldForSong } from "../content/world";
import { checked, HttpError, parseBody, type AppContext } from "../context";
// Captions on preview clips: the cues of a finished clip and the style matched to the creator.
import { CaptionSource } from "../content/captions";
import { captionStyleFor } from "../content/style";

const RESET_PATH = "/api/admin/reset";
const PRODUCT_ROUTE = "/api/media/product";
const PERSON_ROUTE = "/api/media/person";

export interface ContentRouteOptions {
  /** Folder that holds cache/content/ with the saved runs and media/ with the saved clips. Absent: none. */
  dataDir?: string;
  /** Read the saved runs and clips at boot. Default true; tests of the model call turn it off. */
  savedRuns?: boolean;
  /**
   * Where OPENAI_API_KEY, AI_IMAGE_MODEL, FAL_KEY and FAL_VIDEO_ENDPOINT are read from, and for a
   * talking preview FAL_TALK_ENDPOINT (FAL_TALK_SHAPE), the voice variables with their _TALK
   * forms, and PUBLIC_BASE_URL (else RAILWAY_PUBLIC_DOMAIN).
   */
  env?: Record<string, string | undefined>;
  /** Live clips are written to <persistDir>/preview-media, else to the OS temp folder. */
  persistDir?: string;
  /** Layer 2 overrides, for tests: scripted adapters and short timings. */
  preview?: {
    image?: ImageAdapter | null;
    video?: VideoAdapter | null;
    voice?: VoiceAdapter | null;
    talk?: TalkAdapter | null;
    talkVoice?: VoiceAdapter | null;
    sound?: SoundAdapter | null;
    /** What ffmpeg does to a downloaded clip. Tests run without it unless they give one. */
    transcode?: ClipTranscoder | null;
    publicBaseUrl?: string | null;
    /** False: no creator has a face reference, whatever data/media/people/ holds. */
    faces?: boolean;
    pollMs?: number;
    capMs?: number;
    ceiling?: number;
    runtimeDir?: string;
  };
}

// The model-backed routes share the limit of the brief endpoints.
const MODEL_ROUTE = { config: { rateLimit: { max: 20, timeWindow: 60_000 } } };

const UNAVAILABLE: Record<Extract<StartResult, { ok: false }>["reason"], string> = {
  unavailable: "No preview is available for this content plan.",
  switched_off: "Generated previews are switched off right now. Saved clips still play.",
  ceiling: "The limit of generated previews for this session is reached.",
};

/** What the footage is for, where it happens, and the names that must not reach the image and video models. */
export function dealScene(input: ContentInput, concept: Concept, product: ProductReference | null): SceneContext {
  return {
    subject: `a short creator clip in which the product is used. The brief: "${input.brief.title}".`,
    never: [input.brandName, input.profile.name],
    world: worldForDeal(input, concept),
    product: product?.description ?? null,
  };
}

function songScene(input: SongInput): SceneContext {
  return {
    subject: `a short clip a creator films while a song plays. The mood of the song: ${input.mood}.`,
    never: [input.artist, input.label, input.song],
    world: worldForSong(input),
    product: null,
  };
}

function sendMedia(reply: FastifyReply, file: string, range: string | undefined): FastifyReply {
  const size = statSync(file).size;
  const type = file.endsWith(".mp4") ? "video/mp4" : file.endsWith(".mp3") ? "audio/mpeg" : file.endsWith(".png") ? "image/png" : file.endsWith(".webp") ? "image/webp" : "image/jpeg";
  reply.header("content-type", type).header("accept-ranges", "bytes").header("cache-control", "public, max-age=3600");
  const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (match && (match[1] !== "" || match[2] !== "")) {
    // "bytes=a-b", "bytes=a-" or the last n bytes with "bytes=-n".
    const start = match[1] === "" ? Math.max(0, size - Number(match[2])) : Number(match[1]);
    const end = match[1] === "" || match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
    if (start > end || start >= size) {
      return reply.code(416).header("content-range", `bytes */${size}`).send();
    }
    return reply
      .code(206)
      .header("content-range", `bytes ${start}-${end}/${size}`)
      .header("content-length", end - start + 1)
      .send(createReadStream(file, { start, end }));
  }
  return reply.header("content-length", size).send(createReadStream(file));
}

export function registerContentRoutes(app: FastifyInstance, ctx: AppContext, options: ContentRouteOptions = {}): void {
  const useSaved = Boolean(options.dataDir) && (options.savedRuns ?? true);
  const saved = useSaved ? SavedRuns.load(options.dataDir as string) : null;
  // Model call 3: a saved run, else the model when it is live, else the templates.
  const generate = conceptGenerator({ ai: ctx.ai, saved });
  // With DATA_DIR set the plans survive a restart; a plan whose offer is gone or no longer accepted is dropped.
  const plans = new ContentPlanStore(Date.now, generate, planPersistence(options.persistDir, (id) => ctx.store.get(id)?.status === "accepted"));

  // Layer 2: saved clips, and live jobs when the keys and the two model variables exist.
  const savedClips = new SavedClips(useSaved ? (options.dataDir as string) : null);
  const products = new ProductReferences(options.dataDir ?? null);
  // The one saved talking clip of a real person who agreed to it, when the manifest has one.
  const consented = new ConsentedClips(useSaved ? (options.dataDir as string) : null, MEDIA_ROUTE);
  // Talking preview: the creators who have a face reference (data/media/people/).
  const faces = new FaceReferences(options.preview?.faces === false ? null : (options.dataDir ?? null));
  const fromEnv = previewAdaptersFromEnv(options.env ?? {});
  const runtimeDir = options.preview?.runtimeDir ?? path.join(options.persistDir ?? os.tmpdir(), "preview-media");
  // Studio plans survive a restart like the content plans. A finished clip counts only while its
  // file is still there: a saved clip under data/media, a live one in the runtime folder.
  const studioClipExists = (url: string): boolean => {
    const file = url.split("/").pop() ?? "";
    if (!isMediaFileName(file)) return false;
    return (savedClips.has(file) && existsSync(path.join(savedClips.dir, file))) || existsSync(path.join(runtimeDir, file));
  };
  const studioPlans = new StudioPlanStore(50, studioPlanPersistence(options.persistDir, studioClipExists));
  // Music that is not in the repository: the song excerpt uploaded from /ops to <DATA_DIR>/songs.
  const musicDir = options.persistDir ? path.join(options.persistDir, SONGS_FOLDER) : null;
  const runner = new PreviewRunner({
    ai: ctx.ai,
    image: options.preview?.image !== undefined ? options.preview.image : fromEnv.image,
    video: options.preview?.video !== undefined ? options.preview.video : fromEnv.video,
    saved: savedClips,
    // The spoken lines as audio: off unless the three voice variables are set.
    voice: options.preview?.voice !== undefined ? options.preview.voice : voiceAdapterFromEnv(options.env ?? {}),
    pronunciation: loadPronunciation(options.dataDir ?? null),
    // The sound bed of a faceless clip (FAL_SOUND_ENDPOINT), as long as the clip.
    sound: options.preview?.sound !== undefined ? options.preview.sound : soundAdapterFromEnv(options.env ?? {}),
    // A lighter clip and the camera drift, only where the runtime has ffmpeg; without it, as before.
    transcode: options.preview ? (options.preview.transcode ?? null) : clipTranscoder(),
    clipSeconds: clipSeconds(options.env?.FAL_VIDEO_SECONDS),
    musicDir,
    // The talking-video model, and the public address a model fetches a file from.
    talk: options.preview?.talk !== undefined ? options.preview.talk : fromEnv.talk,
    publicBaseUrl: options.preview?.publicBaseUrl !== undefined ? options.preview.publicBaseUrl : publicBaseUrl(options.env ?? {}),
    // The voice of a talking clip: in tests the scripted voice serves both kinds unless one is given.
    talkVoice:
      options.preview?.talkVoice !== undefined ? options.preview.talkVoice : options.preview?.voice !== undefined ? options.preview.voice : voiceAdapterFromEnv(options.env ?? {}, "talking"),
    runtimeDir,
    pollMs: options.preview?.pollMs,
    capMs: options.preview?.capMs,
    ceiling: options.preview?.ceiling,
  });

  /** 404 for an unknown offer, 409 `not_accepted` unless it is accepted. */
  const acceptedOffer = (id: string): Offer => {
    const offer = ctx.store.get(id);
    if (!offer) throw new HttpError(404, "not_found", `No offer with the id ${id}.`);
    if (offer.status !== "accepted") {
      throw new HttpError(409, "not_accepted", "The content plan opens when the offer is accepted.");
    }
    return offer;
  };

  // Captions: saved cues from data/media/manifest.json, else timed over the mp3 beside the clip.
  const captionSource = new CaptionSource(useSaved ? savedClips.dir : null, [runtimeDir]);

  /**
   * The plan as it is sent: `preview.available` says whether the control may exist right now.
   * The talent side sees a preview first: until the manager has shared it, the brand is given
   * its status and nothing of the clip, and not the face reference it may have been made from.
   * There is no sign-in, so the viewer is the one the request names; the media routes are open.
   */
  const shown = (plan: ContentPlan, viewer: Actor): ContentPlan => {
    const full = shownInFull(plan);
    const released = plan.preview.released === true;
    if (viewer === "manager" || released) return { ...full, preview: { ...full.preview, released } };
    // With no preview yet there is nothing of a clip to withhold; the face reference stays with the talent side.
    if (plan.preview.status === "none") return { ...full, faceReference: null, preview: { ...full.preview, released: false } };
    return { ...full, faceReference: null, preview: { ...NO_PREVIEW, status: plan.preview.status, kind: plan.preview.kind, released: false } };
  };

  const shownInFull = (plan: ContentPlan): ContentPlan => {
    const approved = plan.concepts.find((concept) => concept.id === plan.approvedConceptId);
    const idle = plan.preview.status === "none" || plan.preview.status === "failed";
    const offer = ctx.store.get(plan.offerId);
    const face = faces.find(offer?.creator.id ?? "");
    // Likeness and consent: a talking clip uses the creator's face and voice, so it needs a level above `none`.
    const likenessConsent = ctx.likeness.inForce(offer?.creator.id ?? "");
    const consented = approved === undefined || conceptPreviewKind(approved, face !== null) !== "talking" || likenessConsent !== "none";
    const available = plan.mediaPolicy === "preview_allowed" && idle && approved !== undefined && consented && runner.available(plan.offerId, approved, face);
    const product = products.find(offer?.brand.name ?? "");
    return {
      ...plan,
      preview: captionSource.attach({ ...plan.preview, available }, approved),
      productPhotoUrl: product ? `${PRODUCT_ROUTE}/${product.file}` : null,
      faceReference: face ? { url: `${PERSON_ROUTE}/${face.file}`, kind: face.kind } : null,
      likenessConsent,
      // The caption style matched to the creator's own bio and captions, worked out on every read.
      captionStyle: captionStyleFor(ctx.dataset.byId.get(offer?.creator.id ?? "")?.row.bio ?? "", ctx.dataset.byId.get(offer?.creator.id ?? "")?.row.recentCaptions ?? []),
    };
  };

  /** The uploaded excerpt of a song, when one is on the volume: `<slug of the title>.mp3` or `.m4a` under <DATA_DIR>/songs. */
  const songFile = (title: string): string | null => {
    const slug = songSlug(title);
    if (!musicDir || slug === "") return null;
    return ["mp3", "m4a"].map((extension) => `${slug}.${extension}`).find((name) => existsSync(path.join(musicDir, name))) ?? null;
  };

  /**
   * A finished studio clip, saved or live, plays the song itself when its excerpt has been
   * uploaded: the same fields as the saved clip's music slot, and never a spoken track. With no
   * file for this title the preview is sent as it is.
   */
  const withSong = (preview: StudioPlan["preview"], title: string): StudioPlan["preview"] => {
    const file = preview ? songFile(title) : null;
    if (!preview || !file) return preview;
    // `music` says the song is there as soon as the plan exists; the address comes with the finished clip.
    return preview.status === "ready" ? { ...preview, audioUrl: `${SONG_ROUTE}/${file}`, music: true, voice: null, bed: false, bedUrl: null } : { ...preview, music: true };
  };

  const shownStudio = (plan: StudioPlan, input: SongInput): StudioPlan => {
    const idle = !plan.preview || plan.preview.status === "none" || plan.preview.status === "failed";
    const key = savedRunKey(input);
    const previewAvailableFor =
      plan.mediaPolicy === "preview_allowed" && idle ? plan.concepts.filter((concept) => runner.available(key, concept)).map((concept) => concept.id) : [];
    // The cues of a finished studio clip. No creator here, so no matched style.
    const preview = withSong(plan.preview, input.song);
    const captioned = preview ? { preview: captionSource.attach(preview, plan.concepts.find((concept) => concept.id === plan.previewConceptId)) } : {};
    return { ...plan, ...captioned, previewAvailableFor };
  };

  // Reset clears the plans with the offers. The plans live in this file's stores, so the reset
  // is observed here rather than in the admin route.
  app.addHook("onResponse", async (request, reply) => {
    if (request.method === "POST" && request.url.split("?")[0] === RESET_PATH && reply.statusCode === 200) {
      plans.clear();
      studioPlans.clear();
    }
  });

  app.get("/api/offers/:id/content-plan", async (request) => {
    const { id } = request.params as { id: string };
    const { viewer } = parseBody(ContentPlanViewerSchema, request.query);
    const offer = acceptedOffer(id);
    const plan = await plans.getOrCreate(contentInputFor(offer, ctx.dataset));
    return checked(ctx, ContentPlanSchema, shown(plan, viewer), "GET /api/offers/:id/content-plan", true);
  });

  app.post("/api/offers/:id/content-plan/actions", async (request) => {
    const { id } = request.params as { id: string };
    const body = parseBody(ContentPlanActionRequestSchema, request.body);
    const offer = acceptedOffer(id);
    const current = await plans.getOrCreate(contentInputFor(offer, ctx.dataset));
    // The brand never acts on the plan, before or after the manager has.
    if (body.actor !== "manager") {
      const message =
        body.type === "approve" ? "Only the manager approves a concept." : body.type === "release_preview" ? "Only the manager shares a preview." : "Only the manager allows a generated preview.";
      throw new HttpError(409, "not_your_turn", message, { plan: shown(current, "brand") });
    }
    if (body.type === "set_media_policy") {
      const plan = plans.setMediaPolicy(id, body.mediaPolicy);
      if (plan === null) throw new HttpError(409, "invalid_transition", "The content plan was reset. Open it again.");
      return checked(ctx, ContentPlanSchema, shown(plan, "manager"), "POST /api/offers/:id/content-plan/actions", true);
    }
    if (body.type === "release_preview") {
      const released = plans.releasePreview(id);
      if (released === null) throw new HttpError(409, "invalid_transition", "The content plan was reset. Open it again.");
      if (!released.ok) throw new HttpError(409, "preview_not_ready", "There is no finished preview to share.", { plan: shown(released.plan, "manager") });
      return checked(ctx, ContentPlanSchema, shown(released.plan, "manager"), "POST /api/offers/:id/content-plan/actions", true);
    }
    const result = plans.approve(id, body.conceptId);
    if (result === null) throw new HttpError(409, "invalid_transition", "The content plan was reset. Open it again.");
    if (!result.ok) throw new HttpError(409, result.code, result.message, { plan: shown(result.plan, "manager") });
    return checked(ctx, ContentPlanSchema, shown(result.plan, "manager"), "POST /api/offers/:id/content-plan/actions", true);
  });

  // Layer 2. Generation is opt-in: the endpoint refuses until the manager has allowed a preview.
  // Then it needs an approved concept that can have a preview: a faceless format, or a format with
  // the creator on camera when the creator has a face reference (then it is a talking clip, and the
  // creator's likeness consent must be above `none`). A saved clip answers `ready` at once;
  // otherwise a live job starts and the plan moves through `queued` and `rendering` to `ready` or
  // `failed`. Only the manager may ask; the brand sees it through the poll.
  app.post("/api/offers/:id/content-plan/preview", MODEL_ROUTE, async (request) => {
    const { id } = request.params as { id: string };
    const body = parseBody(ContentPreviewRequestSchema, request.body);
    const offer = acceptedOffer(id);
    const input = contentInputFor(offer, ctx.dataset);
    const plan = await plans.getOrCreate(input);
    // Only the manager starts a preview: it is their creator's likeness. The brand sees the result.
    if (body.actor !== "manager") {
      throw new HttpError(409, "not_your_turn", "Only the manager starts a preview.", { plan: shown(plan, "brand") });
    }
    if (plan.mediaPolicy !== "preview_allowed") {
      throw new HttpError(409, "preview_not_allowed", "The manager has not allowed generated media for this deal.", { plan: shown(plan, "manager") });
    }
    if (plan.approvedConceptId === null) {
      throw new HttpError(409, "not_approved", "A preview needs an approved concept.", { plan: shown(plan, "manager") });
    }
    const approved = plan.concepts.find((concept) => concept.id === plan.approvedConceptId) as Concept;
    const face = faces.find(offer.creator.id);
    const kind = conceptPreviewKind(approved, face !== null);
    if (kind === null) {
      throw new HttpError(409, "not_previewable", "The approved concept puts the creator on camera and this creator has no face reference.", { plan: shown(plan, "manager") });
    }
    // Likeness and consent: no talking clip is started while the creator's level is `none`. A
    // faceless clip uses no likeness and is not asked. A preview that exists keeps playing.
    if (kind === "talking" && ctx.likeness.inForce(offer.creator.id) === "none") {
      throw new HttpError(409, "consent_required", "The consent on record for this creator allows no generated face or voice.", { plan: shown(plan, "manager") });
    }
    // One job per plan at a time; a finished preview is not made twice.
    const busy = plan.preview.status === "queued" || plan.preview.status === "rendering" || runner.isRunning(id);
    if (!busy && plan.preview.status !== "ready") {
      const started = runner.start({
        planKey: id,
        savedKey: id,
        concept: approved,
        context: dealScene(input, approved, products.find(input.brandName)),
        productReference: products.find(input.brandName)?.image ?? null,
        speak: { lang: input.lang },
        face,
        update: (preview) => plans.setPreview(id, plan.createdAt, preview),
      });
      if (!started.ok) throw new HttpError(409, "preview_unavailable", UNAVAILABLE[started.reason], { plan: shown(plan, "manager") });
    }
    return checked(ctx, ContentPlanSchema, shown(plans.get(id) ?? plan, "manager"), "POST /api/offers/:id/content-plan/preview", true);
  });

  // The song studio (section 10): a song in, three concepts for creators out. No offer involved.
  // The answer is kept under `planId` so a preview can be asked for one of its concepts.
  app.post("/api/studio/plan", MODEL_ROUTE, async (request) => {
    const body = parseBody(StudioPlanRequestSchema, request.body);
    const input = songInputFor(body);
    const planId = `sp_${nanoid(10)}`;
    const plan: StudioPlan = {
      ...(await studioPlan(body, generate)),
      planId,
      mediaPolicy: body.output ?? "strategy_only",
      preview: NO_PREVIEW,
      previewConceptId: null,
    };
    studioPlans.add(planId, plan, input);
    return checked(ctx, StudioPlanSchema, shownStudio(plan, input), "POST /api/studio/plan", true);
  });

  const studioEntry = (planId: string) => {
    const entry = studioPlans.get(planId);
    if (!entry) throw new HttpError(404, "not_found", "This studio plan is no longer kept. Write the strategy again.");
    return entry;
  };

  // Whether the output choice with a preview is offered at all: a live provider, or a saved clip
  // for the preset song.
  app.get("/api/studio/preview", async () => {
    const live = runner.liveBlock() === null;
    const preset = (["en", "ro"] as const).some((lang) => savedClips.hasKey(savedRunKey(songInputFor({ song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood, lang }))));
    return checked(ctx, StudioPreviewAvailabilitySchema, { available: live || preset }, "GET /api/studio/preview", true);
  });

  app.get("/api/studio/plans/:planId", async (request) => {
    const { planId } = request.params as { planId: string };
    const { plan, input } = studioEntry(planId);
    return checked(ctx, StudioPlanSchema, shownStudio(plan, input), "GET /api/studio/plans/:planId", true);
  });

  app.post("/api/studio/plans/:planId/preview", MODEL_ROUTE, async (request) => {
    const { planId } = request.params as { planId: string };
    const body = parseBody(StudioPreviewRequestSchema, request.body);
    const { plan, input } = studioEntry(planId);
    if (plan.mediaPolicy !== "preview_allowed") {
      throw new HttpError(409, "preview_not_allowed", "This strategy was written as strategy only.", { plan: shownStudio(plan, input) });
    }
    const concept = plan.concepts.find((item) => item.id === body.conceptId) as Concept;
    if (!concept.previewable) {
      throw new HttpError(409, "not_previewable", "This concept puts the creator on camera; a studio preview is faceless.", { plan: shownStudio(plan, input) });
    }
    const status = plan.preview?.status ?? "none";
    const busy = status === "queued" || status === "rendering" || runner.isRunning(planId);
    if (!busy && !(status === "ready" && plan.previewConceptId === concept.id)) {
      studioPlans.update(planId, { previewConceptId: concept.id });
      const started = runner.start({
        planKey: planId,
        savedKey: savedRunKey(input),
        concept,
        context: songScene(input),
        update: (preview) => studioPlans.update(planId, { preview, previewConceptId: concept.id }),
      });
      if (!started.ok) throw new HttpError(409, "preview_unavailable", UNAVAILABLE[started.reason], { plan: shownStudio(plan, input) });
    }
    const now = studioEntry(planId);
    return checked(ctx, StudioPlanSchema, shownStudio(now.plan, now.input), "POST /api/studio/plans/:planId/preview", true);
  });

  // The product photo a brand attached to its brief (the inputs row of the page).
  app.get(`${PRODUCT_ROUTE}/:file`, async (request, reply) => {
    const { file } = request.params as { file: string };
    if (!products.has(file)) throw new HttpError(404, "not_found", "No such product photo.");
    return sendMedia(reply, path.join(products.dir, file), request.headers.range);
  });

  // A consented clip: data only. A page places it; with none saved it answers `available: false`.
  app.get("/api/content/consented-clip", async () => checked(ctx, ConsentedClipSchema, consented.get(), "GET /api/content/consented-clip", true));

  // The face reference of a creator (the inputs row of the page, for a talking preview).
  app.get(`${PERSON_ROUTE}/:file`, async (request, reply) => {
    const { file } = request.params as { file: string };
    if (!faces.has(file)) throw new HttpError(404, "not_found", "No such face reference.");
    return sendMedia(reply, path.join(faces.dir, file), request.headers.range);
  });

  // The clips and their stills: saved ones from data/media/, live ones from the runtime folder.
  app.get(`${MEDIA_ROUTE}/:file`, async (request, reply) => {
    const { file } = request.params as { file: string };
    if (!isMediaFileName(file)) throw new HttpError(404, "not_found", "No such clip.");
    const candidates = [savedClips.has(file) || consented.has(file) ? path.join(savedClips.dir, file) : null, path.join(runtimeDir, file)];
    const found = candidates.find((candidate): candidate is string => candidate !== null && existsSync(candidate));
    if (!found) throw new HttpError(404, "not_found", "No such clip.");
    return sendMedia(reply, found, request.headers.range);
  });
}
