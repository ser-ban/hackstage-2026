// How excited a spoken take is, in numbers (docs/15-content-addon.md section 23). Two takes of
// the same words that both pass the cadence checks of take-pick.ts can still differ in this: one
// keeps returning to a low resting pitch and jumps up and gets louder on the words it stresses,
// the other sits high and even. The cadence score does not see that, so it is measured here:
//
//   lift   semitones: the 90th centile of the pitch minus its median;
//   punch  dB: the 90th centile of the loudness minus its median;
//   energy lift + punch / 2,
//
// all over the frames in which a voice pitch is found. The constants are those of the study of
// 12 Dec and matter: the levels the lead called right (5.4 to 5.6) and flat (3.6 to 4.0) are
// numbers of this exact measure. It is to be trusted only among takes that pass the cadence
// checks; two slow takes he called flat measure 6.6 and 6.9.
import { spawnSync } from "node:child_process";
import { ffmpegAvailable } from "./transcode";

export interface TakeEnergy {
  energy: number;
  lift: number;
  punch: number;
}

const RATE = 16000;
const HOP = 160;
const FRAME = 640;
const PITCH_MIN_HZ = 75;
const PITCH_MAX_HZ = 400;
/** A frame is voiced when its best normalised autocorrelation is above this. */
const VOICED = 0.55;
/** Frames quieter than this (sum of squares) are not searched for a pitch. */
const QUIET = 1e-4;

/** A centile by linear interpolation between sorted values; NaN for none. */
function centile(values: readonly number[], at: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return Number.NaN;
  const k = ((sorted.length - 1) * at) / 100;
  const low = Math.floor(k);
  const high = Math.min(sorted.length - 1, low + 1);
  return sorted[low] + (sorted[high] - sorted[low]) * (k - low);
}

const semitones = (hz: number) => 12 * Math.log2(hz);
const rounded = (value: number) => Math.round(value * 100) / 100;

/** The energy of a take from its samples (mono, 16 kHz, -1 to 1), or null when no voice is found in it. */
export function energyOfPcm(samples: Float32Array): TakeEnergy | null {
  const frames = Math.floor((samples.length - FRAME) / HOP);
  if (frames <= 0) return null;
  const shortest = Math.floor(RATE / PITCH_MAX_HZ);
  const longest = Math.floor(RATE / PITCH_MIN_HZ);
  const pitch = new Float64Array(frames);
  const loudness = new Float64Array(frames);
  const correlation = new Float64Array(longest + 1);
  for (let k = 0; k < frames; k += 1) {
    const from = k * HOP;
    let mean = 0;
    for (let i = 0; i < FRAME; i += 1) mean += samples[from + i];
    mean /= FRAME;
    let power = 0;
    for (let i = 0; i < FRAME; i += 1) {
      const x = samples[from + i] - mean;
      power += x * x;
    }
    loudness[k] = 20 * Math.log10(Math.sqrt(power / FRAME) + 1e-6);
    if (power < QUIET) continue;
    let best = 0;
    let bestLag = 0;
    for (let lag = shortest - 1; lag <= longest; lag += 1) {
      let sum = 0;
      for (let i = 0; i + lag < FRAME; i += 1) sum += (samples[from + i] - mean) * (samples[from + i + lag] - mean);
      correlation[lag] = sum / power / (1 - lag / FRAME);
      if (lag >= shortest && lag < longest && correlation[lag] > best) {
        best = correlation[lag];
        bestLag = lag;
      }
    }
    if (best > VOICED) {
      // The peak between two lags: a parabola through it and its neighbours, moved by half a sample at most.
      const before = correlation[bestLag - 1];
      const after = correlation[bestLag + 1];
      const bend = before - 2 * correlation[bestLag] + after;
      const shift = bend < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (before - after)) / bend)) : 0;
      pitch[k] = RATE / (bestLag + shift);
    }
  }
  // Octave slips: a frame far above or below the usual pitch is not a voiced frame.
  const first = centile([...pitch].filter((hz) => hz > 0), 50);
  for (let k = 0; k < frames; k += 1) if (pitch[k] > 0 && (pitch[k] > 1.9 * first || pitch[k] < 0.55 * first)) pitch[k] = 0;
  const voiced: number[] = [];
  const voicedLoudness: number[] = [];
  for (let k = 0; k < frames; k += 1) {
    if (pitch[k] <= 0) continue;
    voiced.push(pitch[k]);
    voicedLoudness.push(loudness[k]);
  }
  if (voiced.length === 0) return null;
  const lift = centile(voiced.map(semitones), 90) - semitones(centile(voiced, 50));
  const punch = centile(voicedLoudness, 90) - centile(voicedLoudness, 50);
  if (!Number.isFinite(lift) || !Number.isFinite(punch)) return null;
  return { energy: rounded(lift + punch / 2), lift: rounded(lift), punch: rounded(punch) };
}

/** The energy of a take (an mp3), or null: no ffmpeg, not a take it can read, or no voice in it. */
export function energyOfTake(mp3: Buffer): TakeEnergy | null {
  if (!ffmpegAvailable()) return null;
  try {
    const decoded = spawnSync("ffmpeg", ["-v", "error", "-i", "pipe:0", "-vn", "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], { input: mp3, maxBuffer: 1 << 28, timeout: 15_000 });
    const raw = decoded.stdout;
    if (decoded.status !== 0 || !raw || raw.length < 2 * FRAME) return null;
    const samples = new Float32Array(raw.length >> 1);
    for (let i = 0; i < samples.length; i += 1) samples[i] = raw.readInt16LE(i * 2) / 32768;
    return energyOfPcm(samples);
  } catch {
    return null;
  }
}

/**
 * The energy step of this environment, or null: then a take is picked by its cadence alone.
 * ELEVENLABS_TALK_ENERGY=on switches it on; ELEVENLABS_TALK_ENERGY_MAX and
 * ELEVENLABS_TALK_ENERGY_LOW move the two bounds (take-pick.ts has the defaults). Needs ffmpeg.
 */
export function takeEnergyFromEnv(env: Record<string, string | undefined>): { measure: (mp3: Buffer) => TakeEnergy | null; max?: number; low?: number } | null {
  if (!/^(on|1|true)$/i.test(env.ELEVENLABS_TALK_ENERGY?.trim() ?? "") || !ffmpegAvailable()) return null;
  const bound = (raw: string | undefined) => (raw && /^\d{1,2}(\.\d{1,2})?$/.test(raw.trim()) ? Number(raw.trim()) : undefined);
  return { measure: energyOfTake, max: bound(env.ELEVENLABS_TALK_ENERGY_MAX), low: bound(env.ELEVENLABS_TALK_ENERGY_LOW) };
}
