import { useEffect, useState, type RefObject } from 'react';
import type { CaptionCue, CaptionPreset } from '@shared/contracts';
import { Switch } from '../_local/Switch';
import { CaptionOverlay } from './CaptionOverlay';
import { captionKey, type PlayerCaptionStyle } from './captions';
import { captionCopy as copy } from './copy';

/**
 * The media element's time in milliseconds, read on every animation frame and handed on only when
 * the caption would look different (its key changes), so the player does not re-render per frame.
 */
function useCaptionTime(media: RefObject<{ currentTime: number } | null>, cues: readonly CaptionCue[], preset: CaptionPreset): number {
  const [state, setState] = useState({ key: 'none', timeMs: 0 });
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const timeMs = Math.round((media.current?.currentTime ?? 0) * 1000);
      const key = captionKey(cues, preset, timeMs);
      setState((previous) => (previous.key === key ? previous : { key, timeMs }));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [media, cues, preset]);
  return state.timeMs;
}

export interface PlayerCaptionsProps {
  /** The clip's clock, in seconds: a media element, or the player's own timeline. The voice starts with the clip. */
  media: RefObject<{ currentTime: number } | null>;
  cues: readonly CaptionCue[];
  style: PlayerCaptionStyle;
}

/** The captions of a playing clip: put it inside the player's frame, over the video. */
export function PlayerCaptions({ media, cues, style }: PlayerCaptionsProps) {
  const timeMs = useCaptionTime(media, cues, style.preset);
  return <CaptionOverlay cues={cues} preset={style.preset} emoji={style.emoji} niches={style.niches} timeMs={timeMs} />;
}

/** The "Captions" toggle of a player: a switch button named "Captions". The choice is the viewer's and is not stored. */
export function CaptionToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <Switch checked={on} onChange={onChange} label={copy.toggle} />;
}

/** The line under the player that says which style the captions use and what it was matched to. */
export function CaptionStyleLine({ style, className }: { style: PlayerCaptionStyle; className?: string }) {
  return (
    <p className={className} data-caption-style={style.preset} title={style.matchedTo ? copy.heuristic : undefined}>
      {style.matchedTo ? copy.matched(style.matchedTo.name, style.matchedTo.summary) : copy.preset(style.preset)}
    </p>
  );
}
