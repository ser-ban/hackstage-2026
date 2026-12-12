// Likeness and consent (docs/15-content-addon.md section 15): what the studio roster and the
// content plan work out from a creator's record. Plain functions, so they can be tested.
import {
  conceptPreviewKind,
  consentInForce,
  LIKENESS_EXCLUSIONS,
  type Concept,
  type ContentPlan,
  type LikenessConsent,
  type LikenessExclusion,
  type LikenessRosterItem,
} from '@shared/contracts';

/** The query parameter that opens one creator's record on the studio: `/studio?likeness=<creatorId>`. */
export const LIKENESS_PARAM = 'likeness';
export const likenessPath = (creatorId: string) => `/studio?${LIKENESS_PARAM}=${encodeURIComponent(creatorId)}`;

/** The roster the studio shows. A record is set there, so the content plan links there only for its creators. */
export const STUDIO_MANAGER = 'mgr_label';

/** Today as YYYY-MM-DD (UTC), the day the server compares an end date with. */
export const todayIso = (now: Date = new Date()) => now.toISOString().slice(0, 10);

/** The level that holds today: the recorded one, or `none` once its end date has passed. */
export function levelInForce(item: Pick<LikenessRosterItem, 'consent' | 'until'>, today: string = todayIso()): LikenessConsent {
  return consentInForce(item, today);
}

/** How many creators hold each level today. */
export function consentCounts(items: Pick<LikenessRosterItem, 'consent' | 'until'>[], today: string = todayIso()): Record<LikenessConsent, number> {
  const counts: Record<LikenessConsent, number> = { none: 0, preview: 0, licensed: 0 };
  for (const item of items) counts[levelInForce(item, today)] += 1;
  return counts;
}

/** The list with one category switched, kept in the order of the fixed list. */
export function withToggled(excluded: readonly LikenessExclusion[], category: LikenessExclusion): LikenessExclusion[] {
  const next = new Set(excluded);
  if (next.has(category)) next.delete(category);
  else next.add(category);
  return LIKENESS_EXCLUSIONS.filter((item) => next.has(item));
}

/**
 * What the date field holds, as the value to save: a day, null for an empty field, or undefined
 * while it is not a date to save yet. A date field reports a full value on every key while a year
 * is typed ("0002", "0020", "0202"), so a year before 2000 is not saved.
 */
export function dateToSave(draft: string): string | null | undefined {
  if (draft === '') return null;
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(draft);
  if (!match || Number(match[1]) < 2000) return undefined;
  const time = Date.parse(`${draft}T00:00:00.000Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === draft ? draft : undefined;
}

type PlanForConsent = Pick<ContentPlan, 'mediaPolicy' | 'approvedConceptId' | 'preview'> & {
  faceReference?: ContentPlan['faceReference'];
  likenessConsent?: ContentPlan['likenessConsent'];
};

/**
 * True where a talking preview could be started but the creator's level is `none`: the approved
 * concept puts the creator on camera, the creator has a face reference, generated media is
 * allowed for the deal, and no preview exists or renders. The page then says so in place of the
 * control. A server that does not send the level (an older one) does not ask for it either.
 */
export function consentBlocks(plan: PlanForConsent, concept: Pick<Concept, 'id' | 'format'>): boolean {
  if (plan.likenessConsent !== 'none' || plan.mediaPolicy !== 'preview_allowed' || plan.approvedConceptId !== concept.id) return false;
  if (conceptPreviewKind(concept, (plan.faceReference ?? null) !== null) !== 'talking') return false;
  return plan.preview.status === 'none' || plan.preview.status === 'failed';
}
