// Likeness and consent (docs/15-content-addon.md section 15): the records of one manager's
// roster, and the change of one record.
import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import type { LikenessPatchRequest, LikenessRoster, LikenessRosterItem } from '@shared/contracts';
import { api, type ClientError } from './client';

type ManagerId = 'mgr_label' | 'mgr_agency';

export const likenessKey = (managerId: string) => ['likeness', managerId] as const;
const PATCH_KEY = ['likeness', 'patch'] as const;

/** Every creator of the manager's roster with their record: `{ managerId, creators }`. No money in the answer. */
export function useLikenessRoster(managerId: ManagerId = 'mgr_label'): UseQueryResult<LikenessRoster, ClientError> {
  return useQuery<LikenessRoster, ClientError>({
    queryKey: likenessKey(managerId),
    queryFn: ({ signal }) => api<LikenessRoster>(`/api/likeness?managerId=${encodeURIComponent(managerId)}`, { signal }),
    staleTime: 30_000,
  });
}

/** The list with one record changed as the request asks. What is on file is not touched. */
export function withLikenessChange(roster: LikenessRoster, creatorId: string, change: LikenessPatchRequest): LikenessRoster {
  return {
    ...roster,
    creators: roster.creators.map((item) =>
      item.creatorId === creatorId
        ? { ...item, consent: change.consent ?? item.consent, excluded: change.excluded ?? item.excluded, until: change.until !== undefined ? change.until : item.until }
        : item,
    ),
  };
}

export type LikenessChange = LikenessPatchRequest & { creatorId: string };

/**
 * Changes one record: `{ creatorId, consent?, excluded?, until? }`. The list shows the change at
 * once; a refusal puts the list back and reads it again. The caller shows the failure (a toast).
 */
export function useLikenessPatch(managerId: ManagerId = 'mgr_label'): UseMutationResult<LikenessRosterItem, ClientError, LikenessChange, { previous: LikenessRoster | undefined }> {
  const qc = useQueryClient();
  const key = likenessKey(managerId);
  return useMutation<LikenessRosterItem, ClientError, LikenessChange, { previous: LikenessRoster | undefined }>({
    mutationKey: PATCH_KEY,
    mutationFn: ({ creatorId, ...body }) =>
      api<LikenessRosterItem>(`/api/likeness/${encodeURIComponent(creatorId)}?managerId=${encodeURIComponent(managerId)}`, { method: 'PATCH', body }),
    onMutate: async ({ creatorId, ...change }) => {
      // The list changes first, so the next change (a second chip, pressed right after) starts from this one.
      const previous = qc.getQueryData<LikenessRoster>(key);
      if (previous) qc.setQueryData(key, withLikenessChange(previous, creatorId, change));
      await qc.cancelQueries({ queryKey: key });
      return { previous };
    },
    onSuccess: (item) => {
      // While another change is on its way the list already shows it: the answer of this one waits for the last.
      if (qc.isMutating({ mutationKey: PATCH_KEY }) > 1) return;
      const current = qc.getQueryData<LikenessRoster>(key);
      if (current) qc.setQueryData(key, { ...current, creators: current.creators.map((entry) => (entry.creatorId === item.creatorId ? item : entry)) });
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) qc.setQueryData(key, context.previous);
      void qc.invalidateQueries({ queryKey: key });
    },
  });
}

/** What to change: the fields themselves, or a function of the record as the list holds it at that moment. */
export type LikenessEdit = LikenessPatchRequest | ((record: LikenessRosterItem) => LikenessPatchRequest);

/**
 * `save(creatorId, edit, { onError })`: changes one record through `useLikenessPatch`. An edit
 * given as a function is worked out from the record in the list when it is called, not from the
 * one a component last drew, so two changes in a row do not undo each other.
 */
export function useLikenessSave(managerId: ManagerId = 'mgr_label'): (creatorId: string, edit: LikenessEdit, options?: { onError?: () => void }) => void {
  const qc = useQueryClient();
  const { mutate } = useLikenessPatch(managerId);
  return useCallback(
    (creatorId, edit, options) => {
      const record = qc.getQueryData<LikenessRoster>(likenessKey(managerId))?.creators.find((item) => item.creatorId === creatorId);
      const body = typeof edit === 'function' ? (record ? edit(record) : null) : edit;
      if (body) mutate({ creatorId, ...body }, options);
    },
    [qc, mutate, managerId],
  );
}
