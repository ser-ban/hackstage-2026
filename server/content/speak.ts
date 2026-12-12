// Makes the spoken lines of one concept of a saved run as mp3, with the voice of the environment
// (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL and the optional settings).
//
//   tsx server/content/speak.ts <key> <conceptId> <out.mp3> [--voice <voice id>] [--talk] [--seed <n>]
//
// --voice names another voice than ELEVENLABS_VOICE_ID for this one file, such as a stock voice
// for a saved clip. Such a voice is always a placeholder, never a clone.
//
// For a saved clip: the text goes through the pronunciation table, as in a live preview. File the
// result with save-clip.ts, which speeds it up by 6%.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { loadSeedRows } from "../store/offers";
import { SAVED_RUNS_FOLDER, SavedRunSchema } from "./saved-runs";
import { loadPronunciation, spokenText, talkSpokenText, voiceAdapterFromEnv } from "./voice";

// --talk makes the track of a talking clip: the talking model and settings, no style tag, each
// sentence in its own paragraph, the greeting of TALK_PREVIOUS_TEXT before it. --seed <n> names
// the take: takes differ a lot between seeds, and nothing here can judge energy or catch a slip,
// so a person listens before a take is saved.
const talk = process.argv.includes("--talk");
const seedAt = process.argv.indexOf("--seed");
const seed = seedAt >= 0 && /^\d{1,10}$/.test(process.argv[seedAt + 1] ?? "") ? Number(process.argv[seedAt + 1]) : undefined;
const args = process.argv.slice(2).filter((arg, i, all) => arg !== "--talk" && arg !== "--seed" && all[i - 1] !== "--seed");
const at = args.indexOf("--voice");
const stockVoice = at >= 0 ? args[at + 1] : undefined;
const [key, conceptId, out] = args.filter((_, i) => at < 0 || (i !== at && i !== at + 1));
const voice = voiceAdapterFromEnv(stockVoice ? { ...process.env, ELEVENLABS_VOICE_ID: stockVoice, ELEVENLABS_VOICE_CLONED: "" } : process.env, talk ? "talking" : "faceless");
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
const text = (talk ? talkSpokenText : spokenText)(concept.voiceover, loadPronunciation(DEFAULT_DATA_DIR));
const started = Date.now();
// The language of the lines: the deal's brief for an offer of the seed, the key for a studio run.
const lang = key.startsWith("studio_") ? (key.startsWith("studio_en") ? "en" : "ro") : (loadSeedRows(DEFAULT_DATA_DIR).find((row) => row.id === key)?.brief.lang ?? "ro");
const audio = await voice.synthesize({ text, lang, signal: new AbortController().signal, seed });
writeFileSync(out, audio);
console.log(`${out}: ${audio.length} bytes in ${Date.now() - started} ms (${voice.kind}${seed === undefined ? "" : `, seed ${seed}`}). Sent: ${JSON.stringify(text)}`);
