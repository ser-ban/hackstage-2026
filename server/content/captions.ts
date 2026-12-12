// Caption cues of a preview clip (docs/15-content-addon.md, "Captions on preview clips"): the
// spoken lines cut into chunks of two to four words, each with the time it is on screen. The
// player draws them over the video; nothing is burned into a file.
//
// Where the times come from:
// - a saved clip: the `captions` section of data/media/manifest.json, keyed by the audio file.
//   server/content/align.ts fills it from the voice provider's forced alignment of the saved mp3
//   (the mp3 is read, never changed);
// - a live preview, or a saved clip with no entry: the chunks are spread over the length of the
//   mp3 in proportion to their letters;
// - a clip with no voice: one cue, the concept's first on-screen text, for the whole clip.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { CaptionCueSchema, type CaptionCue, type Concept, type ContentPreview } from "../../shared/contracts";

export const CHUNK_MAX_WORDS = 4;
/** A chunk stays this long after its last word, unless the next chunk starts sooner. */
export const CUE_HOLD_MS = 300;
/** The end of a cue that stays for the whole clip: longer than any clip. */
export const WHOLE_CLIP_END_MS = 600_000;

const splitWords = (text: string): string[] => text.trim().split(/\s+/).filter(Boolean);
const endsPhrase = (word: string): boolean => /[,;:.!?…]["”’)]?$/u.test(word);

/** n words in the fewest groups of at most four, as even as possible: 5 is 3 + 2, 9 is 3 + 3 + 3. */
function evenGroups(words: string[]): string[][] {
  const groups = Math.ceil(words.length / CHUNK_MAX_WORDS);
  const out: string[][] = [];
  let at = 0;
  for (let i = 0; i < groups; i += 1) {
    const size = Math.ceil((words.length - at) / (groups - i));
    out.push(words.slice(at, at + size));
    at += size;
  }
  return out;
}

/**
 * One spoken line as chunks of two to four words. A chunk never crosses a comma or a full stop
 * when both sides have at least two words; a single word joins its neighbour. Only a line of one
 * word gives a chunk of one word.
 */
export function chunkLine(line: string): string[] {
  const words = splitWords(line);
  // 1. Phrases: cut after a word that ends with punctuation.
  const phrases: string[][] = [];
  let current: string[] = [];
  for (const word of words) {
    current.push(word);
    if (endsPhrase(word)) {
      phrases.push(current);
      current = [];
    }
  }
  if (current.length > 0) phrases.push(current);
  // 2. A phrase of one word joins the phrase after it, or the one before it at the end of the line.
  const joined: string[][] = [];
  for (let i = 0; i < phrases.length; i += 1) {
    const phrase = phrases[i] as string[];
    const next = phrases[i + 1];
    if (phrase.length === 1 && next) {
      phrases[i + 1] = [...phrase, ...next];
    } else if (phrase.length === 1 && joined.length > 0) {
      (joined[joined.length - 1] as string[]).push(...phrase);
    } else {
      joined.push(phrase);
    }
  }
  // 3. Each phrase in even groups of at most four words.
  return joined.flatMap(evenGroups).map((group) => group.join(" "));
}

/** The chunks of all spoken lines, in order. A chunk never crosses from one line into the next. */
export function captionChunks(lines: readonly string[]): string[] {
  return lines.flatMap((line) => chunkLine(line));
}

const weight = (chunk: string): number => Math.max(1, chunk.replace(/\s+/g, "").length);

/**
 * The fallback timing: the chunks one after another over the window, each for a share of it in
 * proportion to its length in characters. The window is the audio without leading and trailing
 * silence when that is known, else the whole audio.
 */
export function proportionalCues(chunks: readonly string[], window: { startMs: number; endMs: number }): CaptionCue[] {
  const startMs = Math.max(0, Math.round(window.startMs));
  const span = Math.max(chunks.length, Math.round(window.endMs) - startMs);
  const total = chunks.reduce((sum, chunk) => sum + weight(chunk), 0);
  let done = 0;
  return chunks.map((text) => {
    const from = startMs + Math.round((span * done) / total);
    done += weight(text);
    return { text, startMs: from, endMs: startMs + Math.round((span * done) / total) };
  });
}

/** A word of the audio and when it is spoken, in seconds, as the forced alignment returns it. */
export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

/**
 * Cues from word timestamps. `words` are the spoken words in order (whitespace entries are
 * ignored) and must be as many as the words of the chunks; otherwise null, and the caller falls
 * back. A cue starts with its first word and ends 300 ms after its last, or when the next starts.
 */
export function cuesFromWords(chunks: readonly string[], words: readonly TimedWord[]): CaptionCue[] | null {
  const spoken = words.filter((word) => word.text.trim() !== "");
  const sizes = chunks.map((chunk) => splitWords(chunk).length);
  if (spoken.length === 0 || sizes.reduce((sum, size) => sum + size, 0) !== spoken.length) return null;
  const spans: { text: string; startMs: number; lastMs: number }[] = [];
  let at = 0;
  chunks.forEach((text, i) => {
    const size = sizes[i] as number;
    const first = spoken[at] as TimedWord;
    const last = spoken[at + size - 1] as TimedWord;
    spans.push({ text, startMs: Math.round(first.start * 1000), lastMs: Math.round(last.end * 1000) });
    at += size;
  });
  return spans.map((span, i) => {
    const next = spans[i + 1];
    const endMs = Math.max(span.startMs + 1, next ? Math.min(next.startMs, span.lastMs + CUE_HOLD_MS) : span.lastMs + CUE_HOLD_MS);
    return { text: span.text, startMs: span.startMs, endMs };
  });
}

/** A clip with no speech: the concept's first on-screen text, for the whole clip. */
export function titleCues(concept: Pick<Concept, "onScreenText">): CaptionCue[] {
  const text = concept.onScreenText[0]?.trim();
  return text ? [{ text, startMs: 0, endMs: WHOLE_CLIP_END_MS }] : [];
}

const BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const SAMPLE_RATES = [44100, 48000, 32000, 0];

/**
 * The length of an mp3 in milliseconds, read from its frame headers (MPEG 1, 2 and 2.5, layer 3).
 * The deployed server has no audio tool, so this is how a live preview's audio is measured. Null
 * when the bytes are not an mp3 this can read.
 */
export function mp3DurationMs(bytes: Uint8Array): number | null {
  let at = 0;
  // An ID3v2 tag at the start: ten bytes of header, then a size in four 7-bit bytes.
  if (bytes.length > 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    at = 10 + (((bytes[6] as number) & 0x7f) << 21) + (((bytes[7] as number) & 0x7f) << 14) + (((bytes[8] as number) & 0x7f) << 7) + ((bytes[9] as number) & 0x7f);
  }
  let seconds = 0;
  let frames = 0;
  while (at + 4 <= bytes.length) {
    const b1 = bytes[at + 1] as number;
    const b2 = bytes[at + 2] as number;
    if (bytes[at] !== 0xff || (b1 & 0xe0) !== 0xe0) {
      at += 1;
      continue;
    }
    const version = (b1 >> 3) & 0x03; // 3: MPEG 1, 2: MPEG 2, 0: MPEG 2.5
    const layer = (b1 >> 1) & 0x03; // 1: layer 3
    const bitrate = ((version === 3 ? BITRATES_V1_L3 : BITRATES_V2_L3)[(b2 >> 4) & 0x0f] as number) * 1000;
    const baseRate = SAMPLE_RATES[(b2 >> 2) & 0x03] as number;
    if (version === 1 || layer !== 1 || bitrate === 0 || baseRate === 0) {
      at += 1;
      continue;
    }
    const sampleRate = version === 3 ? baseRate : version === 2 ? baseRate / 2 : baseRate / 4;
    const samples = version === 3 ? 1152 : 576;
    const padding = (b2 >> 1) & 0x01;
    const length = Math.floor(((samples / 8) * bitrate) / sampleRate) + padding;
    if (length < 4) {
      at += 1;
      continue;
    }
    seconds += samples / sampleRate;
    frames += 1;
    at += length;
  }
  return frames > 0 ? Math.round(seconds * 1000) : null;
}

/** The `captions` section of data/media/manifest.json: the cues of a saved clip, keyed by its audio file. */
export const SavedCaptionsSchema = z.record(
  z.object({
    /** Where the times came from. */
    source: z.enum(["forced_alignment", "proportional"]),
    madeAt: z.string(),
    cues: z.array(CaptionCueSchema).min(1),
  }),
);
export type SavedCaptions = z.infer<typeof SavedCaptionsSchema>;

const sameText = (cues: readonly CaptionCue[], chunks: readonly string[]): boolean =>
  cues.length === chunks.length && cues.every((cue, i) => cue.text === chunks[i]);

/**
 * The cues of a finished preview. Reads the saved cues once at boot; measures a live mp3 once per
 * file. Saved cues answer only for the lines they were made from: when the concept's spoken lines
 * have changed, the proportional timing takes over.
 */
export class CaptionSource {
  private readonly saved: SavedCaptions = {};
  private readonly measured = new Map<string, number | null>();
  private readonly folders: string[];

  /** `mediaDir`: data/media, or null for none. `runtimeDirs`: where live clips and their audio are written. */
  constructor(mediaDir: string | null, runtimeDirs: readonly string[] = []) {
    this.folders = [mediaDir, ...runtimeDirs].filter((dir): dir is string => Boolean(dir));
    const file = mediaDir ? path.join(mediaDir, "manifest.json") : "";
    if (!file || !existsSync(file)) return;
    try {
      const manifest = z.object({ captions: SavedCaptionsSchema.default({}) }).parse(JSON.parse(readFileSync(file, "utf8")));
      Object.assign(this.saved, manifest.captions);
    } catch (error) {
      console.warn("[content] the captions in data/media/manifest.json could not be read: timings fall back to proportional.", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  get size(): number {
    return Object.keys(this.saved).length;
  }

  private durationMs(audioFile: string): number | null {
    for (const dir of this.folders) {
      const file = path.join(dir, audioFile);
      if (this.measured.has(file)) return this.measured.get(file) ?? null;
      if (!existsSync(file)) continue;
      let duration: number | null = null;
      try {
        duration = mp3DurationMs(readFileSync(file));
      } catch {
        duration = null;
      }
      this.measured.set(file, duration);
      return duration;
    }
    return null;
  }

  /** Undefined until the clip is ready. The audio of a clip is the file of the same name with `.mp3`. */
  cuesFor(preview: ContentPreview, concept: Pick<Concept, "voiceover" | "onScreenText"> | undefined): CaptionCue[] | undefined {
    if (preview.status !== "ready" || !preview.url || !concept) return undefined;
    const name = /([A-Za-z0-9_-]+)\.mp4$/.exec(preview.url)?.[1];
    const chunks = captionChunks(concept.voiceover);
    if (preview.voice && name && chunks.length > 0) {
      const audio = `${name}.mp3`;
      const saved = this.saved[audio];
      if (saved && sameText(saved.cues, chunks)) return saved.cues;
      const duration = this.durationMs(audio);
      if (duration !== null) return proportionalCues(chunks, { startMs: 0, endMs: duration });
    }
    return titleCues(concept);
  }

  /** The preview as it is sent: with its cues once the clip is ready. */
  attach(preview: ContentPreview, concept: Pick<Concept, "voiceover" | "onScreenText"> | undefined): ContentPreview {
    const captions = this.cuesFor(preview, concept);
    return captions ? { ...preview, captions } : preview;
  }
}
