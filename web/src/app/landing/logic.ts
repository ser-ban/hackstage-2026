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

export interface GalleryClip {
  id: string;
  url: string;
  posterUrl: string | null;
  creatorName: string;
  brand: string | null;
  format: string | null;
  labels: string[];
}

const mediaPath = (value: unknown): string | null => {
  const path = text(value);
  return path && (path.startsWith('/') || /^https?:\/\//i.test(path)) && !path.startsWith('//') ? path : null;
};

/**
 * The first `max` clips of the gallery that can be shown: an id, a clip and the creator's name.
 * The strip shows posters, so a clip with a poster comes before one without. An answer that is
 * not a list gives none.
 */
export function parseGallery(raw: unknown, max = 6): GalleryClip[] {
  if (!Array.isArray(raw)) return [];
  const clips: GalleryClip[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = text(item.id);
    const url = mediaPath(item.url);
    const creatorName = isRecord(item.creator) ? text(item.creator.name) : null;
    if (!id || !url || !creatorName || seen.has(id)) continue;
    seen.add(id);
    clips.push({
      id,
      url,
      posterUrl: mediaPath(item.posterUrl),
      creatorName,
      brand: text(item.brand),
      format: text(item.format),
      labels: Array.isArray(item.labels) ? item.labels.map(text).filter((label): label is string => label !== null) : [],
    });
  }
  const withPoster = clips.filter((clip) => clip.posterUrl !== null);
  const without = clips.filter((clip) => clip.posterUrl === null);
  return [...withPoster, ...without].slice(0, Math.max(0, max));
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
