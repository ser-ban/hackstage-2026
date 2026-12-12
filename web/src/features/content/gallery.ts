// The clips made in the studio, as a wall (GET /api/content/gallery, `useGallery` in `@/lib`):
// what the wall works out from the list. Plain functions, so they can be tested.
import type { ConceptFormat, GalleryItem } from '@shared/contracts';
import { formatLabel } from './copy';

/** One clip of the wall, as the server sends it. */
export type GalleryClip = GalleryItem;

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
  for (const clip of clips) if (clip.brand && !brands.includes(clip.brand)) brands.push(clip.brand);
  return brands;
}

/** The clips a filter leaves, in the order given. A brand that has no clip any more filters nothing. */
export function filterClips<T extends Pick<GalleryClip, 'clipKind' | 'brand'>>(clips: readonly T[], filter: WallFilter): T[] {
  const brand = filter.brand !== null && clips.some((clip) => clip.brand === filter.brand) ? filter.brand : null;
  return clips.filter((clip) => (filter.kind === 'all' || clip.clipKind === filter.kind) && (brand === null || clip.brand === brand));
}

/** The clips of one creator. */
export function clipsBy<T extends Pick<GalleryClip, 'creator'>>(clips: readonly T[], creatorId: string): T[] {
  return clips.filter((clip) => clip.creator?.id === creatorId);
}

/** Who is in the clip, or whose deal it is: the creator, or the person of the consented clip. Empty for the studio's own clip. */
export function whoOf(clip: Pick<GalleryClip, 'creator' | 'displayName'>): string {
  return clip.creator?.name ?? clip.displayName ?? '';
}

/** The format of a clip in words, or null when it has none (the consented clip). */
export function formatOf(format: ConceptFormat | null): string | null {
  return format ? formatLabel[format] : null;
}

/**
 * The labels of a clip, short enough for a tile: the first sentence of its first line
 * ("AI-generated preview") and, for a clip with a person in it, of its second ("Fictional
 * person", or the line about consent). The opened clip shows every line whole.
 */
export function tileTags(clip: Pick<GalleryClip, 'labels' | 'clipKind'>): string[] {
  const tags: string[] = [];
  for (const label of clip.labels.slice(0, clip.clipKind === 'talking' ? 2 : 1)) {
    const first = label.split('.')[0].trim();
    if (first !== '' && !tags.includes(first)) tags.push(first);
  }
  return tags;
}

/** "0:07": a clip's length as the player's clock writes it. Empty for a clip with no length. */
export function clipLength(seconds: number): string {
  if (!(seconds > 0)) return '';
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export interface FormatCount {
  format: ConceptFormat;
  /** How many of the clips use this format. */
  clips: number;
  /** The first clip of this format in the list (the newest): an example to open. */
  example: GalleryClip;
}

/**
 * The formats of the clips, most used first; formats used equally keep the order they first
 * appear in. A plain count of the studio's own clips: example data, not a view of any market.
 */
export function formatCounts(clips: readonly GalleryClip[]): FormatCount[] {
  const counts: FormatCount[] = [];
  for (const clip of clips) {
    if (!clip.format) continue;
    const known = counts.find((count) => count.format === clip.format);
    if (known) known.clips += 1;
    else counts.push({ format: clip.format, clips: 1, example: clip });
  }
  return counts.map((count, index) => ({ count, index })).sort((a, b) => b.count.clips - a.count.clips || a.index - b.index).map((entry) => entry.count);
}
