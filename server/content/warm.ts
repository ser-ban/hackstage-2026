// Saves the stage runs of model call 3 under data/cache/content/: the content plans of
// off_demo_tavo and off_demo_ada and the studio preset in English and Romanian.
//
//   tsx server/content/warm.ts            write the files that do not exist yet
//   tsx server/content/warm.ts --dry      print the answers, write nothing
//   tsx server/content/warm.ts <key> ...  only these keys (off_demo_tavo, studio_en_morenito, ...)
//                                         An accepted seed offer that is named is warmed as well
//                                         (off_seed_...): the deals of the gallery clips.
//   tsx server/content/warm.ts --force    also replace saved runs that already exist
//   tsx server/content/warm.ts <key> --words k1,k3
//                                         only the creator's own words of these concepts of one
//                                         saved run, after a person has read it and wants another
//                                         take: the caption and on-screen texts, and the spoken
//                                         lines when no voice is recorded. Nothing else changes.
//   ... --words k1 --new-voice [--max-words 20]
//                                         also the spoken lines of a concept whose voice is
//                                         recorded. The voice then has to be recorded again
//                                         (revoice.ts, or talk-clip.ts for a talking clip);
//                                         --max-words keeps the lines short enough for the clip.
//
// A saved run that exists is never overwritten without --force. With --force, a concept that has
// a saved clip in data/media/manifest.json stays: its format, hook and beats are what the clip
// shows, and when a voice is recorded its spoken lines are what the voice says. Only its caption
// and on-screen texts are written again (and its spoken lines when no voice is recorded), by a
// second, smaller call. The other concepts of the run are written new, clear of the kept ones.
// The clip rows of the run then carry today's prompt version, since the concepts they belong to
// are unchanged in everything the footage and the voice were made from.
//
// Needs the model step live (a key, AI_PARSE_MODEL, AI_RERANK_MODEL, optionally
// AI_CONTENT_MODEL). Text calls only. Only an answer that passed every guard untouched is
// written. A person reads every result before the files are committed: the guards cannot tell a
// good line from a dull one.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ConceptSchema, isPreviewableFormat, STUDIO_PRESET, type Concept, type ConceptFormat } from "../../shared/contracts";
import { createOpenAiAdapter } from "../ai/openai-adapter";
import { AiRuntime } from "../ai/runtime";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { borrowsExampleIdea, isExampleLine, isPlainDescription, voiceProblem } from "./creator-voice";
import { conceptProblem, inspectConcepts, normaliseConcept } from "./guards";
import { contentInputFor, isSongInput, type ConceptInput } from "./input";
import { CONTENT_PROMPT_VERSION, conceptsRequest, ConceptsOutputSchema, voiceCopyRequest, VoiceCopyOutputSchema } from "./prompt";
import { conceptHash, MEDIA_FOLDER, MEDIA_MANIFEST, MediaManifestSchema } from "./saved-clips";
import { SAVED_RUNS_FOLDER, savedRunKey, SavedRunSchema, writeSavedRun } from "./saved-runs";
import { SONG_GROUPS } from "./song-templates";
import { songInputFor } from "./studio";

const STAGE_OFFERS = ["off_demo_tavo", "off_demo_ada"];
const TRIES = 3;

const show = (c: Concept) =>
  `  [${c.id} ${c.format}] ${c.title}\n    hook: ${c.hook}\n    says: ${c.voiceover.join(" | ")}\n    beats: ${c.beats.join(" | ")}\n    on screen: ${c.onScreenText.join(" | ")}\n    caption: ${c.caption}\n    sound: ${c.sound}\n    why: ${c.whyItFits}`;

const spokenKey = (line: string) => line.toLocaleLowerCase("ro").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const songGroup = (format: ConceptFormat) => Object.entries(SONG_GROUPS).find(([, formats]) => (formats as readonly string[]).includes(format))?.[0] ?? null;

