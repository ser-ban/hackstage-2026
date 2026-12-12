// Layer 2: the job runner of a generated preview (docs/15-content-addon.md sections 3, 5, 7).
//
// A saved clip for exactly this plan and concept answers at once, in every mode. Otherwise a live
// job: the scene description (text model, task `preview`), a still (image model), the motion
// (image-to-video, queued at the provider), a poll every 3 s, the mp4 downloaded to the runtime
// media folder. States on the plan: queued, rendering, ready, or failed on any error or when the
// clip has not arrived 300 s after it was submitted (the still before it has 60 s of its own).
// One job per plan at a time, a ceiling of 12 live jobs per process, and the kill switch
// (cache_only) refuses live jobs. Nothing here throws to a route.
//
// A talking preview (a concept that puts the creator on camera, for a creator with a face
// reference) runs through the same queue, poll, cap, ceiling and kill switch: the scene (task
// `preview_talk`), a still of the person holding the product, the spoken lines as mp3, then the
// talking-video model (the mp3 goes inline, or the model fetches it from this app's media route).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { nanoid } from "nanoid";
import { conceptPreviewKind, type Concept, type ContentPreview, type PreviewClipKind } from "../../shared/contracts";
import { mp3DurationMs } from "./captions";
import { CLIP_MAX_SECONDS, clipSecondsFor, holdSecondsFor, TALK_PAD_SECONDS } from "./clip-timing";
import type { TakeEnergy } from "./take-energy";
import { HEARD_TRIES, hearsNames, namesInLines, type Transcriber } from "./take-heard";
import { agreedEnds, decodeTake, encodeTake, PAUSE_RATE, readPauses, rewritePauses, wordTimes, type PauseReading, type TakePauses } from "./take-pauses";
import { ENERGY_LOW, ENERGY_MAX, judgeTake, MORE_TAKE_SEEDS, pickTake, pickTakeByEnergy, TAKE_SEEDS, type TakeMeasure, type TakeVerdict } from "./take-pick";
import type { AiRuntime } from "../ai/runtime";
import type { FaceReference } from "./face-refs";
import { TALK_STILL_SIZE, type ImageAdapter, type ImageReference, type TalkAdapter, type VideoAdapter, type VideoJob } from "./preview-adapters";
import { describeScene, type SceneContext } from "./preview-scene";
import type { SavedClips } from "./saved-clips";
import { soundPrompt, type SoundAdapter } from "./sound";
import type { ClipTranscoder } from "./transcode";
import { describeTalk, talkMotion, type TalkMotionStyle } from "./talk-scene";
import type { CharTimes } from "./take-pauses";
import { spokenText, talkSpokenText, VoiceRefusedError, type CreatorVoice, type Pronunciation, type VoiceAdapter } from "./voice";

export const PREVIEW_POLL_MS = 3_000;
export const PREVIEW_CAP_MS = 300_000;
export const PREVIEW_JOB_CEILING = 12;
const STILL_TIMEOUT_MS = 60_000;
// A still from two reference images (the face and the product) takes longer than one from one.
const TALK_STILL_TIMEOUT_MS = 90_000;
const TALK_VOICE_TIMEOUT_MS = 30_000;
// A portrait made on demand is one more image call before the still.
const PORTRAIT_TIMEOUT_MS = 90_000;
// The sound bed of a faceless clip is made after the clip is ready and never holds it back.
const BED_TIMEOUT_MS = 90_000;
/** Where an uploaded song excerpt is served from (server/routes/songs.ts). */
export const SONG_ROUTE = "/api/media/songs";

export const MEDIA_ROUTE = "/api/media/preview";

export const NO_PREVIEW: ContentPreview = { status: "none", kind: null, url: null, posterUrl: null, saved: false, available: false, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false };

