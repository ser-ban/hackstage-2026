// Makes and files the saved talking clip of one concept of a stage example, in four steps. Each
// step is run and looked at by a person before the next one.
//
//   tsx server/content/talk-clip.ts voice <key> <conceptId> <raw.mp3>
//       The spoken lines (made with `speak.ts --talk`: the talking voice settings, no style tag),
//       not sped up; the trailing silence is cut and half a second of silence added: the clip is
//       as long as its audio, and the voice has to end at least 0.3 s before the clip does. Filed
//       as data/media/<key>-<conceptId>.mp3 and listed under `staged` in the manifest, so a
//       deployed app serves it (only a talking model of the `url` kind needs that).
//   tsx server/content/talk-clip.ts pauses <take.mp3> ...
//       The pauses of one or more voice takes. Takes differ a lot between seeds; the gap after
//       the first line (0.25 to 0.45 s is one breath) and the length pick the candidates, then a
//       person listens. Nothing automatic can judge energy or catch a slip.
//   tsx server/content/talk-clip.ts still <key> <conceptId> <out.jpg>
//       The talking still, from the creator's face reference and the brand's product photo, in
//       the creator's world. Writes the two prompts beside it (<out.jpg>.json).
//   tsx server/content/talk-clip.ts clip <still.jpg> <voice.mp3> <out.mp4> [public audio url]
//       The still and the voice through the talking-video model of FAL_TALK_ENDPOINT. The public
//       URL (the deployed app's media route for the staged mp3) is needed only by a model that
//       fetches the voice itself.
//   tsx server/content/talk-clip.ts save <key> <conceptId> <clip.mp4> <still.jpg> <cloned|placeholder> [--seed <n>]
//       Bakes the light camera drift into the clip (2.5% overscan, then cropped back), re-encodes
//       it (720x1280, under 5 MB, the voice kept), checks the 0.3 s tail and adds the manifest row
//       with the seed of the voice take. A clip that exists for the concept is replaced.
//
// Needs the variables of a live talking job (docs/15-content-addon.md, "Talking preview"). No
// key and no model id is written here.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createOpenAiAdapter } from "../ai/openai-adapter";
import { AiRuntime } from "../ai/runtime";
import { dealScene } from "../routes/content";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { driftFilter } from "./drift";
import { FaceReferences } from "./face-refs";
import { contentInputFor } from "./input";
import { previewAdaptersFromEnv, TALK_STILL_SIZE, type ImageReference } from "./preview-adapters";
import { SCENE_PROMPT_VERSION } from "./preview-scene";
import { ProductReferences } from "./product-refs";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { conceptHash, MEDIA_FOLDER, MEDIA_MANIFEST, MediaManifestSchema, type SavedClip } from "./saved-clips";
import { SAVED_RUNS_FOLDER, SavedRunSchema } from "./saved-runs";
import { describeTalk, TALK_PROMPT_VERSION } from "./talk-scene";

const MAX_BYTES = 5 * 1024 * 1024;
const MIN_TAIL_SECONDS = 0.3;
const PAD_SECONDS = 0.5;
const POLL_MS = 3_000;
const CAP_MS = 300_000;

