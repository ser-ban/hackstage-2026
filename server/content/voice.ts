// The spoken lines of a preview, as audio. Off unless ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID and
// ELEVENLABS_MODEL are all set. The audio is the concept's `voiceover` lines, synthesised once per
// preview and stored beside the clip as mp3. It follows the same opt-in switch as the clip and is
// never made on the studio screen.
//
// The text on the card is never changed. Only the text sent to the voice model goes through the
// pronunciation table of data/pronunciation.json: a word in capitals is read letter by letter, so
// it is sent in title case. Loanwords are not respelled; they sound right as written.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { fetchWithRetry } from "./preview-adapters";
import { sentencesForVoice } from "./spoken-line";
import type { CharTimes } from "./take-pauses";

export type VoiceKind = "cloned" | "placeholder";

export interface VoiceAdapter {
  /** Cloned from a sample the creator gave, or a stock placeholder. Decides the label on the page. */
  readonly kind: VoiceKind;
  /**
   * The lines as one mp3. `text` has already been through the pronunciation table. `seed` makes
   * a take repeatable: takes differ a lot between seeds, so a saved run records the one it used.
   */
  synthesize(input: { text: string; lang: "ro" | "en"; signal: AbortSignal; seed?: number; voice?: CreatorVoice | null }): Promise<Buffer>;
  /**
   * The same take with the time of every character of the text, where the provider gives it
   * (take-pauses.ts places the pauses with it). `characters` is null when the answer carries no
   * times this code can read: the audio is still the take. An adapter may not have it at all.
   */
  synthesizeTimed?(input: { text: string; lang: "ro" | "en"; signal: AbortSignal; seed?: number; voice?: CreatorVoice | null }): Promise<{ audio: Buffer; characters: CharTimes | null }>;
}

/**
 * The stock voice of one creator (data/voices.json), for one call: it speaks in place of the
 * voice of the environment, and the result is a placeholder voice, never a clone. `delivery` is
 * the creator's two or three words on how the lines are said; it reaches only a model that reads
 * style tags.
 */
export interface CreatorVoice {
  id: string;
  delivery?: string;
}

export const PronunciationSchema = z.object({
  note: z.string().optional(),
  /** Whole phrases written one way and spoken another. */
  entries: z.array(z.object({ written: z.string().min(1), spoken: z.string().min(1) })),
  /** Capitalised words that are meant to be read letter by letter. */
  acronyms: z.array(z.string()).default([]),
});
export type Pronunciation = z.infer<typeof PronunciationSchema>;

export const NO_PRONUNCIATION: Pronunciation = { entries: [], acronyms: [] };

