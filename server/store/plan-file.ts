// Write-through for the content plans when DATA_DIR is set: the plans, their approval, the media
// policy and the state of the preview survive a restart, like the offers do. The file is
// <DATA_DIR>/content-plans.json, written atomically (temp file, then rename).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ContentPlanSchema, type ContentPlan } from "../../shared/contracts";

export interface PlanPersistence {
  /** The plans read at boot. */
  initial: ContentPlan[];
  /** Called with every plan after each change, and with none after a reset. */
  save: (plans: ContentPlan[]) => void;
}

/**
 * `keep` says whether a stored plan still has its accepted offer; a plan without one is dropped.
 * A file that cannot be read, or a plan written by an older build that no longer matches the
 * contract, is skipped: the plan is then made again on its first read.
 */
export function planPersistence(dir: string | undefined, keep: (offerId: string) => boolean): PlanPersistence | undefined {
  if (!dir) return undefined;
  const file = path.join(dir, "content-plans.json");
  const initial: ContentPlan[] = [];

  if (existsSync(file)) {
    try {
      const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
      for (const candidate of Array.isArray(raw) ? raw : []) {
        const parsed = ContentPlanSchema.safeParse(candidate);
        if (!parsed.success || !keep(parsed.data.offerId)) continue;
        const plan = parsed.data;
        // A job that was running when the process stopped is gone: the preview can be asked again.
        const lost = plan.preview.status === "queued" || plan.preview.status === "rendering";
        initial.push(lost ? { ...plan, preview: { ...plan.preview, status: "failed" } } : plan);
      }
    } catch (error) {
      console.warn(`[store] could not read ${file}; content plans start empty (${error instanceof Error ? error.message : "unknown error"}).`);
    }
  }

  let warned = false;
  const save = (plans: ContentPlan[]): void => {
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${file}.tmp`, JSON.stringify(plans));
      renameSync(`${file}.tmp`, file);
    } catch (error) {
      if (!warned) console.warn(`[store] DATA_DIR is not writable; content plans are kept in memory only (${error instanceof Error ? error.message : "unknown error"}).`);
      warned = true;
    }
  };
  return { initial, save };
}
