// pnpm cache:warm [sampleId ...]
// Runs the rehearsed sample briefs of data/seed/briefs.json through the live pipeline and writes
// one file per sample under data/cache/. A person reads every result before the files are
// committed. Needs OPENAI_API_KEY, AI_PARSE_MODEL and AI_RERANK_MODEL; with none it writes nothing.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CacheFileSchema, parseKey, shortlistKey, type CacheFile } from "../server/ai/cache";
import { createOpenAiAdapter } from "../server/ai/openai-adapter";
import { BriefPipeline } from "../server/ai/pipeline";
import { PROMPT_VERSION } from "../server/ai/prompts";
import { AiRuntime } from "../server/ai/runtime";
import { Matcher } from "../server/match/matcher";
import { DEFAULT_DATA_DIR, loadDataset } from "../server/store/dataset";

async function main(): Promise<void> {
  const only = process.argv.slice(2);
  const dataset = loadDataset();
  const adapters = process.env.OPENAI_API_KEY ? [createOpenAiAdapter({ apiKey: process.env.OPENAI_API_KEY })] : [];
  const ai = new AiRuntime({ env: process.env, adapters });
  if (!ai.shouldCallModel()) {
    console.log("cache:warm: the model step is not live (key, AI_PARSE_MODEL and AI_RERANK_MODEL are needed). Nothing written.");
    process.exit(1);
  }
  // No cache here: every sample goes through the live calls.
  const pipeline = new BriefPipeline(new Matcher(dataset), ai);
  const dir = path.join(DEFAULT_DATA_DIR, "cache");
  mkdirSync(dir, { recursive: true });

  let failed = 0;
  const samples = dataset.sampleBriefs.filter((sample) => only.length === 0 || only.includes(sample.id));
  for (const sample of samples) {
    const parse = await pipeline.parse(sample.text, Date.now());
    const shortlist =
      parse.source === "ai" && parse.candidates.length > 0
        ? await pipeline.shortlist(parse.brief, parse.candidates.map((c) => c.id), Date.now())
        : null;
    if (parse.source !== "ai" || !shortlist || shortlist.source !== "ai") {
      failed += 1;
      console.log(`\n${sample.id}: NOT written. parse ${parse.source}, shortlist ${shortlist ? shortlist.source : "not run"}.`);
      continue;
    }
    const file: CacheFile = CacheFileSchema.parse({
      dataVersion: dataset.dataVersion,
      promptVersion: PROMPT_VERSION,
      sampleId: sample.id,
      text: sample.text,
      warmedAt: new Date().toISOString(),
      parse,
      shortlist,
    });
    writeFileSync(path.join(dir, `${sample.id}.json`), `${JSON.stringify(file, null, 2)}\n`);

    console.log(`\n${sample.id}: written to data/cache/${sample.id}.json`);
    console.log(`  keys: parse ${parseKey(sample.text)}, shortlist ${shortlistKey(parse.brief, parse.candidates.map((c) => c.id))}`);
    console.log(`  brief: ${JSON.stringify(parse.brief)}`);
    console.log(`  coverage: ${parse.coverage.level}, ${parse.coverage.strictMatches} strict, ${parse.candidates.length} candidates; parse ${parse.tookMs} ms, shortlist ${shortlist.tookMs} ms`);
    for (const item of shortlist.roster) {
      console.log(`  ${item.rank}. ${item.creator.name} (${item.creator.id}) [${item.fitLevel}, ${item.reasonSource}] ${item.reason}${item.caveat ? ` (caveat: ${item.caveat})` : ""}`);
    }
    for (const item of shortlist.index) {
      console.log(`  index ${item.rank}. ${item.creator.name} [${item.fitLevel}, ${item.reasonSource}] ${item.reason}`);
    }
  }
  console.log(`\ncache:warm: ${samples.length - failed} of ${samples.length} sample(s) written. Read every reason before committing data/cache/.`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("cache:warm failed:", error);
  process.exit(1);
});
