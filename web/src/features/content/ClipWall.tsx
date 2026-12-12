import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Clapperboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ConceptFormat } from '@shared/contracts';
import { cn } from '@/lib';
import { AuthorityRing, Avatar, Button, Chip, Dialog, EmptyState, ErrorState, Overline, PlatformIcon, Segmented } from '@/ui';
import { ClipPlayer } from './ClipPlayer';
import { copy, formatLabel, wallCopy } from './copy';
import { brandsOf, clipLength, filterClips, NO_FILTER, useGalleryClips, type GalleryClip, type GalleryViewer, type KindFilter, type WallFilter } from './gallery';
import { joinClips, othersRunning, pauseOthers } from './one-clip';
import './content.css';

const TIER_LABEL = { nano: 'Nano', micro: 'Micro', mid: 'Mid', macro: 'Macro' } as const;
const KIND_ITEMS: { value: KindFilter; label: string }[] = [
  { value: 'all', label: wallCopy.kinds.all },
  { value: 'talking', label: wallCopy.kinds.talking },
  { value: 'faceless', label: wallCopy.kinds.faceless },
];

/** How long the wall stays on one clip before it moves to the next, while nobody points at a tile. */
const TURN_MS = 4_200;

/** The format of a clip in words: the concept formats have names; anything else is shown as sent. */
export const formatOf = (format: string): string => formatLabel[format as ConceptFormat] ?? format;
/** What a clip is called: its concept's title, or its format when it has none. */
export const titleOf = (clip: Pick<GalleryClip, 'title' | 'format'>): string => clip.title || formatOf(clip.format);

/**
 * The one moving picture of the wall: the clip of the tile that has the turn, over its poster. It
 * is the only video element the wall holds. Muted, and it joins the page's rule: when it starts,
 * any other clip stops; when another clip starts, this one is paused and the tile gives its turn up.
 */
