import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { CaptionCue } from '@shared/contracts';
import { cn } from '@/lib';
import { Button, PhoneFrame } from '@/ui';
import { previewCopy as copy } from './copy';
import { STUDIO_CAPTIONS, type PlayerCaptionStyle } from './captions/captions';
import { CaptionToggle, PlayerCaptions } from './captions/PlayerCaptions';
import './content.css';

export interface ClipPlayerProps {
  /** The clip. It plays muted in a loop and has no native controls, so there is no download control. */
  url: string | null;
  poster?: string | null;
  /** The accessible name of the clip. */
  label: string;
  /** Quiet tags drawn on the frame, top left. */
  tags?: string[];
  /** The clip's label already says the tags: they are hidden from assistive technology. */
  tagsHidden?: boolean;
  /** The voice is inside the clip: the sound control plays the clip once with its own sound. */
  talking?: boolean;
  /** The sound of a faceless clip, its own track, started with the clip. */
  audioUrl?: string | null;
  /** A live preview's sound bed: its own track, quiet under the voice. */
  bedUrl?: string | null;
  cues?: readonly CaptionCue[];
  captionStyle?: PlayerCaptionStyle;
  /** The concept's on-screen texts, drawn over the clip as HTML while the captions are off. Never part of the clip. */
  onScreenText?: string[];
  /** Called when the sound starts or stops. */
  onSoundChange?: (on: boolean) => void;
  /** Sizes the player: a width class or a width in `style`. The frame keeps 9:16. */
  className?: string;
  style?: CSSProperties;
}

/** The bed of a live preview plays about 18 dB under the voice. */
const BED_VOLUME = 0.13;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/**
 * A clip in the phone frame with its bar of controls: the sound, the clock, the captions. The
 * clip's progress is a hairline along the foot of the frame. The sound never starts on its own.
 */
