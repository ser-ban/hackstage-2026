import { useMemo } from 'react';
import { Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FieldTuple } from '@shared/contracts';
import { formatCount } from '@shared/format';
import { useField } from '@/lib';
import { Button, PageShell } from '@/ui';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = {
  headline: "A brand's brief becomes a booked deal.",
  brandTitle: 'I am a brand',
  brandBody: 'Write a brief, then send offers to the artists and creators who fit.',
  brandAction: 'Write a brief',
  managerTitle: 'I manage talent',
  managerBody: 'Each offer arrives in one inbox, set against your rate card.',
  managerAction: 'Open the inbox',
  studioTitle: 'For labels: song studio',
  studioBody: 'Pick a song and get three clip concepts creators can film with it.',
  // Temporary, until the film is delivered.
  videoPlaceholder: 'Video placeholder',
  videoNote: 'Temporary. The film goes here and fills this area.',
  // The stats line: a number, then one of these.
  exampleProfiles: 'example profiles',
  publicProfiles: 'public profiles',
  niches: (n: number) => (n === 1 ? 'niche' : 'niches'),
  platforms: (n: number) => (n === 1 ? 'platform' : 'platforms'),
} as const;

const entries = [
  { to: '/brand', title: copy.brandTitle, body: copy.brandBody },
  { to: '/inbox', title: copy.managerTitle, body: copy.managerBody },
  { to: '/studio', title: copy.studioTitle, body: copy.studioBody },
] as const;

/** What the field holds, counted: [id, nicheIndex, platformCode, followers, laneCode]. */
function fieldStats(nodes: readonly FieldTuple[] | undefined): { value: number; label: string }[] {
  if (!nodes || nodes.length === 0) return [];
  const niches = new Set<number>();
  const platforms = new Set<number>();
  let open = 0;
  for (const node of nodes) {
    niches.add(node[1]);
    platforms.add(node[2]);
    if (node[4] === 1) open += 1;
  }
  return [
    ...(open > 0 ? [{ value: open, label: copy.publicProfiles }] : []),
    { value: nodes.length - open, label: copy.exampleProfiles },
    { value: niches.size, label: copy.niches(niches.size) },
    { value: platforms.size, label: copy.platforms(platforms.size) },
  ];
}

/**
 * The film at the top of `/`. TEMPORARY: a placeholder until the video is delivered. To put the
 * film in, replace the inside of this block with
 * `<video autoPlay muted loop playsInline className="h-full w-full object-cover" src="..." />`;
 * the block already takes whatever height the page has left, and crops to it.
 */
function HeroFilm() {
  return (
    <div
      role="img"
      aria-label={copy.videoPlaceholder}
      className="relative flex min-h-[150px] flex-1 items-center justify-center overflow-hidden border-b border-rule-1 bg-surface-2"
      style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 22px, rgba(253, 253, 253, 0.03) 22px 23px)' }}
    >
      <div aria-hidden="true" className="flex flex-col items-center gap-2 px-4 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center border border-rule-3 text-fg-2">
          <Play size={20} strokeWidth={1.4} />
        </span>
        <p className="m-0 mt-1 text-micro text-fg-2">{copy.videoPlaceholder}</p>
        <p className="m-0 text-label text-fg-4">{copy.videoNote}</p>
      </div>
    </div>
  );
}

/**
 * `/`: the way in (docs/19-frontend-reference.md). One laptop screen, no scrolling: the film fills
 * the top and takes whatever height is left; everything the page says and offers sits in the band
 * under it: the headline in heavy capitals with the two likely actions on the left, the three sides
 * of a deal as framed blocks on the right, then a line of counts. Under 860 px the band stacks and
 * the page scrolls.
 */
export function RoleEntry() {
  const field = useField();
  const stats = useMemo(() => fieldStats(field.data), [field.data]);
  return (
    <PageShell area="neutral" register="stage" width="wide" className="flex flex-col !px-0 !pb-0 !pt-0">
      {/* The bar is 48 px and the footer line about 49 px: the rest of the window is this column. */}
      <div className="flex min-h-[calc(100vh-97px)] flex-1 flex-col">
        <HeroFilm />

        <div className="grid gap-x-10 gap-y-7 px-4 py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-end md:px-9 md:py-7">
          <div className="flex min-w-0 flex-col gap-5">
            <h1 className="m-0 text-[clamp(30px,3.7vw,54px)] font-[800] uppercase leading-[0.92] tracking-[-0.015em] text-fg-1 [text-wrap:balance]">
              {copy.headline}
            </h1>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/brand">{copy.brandAction}</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link to="/inbox">{copy.managerAction}</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {entries.map((entry) => (
              <Link
                key={entry.to}
                to={entry.to}
                className="frame-taper group relative flex min-h-[118px] flex-col justify-end p-4 text-inherit no-underline outline-offset-4 lg:p-5"
              >
                <h2 className="m-0 text-[16px] font-[750] uppercase leading-[1.05] text-fg-3 transition-colors duration-press ease-stage group-hover:text-fg-1 lg:text-[18px]">
                  {entry.title}
                </h2>
                <p className="m-0 mt-2 text-label text-fg-3">{entry.body}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Left out on a short window, so the film keeps its height. */}
        <p className="m-0 flex min-h-[47px] flex-wrap items-baseline gap-x-12 gap-y-2 border-t border-rule-1 px-4 py-3 md:px-9 [@media(max-height:640px)]:hidden">
          {stats.map((stat) => (
            <span key={stat.label} className="inline-flex items-baseline gap-2">
              <span className="text-figure-md text-fg-1">{formatCount(stat.value)}</span>
              <span className="text-label text-fg-3">{stat.label}</span>
            </span>
          ))}
        </p>
      </div>
    </PageShell>
  );
}
