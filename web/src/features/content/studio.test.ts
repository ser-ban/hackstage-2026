import { describe, expect, it } from 'vitest';
import type { BriefTemplate } from '@shared/contracts';
import { BRIEF_PREFILL_PARAM, briefPrefillPath, readBriefPrefill } from '@/app/brief-prefill';
import { songBrief } from './StudioPage';

const templates: BriefTemplate[] = [
  { id: 't_song_ro', label: 'Lansare piesă', lang: 'ro', text: '[artist] lansează piesa [piesă] pe [dată]. Public [vârstă]. Buget [sumă] EUR.' },
  { id: 't_song_en', label: 'Song release', lang: 'en', text: '[artist] releases the song [song] on [date]. Audience [age range]. Budget [amount] EUR.' },
];

describe('the studio link to the composer', () => {
  it('fills the artist and the song into the song template and leaves the other brackets', () => {
    expect(songBrief(templates, 'en', 'INNA', ' Morenito ')).toBe('INNA releases the song Morenito on [date]. Audience [age range]. Budget [amount] EUR.');
    expect(songBrief(templates, 'ro', 'INNA', 'Morenito')).toBe('INNA lansează piesa Morenito pe [dată]. Public [vârstă]. Buget [sumă] EUR.');
  });

  it('gives no link without a template or a song', () => {
    expect(songBrief(undefined, 'en', 'INNA', 'Morenito')).toBeNull();
    expect(songBrief([], 'en', 'INNA', 'Morenito')).toBeNull();
    expect(songBrief(templates, 'en', 'INNA', '  ')).toBeNull();
  });

  it('the brief travels in the query string and reads back unchanged', () => {
    const brief = songBrief(templates, 'ro', 'INNA', 'Morenito')!;
    const path = briefPrefillPath(brief);
    expect(path.startsWith(`/brand?${BRIEF_PREFILL_PARAM}=`)).toBe(true);
    expect(readBriefPrefill(new URL(path, 'http://x').searchParams)).toBe(brief);
    expect(readBriefPrefill(new URLSearchParams(''))).toBeNull();
    expect(readBriefPrefill(new URLSearchParams('brief=%20%20'))).toBeNull();
  });
});
