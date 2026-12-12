import { describe, expect, it } from 'vitest';
import type { CaptionCue } from '@shared/contracts';
import { activeCueIndex, captionKey, chunkEmoji, dealCaptions, displayWords, emojiForNiches, emphasisIndex, STUDIO_CAPTIONS } from './captions';
import { captionCopy } from './copy';

const cues: CaptionCue[] = [
  { text: 'Mai trec o', startMs: 80, endMs: 520 },
  { text: 'dată prin set', startMs: 520, endMs: 1240 },
  { text: 'înainte de repetiție!', startMs: 1240, endMs: 2580 },
  { text: 'ZMEU Energy,', startMs: 2600, endMs: 3360 },
  { text: 'fără zahăr.', startMs: 3360, endMs: 4160 },
];

describe('activeCueIndex', () => {
  it('finds the chunk on screen: from its start up to, not including, its end', () => {
    expect(activeCueIndex(cues, 0)).toBe(-1);
    expect(activeCueIndex(cues, 80)).toBe(0);
    expect(activeCueIndex(cues, 519)).toBe(0);
    expect(activeCueIndex(cues, 520)).toBe(1);
    expect(activeCueIndex(cues, 2590)).toBe(-1);
    expect(activeCueIndex(cues, 4000)).toBe(4);
    expect(activeCueIndex(cues, 6500)).toBe(-1);
    expect(activeCueIndex([], 100)).toBe(-1);
  });
});

describe('displayWords', () => {
  it('drops a trailing full stop or comma and keeps an exclamation or question mark', () => {
    expect(displayWords('ZMEU Energy,')).toEqual(['ZMEU', 'Energy']);
    expect(displayWords('fără zahăr.')).toEqual(['fără', 'zahăr']);
    expect(displayWords('înainte de repetiție!')).toEqual(['înainte', 'de', 'repetiție!']);
    expect(displayWords('N-are zahăr, de-asta')).toEqual(['N-are', 'zahăr,', 'de-asta']);
  });
});

describe('emphasisIndex', () => {
  it('moves through the words of a chunk in proportion to their length', () => {
    const cue = { text: 'ab abcd ab', startMs: 1000, endMs: 1800 };
    expect(emphasisIndex(cue, 1000)).toBe(0);
    expect(emphasisIndex(cue, 1199)).toBe(0);
    expect(emphasisIndex(cue, 1200)).toBe(1);
    expect(emphasisIndex(cue, 1599)).toBe(1);
    expect(emphasisIndex(cue, 1600)).toBe(2);
    expect(emphasisIndex(cue, 5000)).toBe(2);
  });
});

describe('captionKey', () => {
  it('changes with the chunk, and for bold also with the emphasised word', () => {
    expect(captionKey(cues, 'clean', 0)).toBe('none');
    expect(captionKey(cues, 'clean', 600)).toBe(captionKey(cues, 'clean', 1200));
    expect(captionKey(cues, 'clean', 600)).not.toBe(captionKey(cues, 'clean', 1300));
    expect(captionKey(cues, 'bold', 530)).not.toBe(captionKey(cues, 'bold', 1200));
  });
});

describe('emoji', () => {
  it('chooses from the fixed list by the first niche that has an entry', () => {
    expect(emojiForNiches(['music'])).toBe('🎤');
    expect(emojiForNiches(['lifestyle', 'fitness'])).toBe('💪');
    expect(emojiForNiches(['finance'])).toBe('🙌');
    expect(emojiForNiches()).toBe('🙌');
  });

  it('gives none to a creator whose posts have none', () => {
    expect(cues.map((_, i) => chunkEmoji(cues, i, 'none', ['music']))).toEqual([null, null, null, null, null]);
  });

  it('"some": one emoji, after the last chunk', () => {
    expect(cues.map((_, i) => chunkEmoji(cues, i, 'some', ['music']))).toEqual([null, null, null, null, '🎤']);
  });

  it('"often": after every chunk that ends a sentence, and the last', () => {
    expect(cues.map((_, i) => chunkEmoji(cues, i, 'often', ['fitness']))).toEqual([null, null, '💪', null, '💪']);
  });

  it('never decorates a title line that stays for the whole clip', () => {
    expect(chunkEmoji([{ text: 'steps in the sun', startMs: 0, endMs: 600000 }], 0, 'often', ['music'])).toBeNull();
  });
});

describe('the style of a player', () => {
  it('a deal carries what was matched and to whom', () => {
    expect(dealCaptions({ preset: 'label', emoji: 'some', summary: 'emoji in some posts, sentence case, short lines' }, { name: 'Ada Solc', niches: ['fitness'] })).toEqual({
      preset: 'label',
      emoji: 'some',
      matchedTo: { name: 'Ada Solc', summary: 'emoji in some posts, sentence case, short lines' },
      niches: ['fitness'],
    });
  });

  it('a plan with no style, and the studio, get the plain preset with no emoji', () => {
    expect(dealCaptions(undefined, { name: 'TAVO', niches: ['music'] })).toEqual(STUDIO_CAPTIONS);
    expect(STUDIO_CAPTIONS).toEqual({ preset: 'clean', emoji: 'none' });
  });

  it('says it in one line under the player', () => {
    expect(captionCopy.matched('TAVO', 'no emoji, sentence case, short lines')).toBe("Caption style matched to TAVO's posts: no emoji, sentence case, short lines.");
    expect(captionCopy.preset('clean')).toBe('Caption style: clean.');
  });
});
