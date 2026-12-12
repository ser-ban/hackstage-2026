// The pure logic of the landing sections: which two profiles the Authority chart shows, where a
// chapter of the demo film starts, how the small JSON files of `/hero/` are read. No React, no I/O.

/** What the Authority chart needs of a profile: both numbers arrive with the data and are shown as given. */
export interface ChartProfile {
  id: string;
  name: string;
  handle: string | null;
  followers: number;
  /** 0 to 100, as the data gives it. Never worked out here. */
  authority: number;
}

export interface ContrastPair {
  /** Many followers, the lower Authority. */
  large: ChartProfile;
  /** Few followers, the higher Authority. */
  small: ChartProfile;
}

/** Shown when the profiles cannot be fetched: fixed example numbers, no names. */
export const FALLBACK_PAIR: ContrastPair = {
  large: { id: 'example:large', name: '', handle: null, followers: 344_000, authority: 58 },
  small: { id: 'example:small', name: '', handle: null, followers: 14_000, authority: 92 },
};

const usable = (p: ChartProfile) => Number.isFinite(p.followers) && p.followers > 0 && Number.isFinite(p.authority) && p.authority >= 0 && p.authority <= 100;

/**
 * The pair that shows "followers are not reach": one profile with more followers and a lower
 * Authority, one with fewer followers and a higher one. Of all such pairs, the one where both gaps
 * are widest: the follower ratio (as a logarithm, so 10 times counts the same anywhere on the
 * scale) times the Authority gap in points. Ties go to the earlier profiles in the list, so the
 * same data always gives the same chart. `null` when no pair goes against the follower count.
 */
export function pickContrastPair(profiles: readonly ChartProfile[]): ContrastPair | null {
  const pool = profiles.filter(usable);
  let best: ContrastPair | null = null;
  let bestScore = 0;
  for (const large of pool) {
    for (const small of pool) {
      if (large.followers <= small.followers || large.authority >= small.authority) continue;
      const score = Math.log10(large.followers / small.followers) * (small.authority - large.authority);
      if (score > bestScore) {
        best = { large, small };
        bestScore = score;
      }
    }
  }
  return best;
}

/** How much of the follower bar each profile fills: the larger count is the whole bar. */
export function followerShare(pair: ContrastPair): { large: number; small: number } {
  const max = Math.max(pair.large.followers, pair.small.followers, 1);
  return { large: pair.large.followers / max, small: pair.small.followers / max };
}

// ---------------------------------------------------------------------------------------------
// The demo film: `/hero/demo.json`
// ---------------------------------------------------------------------------------------------

export interface FilmChapter {
  /** Where the chapter starts, in seconds from the start of the film. */
  t: number;
  title: string;
}

export interface DemoFilm {
  src: string;
  poster: string | null;
  durationS: number;
  chapters: FilmChapter[];
}

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : null);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A path named in a file of `/hero/` as the browser asks for it: a bare name ("demo.mp4") is in
 * that folder; a path from the root or a full URL is kept. Anything that is not http(s) or a path
 * (a `javascript:` or `data:` value) is refused.
 */
export function heroPath(value: string): string | null {
  const path = value.trim();
  if (path.length === 0) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//')) return null;
  return path.startsWith('/') ? path : `/hero/${path.replace(/^\.\//, '')}`;
}

/**
 * Reads `/hero/demo.json`: `{ src, poster, durationS, chapters: [{ t, title }] }`. `null` when the
 * answer is not that file (absent, or the page itself answering in its place). Chapters come back
 * in order of time; one without a title or outside the film is dropped.
 */
export function parseDemoFilm(raw: unknown): DemoFilm | null {
  if (!isRecord(raw)) return null;
  const src = text(raw.src);
  const path = src ? heroPath(src) : null;
  if (!path) return null;
  const durationS = typeof raw.durationS === 'number' && Number.isFinite(raw.durationS) && raw.durationS > 0 ? raw.durationS : 0;
  const poster = text(raw.poster);
  const chapters: FilmChapter[] = [];
  if (Array.isArray(raw.chapters)) {
    for (const item of raw.chapters) {
      if (!isRecord(item)) continue;
      const title = text(item.title);
      const t = typeof item.t === 'number' && Number.isFinite(item.t) ? item.t : NaN;
      if (!title || !(t >= 0) || (durationS > 0 && t >= durationS)) continue;
      chapters.push({ t, title });
    }
  }
  chapters.sort((a, b) => a.t - b.t);
  return { src: path, poster: poster ? heroPath(poster) : null, durationS, chapters };
}

/** The chapter that is playing at `timeS`: the last one that has started. -1 before the first. */
export function chapterAt(chapters: readonly FilmChapter[], timeS: number): number {
  let current = -1;
  for (let i = 0; i < chapters.length; i += 1) {
    if (chapters[i].t <= timeS + 0.001) current = i;
    else break;
  }
  return current;
}

/**
 * The chapter the list marks as current. None (-1) while the film rests where it arrived, on its
 * poster, which may be a frame of any chapter; from the first play or seek on, the chapter at the
 * film's position.
 */
export function markedChapter(chapters: readonly FilmChapter[], timeS: number, started: boolean): number {
  return started ? chapterAt(chapters, timeS) : -1;
}

/** A position inside the film: never before its start, never on its last frame (the film would end at once). */
export function clampSeek(timeS: number, durationS: number): number {
  if (!Number.isFinite(timeS) || timeS < 0) return 0;
  if (!(durationS > 0)) return timeS;
  return Math.min(timeS, Math.max(0, durationS - 0.05));
}

