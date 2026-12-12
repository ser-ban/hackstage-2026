// Saved runs of model call 3: the plans the stage shows are the same every time. One file per
// key under data/cache/content/ (a subfolder, so the brief cache of server/ai/cache.ts does not
// read them). Like the brief cache, a file records what it was made with, and a file made with
// another prompt or another input is ignored. Files are written only by server/content/warm.ts;
// a person reads every result before it is committed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ConceptSchema, type Concept } from "../../shared/contracts";
import { conceptProblem } from "./guards";
import { isSongInput, type ConceptInput } from "./input";
import { CONTENT_PROMPT_VERSION } from "./prompt";

export const SAVED_RUNS_FOLDER = path.join("cache", "content");

export const SavedRunSchema = z.object({
  key: z.string().min(1),
  promptVersion: z.string(),
  inputHash: z.string(),
  savedAt: z.string(),
  source: z.literal("ai"),
  concepts: z.array(ConceptSchema).length(3),
  /** What a person changed by hand after the run, if anything. */
  note: z.string().optional(),
});
export type SavedRun = z.infer<typeof SavedRunSchema>;

/** `off_demo_tavo` for a deal; `studio_<lang>_<song>` for a song. Also the file name. */
export function savedRunKey(input: ConceptInput): string {
  if (!isSongInput(input)) return input.offerId;
  const slug = input.song
    .normalize("NFD")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()
    .slice(0, 40);
  return `studio_${input.lang}_${slug || "song"}`;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, v]) => `${JSON.stringify(key)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Changes when anything the prompt is built from changes. */
export function inputHash(input: ConceptInput): string {
  // The persona note is a hint that came later; a run saved without it still answers.
  const { persona: _persona, ...hashed } = input as ConceptInput & { persona?: string };
  return createHash("sha256").update(canonical(hashed)).digest("hex").slice(0, 32);
}

export class SavedRuns {
  private readonly runs = new Map<string, SavedRun>();

  /** Reads <dataDir>/cache/content/*.json. A file that cannot be read is skipped with a warning. */
  static load(dataDir: string): SavedRuns {
    const saved = new SavedRuns();
    const dir = path.join(dataDir, SAVED_RUNS_FOLDER);
    if (!existsSync(dir)) return saved;
    for (const name of readdirSync(dir).filter((file) => file.endsWith(".json")).sort()) {
      try {
        const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
        if (run.promptVersion !== CONTENT_PROMPT_VERSION) {
          console.warn(`[content] saved run ${name} was made with another prompt (${run.promptVersion}): ignored. Run server/content/warm.ts.`);
          continue;
        }
        saved.runs.set(run.key, run);
      } catch (error) {
        console.warn(`[content] saved run ${name} could not be read: ignored.`, error instanceof Error ? error.message.slice(0, 200) : error);
      }
    }
    return saved;
  }

  get size(): number {
    return this.runs.size;
  }

  /** The concepts of a saved run by its key, whatever the input: what a saved clip of that key was made from. */
  concepts(key: string): Concept[] | null {
    return this.runs.get(key)?.concepts ?? null;
  }

  /** The saved concepts for exactly this input, or null. They still pass through the guards. */
  find(input: ConceptInput): Concept[] | null {
    const run = this.runs.get(savedRunKey(input));
    if (!run || run.inputHash !== inputHash(input)) return null;
    if (run.concepts.some((concept) => conceptProblem(concept, input) !== null)) return null;
    return run.concepts;
  }
}

/** Writes one saved run. Used by the warm script only. */
export function writeSavedRun(dataDir: string, input: ConceptInput, concepts: Concept[], savedAt: string, note?: string): string {
  const dir = path.join(dataDir, SAVED_RUNS_FOLDER);
  mkdirSync(dir, { recursive: true });
  const run: SavedRun = SavedRunSchema.parse({
    key: savedRunKey(input),
    promptVersion: CONTENT_PROMPT_VERSION,
    inputHash: inputHash(input),
    savedAt,
    source: "ai",
    concepts,
    ...(note ? { note } : {}),
  });
  const file = path.join(dir, `${run.key}.json`);
  writeFileSync(file, `${JSON.stringify(run, null, 2)}\n`);
  return file;
}