export interface PreviewRunnerOptions {
  ai: AiRuntime;
  image: ImageAdapter | null;
  video: VideoAdapter | null;
  saved: SavedClips;
  /** The spoken lines as audio. Null: no voice is made. */
  voice?: VoiceAdapter | null;
  pronunciation?: Pronunciation;
  /**
   * The voice of a talking clip: the same voice with its own model and settings and no style tag
   * (likeness matters more than liveliness when a face is on screen). Absent: `voice`.
   */
  talkVoice?: VoiceAdapter | null;
  /**
   * What ffmpeg does to a downloaded clip where the runtime has it: a lighter file that plays
   * from its first bytes, and the camera drift for a talking clip. Null or absent: the clip is
   * served as the provider returned it.
   */
  transcode?: ClipTranscoder | null;
  /** The sound bed of a faceless clip. Null or absent, or no public address: no bed. */
  sound?: SoundAdapter | null;
  bedTimeoutMs?: number;
  /** The configured length of a faceless clip in seconds: the shortest a clip is made. */
  clipSeconds?: number;
  /** The longest clip the video model is asked for, in seconds. Default 10. */
  maxClipSeconds?: number;
  /** Where uploaded song excerpts live (<DATA_DIR>/songs): files that are not in the repository. */
  musicDir?: string | null;
  /**
   * Measures a take of the talking voice (take-pick.ts, needs ffmpeg). With it the voice of a
   * talking clip is made eight times and the best take is picked; null or absent: one take.
   */
  takes?: ((mp3: Buffer) => TakeMeasure | null) | null;
  /** How many takes are made in a round, 1 to 16. Default 8, or 16 with `takeEnergy`; 1 is one take with no picking. */
  takeCount?: number;
  /**
   * Measures how lively a take is (take-energy.ts, needs ffmpeg and `takes`). With it all sixteen
   * takes are made up front and the liveliest that passes the cadence checks is used, up to
   * `max`; the log warns under `low`. Only for the voice of the environment: a creator's stock
   * voice keeps the pick by cadence. Null or absent: the lowest cadence score, as before.
   */
  takeEnergy?: { measure: (mp3: Buffer) => TakeEnergy | null; max?: number; low?: number } | null;
  /**
   * The pause rule (take-pauses.ts, needs ffmpeg): up to four takes, the first without a stop
   * inside a phrase, and the pause at each sentence end written to a set length. Romanian lines
   * only. It takes the place of `takes` and `takeEnergy` where it applies. Null or absent: off.
   */
  takePauses?: TakePauses | null;
  /** Transcribes a take, to listen for the brand's name in the one about to be used (take-heard.ts). Null or absent: no take is transcribed. */
  hears?: Transcriber | null;
  /** How the body moves in a talking clip (talk-scene.ts). Absent: the default style. */
  talkMotion?: TalkMotionStyle;
  /** How long a refusal of the voice provider is remembered. Default VOICE_REFUSAL_MEMORY_MS. */
  voiceRefusalMemoryMs?: number;
  /** The clock, for tests. Default Date.now. */
  now?: () => number;
  /** The talking-video model. Null: no live talking preview. */
  talk?: TalkAdapter | null;
  /** Where this app is reachable from outside (https, no trailing slash). Needed by a talking model that fetches the voice itself. */
  publicBaseUrl?: string | null;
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
  /**
   * Set for a deal: the lines are also made as audio. Never set for the studio. `voice` is the
   * creator's own stock voice (data/voices.json); without it the voice of the environment speaks.
   */
  speak?: { lang: "ro" | "en"; voice?: CreatorVoice | null; brand?: string } | null;
  /**
   * Set for a concept that puts the creator on camera, when the creator has a face reference: the
   * preview is a talking clip made from it. Needs `speak`. Never set for the studio.
   */
  face?: FaceReference | null;
  /**
   * Set for a fictional creator of the example roster who has no face reference yet: makes the
   * portrait and keeps it (portrait.ts). The talking job runs it first, once; after that the
   * creator has a face reference like any other.
   */
  makeFace?: ((signal: AbortSignal) => Promise<FaceReference>) | null;
  /** Writes the new state to the plan. Returns false when the plan is gone or no longer wants it. */
  update: (preview: ContentPreview) => boolean;
}

/**
 * How long a refusal of the voice provider (credits used up, key not accepted) is remembered. In
 * that time no voice is asked for: a talking preview fails at once and says why, a faceless one
 * is made without its voice. The next voice that arrives clears it.
 */
export const VOICE_REFUSAL_MEMORY_MS = 5 * 60_000;

/** Under the pause rule: the takes of a round. One at a time, and the first that passes ends the round. */
export const PAUSE_TAKES = 4;

export type StartResult = { ok: true; preview: ContentPreview } | { ok: false; reason: "unavailable" | "ceiling" | "switched_off" };

export class PreviewRunner {
  private readonly running = new Set<string>();
  private liveJobs = 0;
  private readonly pollMs: number;
  private readonly capMs: number;
  private readonly ceiling: number;
  /** When the voice provider last refused the account, or null. */
  private voiceRefusedAt: number | null = null;
  /** True once the provider's endpoint with character times has failed: takes are then asked for plainly. */
  private timedFailed = false;

  /**
   * The generator of each pipeline. The concept's format selects the pipeline
   * (PREVIEW_PIPELINE_BY_FORMAT in shared/contracts.ts); a new pipeline is one more entry here.
   */
  private readonly pipelines: Record<PreviewClipKind, (target: PreviewTarget) => Promise<void>> = {
    faceless: (target) => this.run(target),
    talking: (target) => this.runTalk(target),
  };

  constructor(private readonly options: PreviewRunnerOptions) {
    this.pollMs = options.pollMs ?? PREVIEW_POLL_MS;
    this.capMs = options.capMs ?? PREVIEW_CAP_MS;
    this.ceiling = options.ceiling ?? PREVIEW_JOB_CEILING;
  }

  /** The voice of a talking clip: its own adapter when there is one, else the voice of the faceless clips. */
  private get talkVoice(): VoiceAdapter | null {
    return this.options.talkVoice !== undefined ? this.options.talkVoice : (this.options.voice ?? null);
  }

  private get clock(): number {
    return (this.options.now ?? Date.now)();
  }

  /** True while a refusal of the voice provider is remembered: no voice is asked for. */
  voiceIsRefused(): boolean {
    if (this.voiceRefusedAt === null) return false;
    if (this.clock - this.voiceRefusedAt < (this.options.voiceRefusalMemoryMs ?? VOICE_REFUSAL_MEMORY_MS)) return true;
    this.voiceRefusedAt = null;
    return false;
  }

  /** How a call to the voice provider ended: a refusal of the account is remembered, a voice that arrived clears it. */
  private voiceAnswered(error?: unknown): void {
    if (error === undefined) this.voiceRefusedAt = null;
    else if (error instanceof VoiceRefusedError) this.voiceRefusedAt = this.clock;
  }

  get jobsStarted(): number {
    return this.liveJobs;
  }