function TileVideo({ url, onStopped }: { url: string; onStopped: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  const stopped = useRef(onStopped);
  stopped.current = onStopped;
  useEffect(() => {
    const video = ref.current;
    if (!video) return undefined;
    const leave = joinClips(video);
    void video.play().catch(() => undefined);
    return leave;
  }, [url]);
  return (
    <video
      ref={ref}
      src={url}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      tabIndex={-1}
      aria-hidden="true"
      onPlaying={(event) => {
        pauseOthers(event.currentTarget);
        setShown(true);
      }}
      onPause={() => stopped.current()}
      className={cn('wall-video', shown && 'wall-video-on')}
    />
  );
}

export interface ClipTilesProps {
  clips: readonly GalleryClip[];
  onOpen: (clip: GalleryClip) => void;
  /** The wall takes turns by itself: one clip plays for a moment, then the next one in view. Off under reduced motion. */
  turns?: boolean;
  /** Fewer columns, for a narrower place than the studio's wall. */
  dense?: boolean;
  className?: string;
}

/**
 * The tiles of a wall: one vertical clip each, its poster first. A tile under the pointer or with
 * the keyboard's focus plays its clip, muted; otherwise the wall takes turns, one clip at a time.
 * A tile is a button that opens the clip.
 */
export function ClipTiles({ clips, onOpen, turns = true, dense = false, className }: ClipTilesProps) {
  const [pointed, setPointed] = useState<string | null>(null);
  const [turn, setTurn] = useState<string | null>(null);
  const tiles = useRef(new Map<string, HTMLElement>());
  const pointedRef = useRef(pointed);
  pointedRef.current = pointed;

  useEffect(() => {
    if (!turns || clips.length === 0 || typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let last: string | null = null;
    const next = () => {
      if (pointedRef.current !== null || document.hidden) return;
      // The tiles on screen now, in order. With none in view, or while a player runs, the wall rests.
      const inView = clips.filter((clip) => {
        const box = tiles.current.get(clip.id)?.getBoundingClientRect();
        return box !== undefined && box.bottom > 80 && box.top < window.innerHeight - 40;
      });
      const own = last ? (tiles.current.get(last)?.querySelector('video') ?? null) : null;
      if (inView.length === 0 || othersRunning(own)) {
        last = null;
        setTurn(null);
        return;
      }
      const at = inView.findIndex((clip) => clip.id === last);
      last = inView[(at + 1) % inView.length].id;
      setTurn(last);
    };
    const first = window.setTimeout(next, 700);
    const timer = window.setInterval(next, TURN_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [clips, turns]);

  const active = pointed ?? turn;
  return (
    <ul className={cn('wall-grid', dense && 'wall-grid-dense', className)} data-wall-tiles="">
      {clips.map((clip) => {
        const title = titleOf(clip);
        const length = clipLength(clip.durationS);
        return (
          <li
            key={clip.id}
            ref={(node) => {
              if (node) tiles.current.set(clip.id, node);
              else tiles.current.delete(clip.id);
            }}
          >
            <button
              type="button"
              className="wall-tile press press-soft"
              data-clip={clip.id}
              data-kind={clip.clipKind}
              data-playing={active === clip.id || undefined}
              aria-haspopup="dialog"
              aria-label={wallCopy.open(title, clip.creator.name, clip.brand)}
              onClick={() => onOpen(clip)}
              onPointerEnter={(event) => (event.pointerType === 'touch' ? undefined : setPointed(clip.id))}
              onPointerLeave={() => setPointed((was) => (was === clip.id ? null : was))}
              onFocus={() => setPointed(clip.id)}
              onBlur={() => setPointed((was) => (was === clip.id ? null : was))}
            >
              {clip.posterUrl ? <img src={clip.posterUrl} alt="" loading="lazy" decoding="async" className="wall-poster" /> : null}
              {active === clip.id ? (
                <TileVideo
                  url={clip.url}
                  onStopped={() => {
                    // Another clip took over: the tile goes back to its poster.
                    setTurn((was) => (was === clip.id ? null : was));
                  }}
                />
              ) : null}
              <span className="wall-tags">
                {clip.labels.map((label) => (
                  <span key={label} className="clip-tag">
                    {label}
                  </span>
                ))}
              </span>
              <span className="wall-foot">
                <span className="wall-format">
                  <span className="clip-tag">{formatOf(clip.format)}</span>
                  {length ? <span className="wall-length figure">{length}</span> : null}
                </span>
                <span className="wall-who">
                  <Avatar id={clip.creator.id} name={clip.creator.name} size={28} />
                  <span className="wall-names">
                    <span className="wall-name">{clip.creator.name}</span>
                    {clip.brand ? <span className="wall-brand">{clip.brand}</span> : null}
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One clip, opened: the player with its controls, and beside it what the clip is and who it is for. */
export function ClipDialog({ clip, viewer = 'manager', onClose }: { clip: GalleryClip | null; viewer?: GalleryViewer; onClose: () => void }) {
  // The dialog keeps the last clip while it closes, so its content does not blank during the exit.
  const last = useRef(clip);
  if (clip) last.current = clip;
  const shown = clip ?? last.current;
  return (
    <Dialog open={clip !== null} onOpenChange={(open) => (open ? undefined : onClose())} title={shown ? titleOf(shown) : wallCopy.clip} size="md">
      {shown ? (
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)]" data-clip-open={shown.id}>
          <div className="flex justify-center">
            {clip ? (
              <ClipPlayer url={shown.url} poster={shown.posterUrl} label={titleOf(shown)} talking={shown.clipKind === 'talking'} audioUrl={shown.audioUrl} bedUrl={shown.bedUrl} className="wall-dialog-frame" />
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center gap-3">
              <Avatar id={shown.creator.id} name={shown.creator.name} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-h3 text-fg-1">{shown.creator.name}</span>
                <span className="flex items-center gap-2 text-label text-fg-3">
                  {shown.creator.handle ? <span className="truncate">@{shown.creator.handle}</span> : null}
                  <PlatformIcon platform={shown.creator.platform} size={16} />
                </span>
              </div>
              <Chip>{TIER_LABEL[shown.creator.tier]}</Chip>
              <AuthorityRing value={shown.creator.authority} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip>{formatOf(shown.format)}</Chip>
              {shown.brand ? <Chip tone="evidence">{wallCopy.for(shown.brand)}</Chip> : null}
            </div>
            {shown.caption ? (
              <div className="flex flex-col gap-1.5">
                <Overline as="span">{copy.caption}</Overline>
                <p className="m-0 text-body text-fg-1">{shown.caption}</p>
              </div>
            ) : null}
            {shown.labels.length > 0 ? (
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-label text-fg-3">
                {shown.labels.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            ) : null}
            {shown.offerId ? (
              <div className="mt-auto pt-1">
                <Button asChild variant="ghost" iconRight={<ArrowRight aria-hidden="true" />}>
                  <Link to={`/deal/${encodeURIComponent(shown.offerId)}/content?as=${viewer}`}>{wallCopy.openPlan}</Link>
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

/** The wall while its clips load: tiles of the same shape, so nothing moves when they arrive. */
function WallLoading() {
  return (
    <ul className="wall-grid" aria-busy="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li key={i} className={i > 3 ? 'max-lg:hidden' : undefined}>
          <span className="wall-tile shimmer block" />
        </li>
      ))}
    </ul>
  );
}

export interface ClipWallProps {
  /** Whose wall: the brand's holds no preview the manager has not shared. */
  viewer?: GalleryViewer;
  /** Where the filter row goes: the caller places it (beside the section's title). */
  children: (parts: { filters: ReactNode; wall: ReactNode; count: number | null }) => ReactNode;
}

/**
 * The wall of clips made in the studio: every clip the gallery holds, filtered by kind and by
 * brand, and the dialog that opens one. The parts are handed to the caller, which lays them out.
 */
export function ClipWall({ viewer = 'manager', children }: ClipWallProps) {
  const query = useGalleryClips(viewer);
  const clips = query.data;
  const [filter, setFilter] = useState<WallFilter>(NO_FILTER);
  const [open, setOpen] = useState<GalleryClip | null>(null);
  const brands = useMemo(() => brandsOf(clips ?? []), [clips]);
  const shown = useMemo(() => filterClips(clips ?? [], filter), [clips, filter]);

  const filters =
    clips && clips.length > 0 ? (
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2" data-wall-filters="">
        <Segmented label={wallCopy.kindLabel} size="md" value={filter.kind} onChange={(kind) => setFilter((was) => ({ ...was, kind }))} items={KIND_ITEMS} />
        {brands.length > 1 ? (
          <div role="group" aria-label={wallCopy.brandLabel} className="flex flex-wrap items-center gap-1.5">
            {brands.map((brand) => (
              <Chip key={brand} selected={filter.brand === brand} onClick={() => setFilter((was) => ({ ...was, brand: was.brand === brand ? null : brand }))}>
                {brand}
              </Chip>
            ))}
          </div>
        ) : null}
      </div>
    ) : null;

  const wall =
    clips === undefined ? (
      query.isError ? (
        <ErrorState compact title={wallCopy.error} onRetry={() => void query.refetch()} />
      ) : (
        <WallLoading />
      )
    ) : clips.length === 0 ? (
      <div className="wall-empty" data-wall="empty">
        <EmptyState icon={<Clapperboard />} title={wallCopy.empty} body={wallCopy.emptyBody} />
      </div>
    ) : shown.length === 0 ? (
      <div className="wall-empty" data-wall="none">
        <EmptyState title={wallCopy.emptyFilter} />
      </div>
    ) : (
      <ClipTiles clips={shown} onOpen={setOpen} turns={open === null} />
    );

  return (
    <>
      {children({ filters, wall, count: clips ? shown.length : null })}
      <ClipDialog clip={open} viewer={viewer} onClose={() => setOpen(null)} />
    </>
  );
}
