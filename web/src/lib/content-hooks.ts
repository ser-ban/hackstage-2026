// The hooks of the content plan (docs/15-content-addon.md section 3) and of the song studio (section 10).
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import type {
  ConsentedClip,
  ContentPlan,
  ContentPlanActionRequest,
  StudioPlan,
  StudioPlanRequest,
  StudioPreviewAvailability,
  StudioPreviewRequest,
} from '@shared/contracts';
import { api, type ClientError } from './client';

export const CONTENT_POLL_MS = 2_000;

/**
 * Poll every 2 000 ms; after a 404 stop asking. A plan whose offer is gone (a reset on stage) is not
 * coming back under that id, and each further answer would be one more red line in the console.
 */
export function contentRefetchInterval(error: { status: number } | null | undefined): number | false {
  return error?.status === 404 ? false : CONTENT_POLL_MS;
}

/** A tracker row asks less often than the plan's own page: it only waits for a preview to be shared. */
export const CONTENT_ROW_POLL_MS = 6_000;
export const CONTENT_ROW_SHARED_POLL_MS = 20_000;

/**
 * The pace of a tracker row: every 6 s until the creator's side has shared a preview, every 20 s
 * after that (the row has what it shows; a preview made again is rare), never after a 404.
 */
export function contentRowRefetchInterval(error: { status: number } | null | undefined, preview: { status: string; released?: boolean } | undefined): number | false {
  if (error?.status === 404) return false;
  return preview?.status === 'ready' && preview.released === true ? CONTENT_ROW_SHARED_POLL_MS : CONTENT_ROW_POLL_MS;
}

/** Who the plan is read for. The brand is given nothing of a preview the manager has not shared. */
export type ContentPlanViewer = 'brand' | 'manager';

/** The two sides are given different plans, so each has its own entry. */
export const contentPlanKey = (offerId: string, viewer: ContentPlanViewer = 'brand') => ['content-plan', offerId, viewer] as const;
const contentPlanKeys = (offerId: string) => ['content-plan', offerId] as const;

const planPath = (offerId: string) => `/api/offers/${encodeURIComponent(offerId)}/content-plan`;

/**
 * Polls every 2 000 ms while the page is open, also unfocused, until the server says the offer does
 * not exist (404). An offer that is not accepted
 * answers 409 `not_accepted` (an error with that `code`); pass `enabled: false` to wait for it.
 * `viewer` says whose page asks (default the brand). Until the manager has shared a preview
 * (`preview.released`), the brand's plan carries its status and nothing of the clip.
 */
export function useContentPlan(offerId: string, options: { enabled?: boolean; viewer?: ContentPlanViewer; pace?: 'page' | 'row' } = {}): UseQueryResult<ContentPlan, ClientError> {
  const viewer = options.viewer ?? 'brand';
  return useQuery<ContentPlan, ClientError>({
    queryKey: contentPlanKey(offerId, viewer),
    queryFn: ({ signal }) => api<ContentPlan>(`${planPath(offerId)}?viewer=${viewer}`, { signal, poll: true }),
    enabled: offerId.length > 0 && (options.enabled ?? true),
    // `pace: 'row'` is the tracker's: one row per accepted offer, so each asks less often than the page does.
    refetchInterval: (query) => (options.pace === 'row' ? contentRowRefetchInterval(query.state.error, query.state.data?.preview) : contentRefetchInterval(query.state.error)),
    refetchIntervalInBackground: true,
    retry: false,
  });
}

/**
 * The manager's actions on a plan: approve one concept (once), allow generated media, share a
 * finished preview with the brand (`release_preview`). Writes the answer into the manager's
 * polled plan; the brand's is read again.
 */
export function useContentPlanAction(): UseMutationResult<ContentPlan, ClientError, ContentPlanActionRequest & { offerId: string }> {
  const qc = useQueryClient();
  return useMutation<ContentPlan, ClientError, ContentPlanActionRequest & { offerId: string }>({
    mutationFn: ({ offerId, ...body }) => api<ContentPlan>(`${planPath(offerId)}/actions`, { method: 'POST', body }),
    onSuccess: (plan) => {
      qc.setQueryData(contentPlanKey(plan.offerId, 'manager'), plan);
      void qc.invalidateQueries({ queryKey: contentPlanKey(plan.offerId, 'brand') });
    },
    onError: (_error, vars) => {
      // A 409 means the plan moved on (already approved): show what the server has.
      void qc.invalidateQueries({ queryKey: contentPlanKeys(vars.offerId) });
    },
  });
}

