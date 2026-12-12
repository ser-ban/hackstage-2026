// The content plans the seed starts with (data/seed/content-plans.json): the accepted deals of
// the saved gallery clips. Each row names an offer of data/seed/offers.json and the concept its
// saved clip shows. Such a deal starts with that concept approved, generated media allowed and
// the preview already shared with the brand, so both sides see the clip without a click. The two
// stage examples are not in the file: their preview starts unshared, which the stage shows.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ConceptIdSchema, type Concept, type ContentPlan, type ContentPreview, type Offer } from "../../shared/contracts";

export const SeedPlanSchema = z.object({ offerId: z.string().min(1), conceptId: ConceptIdSchema });
export type SeedPlan = z.infer<typeof SeedPlanSchema>;
const FileSchema = z.array(SeedPlanSchema);

export function loadSeedPlans(dataDir: string | null): SeedPlan[] {
  const file = dataDir ? path.join(dataDir, "seed", "content-plans.json") : "";
  if (!file || !existsSync(file)) return [];
  try {
    return FileSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    console.warn("[content] data/seed/content-plans.json could not be read: no plan starts approved.", error instanceof Error ? error.message.slice(0, 200) : error);
    return [];
  }
}

/** Minutes after the deal was accepted at which the manager approved the concept. */
const APPROVED_AFTER_MIN = 20;

/**
 * The plan a seeded deal starts with, or null when a part is missing: the offer is not accepted,
 * the saved run or the concept is not there, or no saved clip answers for the concept.
 */
export function seededPlan(row: SeedPlan, offer: Offer | undefined, concepts: Concept[] | null, savedPreview: (concept: Concept) => ContentPreview | null): ContentPlan | null {
  if (!offer || offer.status !== "accepted" || !concepts) return null;
  const concept = concepts.find((item) => item.id === row.conceptId);
  const preview = concept ? savedPreview(concept) : null;
  if (!concept || !preview) return null;
  return {
    offerId: offer.id,
    source: "ai",
    lang: offer.brief.lang,
    concepts,
    approvedConceptId: concept.id,
    approvedAt: new Date(Date.parse(offer.updatedAt) + APPROVED_AFTER_MIN * 60_000).toISOString(),
    mediaPolicy: "preview_allowed",
    productPhotoUrl: null,
    faceReference: null,
    preview: { ...preview, released: true },
    createdAt: offer.updatedAt,
  };
}
