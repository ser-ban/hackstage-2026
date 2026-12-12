import { describe, expect, it } from 'vitest';
import { formatDate } from './format';

describe('formatDate', () => {
  it('formats a calendar date', () => {
    expect(formatDate('2027-01-20')).toBe('20 Jan 2027');
    expect(formatDate('2026-12-05')).toBe('5 Dec 2026');
  });
  it('reads a timestamp in UTC', () => {
    expect(formatDate('2026-12-12T23:30:00.000Z')).toBe('12 Dec 2026');
  });
  it('returns the input when it is not a date', () => {
    expect(formatDate('soon')).toBe('soon');
  });
});