export function loadPronunciation(dataDir: string | null): Pronunciation {
  const file = dataDir ? path.join(dataDir, "pronunciation.json") : "";
  if (!file || !existsSync(file)) return NO_PRONUNCIATION;
  try {
    return PronunciationSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    console.warn("[content] data/pronunciation.json could not be read: the text is sent as written.", error instanceof Error ? error.message.slice(0, 200) : error);
    return NO_PRONUNCIATION;
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const titleCase = (word: string) => word.charAt(0) + word.slice(1).toLocaleLowerCase("ro");

/**
 * The text as the voice model gets it: the table's phrases first, then the general rule (a word of
 * three or more capital letters that is not a listed acronym is sent in title case).
 */
export function spokenText(lines: string[], table: Pronunciation = NO_PRONUNCIATION): string {
  let text = lines.map((line) => line.trim()).filter(Boolean).join(" ");
  for (const entry of table.entries) {
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(entry.written)}(?![\\p{L}\\p{N}])`, "gu"), entry.spoken);
  }
  const acronyms = new Set(table.acronyms.map((word) => word.toUpperCase()));
  return text.replace(/(?<![\p{L}\p{N}])\p{Lu}{3,}(?![\p{L}\p{N}])/gu, (word) => (acronyms.has(word) ? word : titleCase(word)));
}

/**
 * The text of a talking clip as the voice model gets it (the recipe the lead chose by ear on
 * 12 Dec): the pronunciation table as always, then each sentence in its own paragraph, and the
 * first sentence ends with a full stop. With "!" the pitch rises at the end of the first line and
 * the hand-off to the next line sounds rushed. Later sentences keep their "!".
 */
export function talkSpokenText(lines: string[], table: Pronunciation = NO_PRONUNCIATION, options: { lang?: "ro" | "en"; brand?: string; breaths?: boolean } = {}): string {
  const written = (spokenText(lines, table).match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? []).map((sentence) => sentence.trim()).filter(Boolean);
  // A comma that would make the voice stop and start is taken out of what is sent (spoken-line.ts):
  // every comma of the opening sentence, and any that leaves a fragment. Measured for Romanian only.
  // `breaths`: the pause rule is on (take-pauses.ts), under which a breath at a comma is allowed, so a long opening keeps one.
  const sentences = options.lang ? sentencesForVoice(written, options.lang, spokenText([options.brand ?? ""], table), options.breaths ?? false) : written;
  if (sentences[0]) sentences[0] = sentences[0].replace(/!+$/, ".");
  return sentences.join("\n\n");
}

/**
 * What the voice model is told came before the lines of a talking clip. It is never spoken; it
 * sets the energy of the take. One short, plain greeting per language.
 */
export const TALK_PREVIOUS_TEXT: Record<"ro" | "en", string> = {
  ro: "Salut, ce faceți?! Azi am ceva foarte tare pentru voi, nu vă vine să credeți!",
  en: "Hi, how are you all?! Today I have something really good for you, you won't believe it!",
};

/**
 * The provider will not make a voice for this account right now, whatever the text: its credits
 * are used up, or the key is not accepted. Another try a moment later gets the same answer, so
 * the runner remembers it for a few minutes (preview-runner.ts) and a talking preview says so.
 */
export class VoiceRefusedError extends Error {
  constructor(
    readonly reason: "quota" | "authorisation",
    message: string,
  ) {
    super(message);
    this.name = "VoiceRefusedError";
  }
}

/**
 * Reads a refusal of the voice provider. The quota answer as it came on 13 Dec at 00:30:
 * `{"detail":{"type":"invalid_request","code":"quota_exceeded","message":"This request exceeds
 * your quota of ...","status":"quota_exceeded","request_id":"..."}}`. Its HTTP status was not
 * recorded, so the body decides: `code` or `status` of `quota_exceeded` under any refusing
 * status. A 401 or a 403 with another body is the key or its permissions. Null: not a refusal
 * of the account (a bad voice id, a busy moment, a server error).
 */
export function voiceRefusal(status: number, body: string): VoiceRefusedError["reason"] | null {
  if (status < 400) return null;
  let detail: { code?: unknown; status?: unknown } = {};
  try {
    const parsed = JSON.parse(body) as { detail?: unknown };
    if (parsed.detail && typeof parsed.detail === "object") detail = parsed.detail as { code?: unknown; status?: unknown };
  } catch {
    // Not JSON: the HTTP status alone decides.
  }
  if (detail.code === "quota_exceeded" || detail.status === "quota_exceeded") return "quota";
  return status === 401 || status === 403 ? "authorisation" : null;
}

export function createElevenLabsVoiceAdapter(options: {
  apiKey: string;
  voiceId: string;
  model: string;
  kind: VoiceKind;
  /** Passed through as `voice_settings`. */
  settings?: Record<string, unknown> | null;
  /** Put in square brackets before the text, for models that read style tags. */
  styleTag?: string | null;
  /** Sent as `previous_text`, by language: never spoken, it sets the energy of the take. */
  previousText?: Partial<Record<"ro" | "en", string>> | null;
  /** The seed of every take, unless a call brings its own. Absent: the provider picks one. */
  seed?: number | null;
  baseURL?: string;
  retryWaitMs?: { busy: number; other: number };
}): VoiceAdapter {
  const base = (options.baseURL ?? "https://api.elevenlabs.io").replace(/\/+$/, "");
  /** One request for a take: `timed` asks the endpoint that returns the audio as JSON with the character times. */
  const ask = async ({ text, lang, signal, seed, voice }: Parameters<VoiceAdapter["synthesize"]>[0], timed: boolean): Promise<Response> => {
    const previous = options.previousText?.[lang];
    const takeSeed = seed ?? options.seed ?? null;
    // A creator's own delivery replaces the general tag, only where the model reads tags at all.
    const ownTag = options.styleTag && voice?.delivery ? `${voice.delivery}, talking to a phone camera` : options.styleTag;
    const tag = ownTag?.trim().replace(/^\[|\]$/g, "");
    const body = JSON.stringify({
      text: tag ? `[${tag}] ${text}` : text,
      model_id: options.model,
      language_code: lang,
      ...(options.settings ? { voice_settings: options.settings } : {}),
      ...(previous ? { previous_text: previous } : {}),
      ...(takeSeed !== null ? { seed: takeSeed } : {}),
    });
    // The provider limits calls at the same moment (429): one more try after a short wait.
    const res = await fetchWithRetry(
      () =>
        fetch(`${base}/v1/text-to-speech/${encodeURIComponent(voice?.id ?? options.voiceId)}${timed ? "/with-timestamps" : ""}?output_format=mp3_44100_128`, {
          method: "POST",
          signal,
          headers: { "xi-api-key": options.apiKey, "content-type": "application/json", accept: timed ? "application/json" : "audio/mpeg" },
          body,
        }),
      signal,
      options.retryWaitMs,
    );
    if (!res.ok) {
      const answer = (await res.text()).slice(0, 400);
      const refusal = voiceRefusal(res.status, answer);
      if (refusal) throw new VoiceRefusedError(refusal, `The voice provider refused the request (${res.status}, ${refusal}). ${answer.slice(0, 200)}`);
      throw new Error(`The voice provider answered ${res.status}. ${answer.slice(0, 200)}`);
    }
    return res;
  };
  return {
    kind: options.kind,
    async synthesize(input) {
      const res = await ask(input, false);
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length < 500) throw new Error("The voice provider returned no audio.");
      return bytes;
    },
    // NOT YET CALLED AGAINST THE PROVIDER: the account had no credits on 13 Dec. The shape read
    // here is the one its reference documents for this endpoint (`audio_base64`, and `alignment`
    // with `characters`, `character_start_times_seconds`, `character_end_times_seconds`),
    // written from memory of that page. So nothing is trusted: an answer without audio is an
    // error like any other, and times that are missing or malformed come back as null, which
    // makes the caller read the audio alone.
    async synthesizeTimed(input) {
      const res = await ask(input, true);
      const body = (await res.json()) as { audio_base64?: unknown; alignment?: unknown };
      const audio = typeof body.audio_base64 === "string" ? Buffer.from(body.audio_base64, "base64") : Buffer.alloc(0);
      if (audio.length < 500) throw new Error("The voice provider returned no audio with its character times.");
      return { audio, characters: charTimesOf(body.alignment) };
    },
  };
}

/** The character times of a timed take as the provider's reference documents them, or null when they are not there in that form. */
export function charTimesOf(alignment: unknown): CharTimes | null {
  if (!alignment || typeof alignment !== "object") return null;
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment as Record<string, unknown>;
  if (!Array.isArray(characters) || !Array.isArray(starts) || !Array.isArray(ends)) return null;
  if (characters.length === 0 || starts.length !== characters.length || ends.length !== characters.length) return null;
  if (!characters.every((char) => typeof char === "string") || ![...starts, ...ends].every((time) => typeof time === "number" && Number.isFinite(time) && time >= 0)) return null;
  return { characters: characters as string[], starts: starts as number[], ends: ends as number[] };
}

/** The voice adapter this environment can build, or null: then no voice is made. */
export function voiceAdapterFromEnv(env: Record<string, string | undefined>, kind: "faceless" | "talking" = "faceless"): VoiceAdapter | null {
  // A talking clip has a face on screen, so its voice is tuned for likeness: its own model and
  // settings (ELEVENLABS_MODEL_TALK, ELEVENLABS_VOICE_SETTINGS_TALK, each falling back to the
  // variable without the suffix), never a style tag, the greeting of TALK_PREVIOUS_TEXT before
  // the lines, and a seed when ELEVENLABS_SEED_TALK names one.
  const talking = kind === "talking";
  const model = (talking && env.ELEVENLABS_MODEL_TALK) || env.ELEVENLABS_MODEL;
  const rawSettings = (talking && env.ELEVENLABS_VOICE_SETTINGS_TALK) || env.ELEVENLABS_VOICE_SETTINGS;
  if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_VOICE_ID || !model) return null;
  let settings: Record<string, unknown> | null = null;
  if (rawSettings) {
    try {
      const parsed: unknown = JSON.parse(rawSettings);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) settings = parsed as Record<string, unknown>;
      else console.warn("[content] ELEVENLABS_VOICE_SETTINGS is not a JSON object: ignored.");
    } catch {
      console.warn("[content] ELEVENLABS_VOICE_SETTINGS is not valid JSON: ignored.");
    }
  }
  return createElevenLabsVoiceAdapter({
    apiKey: env.ELEVENLABS_API_KEY,
    voiceId: env.ELEVENLABS_VOICE_ID,
    model,
    // A cloned voice is claimed only when the environment says so.
    kind: env.ELEVENLABS_VOICE_CLONED === "true" || env.ELEVENLABS_VOICE_CLONED === "1" ? "cloned" : "placeholder",
    settings,
    styleTag: talking ? null : env.ELEVENLABS_STYLE_TAG || null,
    previousText: talking ? TALK_PREVIOUS_TEXT : null,
    seed: talking && /^\d{1,10}$/.test(env.ELEVENLABS_SEED_TALK ?? "") ? Number(env.ELEVENLABS_SEED_TALK) : null,
    baseURL: env.ELEVENLABS_BASE_URL || undefined,
  });
}
