// The pause rule on real takes, without a preview: asks the voice provider for takes of one line
// the way a talking preview does under ELEVENLABS_TALK_PAUSES, reads each against the rule
// (take-pauses.ts), writes the pauses into the first that passes, and prints the numbers. It
// was written on 13 Dec while the provider's account had no credits, so the first run of it is
// also the first time the endpoint with character times is called.
//
//   ELEVENLABS_TALK_PAUSES=on tsx server/content/pause-check.ts
//   ELEVENLABS_TALK_PAUSES=on tsx server/content/pause-check.ts "First sentence?" "Second one!"
//
// Needs the voice variables of a talking clip (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID,
// ELEVENLABS_MODEL_TALK or ELEVENLABS_MODEL, the settings) and ffmpeg. Makes four takes at most
// and no picture. The takes are written to PAUSE_CHECK_DIR (default: a folder under the system's
// temporary folder) as made and with the pauses set. Exit code 0: a take passed and its pauses
// were set; 1: anything else.
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { agreedEnds, decodeTake, encodeTake, PAUSE_RATE, readPauses, rewritePauses, takePausesFromEnv, wordTimes, type PauseReading, type Silence } from "./take-pauses";
import { TAKE_SEEDS } from "./take-pick";
import { loadPronunciation, talkSpokenText, voiceAdapterFromEnv, type VoiceAdapter } from "./voice";

/** The line of the study's morning takes: a question hook, the brand alone, a close. */
export const CHECK_LINES = ["Știți ce ne ține treji la Hackstage după o noapte întreagă de cod?", "Zmeu Energy, fără zahăr!", "Pe mine mă ține în priză până dimineață!"];

const said = (read: PauseReading | null) =>
  read
    ? `${read.passes ? "passes" : `fails (${read.reasons.join("; ")})`}; ${read.rate} syllables a second while speaking; sentence ends ${read.ends.map((end) => `"${end.after}" ${end.was.toFixed(2)} s`).join(", ") || "none"}; breaths ${read.breaths.map((breath) => `"${breath.after}" ${breath.seconds.toFixed(2)} s`).join(", ") || "none"}`
    : "could not be read";

export interface PauseCheck {
  ok: boolean;
  lines: string[];
  /** The take with its pauses set, when one passed. */
  audio: Buffer | null;
}

