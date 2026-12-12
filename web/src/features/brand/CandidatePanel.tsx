import type { CreatorCard } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { copy } from './copy';

export interface CandidatePanelProps {
  candidates: CreatorCard[];
  focusId: string | null;
}

/** "Candidate {i} of {c}: ..." from MatchField's onFocus. Keeps its height so the page does not jump. */
export function CandidatePanel({ candidates, focusId }: CandidatePanelProps) {
  const i = focusId === null ? -1 : candidates.findIndex((c) => c.id === focusId);
  const cand = i >= 0 ? candidates[i] : null;
  return (
    <p className="m-0 min-h-7 truncate text-body-lg text-fg-2">
      {cand
        ? copy.candidatePanel(
            i + 1,
            candidates.length,
            cand.handle,
            copy.platformNames[cand.platform],
            compactFollowers(cand.followers),
            cand.niches[0],
          )
        : ' '}
    </p>
  );
}
