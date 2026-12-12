import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { Skeleton } from '@/ui';
import { copy } from './copy';
import { useDemoFilm } from './data';
import { chapterSeek, clampSeek, clock, markedChapter, seekByKey, type DemoFilm, type FilmChapter } from './logic';
import { Reveal } from './Reveal';

const c = copy.film;

/**
 * A control of the bar: the same 32 px square as the clip player's, with its three states. Its
 * name says what a press does and its icon shows how things stand; it carries no pressed state,
 * so a film at rest is never announced as doing something.
 */
function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="hit-44 press inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border-0 bg-transparent text-fg-2 hover:bg-tint-2 hover:text-fg-1 [&>svg]:h-4 [&>svg]:w-4"
    >
      {children}
    </button>
  );
}

const two = (i: number) => String(i + 1).padStart(2, '0');

/**
 * The chapters. With a film each row is a button that takes the film to the chapter's start; the
 * one that is playing carries the accent (the active choice). Without a film the titles are a
 * plain list: nothing to press.
 */
function ChapterList({ chapters, current, onPick }: { chapters: readonly FilmChapter[] | readonly string[]; current?: number; onPick?: (index: number) => void }) {
  return (
    <div className="ld-chapters">
      <p className="ld-chapters-key">{c.chapters}</p>
      <ol className="ld-chapter-list">
        {chapters.map((chapter, i) => {
          const title = typeof chapter === 'string' ? chapter : chapter.title;
          const inner = (
            <>
              <span className="ld-chapter-no figure">{two(i)}</span>
              <span className="ld-chapter-title">{title}</span>
              {typeof chapter === 'string' ? null : <span className="ld-chapter-time figure">{clock(chapter.t)}</span>}
            </>
          );
          return (
            <li key={`${i}-${title}`}>
              {onPick ? (
                <button type="button" className="ld-chapter press press-soft" aria-current={i === current ? 'true' : undefined} onClick={() => onPick(i)}>
                  {inner}
                </button>
              ) : (
                <span className="ld-chapter">{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The frame while there is no recording: a still that says so, at the film's size. */
function PendingStill() {
  return (
    <div className="ld-film-frame ld-film-still lift-2">
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <span className="ld-film-pending">
        <span aria-hidden="true" className="ld-film-square" />
        {c.pending}
      </span>
    </div>
  );
}

/**
 * The recorded walkthrough in a 16:9 frame, with the product's control language (the clip
 * player's): play and pause, the sound, the clock, full screen, and a position line along the
 * foot of the frame that can be dragged. It never starts on its own. `onMissing` is called when
 * the file cannot be played, so the section can show the still instead.
 */
function FilmPlayer({ film, onMissing }: { film: DemoFilm; onMissing: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [full, setFull] = useState(false);
  // No chapter is marked while the film rests on its poster: the poster may be any frame. The
  // marker appears once the film has been played or taken to a position.
  const started = useRef(false);
  const [time, setTime] = useState({ now: 0, chapter: -1 });
  const [total, setTotal] = useState(film.durationS);

  // The film's own clock: the position line follows every frame (a transform, no render); the
  // clock and the chapter marker change when their value does.
  const show = (seconds: number) => {
    const length = videoRef.current && videoRef.current.duration > 0 ? videoRef.current.duration : total;
    if (fillRef.current && length > 0) fillRef.current.style.transform = `scaleX(${Math.min(1, seconds / length).toFixed(4)})`;
    const now = Math.floor(seconds);
    const chapter = markedChapter(film.chapters, seconds, started.current);
    setTime((last) => (last.now === now && last.chapter === chapter ? last : { now, chapter }));
  };
  const showRef = useRef(show);
  showRef.current = show;
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    const tick = () => {
      if (videoRef.current) showRef.current(videoRef.current.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement !== null && document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };
  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const to = clampSeek(seconds, video.duration > 0 ? video.duration : total);
    started.current = true;
    video.currentTime = to;
    show(to);
  };
  const seekAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const length = videoRef.current && videoRef.current.duration > 0 ? videoRef.current.duration : total;
    if (box.width > 0 && length > 0) seek(((event.clientX - box.left) / box.width) * length);
  };
  const seekKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const to = seekByKey(event.key, video.currentTime, video.duration > 0 ? video.duration : total);
    if (to === null) return;
    event.preventDefault();
    seek(to);
  };
  // A chapter: the film goes to its start and plays from there.
  const pickChapter = (index: number) => {
    const video = videoRef.current;
    const to = chapterSeek(film.chapters, index, video && video.duration > 0 ? video.duration : total);
    if (!video || to === null) return;
    seek(to);
    void video.play().catch(() => undefined);
  };
  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };
  // A film that does not load is asked for again a few times (the server may be restarting)
  // before the section falls back to the still.
  const tries = useRef(0);
  const retry = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(retry.current), []);
  const failed = () => {
    if (tries.current >= 3) {
      onMissing();
      return;
    }
    tries.current += 1;
    retry.current = window.setTimeout(() => videoRef.current?.load(), 2000);
  };
  const toggleFull = () => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement === root) void document.exitFullscreen().catch(() => undefined);
    else void root.requestFullscreen?.().catch(() => undefined);
  };

  const canFull = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const chapter = film.chapters[time.chapter];
  return (
    <>
      <div ref={rootRef} className="ld-player" data-player="">
        <div className="ld-film-frame lift-2">
          <video
            ref={videoRef}
            src={film.src}
            poster={film.poster ?? undefined}
            preload="metadata"
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            aria-label={c.label}
            className="ld-film-video"
            onClick={togglePlay}
            onPlay={(event) => {
              started.current = true;
              setPlaying(true);
              show(event.currentTarget.currentTime);
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onLoadedMetadata={(event) => {
              if (event.currentTarget.duration > 0 && Number.isFinite(event.currentTarget.duration)) setTotal(event.currentTarget.duration);
            }}
            onSeeked={(event) => show(event.currentTarget.currentTime)}
            onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
            onError={failed}
          />
          {!playing ? (
            <span aria-hidden="true" className="ld-film-play pop">
              <Play />
            </span>
          ) : null}
          <div
            role="slider"
            tabIndex={0}
            aria-label={c.seek}
            aria-valuemin={0}
            aria-valuemax={Math.round(total)}
            aria-valuenow={time.now}
            aria-valuetext={`${clock(time.now)} / ${clock(total)}`}
            className="ld-seek"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              seekAt(event);
            }}
            onPointerMove={(event) => {
              if (event.buttons & 1) seekAt(event);
            }}
            onKeyDown={seekKey}
          >
            <span aria-hidden="true" className="ld-progress">
              <span ref={fillRef} />
              {/* Where each chapter starts. */}
              {total > 0
                ? film.chapters.map((item) => (item.t > 0 ? <i key={item.t} style={{ left: `${((item.t / total) * 100).toFixed(3)}%` }} /> : null))
                : null}
            </span>
          </div>
        </div>
        <div className="ld-film-bar lift-1">
          <IconButton label={playing ? c.pause : c.play} onClick={togglePlay}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </IconButton>
          {/* The icon shows whether the film's sound is on; the name says what a press does. */}
          <IconButton label={muted ? c.unmute : c.mute} onClick={toggleSound}>
            {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </IconButton>
          <span aria-hidden="true" className="ld-film-clock figure">
            {clock(time.now)}
            <span className="text-fg-4"> / {clock(total)}</span>
          </span>
          {chapter ? <span className="ld-film-now">{chapter.title}</span> : <span className="flex-1" />}
          {canFull ? (
            <IconButton label={full ? c.exitFullscreen : c.fullscreen} onClick={toggleFull}>
              {full ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
            </IconButton>
          ) : null}
        </div>
      </div>
      {film.chapters.length > 0 ? <ChapterList chapters={film.chapters} current={time.chapter} onPick={pickChapter} /> : null}
    </>
  );
}

/**
 * "See it work": the recorded walkthrough of the product with its chapters. The film and its
 * chapters come from `/hero/demo.json`, a file that sits beside the video; while that file is
 * absent the section shows a still and the working titles of the chapters.
 */
export function DemoFilmSection() {
  const film = useDemoFilm();
  const [broken, setBroken] = useState(false);
  const ready = film.data && !broken ? film.data : null;
  return (
    <section className="ld-section ld-film" aria-labelledby="ld-film-title">
      <Reveal as="h2" mode="self" id="ld-film-title" className="ld-title">
        {c.title}
      </Reveal>
      <Reveal className="ld-film-grid" mode="self">
        {film.isPending ? (
          <div className="ld-film-frame" aria-hidden="true">
            <Skeleton shape="block" height="100%" className="!rounded-lg" />
          </div>
        ) : ready ? (
          <FilmPlayer film={ready} onMissing={() => setBroken(true)} />
        ) : (
          <>
            <PendingStill />
            <ChapterList chapters={c.workingChapters} />
          </>
        )}
      </Reveal>
    </section>
  );
}
