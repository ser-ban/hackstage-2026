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
  slim(clip: Buffer, options: { drift: boolean }): Promise<Buffer>;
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
export function transcodeArgs(input: string, output: string, size: { width: number; height: number } | null): string[] {
  return [
    "-y",
    "-v",
    "error",
    "-i",
    input,
    // The drift is baked in at the clip's own size, so the frame keeps its dimensions.
    ...(size ? ["-vf", driftFilter(size.width, size.height)] : []),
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

/** The transcoder of this runtime, or null when it has no ffmpeg: then live clips are served as they were downloaded. */
export function clipTranscoder(timeoutMs = TRANSCODE_TIMEOUT_MS): ClipTranscoder | null {
  if (!ffmpegAvailable()) return null;
  return {
    async slim(clip, { drift }) {
      const dir = mkdtempSync(path.join(os.tmpdir(), "clip-"));
      const [input, output] = [path.join(dir, "in.mp4"), path.join(dir, "out.mp4")];
      try {
        writeFileSync(input, clip);
        // Without a readable size there is no drift; the clip is still made lighter.
        const size = drift ? sizeOf(input) : null;
        const ok = await new Promise<boolean>((resolve) => {
          const child = spawn("ffmpeg", transcodeArgs(input, output, size), { stdio: "ignore" });
          const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
          child.on("error", () => resolve(false));
          child.on("close", (code) => {
            clearTimeout(timer);
            resolve(code === 0);
          });
        });
        if (!ok) return clip;
        const slim = readFileSync(output);
        // A result that is empty, or no lighter and without drift, is not worth the swap.
        return slim.length === 0 || (!size && slim.length >= clip.length) ? clip : slim;
      } catch {
        return clip;
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}
