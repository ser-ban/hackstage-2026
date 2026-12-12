// Song studio: the label's own creators that fit a song's mood (GET /api/studio/roster-fits).
import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { StudioRosterFits } from '@shared/contracts';
import { api, type ClientError } from './client';

export const studioRosterFitsKey = (mood: string, managerId: string) => ['studio', 'roster-fits', managerId, mood] as const;

/**
 * Up to six of the manager's signed creators for a mood line such as "Latin pop, summer", each
 * with one reason. No money in the answer. Disabled until the mood has two characters; keeps the
 * previous list on screen while a new mood loads.
 */
export function useStudioRosterFits(
  mood: string,
  managerId: 'mgr_label' | 'mgr_agency' = 'mgr_label',
): UseQueryResult<StudioRosterFits, ClientError> {
  const line = mood.trim();
  return useQuery<StudioRosterFits, ClientError>({
    queryKey: studioRosterFitsKey(line, managerId),
    queryFn: ({ signal }) =>
      api<StudioRosterFits>(`/api/studio/roster-fits?mood=${encodeURIComponent(line)}&managerId=${encodeURIComponent(managerId)}`, { signal }),
    enabled: line.length >= 2,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}
