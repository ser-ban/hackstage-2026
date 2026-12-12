// What ffmpeg does to a live clip once it is downloaded, when the runtime has ffmpeg. A clip as
// the provider returns it is heavy (measured on staging: 24.9 MB for a 5 s studio clip, 12.8 MB
// for a 6.8 s talking clip), which is a slow first play on venue wifi. With ffmpeg the clip is
// encoded again (H.264, CRF 26, the sound kept, the index at the front of the file so it plays
// before it is fully loaded), and a talking clip gets the light camera drift of drift.ts.
//
// Everything here is behind one check: a runtime without ffmpeg answers `null` for the
// transcoder and behaves exactly as before. A transcode that fails or runs out of time costs
// nothing either: the clip is kept as it was downloaded.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { driftFilter } from "./drift";

export interface ClipTranscoder {
  /** The clip made lighter, and with the camera drift when `drift` is set. Never throws: on any failure the input comes back. */
  slim(clip: Buffer, options: { drift: boolean; holdTo?: number | null }): Promise<Buffer>;
  /**
   * The voice of a talking clip as the clip is made from it: its trailing silence cut, then
   * `seconds` of silence added, so the clip does not stop on the last word and is no longer than
   * it has to be. Never throws.
   */
  padVoice(mp3: Buffer, seconds: number): Promise<Buffer>;
}

const TRANSCODE_TIMEOUT_MS = 90_000;
const CRF = "26";

let found: boolean | null = null;
/** True when `ffmpeg` and `ffprobe` can be run here. Asked once per process. */
export function ffmpegAvailable(): boolean {
  if (found === null) {
    try {
      found = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0 && spawnSync("ffprobe", ["-version"], { stdio: "ignore" }).status === 0;
    } catch {
      found = false;
    }
  }
  return found;
}

/** The arguments of the encode: lighter, sound kept, playable from the first bytes. */
export function transcodeArgs(input: string, output: string, size: { width: number; height: number } | null, holdSeconds = 0): string[] {
  // The drift is baked in at the clip's own size, so the frame keeps its dimensions. A clip that
  // is shorter than its voice holds its last frame for the rest (clip-timing.ts).
  const filters = [...(size ? [driftFilter(size.width, size.height)] : []), ...(holdSeconds > 0 ? [`tpad=stop_mode=clone:stop_duration=${holdSeconds.toFixed(2)}`] : [])];
  return [
    "-y",
    "-v",
    "error",
    "-i",
    input,
    ...(filters.length > 0 ? ["-vf", filters.join(",")] : []),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    CRF,
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    output,
  ];
}

function sizeOf(file: string): { width: number; height: number } | null {
  const out = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout ?? "";
  const [width, height] = out.trim().split(",").map(Number);
  return Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 ? { width, height } : null;
}

function secondsOf(file: string): number | null {
  const out = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout ?? "";
  const seconds = Number(out.trim());
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

/** Runs ffmpeg and says whether it ended well within the time. */
function run(args: string[], timeoutMs: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const child = spawn("ffmpeg", args, { stdio: "ignore" });
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.on("error", () => resolve(false));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
  });
}

/** The transcoder of this runtime, or null when it has no ffmpeg: then live clips are served as they were downloaded. */
export function clipTranscoder(timeoutMs = TRANSCODE_TIMEOUT_MS): ClipTranscoder | null {
  if (!ffmpegAvailable()) return null;
  return {
    async slim(clip, { drift, holdTo }) {
      const dir = mkdtempSync(path.join(os.tmpdir(), "clip-"));
      const [input, output] = [path.join(dir, "in.mp4"), path.join(dir, "out.mp4")];
      try {
        writeFileSync(input, clip);
        // Without a readable size there is no drift; the clip is still made lighter.
        const size = drift ? sizeOf(input) : null;
        // The picture is held on its last frame when the voice is longer than the clip.
        const length = holdTo ? secondsOf(input) : null;
        const hold = holdTo && length !== null && holdTo > length + 0.05 ? holdTo - length : 0;
        if (!(await run(transcodeArgs(input, output, size, hold), timeoutMs))) return clip;
        const slim = readFileSync(output);
        // A result that is empty, or no lighter and unchanged in what it shows, is not worth the swap.
        return slim.length === 0 || (!size && hold === 0 && slim.length >= clip.length) ? clip : slim;
      } catch {
        return clip;
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
    async padVoice(mp3, seconds) {
      const dir = mkdtempSync(path.join(os.tmpdir(), "voice-"));
      const [input, output] = [path.join(dir, "in.mp3"), path.join(dir, "out.mp3")];
      try {
        writeFileSync(input, mp3);
        const ok = await run(["-y", "-v", "error", "-i", input, "-af", `areverse,silenceremove=start_periods=1:start_silence=0.1:start_threshold=-40dB,areverse,apad=pad_dur=${seconds.toFixed(2)}`, "-c:a", "libmp3lame", "-b:a", "128k", output], Math.min(timeoutMs, 20_000));
        const padded = ok ? readFileSync(output) : mp3;
        return padded.length > 0 ? padded : mp3;
      } catch {
        return mp3;
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}
