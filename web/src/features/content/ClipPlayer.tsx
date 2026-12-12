import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { CaptionCue } from '@shared/contracts';
import { cn } from '@/lib';
import { PhoneFrame } from '@/ui';
import { previewCopy as copy } from './copy';
import { STUDIO_CAPTIONS, type PlayerCaptionStyle } from './captions/captions';
import { CaptionToggle, PlayerCaptions } from './captions/PlayerCaptions';
import './content.css';

export interface ClipPlayerProps {
  /** The clip. It starts muted in a loop. The controls are our own, so there is no download control. */
  url: string | null;
  poster?: string | null;
  /** The accessible name of the clip. */
  label: string;
  /** Quiet tags drawn on the frame, top left. */
  tags?: string[];
  /** The clip's label already says the tags: they are hidden from assistive technology. */
  tagsHidden?: boolean;
  /** The voice is inside the clip: the sound control unmutes the clip itself. */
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
  /**
   * The clip starts on its own only while no other clip is running. Without it a clip starts on
   * its own and the others stop. No clip starts on its own under reduced motion.
   */
  yields?: boolean;
  /** Sizes the player: a width class or a width in `style`. The frame keeps 9:16. */
  className?: string;
  style?: CSSProperties;
}

/** The bed of a live preview plays about 18 dB under the voice. */
const BED_VOLUME = 0.13;

// One clip at a time: every player on the page is here, and a clip that starts pauses the others.
const clips = new Set<HTMLVideoElement>();

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function IconButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] transition-colors duration-press ease-stage hover:bg-tint-2 hover:text-fg-1 [&>svg]:h-4 [&>svg]:w-4',
        pressed ? 'text-fg-1' : 'text-fg-2',
      )}
    >
      {children}
    </button>
  );
}

