import { useMemo, type CSSProperties } from 'react';
import { ArrowRight, Inbox, Music2, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FieldTuple } from '@shared/contracts';
import { useField } from '@/lib';
import { Button, CountUp, LightCard, PageShell } from '@/ui';
import { MatchField } from '@/viz';
import { EntryStory } from './EntryStory';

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
  example: 'Example data. Fictional profiles.',
  // The stats line: a counted number, then one of these.
  exampleProfiles: 'example profiles',
  publicProfiles: 'public profiles',
  niches: (n: number) => (n === 1 ? 'niche' : 'niches'),
  platforms: (n: number) => (n === 1 ? 'platform' : 'platforms'),
} as const;

const entries = [
  { to: '/brand', title: copy.brandTitle, body: copy.brandBody, action: copy.brandAction, Icon: PenLine, primary: true },
  { to: '/inbox', title: copy.managerTitle, body: copy.managerBody, action: copy.managerAction, Icon: Inbox, primary: false },
  { to: '/studio', title: copy.studioTitle, body: copy.studioBody, action: copy.studioAction, Icon: Music2, primary: false },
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

// The Field has no box here: it is drawn on the page itself (no fill of its own, no caption band)
// and fades out towards every edge of its area.
const fieldMask = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 66%, transparent 100%)';
const fieldVars = { '--mf-bg': 'transparent', '--mf-caption-min': '0px', maskImage: fieldMask, WebkitMaskImage: fieldMask } as CSSProperties;

/**
 * `/`: the role entry, a stage page. Left: what the product does, the three ways in as rows, a line
 * of counts. Right: the match visual at rest, one dot per profile in the data, with the product's
 * story floating over it (a brief, a profile that fits, an accepted offer). Below 860 px it stacks.
 */
export function RoleEntry() {
  const field = useField();
  const stats = useMemo(() => fieldStats(field.data), [field.data]);
  return (
    // In a short window (the stage at 125 % zoom is 1024 x 576) the display type and the spacing
    // follow the window's height, so the three rows and the line of counts stay above the fold.
    <PageShell area="neutral" register="stage" className="flex flex-col max-md:pb-0 md:[@media(max-height:640px)]:pb-4 md:[@media(max-height:640px)]:pt-3">
      <div className="grid flex-1 items-center gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] xl:gap-x-14">
        <div className="relative z-10 flex flex-col items-start pt-2 md:py-2 xl:py-6 md:[@media(max-height:640px)]:py-0">
          <p
            className="settle-item m-0 inline-flex h-7 items-center gap-2 rounded-full bg-tint-1 px-3 text-micro text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.06)]"
            style={step(0)}
          >
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-fg-3" />
            {copy.example}
          </p>
          <h1
            className="settle-item m-0 mt-5 text-display text-fg-1 xl:mt-6 md:[@media(max-height:640px)]:mt-3 md:[@media(max-height:640px)]:text-[length:clamp(30px,7vh,44px)]"
            style={step(1)}
          >
            {copy.headline}
          </h1>
          <p className="settle-item m-0 mt-4 max-w-[468px] text-pretty text-body-lg text-fg-2 xl:mt-5 md:[@media(max-height:640px)]:mt-2.5" style={step(2)}>
            {copy.lead}
          </p>

          <div className="mt-7 flex w-full flex-col gap-2 xl:mt-9 md:[@media(max-height:640px)]:mt-4 md:[@media(max-height:640px)]:gap-1.5">
            {entries.map((entry, i) => (
              <LightCard
                key={entry.to}
                as="section"
                padding="none"
                className="settle-item group relative flex items-center gap-3 py-2.5 pl-3 pr-3.5 md:[@media(max-height:640px)]:py-1.5"
                style={step(3 + i)}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-tint-2 text-fg-1 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <entry.Icon size={16} strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="m-0 text-h3 text-fg-1">{entry.title}</h2>
                  <p className="m-0 text-balance text-label text-fg-3">{entry.body}</p>
                </div>
                {/* The link is the action's own words; its hit area is the whole row. The first row carries the
                    page's one primary button. That button does not scale when pressed (the row does): a scaled
                    element would pull its stretched hit area back onto itself in the middle of the click. */}
                {entry.primary ? (
                  <Button
                    asChild
                    shape="pill"
                    iconRight={<ArrowRight aria-hidden="true" />}
                    className="static after:absolute after:inset-0 after:rounded-md active:![scale:none]"
                  >
                    <Link to={entry.to}>{entry.action}</Link>
                  </Button>
                ) : (
                  <Link
                    to={entry.to}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap pr-1 text-[13px] font-[560] leading-[18px] text-fg-2 no-underline outline-none transition-colors duration-press ease-stage after:absolute after:inset-0 after:rounded-md group-hover:text-fg-1 focus-visible:text-fg-1 focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
                  >
                    {entry.action}
                    <ArrowRight aria-hidden="true" size={14} className="nudge" />
                  </Link>
                )}
              </LightCard>
            ))}
          </div>

          {/* The line keeps its height while the counts load, so nothing below it moves. */}
          <p className="settle-item m-0 mt-4 flex min-h-5 flex-wrap items-baseline gap-x-2 gap-y-1 pl-0.5 text-label text-fg-3 xl:mt-5 md:[@media(max-height:640px)]:mt-3" style={step(6)}>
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

        {/* The hero object. Decoration for assistive technology: the stats line carries the Field's count,
            and the fragments repeat what the rows say. It takes no pointer. */}
        <div aria-hidden="true" className="pointer-events-none relative min-h-[280px] self-stretch md:min-h-[440px] md:[@media(max-height:640px)]:min-h-[380px]">
          <div
            className="absolute -inset-x-4 inset-y-0 md:-inset-x-20 md:-inset-y-12 xl:-inset-x-28 xl:-inset-y-16 [&_.mf-captions]:hidden"
            style={fieldVars}
          >
            <MatchField status="idle" field={field.data} candidates={null} winnerIds={null} />
          </div>
          <EntryStory className="absolute inset-0 hidden md:block" />
        </div>
      </div>
    </PageShell>
  );
}
