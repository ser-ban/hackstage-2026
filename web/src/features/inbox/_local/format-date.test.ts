import { describe, expect, it } from 'vitest';
import { formatDate } from './format-date';

describe('formatDate', () => {
  it('writes a date without time as day, short month, year', () => {
    expect(formatDate('2027-01-20')).toBe('20 Jan 2027');
    expect(formatDate('2026-12-05')).toBe('5 Dec 2026');
  });

  it('returns an unreadable value unchanged', () => {
    expect(formatDate('soon')).toBe('soon');
  });
});
