// Adds a sound bed to a saved faceless clip and mixes it with the clip's voice into one file.
//
//   tsx server/content/add-bed.ts <key> <conceptId> "<the sounds of the action, in English>" [--from <bed.mp4>] [--no-voice]
//
// The bed is the ambience of the place and the sounds of the action (sound.ts), made by the model
// of FAL_SOUND_ENDPOINT from the deployed clip: PUBLIC_BASE_URL is the deployed app, whose media
// route serves the committed mp4. --from takes a bed that was already made (the provider's mp4)
// and makes no call. The bed is set about 18 dB under the voice and both become one mp3, as
// long as the clip, which the page plays as the clip's sound. --no-voice drops the clip's voice:
// the file is the bed alone (the song clip, which gets its music from the manifest's music slot).
// A person listens to the result before it is committed.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { contentInputFor } from "./input";
import { publicBaseUrl } from "./preview-adapters";
import { MEDIA_ROUTE } from "./preview-runner";
import { MEDIA_FOLDER, MEDIA_MANIFEST, MediaManifestSchema } from "./saved-clips";
import { SAVED_RUNS_FOLDER, SavedRunSchema } from "./saved-runs";
import { soundAdapterFromEnv, soundPrompt } from "./sound";
import { songInputFor } from "./studio";
import { STUDIO_PRESET } from "../../shared/contracts";
import { worldForDeal, worldForSong } from "./world";

const UNDER_VOICE_DB = 18;
const BED_ALONE_DB = -30;
// A can that opens or a foot that lands is a short loud peak: it is held well under the voice's
// own peaks, and the mix never clips.
const LIMIT_BED = "alimiter=limit=0.3:level=false";
const LIMIT_MIX = "alimiter=limit=0.95:level=false";

const stop = (message: string): never => {
  console.log(`add-bed: ${message}`);
  process.exit(1);
};
const flags = new Set(process.argv.slice(2).filter((arg) => arg === "--no-voice"));
const fromAt = process.argv.indexOf("--from");
const from = fromAt >= 0 ? process.argv[fromAt + 1] : undefined;
const [key, conceptId, action] = process.argv.slice(2).filter((arg, i, all) => !arg.startsWith("--") && all[i - 1] !== "--from");
if (!key || !conceptId || !action) stop('usage: add-bed.ts <key> <conceptId> "<the sounds of the action>" [--from <bed.mp4>] [--no-voice]');

const mediaDir = path.join(DEFAULT_DATA_DIR, MEDIA_FOLDER);
const manifestPath = path.join(mediaDir, MEDIA_MANIFEST);
const manifest = MediaManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8")));
const clip = manifest.clips.find((item) => item.key === key && item.conceptId === conceptId) ?? stop(`no saved clip for ${key} ${conceptId}.`);
if (clip.kind === "talking") stop("a talking clip has its voice inside; it gets no bed.");

const seconds = (file: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());
/** The mean level of a file's audio, in dB. */
const meanDb = (file: string) => {
  const out = spawnSync("ffmpeg", ["-v", "info", "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const found = /mean_volume: (-?[\d.]+) dB/.exec(out);
  return found ? Number(found[1]) : stop(`${file} has no sound.`);
};

/** Where the clip happens: the world of its concept, as for the footage. */
function placeOf(): string {
  const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${key}.json`), "utf8")));
  const concept = run.concepts.find((item) => item.id === conceptId) ?? stop(`${key} has no concept ${conceptId}.`);
  if (key.startsWith("studio_")) return worldForSong(songInputFor({ song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood, lang: key.startsWith("studio_ro") ? "ro" : "en" })).place;
  const dataset = loadDataset();
  const offer = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "add-bed" }).get(key) ?? stop(`${key} is not an offer of the seed.`);
  return worldForDeal(contentInputFor(offer, dataset), concept).place;
}

async function main(): Promise<void> {
  const video = path.join(mediaDir, clip.file);
  const length = seconds(video);
  let source = from;
  if (!source) {
    const sound = soundAdapterFromEnv(process.env) ?? stop("FAL_KEY and FAL_SOUND_ENDPOINT are needed, or --from <bed.mp4>.");
    const base = publicBaseUrl(process.env) ?? stop("PUBLIC_BASE_URL (the deployed app that serves the clip) is needed, or --from <bed.mp4>.");
    const prompt = soundPrompt(placeOf(), action);
    const started = Date.now();
    const bed = await sound.make({ videoUrl: `${base}${MEDIA_ROUTE}/${clip.file}`, prompt, seconds: Math.ceil(length), signal: AbortSignal.timeout(120_000) });
    source = path.join(os.tmpdir(), `${key}-${conceptId}-bed-source.mp4`);
    writeFileSync(source, bed);
    console.log(`bed made in ${Date.now() - started} ms. Asked for: ${prompt}`);
  }
  if (!existsSync(source)) stop(`${source} does not exist.`);

  // The voice as save-clip.ts filed it stays on disk under its own name, so the mix can be made again.
  const voiceOnly = `${key}-${conceptId}.mp3`;
  const withVoice = !flags.has("--no-voice") && clip.voice !== null;
  if (withVoice && !existsSync(path.join(mediaDir, voiceOnly))) stop(`the voice track ${voiceOnly} is not in data/media/.`);
  const bedFile = `${key}-${conceptId}-bed.mp3`;
  const target = withVoice ? meanDb(path.join(mediaDir, voiceOnly)) - UNDER_VOICE_DB : BED_ALONE_DB;
  const gain = (target - meanDb(source)).toFixed(1);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", source, "-vn", "-t", String(length), "-filter:a", `volume=${gain}dB,${LIMIT_BED}`, "-b:a", "128k", path.join(mediaDir, bedFile)]);

  let audio = bedFile;
  if (withVoice) {
    audio = `${key}-${conceptId}-mix.mp3`;
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(mediaDir, voiceOnly), "-i", path.join(mediaDir, bedFile), "-filter_complex", `[0:a][1:a]amix=inputs=2:duration=longest:normalize=0,${LIMIT_MIX}`, "-t", String(length), "-b:a", "128k", path.join(mediaDir, audio)]);
  }
  clip.audio = audio;
  clip.bed = bedFile;
  if (!withVoice) {
    clip.voice = null;
    delete clip.voiceId;
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${audio}: ${seconds(path.join(mediaDir, audio)).toFixed(2)} s for a clip of ${length.toFixed(2)} s; the bed is set ${gain} dB${withVoice ? `, ${UNDER_VOICE_DB} dB under the voice` : ", alone"}.`);
}

void main();
