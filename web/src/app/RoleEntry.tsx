import { useMemo, type CSSProperties } from 'react';
import { ArrowRight, Inbox, Music2, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FieldTuple } from '@shared/contracts';
import { APP_NAME } from '@shared/constants';
import { useField } from '@/lib';
import { CountUp, LightCard, PageShell } from '@/ui';
import { MatchField } from '@/viz';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill. The positioning is decision B1.
const copy = {
  positioning: `${APP_NAME} takes a brand's brief to a booked deal with a Romanian artist or creator in minutes.`,
  brandTitle: 'I am a brand',
  brandBody: 'Write a brief, then send offers to the artists and creators who fit.',
  brandAction: 'Write a brief',
  managerTitle: 'I manage talent',
  managerBody: 'Each offer arrives in one inbox, set against your rate card.',
  managerAction: 'Open the inbox',
  studioTitle: 'For labels: song studio',
  studioBody: 'Pick a song and get three clip concepts creators can film with it.',
  studioAction: 'Open the studio',
  example: 'Example data. Fictional profiles.',
  // The stats line: a counted number, then one of these.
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

const step = (i: number) => ({ '--i': i }) as CSSProperties;

// The Field fades out towards every edge of its band, so it reads as depth behind the page and not as a box.
const fieldMask = 'radial-gradient(ellipse 60% 78% at 50% 52%, #000 34%, transparent 100%)';

/**
 * `/`: the role entry, a stage page. The product in one line, the three ways in, a line of counts,
 * and behind them the match visual at rest: one dot per profile in the data.
 */
export function RoleEntry() {
  const field = useField();
  const stats = useMemo(() => fieldStats(field.data), [field.data]);
  return (
    <PageShell area="neutral" register="stage" className="flex flex-col items-center pb-0">
      <div className="flex w-full flex-col items-center pt-6 text-center lg:pt-9 xl:pt-12 [@media(max-height:780px)]:pt-1">
        <p
          className="settle-item m-0 inline-flex h-7 items-center gap-2 rounded-full bg-tint-1 px-3 text-micro text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.06)]"
          style={step(0)}
        >
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-fg-3" />
          {copy.example}
        </p>
        <h1 className="settle-item m-0 mt-5 text-display text-fg-1 xl:mt-6" style={step(1)}>
          {APP_NAME}
        </h1>
        <p className="settle-item m-0 mt-4 max-w-[540px] text-balance text-body-lg text-fg-2 xl:mt-5" style={step(2)}>
          {copy.positioning}
        </p>

        <div className="relative z-10 mt-8 grid w-full gap-3 text-left md:grid-cols-3 xl:mt-11">
          {entries.map((entry, i) => (
            <LightCard key={entry.to} as="section" padding="none" className="settle-item group relative flex flex-col" style={step(3 + i)}>
              <div className="flex flex-1 flex-col p-5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-tint-2 text-fg-1 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <entry.Icon size={15} strokeWidth={1.8} />
                </span>
                <h2 className="m-0 mt-4 text-h2 text-fg-1">{entry.title}</h2>
                <p className="m-0 mt-1 text-label text-fg-3">{entry.body}</p>
              </div>
              {/* The link is the action's own words; its hit area is the whole card. */}
              <Link
                to={entry.to}
                className="flex h-11 items-center justify-between border-t border-rule-1 px-5 text-[13px] font-[560] leading-[18px] text-fg-2 no-underline outline-none transition-colors duration-press ease-stage after:absolute after:inset-0 after:rounded-md group-hover:text-fg-1 focus-visible:text-fg-1 focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
              >
                {entry.action}
                <ArrowRight aria-hidden="true" size={14} className="nudge" />
              </Link>
            </LightCard>
          ))}
        </div>

        {/* The line keeps its height while the counts load, so nothing below it moves. */}
        <p className="settle-item relative z-10 m-0 mt-6 flex min-h-5 flex-wrap items-baseline justify-center gap-x-2 gap-y-1 text-label text-fg-3" style={step(6)}>
          {stats.map((stat, i) => (
            <span key={stat.label} className="inline-flex items-baseline gap-x-2">
              {i > 0 ? (
                <span aria-hidden="true" className="text-fg-4">
                  ·
                </span>
              ) : null}
              <span className="inline-flex items-baseline gap-1">
                <CountUp value={stat.value} from={0} durationMs={900} delayMs={320} align="right" className="text-figure-md text-fg-1" />
                {stat.label}
              </span>
            </span>
          ))}
        </p>
      </div>

      {/* The Field at rest: a band as wide as the window (the column centres it), behind the page. It takes
          no pointer. Its own count line is cropped away below the band: the stats line above carries the count. */}
      <div
        className="pointer-events-none relative -z-10 -mt-3 min-h-[264px] w-screen flex-1 overflow-hidden"
        style={{ maskImage: fieldMask, WebkitMaskImage: fieldMask }}
      >
        <div className="absolute inset-x-0 -bottom-[104px] top-0">
          <MatchField status="idle" field={field.data} candidates={null} winnerIds={null} />
        </div>
      </div>
    </PageShell>
  );
}
