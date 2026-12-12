// What the caption overlay shows at a given moment. Plain functions, so they can be tested
// without a browser (docs/15-content-addon.md, "Captions on preview clips").
import type { CaptionCue, CaptionEmoji, CaptionPreset, CaptionStyle } from '@shared/contracts';

/** What a player needs to draw captions: the style, and for a deal whose posts it was matched to. */
export interface PlayerCaptionStyle {
  preset: CaptionPreset;
  emoji: CaptionEmoji;
  /** The creator the style was matched to. Absent in the studio, where there is no creator. */
  matchedTo?: { name: string; summary: string };
  /** The creator's niches: they choose the emoji when the style allows one. */
  niches?: readonly string[];
}

/** The studio has no creator to match: the plain preset, no emoji. */
export const STUDIO_CAPTIONS: PlayerCaptionStyle = { preset: 'clean', emoji: 'none' };

/** The style of a deal's player. A plan from an older server carries none: the plain preset. */
export function dealCaptions(style: CaptionStyle | undefined, creator: { name: string; niches: readonly string[] }): PlayerCaptionStyle {
  if (!style) return STUDIO_CAPTIONS;
  return { preset: style.preset, emoji: style.emoji, matchedTo: { name: creator.name, summary: style.summary }, niches: creator.niches };
}

/** The cue on screen at this time, or -1. A cue runs from its start up to, not including, its end. */
export function activeCueIndex(cues: readonly CaptionCue[], timeMs: number): number {
  return cues.findIndex((cue) => timeMs >= cue.startMs && timeMs < cue.endMs);
}

/**
 * The words of a chunk as they are drawn: a trailing full stop or comma is dropped, as in
 * subtitles; a question or exclamation mark stays.
 */
export function displayWords(text: string): string[] {
  return text
    .trim()
    .replace(/[.,;:]+$/u, '')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * The word the `bold` preset emphasises at this time: the words share the cue's time in
 * proportion to their length.
 */
export function emphasisIndex(cue: CaptionCue, timeMs: number): number {
  const words = displayWords(cue.text);
  if (words.length === 0) return -1;
  const total = words.reduce((sum, word) => sum + word.length, 0);
  const at = Math.min(1, Math.max(0, (timeMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs)));
  let passed = 0;
  for (let i = 0; i < words.length; i += 1) {
    passed += (words[i] as string).length;
    if (at < passed / total) return i;
  }
  return words.length - 1;
}

// The short fixed list. The first of the creator's niches that has an entry decides.
const EMOJI_BY_NICHE: Record<string, string> = {
  music: '🎤',
  fitness: '💪',
  sports: '💪',
  food: '🍴',
  nutrition: '🍴',
  travel: '✈️',
  fashion: '👟',
  beauty: '💄',
  gaming: '🎮',
  pets: '🐾',
  tech: '💻',
};
const EMOJI_DEFAULT = '🙌';

export function emojiForNiches(niches: readonly string[] = []): string {
  for (const niche of niches) {
    const found = EMOJI_BY_NICHE[niche];
    if (found) return found;
  }
  return EMOJI_DEFAULT;
}

const endsSentence = (text: string): boolean => /[.!?…]["”’)]?$/u.test(text.trim());

/**
 * The emoji after a chunk, or null. A creator whose posts have none gets none. "some": only the
 * last chunk of the clip. "often": every chunk that ends a sentence, and the last. Never more
 * than one per chunk, and none on a title line that stays for the whole clip.
 */
export function chunkEmoji(cues: readonly CaptionCue[], index: number, policy: CaptionEmoji, niches: readonly string[] = []): string | null {
  const cue = cues[index];
  if (!cue || policy === 'none' || cues.length < 2) return null;
  const last = index === cues.length - 1;
  if (policy === 'some' ? !last : !last && !endsSentence(cue.text)) return null;
  return emojiForNiches(niches);
}

/**
 * A key that changes only when the picture changes: the cue, and for `bold` the emphasised word.
 * The player re-renders the overlay when the key changes, not on every frame.
 */
export function captionKey(cues: readonly CaptionCue[], preset: CaptionPreset, timeMs: number): string {
  const index = activeCueIndex(cues, timeMs);
  if (index < 0) return 'none';
  return preset === 'bold' ? `${index}:${emphasisIndex(cues[index] as CaptionCue, timeMs)}` : String(index);
}
