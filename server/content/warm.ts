// Saves the stage runs of model call 3 under data/cache/content/: the content plans of
// off_demo_tavo and off_demo_ada and the studio preset in English and Romanian.
//
//   tsx server/content/warm.ts            write the four files
//   tsx server/content/warm.ts --dry      print the answers, write nothing
//   tsx server/content/warm.ts <key> ...  only these keys (off_demo_tavo, studio_en_morenito, ...)
//   tsx server/content/warm.ts --force    also replace saved runs that already exist
//
// A saved run that exists is never overwritten without --force: its text is tied to a saved clip
// and a recorded voice (data/media/), and a new run would detach them without a word.
//
// Needs the model step live (a key, AI_PARSE_MODEL, AI_RERANK_MODEL, optionally
// AI_CONTENT_MODEL). Only an answer that passed every guard untouched is written. A person reads
// every result before the files are committed. Re-run after any change to prompt.ts or the data.
import { existsSync } from "node:fs";
import path from "node:path";
import { STUDIO_PRESET } from "../../shared/contracts";
import { createOpenAiAdapter } from "../ai/openai-adapter";
import { AiRuntime } from "../ai/runtime";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { inspectConcepts } from "./guards";
import { contentInputFor, type ConceptInput } from "./input";
import { conceptsRequest, ConceptsOutputSchema } from "./prompt";
import { SAVED_RUNS_FOLDER, savedRunKey, writeSavedRun } from "./saved-runs";
import { songInputFor } from "./studio";

const STAGE_OFFERS = ["off_demo_tavo", "off_demo_ada"];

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
  for (const id of STAGE_OFFERS) {
    const offer = store.get(id);
    if (!offer || offer.status !== "accepted") {
      console.log(`warm: ${id} is not an accepted offer of the seed. Skipped.`);
      continue;
    }
    inputs.push(contentInputFor(offer, dataset));
  }
  for (const lang of ["en", "ro"] as const) inputs.push(songInputFor({ song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood, lang }));

  // Keys given on the command line limit the run: `tsx server/content/warm.ts off_demo_tavo`.
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  let failed = 0;
  for (const input of inputs) {
    const key = savedRunKey(input);
    if (only.length > 0 && !only.includes(key)) continue;
    if (!dry && !force && existsSync(path.join(DEFAULT_DATA_DIR, SAVED_RUNS_FOLDER, `${key}.json`))) {
      console.log(`${key}: a saved run exists and is kept. Its clip and voice are tied to it; use --force to replace it.`);
      continue;
    }
    // Up to three tries for an answer that needs no template.
    let written = false;
    for (let attempt = 1; attempt <= 3 && !written; attempt += 1) {
      try {
        const result = await ai.callModel(conceptsRequest(input), ConceptsOutputSchema);
        const report = inspectConcepts(result.data.concepts, input);
        if (report.source !== "ai" || report.problems.length > 0) {
          console.log(`${key}: try ${attempt}, ${result.ms} ms, not clean: ${report.problems.join(" | ")}`);
          continue;
        }
        console.log(`\n${key}: ${result.ms} ms${dry ? " (dry run)" : ""}`);
        for (const c of report.concepts) {
          console.log(`  [${c.id} ${c.format}] ${c.title}\n    hook: ${c.hook}\n    says: ${c.voiceover.join(" | ")}\n    beats: ${c.beats.join(" | ")}\n    on screen: ${c.onScreenText.join(" | ")}\n    caption: ${c.caption}\n    sound: ${c.sound}\n    why: ${c.whyItFits}`);
        }
        if (!dry) console.log(`  written: ${writeSavedRun(DEFAULT_DATA_DIR, input, report.concepts, new Date().toISOString())}`);
        written = true;
      } catch (error) {
        console.log(`${key}: try ${attempt} failed: ${error instanceof Error ? error.message : error}`);
      }
    }
    if (!written) failed += 1;
  }
  process.exit(failed === 0 ? 0 : 1);
}

void main();
