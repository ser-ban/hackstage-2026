// The two cache layers of the brief pipeline (docs/05-ai-pipeline.md section 9).
// Memory: an LRU of 500 per call, filled by every successful live call, gone with the process.
// Committed: files under data/cache/, written only by `pnpm cache:warm` and read at boot; each
// file records the dataVersion and promptVersion it was made with, and a mismatch invalidates it.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ParsedBriefSchema,
  ParseResponseSchema,
  ShortlistSchema,
  type ParsedBrief,
  type ParseResponse,
  type Shortlist,
} from "../../shared/contracts";
import { normalizeText } from "../../shared/format";

const MEMORY_MAX = 500;

const hash = (text: string): string => createHash("sha256").update(text).digest("hex").slice(0, 32);

/** Parse key: the text normalised (NFD, marks stripped, lowercase), whitespace collapsed, trailing punctuation removed. */
export function parseKey(text: string): string {
  const normal = normalizeText(text).replace(/\s+/g, " ").trim().replace(/[\s.,;:!?…]+$/u, "");
  return hash(normal);
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, v]) => `${JSON.stringify(key)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Shortlist key: the canonical ParsedBrief JSON plus the sorted candidate ids. */
export function shortlistKey(brief: ParsedBrief, candidateIds: string[]): string {
  return hash(`${canonical(ParsedBriefSchema.parse(brief))}|${[...new Set(candidateIds)].sort().join(",")}`);
}

/** One committed cache file: a rehearsed brief with both of its answers. */
export const CacheFileSchema = z.object({
  dataVersion: z.string(),
  promptVersion: z.string(),
  sampleId: z.string(),
  text: z.string(),
  warmedAt: z.string(),
  parse: ParseResponseSchema,
  shortlist: ShortlistSchema,
});
export type CacheFile = z.infer<typeof CacheFileSchema>;

class Lru<T> {
  private readonly items = new Map<string, T>();
  get(key: string): T | undefined {
    const value = this.items.get(key);
    if (value !== undefined) {
      this.items.delete(key);
      this.items.set(key, value);
    }
    return value;
  }
  set(key: string, value: T): void {
    this.items.delete(key);
    this.items.set(key, value);
    if (this.items.size > MEMORY_MAX) this.items.delete(this.items.keys().next().value as string);
  }
  get size(): number {
    return this.items.size;
  }
}

export class ResultCache {
  private readonly memoryParse = new Lru<ParseResponse>();
  private readonly memoryShortlist = new Lru<Shortlist>();
  private readonly committedParse = new Map<string, ParseResponse>();
  private readonly committedShortlist = new Map<string, Shortlist>();

  constructor(private readonly versions: { dataVersion: string; promptVersion: string }) {}

  /** Reads data/cache/*.json. A file made with other data or other prompts is skipped. */
  loadCommitted(dir: string): { loaded: number; skipped: number } {
    let loaded = 0;
    let skipped = 0;
    if (!existsSync(dir)) return { loaded, skipped };
    for (const name of readdirSync(dir).filter((file) => file.endsWith(".json")).sort()) {
      try {
        const file = CacheFileSchema.parse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
        if (file.dataVersion !== this.versions.dataVersion || file.promptVersion !== this.versions.promptVersion) {
          skipped += 1;
          console.warn(`[cache] ${name} was made with other data or prompts (${file.dataVersion}, ${file.promptVersion}): ignored. Run pnpm cache:warm.`);
          continue;
        }
        this.committedParse.set(parseKey(file.text), file.parse);
        this.committedShortlist.set(shortlistKey(file.parse.brief, file.parse.candidates.map((c) => c.id)), file.shortlist);
        loaded += 1;
      } catch (error) {
        skipped += 1;
        console.warn(`[cache] ${name} could not be read: ignored.`, error instanceof Error ? error.message.slice(0, 200) : error);
      }
    }
    return { loaded, skipped };
  }

  /** Memory first, then the committed files. A hit keeps the source it was stored with. */
  getParse(text: string): ParseResponse | null {
    const key = parseKey(text);
    return this.memoryParse.get(key) ?? this.committedParse.get(key) ?? null;
  }

  setParse(text: string, response: ParseResponse): void {
    this.memoryParse.set(parseKey(text), response);
  }

  getShortlist(brief: ParsedBrief, candidateIds: string[]): Shortlist | null {
    const key = shortlistKey(brief, candidateIds);
    return this.memoryShortlist.get(key) ?? this.committedShortlist.get(key) ?? null;
  }

  setShortlist(brief: ParsedBrief, candidateIds: string[], response: Shortlist): void {
    this.memoryShortlist.set(shortlistKey(brief, candidateIds), response);
  }

  sizes(): { memory: number; committed: number } {
    return { memory: this.memoryParse.size + this.memoryShortlist.size, committed: this.committedParse.size + this.committedShortlist.size };
  }
}