  /**
   * The saved clip of this concept as a finished preview, or null. A talking clip answers only
   * while the creator's face reference is the one it was made from.
   */
  savedPreview(savedKey: string, concept: Concept, face: FaceReference | null = null): ContentPreview | null {
    const clip = this.options.saved.find(savedKey, concept);
    if (!clip) return null;
    const talking = clip.kind === "talking";
    if (talking ? !face || clip.face !== face.file : !concept.previewable) return null;
    // The music slot: a song excerpt supplied outside the repository replaces the clip's own sound.
    const music = !talking && clip.music && this.options.musicDir && existsSync(path.join(this.options.musicDir, clip.music)) ? clip.music : null;
    if (music) {
      return {
        ...NO_PREVIEW,
        status: "ready",
        kind: "video",
        url: `${MEDIA_ROUTE}/${clip.file}`,
        posterUrl: clip.poster ? `${MEDIA_ROUTE}/${clip.poster}` : null,
        saved: true,
        audioUrl: `${SONG_ROUTE}/${music}`,
        clipKind: clip.kind,
        music: true,
      };
    }
    return {
      ...NO_PREVIEW,
      status: "ready",
      kind: "video",
      url: `${MEDIA_ROUTE}/${clip.file}`,
      posterUrl: clip.poster ? `${MEDIA_ROUTE}/${clip.poster}` : null,
      saved: true,
      // The voice of a talking clip is inside the mp4: no separate track is played.
      audioUrl: !talking && clip.audio ? `${MEDIA_ROUTE}/${clip.audio}` : null,
      voice: talking || clip.audio ? clip.voice : null,
      clipKind: clip.kind,
      face: talking ? (clip.faceKind ?? (face as FaceReference).kind) : null,
      // The bed of a saved clip is inside the file at `audioUrl`.
      bed: !talking && Boolean(clip.bed) && Boolean(clip.audio),
    };
  }

  /** Why a live job cannot start now, or null when it can. */
  liveBlock(kind: PreviewClipKind = "faceless"): "unavailable" | "ceiling" | "switched_off" | null {
    const { ai, image, video, talk, publicBaseUrl } = this.options;
    if (!image || !ai.configured()) return "unavailable";
    // A talking clip needs its own model and a voice, and a public address when the model fetches the voice itself.
    if (kind === "talking" ? !talk || !this.talkVoice || (talk.audio === "url" && !publicBaseUrl) : !video) return "unavailable";
    if (ai.mode !== "live") return "switched_off";
    if (this.liveJobs >= this.ceiling) return "ceiling";
    return null;
  }

  /**
   * Can a preview be made or served for this concept right now? A faceless format: a saved clip
   * or a live job. A format with the creator on camera: only with a face reference, and then a
   * saved talking clip or a live talking job.
   */
  available(savedKey: string, concept: Concept, face: FaceReference | null = null, canMakeFace = false): boolean {
    const kind = conceptPreviewKind(concept, face !== null || canMakeFace);
    if (kind === null) return false;
    return this.savedPreview(savedKey, concept, face) !== null || this.liveBlock(kind) === null;
  }

  isRunning(planKey: string): boolean {
    return this.running.has(planKey);
  }