/** The song studio: a song and a mood in, three concepts for creators out. */
export function useStudioPlan(): UseMutationResult<StudioPlan, ClientError, StudioPlanRequest> {
  const qc = useQueryClient();
  return useMutation<StudioPlan, ClientError, StudioPlanRequest>({
    mutationFn: (vars) => api<StudioPlan>('/api/studio/plan', { method: 'POST', body: vars }),
    onSuccess: (plan) => {
      // The server keeps the plan under its id; the page reads and polls it from there.
      if (plan.planId) qc.setQueryData(studioPlanKey(plan.planId), plan);
    },
  });
}

// Layer 2: the generated preview.

/** The manager asks for the preview of the approved concept (the server refuses the brand). The other side sees it through the plan's poll. */
export function useContentPreview(): UseMutationResult<ContentPlan, ClientError, { offerId: string; actor: 'manager' | 'brand' }> {
  const qc = useQueryClient();
  return useMutation<ContentPlan, ClientError, { offerId: string; actor: 'manager' | 'brand' }>({
    mutationFn: ({ offerId, actor }) => api<ContentPlan>(`${planPath(offerId)}/preview`, { method: 'POST', body: { actor } }),
    onSuccess: (plan) => {
      qc.setQueryData(contentPlanKey(plan.offerId, 'manager'), plan);
      void qc.invalidateQueries({ queryKey: contentPlanKey(plan.offerId, 'brand') });
    },
    onError: (_error, vars) => {
      void qc.invalidateQueries({ queryKey: contentPlanKeys(vars.offerId) });
    },
  });
}

export const studioPlanKey = (planId: string | null) => ['studio-plan', planId] as const;

/** Whether the studio offers the output choice with a preview at all. */
export function useStudioPreviewAvailable(): UseQueryResult<StudioPreviewAvailability, ClientError> {
  return useQuery<StudioPreviewAvailability, ClientError>({
    queryKey: ['studio-preview-available'],
    queryFn: ({ signal }) => api<StudioPreviewAvailability>('/api/studio/preview', { signal }),
    staleTime: 30_000,
    retry: false,
  });
}

/** A studio plan the server keeps, by id. Polls every 2 000 ms only while its preview is being made. */
export function useStudioPlanById(planId: string | null): UseQueryResult<StudioPlan, ClientError> {
  return useQuery<StudioPlan, ClientError>({
    queryKey: studioPlanKey(planId),
    queryFn: ({ signal }) => api<StudioPlan>(`/api/studio/plans/${encodeURIComponent(planId ?? '')}`, { signal }),
    enabled: planId !== null,
    staleTime: Infinity,
    refetchInterval: (query) => {
      const status = query.state.data?.preview?.status;
      // A plan the server no longer keeps (a reset) ends the polling, whatever its last answer said.
      return status === 'queued' || status === 'rendering' ? contentRefetchInterval(query.state.error) : false;
    },
    refetchIntervalInBackground: true,
    retry: false,
  });
}

/** Asks for the preview of one concept of a studio plan. */
export function useStudioPreview(): UseMutationResult<StudioPlan, ClientError, { planId: string; conceptId: StudioPreviewRequest['conceptId'] }> {
  const qc = useQueryClient();
  return useMutation<StudioPlan, ClientError, { planId: string; conceptId: StudioPreviewRequest['conceptId'] }>({
    mutationFn: ({ planId, conceptId }) =>
      api<StudioPlan>(`/api/studio/plans/${encodeURIComponent(planId)}/preview`, { method: 'POST', body: { conceptId } }),
    onSuccess: (plan, vars) => {
      qc.setQueryData(studioPlanKey(vars.planId), plan);
    },
    onError: (_error, vars) => {
      void qc.invalidateQueries({ queryKey: studioPlanKey(vars.planId) });
    },
  });
}

// A consented clip (docs/15-content-addon.md, "A consented clip").

export const consentedClipKey = ['consented-clip'] as const;

/**
 * The one saved talking clip of a real person who agreed to it: `{ available, url, displayName,
 * voiceover, note, cues }`. Data only. `available: false` means there is none and nothing is
 * shown. `url` is an mp4 with the voice inside (720 x 1280), `note` is the line to show with it,
 * `cues` are caption chunks timed to the clip (empty: no captions). Read once; it does not change
 * while the server runs.
 */
export function useConsentedClip(): UseQueryResult<ConsentedClip, ClientError> {
  return useQuery<ConsentedClip, ClientError>({
    queryKey: consentedClipKey,
    queryFn: () => api<ConsentedClip>('/api/content/consented-clip'),
    staleTime: Infinity,
  });
}
