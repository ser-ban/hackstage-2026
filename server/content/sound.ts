// The sound bed of a faceless clip: the ambience of the place and the one or two sounds the
// action makes, generated for the finished clip by a video-to-audio model on fal's queue. An
// optional step: FAL_SOUND_ENDPOINT and FAL_KEY, and a public address the model can fetch the
// clip from. No music and no speech are asked for; the voice stays its own track.
//
// A live preview plays the bed quietly as a second audio track. A saved clip has the bed mixed
// under the voice in one file (add-bed.ts, with ffmpeg). No model id and no key is written here.
import { falQueue } from "./preview-adapters";

export interface SoundAdapter {
  /** The bed for one clip, as the provider returns it: an mp4 whose audio track is the bed. */
  make(input: { videoUrl: string; prompt: string; seconds: number; signal: AbortSignal }): Promise<Buffer>;
}

export const SOUND_NEVER = "music, speech, voice, singing";
const POLL_MS = 2_000;

/** The first words of a place of world.ts: "a band rehearsal room", without its list of objects. */
function placeName(place: string): string {
  return place.split(":")[0].trim().replace(/^the place the beats name.*$/i, "the room");
}

/**
 * What the sound model is asked for: the quiet ambience of the place, then the sounds of the
 * action. `action` is the English description of what the hands do in the clip (the scene's
 * motion, which the text model wrote from the concept's beats, or a person's words for a saved
 * clip). Names never reach it: the scene description has already removed them.
 */
export function soundPrompt(place: string, action: string): string {
  const sounds = action.replace(/\s+/g, " ").trim().replace(/[.;]+$/, "");
  return `quiet ambience of ${placeName(place)}${sounds ? `, the sounds of this action: ${sounds}` : ""}. No music, no speech.`.slice(0, 600);
}

export function createFalSoundAdapter(options: { apiKey: string; endpoint: string; baseURL?: string; pollMs?: number }): SoundAdapter {
  const queue = falQueue(options);
  return {
    async make({ videoUrl, prompt, seconds, signal }) {
      const job = await queue.submit({ video_url: videoUrl, prompt, negative_prompt: SOUND_NEVER, duration: seconds, num_steps: 25, cfg_strength: 4.5 }, signal);
      for (;;) {
        await new Promise<void>((resolve) => setTimeout(resolve, options.pollMs ?? POLL_MS));
        if (signal.aborted) throw new Error("The sound bed did not arrive in time.");
        const state = await queue.status(job, signal);
        if (state === "failed") throw new Error("The sound provider reported a failure.");
        if (state === "completed") return queue.download(job, signal);
      }
    },
  };
}

/** The sound adapter this environment can build, or null: then no bed is made. */
export function soundAdapterFromEnv(env: Record<string, string | undefined>): SoundAdapter | null {
  return env.FAL_KEY && env.FAL_SOUND_ENDPOINT ? createFalSoundAdapter({ apiKey: env.FAL_KEY, endpoint: env.FAL_SOUND_ENDPOINT, baseURL: env.FAL_QUEUE_URL || undefined }) : null;
}