  /** Answers from a saved clip, or starts a live job and answers `queued`. The route has checked policy, approval and `previewable`. */
  start(target: PreviewTarget): StartResult {
    const face = target.face ?? null;
    const kind = conceptPreviewKind(target.concept, face !== null || Boolean(target.makeFace));
    if (kind === null || (kind === "talking" && !target.speak)) return { ok: false, reason: "unavailable" };
    const saved = this.savedPreview(target.savedKey, target.concept, face);
    if (saved) {
      target.update(saved);
      return { ok: true, preview: saved };
    }
    const block = this.liveBlock(kind);
    if (block) return { ok: false, reason: block };
    // The voice provider refused the account a moment ago: a talking clip is nothing without its
    // voice, so it fails here, with the reason, and nothing is asked of any provider.
    if (kind === "talking" && this.voiceIsRefused()) {
      const failed: ContentPreview = { ...NO_PREVIEW, status: "failed", kind: "video", clipKind: "talking", face: face?.kind ?? "fictional", failure: "voice_unavailable" };
      console.warn(`[content] talking preview ${target.planKey} ${target.concept.id}: not started: the voice provider refused the account less than ${Math.round((this.options.voiceRefusalMemoryMs ?? VOICE_REFUSAL_MEMORY_MS) / 60_000)} minutes ago.`);
      target.update(failed);
      return { ok: true, preview: failed };
    }
    // The shared breaker and call ceiling of the text model apply to the first step.
    if (!this.options.ai.shouldCallModel()) return { ok: false, reason: "switched_off" };

    const queued: ContentPreview = { ...NO_PREVIEW, status: "queued", kind: "video", clipKind: kind, face: kind === "talking" ? (face?.kind ?? "fictional") : null };
    this.liveJobs += 1;
    this.running.add(target.planKey);
    target.update(queued);
    void this.pipelines[kind](target).finally(() => this.running.delete(target.planKey));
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
      target.update({ ...NO_PREVIEW, status: "failed", kind: "video", clipKind: "faceless" });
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

      // The spoken lines, once per preview, before the clip is asked for: the clip is made as
      // long as they take (clip-timing.ts). A failed voice costs the audio, never the clip.
      const voice = this.options.voice ?? null;
      let voiceMs: number | null = null;
      // A refusal of the account that is still remembered: the voice is not asked for again yet.
      const refused = Boolean(voice && target.speak) && this.voiceIsRefused();
      if (refused) console.warn(`[content] preview ${target.planKey} ${target.concept.id}: no voice: the voice provider refused the account a moment ago and is not asked again yet.`);
      const spoken: VoiceAdapter["kind"] | null =
        voice && target.speak && !refused
          ? await voice
              .synthesize({ text: spokenText(target.concept.voiceover, this.options.pronunciation), lang: target.speak.lang, signal: controller.signal, voice: target.speak.voice ?? null })
              .then((audio) => {
                this.voiceAnswered();
                writeFileSync(path.join(runtimeDir, `${name}.mp3`), audio);
                voiceMs = mp3DurationMs(audio);
                // A creator's stock voice is a placeholder, whatever the voice of the environment is.
                return target.speak?.voice ? ("placeholder" as const) : voice.kind;
              })
              .catch((error: unknown) => {
                this.voiceAnswered(error);
                console.warn(`[content] preview ${target.planKey} ${target.concept.id}: no voice: ${error instanceof Error ? error.message.slice(0, 200) : "the call failed"}`);
                return null;
              })
          : null;
      const seconds = clipSecondsFor(voiceMs, this.options.clipSeconds, this.options.maxClipSeconds ?? CLIP_MAX_SECONDS);
      // A voice that even the longest clip does not cover: the last frame is held for the rest.
      const holdTo = holdSecondsFor(voiceMs, seconds);

      // 3. The motion: submitted, then polled.
      // The cap counts from here: the scene has its own 8 s and the still its own 60 s.
      const submitted = Date.now();
      cap = setTimeout(() => controller.abort(), this.capMs);
      const job = await video.submit({ prompt: scene.motion, still, seconds, signal: controller.signal });
      console.log(
        `[content] preview ${target.planKey} ${target.concept.id}: submitted as ${job.requestId} after ${Date.now() - started} ms; the voice is ${voiceMs === null ? "absent" : `${(voiceMs / 1000).toFixed(2)} s`}, the clip is asked for at ${seconds} s${holdTo ? `, to be held to ${holdTo} s` : ""}`,
      );
      let shown: "queued" | "rendering" = "queued";
      if (!target.update({ ...NO_PREVIEW, status: "queued", kind: "video", clipKind: "faceless", posterUrl })) return;

      for (;;) {
        await new Promise<void>((resolve) => setTimeout(resolve, this.pollMs));
        if (controller.signal.aborted || Date.now() - submitted > this.capMs) return fail(`no clip within ${this.capMs} ms of submitting`);
        const state = await video.status(job, controller.signal);
        if (state === "failed") return fail("the video provider reported a failure");
        if (state === "rendering" && shown !== "rendering") {
          shown = "rendering";
          if (!target.update({ ...NO_PREVIEW, status: "rendering", kind: "video", clipKind: "faceless", posterUrl })) return;
        }
        if (state === "completed") break;
      }

      const raw = await video.download(job, controller.signal);
      clearTimeout(cap);
      const clip = this.options.transcode ? await this.options.transcode.slim(raw, { drift: false, holdTo }) : raw;
      writeFileSync(path.join(runtimeDir, `${name}.mp4`), clip);
      const ready: ContentPreview = {
        ...NO_PREVIEW,
        status: "ready",
        kind: "video",
        clipKind: "faceless",
        url: `${MEDIA_ROUTE}/${name}.mp4`,
        posterUrl,
        audioUrl: spoken ? `${MEDIA_ROUTE}/${name}.mp3` : null,
        voice: spoken,
      };
      const kept = target.update(ready);
      console.log(`[content] preview ${target.planKey} ${target.concept.id}: ready after ${Date.now() - started} ms, ${clip.length} bytes`);
      clearTimeout(cap);
      if (kept) await this.addBed(target, name, scene.action ?? "", ready, seconds);
    } catch (error) {
      fail(controller.signal.aborted ? "the still or the clip did not arrive in time" : error instanceof Error ? error.message.slice(0, 200) : "the job failed");
    } finally {
      if (cap) clearTimeout(cap);
    }
  }
  /**
   * The optional sound bed of a finished faceless clip: the ambience of the place and the sounds
   * of the action, made by a model that fetches the clip from this app's public media route. The
   * clip is already shown; a bed that fails or is late costs nothing.
   */
  private async addBed(target: PreviewTarget, name: string, action: string, ready: ContentPreview, seconds: number): Promise<void> {
    const { sound, publicBaseUrl, runtimeDir } = this.options;
    if (!sound || !publicBaseUrl) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.options.bedTimeoutMs ?? BED_TIMEOUT_MS);
    try {
      const bed = await sound.make({
        videoUrl: `${publicBaseUrl}${MEDIA_ROUTE}/${name}.mp4`,
        prompt: soundPrompt(target.context.world.place, action),
        seconds,
        signal: controller.signal,
      });
      // The provider returns the clip again with the bed as its sound; the page plays only its audio.
      writeFileSync(path.join(runtimeDir, `${name}-bed.mp4`), bed);
      target.update({ ...ready, bed: true, bedUrl: `${MEDIA_ROUTE}/${name}-bed.mp4` });
    } catch (error) {
      console.warn(`[content] preview ${target.planKey} ${target.concept.id}: no sound bed: ${error instanceof Error ? error.message.slice(0, 200) : "the step failed"}`);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * The voice of a talking clip, picked among its takes (take-pick.ts): three at a time, each
   * measured. Without the energy step, eight takes and the lowest cadence score of those that
   * pass; when none passes, eight more are made once, then the lowest score is used and the log
   * says so. With the energy step (take-energy.ts), sixteen takes up front and the liveliest
   * passing take under the bound. With a transcriber, the take about to be used is listened to
   * for the brand's name (take-heard.ts). Takes that fail to arrive are left out.
   */
  private async pickedTake(target: PreviewTarget, say: (seed: number) => Promise<Buffer>, text: string, measure: (mp3: Buffer) => TakeMeasure | null, count: number, signal: AbortSignal, step: NonNullable<PreviewRunnerOptions["takeEnergy"]> | null): Promise<Buffer> {
    const made: Array<{ seed: number; audio: Buffer; verdict: TakeVerdict | null }> = [];
    const all = [...TAKE_SEEDS, ...MORE_TAKE_SEEDS];
    const label = `[content] talking preview ${target.planKey} ${target.concept.id}`;
    for (const seeds of [all.slice(0, count), all.slice(count, 2 * count)]) {
      for (let i = 0; i < seeds.length; i += 3) {
        // A refusal of the account is the same for every seed: no more takes are asked for.
        let refusal: VoiceRefusedError | null = null;
        const batch = await Promise.all(seeds.slice(i, i + 3).map((seed) => say(seed).then((audio) => ({ seed, audio }), (error: unknown) => ((refusal = error instanceof VoiceRefusedError ? error : refusal), null))));
        if (refusal) throw refusal as VoiceRefusedError;
        for (const take of batch) {
          if (!take) continue;
          const measured = measure(take.audio);
          made.push({ ...take, verdict: measured ? judgeTake(measured, text) : null });
        }
      }
      if (made.some((take) => take.verdict?.passes)) break;
    }
    if (made.length === 0) throw new Error("No take of the voice arrived.");
    const verdicts = made.map((take) => take.verdict);
    const passed = made.filter((take) => take.verdict?.passes).length;

    // The energy of the takes that pass, one at a time so that other requests are served in between.
    const energies: Array<TakeEnergy | null> = made.map(() => null);
    if (step) {
      for (let i = 0; i < made.length; i += 1) {
        if (!made[i].verdict?.passes) continue;
        energies[i] = step.measure(made[i].audio);
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
      console.log(
        `${label}: takes ${made
          .map((take, i) => `${take.seed} ${take.verdict ? (take.verdict.passes ? `passes, score ${take.verdict.score}${energies[i] ? `, energy ${energies[i].energy}` : ", energy not measured"}` : `fails (${take.verdict.reasons.join(", ")})`) : "not measured"}`)
          .join("; ")}`,
      );
    }
    const pick = (left: ReadonlySet<number>) => (step ? pickTakeByEnergy(verdicts, energies, step.max ?? ENERGY_MAX, left) : pickTake(verdicts.map((verdict, i) => (left.has(i) ? null : verdict))));
    const first = Math.max(0, pick(new Set()));
    let at = first;

    // The brand's name, as a transcriber hears it in the take about to be used.
    const hears = this.options.hears ?? null;
    const names = hears ? namesInLines(target.concept.voiceover, [target.speak?.brand]) : [];
    let heard = "";
    if (hears && names.length > 0) {
      const misheard = new Set<number>();
      for (;;) {
        const transcript = await hears({ mp3: made[at].audio, lang: target.speak?.lang ?? "en", signal });
        if (transcript === null) {
          heard = "; the take could not be transcribed";
          break;
        }
        if (hearsNames(transcript, names)) {
          heard = `; a transcriber hears ${names.join(" and ")} in it${misheard.size > 0 ? ` and did not in the take${misheard.size > 1 ? "s" : ""} of seed ${[...misheard].map((i) => made[i].seed).join(", ")}` : ""}`;
          break;
        }
        misheard.add(at);
        const next = pick(misheard);
        if (misheard.size >= HEARD_TRIES || next < 0 || made[next].verdict?.passes !== made[first].verdict?.passes) {
          at = first;
          heard = `; a transcriber did not hear ${names.join(" and ")} in ${misheard.size} take${misheard.size > 1 ? "s" : ""} (seed ${[...misheard].map((i) => made[i].seed).join(", ")}), so the first pick is used`;
          break;
        }
        at = next;
      }
    }

    const chosen = made[at];
    const energy = energies[at];
    console.log(
      `${label}: voice take of seed ${chosen.seed} picked among ${made.length} (${passed} passed)${chosen.verdict ? `: pauses ${Math.round(chosen.verdict.pauseShare * 100)}% of the line, ${chosen.verdict.rate} syllables a second${chosen.verdict.passes ? "" : `; none passed, this one has ${chosen.verdict.reasons.join(", ")}`}` : "; not measured"}${energy ? `; energy ${energy.energy} (lift ${energy.lift}, punch ${energy.punch})` : ""}${heard}`,
    );
    const low = step?.low ?? ENERGY_LOW;
    if (step && energy && energy.energy < low) console.warn(`${label}: the voice take has energy ${energy.energy}, under ${low}: the liveliest take that passes is still on the flat side.`);
    return chosen.audio;
  }

  /**
   * The voice of a talking clip under the pause rule (take-pauses.ts). Takes are made one at a
   * time with the seeds of take-pick.ts, and the first without a stop inside a phrase, with
   * breaths of 0.30 s at most and a speaking rate in range, is used: nothing chooses between
   * passing takes, so no more are made than are needed (four in a round at most, and four more
   * once when none passes; then the take with the fewest findings). The pause at each sentence
   * end of the chosen take is then written to its set length. Where the sentence ends cannot be
   * placed with confidence (the provider's times and the audio disagree, a sentence end has no
   * silence, or, reading the audio alone, the take has a stop or an overlong breath that could
   * be a misplaced silence), the take's own pauses are left as they are.
   */
  private async pausedTake(target: PreviewTarget, say: (seed: number) => Promise<{ audio: Buffer; characters: CharTimes | null }>, text: string, count: number, signal: AbortSignal): Promise<Buffer> {
    const label = `[content] talking preview ${target.planKey} ${target.concept.id}`;
    const all = [...TAKE_SEEDS, ...MORE_TAKE_SEEDS];
    const round = Math.max(1, Math.min(8, Math.round(count)));
    type Made = { seed: number; audio: Buffer; pcm: Int16Array | null; byAudio: PauseReading | null; byTimes: PauseReading | null };
    const made: Made[] = [];
    // The provider's times are believed only where the audio places the sentence ends at the same silences; otherwise the audio alone judges the take.
    const reading = (take: Made) => (take.byTimes && agreedEnds(take.byAudio, take.byTimes) ? take.byTimes : take.byAudio);
    const hears = this.options.hears ?? null;
    const names = hears ? namesInLines(target.concept.voiceover, [target.speak?.brand]) : [];
    const misheard: number[] = [];
    let chosen: Made | null = null;
    let heard = "";
    search: for (const seeds of [all.slice(0, round), all.slice(round, 2 * round)]) {
      for (const seed of seeds) {
        // A refusal of the account is thrown on: the preview fails and says why. Any other failed take is left out.
        const take = await say(seed).catch((error: unknown) => {
          if (error instanceof VoiceRefusedError) throw error;
          return null;
        });
        if (!take) continue;
        const pcm = decodeTake(take.audio);
        const times = pcm && take.characters ? wordTimes(text, take.characters) : null;
        const entry: Made = { seed, audio: take.audio, pcm, byAudio: pcm ? readPauses(pcm, PAUSE_RATE, text, null) : null, byTimes: pcm && times ? readPauses(pcm, PAUSE_RATE, text, times) : null };
        made.push(entry);
        if (!reading(entry)?.passes) continue;
        // The brand's name, as a transcriber hears it in a take that passes (take-heard.ts).
        if (hears && names.length > 0 && misheard.length < HEARD_TRIES) {
          const transcript = await hears({ mp3: entry.audio, lang: target.speak?.lang ?? "ro", signal });
          if (transcript !== null && !hearsNames(transcript, names)) {
            misheard.push(seed);
            continue;
          }
          heard = transcript === null ? "; the take could not be transcribed" : `; a transcriber hears ${names.join(" and ")} in it`;
        }
        chosen = entry;
        break search;
      }
    }
    if (made.length === 0) throw new Error("No take of the voice arrived.");
    const passed = chosen !== null;
    if (!chosen) {
      // None passed and was heard right: a passing take the transcriber doubted, else the take with the fewest findings.
      const passing = made.find((take) => reading(take)?.passes);
      chosen = passing ?? made.reduce((least, take) => ((reading(take)?.reasons.length ?? 99) < (reading(least)?.reasons.length ?? 99) ? take : least));
    }
    if (misheard.length > 0) heard += `; a transcriber did not hear ${names.join(" and ")} in the take${misheard.length > 1 ? "s" : ""} of seed ${misheard.join(", ")}`;
    const read = reading(chosen);
    console.log(
      `${label}: takes ${made.map((take) => `${take.seed} ${reading(take) ? (reading(take)?.passes ? "passes" : `fails (${reading(take)?.reasons.join("; ")})`) : "not read"}`).join("; ")}`,
    );

    // R3: the pause at each sentence end, written to its set length.
    let audio = chosen.audio;
    let written = "its own pauses are kept";
    const alone = chosen.byTimes === null;
    const sure = !alone || (read !== null && read.stops.length === 0 && !read.reasons.some((reason) => / s at the (comma|clause break) /.test(reason)));
    const ends = sure ? agreedEnds(chosen.byAudio, chosen.byTimes) : null;
    if (chosen.pcm && ends && ends.length > 0) {
      const encoded = encodeTake(rewritePauses(chosen.pcm, PAUSE_RATE, ends.map((end) => ({ ...(end.silence as { start: number; end: number }), target: end.target }))));
      if (encoded) {
        audio = encoded;
        written = `pauses set: ${ends.map((end) => `after "${end.after}" ${end.was.toFixed(2)} s to ${end.target.toFixed(2)} s`).join(", ")}`;
      }
    } else if (read && read.ends.length === 0) {
      written = "one sentence, no pause to set";
    } else if (chosen.byAudio && chosen.byTimes && sure) {
      written = "its own pauses are kept: the provider's times and the audio place the sentence ends differently, or one has no silence";
    }
    console.log(
      `${label}: voice take of seed ${chosen.seed} used among ${made.length}${passed ? "" : `; none passed, this one has ${read ? read.reasons.join("; ") : "not been read"}`}${read ? `: ${read.rate} syllables a second while speaking, breaths ${read.breaths.map((breath) => `${breath.seconds.toFixed(2)} s after "${breath.after}"`).join(", ") || "none"}` : ""}; sentence ends placed by ${alone ? "the audio alone" : "the provider's times and the audio"}; ${written}${heard}`,
    );
    return audio;
  }

  /**
   * A talking preview: the spoken lines first, then the still of the person holding the product,
   * then the talking-video model. Without the voice there is no clip, so a failed voice fails
   * the job before anything else is made; a refusal of the account is said on the page.
   */
  private async runTalk(target: PreviewTarget): Promise<void> {
    const { ai, runtimeDir } = this.options;
    const image = this.options.image as ImageAdapter;
    const talk = this.options.talk as TalkAdapter;
    const voice = this.talkVoice as VoiceAdapter;
    const started = Date.now();
    const controller = new AbortController();
    let cap: ReturnType<typeof setTimeout> | undefined;
    const name = `${target.planKey.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 40)}-${target.concept.id}-${nanoid(8).replace(/[^A-Za-z0-9]/g, "x")}`;
    // A portrait made on demand is of a fictional person: the only kind that is ever made.
    const state = { ...NO_PREVIEW, kind: "video" as const, clipKind: "talking" as const, face: target.face?.kind ?? ("fictional" as const) };
    const step = (what: string, since: number) => console.log(`[content] talking preview ${target.planKey} ${target.concept.id}: ${what} in ${Date.now() - since} ms`);
    // start() promised the text model's breaker a call; a job that fails before the scene gives it back.
    let promised = true;
    const fail = (why: string, failure?: ContentPreview["failure"]) => {
      if (promised) ai.releaseCall();
      promised = false;
      console.warn(`[content] talking preview ${target.planKey} ${target.concept.id}: failed after ${Date.now() - started} ms: ${why}`);
      target.update({ ...state, status: "failed", ...(failure ? { failure } : {}) });
    };
    const within = async <T>(ms: number, work: () => Promise<T>): Promise<T> => {
      const timer = setTimeout(() => controller.abort(), ms);
      try {
        return await work();
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      // 0. The spoken lines, first: without the voice there is no talking clip, so nothing else
      // is made (no portrait, no still) when the voice provider refuses the account, and the
      // failed preview says so. Stored where the media route serves them: a model of the `url`
      // kind fetches them from there.
      let at = Date.now();
      const lang = target.speak?.lang ?? "en";
      // The pause rule is measured for Romanian; another language keeps the picker it had.
      const pauses = lang === "ro" ? (this.options.takePauses ?? null) : null;
      const text = talkSpokenText(target.concept.voiceover, this.options.pronunciation, { lang, brand: target.speak?.brand, ...(pauses ? { breaths: true } : {}) });
      const say = (seed?: number) => voice.synthesize({ text, lang, signal: controller.signal, voice: target.speak?.voice ?? null, ...(seed === undefined ? {} : { seed }) });
      const measure = this.options.takes ?? null;
      // The energy step is for the voice of the environment only: its bounds are numbers of that one
      // voice. A creator's stock voice measures on another scale (eight takes each of two of them on
      // 12 Dec: 3.4 to 10.4), so there the take is picked by its cadence, as without the step.
      const energy = target.speak?.voice ? null : (this.options.takeEnergy ?? null);
      // Eight takes; all sixteen up front when their energy is measured too, unless the count is set.
      const count = Math.max(1, Math.min(TAKE_SEEDS.length + MORE_TAKE_SEEDS.length, Math.round(this.options.takeCount ?? (energy ? TAKE_SEEDS.length + MORE_TAKE_SEEDS.length : TAKE_SEEDS.length))));
      // The picker never costs the preview: when it cannot give a take, one plain take is made, as before.
      const input = (seed?: number) => ({ text, lang, signal: controller.signal, voice: target.speak?.voice ?? null, ...(seed === undefined ? {} : { seed }) });
      const sayTimed = async (seed: number): Promise<{ audio: Buffer; characters: CharTimes | null }> => {
        if (pauses?.timed && voice.synthesizeTimed && !this.timedFailed) {
          try {
            return await voice.synthesizeTimed(input(seed));
          } catch (error) {
            if (error instanceof VoiceRefusedError || controller.signal.aborted) throw error;
            // The endpoint with the character times did not answer as expected: it is not asked again, and the audio alone is read.
            this.timedFailed = true;
            console.warn(`[content] talking preview ${target.planKey} ${target.concept.id}: no take with character times (${error instanceof Error ? error.message.slice(0, 120) : "the call failed"}); plain takes from here on.`);
          }
        }
        return { audio: await say(seed), characters: null };
      };
      const take = await within(TALK_VOICE_TIMEOUT_MS, () =>
        pauses && count > 0
          ? this.pausedTake(target, sayTimed, text, this.options.takeCount ?? PAUSE_TAKES, controller.signal).catch((error: unknown) => {
              if (error instanceof VoiceRefusedError) throw error;
              console.warn(`[content] talking preview ${target.planKey} ${target.concept.id}: the pause rule gave nothing (${error instanceof Error ? error.message.slice(0, 120) : "it failed"}); one take is made instead.`);
              return say();
            })
          : measure && count > 1
          ? this.pickedTake(target, say, text, measure, count, controller.signal, energy).catch((error: unknown) => {
              if (error instanceof VoiceRefusedError) throw error;
              console.warn(`[content] talking preview ${target.planKey} ${target.concept.id}: the take picker gave nothing (${error instanceof Error ? error.message.slice(0, 120) : "it failed"}); one take is made instead.`);
              return say();
            })
          : say(),
      );
      // The talking clip is as long as its audio: the take's own trailing silence is cut and half
      // a second is added, so the loop does not cut the last word (talk-clip.ts does the same for
      // the saved clips). Needs ffmpeg; without it the take is sent as it came.
      const audio = this.options.transcode ? await this.options.transcode.padVoice(take, TALK_PAD_SECONDS) : take;
      this.voiceAnswered();
      step("voice", at);
      mkdirSync(runtimeDir, { recursive: true });
      writeFileSync(path.join(runtimeDir, `${name}.mp3`), audio);
      const audioUrl = this.options.publicBaseUrl ? `${this.options.publicBaseUrl}${MEDIA_ROUTE}/${name}.mp3` : null;

      // 1. The face: the creator's reference, or a portrait made now and kept (a fictional creator
      // of the roster who had none). The plan stays `queued` while it is made.
      at = Date.now();
      const face = target.face ?? (await within(PORTRAIT_TIMEOUT_MS, () => (target.makeFace as NonNullable<PreviewTarget["makeFace"]>)(controller.signal)));
      if (!target.face) step("portrait", at);

      // 2. The scene. The outcome was promised to the breaker by start().
      at = Date.now();
      promised = false;
      const scene = await describeTalk(ai, target.concept, target.context, face.subject);
      step("scene", at);
      console.log(`[content] talking preview ${target.planKey} ${target.concept.id}: still: ${scene.still}\n[content] talking preview ${target.planKey} ${target.concept.id}: motion: ${scene.motion}`);

      // 3. The still: the face reference first, the product photo second, as the prompt names them.
      const references: ImageReference[] = [{ image: face.image, type: face.type, name: `person.${face.file.split(".").pop()}` }];
      if (target.productReference) references.push({ image: target.productReference, type: "image/jpeg", name: "product.jpg" });
      at = Date.now();
      const still = await within(TALK_STILL_TIMEOUT_MS, () => image.generate({ prompt: scene.still, references, size: TALK_STILL_SIZE, signal: controller.signal }));
      step("still", at);
      mkdirSync(runtimeDir, { recursive: true });
      writeFileSync(path.join(runtimeDir, `${name}.jpg`), still);
      const posterUrl = `${MEDIA_ROUTE}/${name}.jpg`;

      // 4. The talking clip: submitted, then polled. The cap counts from here.
      const submitted = Date.now();
      cap = setTimeout(() => controller.abort(), this.capMs);
      // The motion is worded for the length of this voice: a short clip has room for one gesture, not two.
      const voiceSeconds = (mp3DurationMs(audio) ?? 0) / 1000;
      const motion = talkMotion(target.context.product, face.subject, { seconds: voiceSeconds > 0 ? voiceSeconds : undefined, place: target.context.world.place, style: this.options.talkMotion });
      void scene.motion;
      const job: VideoJob = await talk.submit({ prompt: motion, still, audio, audioUrl, signal: controller.signal });
      console.log(`[content] talking preview ${target.planKey} ${target.concept.id}: submitted as ${job.requestId} after ${Date.now() - started} ms`);
      let shown: "queued" | "rendering" = "queued";
      if (!target.update({ ...state, status: "queued", posterUrl })) return;

      for (;;) {
        await new Promise<void>((resolve) => setTimeout(resolve, this.pollMs));
        if (controller.signal.aborted || Date.now() - submitted > this.capMs) return fail(`no clip within ${this.capMs} ms of submitting`);
        const now = await talk.status(job, controller.signal);
        if (now === "failed") return fail("the video provider reported a failure");
        if (now === "rendering" && shown !== "rendering") {
          shown = "rendering";
          if (!target.update({ ...state, status: "rendering", posterUrl })) return;
        }
        if (now === "completed") break;
      }

      const raw = await talk.download(job, controller.signal);
      clearTimeout(cap);
      step("clip (submit to download)", submitted);
      // A frame that never moves reads as generated: the drift of the saved clips, when ffmpeg is here.
      at = Date.now();
      const clip = this.options.transcode ? await this.options.transcode.slim(raw, { drift: true }) : raw;
      if (this.options.transcode) step("lighter file with drift", at);
      writeFileSync(path.join(runtimeDir, `${name}.mp4`), clip);
      // The voice is inside the clip: no separate audio is offered.
      target.update({ ...state, status: "ready", url: `${MEDIA_ROUTE}/${name}.mp4`, posterUrl, voice: target.speak?.voice ? "placeholder" : voice.kind });
      console.log(`[content] talking preview ${target.planKey} ${target.concept.id}: ready after ${Date.now() - started} ms, ${clip.length} bytes`);
    } catch (error) {
      this.voiceAnswered(error);
      if (error instanceof VoiceRefusedError) fail(error.message.slice(0, 200), "voice_unavailable");
      else fail(controller.signal.aborted ? "the portrait, the still, the voice or the clip did not arrive in time" : error instanceof Error ? error.message.slice(0, 200) : "the job failed");
    } finally {
      if (cap) clearTimeout(cap);
    }
  }
}
