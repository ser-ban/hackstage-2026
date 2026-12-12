// Every string MatchField renders (docs/08-match-field.md section 2.2). One file so a test can assert them.
import type { Coverage, FieldTuple } from '@shared/contracts';

const n = (value: number) => value.toLocaleString('en-GB');

export interface CaptionCounts {
  /** coverage.rosterSize, or counted from the field. */
  r: number;
  /** coverage.indexSize, or counted from the field. */
  x: number;
  /** r + x. */
  t: number;
  /** coverage.strictMatches; null before the parse response. */
  m: number | null;
  /** What is drawn: candidates.length when candidates exist, else coverage.considered. */
  c: number;
}

/** Null when neither coverage nor field is present: the count line is then not shown. */
export function captionCounts(
  field: readonly FieldTuple[] | undefined,
  coverage: Coverage | null | undefined,
  candidateCount: number | null,
): CaptionCounts | null {
  if (coverage) {
    return {
      r: coverage.rosterSize,
      x: coverage.indexSize,
      t: coverage.rosterSize + coverage.indexSize,
      m: coverage.strictMatches,
      c: candidateCount ?? coverage.considered,
    };
  }
  if (field) {
    let x = 0;
    for (const node of field) if (node[4] === 1) x += 1;
    const r = field.length - x;
    return { r, x, t: r + x, m: null, c: candidateCount ?? 0 };
  }
  return null;
}

export function countLine(counts: Pick<CaptionCounts, 'r' | 'x' | 't'>): string {
  return counts.x > 0
    ? `${n(counts.x)} public profiles + ${n(counts.r)} example profiles`
    : `${n(counts.t)} example profiles`;
}

export function funnelLine(counts: { t: number; m: number; c: number }): string {
  const verb = counts.m === 1 ? 'matches' : 'match';
  return `${n(counts.t)} profiles → ${n(counts.m)} ${verb} every constraint → ${n(counts.c)} closest compared`;
}

export const phaseCaptions = {
  parsing: 'Reading your brief.',
  arrived: (c: number) => `${n(c)} ${c === 1 ? 'candidate' : 'candidates'} from the plain filter. No AI yet.`,
  comparing: (c: number) => `AI is comparing ${n(c)} candidates with your brief.`,
  stillRanking: (c: number) => `AI is comparing ${n(c)} candidates with your brief. Still ranking.`,
  none: 'No candidates for this brief.',
  resolved: (w: number) => `${n(w)} chosen.`,
} as const;
