// Posting times (docs/15-content-addon.md section 22): when to post the agreed content of an
// accepted offer, and why. Data only.
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { PostingTimes } from '@shared/contracts';
import { api, type ClientError } from './client';

export const postingTimesKey = (offerId: string) => ['posting-times', offerId] as const;

/**
 * `{ offerId, source, lang, platform, windows }`: up to three windows of a week (`day`, `from`,
 * `to` in Romanian time, `why`). A suggestion, not a measurement. `source` is `ai` when the model
 * wrote it from the profile and the brief (show the AI mark), `fallback` when it is a general rule
 * of thumb for the platform (no mark). An offer that is not accepted answers 409 `not_accepted`:
 * pass `enabled: false` until it is. Read once; it does not change while the page is open.
 */
export function usePostingTimes(offerId: string, options: { enabled?: boolean } = {}): UseQueryResult<PostingTimes, ClientError> {
  return useQuery<PostingTimes, ClientError>({
    queryKey: postingTimesKey(offerId),
    queryFn: ({ signal }) => api<PostingTimes>(`/api/offers/${encodeURIComponent(offerId)}/posting-times`, { signal }),
    enabled: offerId.length > 0 && (options.enabled ?? true),
    staleTime: Infinity,
    retry: false,
  });
}