/** Up to `count` takes, one at a time; the first that passes gets its pauses set. `write` receives each file. */
export async function checkPauses(voice: VoiceAdapter, spoken: readonly string[], options: { timed: boolean; brand?: string; count?: number; write?: (name: string, audio: Buffer) => void }): Promise<PauseCheck> {
  const lines: string[] = [];
  const text = talkSpokenText([...spoken], loadPronunciation(DEFAULT_DATA_DIR), { lang: "ro", brand: options.brand, breaths: true });
  lines.push(`text as sent: ${text.replace(/\n\n/g, " / ")}`);
  const signal = new AbortController().signal;
  let timedWorks = options.timed && Boolean(voice.synthesizeTimed);
  if (options.timed && !voice.synthesizeTimed) lines.push("this voice adapter has no request with character times: the audio alone is read");
  for (const seed of TAKE_SEEDS.slice(0, Math.max(1, Math.min(8, options.count ?? 4)))) {
    let audio: Buffer;
    let times = null as ReturnType<typeof wordTimes>;
    if (timedWorks && voice.synthesizeTimed) {
      try {
        const take = await voice.synthesizeTimed({ text, lang: "ro", signal, seed });
        audio = take.audio;
        times = take.characters ? wordTimes(text, take.characters) : null;
        lines.push(
          `seed ${seed}: the endpoint with character times answered: ${take.characters ? `${take.characters.characters.length} characters, ${times ? "which spell the text word for word" : "which do NOT spell the text as sent, so they are not used"}` : "audio, and no times in the documented form"}`,
        );
      } catch (error) {
        timedWorks = false;
        lines.push(`seed ${seed}: the endpoint with character times failed (${error instanceof Error ? error.message.slice(0, 160) : "the call failed"}); plain takes from here on`);
        audio = await voice.synthesize({ text, lang: "ro", signal, seed });
      }
    } else {
      audio = await voice.synthesize({ text, lang: "ro", signal, seed });
    }
    options.write?.(`seed-${seed}-as-made.mp3`, audio);
    const pcm = decodeTake(audio);
    if (!pcm) {
      lines.push(`seed ${seed}: the take could not be decoded (is ffmpeg here?)`);
      continue;
    }
    const byAudio = readPauses(pcm, PAUSE_RATE, text, null);
    const byTimes = times ? readPauses(pcm, PAUSE_RATE, text, times) : null;
    lines.push(`seed ${seed}, ${(pcm.length / PAUSE_RATE).toFixed(2)} s, read from the audio alone: ${said(byAudio)}`);
    if (times) lines.push(`seed ${seed}, read with the provider's times: ${said(byTimes)}`);
    const ends = agreedEnds(byAudio, byTimes);
    if (times) lines.push(`seed ${seed}: times and audio ${ends ? "place every sentence end at the same silence" : "do NOT place the sentence ends alike: the audio alone judges the take and its pauses are kept"}`);
    const read = byTimes && ends ? byTimes : byAudio;
    if (!read?.passes) continue;
    if (!ends || ends.length === 0) {
      lines.push(`seed ${seed} passes and is used with its own pauses`);
      return { ok: false, lines, audio };
    }
    const rewritten = rewritePauses(pcm, PAUSE_RATE, ends.map((end) => ({ ...(end.silence as Silence), target: end.target })));
    const sent = encodeTake(rewritten);
    if (!sent) {
      lines.push(`seed ${seed}: the rewritten take could not be encoded`);
      return { ok: false, lines, audio };
    }
    options.write?.(`seed-${seed}-pauses-set.mp3`, sent);
    const again = readPauses(decodeTake(sent) ?? rewritten, PAUSE_RATE, text, null);
    lines.push(`seed ${seed} is used. Pauses set: ${ends.map((end) => `after "${end.after}" ${end.was.toFixed(2)} s to ${end.target.toFixed(2)} s`).join(", ")}`);
    lines.push(`as sent on, ${(rewritten.length / PAUSE_RATE).toFixed(2)} s: ${said(again)}`);
    return { ok: Boolean(again?.passes), lines, audio: sent };
  }
  lines.push("no take passed");
  return { ok: false, lines, audio: null };
}

async function main(): Promise<void> {
  const pauses = takePausesFromEnv(process.env);
  if (!pauses) {
    console.error("Set ELEVENLABS_TALK_PAUSES=on (or =audio); ffmpeg is needed too.");
    process.exit(1);
  }
  const voice = voiceAdapterFromEnv(process.env, "talking");
  if (!voice) {
    console.error("The voice is not configured: ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID and a model are needed.");
    process.exit(1);
  }
  const spoken = process.argv.slice(2).filter((arg) => arg.trim() !== "");
  const dir = process.env.PAUSE_CHECK_DIR || path.join(os.tmpdir(), "pause-check");
  mkdirSync(dir, { recursive: true });
  const result = await checkPauses(voice, spoken.length > 0 ? spoken : CHECK_LINES, { timed: pauses.timed, brand: process.env.PAUSE_CHECK_BRAND || "Zmeu Energy", write: (name, audio) => writeFileSync(path.join(dir, name), audio) }).catch((error: unknown) => ({
    ok: false,
    lines: [error instanceof Error ? error.message : "the check failed"],
    audio: null,
  }));
  for (const line of result.lines) console.log(line);
  console.log(`${result.ok ? "OK" : "NOT OK"}. Takes are in ${dir}`);
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  await main();
}