export function ClipPlayer({
  url,
  poster,
  label,
  tags = [],
  tagsHidden = false,
  talking = false,
  audioUrl = null,
  bedUrl = null,
  cues = [],
  captionStyle = STUDIO_CAPTIONS,
  onScreenText = [],
  onSoundChange,
  className,
  style,
}: ClipPlayerProps) {
  // Captions are on until the viewer switches them off; the choice is not stored.
  const [captionsOn, setCaptionsOn] = useState(true);
  // The spoken lines play only after a click on "Sound on": never on their own.
  const [soundOn, setSoundState] = useState(false);
  const [time, setTime] = useState({ now: 0, total: 0 });
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const bedRef = useRef<HTMLAudioElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const notify = useRef(onSoundChange);
  notify.current = onSoundChange;

  const setSoundOn = (on: boolean) => {
    setSoundState(on);
    notify.current?.(on);
  };
  // A player that goes away takes its sound with it.
  useEffect(() => () => notify.current?.(false), []);

  // The clip's own clock draws the progress line (a transform, no render) and the clock (once a second).
  useEffect(() => {
    let frame = 0;
    let shown = -1;
    const tick = () => {
      const video = videoRef.current;
      if (video && video.duration > 0) {
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${Math.min(1, video.currentTime / video.duration).toFixed(4)})`;
        const now = Math.floor(video.currentTime);
        if (now !== shown) {
          shown = now;
          setTime({ now, total: Math.round(video.duration) });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const quiet = (video: HTMLVideoElement) => {
    video.muted = true;
    video.loop = true;
    setSoundOn(false);
    void video.play().catch(() => undefined);
  };
  // A talking clip has the voice in it: the sound control unmutes the clip itself.
  const toggleTalk = () => {
    const video = videoRef.current;
    if (!video) return;
    if (soundOn) return quiet(video);
    // The lines once from the start, with sound; afterwards the clip loops muted again.
    video.currentTime = 0;
    video.muted = false;
    video.loop = false;
    void video.play().then(
      () => setSoundOn(true),
      () => quiet(video),
    );
  };
  const toggleSound = () => {
    const audio = audioRef.current;
    const bed = bedRef.current;
    // The lines lead; with no voice the bed plays alone.
    const lead = audio ?? bed;
    if (!lead) return;
    if (soundOn) {
      audio?.pause();
      bed?.pause();
      setSoundOn(false);
      return;
    }
    // Start the sound and the clip together.
    lead.currentTime = 0;
    if (videoRef.current) videoRef.current.currentTime = 0;
    if (bed) {
      bed.volume = BED_VOLUME;
      bed.currentTime = 0;
      if (bed !== lead) void bed.play().catch(() => undefined);
    }
    void lead.play().then(
      () => setSoundOn(true),
      () => setSoundOn(false),
    );
  };
  const soundEnded = () => {
    bedRef.current?.pause();
    setSoundOn(false);
  };

  const hasSound = talking || Boolean(audioUrl || bedUrl);
  const captioned = captionsOn && cues.length > 0;
  return (
    <div className={cn('flex min-w-0 flex-col items-center gap-3', className)} style={style} data-player="">
      <PhoneFrame width="100%">
        {url ? (
          <video
            ref={videoRef}
            src={url}
            poster={poster ?? undefined}
            muted={!talking || !soundOn}
            loop={!talking || !soundOn}
            onEnded={talking ? (event) => quiet(event.currentTarget) : undefined}
            autoPlay
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(event) => event.preventDefault()}
            aria-label={label}
            className="h-full w-full object-cover"
          />
        ) : null}
        {captioned ? <PlayerCaptions media={videoRef} cues={cues} style={captionStyle} /> : null}
        {/* With captions on, the on-screen texts stay on the card and leave the frame. */}
        {!captioned && onScreenText.length > 0 ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[6%] flex flex-col items-center gap-1 px-3">
            {onScreenText.map((text, i) => (
              <span key={i} className="max-w-full rounded-sm bg-black/70 px-2 py-0.5 text-center text-[13px] font-[560] leading-[18px] text-white">
                {text}
              </span>
            ))}
          </div>
        ) : null}
        {tags.length > 0 ? (
          <div aria-hidden={tagsHidden || undefined} className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap gap-1 bg-gradient-to-b from-black/55 to-transparent p-2.5 pb-7">
            {tags.map((tag) => (
              <span key={tag} className="clip-tag">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        <span aria-hidden="true" className="clip-progress">
          <span ref={fillRef} />
        </span>
      </PhoneFrame>

      {/* The sound of a faceless clip is a separate track that the viewer switches on; the clip stays muted. */}
      {!talking && audioUrl ? <audio ref={audioRef} src={audioUrl} preload="none" onEnded={soundEnded} /> : null}
      {!talking && bedUrl ? <audio ref={bedRef} src={bedUrl} preload="none" onEnded={audioUrl ? undefined : soundEnded} /> : null}

      <div className="clip-bar w-full">
        <div className="lift-1 flex h-10 items-center gap-1.5 rounded-md pl-1.5 pr-1">
          {hasSound ? (
            <Button
              variant={soundOn ? 'ghost' : 'quiet'}
              size="sm"
              onClick={talking ? toggleTalk : toggleSound}
              aria-pressed={soundOn}
              iconLeft={soundOn ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            >
              {soundOn ? copy.soundOff : copy.soundOn}
            </Button>
          ) : null}
          <span aria-hidden="true" className={cn('clip-time figure whitespace-nowrap text-[12px] font-[520] leading-4 text-fg-2', !hasSound && 'pl-1.5')}>
            {clock(time.now)}
            <span className="text-fg-4"> / {clock(time.total)}</span>
          </span>
          <span className="flex-1" />
          {cues.length > 0 ? <CaptionToggle on={captionsOn} onChange={setCaptionsOn} /> : null}
        </div>
      </div>
    </div>
  );
}
