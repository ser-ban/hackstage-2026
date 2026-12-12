// pnpm probe [--task parse|rerank] [--runs 3] <model id> [<model id> ...]
// Lists how many models the key can call, then times a small strict-schema request on each named
// candidate and prints p50, worst and how many answers passed the schema. Model ids are given on
// the command line only: none is written in this repository. Needs OPENAI_API_KEY.
import { createOpenAiAdapter } from "../server/ai/openai-adapter";
import { candidateLine, PARSE_SYSTEM, parseUser, RERANK_SYSTEM, rerankUser } from "../server/ai/prompts";
import {
  ALIASES,
  PARSE_JSON_SCHEMA,
  PARSE_SCHEMA_NAME,
  ParseOutputSchema,
  RERANK_JSON_SCHEMA,
  RERANK_SCHEMA_NAME,
  RerankOutputSchema,
} from "../server/ai/schemas";
import { ModelError, type ModelRequest } from "../server/ai/types";
import { Matcher } from "../server/match/matcher";
import { loadDataset } from "../server/store/dataset";

const args = process.argv.slice(2);
const option = (name: string, fallback: string): string => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 && args[at + 1] ? args.splice(at, 2)[1] : fallback;
};
const task = option("task", "parse") === "rerank" ? "rerank" : "parse";
const runs = Math.max(1, Number(option("runs", "3")) || 3);
const timeoutMs = Number(option("timeout", "20000")) || 20_000;
const models = args.filter((arg) => !arg.startsWith("--"));

const SHORT_BRIEF = "Căutăm doi creatori de food din Cluj pentru un restaurant nou. TikTok, buget 3.000 EUR.";

async function main(): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.log("probe: OPENAI_API_KEY is not set. Nothing to probe.");
    return;
  }
  const baseURL = process.env.OPENAI_BASE_URL || undefined;
  try {
    const res = await fetch(`${baseURL ?? "https://api.openai.com/v1"}/models`, { headers: { authorization: `Bearer ${apiKey}` } });
    const body = (await res.json()) as { data?: Array<{ id: string }> };
    const ids = (body.data ?? []).map((m) => m.id);
    console.log(`probe: the key can call ${ids.length} models.`);
    for (const model of models) if (!ids.includes(model)) console.log(`  not in the list: ${model}`);
  } catch (error) {
    console.log(`probe: the model list could not be read (${(error as Error).message}).`);
  }
  if (models.length === 0) {
    console.log("probe: name the candidate model ids on the command line to time them.");
    return;
  }

  const dataset = loadDataset();
  const matcher = new Matcher(dataset);
  const s01 = dataset.sampleBriefs.find((sample) => sample.id === "s01");
  let request: ModelRequest;
  let aliasToName = new Map<string, string>();
  if (task === "parse") {
    request = { task, system: PARSE_SYSTEM, user: parseUser(SHORT_BRIEF), schemaName: PARSE_SCHEMA_NAME, jsonSchema: PARSE_JSON_SCHEMA, maxOutputTokens: 500, timeoutMs };
  } else {
    const brief = matcher.parseText(s01 ? s01.text : SHORT_BRIEF);
    const { coverage, candidates } = matcher.match(brief);
    const lines = candidates.map((v, i) => candidateLine(ALIASES[i], v));
    aliasToName = new Map(candidates.map((v, i) => [ALIASES[i], v.entry.profile.card.id]));
    request = { task, system: RERANK_SYSTEM, user: rerankUser(brief, coverage.level, { roster: 8, index: 0 }, lines), schemaName: RERANK_SCHEMA_NAME, jsonSchema: RERANK_JSON_SCHEMA, maxOutputTokens: 1400, timeoutMs };
  }
  const schema = task === "parse" ? ParseOutputSchema : RerankOutputSchema;

  const adapter = createOpenAiAdapter({ apiKey, baseURL });
  const rows: string[][] = [["model", "p50 ms", "worst ms", `valid/${runs}`, "temperature", "reasoning", "note"]];
  const samples: string[] = [];
  for (const model of models) {
    const times: number[] = [];
    let valid = 0;
    let note = "";
    for (let run = 0; run < runs; run += 1) {
      const started = Date.now();
      try {
        const answer = await adapter.call({ request, model, signal: AbortSignal.timeout(timeoutMs) });
        times.push(Date.now() - started);
        const parsed = schema.safeParse(answer.data);
        if (parsed.success) valid += 1;
        else note = `schema: ${parsed.error.issues[0]?.path.join(".")} ${parsed.error.issues[0]?.message}`;
        if (run === 0) {
          const text =
            task === "parse"
              ? JSON.stringify(answer.data)
              : (answer.data as { roster: Array<{ id: string; reason: string; caveat: string | null }> }).roster
                  .map((pick) => `    ${aliasToName.get(pick.id) ?? pick.id}: ${pick.reason}${pick.caveat ? ` [caveat: ${pick.caveat}]` : ""}`)
                  .join("\n");
          samples.push(`${model} (first answer${answer.usage ? `, ${answer.usage.inputTokens} in / ${answer.usage.outputTokens} out tokens` : ""}):\n${task === "parse" ? `    ${text}` : text}`);
        }
      } catch (error) {
        times.push(Date.now() - started);
        note = error instanceof ModelError ? `${error.kind}: ${error.message.slice(0, 110)}` : (error as Error).message.slice(0, 110);
      }
    }
    const sorted = [...times].sort((a, b) => a - b);
    const settings = adapter.settingsFor(model);
    rows.push([
      model,
      String(sorted[Math.floor((sorted.length - 1) / 2)]),
      String(sorted[sorted.length - 1]),
      `${valid}/${runs}`,
      settings.temperature === null ? "omitted" : String(settings.temperature),
      settings.reasoningEffort ?? "omitted",
      note,
    ]);
  }

  console.log(`\nprobe: task ${task}, ${runs} runs each, timeout ${timeoutMs} ms`);
  const widths = rows[0].map((_, col) => Math.max(...rows.map((row) => row[col].length)));
  for (const row of rows) console.log(row.map((cell, col) => cell.padEnd(widths[col])).join("  "));
  console.log(`\n${samples.join("\n\n")}`);
}

main().catch((error) => {
  console.error("probe failed:", error);
  process.exit(1);
});
