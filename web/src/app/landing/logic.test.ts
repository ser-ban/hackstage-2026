import { describe, expect, it } from 'vitest';
import { bridgeLayout } from './bridge-layout';
import {
  chapterAt,
  chapterSeek,
  clampSeek,
  clock,
  FALLBACK_PAIR,
  followerShare,
  heroPath,
  markedChapter,
  parseDemoFilm,
  parseFilmCredits,
  pickContrastPair,
  pickStripClips,
  revealMode,
  seekByKey,
  type ChartProfile,
  type StripSource,
  isSoundLine,
} from './logic';

const p = (id: string, followers: number, authority: number): ChartProfile => ({ id, name: id, handle: id, followers, authority });

describe('the two profiles of the Authority chart', () => {
  it('picks a large account with a lower Authority and a small one with a higher', () => {
    const pair = pickContrastPair([p('tavo', 1_187_400, 88), p('zeno', 2_401_179, 45), p('ema', 344_189, 58), p('teodora', 14_200, 92), p('cristina', 21_100, 88)]);
    expect(pair?.large.id).toBe('zeno');
    expect(pair?.small.id).toBe('teodora');
    expect(pair!.large.followers).toBeGreaterThan(pair!.small.followers);
    expect(pair!.large.authority).toBeLessThan(pair!.small.authority);
  });

  it('weighs both gaps: a wide Authority gap beats a slightly larger audience', () => {
    // a/c: ten times the followers, 40 points. b/c: eleven times, 5 points.
    const pair = pickContrastPair([p('a', 100_000, 50), p('b', 110_000, 85), p('c', 10_000, 90)]);
    expect(pair?.large.id).toBe('a');
    expect(pair?.small.id).toBe('c');
  });

  it('gives nothing when Authority follows the follower count, or there are fewer than two profiles', () => {
    expect(pickContrastPair([p('big', 900_000, 90), p('mid', 90_000, 70), p('small', 9_000, 40)])).toBeNull();
    expect(pickContrastPair([p('one', 10_000, 80)])).toBeNull();
    expect(pickContrastPair([])).toBeNull();
    // Equal on one side is not a contrast.
    expect(pickContrastPair([p('a', 50_000, 60), p('b', 50_000, 90)])).toBeNull();
    expect(pickContrastPair([p('a', 80_000, 70), p('b', 20_000, 70)])).toBeNull();
  });

  it('leaves out a profile whose numbers cannot be charted', () => {
    const pair = pickContrastPair([p('broken', Number.NaN, 10), p('zero', 0, 99), p('over', 5_000_000, 140), p('big', 400_000, 55), p('small', 12_000, 81)]);
    expect(pair?.large.id).toBe('big');
    expect(pair?.small.id).toBe('small');
  });

  it('is the same pair whatever the order the answers arrive in', () => {
    const list = [p('a', 2_000_000, 45), p('b', 1_200_000, 53), p('c', 14_200, 92), p('d', 21_100, 88), p('e', 229_097, 58)];
    const forward = pickContrastPair(list);
    const backward = pickContrastPair([...list].reverse());
    expect(backward).toEqual(forward);
  });

  it('scales the follower bars to the larger count', () => {
    expect(followerShare({ large: p('l', 2_000_000, 45), small: p('s', 20_000, 92) })).toEqual({ large: 1, small: 0.01 });
    expect(FALLBACK_PAIR.large.followers).toBeGreaterThan(FALLBACK_PAIR.small.followers);
    expect(FALLBACK_PAIR.large.authority).toBeLessThan(FALLBACK_PAIR.small.authority);
  });
});

const CHAPTERS = [
  { t: 0, title: 'The brief' },
  { t: 12, title: 'The match' },
  { t: 31.5, title: 'The offer' },
  { t: 58, title: 'The inbox' },
];

