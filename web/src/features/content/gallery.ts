// The clips made in the studio, as a wall (GET /api/content/gallery). The server side of this is
// being added on another branch: until its hook is in `@/lib` this file reads the endpoint itself
// through the shared client and holds the shape. A server without the endpoint answers 404; the
// wall then shows its empty state.
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { z } from 'zod';
import { api, type ClientError } from '@/lib';

export type GalleryViewer = 'brand' | 'manager';

/** One clip of the wall. `labels` are the honest lines that go with it ("AI-generated preview", ...). */
export const GalleryClipSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  posterUrl: z.string().nullable().default(null),
  audioUrl: z.string().nullable().default(null),
  bedUrl: z.string().nullable().default(null),
  clipKind: z.enum(['faceless', 'talking']),
  creator: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    handle: z.string().default(''),
    platform: z.enum(['instagram', 'tiktok', 'youtube']),
    tier: z.enum(['nano', 'micro', 'mid', 'macro']),
    authority: z.number().min(0).max(100),
  }),
  brand: z.string().default(''),
  format: z.string().min(1),
  title: z.string().default(''),
  caption: z.string().default(''),
  labels: z.array(z.string()).default([]),
  offerId: z.string().nullable().default(null),
  durationS: z.number().nonnegative().default(0),
});
export type GalleryClip = z.infer<typeof GalleryClipSchema>;

/**
 * The clips of an answer, newest first as the server sends them. The answer is a list, or an
 * object that holds one under `items` or `clips`. An item that does not have the shape is left out
 * and the rest is shown.
 */
export function clipsOf(answer: unknown): GalleryClip[] {
  const holder = answer as { items?: unknown; clips?: unknown } | null;
  const list = Array.isArray(answer) ? answer : Array.isArray(holder?.items) ? holder.items : Array.isArray(holder?.clips) ? holder.clips : [];
  const clips: GalleryClip[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const parsed = GalleryClipSchema.safeParse(item);
    if (!parsed.success || seen.has(parsed.data.id)) continue;
    seen.add(parsed.data.id);
    clips.push(parsed.data);
  }
  return clips;
}

export const galleryKey = (viewer: GalleryViewer) => ['content-gallery', viewer] as const;

/**
 * The wall's clips for one side. The brand's answer holds no preview the manager has not shared.
 * A server without the endpoint (404) reads as no clips; any other failure is an error.
 */
export function useGalleryClips(viewer: GalleryViewer = 'manager'): UseQueryResult<GalleryClip[], ClientError> {
  return useQuery<GalleryClip[], ClientError>({
    queryKey: galleryKey(viewer),
    queryFn: async ({ signal }) => {
      try {
        return clipsOf(await api<unknown>(`/api/content/gallery?viewer=${viewer}`, { signal }));
      } catch (error) {
        if ((error as ClientError).status === 404) return [];
        throw error;
      }
    },
    staleTime: 30_000,
    retry: false,
  });
}

export type KindFilter = 'all' | 'talking' | 'faceless';
export interface WallFilter {
  kind: KindFilter;
  /** One brand, or null for every brand. */
  brand: string | null;
}
export const NO_FILTER: WallFilter = { kind: 'all', brand: null };

/** The brands that have a clip, in the order they first appear. */
export function brandsOf(clips: readonly Pick<GalleryClip, 'brand'>[]): string[] {
  const brands: string[] = [];
  for (const clip of clips) if (clip.brand !== '' && !brands.includes(clip.brand)) brands.push(clip.brand);
  return brands;
}

/** The clips a filter leaves, in the order given. A brand that has no clip any more filters nothing. */
export function filterClips<T extends Pick<GalleryClip, 'clipKind' | 'brand'>>(clips: readonly T[], filter: WallFilter): T[] {
  const brand = filter.brand !== null && clips.some((clip) => clip.brand === filter.brand) ? filter.brand : null;
  return clips.filter((clip) => (filter.kind === 'all' || clip.clipKind === filter.kind) && (brand === null || clip.brand === brand));
}

/** The clips of one creator. */
export function clipsBy<T extends { creator: { id: string } }>(clips: readonly T[], creatorId: string): T[] {
  return clips.filter((clip) => clip.creator.id === creatorId);
}

/** "0:07": a clip's length as the player's clock writes it. Empty for a clip with no length. */
export function clipLength(seconds: number): string {
  if (!(seconds > 0)) return '';
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
