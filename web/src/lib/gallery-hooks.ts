// The gallery of saved preview clips (docs/15-content-addon.md, "The gallery"). Data only.
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { GalleryResponse } from '@shared/contracts';
import { api, type ClientError } from './client';

/** Whose page asks. The brand is given a deal's clip only after the manager has shared that preview. */
export type GalleryViewer = 'brand' | 'manager';

export const galleryKey = (viewer: GalleryViewer = 'brand') => ['content-gallery', viewer] as const;

/** How often the list is read again: a preview the manager shares shows up on the brand's side. */
export const GALLERY_POLL_MS = 10_000;

/**
 * Every saved clip that may be shown, newest first: `{ viewer, items }`. Each item has `url` (an
 * mp4 of 720 x 1280 that plays from its first bytes), `posterUrl` (a JPEG about 360 px wide for
 * the grid), `audioUrl` (the separate sound of a faceless clip; null for a talking clip, whose
 * voice is inside), `clipKind`, `creator` (`{ id, name, handle, platform, tier, authority }`, or
 * null for the studio clip and the consented clip), `displayName` (the person of the consented
 * clip), `brand`, `format`, `title`, `caption`, `labels` (the lines to show with the clip, in
 * order), `offerId` (for a link to `/deal/:offerId/content`; null when there is no such deal
 * right now), `durationS`, `savedAt` and `cues` (caption chunks timed to the clip).
 */
export function useGallery(viewer: GalleryViewer = 'brand'): UseQueryResult<GalleryResponse, ClientError> {
  return useQuery<GalleryResponse, ClientError>({
    queryKey: galleryKey(viewer),
    queryFn: ({ signal }) => api<GalleryResponse>(`/api/content/gallery?viewer=${viewer}`, { signal }),
    refetchInterval: GALLERY_POLL_MS,
  });
}
