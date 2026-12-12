// Files a preview clip as a saved run under data/media/ and adds it to the manifest.
//
//   tsx server/content/save-clip.ts <key> <conceptId> <clip.mp4> <still.jpg> [voice.mp3 cloned|placeholder [voice id]]
//
// With a voice file: the audio is sped up by 6%, its trailing silence is cut, and the clip is
// refused unless the audio ends at least 0.3 s before the video does (make the video longer).
//
// <key> is the saved-run key of the plan (`off_demo_tavo`, `studio_en_morenito`); the concept is
// read from data/cache/content/<key>.json, so the clip is tied to exactly that concept and to the
// prompt versions of today. The clip is re-encoded with ffmpeg (720x1280, no audio, fast start)
// to stay under 5 MB. A person looks at the clip before it is committed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { SCENE_PROMPT_VERSION } from "./preview-scene";
import { conceptHash, MEDIA_FOLDER, MEDIA_MANIFEST, MediaManifestSchema, type SavedClip } from "./saved-clips";
import { SAVED_RUNS_FOLDER, SavedRunSchema } from "./saved-runs";

const MAX_BYTES = 5 * 1024 * 1024;
const MIN_TAIL_SECONDS = 0.3;

const [key, conceptId, clipPath, stillPath, voicePath, voiceKind, voiceId] = process.argv.slice(2);
if (!key || !conceptId || !clipPath || !stillPath) {
  console.log("usage: tsx server/content/save-clip.ts <key> <conceptId> <clip.mp4> <still.jpg>");
  process.exit(1);
}

const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${key}.json`), "utf8")));
const concept = run.concepts.find((item) => item.id === conceptId);
if (!concept || !concept.previewable) {
  console.log(`save-clip: ${key} has no previewable concept ${conceptId}.`);
  process.exit(1);
}
if (run.promptVersion !== CONTENT_PROMPT_VERSION) {
  console.log(`save-clip: the saved run ${key} was made with another prompt. Run server/content/warm.ts first.`);
  process.exit(1);
}

const dir = path.join(DEFAULT_DATA_DIR, MEDIA_FOLDER);
mkdirSync(dir, { recursive: true });
const file = `${key}-${conceptId}.mp4`;
const poster = `${key}-${conceptId}.jpg`;
for (const crf of [26, 29, 32]) {
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", clipPath, "-an", "-vf", "scale=720:1280", "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(dir, file)]);
  if (statSync(path.join(dir, file)).size <= MAX_BYTES) break;
}
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", stillPath, "-vf", "scale=720:1280", "-q:v", "4", path.join(dir, poster)]);

const audio = voicePath ? `${key}-${conceptId}.mp3` : null;
// The voice model reads slowly: a saved clip's audio is sped up by 6% here, at warm time, and its
// trailing silence is cut. The deployed server has no ffmpeg, so a live preview plays the audio
// as it was returned.
const seconds = (file: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());
if (voicePath && audio) {
  const trimEnd = "areverse,silenceremove=start_periods=1:start_silence=0.1:start_threshold=-40dB,areverse";
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", voicePath, "-filter:a", `atempo=1.06,${trimEnd}`, "-b:a", "128k", path.join(dir, audio)]);
  const [audioSeconds, videoSeconds] = [seconds(path.join(dir, audio)), seconds(path.join(dir, file))];
  console.log(`audio ${audioSeconds.toFixed(2)} s, video ${videoSeconds.toFixed(2)} s`);
  if (audioSeconds > videoSeconds - MIN_TAIL_SECONDS) {
    console.log(`save-clip: the voice must end at least ${MIN_TAIL_SECONDS} s before the clip does. Make the clip longer (FAL_VIDEO_SECONDS, up to 8).`);
    process.exit(1);
  }
}

const manifestPath = path.join(dir, MEDIA_MANIFEST);
const manifest = existsSync(manifestPath) ? MediaManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8"))) : { clips: [] };
const clip: SavedClip = {
  key,
  conceptId: concept.id,
  conceptHash: conceptHash(concept),
  contentPromptVersion: CONTENT_PROMPT_VERSION,
  scenePromptVersion: SCENE_PROMPT_VERSION,
  file,
  poster,
  audio,
  voice: audio ? (voiceKind === "cloned" ? "cloned" : "placeholder") : null,
  ...(audio && voiceId ? { voiceId } : {}),
  kind: "faceless",
  savedAt: new Date().toISOString(),
  madeWith: `A still from the OpenAI image API, then image-to-video on fal. Faceless, five seconds.${audio ? " The spoken lines from the ElevenLabs speech API." : " No sound."}`,
};
manifest.clips = [...manifest.clips.filter((item) => !(item.key === key && item.conceptId === concept.id)), clip];
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`saved ${file} (${statSync(path.join(dir, file)).size} bytes) and ${poster} for ${key} ${concept.id}: ${concept.hook}`);