/** Where a click on chapter `index` takes the film, or `null` when there is no such chapter. */
export function chapterSeek(chapters: readonly FilmChapter[], index: number, durationS: number): number | null {
  const chapter = chapters[index];
  return chapter ? clampSeek(chapter.t, durationS) : null;
}

/** The position after a key on the seek line: arrows move five seconds, Home and End go to the ends. */
export function seekByKey(key: string, timeS: number, durationS: number): number | null {
  const to = { ArrowLeft: timeS - 5, ArrowDown: timeS - 5, ArrowRight: timeS + 5, ArrowUp: timeS + 5, Home: 0, End: durationS }[key];
  return to === undefined ? null : clampSeek(to, durationS);
}

/** "0:07", "1:42". */
export function clock(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------------------------
// The film's sources: `/hero/credits.json`
// ---------------------------------------------------------------------------------------------

export interface FilmCredit {
  label: string;
  detail: string | null;
  url: string | null;
}

export interface FilmCreditsData {
  title: string | null;
  note: string | null;
  items: FilmCredit[];
}

/**
 * Reads `/hero/credits.json`: `{ title?, note?, items: [{ label, detail?, url? }] }`. `null` when
 * the file is absent or lists nothing. A link that is not http(s) is dropped, its line is kept.
 */
export function parseFilmCredits(raw: unknown): FilmCreditsData | null {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return null;
  const items: FilmCredit[] = [];
  for (const item of raw.items) {
    if (!isRecord(item)) continue;
    const label = text(item.label);
    if (!label) continue;
    const url = text(item.url);
    items.push({ label, detail: text(item.detail), url: url && /^https?:\/\//i.test(url) ? url : null });
  }
  return items.length > 0 ? { title: text(raw.title), note: text(raw.note), items } : null;
}

// ---------------------------------------------------------------------------------------------
// The strip of generated clips: GET /api/content/gallery
// ---------------------------------------------------------------------------------------------

/** What the strip reads of a gallery item (`GalleryItem` of the contracts has all of it). */
export interface StripSource {
  id: string;
  url: string;
  posterUrl: string | null;
  creator: { name: string } | null;
  brand: string | null;
  labels: string[];
}

export interface StripClip {
  id: string;
  url: string;
  posterUrl: string;
  creatorName: string;
  brand: string | null;
  /** The lines to show with this clip that the strip does not already say once for all of them. */
  ownLabels: string[];
}

export interface Strip {
  clips: StripClip[];
  /** The lines every clip of the strip carries, in order: said once, under the strip. */
  sharedLabels: string[];
}

/**
 * The clips of the strip: up to `max`, each with a poster and a creator of the example roster (a
 * clip with no creator, such as the consented clip of a real person, is not put on the first
 * page). Brands take turns, in the order the gallery gives them (newest first), so six tiles do
 * not show one campaign six times; a creator appears once. The lines all of them carry are
 * returned apart, to be shown once.
 */
export function pickStripClips(items: readonly StripSource[], max = 6): Strip {
  const byBrand = new Map<string, StripSource[]>();
  const seenIds = new Set<string>();
  const seenCreators = new Set<string>();
  for (const item of items) {
    const name = item.creator?.name.trim() ?? '';
    if (!item.posterUrl || !item.url || name.length === 0 || seenIds.has(item.id) || seenCreators.has(name)) continue;
    seenIds.add(item.id);
    seenCreators.add(name);
    const brand = item.brand ?? '';
    byBrand.set(brand, [...(byBrand.get(brand) ?? []), item]);
  }
  const queues = [...byBrand.values()];
  const picked: StripSource[] = [];
  for (let round = 0; picked.length < max && queues.some((queue) => queue.length > round); round += 1) {
    for (const queue of queues) {
      if (picked.length < max && queue[round]) picked.push(queue[round]);
    }
  }
  const sharedLabels = picked.length > 0 ? picked[0].labels.filter((label) => picked.every((item) => item.labels.includes(label))) : [];
  return {
    sharedLabels,
    clips: picked.map((item) => ({
      id: item.id,
      url: item.url,
      posterUrl: item.posterUrl as string,
      creatorName: (item.creator as { name: string }).name.trim(),
      brand: item.brand,
      ownLabels: item.labels.filter((label) => !sharedLabels.includes(label)),
    })),
  };
}

/**
 * The lines of a clip that are about its sound: the background sound, a song excerpt, the voice.
 * The strip plays muted and has no sound control, so it does not say them; the studio's player,
 * which has one, does.
 */
export function isSoundLine(label: string): boolean {
  return /\b(sound|song|voice)\b/i.test(label);
}

// ---------------------------------------------------------------------------------------------
// Scroll: how a block comes in
// ---------------------------------------------------------------------------------------------

/**
 * How a block appears when it first meets the viewport. A block that arrives at the lower edge
 * while the page scrolls settles in (`in`). One that is already well inside the window when it is
 * first seen (a jump to an anchor, a restored scroll position) has been painted in place, so it
 * stays as it is (`still`): starting an entrance then would make it blink.
 */
export function revealMode(top: number, viewportHeight: number): 'in' | 'still' {
  if (!(viewportHeight > 0)) return 'still';
  return top >= viewportHeight * 0.6 ? 'in' : 'still';
}
