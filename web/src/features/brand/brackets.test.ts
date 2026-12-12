import { describe, expect, it } from 'vitest';
import { findBracket, hasBrackets } from './brackets';

const text = 'Lansăm [produs] în [lună]. Buget [sumă] EUR.';

describe('hasBrackets', () => {
  it('is true while a placeholder remains and false once all are filled', () => {
    expect(hasBrackets(text)).toBe(true);
    expect(hasBrackets('Lansăm Sirop în iunie.')).toBe(false);
    expect(hasBrackets('Lansăm [produs')).toBe(false);
  });
});

describe('findBracket', () => {
  it('finds the first placeholder', () => {
    const s = findBracket(text);
    expect(s).not.toBeNull();
    expect(text.slice(s!.start, s!.end)).toBe('[produs]');
  });

  it('moves to the next placeholder from the end of the selection', () => {
    const first = findBracket(text)!;
    const next = findBracket(text, first.end)!;
    expect(text.slice(next.start, next.end)).toBe('[lună]');
  });

  it('returns null when none remains after the position', () => {
    expect(findBracket(text, text.indexOf('[sumă]') + 1)).toBeNull();
    expect(findBracket('no brackets')).toBeNull();
  });
});