/**
 * A clip in the phone frame with its bar of controls: play and pause, the sound, the clock, the
 * captions, full screen. The line along the foot of the frame shows the position and can be
 * dragged. The clip loops; the sound never starts on its own. Under reduced motion the clip does
 * not start on its own either: it rests on its poster or first frame until Play is pressed.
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
  yields = false,
  className,
  style,
}: ClipPlayerProps) {
  // Captions are on until the viewer switches them off; the choice is not stored.
  const [captionsOn, setCaptionsOn] = useState(true);
  const [soundOn, setSoundState] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);
  const [time, setTime] = useState({ now: 0, total: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const bedRef = useRef<HTMLAudioElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const sound = useRef(false);
  const notify = useRef(onSoundChange);
  notify.current = onSoundChange;

  const setSoundOn = (on: boolean) => {
    sound.current = on;
    setSoundState(on);
    notify.current?.(on);
  };
  // A player that goes away takes its sound with it.
  useEffect(() => () => notify.current?.(false), []);

  // The clip starts muted on its own, unless motion is reduced, or it yields and another clip runs.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    clips.add(video);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const busy = yields && [...clips].some((other) => other !== video && !other.paused);
    if (!still && !busy) void video.play().catch(() => undefined);
    return () => {
      clips.delete(video);
    };
  }, [url, yields]);

  // The separate tracks of a faceless clip: the spoken lines or the song, and the bed.
  const tracks = () => [audioRef.current, bedRef.current].filter((track): track is HTMLAudioElement => track !== null);
  // A track longer than the clip (a song excerpt) keeps running while the clip loops under it.
  const runsOn = (track: HTMLAudioElement, video: HTMLVideoElement) => Number.isFinite(track.duration) && track.duration > video.duration + 1;
  // Puts every track at the clip's position and, with the sound on and the clip running, plays it.
  const follow = (video: HTMLVideoElement) => {
    for (const track of tracks()) {
      const over = Number.isFinite(track.duration) && video.currentTime >= track.duration;
      if (!runsOn(track, video)) {
        if (over) {
          track.pause();
          continue;
        }
        track.currentTime = video.currentTime;
      }
      if (sound.current && !video.paused) void track.play().catch(() => undefined);
    }
  };

  // The clip's own clock draws the position line (a transform, no render) and the clock (once a second).
  useEffect(() => {
    let frame = 0;
    let shown = -1;
    let last = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video && video.duration > 0) {
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${Math.min(1, video.currentTime / video.duration).toFixed(4)})`;
        // The clip went back to its start: the tracks go with it.
        if (video.currentTime + 0.25 < last) follow(video);
        last = video.currentTime;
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

  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement !== null && document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  const silence = (video: HTMLVideoElement) => {
    video.muted = true;
    for (const track of tracks()) track.pause();
    setSoundOn(false);
  };
  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    if (soundOn) return silence(video);
    // From the start, so the lines are heard whole.
    video.currentTime = 0;
    if (talking) video.muted = false;
    for (const track of tracks()) {
      track.currentTime = 0;
      if (track === bedRef.current) track.volume = BED_VOLUME;
    }
    setSoundOn(true);
    void Promise.all([video.play(), ...tracks().map((track) => track.play())]).catch(() => {
      silence(video);
      void video.play().catch(() => undefined);
    });
  };
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };
  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (!video || !(video.duration > 0)) return;
    video.currentTime = Math.max(0, Math.min(video.duration - 0.05, seconds));
    follow(video);
  };
  const seekAt = (event: PointerEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !(video.duration > 0)) return;
    const box = event.currentTarget.getBoundingClientRect();
    seek(((event.clientX - box.left) / box.width) * video.duration);
  };
  const seekKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const to = { ArrowLeft: video.currentTime - 1, ArrowRight: video.currentTime + 1, Home: 0, End: video.duration }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    seek(to);
  };
  const toggleFull = () => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement === root) void document.exitFullscreen().catch(() => undefined);
    else void root.requestFullscreen?.().catch(() => undefined);
  };

  const hasSound = talking || Boolean(audioUrl || bedUrl);
  const captioned = captionsOn && cues.length > 0;
  const canFull = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  return (
    <div ref={rootRef} className={cn('flex min-w-0 flex-col items-center', className)} style={style} data-player="">
      <div className="clip-inner flex w-full min-w-0 flex-col items-center gap-3">
        <PhoneFrame width="100%">
          {url ? (
            <video
              ref={videoRef}
              src={url}
              poster={poster ?? undefined}
              muted={!talking || !soundOn}
              loop
              preload="auto"
              playsInline
              disablePictureInPicture
              controlsList="nodownload noplaybackrate noremoteplayback"
              onContextMenu={(event) => event.preventDefault()}
              onClick={togglePlay}
              onPlay={(event) => {
                setPlaying(true);
                follow(event.currentTarget);
                // Never two clips at once: the one that starts stops the others.
                for (const other of clips) if (other !== event.currentTarget && !other.paused) other.pause();
              }}
              onPause={() => {
                setPlaying(false);
                for (const track of tracks()) track.pause();
              }}
              aria-label={label}
              className="h-full w-full cursor-pointer object-cover"
            />
          ) : null}
          {!playing ? (
            <span aria-hidden="true" className="pop pointer-events-none absolute left-1/2 top-1/2 inline-flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white [&>svg]:h-5 [&>svg]:w-5">
              <Play />
            </span>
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
          {url ? (
            <div
              role="slider"
              tabIndex={0}
              aria-label={copy.seek}
              aria-valuemin={0}
              aria-valuemax={time.total}
              aria-valuenow={time.now}
              aria-valuetext={`${clock(time.now)} / ${clock(time.total)}`}
              className="clip-seek"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                seekAt(event);
              }}
              onPointerMove={(event) => {
                if (event.buttons & 1) seekAt(event);
              }}
              onKeyDown={seekKey}
            >
              <span aria-hidden="true" className="clip-progress">
                <span ref={fillRef} />
              </span>
            </div>
          ) : null}
        </PhoneFrame>

        {/* The sound of a faceless clip is on separate tracks that follow the clip; the clip itself stays muted. */}
        {!talking && audioUrl ? <audio ref={audioRef} src={audioUrl} preload="metadata" /> : null}
        {!talking && bedUrl ? <audio ref={bedRef} src={bedUrl} preload="metadata" /> : null}

        <div className="clip-bar w-full">
          <div className="lift-1 flex h-10 items-center gap-0.5 rounded-md px-1">
            <IconButton label={playing ? copy.pause : copy.play} onClick={togglePlay}>
              {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </IconButton>
            {/* The icon shows the state (a crossed speaker while silent); the name says what a press does. */}
            {hasSound ? (
              <IconButton label={soundOn ? copy.mute : copy.unmute} pressed={soundOn} onClick={toggleSound}>
                {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
              </IconButton>
            ) : null}
            <span aria-hidden="true" className="clip-time figure whitespace-nowrap pl-1.5 text-[12px] font-[520] leading-4 text-fg-2">
              {clock(time.now)}
              <span className="text-fg-4"> / {clock(time.total)}</span>
            </span>
            <span className="flex-1" />
            {cues.length > 0 ? <CaptionToggle on={captionsOn} onChange={setCaptionsOn} /> : null}
            {canFull ? (
              <IconButton label={full ? copy.exitFullscreen : copy.fullscreen} onClick={toggleFull}>
                {full ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
              </IconButton>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
