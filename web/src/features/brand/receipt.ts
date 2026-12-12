import type { Shortlist } from '@shared/contracts';

/** Receipt numbers (08 section 2.2): chosen, compared, searched. All from the server response. */
export function receiptCounts(shortlist: Shortlist, candidateCount: number) {
  const { coverage } = shortlist;
  return {
    w: shortlist.roster.length + shortlist.index.length,
    // What was drawn: the candidates, when they differ from coverage.considered.
    c: candidateCount > 0 ? candidateCount : coverage.considered,
    t: coverage.rosterSize + coverage.indexSize,
  };
}
