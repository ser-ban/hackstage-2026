import { describe, expect, it } from 'vitest';
import { breakdownModel } from './breakdown';

// The worked example of docs/00-decisions.md B12 and the "done when" lines of docs/02-product.md B1.
const tavo = { payee: 'company', proposedPriceCents: 350_000, currentPriceCents: 350_000, agreedPriceCents: null } as const;
const ada = { payee: 'individual', proposedPriceCents: 150_000, currentPriceCents: 150_000, agreedPriceCents: null } as const;

describe('breakdownModel', () => {
  it('TAVO at 3 500: commission 700, receives 2 800', () => {
    const m = breakdownModel({ ...tavo, status: 'viewed' });
    expect(m.amounts).toEqual([{ kind: 'brand_offers', cents: 350_000, strike: false }]);
    expect(m.deduction).toEqual({ kind: 'commission', cents: 70_000 });
    expect(m.netCents).toBe(280_000);
    expect(m.muted).toBe(false);
  });

  it('TAVO with the counter field at 4 000: a second line, commission 800, receives 3 200', () => {
    const m = breakdownModel({ ...tavo, status: 'sent' }, 400_000);
    expect(m.amounts).toEqual([
      { kind: 'brand_offers', cents: 350_000, strike: false },
      { kind: 'your_counter', cents: 400_000, strike: false },
    ]);
    expect(m.basisCents).toBe(400_000);
    expect(m.deduction).toEqual({ kind: 'commission', cents: 80_000 });
    expect(m.netCents).toBe(320_000);
  });

  it('Ada Solc at 1 500: tax 90, receives 1 410', () => {
    const m = breakdownModel({ ...ada, status: 'sent' });
    expect(m.deduction).toEqual({ kind: 'tax', cents: 9_000 });
    expect(m.netCents).toBe(141_000);
    expect(m.payee).toBe('individual');
  });

  it('countered: the first offer struck through, then the counter; computed on the counter', () => {
    const m = breakdownModel({ ...tavo, status: 'countered', currentPriceCents: 400_000 });
    expect(m.amounts).toEqual([
      { kind: 'brand_offered', cents: 350_000, strike: true },
      { kind: 'your_counter', cents: 400_000, strike: false },
    ]);
    expect(m.netCents).toBe(320_000);
  });

  it('accepted after the counter: Agreed 4 000, commission 800, receives 3 200', () => {
    const m = breakdownModel({ ...tavo, status: 'accepted', currentPriceCents: 400_000, agreedPriceCents: 400_000 });
    expect(m.amounts).toEqual([{ kind: 'agreed', cents: 400_000, strike: false }]);
    expect(m.deduction.cents).toBe(80_000);
    expect(m.netCents).toBe(320_000);
  });

  it('declined: computed on the current price, muted; a draft is ignored', () => {
    const m = breakdownModel({ ...tavo, status: 'declined' }, 400_000);
    expect(m.amounts).toEqual([{ kind: 'brand_offered', cents: 350_000, strike: false }]);
    expect(m.basisCents).toBe(350_000);
    expect(m.muted).toBe(true);
  });
});
