// The hooks of the content plan (docs/15-content-addon.md section 3) and of the song studio (section 10).
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import type { ContentPlan, ContentPlanActionRequest, StudioPlan, StudioPlanRequest } from '@shared/contracts';
import { api, type ClientError } from './client';

export const CONTENT_POLL_MS = 2_000;

export const contentPlanKey = (offerId: string) => ['content-plan', offerId] as const;

const planPath = (offerId: string) => `/api/offers/${encodeURIComponent(offerId)}/content-plan`;

/**
 * Polls every 2 000 ms while the page is open, also unfocused. An offer that is not accepted
 * answers 409 `not_accepted` (an error with that `code`); pass `enabled: false` to wait for it.
 */
export function useContentPlan(offerId: string, options: { enabled?: boolean } = {}): UseQueryResult<ContentPlan, ClientError> {
  return useQuery<ContentPlan, ClientError>({
    queryKey: contentPlanKey(offerId),
    queryFn: ({ signal }) => api<ContentPlan>(planPath(offerId), { signal, poll: true }),
    enabled: offerId.length > 0 && (options.enabled ?? true),
    refetchInterval: CONTENT_POLL_MS,
    refetchIntervalInBackground: true,
    retry: false,
  });
}

/** The manager approves one concept, once. Writes the answer into the polled plan. */
export function useContentPlanAction(): UseMutationResult<ContentPlan, ClientError, ContentPlanActionRequest & { offerId: string }> {
  const qc = useQueryClient();
  return useMutation<ContentPlan, ClientError, ContentPlanActionRequest & { offerId: string }>({
    mutationFn: ({ offerId, ...body }) => api<ContentPlan>(`${planPath(offerId)}/actions`, { method: 'POST', body }),
    onSuccess: (plan) => {
      qc.setQueryData(contentPlanKey(plan.offerId), plan);
    },
    onError: (_error, vars) => {
      // A 409 means the plan moved on (already approved): show what the server has.
      void qc.invalidateQueries({ queryKey: contentPlanKey(vars.offerId) });
    },
  });
}

/** The song studio: a song and a mood in, three concepts for creators out. */
export function useStudioPlan(): UseMutationResult<StudioPlan, ClientError, StudioPlanRequest> {
  return useMutation<StudioPlan, ClientError, StudioPlanRequest>({
    mutationFn: (vars) => api<StudioPlan>('/api/studio/plan', { method: 'POST', body: vars }),
  });
}
