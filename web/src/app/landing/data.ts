// What the landing sections read, through the app's one client (`api`). Each read is asked once.
// A file of `/hero/` that is absent is answered by the page itself (the single-page fallback), which
// the client reports as an error: for these reads an error means "not there".
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { CreatorProfile } from '@shared/contracts';
import { api, type ClientError } from '@/lib';
import {
  FALLBACK_PAIR,
  parseDemoFilm,
  parseFilmCredits,
  parseGallery,
  pickContrastPair,
  type ChartProfile,
  type ContrastPair,
  type DemoFilm,
  type FilmCreditsData,
  type GalleryClip,
} from './logic';

export const DEMO_FILM_PATH = '/hero/demo.json';
export const FILM_CREDITS_PATH = '/hero/credits.json';
export const GALLERY_PATH = '/api/content/gallery';

// The profiles the saved sample brief s01 (data/cache/s01.json) considered: its candidates, in the
// server's order. All are profiles of the example roster. The chart's two are chosen from what the
// server answers for them (pickContrastPair), not named here.
export const SAMPLE_PROFILE_IDS = [
  'tiktok:tavo',
  'tiktok:ada.solc',
  'tiktok:kaiser.nord',
  'tiktok:student.in.cluj',
  'tiktok:o.zi.cu.mine.buc',
  'tiktok:veghe.dj',
  'tiktok:zeno.parlog',
  'tiktok:stefan.zilnic.sala',
  'tiktok:rutina.de.dimineata.ro',
  'tiktok:fetele.de.la.sala.cj',
  'tiktok:sandu.ceapraz',
  'tiktok:ardeleanu.de.serviciu',
  'tiktok:gen.z.in.romania',
  'tiktok:stretching.de.birou',
  'tiktok:umor.de.zi.cu.zi',
  'tiktok:radu.pe.bara',
  'tiktok:tehnici.de.invatat',
  'tiktok:nicu.maratonistul',
  'tiktok:zilele.mele.cu.irina',
  'tiktok:stil.de.birou.cu.ema',
  'tiktok:street.food.iasi',
  'tiktok:par.ondulat.timis',
  'tiktok:cozy.gamer.ro',
  'tiktok:ceramica.cu.sufletul',
] as const;

const once = { staleTime: Infinity, gcTime: Infinity, retry: false } as const;

/**
 * The two profiles of the Authority chart. `source` says where they came from: `data` (the
 * profiles the server holds) or `example` (fixed numbers, when the profiles could not be read or
 * none of them goes against its follower count).
 */
export interface AuthorityChartData extends ContrastPair {
  source: 'data' | 'example';
}

async function readPair(signal: AbortSignal): Promise<AuthorityChartData> {
  const answers = await Promise.allSettled(
    SAMPLE_PROFILE_IDS.map((id) => api<CreatorProfile>(`/api/creators/${encodeURIComponent(id)}`, { signal })),
  );
  const profiles: ChartProfile[] = [];
  for (const answer of answers) {
    if (answer.status !== 'fulfilled') continue;
    const p = answer.value;
    // Example profiles only: a profile of the open index is a real account and is not charted.
    if (p.lane !== 'roster') continue;
    profiles.push({ id: p.id, name: p.name, handle: p.handle, followers: p.followers, authority: p.authority });
  }
  const pair = pickContrastPair(profiles);
  return pair ? { ...pair, source: 'data' } : { ...FALLBACK_PAIR, source: 'example' };
}

/** Never an error: when the profiles cannot be read the chart shows the fixed example numbers. */
export function useAuthorityPair(): UseQueryResult<AuthorityChartData, ClientError> {
  return useQuery<AuthorityChartData, ClientError>({
    queryKey: ['landing', 'authority-pair'],
    queryFn: ({ signal }) => readPair(signal),
    ...once,
  });
}

/** The recorded walkthrough, or `null` while there is none. */
export function useDemoFilm(): UseQueryResult<DemoFilm | null, ClientError> {
  return useQuery<DemoFilm | null, ClientError>({
    queryKey: ['landing', 'demo-film'],
    queryFn: async ({ signal }) => {
      try {
        return parseDemoFilm(await api<unknown>(DEMO_FILM_PATH, { signal }));
      } catch {
        return null;
      }
    },
    ...once,
  });
}

/** What the film used, or `null` while the list has not been supplied. */
export function useFilmCredits(): UseQueryResult<FilmCreditsData | null, ClientError> {
  return useQuery<FilmCreditsData | null, ClientError>({
    queryKey: ['landing', 'film-credits'],
    queryFn: async ({ signal }) => {
      try {
        return parseFilmCredits(await api<unknown>(FILM_CREDITS_PATH, { signal }));
      } catch {
        return null;
      }
    },
    ...once,
  });
}

/** Up to six generated clips. Empty when the endpoint is not there (404) or holds nothing. */
export function useGalleryClips(): UseQueryResult<GalleryClip[], ClientError> {
  return useQuery<GalleryClip[], ClientError>({
    queryKey: ['landing', 'gallery'],
    queryFn: async ({ signal }) => {
      try {
        return parseGallery(await api<unknown>(GALLERY_PATH, { signal }));
      } catch {
        return [];
      }
    },
    ...once,
  });
}
