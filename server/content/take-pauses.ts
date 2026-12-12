// Pauses where a person breathes (docs/15-content-addon.md section 24; the third round of the
// voice study, 13 Dec). The checks of take-pick.ts count how much silence a take has, and so they
// pick the take with the least of it: on the lead's talking proof the picker chose 0.15 s after
// a question, and he heard it at once ("after the question theres no pause, doesnt feel like a
// question"). This rule asks where the silences are instead:
//
//   R1  no stop inside a phrase: a silence after a word with no punctuation that is not followed
//       by a clause word fails the take;
//   R2  a silence at a comma, or before a clause word, is a breath of 0.30 s at most;
//   R3  every sentence end gets a pause of a set length, written into the audio by the code:
//       0.35 s, 0.55 s after a question, 0.50 s before a last sentence that turns to the viewer;
//   R4  the rate while speaking (pauses left out) is 6.2 to 7.6 syllables a second;
//   R5  no more than two stretches of speech under 0.9 s in a row (kept from take-pick.ts).
//
// NOT CONFIRMED BY EAR: every length of R3, the limit of R2 and the upper bound of R4. They are
// the study's reading of what lively voices do; the lead has heard none of them yet. They are
// in PAUSE_RULE, in one place, to be moved when he has.
//
// Measured for Romanian and one cloned voice. Off unless ELEVENLABS_TALK_PAUSES says otherwise.
import { spawnSync } from "node:child_process";
import { syllablesOf } from "./syllables";
import { ffmpegAvailable } from "./transcode";

/** The takes are read and rewritten as mono samples at this rate. */
export const PAUSE_RATE = 44100;

export const PAUSE_RULE = {
  /** What counts as a silence for the rule: this long, this quiet (ffmpeg's silencedetect at -35 dB, 0.12 s). */
  minSilence: 0.12,
  noiseDb: -35,
  /** R2. Unconfirmed; the approved take has 0.18 s at its comma. */
  breathMax: 0.3,
  /** R4. The lower bound is from "a little flat" (5.87); the upper is unconfirmed. */
  rateMin: 6.2,
  rateMax: 7.6,
  /** R5. */
  shortChunk: 0.9,
  shortRun: 2,
  /** R3: the pause the code writes at a sentence end, in seconds. All three unconfirmed by ear. */
  sentence: 0.35,
  question: 0.55,
  turn: 0.5,
  /** Where the audio is cut: inside a silence of this kind (-40 dB, 0.06 s), found within `reach` of the sentence end. */
  cutNoiseDb: -40,
  cutMinSilence: 0.06,
  reach: 0.15,
  /** The last 8 ms before a written pause fade out. */
  fade: 0.008,
} as const;

/** A silence before one of these is a breath between clauses, not a stop inside a phrase (the study's list). */
export const CLAUSE_WORDS: ReadonlySet<string> = new Set(["și", "dar", "iar", "însă", "sau", "ori", "că", "care", "când", "dacă", "deși", "fiindcă", "pentru", "ca"]);

export interface Silence {
  start: number;
  end: number;
}

/** Where a written word is in the audio, in seconds. */
export interface WordTime {
  start: number;
  end: number;
}

/** The time of every character of the text as the voice provider reports it with a take. */
export interface CharTimes {
  characters: string[];
  starts: number[];
  ends: number[];
}

/** The stretches of at least `min` seconds in which every sample is quieter than `db`, as ffmpeg's silencedetect finds them. */
export function silencesIn(pcm: Int16Array, rate: number, db: number, min: number): Silence[] {
  const limit = 32768 * 10 ** (db / 20);
  const least = Math.max(1, Math.round(min * rate));
  const found: Silence[] = [];
  let from = -1;
  for (let i = 0; i <= pcm.length; i += 1) {
    const quiet = i < pcm.length && Math.abs(pcm[i]) <= limit;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      if (i - from >= least) found.push({ start: from / rate, end: i / rate });
      from = -1;
    }
  }
  return found;
}

export interface WrittenToken {
  text: string;
  /** Syllables of the text up to and including this word. */
  through: number;
  /** Its closing punctuation, or null. */
  mark: string | null;
  sentenceEnd: boolean;
  /** The next word is a clause word. */
  clauseNext: boolean;
}

const bare = (word: string) => word.toLocaleLowerCase("ro").replace(/[^\p{L}\p{N}]/gu, "");

