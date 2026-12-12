// The creator's page: who can be chosen, and what belongs to the one who is. Plain functions.
import type { CreatorCard, Offer } from '@shared/contracts';

/** The query parameter that names the creator: `/creator?who=<creatorId>`. */
export const WHO_PARAM = 'who';
export const creatorPath = (creatorId?: string) => (creatorId ? `/creator?${WHO_PARAM}=${encodeURIComponent(creatorId)}` : '/creator');

export interface CreatorChoice {
  creator: CreatorCard;
  /** The manager who answers for this creator, or null for a creator with no manager. */
  managerId: Offer['managerId'];
  /** How many offers this creator has. */
  offers: number;
}

/**
 * Everyone who has an offer, once each: creators with no manager first (they answer for
 * themselves), then the rest, each group in the order their first offer appears.
 */
export function creatorChoices(offers: readonly Offer[]): CreatorChoice[] {
  const byId = new Map<string, CreatorChoice>();
  for (const offer of offers) {
    const known = byId.get(offer.creator.id);
    if (known) known.offers += 1;
    else byId.set(offer.creator.id, { creator: offer.creator, managerId: offer.managerId ?? null, offers: 1 });
  }
  const all = [...byId.values()];
  return [...all.filter((choice) => choice.managerId === null), ...all.filter((choice) => choice.managerId !== null)];
}

/** The creator of the demo's own deal: the page opens on them when nobody is named and they have an offer. */
export const DEMO_CREATOR = 'tiktok:ada.solc';

/**
 * Who the page is for: the creator named in the address when they have an offer; otherwise the
 * demo's creator, then the first creator with no manager who has an accepted offer, then any
 * creator with no manager, then the first of the list. Null when nobody has an offer.
 */
export function chosenCreator(choices: readonly CreatorChoice[], offers: readonly Offer[], who: string | null): CreatorChoice | null {
  const named = who ? choices.find((choice) => choice.creator.id === who) : undefined;
  if (named) return named;
  const demo = choices.find((choice) => choice.creator.id === DEMO_CREATOR);
  if (demo) return demo;
  const accepted = new Set(offers.filter((offer) => offer.status === 'accepted').map((offer) => offer.creator.id));
  return choices.find((choice) => choice.managerId === null && accepted.has(choice.creator.id)) ?? choices.find((choice) => choice.managerId === null) ?? choices[0] ?? null;
}

// Offers that still need an answer come first, then the accepted, then the declined.
const ORDER: Record<Offer['status'], number> = { sent: 0, viewed: 0, countered: 1, accepted: 2, declined: 3 };

/** One creator's offers: open ones first, then accepted, then declined; inside each, as the server sent them. */
export function offersOf(offers: readonly Offer[], creatorId: string): Offer[] {
  return offers
    .filter((offer) => offer.creator.id === creatorId)
    .map((offer, index) => ({ offer, index }))
    .sort((a, b) => ORDER[a.offer.status] - ORDER[b.offer.status] || a.index - b.index)
    .map((entry) => entry.offer);
}

/** The inbox view that holds this offer, where it can be answered. */
export function inboxOfferPath(offer: Pick<Offer, 'id' | 'managerId'>): string {
  return `/inbox/o/${encodeURIComponent(offer.id)}?view=${offer.managerId ?? 'independent'}`;
}

/** "4.1%": an engagement rate as the cards write it. */
export function engagementText(pct: number): string {
  return `${Number.isInteger(pct) ? pct.toFixed(0) : pct.toFixed(1)}%`;
}
