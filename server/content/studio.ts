// The song studio (docs/15-content-addon.md section 10): a song in, three concepts for creators
// out. No deal, no offer, no price. The artist and the label come from the one preset.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ContentPreviewSchema, STUDIO_PRESET, StudioPlanSchema, type StudioPlan, type StudioPlanRequest } from "../../shared/contracts";
import { fallbackFor } from "./fallback";
import { generateConcepts, type ConceptGenerator } from "./generate";
import type { SongInput } from "./input";

/** The one preset: a Global Records artist and one of their songs. Declared with the contracts so the page shows the same values. */
export { STUDIO_PRESET };

export function songInputFor(request: StudioPlanRequest): SongInput {
  return {
    kind: "song",
    lang: request.lang,
    artist: STUDIO_PRESET.artist,
    label: STUDIO_PRESET.label,
    song: request.song.replace(/\s+/g, " ").trim(),
    mood: request.mood.replace(/\s+/g, " ").trim(),
  };
}

/** Never throws: a failed or invalid generation is answered from the templates. */
export async function studioPlan(request: StudioPlanRequest, generate: ConceptGenerator = (input) => generateConcepts(input)): Promise<StudioPlan> {
  const input = songInputFor(request);
  const base = { artist: input.artist, label: input.label, song: input.song, mood: input.mood, lang: input.lang };
  let plan: StudioPlan = { ...base, source: "fallback", concepts: fallbackFor(input) };
  try {
    const generated = await generate(input);
    const parsed = StudioPlanSchema.safeParse({ ...base, source: generated.source, concepts: generated.concepts });
    if (parsed.success) plan = parsed.data;
    else console.error("[studio] the generated plan does not match the contract; using the templates.");
  } catch (error) {
    console.error("[studio] generating the plan failed; using the templates.", error);
  }
  return plan;
}

export interface StudioEntry {
  planId: string;
  plan: StudioPlan;
  input: SongInput;
}

export interface StudioPersistence {
  /** The plans read at boot, oldest first. */
  initial: StudioEntry[];
  /** Called with every kept plan after each change, and with none after a reset. */
  save: (entries: StudioEntry[]) => void;
}

/** A preview that was never asked for: what a restored plan answers when its clip is gone. */
const NO_STUDIO_PREVIEW = ContentPreviewSchema.parse({ status: "none", kind: null, url: null, posterUrl: null, saved: false });

const SongInputSchema = z.object({ kind: z.literal("song"), lang: z.enum(["ro", "en"]), artist: z.string(), label: z.string(), song: z.string(), mood: z.string() });
const StoredEntrySchema = z.object({ planId: z.string().min(1), plan: StudioPlanSchema, input: SongInputSchema });

/**
 * Write-through for the studio plans when DATA_DIR is set, like the content plans: a strategy
 * written before a redeploy is still there after it, with its finished clip. The file is
 * <DATA_DIR>/studio-plans.json, written atomically. At boot a plan whose clip file is gone, or
 * whose job was still running when the process stopped, comes back with no preview, so one can
 * be asked for again. A plan that no longer matches the contract is skipped.
 */
export function studioPlanPersistence(dir: string | undefined, clipExists: (url: string) => boolean): StudioPersistence | undefined {
  if (!dir) return undefined;
  const file = path.join(dir, "studio-plans.json");
  const initial: StudioEntry[] = [];
  if (existsSync(file)) {
    try {
      const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
      for (const candidate of Array.isArray(raw) ? raw : []) {
        const parsed = StoredEntrySchema.safeParse(candidate);
        if (!parsed.success) continue;
        const { planId, plan, input } = parsed.data;
        const preview = plan.preview;
        const kept = preview?.status === "ready" && preview.url !== null && clipExists(preview.url);
        const idle = !preview || preview.status === "none";
        initial.push({ planId, input, plan: kept || idle ? plan : { ...plan, preview: NO_STUDIO_PREVIEW, previewConceptId: null } });
      }
    } catch (error) {
      console.warn(`[store] could not read ${file}; studio plans start empty (${error instanceof Error ? error.message : "unknown error"}).`);
    }
  }
  let warned = false;
  const save = (entries: StudioEntry[]): void => {
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${file}.tmp`, JSON.stringify(entries));
      renameSync(`${file}.tmp`, file);
    } catch (error) {
      if (!warned) console.warn(`[store] DATA_DIR is not writable; studio plans are kept in memory only (${error instanceof Error ? error.message : "unknown error"}).`);
      warned = true;
    }
  };
  return { initial, save };
}

/**
 * Layer 2: the studio keeps the plans it answered, so a preview can be asked for one of their
 * concepts. The newest 50, cleared with the offers on reset; with DATA_DIR set they are also
 * written to a file and read back at boot.
 */
export class StudioPlanStore {
  private readonly plans = new Map<string, { plan: StudioPlan; input: SongInput }>();

  constructor(
    private readonly max = 50,
    private readonly persistence?: StudioPersistence,
  ) {
    for (const entry of (persistence?.initial ?? []).slice(-max)) this.plans.set(entry.planId, { plan: entry.plan, input: entry.input });
  }

  private changed(): void {
    this.persistence?.save([...this.plans.entries()].map(([planId, entry]) => ({ planId, ...entry })));
  }

  get size(): number {
    return this.plans.size;
  }

  add(planId: string, plan: StudioPlan, input: SongInput): StudioPlan {
    this.plans.set(planId, { plan, input });
    if (this.plans.size > this.max) this.plans.delete(this.plans.keys().next().value as string);
    this.changed();
    return plan;
  }

  get(planId: string): { plan: StudioPlan; input: SongInput } | undefined {
    return this.plans.get(planId);
  }

  /** Writes a new state of the plan. False when the plan is gone. */
  update(planId: string, change: Partial<StudioPlan>): boolean {
    const entry = this.plans.get(planId);
    if (!entry) return false;
    this.plans.set(planId, { ...entry, plan: { ...entry.plan, ...change } });
    this.changed();
    return true;
  }

  clear(): void {
    this.plans.clear();
    this.changed();
  }
}

/**
 * The name an uploaded excerpt of a song has on the volume, without its extension: the title in
 * lower case, diacritics stripped, everything that is not a letter or a digit turned into a
 * hyphen ("Morenito" gives `morenito`). At most 40 characters, as the upload route allows.
 */
export function songSlug(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

