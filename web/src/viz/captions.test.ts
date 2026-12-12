import { describe, expect, it } from 'vitest';
import type { Coverage, FieldTuple } from '@shared/contracts';
import { captionCounts, countLine, funnelLine, phaseCaptions } from './captions';

const coverage: Coverage = {
  level: 'good',
  strictMatches: 14,
  considered: 40,
  rosterSize: 302,
  indexSize: 0,
  relaxed: [],
  message: '',
};

describe('MatchField captions (08-match-field.md section 2.2)', () => {
  it('counts from the field by lane before coverage exists', () => {
    const field: FieldTuple[] = [
      ['tiktok:a', 0, 1, 1000, 0],
      ['tiktok:b', 0, 1, 1000, 0],
      ['instagram:c', 1, 0, 1000, 1],
    ];
    expect(captionCounts(field, null, null)).toMatchObject({ r: 2, x: 1, t: 3, m: null });
    expect(countLine({ r: 2, x: 1, t: 3 })).toBe('1 public profiles + 2 example profiles');
  });

  it('shows no count line with neither prop', () => {
    expect(captionCounts(undefined, null, null)).toBeNull();
  });

  it('writes the roster-only count line with grouping', () => {
    expect(countLine({ r: 1204, x: 0, t: 1204 })).toBe('1,204 example profiles');
  });

  it('uses the number of drawn candidates when it differs from coverage.considered', () => {
    expect(captionCounts(undefined, coverage, 6)?.c).toBe(6);
    expect(captionCounts(undefined, coverage, null)?.c).toBe(40);
  });

  it('writes the funnel line, singular for one match', () => {
    expect(funnelLine({ t: 302, m: 14, c: 40 })).toBe('302 profiles → 14 match every constraint → 40 closest compared');
    expect(funnelLine({ t: 302, m: 1, c: 40 })).toBe('302 profiles → 1 matches every constraint → 40 closest compared');
  });

  it('writes the phase captions', () => {
    expect(phaseCaptions.parsing).toBe('Reading your brief.');
    expect(phaseCaptions.arrived(40)).toBe('40 candidates from the plain filter. No AI yet.');
    expect(phaseCaptions.arrived(1)).toBe('1 candidate from the plain filter. No AI yet.');
    expect(phaseCaptions.comparing(40)).toBe('AI is comparing 40 candidates with your brief.');
    expect(phaseCaptions.stillRanking(40)).toBe('AI is comparing 40 candidates with your brief. Still ranking.');
    expect(phaseCaptions.none).toBe('No candidates for this brief.');
    expect(phaseCaptions.resolved(8)).toBe('8 chosen.');
  });
});
