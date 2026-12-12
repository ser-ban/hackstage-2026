import { useMemo, type CSSProperties } from 'react';
import { Inbox, Music2, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FieldTuple } from '@shared/contracts';
import { formatCount } from '@shared/format';
import { useField } from '@/lib';
import { Button, PageShell } from '@/ui';
import { MatchField } from '@/viz';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = {
  headline: "A brand's brief becomes a booked deal.",
  lead: 'Write what you are promoting. See which Romanian artists and creators fit and why, send offers, and get an answer from their manager.',
  brandTitle: 'I am a brand',
  brandBody: 'Write a brief, then send offers to the artists and creators who fit.',
  brandAction: 'Write a brief',
  managerTitle: 'I manage talent',
  managerBody: 'Each offer arrives in one inbox, set against your rate card.',
  managerAction: 'Open the inbox',
  studioTitle: 'For labels: song studio',
  studioBody: 'Pick a song and get three clip concepts creators can film with it.',
  studioAction: 'Open the studio',
  // The stats line: a number, then one of these.
  exampleProfiles: 'example profiles',
  publicProfiles: 'public profiles',
  niches: (n: number) => (n === 1 ? 'niche' : 'niches'),
  platforms: (n: number) => (n === 1 ? 'platform' : 'platforms'),
} as const;

const entries = [
  { to: '/brand', title: copy.brandTitle, body: copy.brandBody, action: copy.brandAction, Icon: PenLine },
  { to: '/inbox', title: copy.managerTitle, body: copy.managerBody, action: copy.managerAction, Icon: Inbox },
  { to: '/studio', title: copy.studioTitle, body: copy.studioBody, action: copy.studioAction, Icon: Music2 },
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

// The Field is the picture behind the headline: no fill of its own, no caption band.
const fieldVars = { '--mf-bg': 'transparent', '--mf-caption-min': '0px' } as CSSProperties;

/**
 * `/`: the way in (docs/19-frontend-reference.md). A full first screen: the match visual as the
 * dark picture, one dot per profile in the data, with the headline in heavy capitals at the bottom
 * left and the two likely actions under it. Then what the product does, as one large light
 * sentence. Then the three sides of a deal as framed blocks, and a line of counts.
 */
export function RoleEntry() {
  const field = useField();
  const stats = useMemo(() => fieldStats(field.data), [field.data]);
  return (
    <PageShell area="neutral" register="stage" width="wide" className="flex flex-col !px-0 !pb-0 !pt-0">
      <section className="relative isolate flex min-h-[calc(100vh-48px)] flex-col justify-end overflow-hidden px-4 pb-10 md:px-9 md:pb-12">
        {/* Decoration for assistive technology: the counts below carry what the Field shows. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-80 [&_.mf-captions]:hidden" style={fieldVars}>
          <MatchField status="idle" field={field.data} candidates={null} winnerIds={null} />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-gradient-to-t from-surface-0 to-transparent" />
        <h1 className="m-0 max-w-[920px] text-display text-fg-1">{copy.headline}</h1>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/brand">{copy.brandAction}</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link to="/inbox">{copy.managerAction}</Link>
          </Button>
        </div>
      </section>

      <section className="px-4 py-20 md:px-9 md:py-28">
        <p className="m-0 max-w-[25em] text-pretty text-[clamp(22px,2.55vw,36px)] font-[300] leading-[1.2] tracking-[0.04em] text-fg-1 md:ml-[12vw]">
          {copy.lead}
        </p>
      </section>

      <section className="grid gap-x-12 gap-y-12 px-4 pb-20 md:grid-cols-2 md:px-9 lg:grid-cols-3 xl:px-[8vw]">
        {entries.map((entry) => (
          <Link
            key={entry.to}
            to={entry.to}
            className="frame-taper group relative flex min-h-[300px] flex-col justify-end p-9 text-inherit no-underline outline-offset-4"
          >
            <entry.Icon aria-hidden="true" size={56} strokeWidth={1.1} className="absolute right-9 top-9 text-fg-4 transition-colors duration-press ease-stage group-hover:text-fg-2" />
            <h2 className="m-0 max-w-[9ch] text-[30px] font-[750] uppercase leading-none tracking-[-0.005em] text-fg-3 transition-colors duration-press ease-stage group-hover:text-fg-1">
              {entry.title}
            </h2>
            <p className="m-0 mt-5 max-w-[30ch] text-[17px] font-[300] leading-6 text-fg-3">{entry.body}</p>
            <span className="mt-6 text-micro text-match-fg">{entry.action}</span>
          </Link>
        ))}
      </section>

      {/* The line keeps its height while the counts load, so nothing below it moves. */}
      <p className="m-0 flex min-h-[58px] flex-wrap items-baseline gap-x-14 gap-y-4 border-t border-rule-1 px-4 pb-2 pt-6 md:px-9">
        {stats.map((stat) => (
          <span key={stat.label} className="inline-flex items-baseline gap-2">
            <span className="text-figure-lg text-fg-1">{formatCount(stat.value)}</span>
            <span className="text-body text-fg-3">{stat.label}</span>
          </span>
        ))}
      </p>
    </PageShell>
  );
}
