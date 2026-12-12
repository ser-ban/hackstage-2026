// The consent record of a creator with no manager, read and changed by the creator themselves
// (docs/15-content-addon.md section 15: independents set their own level).
//
// The change exists on the server: PATCH /api/likeness/:creatorId?managerId=independent. The read
// does not yet: the list (GET /api/likeness) answers for a manager's roster only. Until the server
// has it, this file asks for GET /api/likeness/:creatorId?managerId=independent and treats "no
// such route" as "not readable"; the page then shows the level the creator's content plan
// carries, and the whole record once a change has been saved (the PATCH answers with it).
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { LikenessRosterItemSchema, type LikenessPatchRequest, type LikenessRosterItem } from '@shared/contracts';
import { api, type ClientError } from '@/lib';

export const ownLikenessKey = (creatorId: string) => ['likeness', 'own', creatorId] as const;
const ownPath = (creatorId: string) => `/api/likeness/${encodeURIComponent(creatorId)}?managerId=independent`;

/** The record, or null while the server cannot be asked for it. */
export function useOwnLikeness(creatorId: string, enabled: boolean): UseQueryResult<LikenessRosterItem | null, ClientError> {
  return useQuery<LikenessRosterItem | null, ClientError>({
    queryKey: ownLikenessKey(creatorId),
    queryFn: async ({ signal }) => {
      try {
        const parsed = LikenessRosterItemSchema.safeParse(await api<unknown>(ownPath(creatorId), { signal }));
        return parsed.success ? parsed.data : null;
      } catch (error) {
        // No read for a creator with no manager on this server (404, 405), or it refuses the value (400).
        if ([400, 404, 405].includes((error as ClientError).status)) return null;
        throw error;
      }
    },
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}

/** Changes the creator's own record. The answer is the whole record, and the page holds it from then on. */
export function useOwnLikenessPatch(creatorId: string): UseMutationResult<LikenessRosterItem, ClientError, LikenessPatchRequest> {
  const qc = useQueryClient();
  return useMutation<LikenessRosterItem, ClientError, LikenessPatchRequest>({
    mutationFn: (body) => api<LikenessRosterItem>(ownPath(creatorId), { method: 'PATCH', body }),
    onSuccess: (item) => {
      qc.setQueryData(ownLikenessKey(creatorId), item);
    },
  });
}
