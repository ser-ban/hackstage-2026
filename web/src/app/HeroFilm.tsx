import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = {
  label: 'The film: connecting brands to their real community, through creators.',
  play: 'Play the film',
  pause: 'Pause the film',
  soundOn: 'Turn sound on',
  soundOff: 'Turn sound off',
} as const;

// The film and its still (docs/hero-film-sources.md says what it is made of). They are served from
// the web app's own folder, with range requests, so a seek does not fetch the whole file.
const FILM = { full: '/hero/hero-C5-web-1080p.mp4', small: '/hero/hero-C5-web-720p.mp4', poster: '/hero/hero-C5-poster-emblem.webp' } as const;

/** The 720p file for a small or data-saving screen; the 1080p one otherwise. Decided once, on arrival. */
function pickSource(): string {
  if (typeof window === 'undefined') return FILM.full;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const slow = connection?.saveData === true || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? '');
  const drawn = Math.min(window.innerWidth, ((window.innerHeight - 64) * 16) / 9) * (window.devicePixelRatio || 1);
  return slow || drawn <= 1280 ? FILM.small : FILM.full;
}

/**
 * The film at the top of `/` (docs/19-frontend-reference.md, section 5). It is 16:9 and is never
 * cropped: the slot is as tall as the film at the window's width, or the window under the bar when
 * that is less, and the film is fitted inside it on its own near-black. It starts muted and loops.
 * The sound button starts the loop again with sound; the other one pauses it. With reduced motion
 * nothing starts by itself: the still stands until "Play the film" is pressed.
 */
export function HeroFilm() {
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const [src] = useState(pickSource);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const fill = useRef<HTMLSpanElement>(null);

  // The line along the foot follows the film frame by frame (a transform, no render).
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    const tick = () => {
      const el = video.current;
      if (el && fill.current && el.duration > 0) fill.current.style.transform = `scaleX(${Math.min(1, el.currentTime / el.duration).toFixed(4)})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Muted autoplay, set from code: React does not write the `muted` attribute a browser checks.
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.muted = true;
    if (!reduced) void el.play().catch(() => undefined);
  }, [reduced]);

  const togglePlay = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  };

  const toggleSound = () => {
    const el = video.current;
    if (!el) return;
    if (sound) {
      el.muted = true;
      setSound(false);
      return;
    }
    // With sound the film starts from its first frame, so the soundtrack is heard from its start.
    el.currentTime = 0;
    el.muted = false;
    setSound(true);
    void el.play().catch(() => {
      // The browser refused sound: the film stays as it was.
      el.muted = true;
      setSound(false);
    });
  };

  return (
    <section aria-label={copy.label} className="hero-film">
      <video
        ref={video}
        className="hero-film-video"
        src={src}
        poster={FILM.poster}
        loop
        muted
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        // The picture carries its own words; they are in the section's name.
        aria-hidden="true"
        tabIndex={-1}
      />
      {/* Where the film is in its loop. */}
      <span aria-hidden="true" className="hero-film-progress">
        <span ref={fill} />
      </span>
      <div className="hero-film-controls">
        {/* With reduced motion the still waits: its Play carries its words, so it is found at once. It
            stands in the corner with the other control, clear of the emblem in the middle of the still. */}
        {reduced && !playing ? (
          <button type="button" className="hero-film-btn hero-film-start press" onClick={togglePlay}>
            <Play aria-hidden="true" size={16} strokeWidth={2} />
            {copy.play}
          </button>
        ) : (
          <button type="button" className="hero-film-btn press" aria-label={playing ? copy.pause : copy.play} title={playing ? copy.pause : copy.play} onClick={togglePlay}>
            {playing ? <Pause aria-hidden="true" size={16} strokeWidth={2} /> : <Play aria-hidden="true" size={16} strokeWidth={2} />}
          </button>
        )}
        <button type="button" className="hero-film-btn press" aria-label={sound ? copy.soundOff : copy.soundOn} title={sound ? copy.soundOff : copy.soundOn} onClick={toggleSound}>
          {sound ? <Volume2 aria-hidden="true" size={16} strokeWidth={2} /> : <VolumeX aria-hidden="true" size={16} strokeWidth={2} />}
        </button>
      </div>
    </section>
  );
}
