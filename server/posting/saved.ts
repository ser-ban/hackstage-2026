// Saved samples of the posting-time call: what the stage shows is the same every time and needs
// no live call. One file per accepted offer under data/cache/posting/ (a subfolder, so the brief
// cache does not read it). A file records what it was made with, and one made with another prompt
// or another input is ignored. Files are written only by server/posting/warm.ts, from the model's
// own answer after it passed the guards; a person reads every result before it is committed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { PostingWindowSchema, type PostingWindow } from "../../shared/contracts";
import type { PostingInput } from "./input";
import { POSTING_PROMPT_VERSION } from "./prompt";

export const POSTING_FOLDER = path.join("cache", "posting");

export const SavedPostingSchema = z.object({
  key: z.string().min(1),
  promptVersion: z.string(),
  inputHash: z.string(),
  savedAt: z.string(),
  source: z.literal("ai"),
  windows: z.array(PostingWindowSchema).min(2).max(3),
});
export type SavedPosting = z.infer<typeof SavedPostingSchema>;

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, v]) => `${JSON.stringify(key)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Changes when anything the prompt is built from changes. */
export function postingInputHash(input: PostingInput): string {
  return createHash("sha256").update(canonical(input)).digest("hex").slice(0, 32);
}

export class SavedPostings {
  private readonly runs = new Map<string, SavedPosting>();

  /** Reads <dataDir>/cache/posting/*.json. A file that cannot be read is skipped with a warning. */
  static load(dataDir: string): SavedPostings {
    const saved = new SavedPostings();
    const dir = path.join(dataDir, POSTING_FOLDER);
    if (!existsSync(dir)) return saved;
    for (const name of readdirSync(dir).filter((file) => file.endsWith(".json")).sort()) {
      try {
        const run = SavedPostingSchema.parse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
        if (run.promptVersion !== POSTING_PROMPT_VERSION) {
          console.warn(`[posting] saved sample ${name} was made with another prompt (${run.promptVersion}): ignored. Run server/posting/warm.ts.`);
          continue;
        }
        saved.runs.set(run.key, run);
      } catch (error) {
        console.warn(`[posting] saved sample ${name} could not be read: ${(error as Error).message}`);
      }
    }
    return saved;
  }

  get size(): number {
    return this.runs.size;
  }

  /** The saved windows for exactly this input, or null. */
  find(input: PostingInput): PostingWindow[] | null {
    const run = this.runs.get(input.offerId);
    return run && run.inputHash === postingInputHash(input) ? run.windows : null;
  }
}

export function writeSavedPosting(dataDir: string, input: PostingInput, windows: PostingWindow[], savedAt: string): string {
  const dir = path.join(dataDir, POSTING_FOLDER);
  mkdirSync(dir, { recursive: true });
  const run: SavedPosting = SavedPostingSchema.parse({ key: input.offerId, promptVersion: POSTING_PROMPT_VERSION, inputHash: postingInputHash(input), savedAt, source: "ai", windows });
  const file = path.join(dir, `${run.key}.json`);
  writeFileSync(file, `${JSON.stringify(run, null, 2)}\n`);
  return file;
}
