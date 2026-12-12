// Layer 2: the job runner of a generated preview (docs/15-content-addon.md sections 3, 5, 7).
//
// A saved clip for exactly this plan and concept answers at once, in every mode. Otherwise a live
// job: the scene description (text model, task `preview`), a still (image model), the motion
// (image-to-video, queued at the provider), a poll every 3 s, the mp4 downloaded to the runtime
// media folder. States on the plan: queued, rendering, ready, or failed on any error or when the
// clip has not arrived 300 s after it was submitted (the still before it has 60 s of its own).
// One job per plan at a time, a ceiling of 12 live jobs per process, and the kill switch
// (cache_only) refuses live jobs. Nothing here throws to a route.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { nanoid } from "nanoid";
import type { Concept, ContentPreview } from "../../shared/contracts";
import type { AiRuntime } from "../ai/runtime";
import type { ImageAdapter, VideoAdapter } from "./preview-adapters";
import { describeScene, type SceneContext } from "./preview-scene";
import type { SavedClips } from "./saved-clips";
import { spokenText, type Pronunciation, type VoiceAdapter } from "./voice";

export const PREVIEW_POLL_MS = 3_000;
export const PREVIEW_CAP_MS = 300_000;
export const PREVIEW_JOB_CEILING = 12;
const STILL_TIMEOUT_MS = 60_000;

export const MEDIA_ROUTE = "/api/media/preview";

export const NO_PREVIEW: ContentPreview = { status: "none", kind: null, url: null, posterUrl: null, saved: false, available: false, audioUrl: null, voice: null };

export interface PreviewRunnerOptions {
  ai: AiRuntime;
  image: ImageAdapter | null;
  video: VideoAdapter | null;
  saved: SavedClips;
  /** The spoken lines as audio. Null: no voice is made. */
  voice?: VoiceAdapter | null;
  pronunciation?: Pronunciation;
  /** Where live clips are written. */
  runtimeDir: string;
  pollMs?: number;
  capMs?: number;
  ceiling?: number;
}

export interface PreviewTarget {
  /** One job at a time per plan: the offer id, or the studio plan id. */
  planKey: string;
  /** The key saved clips are filed under: the offer id, or `studio_<lang>_<song>`. */
  savedKey: string;
  concept: Concept;
  context: SceneContext;
  /** The brand's product photo: the still is made from it. */
  productReference?: Buffer | null;
  /** Set for a deal: the lines are also made as audio. Never set for the studio. */
  speak?: { lang: "ro" | "en" } | null;
  /** Writes the new state to the plan. Returns false when the plan is gone or no longer wants it. */
  update: (preview: ContentPreview) => boolean;
}

export type StartResult = { ok: true; preview: ContentPreview } | { ok: false; reason: "unavailable" | "ceiling" | "switched_off" };

export class PreviewRunner {
  private readonly running = new Set<string>();
  private liveJobs = 0;
  private readonly pollMs: number;
  private readonly capMs: number;
  private readonly ceiling: number;

  constructor(private readonly options: PreviewRunnerOptions) {
    this.pollMs = options.pollMs ?? PREVIEW_POLL_MS;
    this.capMs = options.capMs ?? PREVIEW_CAP_MS;
    this.ceiling = options.ceiling ?? PREVIEW_JOB_CEILING;
  }

  get jobsStarted(): number {
    return this.liveJobs;
  }

  /** The saved clip of this concept as a finished preview, or null. */
  savedPreview(savedKey: string, concept: Concept): ContentPreview | null {
    const clip = this.options.saved.find(savedKey, concept);
    if (!clip) return null;
    return {
      status: "ready",
      kind: "video",
      url: `${MEDIA_ROUTE}/${clip.file}`,
      posterUrl: clip.poster ? `${MEDIA_ROUTE}/${clip.poster}` : null,
      saved: true,
      available: false,
      audioUrl: clip.audio ? `${MEDIA_ROUTE}/${clip.audio}` : null,
      voice: clip.audio ? clip.voice : null,
    };
  }

  /** Why a live job cannot start now, or null when it can. */
  liveBlock(): "unavailable" | "ceiling" | "switched_off" | null {
    const { ai, image, video } = this.options;
    if (!image || !video || !ai.configured()) return "unavailable";
    if (ai.mode !== "live") return "switched_off";
    if (this.liveJobs >= this.ceiling) return "ceiling";
    return null;
  }

  /** Can a preview be made or served for this concept right now? */
  available(savedKey: string, concept: Concept): boolean {
    if (!concept.previewable) return false;
    return this.options.saved.find(savedKey, concept) !== null || this.liveBlock() === null;
  }

  isRunning(planKey: string): boolean {
    return this.running.has(planKey);
  }

