import { describe, expect, it } from 'vitest';
import { parseCount, parseEuroCents, readEntry, showValue, type StepperRange } from './stepper-parse';

const eur: StepperRange = { unit: 'eur', step: 5_000, min: 5_000, max: 10_000_000 };
const count: StepperRange = { unit: 'count', step: 1, min: 1, max: 3 };

describe('Stepper entry parsing', () => {
  it('reads every way of writing 3 500 euros the same', () => {
    for (const text of ['3500', '3 500', '3.500', '3,500', '€3,500', '€ 3 500', '3 500', '3500 EUR', '3,500.00', '3.500,00', '3500.00', ' 3500 ']) {
      expect(parseEuroCents(text), text).toBe(350_000);
      expect(readEntry(text, eur), text).toEqual({ value: 350_000, limited: null });
    }
  });

  it('reads large grouped amounts and decimals', () => {
    expect(parseEuroCents('12,500')).toBe(1_250_000);
    expect(parseEuroCents('1.187.400')).toBe(118_740_000);
    expect(parseEuroCents('82.50')).toBe(8_250);
    expect(parseEuroCents('82,5')).toBe(8_250);
  });

  it('refuses what it cannot read, so the previous amount is kept', () => {
    for (const text of ['', ' ', 'abc', '-3500', '3..500', '3,5000', '40003,500x', '.', '€', '3,50,0', '1.2.3']) {
      expect(readEntry(text, eur), JSON.stringify(text)).toBeNull();
    }
  });

  it('never turns appended digits into a silent maximum without saying so', () => {
    // "4,000" with "3500" typed after it: out of range, held to the maximum and flagged.
    expect(readEntry('40003500', eur)).toEqual({ value: 10_000_000, limited: 'max' });
    // The same with the grouping still in the field cannot be read at all.
    expect(readEntry('4,0003500', eur)).toBeNull();
  });

  it('holds an amount outside the range to the nearest bound and says which', () => {
    expect(readEntry('250000', eur)).toEqual({ value: 10_000_000, limited: 'max' });
    expect(readEntry('20', eur)).toEqual({ value: 5_000, limited: 'min' });
    expect(readEntry('0', eur)).toEqual({ value: 5_000, limited: 'min' });
    expect(readEntry('100000', eur)).toEqual({ value: 10_000_000, limited: null });
    expect(readEntry('50', eur)).toEqual({ value: 5_000, limited: null });
  });

  it('snaps an amount inside the range to the 50 euro step', () => {
    expect(readEntry('3990', eur)).toEqual({ value: 400_000, limited: null });
    expect(readEntry('3,520', eur)).toEqual({ value: 350_000, limited: null });
    expect(readEntry('82.50', eur)).toEqual({ value: 10_000, limited: null });
  });

  it('reads counts', () => {
    expect(parseCount('2')).toBe(2);
    expect(readEntry('2', count)).toEqual({ value: 2, limited: null });
    expect(readEntry('9', count)).toEqual({ value: 3, limited: 'max' });
    expect(readEntry('0', count)).toEqual({ value: 1, limited: 'min' });
    expect(readEntry('2.5', count)).toBeNull();
    expect(readEntry('', count)).toBeNull();
  });

  it('shows the value at rest with grouping', () => {
    expect(showValue(350_000, 'eur')).toBe('3,500');
    expect(showValue(10_000_000, 'eur')).toBe('100,000');
    expect(showValue(2, 'count')).toBe('2');
    // What is shown reads back as the same value.
    expect(readEntry(showValue(1_250_000, 'eur'), eur)).toEqual({ value: 1_250_000, limited: null });
  });
});