describe('the chapters of the demo film', () => {
  it('names the chapter that is playing', () => {
    expect(chapterAt(CHAPTERS, 0)).toBe(0);
    expect(chapterAt(CHAPTERS, 11.9)).toBe(0);
    expect(chapterAt(CHAPTERS, 12)).toBe(1);
    expect(chapterAt(CHAPTERS, 31.4)).toBe(1);
    expect(chapterAt(CHAPTERS, 31.5)).toBe(2);
    expect(chapterAt(CHAPTERS, 500)).toBe(3);
  });

  it('has no chapter before the first one starts, or with no chapters', () => {
    expect(chapterAt([{ t: 4, title: 'Late start' }], 2)).toBe(-1);
    expect(chapterAt([], 10)).toBe(-1);
  });

  it('marks no chapter while the film rests on its poster, and the playing one after a play or a seek', () => {
    expect(markedChapter(CHAPTERS, 0, false)).toBe(-1);
    expect(markedChapter(CHAPTERS, 40, false)).toBe(-1);
    expect(markedChapter(CHAPTERS, 0, true)).toBe(0);
    expect(markedChapter(CHAPTERS, 40, true)).toBe(2);
    // A press on a chapter is a seek: that chapter is marked at once.
    expect(markedChapter(CHAPTERS, chapterSeek(CHAPTERS, 3, 90)!, true)).toBe(3);
  });

  it('seeks to the start of the chapter that was pressed, and that chapter is then the current one', () => {
    for (let i = 0; i < CHAPTERS.length; i += 1) {
      const to = chapterSeek(CHAPTERS, i, 90);
      expect(to).toBe(CHAPTERS[i].t);
      expect(chapterAt(CHAPTERS, to!)).toBe(i);
    }
    expect(chapterSeek(CHAPTERS, 9, 90)).toBeNull();
    expect(chapterSeek(CHAPTERS, -1, 90)).toBeNull();
  });

  it('keeps a position inside the film', () => {
    expect(clampSeek(-3, 90)).toBe(0);
    expect(clampSeek(45, 90)).toBe(45);
    expect(clampSeek(200, 90)).toBeCloseTo(89.95);
    expect(clampSeek(Number.NaN, 90)).toBe(0);
    // The length is not known yet: the position is kept as asked.
    expect(clampSeek(40, 0)).toBe(40);
  });

  it('moves five seconds on the arrows and to the ends on Home and End', () => {
    expect(seekByKey('ArrowRight', 10, 90)).toBe(15);
    expect(seekByKey('ArrowLeft', 3, 90)).toBe(0);
    expect(seekByKey('Home', 50, 90)).toBe(0);
    expect(seekByKey('End', 50, 90)).toBeCloseTo(89.95);
    expect(seekByKey('Enter', 50, 90)).toBeNull();
  });

  it('writes the clock', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(7.9)).toBe('0:07');
    expect(clock(102)).toBe('1:42');
    expect(clock(Number.NaN)).toBe('0:00');
  });
});

describe('/hero/demo.json', () => {
  it('reads the film, its poster and its chapters, in order of time', () => {
    const film = parseDemoFilm({
      src: 'demo.mp4',
      poster: '/hero/demo-poster.jpg',
      durationS: 104,
      chapters: [
        { t: 12, title: 'The match' },
        { t: 0, title: ' The brief ' },
      ],
    });
    expect(film).toEqual({
      src: '/hero/demo.mp4',
      poster: '/hero/demo-poster.jpg',
      durationS: 104,
      chapters: [
        { t: 0, title: 'The brief' },
        { t: 12, title: 'The match' },
      ],
    });
  });

  it('is absent when the answer is not the file', () => {
    expect(parseDemoFilm(null)).toBeNull();
    expect(parseDemoFilm('<!doctype html>')).toBeNull();
    expect(parseDemoFilm([])).toBeNull();
    expect(parseDemoFilm({ chapters: [] })).toBeNull();
    expect(parseDemoFilm({ src: '   ' })).toBeNull();
    expect(parseDemoFilm({ src: 'javascript:alert(1)' })).toBeNull();
  });

  it('drops a chapter with no title or outside the film, and lives without a poster or a length', () => {
    const film = parseDemoFilm({ src: '/hero/demo.mp4', durationS: 60, chapters: [{ t: 5, title: '' }, { t: 61, title: 'Too late' }, { t: -1, title: 'Before' }, { t: '3', title: 'Text' }, { t: 20, title: 'Kept' }, 'nonsense'] });
    expect(film?.chapters).toEqual([{ t: 20, title: 'Kept' }]);
    expect(film?.poster).toBeNull();
    expect(parseDemoFilm({ src: 'demo.mp4' })).toEqual({ src: '/hero/demo.mp4', poster: null, durationS: 0, chapters: [] });
  });

  it('resolves a name against the folder and refuses what is not a path', () => {
    expect(heroPath('demo.mp4')).toBe('/hero/demo.mp4');
    expect(heroPath('./demo-poster.jpg')).toBe('/hero/demo-poster.jpg');
    expect(heroPath('/hero/demo.mp4')).toBe('/hero/demo.mp4');
    expect(heroPath('https://cdn.example.com/demo.mp4')).toBe('https://cdn.example.com/demo.mp4');
    expect(heroPath('data:video/mp4;base64,AAAA')).toBeNull();
    expect(heroPath('//elsewhere.example/demo.mp4')).toBeNull();
    expect(heroPath('')).toBeNull();
  });
});

