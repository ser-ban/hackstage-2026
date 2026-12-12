// One timeline per clip. A faceless clip has two parts made by two models: the picture (a video
// model that is asked for a length) and the voice (as long as its words take). Made separately,
// the voice was longer than the picture: measured on 12 Dec, the three spoken lines of a plan
// took 6.5 to 7.3 s and the clip was 5 s, so the picture looped while the voice was still
// speaking. The rule that prevents it, in order:
//
//   1. the voice is made first and measured (captions.ts reads the mp3's own frames);
//   2. the video is asked for a length that covers it, with a short tail, inside what the model
//      offers (5 to 10 s);
//   3. a voice that is longer still (a model that returned a shorter clip, a text over the
//      budget) is covered by holding the last frame, with ffmpeg where the runtime has it;
//   4. the player keeps one clock for picture and sound whatever the files are (web, timeline.ts).
//
// The word budget of the spoken lines (guards.ts) keeps step 2 inside the model's range.

/** The voice ends this long before the clip does: a breath, so the loop does not cut the last word. */
export const CLIP_TAIL_SECONDS = 0.4;
/** The silence at the end of a talking clip's voice, after its own trailing silence is cut. */
export const TALK_PAD_SECONDS = 0.5;
/** What the image-to-video model offers, in whole seconds. */
export const CLIP_MIN_SECONDS = 5;
export const CLIP_MAX_SECONDS = 10;

/**
 * The length to ask the video model for, in whole seconds: enough for the voice and its tail,
 * never under `minimum` (the configured clip length), never over `maximum`. With no voice the
 * clip has the configured length.
 */
export function clipSecondsFor(voiceMs: number | null, minimum: number = CLIP_MIN_SECONDS, maximum: number = CLIP_MAX_SECONDS): number {
  const floor = Math.max(CLIP_MIN_SECONDS, Math.min(minimum, maximum));
  if (voiceMs === null || !(voiceMs > 0)) return floor;
  return Math.max(floor, Math.min(maximum, Math.ceil(voiceMs / 1000 + CLIP_TAIL_SECONDS)));
}

/**
 * How long the picture has to last so that it never restarts under the voice, in seconds, or null
 * when the clip already covers it. `clipSeconds` is the length the video model was asked for.
 */
export function holdSecondsFor(voiceMs: number | null, clipSeconds: number): number | null {
  if (voiceMs === null || !(voiceMs > 0)) return null;
  const needed = voiceMs / 1000 + CLIP_TAIL_SECONDS;
  return needed > clipSeconds + 0.05 ? Math.round(needed * 100) / 100 : null;
}
