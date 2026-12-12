// Times the caption chunks of the saved clips and writes them to the `captions` section of
// data/media/manifest.json, keyed by the audio file. The mp3s are read and never changed.
//
//   tsx server/content/align.ts            every mp3 the manifest names (clips and staged files)
//   tsx server/content/align.ts --dry      print the cues, write nothing
//   tsx server/content/align.ts --fallback do not call the provider: proportional timing only
//   tsx server/content/align.ts <file.mp3>  only these audio files; the other entries are kept
//
// The times come from the voice provider's forced alignment (the saved mp3 and its text in, a
// start and an end per word out): ELEVENLABS_API_KEY must be set. Without a key, with --fallback,
// or when the answer does not fit the text, the chunks are spread over the speech in proportion to
// their length; ffmpeg's silencedetect finds where the speech starts and ends. Both timings are
// printed side by side so the fallback can be judged.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CaptionCue } from "../../shared/contracts";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { captionChunks, cuesFromWords, mp3DurationMs, proportionalCues, SavedCaptionsSchema, type SavedCaptions, type TimedWord } from "./captions";
import { ConsentedSectionSchema } from "./consented";
import { MEDIA_FOLDER, MEDIA_MANIFEST, MediaManifestSchema } from "./saved-clips";
import { SAVED_RUNS_FOLDER, SavedRunSchema } from "./saved-runs";
import { loadPronunciation, spokenText } from "./voice";

const ALIGN_URL = "https://api.elevenlabs.io/v1/forced-alignment";

/** Where the speech starts and ends in the file, without leading and trailing silence. */
export function speechWindow(file: string, durationMs: number): { startMs: number; endMs: number } {
  // ffmpeg writes the filter's findings to stderr.
  const log = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "silencedetect=noise=-35dB:d=0.08", "-f", "null", "-"], { encoding: "utf8" }).stderr ?? "";
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((match) => Math.max(0, Number(match[1]) * 1000));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((match) => Number(match[1]) * 1000);
  let startMs = 0;
  let endMs = durationMs;
  // A silence that begins with the file is the lead-in; one that runs to the end is the tail.
  if (starts.length > 0 && (starts[0] as number) < 30 && ends.length > 0) startMs = ends[0] as number;
  const lastStart = starts[starts.length - 1];
  const lastEnd = ends[starts.length - 1];
  if (lastStart !== undefined && lastStart > startMs && (lastEnd === undefined || lastEnd >= durationMs - 100)) endMs = lastStart;
  return { startMs: Math.round(startMs), endMs: Math.round(endMs) };
}

