// Bracketed placeholders in a brief template: "[produs]", "[month]". Pure helpers.

const BRACKET = /\[[^\]]*\]/g;

export interface Span {
  start: number;
  end: number;
}

/** True while the text still holds a bracketed placeholder. */
export function hasBrackets(text: string): boolean {
  return /\[[^\]]*\]/.test(text);
}

/** The first bracketed placeholder that starts at or after `from`, or null. */
export function findBracket(text: string, from = 0): Span | null {
  const re = new RegExp(BRACKET.source, 'g');
  re.lastIndex = Math.max(0, from);
  const m = re.exec(text);
  return m ? { start: m.index, end: m.index + m[0].length } : null;
}
