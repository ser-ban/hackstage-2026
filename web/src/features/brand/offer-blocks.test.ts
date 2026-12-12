import { describe, expect, it } from 'vitest';
import type { RosterItem } from '@shared/contracts';
import { anchorAt, localIsoDate, newBlock, totalsOf, withAmount, withQty } from './offer-blocks';

const item = {
  anchorCents: 150_000,
  anchorKind: 'rate_card',
  estimate: { lowCents: 100_000, midCents: 150_000, highCents: 200_000 },
} as unknown as RosterItem;

describe('offer block', () => {
  it('starts at the anchor, 30 days out', () => {
    const b = newBlock(item, 'off_x', new Date(2026, 11, 12));
    expect(b.amountCents).toBe(150_000);
    expect(b.dueDate).toBe('2027-01-11');
    expect(b.state).toBe('idle');
  });

  it('follows the anchor on a quantity change until an amount is typed', () => {
    const b = newBlock(item, 'off_x');
    const two = withQty(b, item, 2);
    expect(two.amountCents).toBe(300_000);
    expect(anchorAt(item, 3).estimate.highCents).toBe(600_000);
    const typed = withAmount(two, 350_000);
    expect(withQty(typed, item, 3).amountCents).toBe(350_000);
  });
});

describe('totalsOf', () => {
  it('matches the stage example: 3 500 + 1 500 gives 5 000 + 500 = 5 500', () => {
    expect(totalsOf([350_000, 150_000], 1_200_000)).toEqual({
      subtotalCents: 500_000,
      feeCents: 50_000,
      totalCents: 550_000,
      budgetCents: 1_200_000,
    });
  });
});

describe('localIsoDate', () => {
  it('crosses month ends', () => {
    expect(localIsoDate(new Date(2026, 0, 31), 1)).toBe('2026-02-01');
  });
});
