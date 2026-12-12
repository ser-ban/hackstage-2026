// One take of the voice is a lottery ticket: the same request gives very different phrasing from
// seed to seed. So the voice of a talking clip is asked for eight times, each take is measured,
// and one is picked (docs/15-content-addon.md section 21; the limits are set against the take
// the lead approved by ear and the ones he turned down). Measuring needs ffmpeg; a runtime
// without it makes one take, as before.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { sentencesOf } from "./spoken-line";
import { syllablesOf } from "./syllables";
import { ffmpegAvailable } from "./transcode";

/** The seeds of the eight takes, and of the eight more that are made once when none passes. */
export const TAKE_SEEDS = [47, 11, 12, 7, 3, 21, 33, 58] as const;
export const MORE_TAKE_SEEDS = [5, 9, 14, 17, 23, 29, 41, 64] as const;

export const TAKE_LIMITS = { longestPause: 0.45, pauseShare: 0.14, shortChunk: 0.9, shortRun: 2, rateMin: 5.5, rateMax: 6.8, chunkMin: 0.08 } as const;

export interface TakeMeasure {
  /** The stretches of speech between two silences, in seconds. */
  chunks: Array<{ start: number; end: number }>;
  /** The silences between them. */
  pauses: number[];
}

/** The chunks and pauses of a take from its silences (start, end) and its whole length. */
export function measureFromSilences(silences: ReadonlyArray<readonly [number, number]>, total: number): TakeMeasure {
  const edges = [0];
  for (const [start, end] of silences) edges.push(Math.max(0, start), Math.min(total, end));
  edges.push(total);
  const chunks: TakeMeasure["chunks"] = [];
  for (let i = 0; i + 1 < edges.length; i += 2) {
    if (edges[i + 1] - edges[i] >= TAKE_LIMITS.chunkMin) chunks.push({ start: edges[i], end: edges[i + 1] });
  }
  const pauses = chunks.slice(1).map((chunk, i) => chunk.start - chunks[i].end);
  return { chunks, pauses };
}

/** What ffmpeg's silencedetect says of a take (-35 dB, 0.12 s), or null: no ffmpeg, or not a take it can read. */
export function measureTake(mp3: Buffer): TakeMeasure | null {
  if (!ffmpegAvailable()) return null;
  const dir = mkdtempSync(path.join(os.tmpdir(), "take-"));
  try {
    const file = path.join(dir, "take.mp3");
    writeFileSync(file, mp3);
    const out = spawnSync("ffmpeg", ["-v", "info", "-i", file, "-vn", "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-"], { encoding: "utf8", timeout: 15_000 }).stderr ?? "";
    const length = /Duration: (\d+):(\d+):([\d.]+)/.exec(out);
    if (!length) return null;
    const total = Number(length[1]) * 3600 + Number(length[2]) * 60 + Number(length[3]);
    const starts = [...out.matchAll(/silence_start: (-?[\d.]+)/g)].map((match) => Math.max(0, Number(match[1])));
    const ends = [...out.matchAll(/silence_end: ([\d.]+)/g)].map((match) => Number(match[1]));
    const measure = measureFromSilences(starts.map((start, i) => [start, ends[i] ?? total] as const), total);
    return measure.chunks.length > 0 ? measure : null;
  } catch {
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export interface TakeVerdict {
  passes: boolean;
  /** Why it does not pass. */
  reasons: string[];
  /** Lower is better. */
  score: number;
  pauseShare: number;
  /** Syllables of the text over the voiced span. */
  rate: number;
}

/** The five checks of a take against the text it was made from, and its score. */
export function judgeTake(measure: TakeMeasure, text: string): TakeVerdict {
  const sentences = sentencesOf(text.split(/\n+/)).length;
  const commas = (text.match(/,/g) ?? []).length;
  const span = measure.chunks[measure.chunks.length - 1].end - measure.chunks[0].start;
  const pauseTotal = measure.pauses.reduce((sum, pause) => sum + pause, 0);
  const longest = measure.pauses.reduce((max, pause) => Math.max(max, pause), 0);
  const pauseShare = span > 0 ? pauseTotal / span : 1;
  const rate = span > 0 ? syllablesOf(text) / span : 0;
  let run = 0;
  let shortRun = 0;
  for (const chunk of measure.chunks) {
    run = chunk.end - chunk.start < TAKE_LIMITS.shortChunk ? run + 1 : 0;
    shortRun = Math.max(shortRun, run);
  }
  const reasons: string[] = [];
  if (longest > TAKE_LIMITS.longestPause) reasons.push(`longest pause ${longest.toFixed(2)} s`);
  if (pauseShare > TAKE_LIMITS.pauseShare) reasons.push(`pauses are ${Math.round(pauseShare * 100)}% of the line`);
  if (shortRun > TAKE_LIMITS.shortRun) reasons.push(`${shortRun} short stretches in a row`);
  if (measure.chunks.length > sentences + commas) reasons.push(`${measure.chunks.length} stretches for ${sentences} sentences and ${commas} commas`);
  if (rate < TAKE_LIMITS.rateMin || rate > TAKE_LIMITS.rateMax) reasons.push(`${rate.toFixed(2)} syllables a second`);
  const score = 10 * pauseShare + 10 * Math.max(0, longest - 0.27) + 0.5 * Math.abs(rate - 6) + 0.5 * Math.max(0, measure.chunks.length - sentences - 1);
  return { passes: reasons.length === 0, reasons, score: Math.round(score * 1000) / 1000, pauseShare: Math.round(pauseShare * 1000) / 1000, rate: Math.round(rate * 100) / 100 };
}

/** The take to use: the lowest score among those that pass, else the lowest score of all. -1 for no takes. */
export function pickTake(verdicts: ReadonlyArray<TakeVerdict | null>): number {
  let best = -1;
  for (let i = 0; i < verdicts.length; i += 1) {
    const verdict = verdicts[i];
    if (!verdict) continue;
    const current = best >= 0 ? (verdicts[best] as TakeVerdict) : null;
    if (!current || (verdict.passes && !current.passes) || (verdict.passes === current.passes && verdict.score < current.score)) best = i;
  }
  return best;
}
