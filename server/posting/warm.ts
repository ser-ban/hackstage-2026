// Saves samples of the posting-time call under data/cache/posting/: the app's own answer for an
// accepted offer of the seed, after it passed every guard untouched.
//
//   tsx server/posting/warm.ts                 every accepted offer of the seed that has no sample
//   tsx server/posting/warm.ts off_demo_tavo   only these offers
//   tsx server/posting/warm.ts --dry           print the answers, write nothing
//   tsx server/posting/warm.ts --force         also replace samples that already exist
//
// Needs the model step live (a key, AI_PARSE_MODEL, AI_RERANK_MODEL, optionally
// AI_CONTENT_MODEL). Text calls only: one per offer, up to three tries. A person reads every
// result before the files are committed: the guards cannot tell a good reason from a dull one.
import { existsSync } from "node:fs";
import path from "node:path";
import type { PostingWindow } from "../../shared/contracts";
import { createOpenAiAdapter } from "../ai/openai-adapter";
import { AiRuntime } from "../ai/runtime";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { inspectWindows } from "./guards";
import { postingInputFor } from "./input";
import { postingRequest, PostingOutputSchema } from "./prompt";
import { POSTING_FOLDER, writeSavedPosting } from "./saved";

const TRIES = 3;
const WANTED = 3;

const show = (window: PostingWindow) => `    ${window.day} ${window.from}-${window.to}  ${window.why}`;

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

  const named = process.argv.slice(2).filter((arg) => arg.startsWith("off_"));
  const offers = store
    .list()
    .filter((offer) => offer.status === "accepted")
    .filter((offer) => named.length === 0 || named.includes(offer.id));
  let written = 0;
  for (const offer of offers) {
    const file = path.join(DEFAULT_DATA_DIR, POSTING_FOLDER, `${offer.id}.json`);
    if (existsSync(file) && !force) {
      console.log(`${offer.id}: a sample exists. Kept (use --force to replace it).`);
      continue;
    }
    const input = postingInputFor(offer, dataset);
    console.log(`${offer.id}: ${offer.creator.name}, ${input.platform}, ${input.lang}`);
    let saved = false;
    for (let attempt = 1; attempt <= TRIES && !saved; attempt += 1) {
      try {
        const answer = (await ai.callModel(postingRequest(input), PostingOutputSchema)).data.windows;
        const report = inspectWindows(answer);
        // Only an answer that passed whole is written: no window dropped, none repaired.
        if (!report.windows || report.windows.length !== WANTED || report.problems.length > 0) {
          console.log(`  try ${attempt}: ${report.problems.join(" | ") || "not three windows"}`);
          continue;
        }
        report.windows.forEach((window) => console.log(show(window)));
        if (!dry) console.log(`  written: ${writeSavedPosting(DEFAULT_DATA_DIR, input, report.windows, new Date().toISOString())}`);
        saved = true;
        written += 1;
      } catch (error) {
        console.log(`  try ${attempt} failed: ${error instanceof Error ? error.message : error}`);
      }
    }
    if (!saved) console.log("  no sample: this offer answers with the rule of thumb until a run passes.");
  }
  console.log(`warm: ${written} of ${offers.length} ${dry ? "answers passed" : "samples written"}.`);
}

void main();
