// Makes the spoken lines of one concept of a saved run as mp3, with the voice of the environment
// (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL and the optional settings).
//
//   tsx server/content/speak.ts <key> <conceptId> <out.mp3>
//
// For a saved clip: the text goes through the pronunciation table, as in a live preview. File the
// result with save-clip.ts, which speeds it up by 6%.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { SAVED_RUNS_FOLDER, SavedRunSchema } from "./saved-runs";
import { loadPronunciation, spokenText, voiceAdapterFromEnv } from "./voice";

const [key, conceptId, out] = process.argv.slice(2);
const voice = voiceAdapterFromEnv(process.env);
if (!key || !conceptId || !out || !voice) {
  console.log("usage: tsx server/content/speak.ts <key> <conceptId> <out.mp3>, with the three ELEVENLABS variables set");
  process.exit(1);
}
const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${key}.json`), "utf8")));
const concept = run.concepts.find((item) => item.id === conceptId);
if (!concept) {
  console.log(`speak: ${key} has no concept ${conceptId}.`);
  process.exit(1);
}
const text = spokenText(concept.voiceover, loadPronunciation(DEFAULT_DATA_DIR));
const started = Date.now();
const audio = await voice.synthesize({ text, lang: key.startsWith("studio_en") ? "en" : "ro", signal: new AbortController().signal });
writeFileSync(out, audio);
console.log(`${out}: ${audio.length} bytes in ${Date.now() - started} ms (${voice.kind}). Sent: ${text}`);
