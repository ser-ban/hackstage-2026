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

export type VoiceKind = "cloned" | "placeholder";

export interface VoiceAdapter {
  /** Cloned from a sample the creator gave, or a stock placeholder. Decides the label on the page. */
  readonly kind: VoiceKind;
  /** The lines as one mp3. `text` has already been through the pronunciation table. */
  synthesize(input: { text: string; lang: "ro" | "en"; signal: AbortSignal }): Promise<Buffer>;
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

export function createElevenLabsVoiceAdapter(options: {
  apiKey: string;
  voiceId: string;
  model: string;
  kind: VoiceKind;
  /** Passed through as `voice_settings`. */
  settings?: Record<string, unknown> | null;
  /** Put in square brackets before the text, for models that read style tags. */
  styleTag?: string | null;
  baseURL?: string;
}): VoiceAdapter {
  const base = (options.baseURL ?? "https://api.elevenlabs.io").replace(/\/+$/, "");
  return {
    kind: options.kind,
    async synthesize({ text, lang, signal }) {
      const tag = options.styleTag?.trim().replace(/^\[|\]$/g, "");
      const res = await fetch(`${base}/v1/text-to-speech/${encodeURIComponent(options.voiceId)}?output_format=mp3_44100_128`, {
        method: "POST",
        signal,
        headers: { "xi-api-key": options.apiKey, "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({
          text: tag ? `[${tag}] ${text}` : text,
          model_id: options.model,
          language_code: lang,
          ...(options.settings ? { voice_settings: options.settings } : {}),
        }),
      });
      if (!res.ok) throw new Error(`The voice provider answered ${res.status}. ${(await res.text()).slice(0, 200)}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length < 500) throw new Error("The voice provider returned no audio.");
      return bytes;
    },
  };
}

/** The voice adapter this environment can build, or null: then no voice is made. */
export function voiceAdapterFromEnv(env: Record<string, string | undefined>, kind: "faceless" | "talking" = "faceless"): VoiceAdapter | null {
  // A talking clip has a face on screen, so its voice is tuned for likeness: its own model and
  // settings (ELEVENLABS_MODEL_TALK, ELEVENLABS_VOICE_SETTINGS_TALK, each falling back to the
  // variable without the suffix) and never a style tag.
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
    baseURL: env.ELEVENLABS_BASE_URL || undefined,
  });
}
