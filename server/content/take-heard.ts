// A slip the cadence and the energy of a take do not see: the voice says a name wrongly ("zemeu"
// for "Zmeu" was heard on 12 Dec). Where a transcriber is configured, the take that is about to
// be used is transcribed, and when the brand's name is in the written lines but not in what the
// transcriber heard, the next take is tried (docs/15-content-addon.md section 23). The name has
// to come back letter for letter, capitals, diacritics and spaces aside: the known slip is one
// letter away. A transcriber can also spell a made-up name its own way; that costs three calls
// and no more, since after three takes that were not heard right the first pick is used.
import { fetchWithRetry } from "./preview-adapters";

/** What the transcriber wrote for a take, or null when it could not be asked. */
export type Transcriber = (input: { mp3: Buffer; lang: "ro" | "en"; signal: AbortSignal }) => Promise<string | null>;

/** How many takes are transcribed for one clip at most. */
export const HEARD_TRIES = 3;

const letters = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLocaleLowerCase("ro");

/** The names that are in the written lines: only these can be listened for. */
export function namesInLines(lines: readonly string[], names: ReadonlyArray<string | null | undefined>): string[] {
  const written = letters(lines.join(" "));
  return names.filter((name): name is string => typeof name === "string" && letters(name).length >= 3 && written.includes(letters(name)));
}

/** True when every name is in the transcript, letter for letter. */
export function hearsNames(transcript: string, names: readonly string[]): boolean {
  const heard = letters(transcript);
  return names.every((name) => heard.includes(letters(name)));
}

/**
 * The transcriber this environment can build, or null: then no take is transcribed. It needs
 * the voice provider's key and ELEVENLABS_HEAR_MODEL, the name of its speech-to-text model.
 */
export function transcriberFromEnv(env: Record<string, string | undefined>, options: { baseURL?: string; retryWaitMs?: { busy: number; other: number } } = {}): Transcriber | null {
  const apiKey = env.ELEVENLABS_API_KEY;
  const model = env.ELEVENLABS_HEAR_MODEL?.trim();
  if (!apiKey || !model) return null;
  const base = (options.baseURL ?? "https://api.elevenlabs.io").replace(/\/+$/, "");
  return async ({ mp3, lang, signal }) => {
    try {
      const send = () => {
        const form = new FormData();
        form.set("model_id", model);
        form.set("language_code", lang);
        form.set("tag_audio_events", "false");
        form.set("timestamps_granularity", "none");
        form.set("file", new Blob([new Uint8Array(mp3)], { type: "audio/mpeg" }), "take.mp3");
        return fetch(`${base}/v1/speech-to-text`, { method: "POST", signal, headers: { "xi-api-key": apiKey }, body: form });
      };
      const res = await fetchWithRetry(send, signal, options.retryWaitMs);
      if (!res.ok) return null;
      const body = (await res.json()) as { text?: unknown };
      return typeof body.text === "string" && body.text.trim() !== "" ? body.text : null;
    } catch {
      return null;
    }
  };
}