  /** Answers from a saved clip, or starts a live job and answers `queued`. The route has checked policy, approval and `previewable`. */
  start(target: PreviewTarget): StartResult {
    const saved = this.savedPreview(target.savedKey, target.concept);
    if (saved) {
      target.update(saved);
      return { ok: true, preview: saved };
    }
    const block = this.liveBlock();
    if (block) return { ok: false, reason: block };
    // The shared breaker and call ceiling of the text model apply to the first step.
    if (!this.options.ai.shouldCallModel()) return { ok: false, reason: "switched_off" };

    const queued: ContentPreview = { ...NO_PREVIEW, status: "queued", kind: "video" };
    this.liveJobs += 1;
    this.running.add(target.planKey);
    target.update(queued);
    void this.run(target).finally(() => this.running.delete(target.planKey));
    return { ok: true, preview: queued };
  }

  private async run(target: PreviewTarget): Promise<void> {
    const { ai, runtimeDir } = this.options;
    const image = this.options.image as ImageAdapter;
    const video = this.options.video as VideoAdapter;
    const started = Date.now();
    const controller = new AbortController();
    let cap: ReturnType<typeof setTimeout> | undefined;
    const name = `${target.planKey.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 40)}-${target.concept.id}-${nanoid(8).replace(/[^A-Za-z0-9]/g, "x")}`;
    const fail = (why: string) => {
      console.warn(`[content] preview ${target.planKey} ${target.concept.id}: failed after ${Date.now() - started} ms: ${why}`);
      target.update({ ...NO_PREVIEW, status: "failed", kind: "video" });
    };

    try {
      // 1. The scene, in English, from the beats. The outcome was promised to the breaker by start().
      const scene = await describeScene(ai, target.concept, target.context);

      console.log(`[content] preview ${target.planKey} ${target.concept.id}: still: ${scene.still}\n[content] preview ${target.planKey} ${target.concept.id}: motion: ${scene.motion}`);

      // 2. The still: the first frame.
      const stillTimer = setTimeout(() => controller.abort(), STILL_TIMEOUT_MS);
      let still: Buffer;
      try {
        still = await image.generate({ prompt: scene.still, reference: target.productReference ?? null, signal: controller.signal });
      } finally {
        clearTimeout(stillTimer);
      }
      mkdirSync(runtimeDir, { recursive: true });
      writeFileSync(path.join(runtimeDir, `${name}.jpg`), still);
      const posterUrl = `${MEDIA_ROUTE}/${name}.jpg`;

      // The spoken lines, once per preview, while the clip renders. A failed voice costs the
      // audio, never the clip.
      const voice = this.options.voice ?? null;
      const voiceJob: Promise<VoiceAdapter["kind"] | null> =
        voice && target.speak
          ? voice
              .synthesize({ text: spokenText(target.concept.voiceover, this.options.pronunciation), lang: target.speak.lang, signal: controller.signal })
              .then((audio) => {
                writeFileSync(path.join(runtimeDir, `${name}.mp3`), audio);
                return voice.kind;
              })
              .catch((error: unknown) => {
                console.warn(`[content] preview ${target.planKey} ${target.concept.id}: no voice: ${error instanceof Error ? error.message.slice(0, 200) : "the call failed"}`);
                return null;
              })
          : Promise.resolve(null);

      // 3. The motion: submitted, then polled.
      // The cap counts from here: the scene has its own 8 s and the still its own 60 s.
      const submitted = Date.now();
      cap = setTimeout(() => controller.abort(), this.capMs);
      const job = await video.submit({ prompt: scene.motion, still, signal: controller.signal });
      console.log(`[content] preview ${target.planKey} ${target.concept.id}: submitted as ${job.requestId} after ${Date.now() - started} ms`);
      let shown: "queued" | "rendering" = "queued";
      if (!target.update({ ...NO_PREVIEW, status: "queued", kind: "video", posterUrl })) return;

      for (;;) {
        await new Promise<void>((resolve) => setTimeout(resolve, this.pollMs));
        if (controller.signal.aborted || Date.now() - submitted > this.capMs) return fail(`no clip within ${this.capMs} ms of submitting`);
        const state = await video.status(job, controller.signal);
        if (state === "failed") return fail("the video provider reported a failure");
        if (state === "rendering" && shown !== "rendering") {
          shown = "rendering";
          if (!target.update({ ...NO_PREVIEW, status: "rendering", kind: "video", posterUrl })) return;
        }
        if (state === "completed") break;
      }

      const clip = await video.download(job, controller.signal);
      writeFileSync(path.join(runtimeDir, `${name}.mp4`), clip);
      const spoken = await voiceJob;
      target.update({
        ...NO_PREVIEW,
        status: "ready",
        kind: "video",
        url: `${MEDIA_ROUTE}/${name}.mp4`,
        posterUrl,
        audioUrl: spoken ? `${MEDIA_ROUTE}/${name}.mp3` : null,
        voice: spoken,
      });
      console.log(`[content] preview ${target.planKey} ${target.concept.id}: ready after ${Date.now() - started} ms, ${clip.length} bytes`);
    } catch (error) {
      fail(controller.signal.aborted ? "the still or the clip did not arrive in time" : error instanceof Error ? error.message.slice(0, 200) : "the job failed");
    } finally {
      if (cap) clearTimeout(cap);
    }
  }
}
