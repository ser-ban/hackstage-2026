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

// "Speed": how long the talent side took to answer an offer. The answer is the first counter,
// acceptance or decline by the creator or their manager after the offer was sent; opening it is
// not an answer, and nothing the brand does is one.
const ANSWERS: ReadonlySet<string> = new Set(['countered', 'accepted', 'declined']);

/** Milliseconds from the offer being sent to its first answer, or null while it has none. */
export function answerTimeMs(offer: Pick<Offer, 'events'>): number | null {
  const sent = offer.events.find((event) => event.type === 'sent') ?? offer.events[0];
  if (!sent) return null;
  const answer = offer.events.find((event) => event !== sent && event.actor !== 'brand' && ANSWERS.has(event.type) && event.at >= sent.at);
  if (!answer) return null;
  const ms = Date.parse(answer.at) - Date.parse(sent.at);
  return Number.isFinite(ms) && ms >= 0 ? ms : null;
}

/** "under a minute", "45 min", "3 h", "2 h 10 min", "4 d": a length of time in the fewest words. */
export function durationText(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return 'under a minute';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`;
  return `${Math.round(hours / 24)} d`;
}

export interface Earned {
  /** What the creator receives from every accepted deal, in cents. */
  totalCents: number;
  deals: number;
  /** One line per brand, in the order of the first deal: how many deals and what they brought. */
  brands: { name: string; deals: number; cents: number }[];
  /** Brands with more than one accepted deal: the ones that came back. */
  repeatBrands: number;
}

/**
 * "Recurring revenue", as far as the data goes: what the accepted deals bring, in total and per
 * brand, so a brand that comes back shows as a second deal. `net` is the amount the creator
 * receives from one offer (the shared breakdown), passed in so this file holds no arithmetic of money.
 */
export function earnedFrom(offers: readonly Offer[], net: (offer: Offer) => number): Earned {
  const brands: Earned['brands'] = [];
  let totalCents = 0;
  let deals = 0;
  for (const offer of offers) {
    if (offer.status !== 'accepted') continue;
    const cents = net(offer);
    totalCents += cents;
    deals += 1;
    const known = brands.find((brand) => brand.name === offer.brand.name);
    if (known) {
      known.deals += 1;
      known.cents += cents;
    } else brands.push({ name: offer.brand.name, deals: 1, cents });
  }
  return { totalCents, deals, brands, repeatBrands: brands.filter((brand) => brand.deals > 1).length };
}
