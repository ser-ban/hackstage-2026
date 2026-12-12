// The song studio (docs/15-content-addon.md section 10): a song in, three concepts for creators
// out. No deal, no offer, no price. The artist and the label come from the one preset.
import { STUDIO_PRESET, StudioPlanSchema, type StudioPlan, type StudioPlanRequest } from "../../shared/contracts";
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

/**
 * Layer 2: the studio keeps the plans it answered, so a preview can be asked for one of their
 * concepts. In memory, the last 50, cleared with the offers on reset.
 */
export class StudioPlanStore {
  private readonly plans = new Map<string, { plan: StudioPlan; input: SongInput }>();

  constructor(private readonly max = 50) {}

  add(planId: string, plan: StudioPlan, input: SongInput): StudioPlan {
    this.plans.set(planId, { plan, input });
    if (this.plans.size > this.max) this.plans.delete(this.plans.keys().next().value as string);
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
    return true;
  }

  clear(): void {
    this.plans.clear();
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

