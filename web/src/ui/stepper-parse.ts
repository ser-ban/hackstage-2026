// How the Stepper reads what a person typed, pasted or filled in. Pure, so it is tested without a DOM.

/**
 * A euro amount as written by hand, in cents; null when it cannot be read.
 * "3500", "3 500", "3.500", "3,500", "€3,500", "3,500.00" and "3.500,00" are all 3 500 euros:
 * a dot or comma followed by exactly three digits groups thousands, one followed by one or two
 * digits at the end is the decimal part.
 */
export function parseEuroCents(input: string): number | null {
  const text = input.replace(/[\s  €]|eur/gi, '');
  if (!/^\d[\d.,]*$/.test(text)) return null;
  const parts = text.split(/[.,]/);
  if (parts.length === 1) return Number(parts[0]) * 100;
  if (parts.some((p) => p === '')) return null;
  const last = parts[parts.length - 1];
  const head = parts.slice(0, -1);
  const grouped = (groups: string[]) => groups[0].length <= 3 && groups.slice(1).every((g) => g.length === 3);
  if (last.length === 3 && grouped(head)) return Number(parts.join('')) * 100;
  if (last.length <= 2 && (head.length === 1 || grouped(head))) {
    return Math.round(Number(`${head.join('')}.${last}`) * 100);
  }
  return null;
}

/** A plain count; null when it cannot be read. */
export function parseCount(input: string): number | null {
  const text = input.replace(/[\s  ]/g, '');
  return /^\d+$/.test(text) ? Number(text) : null;
}

export interface StepperRange {
  unit: 'eur' | 'count';
  step: number;
  min: number;
  max: number;
}

export interface StepperEntry {
  /** A valid value: snapped to the step and inside the range. */
  value: number;
  /** Which bound the entry was held to, if it lay outside the range. */
  limited: 'min' | 'max' | null;
}

/** What an entry means for a stepper: the value to commit, or null to keep the previous one. */
export function readEntry(input: string, range: StepperRange): StepperEntry | null {
  const raw = range.unit === 'eur' ? parseEuroCents(input) : parseCount(input);
  if (raw === null || !Number.isFinite(raw)) return null;
  if (raw > range.max) return { value: range.max, limited: 'max' };
  if (raw < range.min) return { value: range.min, limited: 'min' };
  const snapped = Math.round(raw / range.step) * range.step;
  return { value: Math.min(range.max, Math.max(range.min, snapped)), limited: null };
}

/** The value as it is shown at rest: whole euros with grouping (3,500), or the count. */
export function showValue(value: number, unit: 'eur' | 'count'): string {
  return unit === 'eur' ? Math.round(value / 100).toLocaleString('en-GB') : String(value);
}