/** The words of the text as it is sent to the voice, each with what may follow it. */
export function writtenTokens(text: string): WrittenToken[] {
  const words = text.split(/\s+/).filter(Boolean);
  let through = 0;
  return words.map((word, i) => {
    through += syllablesOf(word);
    const last = word[word.length - 1];
    const mark = ".!?…,;:".includes(last) ? last : null;
    return { text: word, through, mark, sentenceEnd: mark !== null && ".!?…".includes(mark), clauseNext: i + 1 < words.length && CLAUSE_WORDS.has(bare(words[i + 1])) };
  });
}

/**
 * The time of each written word from the provider's character times, or null when the
 * characters do not spell the text word for word (then the audio alone is read).
 */
export function wordTimes(text: string, chars: CharTimes): WordTime[] | null {
  const count = chars.characters.length;
  if (count === 0 || chars.starts.length !== count || chars.ends.length !== count) return null;
  const words: Array<{ text: string } & WordTime> = [];
  let open: ({ text: string } & WordTime) | null = null;
  for (let i = 0; i < count; i += 1) {
    const char = chars.characters[i];
    const start = chars.starts[i];
    const end = chars.ends[i];
    if (typeof char !== "string" || !Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
    if (/^\s*$/.test(char)) {
      open = null;
      continue;
    }
    if (open) {
      open.text += char;
      open.end = end;
    } else {
      open = { text: char, start, end };
      words.push(open);
    }
  }
  const written = text.split(/\s+/).filter(Boolean);
  if (words.length !== written.length || words.some((word, i) => word.text !== written[i])) return null;
  for (let i = 1; i < words.length; i += 1) if (words[i].start < words[i - 1].start) return null;
  return words.map(({ start, end }) => ({ start, end }));
}

const IMPERATIVES = new Set(["spune", "zi", "scrie", "încearcă", "lasă", "arată", "vino", "uite", "ascultă", "dă", "ia", "hai", "haide", "comentează", "apasă", "urmărește", "salvează", "trimite", "povestește", "alege", "ghici"]);
const NOT_VERBS = new Set(["toți", "mulți", "câți", "atâți", "frați", "puțini", "cuminți", "atenți"]);

/**
 * Does this sentence turn to the viewer: a question, or a call to act? A guess from its form:
 * it ends with "?", or it opens with a verb in the second person plural ("Spuneți-mi",
 * "Încercați") or one of a short list of singular imperatives. Unconfirmed, like the pause it gets.
 */
export function turnsToViewer(sentence: readonly string[]): boolean {
  if (sentence.length === 0) return false;
  if (sentence[sentence.length - 1].endsWith("?")) return true;
  const opening = sentence[0].toLocaleLowerCase("ro").replace(/^[^\p{L}]+/u, "").split("-")[0].replace(/[^\p{L}]/gu, "");
  return IMPERATIVES.has(opening) || (opening.length >= 4 && opening.endsWith("ți") && !NOT_VERBS.has(opening));
}

/**
 * Without word times: the word each silence follows, worked out from the audio and the text
 * alone. A silence is expected where the share of the speaking time before it equals the share
 * of the syllables before a word boundary. Speech is not that even, so the silences are placed
 * together, in order: each as near its expected boundary as it can be, a place where a person
 * may breathe (a sentence end, a comma, before a clause word) preferred to the middle of a
 * phrase, and a sentence end left without a silence counted against the placing, since a voice
 * almost always stops there.
 */
function placedBySyllables(tokens: readonly WrittenToken[], inner: readonly Silence[], first: number, speaking: number): number[] {
  const places = tokens.length - 1;
  if (inner.length === 0) return [];
  const syllables = tokens[tokens.length - 1].through;
  const expected: number[] = [];
  let before = 0;
  for (const silence of inner) {
    expected.push(((silence.start - first - before) / speaking) * syllables);
    before += silence.end - silence.start;
  }
  if (inner.length > places) return expected.map((spoken) => tokens.reduce((nearest, token, j) => (j < places && Math.abs(token.through - spoken) < Math.abs(tokens[nearest].through - spoken) ? j : nearest), 0));
  // What a placing costs, in syllables: how far each stretch of speech is from the syllables its
  // length would hold at the take's own pace, plus a little for a breath that is not at a
  // sentence end, more for a stop inside a phrase, and for a sentence end with no silence.
  // The three weights were set on 272 takes of the study that a transcriber had timed: with them
  // this placing names the same stops inside a phrase on 255 of them and measures the same pause
  // at 438 of 442 sentence ends.
  const INSIDE = 5;
  const BREATH = 0.3;
  const MISSED_END = 1.5;
  const pace = syllables / speaking;
  const stretch = (k: number) => (k === 0 ? inner[0].start - first : inner[k].start - inner[k - 1].end) * pace;
  const kind = (j: number) => (tokens[j].sentenceEnd ? 0 : tokens[j].mark !== null || tokens[j].clauseNext ? BREATH : INSIDE);
  // endsBefore[j]: sentence ends among the boundaries 0 .. j-1.
  const endsBefore = [0];
  for (let j = 0; j < places; j += 1) endsBefore.push(endsBefore[j] + (tokens[j].sentenceEnd ? 1 : 0));
  const best: number[][] = inner.map(() => new Array<number>(places).fill(Number.POSITIVE_INFINITY));
  const from: number[][] = inner.map(() => new Array<number>(places).fill(-1));
  for (let j = 0; j < places; j += 1) best[0][j] = Math.abs(tokens[j].through - stretch(0)) + kind(j) + MISSED_END * endsBefore[j];
  for (let k = 1; k < inner.length; k += 1) {
    for (let j = k; j < places; j += 1) {
      for (let i = k - 1; i < j; i += 1) {
        const total = best[k - 1][i] + Math.abs(tokens[j].through - tokens[i].through - stretch(k)) + kind(j) + MISSED_END * (endsBefore[j] - endsBefore[i + 1]);
        if (total < best[k][j]) {
          best[k][j] = total;
          from[k][j] = i;
        }
      }
    }
  }
  // The last stretch runs from the last silence to the end of the speech.
  const tail = (first + speaking + before - inner[inner.length - 1].end) * pace;
  let at = 0;
  let least = Number.POSITIVE_INFINITY;
  for (let j = 0; j < places; j += 1) {
    const total = best[inner.length - 1][j] + Math.abs(syllables - tokens[j].through - tail) + MISSED_END * (endsBefore[places] - endsBefore[j + 1]);
    if (total < least) {
      least = total;
      at = j;
    }
  }
  const gaps = new Array<number>(inner.length).fill(0);
  for (let k = inner.length - 1; k >= 0; k -= 1) {
    gaps[k] = at;
    at = from[k][at];
  }
  return gaps;
}

export interface SentenceEnd {
  /** The last word of the sentence. */
  after: string;
  token: number;
  /** The silence to rewrite, at the cut level, or null when none was found there. */
  silence: Silence | null;
  /** How long the take's own pause is there, in seconds, as the rule measures it; 0 for none. */
  was: number;
  /** The length it is set to. */
  target: number;
}

export interface PauseReading {
  passes: boolean;
  reasons: string[];
  /** Syllables a second while speaking. */
  rate: number;
  ends: SentenceEnd[];
  breaths: Array<{ after: string; seconds: number }>;
  stops: Array<{ after: string; seconds: number }>;
}

const hundredths = (value: number) => Math.round(value * 100) / 100;
const overlap = (a: Silence, from: number, to: number) => Math.min(a.end, to) - Math.max(a.start, from);

/**
 * A take read against the rule: which word each silence follows, whether the take passes R1,
 * R2, R4 and R5, and the silence at each sentence end with the length R3 sets it to. `times`
 * are the provider's word times; without them a silence is placed by the share of the take's
 * syllables spoken before it. Null: nothing to read (no speech, one word).
 */
export function readPauses(pcm: Int16Array, rate: number, text: string, times: readonly WordTime[] | null = null): PauseReading | null {
  const tokens = writtenTokens(text);
  if (tokens.length < 2 || pcm.length < rate / 2) return null;
  const total = pcm.length / rate;
  const quiet = silencesIn(pcm, rate, PAUSE_RULE.noiseDb, PAUSE_RULE.minSilence);
  const first = quiet.length > 0 && quiet[0].start <= 0.01 ? quiet[0].end : 0;
  const last = quiet.length > 0 && quiet[quiet.length - 1].end >= total - 0.01 ? quiet[quiet.length - 1].start : total;
  if (!(last - first > 0.3)) return null;
  const inner = quiet.filter((silence) => silence.start > first + 0.05 && silence.end < last - 0.05);
  const silent = inner.reduce((sum, silence) => sum + (silence.end - silence.start), 0);
  const speaking = last - first - silent;
  const syllables = tokens[tokens.length - 1].through;
  const usable = times && times.length === tokens.length ? times : null;

  // The word each silence follows.
  const gaps: number[] = usable
    ? inner.map((silence) => {
        const middle = (silence.start + silence.end) / 2;
        let at = 0;
        for (let i = 0; i < tokens.length; i += 1) if (usable[i].start < middle) at = i;
        return Math.min(at, tokens.length - 2);
      })
    : placedBySyllables(tokens, inner, first, speaking);

  const reasons: string[] = [];
  const breaths: PauseReading["breaths"] = [];
  const stops: PauseReading["stops"] = [];
  const atEnd = new Map<number, Silence>();
  inner.forEach((silence, k) => {
    const token = tokens[gaps[k]];
    const seconds = hundredths(silence.end - silence.start);
    if (token.sentenceEnd) {
      const held = atEnd.get(gaps[k]);
      if (!held || held.end - held.start < silence.end - silence.start) atEnd.set(gaps[k], silence);
    } else if (token.mark !== null || token.clauseNext) {
      breaths.push({ after: token.text, seconds });
      if (seconds > PAUSE_RULE.breathMax) reasons.push(`${seconds.toFixed(2)} s at the ${token.mark ? "comma" : "clause break"} after "${token.text}"`);
    } else {
      stops.push({ after: token.text, seconds });
    }
  });
  if (stops.length > 0) reasons.push(`stop inside a phrase after ${stops.map((stop) => `"${stop.after}" (${stop.seconds.toFixed(2)} s)`).join(", ")}`);
  const pace = syllables / speaking;
  if (pace < PAUSE_RULE.rateMin || pace > PAUSE_RULE.rateMax) reasons.push(`${pace.toFixed(2)} syllables a second while speaking`);
  const edges = [first, ...inner.flatMap((silence) => [silence.start, silence.end]), last];
  let run = 0;
  let shortRun = 0;
  for (let i = 0; i + 1 < edges.length; i += 2) {
    run = edges[i + 1] - edges[i] < PAUSE_RULE.shortChunk ? run + 1 : 0;
    shortRun = Math.max(shortRun, run);
  }
  if (shortRun > PAUSE_RULE.shortRun) reasons.push(`${shortRun} short stretches in a row`);

  // The silence to rewrite at each sentence end, at the level the audio is cut at, and its length.
  const cuts = silencesIn(pcm, rate, PAUSE_RULE.cutNoiseDb, PAUSE_RULE.cutMinSilence);
  const sentences: string[][] = [[]];
  for (const token of tokens) {
    sentences[sentences.length - 1].push(token.text);
    if (token.sentenceEnd) sentences.push([]);
  }
  if (sentences[sentences.length - 1].length === 0) sentences.pop();
  const ends: SentenceEnd[] = [];
  let sentence = 0;
  tokens.forEach((token, j) => {
    if (!token.sentenceEnd || j === tokens.length - 1) return;
    const window = usable ? { start: usable[j].end - PAUSE_RULE.reach, end: usable[j + 1].start + PAUSE_RULE.reach } : (atEnd.get(j) ?? null);
    let found: Silence | null = null;
    if (window) {
      for (const cut of cuts) {
        if (cut.start <= first || cut.end >= last) continue;
        if (overlap(cut, window.start, window.end) > 0 && (!found || cut.end - cut.start > found.end - found.start)) found = cut;
      }
    }
    const next = sentences[sentence + 1] ?? [];
    const target = token.mark === "?" ? PAUSE_RULE.question : sentence + 1 === sentences.length - 1 && turnsToViewer(next) ? PAUSE_RULE.turn : PAUSE_RULE.sentence;
    const own = atEnd.get(j);
    ends.push({ after: token.text, token: j, silence: found, was: own ? hundredths(own.end - own.start) : 0, target });
    if (!found) reasons.push(`no silence to set at the end of the sentence after "${token.text}"`);
    sentence += 1;
  });
  return { passes: reasons.length === 0, reasons, rate: hundredths(pace), ends, breaths, stops };
}

/**
 * The sentence-end silences of a take that may be rewritten: every end found, and, when both the
 * provider's times and the audio alone were read, found at the same place by both. Null: the
 * take's own pauses are left as they are.
 */
export function agreedEnds(byAudio: PauseReading | null, byTimes: PauseReading | null): SentenceEnd[] | null {
  const reading = byTimes ?? byAudio;
  if (!reading || reading.ends.some((end) => end.silence === null)) return null;
  if (byTimes && byAudio) {
    if (byAudio.ends.length !== byTimes.ends.length) return null;
    for (let i = 0; i < byTimes.ends.length; i += 1) {
      const a = byAudio.ends[i].silence;
      const b = byTimes.ends[i].silence as Silence;
      if (!a || overlap(a, b.start, b.end) <= 0) return null;
    }
  }
  return reading.ends;
}

/**
 * The samples with each of these silences replaced by digital silence of its target length. The
 * last 8 ms before each fade out; a generated take has true silence between phrases, so the cut
 * is clean. The head and the tail are left as they are; commas are left as spoken.
 */
export function rewritePauses(pcm: Int16Array, rate: number, edits: ReadonlyArray<{ start: number; end: number; target: number }>): Int16Array {
  const ordered = [...edits].sort((a, b) => a.start - b.start);
  const fade = Math.round(PAUSE_RULE.fade * rate);
  const pieces: Int16Array[] = [];
  let at = 0;
  for (const edit of ordered) {
    const from = Math.max(at, Math.min(pcm.length, Math.floor(edit.start * rate)));
    const to = Math.max(from, Math.min(pcm.length, Math.floor(edit.end * rate)));
    const piece = pcm.slice(at, from);
    const ramp = Math.min(fade, piece.length);
    for (let i = 0; i < ramp; i += 1) piece[piece.length - ramp + i] = Math.round(piece[piece.length - ramp + i] * (1 - (i + 1) / ramp));
    pieces.push(piece, new Int16Array(Math.round(edit.target * rate)));
    at = to;
  }
  pieces.push(pcm.slice(at));
  const out = new Int16Array(pieces.reduce((sum, piece) => sum + piece.length, 0));
  let offset = 0;
  for (const piece of pieces) {
    out.set(piece, offset);
    offset += piece.length;
  }
  return out;
}

/** A take as mono samples at PAUSE_RATE, or null: no ffmpeg, or not audio it can read. */
export function decodeTake(mp3: Buffer): Int16Array | null {
  if (!ffmpegAvailable()) return null;
  try {
    const run = spawnSync("ffmpeg", ["-v", "error", "-i", "pipe:0", "-vn", "-ac", "1", "-ar", String(PAUSE_RATE), "-f", "s16le", "-"], { input: mp3, maxBuffer: 1 << 28, timeout: 15_000 });
    if (run.status !== 0 || !run.stdout || run.stdout.length < 2000) return null;
    const raw = run.stdout;
    const pcm = new Int16Array(raw.length >> 1);
    for (let i = 0; i < pcm.length; i += 1) pcm[i] = raw.readInt16LE(i * 2);
    return pcm;
  } catch {
    return null;
  }
}

/** Samples back to an mp3 of the kind the voice provider sends (44.1 kHz, 128 kbit/s), or null. */
export function encodeTake(pcm: Int16Array): Buffer | null {
  if (!ffmpegAvailable()) return null;
  try {
    const raw = Buffer.alloc(pcm.length * 2);
    for (let i = 0; i < pcm.length; i += 1) raw.writeInt16LE(pcm[i], i * 2);
    const run = spawnSync("ffmpeg", ["-v", "error", "-f", "s16le", "-ar", String(PAUSE_RATE), "-ac", "1", "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "128k", "-f", "mp3", "-"], { input: raw, maxBuffer: 1 << 28, timeout: 15_000 });
    return run.status === 0 && run.stdout && run.stdout.length > 500 ? run.stdout : null;
  } catch {
    return null;
  }
}

export interface TakePauses {
  /** Ask the provider for the time of every character with the take; false: the audio alone is read. */
  timed: boolean;
}

/**
 * The pause rule of this environment, or null: then takes are picked as before.
 * ELEVENLABS_TALK_PAUSES=on switches it on, with the provider's character times and the audio
 * read together; =audio never asks for the times. Needs ffmpeg.
 */
export function takePausesFromEnv(env: Record<string, string | undefined>): TakePauses | null {
  const setting = env.ELEVENLABS_TALK_PAUSES?.trim().toLowerCase() ?? "";
  if (!/^(on|1|true|audio)$/.test(setting) || !ffmpegAvailable()) return null;
  return { timed: setting !== "audio" };
}
