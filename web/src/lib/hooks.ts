import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import type {
  AdminResetResponse,
  AdminStats,
  AiModeResponse,
  CreateOfferRequest,
  CreatorProfile,
  DealDocuments,
  FieldResponse,
  FieldTuple,
  Health,
  Meta,
  Offer,
  OfferActionRequest,
  OffersResponse,
  ParsedBrief,
  ParseResponse,
  Shortlist,
} from '@shared/contracts';
import { noteOffersResponse } from './arrivals';
import { api, type ClientError } from './client';

export const POLL_MS = 1_000;

export interface OffersFilter {
  inbox?: 'mgr_label' | 'mgr_agency' | 'independent';
  campaignId?: string;
}

export const queryKeys = {
  meta: ['meta'] as const,
  health: ['health'] as const,
  field: ['field'] as const,
  creator: (id: string | null) => ['creator', id] as const,
  offersAll: ['offers'] as const,
  offers: (filter: OffersFilter) => ['offers', 'list', filter.inbox ?? null, filter.campaignId ?? null] as const,
  offer: (id: string) => ['offers', 'one', id] as const,
  dealAll: ['deal'] as const,
  deal: (campaignId: string) => ['deal', campaignId] as const,
  adminStats: ['admin', 'stats'] as const,
};

function offersPath(filter: OffersFilter): string {
  const q = new URLSearchParams();
  if (filter.inbox) q.set('inbox', filter.inbox);
  if (filter.campaignId) q.set('campaignId', filter.campaignId);
  const s = q.toString();
  return s ? `/api/offers?${s}` : '/api/offers';
}

