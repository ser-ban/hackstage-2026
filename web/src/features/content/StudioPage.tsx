import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { STUDIO_LIMITS, STUDIO_PRESET, type BriefTemplate, type ConceptId, type ContentPreview, type LikenessRosterItem, type MediaPolicy, type Platform } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { briefPrefillPath } from '@/app/brief-prefill';
import { useLikenessRoster, useMeta, useStudioPlan, useStudioPlanById, useStudioPreview, useStudioPreviewAvailable, useStudioRosterFits } from '@/lib';
import { AuthorityRing, Avatar, Banner, Button, Chip, CountUp, EmptyState, ErrorState, LightCard, Overline, PageShell, PlatformIcon, Segmented, Sheen, Skeleton, Stagger, Surface, TextArea, toast } from '@/ui';
import { ConceptCard } from './ConceptCard';
import { ConsentedClip } from './ConsentedClip';
import { likenessCopy, previewCopy, studioCopy as copy } from './copy';
import { consentCounts, LIKENESS_PARAM } from './likeness';
import { ConsentFoot, LikenessSheet } from './LikenessSheet';
import { PreviewPanel } from './PreviewPanel';
import './content.css';

type Lang = 'ro' | 'en';

const oneLine = (text: string) => text.replace(/\s*\n+\s*/g, ' ');

/** The song-release brief template with the artist and the song filled in; the rest stays in brackets. */
export function songBrief(templates: BriefTemplate[] | undefined, lang: Lang, artist: string, song: string): string | null {
  const template = templates?.find((item) => item.id === `t_song_${lang}`);
  if (!template || song.trim() === '') return null;
  return template.text.replace('[artist]', artist).replace(lang === 'ro' ? '[piesă]' : '[song]', song.trim());
}

const LANG_ITEMS: { value: Lang; label: string }[] = [
  { value: 'ro', label: 'RO' },
  { value: 'en', label: 'EN' },
];
const OUTPUT_ITEMS: { value: MediaPolicy; label: string }[] = [
  { value: 'strategy_only', label: copy.strategyOnly },
  { value: 'preview_allowed', label: copy.strategyAndPreview },
];

// A preview that has not been asked for yet: the card shows the control that starts it.
const NOT_STARTED: ContentPreview = { status: 'none', kind: null, url: null, posterUrl: null, saved: false, available: true, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false };

// A list that settles inside a section that settles: its own order starts at zero, not at the section's place.
const FIRST = { '--i': 0 } as CSSProperties;

/** A value that follows its source after a pause, so typing does not ask the server on every key. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

// The bars of the equaliser: where each rests, how high it goes, how fast, and when it starts.
const EQ_BARS = [0.22, 0.4, 0.3, 0.55, 0.36, 0.7, 0.46, 0.28, 0.6, 0.38, 0.5, 0.24, 0.44, 0.32, 0.2, 0.34].map(
  (rest, i) => ({ '--rest': rest, '--peak': Math.min(1, rest + 0.42), '--d': `${620 + ((i * 137) % 460)}ms`, '--o': `${-((i * 211) % 900)}ms` }) as CSSProperties,
);

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-5 py-3 [@media(max-height:640px)]:gap-0.5 [@media(max-height:640px)]:px-4 [@media(max-height:640px)]:py-2">
      <Overline as="dt">{label}</Overline>
      <dd className="m-0 min-h-5 truncate text-h3 text-fg-1" title={value}>
        {value}
      </dd>
    </div>
  );
}

/**
 * The artist and the song as a "now playing" panel. The record and the equaliser move only while
 * the song excerpt plays on the song clip; with no excerpt on the server they rest.
 */
function NowPlaying({ song, mood, playing }: { song: string; mood: string; playing: boolean }) {
  return (
    <Surface level={2} padding="none" className="relative overflow-hidden rounded-lg" data-now-playing={playing ? 'playing' : 'rest'}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-match opacity-20 blur-3xl" />
      <div className="relative flex items-center gap-4 p-5 [@media(max-height:640px)]:px-4 [@media(max-height:640px)]:py-2.5">
        <span aria-hidden="true" className="disc h-[68px] w-[68px] [@media(max-height:640px)]:h-11 [@media(max-height:640px)]:w-11" data-playing={playing} />
        <dl className="m-0 flex min-w-0 flex-1 flex-col gap-0.5">
          <Overline as="dt">{copy.artist}</Overline>
          <dd className="m-0 truncate text-[30px] font-[640] leading-9 tracking-[-0.03em] text-fg-1 [font-stretch:108%] [@media(max-height:640px)]:text-[24px] [@media(max-height:640px)]:leading-7">{STUDIO_PRESET.artist}</dd>
        </dl>
        <span aria-hidden="true" className="eq" data-playing={playing}>
          {EQ_BARS.map((style, i) => (
            <span key={i} style={style} />
          ))}
        </span>
      </div>
      <dl className="relative m-0 grid divide-y divide-rule-1 border-t border-rule-1 sm:grid-cols-[auto_minmax(0,0.75fr)_minmax(0,1.25fr)] sm:divide-x sm:divide-y-0">
        <Fact label={copy.label} value={STUDIO_PRESET.label} />
        <Fact label={copy.song} value={song.trim()} />
        <Fact label={copy.mood} value={mood.trim()} />
      </dl>
    </Surface>
  );
}