/** Why three concepts are not a plan, or null: distinct formats, the mix of kinds, no shared spoken line. */
function planProblem(concepts: Concept[], input: ConceptInput): string | null {
  if (new Set(concepts.map((c) => c.format)).size !== 3) return "a format is used twice";
  if (isSongInput(input)) {
    const groups = concepts.map((c) => songGroup(c.format));
    if (groups.includes(null) || new Set(groups).size !== 3) return "not one movement, one routine and one faceless format";
  } else {
    const faceless = concepts.filter((c) => isPreviewableFormat(c.format)).length;
    if (faceless === 0 || faceless === 3) return "not a mix of faceless and on-camera formats";
  }
  const lines = concepts.flatMap((c) => c.voiceover.map(spokenKey));
  if (new Set(lines).size !== lines.length) return "a spoken line is in two concepts";
  return concepts.map((c) => conceptProblem(c, input)).find((problem) => problem !== null) ?? null;
}

/** Every way to take `count` items of a list, in order. */
function picks<T>(items: T[], count: number): T[][] {
  if (count === 0) return [[]];
  return items.flatMap((item, i) => picks([...items.slice(0, i), ...items.slice(i + 1)], count - 1).map((rest) => [item, ...rest]));
}

async function main(): Promise<void> {
  const dry = process.argv.includes("--dry");
  const force = process.argv.includes("--force");
  const dataset = loadDataset();
  const store = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "warm" });
  const adapters = process.env.OPENAI_API_KEY ? [createOpenAiAdapter({ apiKey: process.env.OPENAI_API_KEY })] : [];
  const ai = new AiRuntime({ env: process.env, adapters });
  if (!ai.shouldCallModel()) {
    console.log("warm: the model step is not live (a key, AI_PARSE_MODEL and AI_RERANK_MODEL are needed). Nothing written.");
    process.exit(1);
  }

  const inputs: ConceptInput[] = [];
  // An accepted seed offer named on the command line is warmed too: the deals of the gallery clips.
  const named = process.argv.slice(2).filter((arg) => arg.startsWith("off_"));
  for (const id of [...new Set([...STAGE_OFFERS, ...named])]) {
    const offer = store.get(id);
    if (!offer || offer.status !== "accepted") {
      console.log(`warm: ${id} is not an accepted offer of the seed. Skipped.`);
      continue;
    }
    inputs.push(contentInputFor(offer, dataset));
  }
  for (const lang of ["en", "ro"] as const) inputs.push(songInputFor({ song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood, lang }));

  const manifestPath = path.join(DEFAULT_DATA_DIR, MEDIA_FOLDER, MEDIA_MANIFEST);
  const clips = existsSync(manifestPath) ? MediaManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8"))).clips : [];

  /** The creator's own words of a kept concept, written again; the plan and a recorded voice stay. */
  const refreshed = async (input: ConceptInput, concept: Concept, recorded: boolean, siblings: Concept[] = [], maxWords?: number): Promise<Concept | null> => {
    const others = siblings.filter((other) => other.id !== concept.id).flatMap((other) => [...other.voiceover, ...other.onScreenText, other.caption]);
    for (let attempt = 1; attempt <= TRIES; attempt += 1) {
      try {
        const out = (await ai.callModel(voiceCopyRequest(input, concept, recorded, others, maxWords), VoiceCopyOutputSchema)).data;
        const spokenWords = out.voiceover.join(" ").split(/\s+/).filter(Boolean).length;
        if (!recorded && maxWords && spokenWords > maxWords) {
          console.log(`    ${concept.id}: own words, try ${attempt}: ${spokenWords} spoken words, more than ${maxWords}: ${out.voiceover.join(" | ")}`);
          continue;
        }
        const tidied = normaliseConcept({ ...concept, onScreenText: out.onScreenText, caption: out.caption, voiceover: recorded ? concept.voiceover : out.voiceover }, concept.id, input);
        const parsed = ConceptSchema.safeParse(tidied);
        const next = parsed.success ? parsed.data : null;
        const names = isSongInput(input) ? [input.song] : [input.brandName];
        const problem = !next
          ? "the answer does not fit the contract"
          : (conceptProblem(next, input) ??
            (recorded
              ? [...next.onScreenText, next.caption].some(isExampleLine) || borrowsExampleIdea({ ...next, voiceover: [] })
                ? "a line or an idea taken from the prompt's examples"
                : isPlainDescription(next.caption.replace(/#[\p{L}\p{N}_]+/gu, " "), next, names)
                  ? "the caption only describes the video"
                  : null
              : (voiceProblem(next, input) ?? (borrowsExampleIdea(next) ? "an idea taken from the prompt's examples" : null))));
        if (!problem && next) return next;
        console.log(`    ${concept.id}: own words, try ${attempt}: ${problem}`);
      } catch (error) {
        console.log(`    ${concept.id}: own words, try ${attempt} failed: ${error instanceof Error ? error.message : error}`);
      }
    }
    return null;
  };

  // Keys given on the command line limit the run: `tsx server/content/warm.ts off_demo_tavo`.
  const wordsAt = process.argv.indexOf("--words");
  const wordsOf = wordsAt >= 0 ? (process.argv[wordsAt + 1] ?? "").split(",").filter(Boolean) : [];
  const newVoice = process.argv.includes("--new-voice");
  const maxWordsAt = process.argv.indexOf("--max-words");
  const maxWords = maxWordsAt >= 0 && /^\d{1,2}$/.test(process.argv[maxWordsAt + 1] ?? "") ? Number(process.argv[maxWordsAt + 1]) : undefined;
  const only = process.argv.slice(2).filter((arg, i, all) => !arg.startsWith("--") && all[i - 1] !== "--words" && all[i - 1] !== "--max-words");
  let failed = 0;
  for (const input of inputs) {
    const key = savedRunKey(input);
    if (only.length > 0 && !only.includes(key)) continue;
    const file = path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${key}.json`);
    if (wordsOf.length > 0) {
      // Another take of the creator's own words of some concepts; the plan and every other concept stay.
      if (only.length !== 1 || !existsSync(file)) {
        console.log("warm: --words needs one key that has a saved run.");
        process.exit(1);
      }
      const run = SavedRunSchema.parse(JSON.parse(readFileSync(file, "utf8")));
      const recordedIds = clips.filter((clip) => clip.key === key && (clip.kind === "talking" || clip.voice !== null)).map((clip) => clip.conceptId as string);
      const next: Concept[] = [];
      for (const concept of run.concepts) {
        const again = wordsOf.includes(concept.id) ? await refreshed(input, concept, !newVoice && recordedIds.includes(concept.id), run.concepts, maxWords) : concept;
        if (!again) {
          console.log(`${key}: no clean take for ${concept.id}. Nothing written.`);
          process.exit(1);
        }
        next.push(again);
      }
      const problem = planProblem(next, input);
      if (problem) {
        console.log(`${key}: the new lines do not make a plan (${problem}). Nothing written.`);
        process.exit(1);
      }
      console.log(`\n${key}${dry ? " (dry run)" : ""}; own words written again: ${wordsOf.join(", ")}${newVoice ? ". The spoken lines of a recorded concept changed: record its voice again." : ""}`);
      for (const concept of next) if (wordsOf.includes(concept.id)) console.log(show(concept));
      if (!dry) writeSavedRun(DEFAULT_DATA_DIR, input, next, new Date().toISOString(), run.note);
      continue;
    }
    if (!dry && !force && existsSync(file)) {
      console.log(`${key}: a saved run exists and is kept. Its clip and voice are tied to it; use --force to replace it.`);
      continue;
    }
    // The concepts that stay: the ones a saved clip was made from.
    const old = existsSync(file) ? SavedRunSchema.parse(JSON.parse(readFileSync(file, "utf8"))).concepts : [];
    const kept = old.filter((concept) => clips.some((clip) => clip.key === key && clip.conceptId === concept.id && clip.conceptHash === conceptHash(concept)));
    const isRecorded = (concept: Concept) => clips.some((clip) => clip.key === key && clip.conceptId === concept.id && (clip.kind === "talking" || clip.voice !== null));
    const free = (["k1", "k2", "k3"] as const).filter((id) => !kept.some((concept) => concept.id === id));

    // Up to three tries for an answer that needs no template.
    let final: Concept[] | null = null;
    for (let attempt = 1; attempt <= TRIES && !final; attempt += 1) {
      try {
        const result = await ai.callModel(conceptsRequest(input, kept), ConceptsOutputSchema);
        const report = inspectConcepts(result.data.concepts, input);
        if (report.source !== "ai" || report.problems.length > 0) {
          console.log(`${key}: try ${attempt}, ${result.ms} ms, not clean: ${report.problems.join(" | ")}`);
          continue;
        }
        // A saved run is held to more than a live plan: no idea of the prompt's examples in other words.
        const borrowed = report.concepts.find(borrowsExampleIdea);
        if (borrowed) {
          console.log(`${key}: try ${attempt}, ${result.ms} ms: ${borrowed.id} borrows an idea of the prompt's examples: ${borrowed.voiceover.join(" | ")} / ${borrowed.caption}`);
          continue;
        }
        if (kept.length === 0) {
          final = report.concepts;
          continue;
        }
        // The new concepts fill the free slots, in the first order that makes a plan with the kept ones.
        const usable = report.concepts.filter((concept) => !kept.some((mine) => mine.format === concept.format));
        const plan = picks(usable, free.length)
          .map((chosen) => [...kept, ...chosen.map((concept, i) => ({ ...concept, id: free[i] }))].sort((a, b) => a.id.localeCompare(b.id)))
          .find((concepts) => planProblem(concepts, input) === null);
        if (!plan) console.log(`${key}: try ${attempt}, ${result.ms} ms: the new concepts do not make a plan with the kept ones.`);
        else final = plan;
      } catch (error) {
        console.log(`${key}: try ${attempt} failed: ${error instanceof Error ? error.message : error}`);
      }
    }
    // The kept concepts get their own words again; a recorded voice stays word for word.
    if (final && kept.length > 0) {
      const next: Concept[] = [];
      for (const concept of final) {
        if (!kept.some((mine) => mine.id === concept.id)) next.push(concept);
        else {
          const again = await refreshed(input, concept, isRecorded(concept), final);
          if (!again) {
            final = null;
            break;
          }
          next.push(again);
        }
      }
      if (final) final = planProblem(next, input) === null ? next : null;
    }
    if (!final) {
      console.log(`${key}: no clean plan in ${TRIES} tries. Nothing written.`);
      failed += 1;
      continue;
    }

    const keptIds = kept.map((concept) => concept.id);
    console.log(`\n${key}${dry ? " (dry run)" : ""}${keptIds.length > 0 ? `; kept with their clip: ${keptIds.join(", ")}` : ""}`);
    for (const concept of final) console.log(show(concept));
    if (dry) continue;
    const note =
      keptIds.length > 0
        ? `Written again with prompt ${CONTENT_PROMPT_VERSION}. Kept as they were, because a saved clip was made from them: the format, hook and beats of ${keptIds.join(" and ")}, and their spoken lines where a voice is recorded. Their caption and on-screen texts are new. The other concepts are new.`
        : undefined;
    console.log(`  written: ${writeSavedRun(DEFAULT_DATA_DIR, input, final, new Date().toISOString(), note)}`);
    // The clips of this run belong to concepts that did not change in what they were made from.
    if (keptIds.length > 0) {
      const raw = JSON.parse(readFileSync(manifestPath, "utf8")) as { clips: Array<{ key: string; contentPromptVersion: string }> };
      for (const clip of raw.clips) if (clip.key === key) clip.contentPromptVersion = CONTENT_PROMPT_VERSION;
      writeFileSync(manifestPath, `${JSON.stringify(raw, null, 2)}\n`);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
}

void main();
