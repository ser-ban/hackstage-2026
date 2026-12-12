import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { CaptionCue } from '@shared/contracts';
import { cn } from '@/lib';
import { PhoneFrame } from '@/ui';
import { previewCopy as copy } from './copy';
import { STUDIO_CAPTIONS, type PlayerCaptionStyle } from './captions/captions';
import { joinClips, othersRunning, pauseOthers, setResting, YIELD_EVENT } from './one-clip';
import { holdsLastFrame, pictureSeconds, positionSeconds, timelineSeconds, type Tail } from './timeline';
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
  /**
   * The sound is a song excerpt, not a part of the clip: it runs on while the clip loops under it.
   * Without it the sound belongs to the clip, and picture and sound share one timeline.
   */
  soundRunsOn?: boolean;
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
 * dragged. The clip loops; the sound never starts on its own. Picture and sound share one
 * timeline (timeline.ts): when the sound is longer than the picture, the picture rests on its
 * last frame until the sound has ended, and both start again together. Under reduced motion the clip does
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
  soundRunsOn = false,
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
  // One timeline for picture and sound (timeline.ts). `total` is its length once the lengths are
  // known; `tail` is set while the picture rests on its last frame and the sound finishes.
  const [hold, setHold] = useState(false);
  const total = useRef(0);
  const tail = useRef<Tail | null>(null);
  // The timeline's position in seconds, for the captions: it runs on while the picture rests.
  const clockRef = useRef({ currentTime: 0 });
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
    const leave = joinClips(video);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const busy = yields && othersRunning(video);
    if (!still && !busy) void video.play().catch(() => undefined);
    return leave;
  }, [url, yields]);

  // The separate tracks of a faceless clip: the spoken lines or the song, and the bed.
  const tracks = () => [audioRef.current, bedRef.current].filter((track): track is HTMLAudioElement => track !== null);
  // A song excerpt keeps running while the clip loops under it: it is not on the clip's timeline.
  const runsOn = (track: HTMLAudioElement) => soundRunsOn && track === audioRef.current;
  const position = (video: HTMLVideoElement) => positionSeconds(video.currentTime, video.duration, tail.current, performance.now());
  const running = (video: HTMLVideoElement) => (tail.current ? tail.current.running : !video.paused);
  // Puts every track at the clip's position and, with the sound on and the clip running, plays it.
  const follow = (video: HTMLVideoElement) => {
    const at = position(video);
    for (const track of tracks()) {
      if (!runsOn(track)) {
        if (Number.isFinite(track.duration) && at >= track.duration) {
          track.pause();
          continue;
        }
        track.currentTime = at;
      }
      if (sound.current && running(video)) void track.play().catch(() => undefined);
    }
  };
  // The timeline is as long as the longer of the picture and the sound that belongs to it.
  const measure = () => {
    const video = videoRef.current;
    if (!video || !(video.duration > 0)) return;
    const length = timelineSeconds(video.duration, tracks().filter((track) => !runsOn(track)).map((track) => track.duration));
    total.current = length;
    setHold(holdsLastFrame(video.duration, length));
  };
  const setTail = (video: HTMLVideoElement, next: Tail | null) => {
    tail.current = next;
    setResting(video, next !== null && next.running);
  };
  // Picture and sound start again together, from the start.
  const restart = (video: HTMLVideoElement) => {
    setTail(video, null);
    video.currentTime = 0;
    for (const track of tracks()) if (!runsOn(track)) track.currentTime = 0;
    void video.play().catch(() => undefined);
  };

  // The timeline's clock draws the position line (a transform, no render) and the clock (once a second).
  useEffect(() => {
    let frame = 0;
    let shown = -1;
    let last = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video && video.duration > 0) {
        const length = total.current > 0 ? total.current : video.duration;
        const at = position(video);
        clockRef.current.currentTime = at;
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${Math.min(1, at / length).toFixed(4)})`;
        if (tail.current && at >= length) {
          // The sound has ended: one loop point for both.
          restart(video);
        } else if (at + 0.25 < last) {
          // The clip went back to its start: the tracks go with it.
          follow(video);
        }
        last = at;
        const now = Math.floor(at);
        if (now !== shown) {
          shown = now;
          setTime({ now, total: Math.round(length) });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Another clip started while this one rested on its last frame: this one stops.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const stop = () => {
      const rest = tail.current;
      if (!rest || !rest.running) return;
      setTail(video, { since: performance.now(), elapsed: rest.elapsed + (performance.now() - rest.since) / 1000, running: false });
      for (const track of tracks()) track.pause();
      setPlaying(false);
    };
    video.addEventListener(YIELD_EVENT, stop);
    return () => video.removeEventListener(YIELD_EVENT, stop);
  }, [url]);
  // A new clip starts its timeline from nothing.
  useEffect(() => {
    tail.current = null;
    total.current = 0;
    setHold(false);
  }, [url, audioUrl, bedUrl]);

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
    setTail(video, null);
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
    const rest = tail.current;
    if (rest) {
      // The picture rests on its last frame: play and pause act on the rest of the timeline.
      const now = performance.now();
      if (rest.running) {
        setTail(video, { since: now, elapsed: rest.elapsed + (now - rest.since) / 1000, running: false });
        for (const track of tracks()) track.pause();
        setPlaying(false);
      } else {
        pauseOthers(video);
        setTail(video, { since: now, elapsed: rest.elapsed, running: true });
        setPlaying(true);
        follow(video);
      }
      return;
    }
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };
  const length = (video: HTMLVideoElement) => (total.current > 0 ? total.current : video.duration);
  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (!video || !(video.duration > 0)) return;
    const to = Math.max(0, Math.min(length(video) - 0.05, seconds));
    const was = running(video);
    if (holdsLastFrame(video.duration, length(video)) && to >= video.duration - 0.05) {
      // Past the end of the picture: it shows its last frame and the sound goes on from there.
      video.pause();
      video.currentTime = pictureSeconds(to, video.duration);
      setTail(video, { since: performance.now(), elapsed: Math.max(0, to - video.duration), running: was });
      setPlaying(was);
    } else {
      const rested = tail.current !== null;
      setTail(video, null);
      video.currentTime = to;
      if (rested && was) void video.play().catch(() => undefined);
    }
    follow(video);
  };
  const seekAt = (event: PointerEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !(video.duration > 0)) return;
    const box = event.currentTarget.getBoundingClientRect();
    seek(((event.clientX - box.left) / box.width) * length(video));
  };
  const seekKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const at = position(video);
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: length(video) }[event.key];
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
              // With a sound longer than the picture the loop is the timeline's, not the element's.
              loop={!hold}
              preload="auto"
              playsInline
              disablePictureInPicture
              controlsList="nodownload noplaybackrate noremoteplayback"
              onContextMenu={(event) => event.preventDefault()}
              onClick={togglePlay}
              onLoadedMetadata={measure}
              onPlay={(event) => {
                setTail(event.currentTarget, null);
                setPlaying(true);
                follow(event.currentTarget);
                // Never two clips at once: the one that starts stops the others.
                pauseOthers(event.currentTarget);
              }}
              onPause={(event) => {
                // The picture reached its end and the sound has more to say: that is not a pause.
                if (event.currentTarget.ended && holdsLastFrame(event.currentTarget.duration, total.current)) return;
                if (tail.current) return;
                setPlaying(false);
                for (const track of tracks()) track.pause();
              }}
              onEnded={(event) => {
                // Only without the element's own loop: the picture rests on its last frame until the sound ends.
                if (!tail.current) setTail(event.currentTarget, { since: performance.now(), elapsed: 0, running: true });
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
          {captioned ? <PlayerCaptions media={clockRef} cues={cues} style={captionStyle} /> : null}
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
        {!talking && audioUrl ? <audio ref={audioRef} src={audioUrl} preload="metadata" onLoadedMetadata={measure} /> : null}
        {!talking && bedUrl ? <audio ref={bedRef} src={bedUrl} preload="metadata" onLoadedMetadata={measure} /> : null}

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