describe('/hero/credits.json', () => {
  it('reads the list and keeps only http links', () => {
    expect(
      parseFilmCredits({
        title: 'What the film used',
        items: [{ label: 'Music', detail: 'Own recording', url: 'https://example.com/track' }, { label: 'Footage', url: 'javascript:void(0)' }, { detail: 'No label' }, 'x'],
      }),
    ).toEqual({
      title: 'What the film used',
      note: null,
      items: [
        { label: 'Music', detail: 'Own recording', url: 'https://example.com/track' },
        { label: 'Footage', detail: null, url: null },
      ],
    });
  });

  it('is absent when there is no file or nothing in it', () => {
    expect(parseFilmCredits(null)).toBeNull();
    expect(parseFilmCredits({ items: [] })).toBeNull();
    expect(parseFilmCredits({ title: 'Only a title' })).toBeNull();
  });
});

describe('the strip of generated clips', () => {
  const SHARED = 'AI-generated preview. Fictional example. Not published.';
  const item = (id: string, brand: string | null, extra: Partial<StripSource> = {}): StripSource => ({
    id,
    url: `/api/media/preview/${id}.mp4`,
    posterUrl: `/api/media/preview/${id}-thumb.jpg`,
    creator: { name: `Creator ${id}` },
    brand,
    labels: [SHARED, 'Background sound generated by AI.'],
    ...extra,
  });

  it('takes six, the brands in turn, newest first', () => {
    const strip = pickStripClips([item('l1', 'Larma'), item('l2', 'Larma'), item('f1', 'Fuguta'), item('f2', 'Fuguta'), item('m1', 'Miau'), item('b1', 'Brumela'), item('b2', 'Brumela'), item('z1', 'ZMEU'), item('z2', 'ZMEU')]);
    expect(strip.clips.map((clip) => clip.id)).toEqual(['l1', 'f1', 'm1', 'b1', 'z1', 'l2']);
    expect(strip.clips[0]).toEqual({ id: 'l1', url: '/api/media/preview/l1.mp4', posterUrl: '/api/media/preview/l1-thumb.jpg', creatorName: 'Creator l1', brand: 'Larma', ownLabels: [] });
  });

  it('says once what every clip carries, and keeps the rest with its clip', () => {
    const strip = pickStripClips([item('a', 'One'), item('b', 'Two', { labels: [SHARED, 'Fictional person. Generated face.'] })]);
    expect(strip.sharedLabels).toEqual([SHARED]);
    expect(strip.clips.map((clip) => clip.ownLabels)).toEqual([['Background sound generated by AI.'], ['Fictional person. Generated face.']]);
  });

  it('leaves out a clip with no creator, no poster or no file, and a second clip of the same creator', () => {
    const strip = pickStripClips([
      item('consented', null, { creator: null }),
      item('bare', 'One', { posterUrl: null }),
      item('empty', 'One', { url: '' }),
      item('a', 'One', { creator: { name: 'Ada Solc' } }),
      item('a2', 'Two', { creator: { name: 'Ada Solc' } }),
      item('a', 'One'),
      item('b', 'Two'),
    ]);
    expect(strip.clips.map((clip) => clip.id)).toEqual(['a', 'b']);
  });

  it('is empty when the gallery is', () => {
    expect(pickStripClips([])).toEqual({ clips: [], sharedLabels: [] });
  });

  it('knows the lines about sound, which the muted strip does not say', () => {
    expect(isSoundLine('Background sound generated by AI.')).toBe(true);
    expect(isSoundLine('Song excerpt, supplied separately.')).toBe(true);
    expect(isSoundLine('Voice cloned from a sample given with consent.')).toBe(true);
    expect(isSoundLine('AI voice placeholder. The creator records the real one.')).toBe(true);
    expect(isSoundLine('AI-generated preview. Fictional example. Not published.')).toBe(false);
    expect(isSoundLine('Fictional person. Generated face.')).toBe(false);
    expect(pickStripClips([item('a', 'One')], 0).clips).toEqual([]);
  });
});

describe('how a block comes in', () => {
  it('settles in when it arrives at the lower edge, and stays still when first seen inside the window', () => {
    expect(revealMode(900, 900)).toBe('in');
    expect(revealMode(700, 900)).toBe('in');
    expect(revealMode(300, 900)).toBe('still');
    expect(revealMode(-40, 900)).toBe('still');
    expect(revealMode(10, 0)).toBe('still');
  });
});

describe('the bridge diagram', () => {
  it('is the same drawing on every load, inside its box', () => {
    for (const orientation of ['wide', 'tall'] as const) {
      const a = bridgeLayout(orientation);
      expect(bridgeLayout(orientation)).toEqual(a);
      expect(a.brands).toHaveLength(a.threadsIn.length);
      expect(a.creators).toHaveLength(a.threadsOut.length);
      for (const point of [...a.brands, ...a.creators, ...a.community, ...a.ringDots]) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(a.width);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeLessThanOrEqual(a.height);
      }
    }
  });
});
