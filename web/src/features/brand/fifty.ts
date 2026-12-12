// "50 for the price of one": what one budget books, one way or the other. Plain arithmetic on what the
// shortlist already shows: each profile's price, followers and Authority, and the platform fee from shared/money.
import type { RosterItem } from '@shared/contracts';
import { offerTotals } from '@shared/money';

export interface FiftySide {
  items: RosterItem[];
  /** The prices added up, before the fee. */
  subtotalCents: number;
  /** With the platform fee: what the budget pays. */
  totalCents: number;
  followers: number;
  /** The mean of the profiles' Authority values, rounded to a whole number. */
  authority: number;
}

export interface Fifty {
  /** The most expensive shortlisted creator the budget still books. */
  one: FiftySide;
  /** The largest set of cheaper creators the same budget books: strong fits first, then partial, cheapest first. */
  many: FiftySide;
}

const fits = (prices: number[], budgetCents: number) => {
  const left = offerTotals(prices, budgetCents).budgetLeftCents;
  return left !== null && left >= 0;
};

function side(items: RosterItem[], budgetCents: number): FiftySide {
  const totals = offerTotals(
    items.map((item) => item.anchorCents),
    budgetCents,
  );
  return {
    items,
    subtotalCents: totals.subtotalCents,
    totalCents: totals.totalCents,
    followers: items.reduce((sum, item) => sum + item.creator.followers, 0),
    authority: Math.round(items.reduce((sum, item) => sum + item.creator.authority, 0) / items.length),
  };
}

/**
 * The comparison, or null when there is none to make: no budget, nobody the budget books, or fewer
 * than two cheaper creators that fit together.
 */
export function fiftyForOne(roster: readonly RosterItem[], budgetCents: number | null): Fifty | null {
  if (budgetCents === null || budgetCents <= 0) return null;
  const bookable = roster.filter((item) => fits([item.anchorCents], budgetCents));
  if (bookable.length === 0) return null;
  // The single one: the highest price that fits. A tie goes to the one ranked first.
  const one = bookable.reduce((best, item) => (item.anchorCents > best.anchorCents ? item : best));
  const byPrice = (a: RosterItem, b: RosterItem) => a.anchorCents - b.anchorCents || a.rank - b.rank;
  const cheaper = bookable.filter((item) => item.creator.id !== one.creator.id && item.anchorCents < one.anchorCents);
  const queue = [...cheaper.filter((item) => item.fitLevel === 'strong').sort(byPrice), ...cheaper.filter((item) => item.fitLevel === 'partial').sort(byPrice)];
  const many: RosterItem[] = [];
  for (const item of queue) {
    if (fits([...many.map((picked) => picked.anchorCents), item.anchorCents], budgetCents)) many.push(item);
  }
  if (many.length < 2) return null;
  return { one: side([one], budgetCents), many: side(many, budgetCents) };
}
