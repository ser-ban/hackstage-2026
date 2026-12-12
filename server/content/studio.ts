// The song studio (docs/15-content-addon.md section 10): a song in, three concepts for creators
// out. No deal, no offer, no price. The artist and the label come from the one preset.
import { STUDIO_PRESET, StudioPlanSchema, type StudioPlan, type StudioPlanRequest } from "../../shared/contracts";
import { fallbackFor } from "./fallback";
import { generateConcepts } from "./generate";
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

/** Answers for the preset song and mood are kept, one per language, so the stage example is instant. */
const presetCache = new Map<string, StudioPlan>();

const isPreset = (input: SongInput) => input.song === STUDIO_PRESET.song && input.mood === STUDIO_PRESET.mood;

/** Never throws: a failed or invalid generation is answered from the templates. */
export async function studioPlan(request: StudioPlanRequest): Promise<StudioPlan> {
  const input = songInputFor(request);
  const cached = isPreset(input) ? presetCache.get(input.lang) : undefined;
  if (cached) return cached;

  const base = { artist: input.artist, label: input.label, song: input.song, mood: input.mood, lang: input.lang };
  let plan: StudioPlan = { ...base, source: "fallback", concepts: fallbackFor(input) };
  try {
    const generated = await generateConcepts(input);
    const parsed = StudioPlanSchema.safeParse({ ...base, source: generated.source, concepts: generated.concepts });
    if (parsed.success) plan = parsed.data;
    else console.error("[studio] the generated plan does not match the contract; using the templates.");
  } catch (error) {
    console.error("[studio] generating the plan failed; using the templates.", error);
  }
  // Only a model answer is worth keeping: the templates cost nothing to rebuild.
  if (isPreset(input) && plan.source === "ai") presetCache.set(input.lang, plan);
  return plan;
}

export function clearStudioCache(): void {
  presetCache.clear();
}