async function forcedAlignment(file: string, text: string, apiKey: string): Promise<TimedWord[]> {
  const form = new FormData();
  form.append("file", new Blob([readFileSync(file)], { type: "audio/mpeg" }), path.basename(file));
  form.append("text", text);
  const res = await fetch(ALIGN_URL, { method: "POST", headers: { "xi-api-key": apiKey }, body: form, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`The voice provider answered ${res.status}. ${(await res.text()).slice(0, 200)}`);
  const body = (await res.json()) as { words?: TimedWord[] };
  return body.words ?? [];
}

async function main(): Promise<void> {
  const dry = process.argv.includes("--dry");
  const fallbackOnly = process.argv.includes("--fallback");
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const mediaDir = path.join(DEFAULT_DATA_DIR, MEDIA_FOLDER);
  const manifestFile = path.join(mediaDir, MEDIA_MANIFEST);
  const raw = JSON.parse(readFileSync(manifestFile, "utf8")) as Record<string, unknown>;
  const manifest = MediaManifestSchema.parse(raw);
  const table = loadPronunciation(DEFAULT_DATA_DIR);
  const captions: SavedCaptions = SavedCaptionsSchema.parse(raw.captions ?? {});

  // The consented clip belongs to no saved run: its lines are in its own section of the manifest.
  const consented = ConsentedSectionSchema.optional().parse(raw.consented);
  // A clip with a sound bed plays the mix, but its captions are timed to the voice alone, which
  // stays on disk under the clip's own name (`<key>-<conceptId>.mp3`): that file is aligned too.
  const voiceTracks = manifest.clips.filter((clip) => clip.voice !== null).map((clip) => `${clip.key}-${clip.conceptId}.mp3`).filter((name) => existsSync(path.join(mediaDir, name)));
  const audioFiles = [...new Set([...manifest.clips.map((clip) => clip.audio), ...voiceTracks, ...manifest.staged, consented?.audio].filter((name): name is string => Boolean(name?.endsWith(".mp3"))))].sort();
  const only = process.argv.slice(2).filter((arg) => arg.endsWith(".mp3"));
  for (const audio of audioFiles.filter((name) => only.length === 0 || only.includes(name))) {
    // `<key>-<conceptId>.mp3`: the saved run and the concept whose lines the file speaks.
    const named = /^(.+)-(k[123])\.mp3$/.exec(audio);
    let concept: { voiceover: string[] } | undefined;
    if (consented?.audio === audio) {
      concept = { voiceover: consented.voiceover };
    } else if (!named) {
      console.log(`${audio}: the name does not say which concept it speaks. Skipped.`);
      continue;
    } else {
      const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${named[1]}.json`), "utf8")));
      concept = run.concepts.find((item) => item.id === named[2]);
    }
    if (!concept) {
      console.log(`${audio}: ${named?.[1]} has no concept ${named?.[2]}. Skipped.`);
      continue;
    }
    const file = path.join(mediaDir, audio);
    const durationMs = mp3DurationMs(readFileSync(file)) ?? 0;
    const chunks = captionChunks(concept.voiceover);
    const window = speechWindow(file, durationMs);
    const fallback = proportionalCues(chunks, window);

    let cues: CaptionCue[] | null = null;
    if (apiKey && !fallbackOnly) {
      try {
        // The text as it was sent to the voice: the same lines through the pronunciation table.
        const words = await forcedAlignment(file, concept.voiceover.map((line) => spokenText([line], table)).join(" "), apiKey);
        cues = cuesFromWords(chunks, words);
        if (!cues) console.log(`${audio}: the alignment does not have one entry per word. Proportional timing instead.`);
      } catch (error) {
        console.log(`${audio}: no alignment (${error instanceof Error ? error.message.slice(0, 160) : "the call failed"}). Proportional timing instead.`);
      }
    }
    const source = cues ? "forced_alignment" : "proportional";
    const final = cues ?? fallback;
    console.log(`\n${audio}: ${durationMs} ms, speech from ${window.startMs} to ${window.endMs} ms, ${source}`);
    final.forEach((cue, i) => {
      const other = fallback[i] as CaptionCue;
      console.log(`  ${String(cue.startMs).padStart(5)} to ${String(cue.endMs).padStart(5)}  ${cue.text}${cues ? `   (proportional start ${other.startMs}, off by ${other.startMs - cue.startMs} ms)` : ""}`);
    });
    if (cues) {
      const offsets = cues.map((cue, i) => Math.abs((fallback[i] as CaptionCue).startMs - cue.startMs));
      console.log(`  proportional against alignment: mean ${Math.round(offsets.reduce((sum, value) => sum + value, 0) / offsets.length)} ms, worst ${Math.max(...offsets)} ms`);
    }
    captions[audio] = { source, madeAt: new Date().toISOString(), cues: final };
  }

  if (dry) {
    console.log("\n--dry: nothing written.");
    return;
  }
  // The captions go first so the clip entries below keep their lines.
  const { captions: _old, ...rest } = raw;
  void _old;
  writeFileSync(manifestFile, `${JSON.stringify({ captions, ...rest }, null, 2)}\n`);
  console.log(`\n${manifestFile}: captions for ${Object.keys(captions).length} audio files.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  await main();
}
