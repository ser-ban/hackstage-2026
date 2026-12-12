import type { Offer } from '@shared/contracts';

/** The three inbox views; the value is also the `?view=` value and the `inbox` filter of the offers endpoint. */
export const INBOX_VIEWS = ['mgr_label', 'mgr_agency', 'independent'] as const;
export type InboxView = (typeof INBOX_VIEWS)[number];

export const DEFAULT_VIEW: InboxView = 'mgr_label';

/** The `?view=` value, or the default when it is missing or unknown. */
export function parseView(value: string | null | undefined): InboxView {
  return (INBOX_VIEWS as readonly string[]).includes(value ?? '') ? (value as InboxView) : DEFAULT_VIEW;
}

/** The view an offer belongs to: its manager's, or the independents. */
export function viewOfOffer(offer: Pick<Offer, 'managerId'>): InboxView {
  return offer.managerId ?? 'independent';
}

export function inboxPath(view: InboxView): string {
  return `/inbox?view=${view}`;
}

export function offerPath(offerId: string): string {
  return `/inbox/o/${encodeURIComponent(offerId)}`;
}

/** How many offers wait for the manager's answer in each view: the number on its tab. */
export function waitingCounts(offers: readonly Pick<Offer, 'managerId' | 'awaiting'>[]): Record<InboxView, number> {
  const counts: Record<InboxView, number> = { mgr_label: 0, mgr_agency: 0, independent: 0 };
  for (const offer of offers) {
    if (offer.awaiting === 'manager') counts[viewOfOffer(offer)] += 1;
  }
  return counts;
}

export const GROUP_ORDER = ['new', 'waiting', 'accepted', 'declined'] as const;
export type GroupKey = (typeof GROUP_ORDER)[number];

const GROUP_OF_STATUS: Record<Offer['status'], GroupKey> = {
  sent: 'new',
  viewed: 'new',
  countered: 'waiting',
  accepted: 'accepted',
  declined: 'declined',
};

/** The filter above the list while no offer is open. `all` is the default. */
export const LIST_FILTERS = ['all', 'new', 'accepted', 'declined'] as const;
export type ListFilter = (typeof LIST_FILTERS)[number];

/** How many offers each filter shows. A countered offer is still open: it is counted under `all` only. */
export function filterCounts(offers: readonly Pick<Offer, 'status'>[]): Record<ListFilter, number> {
  const counts: Record<ListFilter, number> = { all: offers.length, new: 0, accepted: 0, declined: 0 };
  for (const offer of offers) {
    const key = GROUP_OF_STATUS[offer.status];
    if (key !== 'waiting') counts[key] += 1;
  }
  return counts;
}

export interface ListRow {
  offer: Offer;
  /** What the row's chip says. */
  group: GroupKey;
}

/**
 * The rows of the one list, under a filter: New first, then the countered ones, Accepted, Declined;
 * inside each the order of `groupOffers`.
 */
export function listRows(offers: readonly Offer[], filter: ListFilter): ListRow[] {
  return groupOffers(offers).flatMap((group) =>
    filter === 'all' || filter === group.key ? group.offers.map((offer) => ({ offer, group: group.key })) : [],
  );
}

export interface OfferGroup {
  key: GroupKey;
  offers: Offer[];
}

/**
 * New / Waiting on brand / Accepted / Declined. Empty groups are left out. Inside a group the newest
 * offer is first, by creation time: the server orders by last change, and opening an offer changes
 * it, which would move the row under the cursor.
 */
export function groupOffers(offers: readonly Offer[]): OfferGroup[] {
  const byKey = new Map<GroupKey, Offer[]>();
  for (const offer of offers) {
    const key = GROUP_OF_STATUS[offer.status];
    const list = byKey.get(key);
    if (list) list.push(offer);
    else byKey.set(key, [offer]);
  }
  return GROUP_ORDER.flatMap((key) => {
    const list = byKey.get(key);
    if (!list) return [];
    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.id < b.id ? -1 : 1));
    return [{ key, offers: list }];
  });
}
