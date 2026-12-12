import { useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGallery } from '@/lib/gallery-hooks';
import { Button, PhoneFrame } from '@/ui';
import { copy } from './copy';
import { isSoundLine, pickStripClips, type StripClip } from './logic';
import { Reveal } from './Reveal';

const c = copy.clips;

/**
 * One generated clip: its poster in the phone frame. The clip itself is only asked for while the
 * pointer or keyboard focus is on the tile, or after a press (which keeps it playing, also on a
 * touch screen); it plays muted, in a loop. Under reduced motion only a press starts it.
 */
function ClipTile({ clip, active, onActive }: { clip: StripClip; active: boolean; onActive: (id: string | null, pinned?: boolean) => void }) {
  const still = useRef(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <li className="ld-clip">
      <PhoneFrame width="100%">
        <img src={clip.posterUrl} alt="" decoding="async" className="h-full w-full object-cover" />
        {active ? (
          <video
            src={clip.url}
            poster={clip.posterUrl}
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
        <button
          type="button"
          // The name says what a press does now, so a pressed tile is not "Play" while it plays.
          aria-label={active ? c.pause(clip.creatorName, clip.brand) : c.play(clip.creatorName, clip.brand)}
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
      {clip.brand ? <p className="ld-clip-meta">{clip.brand}</p> : null}
      {clip.ownLabels.filter((label) => !isSoundLine(label)).map((label) => (
        <p key={label} className="ld-clip-label">
          {label}
        </p>
      ))}
    </li>
  );
}

/**
 * A strip of generated clips from the gallery (`GET /api/content/gallery`, as the brand is given
 * it): six vertical tiles, posters at rest, the clip while a tile is under the pointer. The lines
 * the gallery gives with every clip ("AI-generated preview. ...") are the server's and are shown
 * once under the strip. The whole section is absent while the endpoint does not answer or holds
 * no clip that can be shown.
 */
export function ClipStrip() {
  const gallery = useGallery('brand');
  const strip = useMemo(() => pickStripClips(gallery.data?.items ?? []), [gallery.data]);
  // One clip at a time. A pressed tile stays on until it is pressed again or another tile takes over.
  const [playing, setPlaying] = useState<{ id: string; pinned: boolean } | null>(null);
  if (strip.clips.length === 0) return null;
  const onActive = (id: string | null, pinned = false) =>
    setPlaying((now) => {
      if (id === null) return now?.pinned ? now : null;
      if (pinned) return now?.id === id && now.pinned ? null : { id, pinned: true };
      return now?.pinned && now.id === id ? now : { id, pinned: false };
    });
  const said = strip.sharedLabels.filter((label) => !isSoundLine(label));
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
        {strip.clips.map((clip) => (
          <ClipTile key={clip.id} clip={clip} active={playing?.id === clip.id} onActive={onActive} />
        ))}
      </Reveal>
      {/* What every clip here is, said once. Nothing about sound: these tiles play muted and have no sound control. */}
      {said.length > 0 ? <p className="ld-clips-note">{said.join(' ')}</p> : null}
    </section>
  );
}
