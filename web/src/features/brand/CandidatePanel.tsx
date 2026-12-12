import type { CreatorCard } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { cn } from '@/lib/cn';
import { copy } from './copy';

export interface CandidatePanelProps {
  candidates: CreatorCard[];
  focusId: string | null;
  className?: string;
}

/** "Candidate {i} of {c}: ..." from MatchField's onFocus. Keeps its height so the bar does not jump. */
export function CandidatePanel({ candidates, focusId, className }: CandidatePanelProps) {
  const i = focusId === null ? -1 : candidates.findIndex((c) => c.id === focusId);
  const cand = i >= 0 ? candidates[i] : null;
  return (
    <p className={cn('m-0 min-h-[18px] min-w-0 truncate text-label text-fg-2', className)}>
      {cand
        ? copy.candidatePanel(
            i + 1,
            candidates.length,
            cand.handle,
            copy.platformNames[cand.platform],
            compactFollowers(cand.followers),
            cand.niches[0],
          )
        : ' '}
    </p>
  );
}