/** Fetched once. */
export function useMeta(): UseQueryResult<Meta, ClientError> {
  return useQuery<Meta, ClientError>({
    queryKey: queryKeys.meta,
    queryFn: ({ signal }) => api<Meta>('/api/meta', { signal }),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

/** For /ops. */
export function useHealth(): UseQueryResult<Health, ClientError> {
  return useQuery<Health, ClientError>({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => api<Health>('/api/health', { signal }),
    refetchInterval: 5_000,
  });
}

/** Fetched once; returns the `nodes` of FieldResponse. Feeds MatchField. */
export function useField(): UseQueryResult<FieldTuple[], ClientError> {
  return useQuery<FieldResponse, ClientError, FieldTuple[]>({
    queryKey: queryKeys.field,
    queryFn: ({ signal }) => api<FieldResponse>('/api/field', { signal }),
    select: (data) => data.nodes,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export function useParseBrief(): UseMutationResult<ParseResponse, ClientError, { text: string }> {
  return useMutation<ParseResponse, ClientError, { text: string }>({
    mutationFn: (vars) => api<ParseResponse>('/api/briefs/parse', { method: 'POST', body: { text: vars.text } }),
  });
}

export function useShortlist(): UseMutationResult<
  Shortlist,
  ClientError,
  { brief: ParsedBrief; candidateIds: string[] }
> {
  return useMutation<Shortlist, ClientError, { brief: ParsedBrief; candidateIds: string[] }>({
    mutationFn: (vars) =>
      api<Shortlist>('/api/shortlists', {
        method: 'POST',
        body: { brief: vars.brief, candidateIds: vars.candidateIds },
      }),
  });
}

/** Disabled when the id is null. The id is URL-encoded here. */
export function useCreator(id: string | null): UseQueryResult<CreatorProfile, ClientError> {
  return useQuery<CreatorProfile, ClientError>({
    queryKey: queryKeys.creator(id),
    queryFn: ({ signal }) => api<CreatorProfile>(`/api/creators/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
    staleTime: 60_000,
  });
}

/** Polls every 1 000 ms, also unfocused; keeps the previous data on error and across filters. */
export function useOffers(filter: OffersFilter = {}): UseQueryResult<OffersResponse, ClientError> {
  return useQuery<OffersResponse, ClientError>({
    queryKey: queryKeys.offers(filter),
    queryFn: async ({ signal }) => {
      const path = offersPath(filter);
      const response = await api<OffersResponse>(path, { signal, poll: true });
      noteOffersResponse(path, response); // a restart or a reset is a new store: nothing in it "just arrived"
      return response;
    },
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Poll every second; after a 404 stop asking: an offer that does not exist is not coming back under that id. */
export function offerRefetchInterval(error: { status: number } | null | undefined): number | false {
  return error?.status === 404 ? false : POLL_MS;
}

/** Polls every 1 000 ms, until the server says the offer does not exist. */
export function useOffer(id: string): UseQueryResult<Offer, ClientError> {
  return useQuery<Offer, ClientError>({
    queryKey: queryKeys.offer(id),
    queryFn: ({ signal }) => api<Offer>(`/api/offers/${encodeURIComponent(id)}`, { signal, poll: true }),
    enabled: id.length > 0,
    refetchInterval: (query) => offerRefetchInterval(query.state.error),
    refetchIntervalInBackground: true,
    retry: false,
  });
}

/** Idempotent on `id`; invalidates offers. */
export function useCreateOffer(): UseMutationResult<Offer, ClientError, CreateOfferRequest> {
  const qc = useQueryClient();
  return useMutation<Offer, ClientError, CreateOfferRequest>({
    mutationFn: (vars) => api<Offer>('/api/offers', { method: 'POST', body: vars }),
    onSuccess: (offer) => {
      qc.setQueryData(queryKeys.offer(offer.id), offer);
      void qc.invalidateQueries({ queryKey: queryKeys.offersAll });
    },
  });
}

/** Invalidates offers and the deal. */
export function useOfferAction(): UseMutationResult<Offer, ClientError, OfferActionRequest & { offerId: string }> {
  const qc = useQueryClient();
  return useMutation<Offer, ClientError, OfferActionRequest & { offerId: string }>({
    mutationFn: ({ offerId, ...body }) =>
      api<Offer>(`/api/offers/${encodeURIComponent(offerId)}/actions`, { method: 'POST', body }),
    onSuccess: (offer) => {
      qc.setQueryData(queryKeys.offer(offer.id), offer);
      void qc.invalidateQueries({ queryKey: queryKeys.offersAll });
      void qc.invalidateQueries({ queryKey: queryKeys.dealAll });
    },
  });
}

/** Polls every 1 000 ms. */
export function useDeal(campaignId: string): UseQueryResult<DealDocuments, ClientError> {
  return useQuery<DealDocuments, ClientError>({
    queryKey: queryKeys.deal(campaignId),
    queryFn: ({ signal }) =>
      api<DealDocuments>(`/api/campaigns/${encodeURIComponent(campaignId)}/deal`, { signal, poll: true }),
    enabled: campaignId.length > 0,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
    retry: false,
  });
}

/** The admin endpoints are not called until a token is present. */
export function adminQueryEnabled(token: string): boolean {
  return token.trim().length > 0;
}

/** Poll every 5 s; after a 401 stop asking until the token changes. */
export function adminRefetchInterval(error: { status: number } | null | undefined): number | false {
  return error?.status === 401 ? false : 5_000;
}

/** /ops. Not requested without a token; a refused token is not retried. */
export function useAdminStats(token: string): UseQueryResult<AdminStats, ClientError> {
  return useQuery<AdminStats, ClientError>({
    queryKey: [...queryKeys.adminStats, token] as const,
    queryFn: ({ signal }) => api<AdminStats>('/api/admin/stats', { signal, token }),
    enabled: adminQueryEnabled(token),
    refetchInterval: (query) => adminRefetchInterval(query.state.error),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** /ops: "Reset" (seed with the demo campaign) and "Stage reset" (includeDemoCampaign: false). */
export function useAdminReset(): UseMutationResult<
  AdminResetResponse,
  ClientError,
  { token: string; includeDemoCampaign?: boolean }
> {
  const qc = useQueryClient();
  return useMutation<AdminResetResponse, ClientError, { token: string; includeDemoCampaign?: boolean }>({
    mutationFn: ({ token, includeDemoCampaign }) =>
      api<AdminResetResponse>('/api/admin/reset', {
        method: 'POST',
        token,
        body: includeDemoCampaign === undefined ? {} : { includeDemoCampaign },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.offersAll });
      void qc.invalidateQueries({ queryKey: queryKeys.dealAll });
    },
  });
}

/** /ops: the kill switch. */
export function useAiMode(): UseMutationResult<
  AiModeResponse,
  ClientError,
  { token: string; mode: 'live' | 'cache_only' }
> {
  const qc = useQueryClient();
  return useMutation<AiModeResponse, ClientError, { token: string; mode: 'live' | 'cache_only' }>({
    mutationFn: ({ token, mode }) => api<AiModeResponse>('/api/admin/ai-mode', { method: 'POST', token, body: { mode } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.health });
    },
  });
}
