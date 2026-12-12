// Records the voice of a saved faceless clip again, when its spoken lines have changed: the clip
// stays as it is, the voice track is replaced.
//
//   tsx server/content/revoice.ts <key> <conceptId> <take.mp3> <cloned|placeholder> [--seed <n>] [--voice <voice id>] [--faster]
//
// The take is made with speak.ts from the saved run's lines (`--talk --seed <n>` for the cloned
// voice and its recipe, `--voice <id>` for a stock voice). Here its trailing silence is cut and
// it is filed as data/media/<key>-<conceptId>.mp3; --faster also speeds it up by 6%, as
// save-clip.ts does for the slower read of the faceless recipe. The clip is refused unless the
// voice ends at least 0.3 s before the video does. The manifest row records the voice, its seed
// and, for a stock voice, its id.
//
// A clip with a sound bed plays the mix, so run add-bed.ts again afterwards (with --from and the
// bed the provider returned), then align.ts <key>-<conceptId>.mp3 for the caption cues. A person
// listens before the files are committed.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { MEDIA_FOLDER, MEDIA_MANIFEST, MediaManifestSchema } from "./saved-clips";

const MIN_TAIL_SECONDS = 0.3;

const stop = (message: string): never => {
  console.log(`revoice: ${message}`);
  process.exit(1);
};
const argv = process.argv.slice(2);
const valueOf = (flag: string) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
const seed = /^\d{1,10}$/.test(valueOf("--seed") ?? "") ? Number(valueOf("--seed")) : undefined;
const voiceId = valueOf("--voice");
const faster = argv.includes("--faster");
const [key, conceptId, take, kind] = argv.filter((arg, i, all) => !arg.startsWith("--") && all[i - 1] !== "--seed" && all[i - 1] !== "--voice");
if (!key || !conceptId || !take || (kind !== "cloned" && kind !== "placeholder")) stop("usage: revoice.ts <key> <conceptId> <take.mp3> <cloned|placeholder> [--seed <n>] [--voice <voice id>] [--faster]");
if (!existsSync(take)) stop(`${take} does not exist.`);

const mediaDir = path.join(DEFAULT_DATA_DIR, MEDIA_FOLDER);
const manifestPath = path.join(mediaDir, MEDIA_MANIFEST);
const manifest = MediaManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8")));
const clip = manifest.clips.find((item) => item.key === key && item.conceptId === conceptId) ?? stop(`no saved clip for ${key} ${conceptId}.`);
if (clip.kind === "talking") stop("a talking clip has its voice inside: make it again with talk-clip.ts.");

const seconds = (file: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());
const name = `${key}-${conceptId}.mp3`;
const trimEnd = "areverse,silenceremove=start_periods=1:start_silence=0.1:start_threshold=-40dB,areverse";
// Written beside the target first: the take may be the very file it replaces.
const fresh = path.join(mediaDir, `${key}-${conceptId}.new.mp3`);
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", take, "-filter:a", `${faster ? "atempo=1.06," : ""}${trimEnd}`, "-b:a", "128k", fresh]);
const [audioSeconds, videoSeconds] = [seconds(fresh), seconds(path.join(mediaDir, clip.file))];
if (audioSeconds > videoSeconds - MIN_TAIL_SECONDS) {
  execFileSync("rm", ["-f", fresh]);
  stop(`the voice is ${audioSeconds.toFixed(2)} s and the clip ${videoSeconds.toFixed(2)} s: it must end at least ${MIN_TAIL_SECONDS} s before the clip does. Shorter lines, or another take.`);
}
execFileSync("mv", [fresh, path.join(mediaDir, name)]);

clip.voice = kind === "cloned" ? "cloned" : "placeholder";
if (seed === undefined) delete clip.voiceSeed;
else clip.voiceSeed = seed;
if (voiceId) clip.voiceId = voiceId;
else delete clip.voiceId;
// Until the bed is mixed in again the clip plays the voice alone.
clip.audio = name;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${name}: ${audioSeconds.toFixed(2)} s for a clip of ${videoSeconds.toFixed(2)} s${seed === undefined ? "" : `, seed ${seed}`}.${clip.bed ? ` The clip has a bed: run add-bed.ts ${key} ${conceptId} "<sounds>" --from <bed.mp4> to mix it under the new voice.` : ""}`);