/** The pauses inside a voice track: where each silence of 0.15 s or more starts and how long it is. */
function pauses(file: string): Array<{ at: number; seconds: number }> {
  const out = spawnSync("ffmpeg", ["-v", "info", "-i", file, "-vn", "-af", "silencedetect=noise=-35dB:d=0.15", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const starts = [...out.matchAll(/silence_start: (-?[\d.]+)/g)].map((match) => Math.max(0, Number(match[1])));
  const lengths = [...out.matchAll(/silence_duration: ([\d.]+)/g)].map((match) => Number(match[1]));
  return starts.map((at, i) => ({ at, seconds: lengths[i] ?? 0 })).filter((pause) => pause.at > 0.05);
}

const stop = (message: string): never => {
  console.log(`talk-clip: ${message}`);
  process.exit(1);
};
const mediaDir = path.join(DEFAULT_DATA_DIR, MEDIA_FOLDER);
const manifestPath = path.join(mediaDir, MEDIA_MANIFEST);
const readManifest = () => (existsSync(manifestPath) ? MediaManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8"))) : { clips: [], staged: [] });
const seconds = (file: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());

/** How long the audio of a file is silent at its end, in seconds. */
function silentTail(file: string): number {
  const out = spawnSync("ffmpeg", ["-v", "info", "-i", file, "-vn", "-af", "silencedetect=noise=-40dB:d=0.2", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const starts = [...out.matchAll(/silence_start: ([\d.]+)/g)].map((match) => Number(match[1]));
  const ends = [...out.matchAll(/silence_end: ([\d.]+)/g)].map((match) => Number(match[1]));
  const total = seconds(file);
  const lastStart = starts.at(-1);
  // The last silence counts only when it runs to the end of the file.
  if (lastStart === undefined || (ends.length === starts.length && (ends.at(-1) as number) < total - 0.15)) return 0;
  return total - lastStart;
}

function conceptOf(key: string, conceptId: string) {
  const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${key}.json`), "utf8")));
  if (run.promptVersion !== CONTENT_PROMPT_VERSION) stop(`the saved run ${key} was made with another prompt.`);
  return run.concepts.find((item) => item.id === conceptId) ?? stop(`${key} has no concept ${conceptId}.`);
}

/** The deal of a stage example: its input, the creator's face reference and the brand's product photo. */
function dealOf(key: string) {
  const dataset = loadDataset();
  const offer = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "talk-clip" }).get(key) ?? stop(`${key} is not an offer of the seed.`);
  const face = new FaceReferences(DEFAULT_DATA_DIR).find(offer.creator.id) ?? stop(`${offer.creator.name} has no face reference in data/media/people/.`);
  return { input: contentInputFor(offer, dataset), face, product: new ProductReferences(DEFAULT_DATA_DIR).find(offer.brand.name) };
}

async function main(): Promise<void> {
  const [step, ...args] = process.argv.slice(2);

  if (step === "voice") {
    const [key, conceptId, raw] = args;
    if (!key || !conceptId || !raw) stop("usage: voice <key> <conceptId> <raw.mp3>");
    conceptOf(key, conceptId);
    mkdirSync(mediaDir, { recursive: true });
    const name = `${key}-${conceptId}.mp3`;
    const trimEnd = "areverse,silenceremove=start_periods=1:start_silence=0.1:start_threshold=-40dB,areverse";
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", raw, "-filter:a", `${trimEnd},apad=pad_dur=${PAD_SECONDS}`, "-b:a", "128k", path.join(mediaDir, name)]);
    const manifest = readManifest();
    manifest.staged = [...new Set([...manifest.staged, name])];
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`${name}: ${seconds(path.join(mediaDir, name)).toFixed(2)} s, silent for the last ${silentTail(path.join(mediaDir, name)).toFixed(2)} s. Staged in the manifest.`);
    return;
  }

  if (step === "pauses") {
    // The gap after the first line decides a take before anyone listens: 0.25 to 0.45 s sounds like one breath.
    for (const file of args) {
      const found = pauses(file);
      const first = found[0];
      console.log(`${file}: ${seconds(file).toFixed(2)} s; pauses ${found.map((pause) => `${pause.seconds.toFixed(2)} s at ${pause.at.toFixed(2)}`).join(", ") || "none"}; first-line gap ${first ? first.seconds.toFixed(2) : "none"}`);
    }
    return;
  }

  if (step === "still") {
    const [key, conceptId, out] = args;
    if (!key || !conceptId || !out) stop("usage: still <key> <conceptId> <out.jpg>");
    const concept = conceptOf(key, conceptId);
    const { input, face, product } = dealOf(key);
    const image = previewAdaptersFromEnv(process.env).image ?? stop("OPENAI_API_KEY and AI_IMAGE_MODEL are needed.");
    const ai = new AiRuntime({ env: process.env, adapters: process.env.OPENAI_API_KEY ? [createOpenAiAdapter({ apiKey: process.env.OPENAI_API_KEY })] : [] });
    if (!ai.shouldCallModel()) stop("the model step is not live (a key, AI_PARSE_MODEL and AI_RERANK_MODEL are needed).");
    const started = Date.now();
    const scene = await describeTalk(ai, concept, dealScene(input, concept, product), face.subject);
    const sceneMs = Date.now() - started;
    const references: ImageReference[] = [{ image: face.image, type: face.type, name: `person.${face.file.split(".").pop()}` }];
    if (product) references.push({ image: product.image, type: "image/jpeg", name: "product.jpg" });
    writeFileSync(out, await image.generate({ prompt: scene.still, references, size: TALK_STILL_SIZE, signal: new AbortController().signal }));
    writeFileSync(`${out}.json`, `${JSON.stringify({ key, conceptId, face: face.file, faceKind: face.kind, ...scene }, null, 2)}\n`);
    console.log(`${out}: scene in ${sceneMs} ms, still in ${Date.now() - started - sceneMs} ms.\nstill: ${scene.still}\nmotion: ${scene.motion}`);
    return;
  }

  if (step === "clip") {
    const [stillPath, audioPath, out, audioUrl] = args;
    if (!stillPath || !audioPath || !out) stop("usage: clip <still.jpg> <voice.mp3> <out.mp4> [public audio url]");
    const talk = previewAdaptersFromEnv(process.env).talk ?? stop("FAL_KEY and FAL_TALK_ENDPOINT are needed.");
    const { motion } = JSON.parse(readFileSync(`${stillPath}.json`, "utf8")) as { motion: string };
    const signal = new AbortController().signal;
    const started = Date.now();
    const job = await talk.submit({ prompt: motion, still: readFileSync(stillPath), audio: readFileSync(audioPath), audioUrl: /^https:\/\//.test(audioUrl ?? "") ? audioUrl : null, signal });
    console.log(`submitted as ${job.requestId}`);
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      const state = await talk.status(job, signal);
      if (state === "failed") stop(`the provider reported a failure after ${Date.now() - started} ms.`);
      if (state === "completed") break;
      if (Date.now() - started > CAP_MS) stop(`no clip within ${CAP_MS} ms.`);
    }
    writeFileSync(out, await talk.download(job, signal));
    console.log(`${out}: ${statSync(out).size} bytes, ${seconds(out).toFixed(2)} s, ready ${Date.now() - started} ms after submitting.`);
    return;
  }

  if (step === "save") {
    const seedAt = args.indexOf("--seed");
    const voiceSeed = seedAt >= 0 && /^\d{1,10}$/.test(args[seedAt + 1] ?? "") ? Number(args[seedAt + 1]) : undefined;
    const [key, conceptId, clipPath, stillPath, voiceKind] = args.filter((arg, i, all) => arg !== "--seed" && all[i - 1] !== "--seed");
    if (!key || !conceptId || !clipPath || !stillPath || (voiceKind !== "cloned" && voiceKind !== "placeholder")) stop("usage: save <key> <conceptId> <clip.mp4> <still.jpg> <cloned|placeholder> [--seed <n>]");
    const concept = conceptOf(key, conceptId);
    const { face } = dealOf(key);
    const made = JSON.parse(readFileSync(`${stillPath}.json`, "utf8")) as { face: string };
    if (made.face !== face.file) stop(`the still was made from ${made.face}, and the creator's face reference is now ${face.file}.`);
    const file = `${key}-${conceptId}.mp4`;
    const poster = `${key}-${conceptId}.jpg`;
    const audio = `${key}-${conceptId}.mp3`;
    // The drift is baked in at the clip's own size, before it is scaled down.
    const [width, height] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", clipPath], { encoding: "utf8" }).trim().split(",").map(Number);
    for (const crf of [26, 29, 32]) {
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", clipPath, "-vf", `${driftFilter(width, height)},scale=720:1280`, "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(mediaDir, file)]);
      if (statSync(path.join(mediaDir, file)).size <= MAX_BYTES) break;
    }
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", stillPath, "-vf", "scale=720:1280", "-q:v", "4", path.join(mediaDir, poster)]);
    const tail = silentTail(path.join(mediaDir, file));
    console.log(`video ${seconds(path.join(mediaDir, file)).toFixed(2)} s, the voice ends ${tail.toFixed(2)} s before it`);
    if (tail < MIN_TAIL_SECONDS) stop(`the voice must end at least ${MIN_TAIL_SECONDS} s before the clip does. Add silence to the end of the audio and make the clip again.`);

    const manifest = readManifest();
    const clip: SavedClip = {
      key,
      conceptId: concept.id,
      conceptHash: conceptHash(concept),
      contentPromptVersion: CONTENT_PROMPT_VERSION,
      scenePromptVersion: SCENE_PROMPT_VERSION,
      talkPromptVersion: TALK_PROMPT_VERSION,
      ...(voiceSeed === undefined ? {} : { voiceSeed }),
      drift: true,
      kind: "talking",
      face: face.file,
      faceKind: face.kind,
      file,
      poster,
      // The voice is inside the clip; the mp3 is kept as the track the clip was made from.
      audio: existsSync(path.join(mediaDir, audio)) ? audio : null,
      voice: voiceKind === "cloned" ? "cloned" : "placeholder",
      savedAt: new Date().toISOString(),
      madeWith: "A still from the OpenAI image API (the face reference and the product photo), the spoken lines from the ElevenLabs speech API, then a talking-video model on fal, then a light camera drift with ffmpeg. The voice is in the clip.",
    };
    manifest.clips = [...manifest.clips.filter((item) => !(item.key === key && item.conceptId === concept.id)), clip];
    manifest.staged = manifest.staged.filter((name) => name !== audio);
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`saved ${file} (${statSync(path.join(mediaDir, file)).size} bytes) and ${poster} for ${key} ${concept.id}: ${concept.hook}`);
    return;
  }

  stop("usage: voice | still | clip | save (see the head of this file)");
}

void main();
