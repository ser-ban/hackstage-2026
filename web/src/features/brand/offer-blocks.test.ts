import { describe, expect, it } from 'vitest';
import type { RosterItem } from '@shared/contracts';
import { anchorAt, isDueDateValid, localIsoDate, newBlock, overBudgetCents, totalsOf, withAmount, withQty } from './offer-blocks';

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

describe('isDueDateValid', () => {
  const now = new Date(2026, 11, 12);
  it('accepts tomorrow and later, rejects today, the past and an empty value', () => {
    expect(isDueDateValid('2026-12-13', now)).toBe(true);
    expect(isDueDateValid('2027-01-11', now)).toBe(true);
    expect(isDueDateValid('2026-12-12', now)).toBe(false);
    expect(isDueDateValid('2020-01-01', now)).toBe(false);
    expect(isDueDateValid('', now)).toBe(false);
  });
});

describe('overBudgetCents', () => {
  it('is the amount past the budget, from the shared totals', () => {
    expect(overBudgetCents([1_350_000], 1_200_000)).toBe(285_000);
    expect(overBudgetCents([500_000], 1_200_000)).toBeNull();
    expect(overBudgetCents([500_000], null)).toBeNull();
  });
});
