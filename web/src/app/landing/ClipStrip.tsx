import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, PhoneFrame } from '@/ui';
import { copy } from './copy';
import { useGalleryClips } from './data';
import type { GalleryClip } from './logic';
import { Reveal } from './Reveal';

const c = copy.clips;

/**
 * One generated clip: its poster in the phone frame. The clip itself is only asked for when the
 * pointer or keyboard focus is on the tile, or when it is pressed (which also keeps it playing on
 * a touch screen); it plays muted, in a loop. Under reduced motion only a press starts it.
 */
function ClipTile({ clip, active, onActive }: { clip: GalleryClip; active: boolean; onActive: (id: string | null, pinned?: boolean) => void }) {
  const still = useRef(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <li className="ld-clip">
      <PhoneFrame width="100%">
        {clip.posterUrl ? <img src={clip.posterUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : null}
        {active ? (
          <video
            src={clip.url}
            poster={clip.posterUrl ?? undefined}
            muted
            loop
            autoPlay
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            aria-hidden="true"
            tabIndex={-1}
            className="anim-fade-in absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        {clip.labels.length > 0 ? (
          <div className="ld-clip-tags">
            {clip.labels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        ) : null}
        <button
          type="button"
          aria-label={c.play(clip.creatorName, clip.brand)}
          aria-pressed={active}
          className="ld-clip-hit"
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse' && !still.current) onActive(clip.id);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') onActive(null);
          }}
          onFocus={(event) => {
            if (!still.current && event.currentTarget.matches(':focus-visible')) onActive(clip.id);
          }}
          onBlur={() => onActive(null)}
          onClick={() => onActive(clip.id, true)}
        />
      </PhoneFrame>
      <p className="ld-clip-name">{clip.creatorName}</p>
      {clip.brand || clip.format ? <p className="ld-clip-meta">{[clip.brand, clip.format].filter(Boolean).join(' · ')}</p> : null}
    </li>
  );
}

/**
 * A strip of generated clips from `GET /api/content/gallery`: six vertical tiles, posters at
 * rest, the clip while a tile is under the pointer. The whole section is absent while the
 * endpoint answers 404 or holds no clip.
 */
export function ClipStrip() {
  const clips = useGalleryClips();
  // One clip at a time. A pressed tile stays on until it is pressed again or another tile takes over.
  const [playing, setPlaying] = useState<{ id: string; pinned: boolean } | null>(null);
  if (!clips.data || clips.data.length === 0) return null;
  const onActive = (id: string | null, pinned = false) =>
    setPlaying((now) => {
      if (id === null) return now?.pinned ? now : null;
      if (pinned) return now?.id === id && now.pinned ? null : { id, pinned: true };
      return now?.pinned && now.id === id ? now : { id, pinned: false };
    });
  return (
    <section className="ld-section ld-clips" aria-labelledby="ld-clips-title">
      <Reveal className="ld-clips-head">
        <h2 id="ld-clips-title" className="ld-title">
          {c.title}
        </h2>
        <Button asChild variant="ghost" size="lg" iconRight={<ArrowRight aria-hidden="true" />}>
          <Link to="/studio">{c.all}</Link>
        </Button>
      </Reveal>
      <Reveal as="ul" className="ld-clip-row">
        {clips.data.map((clip) => (
          <ClipTile key={clip.id} clip={clip} active={playing?.id === clip.id} onActive={onActive} />
        ))}
      </Reveal>
    </section>
  );
}