/** The three concept columns before the strategy is written, and while it is being written. */
function ConceptSlots({ pending }: { pending: boolean }) {
  return (
    <div aria-busy={pending || undefined} className="flex flex-col gap-3">
      {pending ? (
        <p className="m-0 flex">
          <Sheen className="text-label">{copy.loading}</Sheen>
        </p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-3" aria-hidden={pending ? undefined : true}>
        {[1, 2, 3].map((n) =>
          pending ? (
            <Surface key={n} level={1} className="flex min-h-[120px] flex-col gap-4 md:min-h-[208px]">
              <Skeleton width={96} height={24} />
              <Skeleton width="62%" height={20} />
              <Skeleton lines={2} />
              <Skeleton lines={3} />
            </Surface>
          ) : (
            <div key={n} className="concept-slot flex min-h-[120px] flex-col gap-4 p-4 md:min-h-[208px]">
              <div className="flex items-center justify-between">
                <span className="h-6 w-24 rounded-sm bg-tint-1" />
                <span className="text-figure-sm text-fg-4">0{n}</span>
              </div>
              <span className="h-4 w-3/5 rounded-[4px] bg-tint-2" />
              <span className="flex flex-col gap-2">
                <span className="h-2.5 w-full rounded-[4px] bg-tint-1" />
                <span className="h-2.5 w-4/5 rounded-[4px] bg-tint-1" />
              </span>
              <span className="mt-auto flex flex-col gap-2">
                <span className="h-2.5 w-full rounded-[4px] bg-tint-1" />
                <span className="h-2.5 w-2/5 rounded-[4px] bg-tint-1" />
              </span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

const TIER_LABEL = { nano: 'Nano', micro: 'Micro', mid: 'Mid', macro: 'Macro' } as const;

// The order of the counts in the header row: what is allowed first.
const COUNT_ORDER = ['preview', 'licensed', 'none'] as const;

/** The head of a roster card: who it is and how large. */
function CardHead({ id, name, handle, tier, platform, authority }: { id: string; name: string; handle: string; tier: keyof typeof TIER_LABEL; platform?: Platform; authority: number }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar id={id} name={name} ring="example" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-h3 text-fg-1">{name}</span>
        <span className="truncate text-label text-fg-3">@{handle}</span>
      </div>
      {platform ? (
        <span className="inline-flex shrink-0 text-fg-3">
          <PlatformIcon platform={platform} size={16} />
        </span>
      ) : null}
      <Chip>{TIER_LABEL[tier]}</Chip>
      <AuthorityRing value={authority} />
    </div>
  );
}

/**
 * The label's own creators: the ones that fit the song's mood, a card and a reason each, or the
 * whole roster. No money. The tier is on every card, because a label signs creators of every size.
 * The fits come best fit first, with no score: the card shows that order as a place in the list.
 * Every card carries the creator's consent level and opens the record where the label sets it
 * (docs/15-content-addon.md section 15); the row above the cards counts the levels of the roster.
 */
function RosterFits({ mood, manager, action }: { mood: string; manager: string | undefined; action?: ReactNode }) {
  const fits = useStudioRosterFits(mood);
  const list = fits.data?.fits;
  const likeness = useLikenessRoster();
  const records = likeness.data?.creators;
  const byId = useMemo(() => new Map<string, LikenessRosterItem>((records ?? []).map((item) => [item.creatorId, item])), [records]);
  const counts = useMemo(() => (records ? consentCounts(records) : null), [records]);

  // A link from a content plan names the creator whose record to open; the whole roster is shown with it.
  const [search, setSearch] = useSearchParams();
  const linked = search.get(LIKENESS_PARAM);
  const [openId, setOpenId] = useState<string | null>(linked);
  const [all, setAll] = useState(linked !== null);
  const close = () => {
    setOpenId(null);
    if (!search.has(LIKENESS_PARAM)) return;
    const next = new URLSearchParams(search);
    next.delete(LIKENESS_PARAM);
    setSearch(next, { replace: true });
  };
  const whole = all && records !== undefined;

  const grid = 'm-0 grid list-none gap-3 p-0 md:grid-cols-2 lg:grid-cols-3';
  const foot = (id: string) => {
    const item = byId.get(id);
    return item ? <ConsentFoot item={item} onOpen={() => setOpenId(id)} /> : null;
  };

  return (
    <section className="flex flex-col gap-3" data-roster-fits="" data-roster={whole ? 'all' : 'fits'}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="m-0 text-h2 text-fg-1">{whole ? likenessCopy.rosterTitleAll : copy.rosterTitle}</h2>
          {manager ? <p className="m-0 text-label text-fg-3">{copy.rosterNote(manager)}</p> : null}
        </div>
        {action}
      </div>

      {/* What the roster has agreed to, counted, and the way to every record. */}
      {likeness.isError && records === undefined ? (
        <ErrorState compact title={likenessCopy.loadError} onRetry={() => void likeness.refetch()} />
      ) : (
        <div className="lift-1 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1.5 rounded-md py-1.5 pl-4 pr-2" data-likeness-counts="">
          <Overline as="h3">{likenessCopy.title}</Overline>
          {counts ? (
            <p className="m-0 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-label text-fg-2">
              {COUNT_ORDER.map((level, i) => (
                <span key={level} className="inline-flex items-baseline gap-x-2" data-count={level}>
                  {i > 0 ? (
                    <span aria-hidden="true" className="text-fg-4">
                      ·
                    </span>
                  ) : null}
                  <span className="inline-flex items-baseline gap-1">
                    <CountUp value={counts[level]} from={0} align="right" className="text-figure-sm text-fg-1" />
                    {likenessCopy.counts[level](counts[level])}
                  </span>
                </span>
              ))}
            </p>
          ) : (
            <Skeleton width={248} height={14} />
          )}
          {records && list && list.length > 0 && list.length < records.length ? (
            <Button variant="quiet" size="sm" className="ml-auto" aria-pressed={whole} onClick={() => setAll(!whole)}>
              {whole ? likenessCopy.showFits(list.length) : likenessCopy.showAll(records.length)}
            </Button>
          ) : null}
        </div>
      )}

      {whole ? (
        <Stagger as="ul" solid style={FIRST} className={grid}>
          {records.map((item) => (
            <LightCard as="li" key={item.creatorId} padding="none" className="group relative flex flex-col">
              <div className="flex-1 p-4">
                <CardHead id={item.creatorId} name={item.name} handle={item.handle} tier={item.tier} platform={item.platform} authority={item.authority} />
              </div>
              <ConsentFoot item={item} onOpen={() => setOpenId(item.creatorId)} />
            </LightCard>
          ))}
        </Stagger>
      ) : list === undefined ? (
        fits.isError ? (
          <ErrorState title={copy.rosterError} onRetry={() => void fits.refetch()} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} shape="block" height={132} />
            ))}
          </div>
        )
      ) : list.length === 0 ? (
        <EmptyState title={copy.rosterEmpty} />
      ) : (
        <Stagger as="ul" solid style={FIRST} className={grid}>
          {list.map(({ creator, reason }, i) => (
            // With its record loaded the card opens it: the button at its foot takes the whole card.
            <LightCard as="li" key={creator.id} interactive={byId.has(creator.id)} padding="none" className="group relative flex flex-col">
              <div className="flex flex-1 flex-col gap-3 p-4">
                <CardHead id={creator.id} name={creator.name} handle={creator.handle} tier={creator.tier} authority={creator.authority} />
                <div className="flex items-center gap-3">
                  <Overline as="span">{copy.fit}</Overline>
                  {/* The endpoint returns an order, not a score, so the card shows the place and draws no bar. */}
                  <span className="figure flex-1 text-label text-fg-1">{copy.fitPlace(i + 1, list.length)}</span>
                  <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-label text-fg-2">
                    <PlatformIcon platform={creator.platform} size={16} withLabel />
                    <span aria-hidden="true" className="text-fg-4">
                      ·
                    </span>
                    <span className="figure">{copy.followers(compactFollowers(creator.followers))}</span>
                  </span>
                </div>
                <p className="m-0 text-label text-fg-2">{reason}</p>
              </div>
              {foot(creator.id)}
            </LightCard>
          ))}
        </Stagger>
      )}

      <LikenessSheet item={openId ? (byId.get(openId) ?? null) : null} onClose={close} />
    </section>
  );
}

/** `/studio`: the label's side. A song goes in, three concepts for creators come out. No deal, no price. */
export function StudioPage() {
  const [song, setSong] = useState<string>(STUDIO_PRESET.song);
  const [mood, setMood] = useState<string>(STUDIO_PRESET.mood);
  const [lang, setLang] = useState<Lang>('en');
  // The label's opt-in. The second option exists only while a preview is available.
  const [output, setOutput] = useState<MediaPolicy>('strategy_only');
  const [planId, setPlanId] = useState<string | null>(null);
  // The sound of the song clip, as its player reports it.
  const [soundOn, setSoundOn] = useState(false);
  const meta = useMeta();
  const previewAvailable = useStudioPreviewAvailable().data?.available === true;
  const plan = useStudioPlan();
  // The plan as the server keeps it: it changes while a preview is being made.
  const kept = useStudioPlanById(planId).data;
  const result = kept ?? plan.data;
  const previewAction = useStudioPreview();
  const reduced = useReducedMotion();

  const ready = song.trim() !== '' && mood.trim() !== '';
  const submit = () => {
    if (!ready || plan.isPending) return;
    plan.mutate(
      { song: song.trim(), mood: mood.trim(), lang, output: previewAvailable ? output : 'strategy_only' },
      { onSuccess: (made) => setPlanId(made.planId ?? null) },
    );
  };
  const startPreview = (conceptId: ConceptId) => {
    if (!result?.planId) return;
    previewAction.mutate({ planId: result.planId, conceptId }, { onError: () => toast({ title: previewCopy.startError, tone: 'error' }) });
  };
  const brief = songBrief(meta.data?.briefTemplates, lang, STUDIO_PRESET.artist, song);

  // The roster is on the page from the start: for the mood as typed, then for the mood of the strategy.
  const typedMood = useSettled(mood, 400);
  const rosterMood = result ? result.mood : typedMood;

  // While the song clip renders or plays it is the main thing of the result: its concept goes on the stage.
  const preview = result?.preview;
  const staged = result && preview && ['queued', 'rendering', 'ready'].includes(preview.status) ? result.concepts.find((concept) => concept.id === result.previewConceptId) : undefined;
  const stageRef = useRef<HTMLDivElement>(null);
  const stagedId = staged?.id;
  useEffect(() => {
    if (stagedId) stageRef.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [stagedId, reduced]);
  // The strategy arrives under the form: its concepts come to the top of the window, under the bar
  // (a jump under reduced motion), so the page visibly changes at any window height.
  const resultRef = useRef<HTMLDivElement>(null);
  const arrived = plan.data;
  useEffect(() => {
    if (arrived) resultRef.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [arrived, reduced]);
  // The equaliser moves only for the song itself, never for the sound bed.
  const musicPlaying = soundOn && staged !== undefined && preview?.music === true;

  const card = (concept: NonNullable<typeof result>['concepts'][number]) => {
    if (!result) return null;
    const chosen = result.previewConceptId === concept.id && preview !== undefined && preview.status !== 'none';
    const canStart = result.previewAvailableFor?.includes(concept.id) === true;
    const onStage = staged?.id === concept.id;
    const panel = (extra: { size?: 'stage'; header?: ReactNode; children?: ReactNode } = {}) =>
      chosen && preview ? (
        <PreviewPanel
          preview={preview}
          onScreenText={concept.onScreenText}
          canStart={canStart}
          onStart={() => startPreview(concept.id)}
          starting={previewAction.isPending}
          onSoundChange={setSoundOn}
          {...extra}
        />
      ) : canStart ? (
        <PreviewPanel
          preview={NOT_STARTED}
          onScreenText={concept.onScreenText}
          canStart
          onStart={() => startPreview(concept.id)}
          starting={previewAction.isPending && previewAction.variables?.conceptId === concept.id}
        />
      ) : undefined;
    return (
      <ConceptCard
        key={concept.id}
        concept={concept}
        source={result.source}
        state="open"
        approvedBy=""
        preview={onStage ? undefined : panel()}
        stage={onStage ? ({ header, text }) => panel({ size: 'stage', header, children: text }) : undefined}
      />
    );
  };

  const findCreators = brief ? (
    <Button asChild variant="ghost" iconRight={<ArrowRight aria-hidden="true" />}>
      <Link to={briefPrefillPath(brief)}>{copy.findCreators}</Link>
    </Button>
  ) : null;

  // One label style for the whole form row: the field's own label and counter, drawn as an overline with the count at its end.
  const field = 'relative [&>label]:text-micro [&>label]:text-fg-3 [&>span]:absolute [&>span]:right-0 [&>span]:top-0 [&>span]:!leading-[14px] [&>textarea]:!py-2';

  return (
    // In a short window (the stage at 125 % zoom is 1024 x 576) the header is compact, so the form and
    // the first row of concepts share the first screen.
    <PageShell area="neutral" register="stage" className="[@media(max-height:640px)]:pt-3">
      <Stagger className="flex flex-col gap-6 [@media(max-height:640px)]:gap-3">
        <header className="grid items-end gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] [@media(max-height:640px)]:items-center [@media(max-height:640px)]:gap-y-3">
          <div className="flex min-w-0 flex-col gap-4 [@media(max-height:640px)]:gap-1.5">
            <h1 className="m-0 text-display text-fg-1 [@media(max-height:640px)]:text-[length:clamp(30px,6.4vh,40px)]">{copy.title}</h1>
            <p className="m-0 text-body-lg text-fg-2 [@media(max-height:640px)]:text-body">{copy.lead}</p>
            <p role="status" className="m-0 flex max-w-[64ch] items-start gap-2 text-label text-fg-2">
              <TriangleAlert aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-fg-3" />
              {copy.notice}
            </p>
          </div>
          <NowPlaying song={song} mood={mood} playing={musicPlaying} />
        </header>

        <Surface level={2} padding="none" className="flex flex-wrap items-end gap-x-3 gap-y-3 p-3">
          <TextArea label={copy.song} value={song} onChange={(value) => setSong(oneLine(value))} maxLength={STUDIO_LIMITS.song} rows={1} onSubmit={submit} className={`${field} w-full sm:w-[180px]`} />
          <TextArea label={copy.mood} value={mood} onChange={(value) => setMood(oneLine(value))} maxLength={STUDIO_LIMITS.mood} rows={1} onSubmit={submit} className={`${field} min-w-[160px] flex-1`} />
          <div className="flex flex-col gap-1.5">
            <Overline as="span">{copy.language}</Overline>
            <div className="flex h-[38px] items-center">
              <Segmented label={copy.language} size="md" value={lang} onChange={setLang} items={LANG_ITEMS} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5 max-sm:w-full">
            <Overline as="span">{copy.output}</Overline>
            <div className="flex min-h-[38px] items-center">
              {/* The second option, with a generated preview, is rendered only when a preview is available.
                  In a narrow window the two options stand one above the other: nothing is clipped. */}
              {previewAvailable ? (
                <Segmented label={copy.output} size="md" value={output} onChange={setOutput} items={OUTPUT_ITEMS} className="max-sm:w-full max-sm:flex-col max-sm:items-stretch" />
              ) : (
                <Chip tone="match">{copy.strategyOnly}</Chip>
              )}
            </div>
          </div>
          <Button size="lg" onClick={submit} loading={plan.isPending} disabled={!ready} className="ml-auto">
            {copy.submit}
          </Button>
        </Surface>

        <section aria-live="polite">
          {plan.isPending ? (
            <ConceptSlots pending />
          ) : plan.isError ? (
            <ErrorState title={copy.error} onRetry={submit} />
          ) : result ? (
            <div ref={resultRef} className="flex scroll-mt-16 flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="m-0 text-h2 text-fg-1">{copy.resultTitle(result.song)}</h2>
                <p className="m-0 text-label text-fg-3">{copy.resultNote}</p>
              </div>
              {result.source === 'fallback' ? <Banner tone="info">{copy.fallbackBanner}</Banner> : null}
              {staged ? (
                <div ref={stageRef} className="rise scroll-mt-16">
                  {card(staged)}
                </div>
              ) : null}
              <Stagger solid style={FIRST} className={staged ? 'grid items-stretch gap-3 lg:grid-cols-2' : 'grid items-stretch gap-3 lg:grid-cols-3'}>
                {result.concepts.filter((concept) => concept.id !== staged?.id).map(card)}
              </Stagger>
            </div>
          ) : (
            <ConceptSlots pending={false} />
          )}
        </section>

        <RosterFits mood={rosterMood} manager={meta.data?.managers.find((manager) => manager.id === 'mgr_label')?.name} action={findCreators} />

        <ConsentedClip />
      </Stagger>
    </PageShell>
  );
}
