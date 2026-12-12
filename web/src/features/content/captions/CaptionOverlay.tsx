import type { CaptionCue, CaptionEmoji, CaptionPreset } from '@shared/contracts';
import { activeCueIndex, chunkEmoji, displayWords, emphasisIndex } from './captions';
import './captions.css';

export interface CaptionOverlayProps {
  cues: readonly CaptionCue[];
  preset: CaptionPreset;
  /** How often the creator's own posts carry emoji. "none": the captions carry none. */
  emoji: CaptionEmoji;
  /** The creator's niches: they choose the emoji when the style allows one. */
  niches?: readonly string[];
  /** The media element's current time, in milliseconds. */
  timeMs: number;
}

/**
 * The caption chunk that is on screen at `timeMs`, drawn over the video in one of the four
 * presets. It fills its parent, which must be positioned (the player's frame). Decorative for
 * assistive technology: the same lines are on the concept card under "What you say".
 */
export function CaptionOverlay({ cues, preset, emoji, niches, timeMs }: CaptionOverlayProps) {
  const index = activeCueIndex(cues, timeMs);
  const cue = cues[index];
  const words = cue ? displayWords(cue.text) : [];
  const mark = cue ? chunkEmoji(cues, index, emoji, niches) : null;
  const on = cue && preset === 'bold' ? emphasisIndex(cue, timeMs) : -1;
  return (
    <div className="cap-layer" data-captions={preset} data-cue={index} aria-hidden="true">
      {cue && words.length > 0 ? (
        // Keyed by the cue, so a new chunk fades in and a new emphasised word does not.
        <p key={index} className="cap-chunk">
          <span className="cap-line">
            {words.map((word, i) => (
              <span key={i} className="cap-word" data-on={i === on}>
                {i > 0 ? ' ' : ''}
                {word}
              </span>
            ))}
            {mark ? <span className="cap-emoji">{mark}</span> : null}
          </span>
        </p>
      ) : null}
    </div>
  );
}
