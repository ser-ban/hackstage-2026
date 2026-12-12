import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ParseResponse } from '@shared/contracts';
import { BrandRail, readBriefPrefill } from '@/app';
import { EXAMPLE_BRAND } from '@/app/example-brand';
import { useCampaignStore, useField, useMeta, useParseBrief, useShortlist } from '@/lib';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button, ErrorState, PageShell, Segmented, Skeleton, Stagger, TextArea } from '@/ui';
import { MatchField, type MatchFieldOrigin, type MatchFieldStatus } from '@/viz';
import { BriefQuote } from './BriefQuote';
import { findBracket, hasBrackets } from './brackets';
import { CandidatePanel } from './CandidatePanel';
import { copy } from './copy';
import { TemplateCards, TILES, type TemplateLang } from './TemplateCards';

const MAX_LEN = 2000;
const MIN_LEN = 5;
const CANCEL_ID = 'brief-cancel';
const HINT_ID = 'brief-hint';

// A short window: the stage at 125% zoom is 1024 x 576. The composer gives up one line of the field there,
// so the button, the chips and the Field all stay above the fold.
const SHORT = '(max-height: 640px)';
const subscribeShort = (listener: () => void) => {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  const mq = window.matchMedia(SHORT);
  mq.addEventListener('change', listener);
  return () => mq.removeEventListener('change', listener);
};
const readShort = () => typeof window.matchMedia === 'function' && window.matchMedia(SHORT).matches;

type Failure = 'not_a_brief' | 'no_candidates' | 'network';

/** A0 composer and A1 wait in place. Owns the request state machine. */
export function ComposerPage() {
  const navigate = useNavigate();
  const meta = useMeta();
  const field = useField();
  const parseMutation = useParseBrief();
  const shortlistMutation = useShortlist();

  const [search] = useSearchParams();
  const prefill = useRef(readBriefPrefill(search));
  const [text, setText] = useState(() => prefill.current ?? useCampaignStore.getState().briefText);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [phase, setPhase] = useState<MatchFieldStatus>('idle');
  const [failure, setFailure] = useState<Failure | null>(null);
  const [parsed, setParsed] = useState<ParseResponse | null>(null);
  const [winnerIds, setWinnerIds] = useState<string[] | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  // Which templates the chips show. The switch sits in the composer's footer bar.
  const [lang, setLang] = useState<TemplateLang>('ro');
  const short = useSyncExternalStore(subscribeShort, readShort, () => false);

  // Each submit gets a number; a cancelled or superseded run is ignored when it answers.
  const run = useRef(0);
  const campaignRef = useRef<string | null>(null);
  const navigatedRun = useRef(0);

  const busy = phase === 'parsing' || phase === 'ranking' || phase === 'resolved';
  const unfilled = hasBrackets(text);
  const canSubmit = text.trim().length >= MIN_LEN && !unfilled && !busy;

  const submit = useCallback(async () => {
    if (!canSubmit) return;
    const mine = ++run.current;
    const alive = () => run.current === mine;
    setFailure(null);
    setParsed(null);
    setWinnerIds(null);
    setFocusId(null);
    setPhase('parsing');
    // The wait layout is shorter than the composer; start it at the top so the quote and Field are in view.
    window.scrollTo({ top: 0 });
    const store = useCampaignStore.getState();
    campaignRef.current = store.start(text);
    try {
      const resp = await parseMutation.mutateAsync({ text });
      if (!alive()) return;
      useCampaignStore.getState().setParsed(resp);
      if (resp.brief.kind === 'not_a_brief') {
        setPhase('idle');
        setFailure('not_a_brief');
        selectIn(null);
        return;
      }
      if (resp.candidates.length === 0) {
        setPhase('idle');
        setFailure('no_candidates');
        selectIn(null);
        return;
      }
      setParsed(resp);
      setPhase('ranking');
      const list = await shortlistMutation.mutateAsync({ brief: resp.brief, candidateIds: resp.candidates.map((c) => c.id) });
      if (!alive()) return;
      useCampaignStore.getState().setShortlist(list);
      setWinnerIds([...list.roster.map((r) => r.creator.id), ...list.index.map((r) => r.creator.id)]);
      setPhase('resolved');
    } catch {
      if (!alive()) return;
      setParsed(null);
      setPhase('error');
      setFailure('network');
      selectIn(null);
    }
  }, [canSubmit, text, parseMutation, shortlistMutation]);

  const cancel = () => {
    run.current += 1;
    setPhase('idle');
    setParsed(null);
    setWinnerIds(null);
    setFocusId(null);
    selectIn(null);
  };

  const onResolved = (origins: MatchFieldOrigin[]) => {
    const mine = run.current;
    if (phase !== 'resolved' || navigatedRun.current === mine || !campaignRef.current) return;
    navigatedRun.current = mine;
    navigate(`/brand/c/${encodeURIComponent(campaignRef.current)}`, { state: { origins } });
  };

  const selectIn = (range: { start: number; end: number } | null) => {
    setTimeout(() => {
      const el = textRef.current;
      if (!el) return;
      el.focus();
      if (range) el.setSelectionRange(range.start, range.end);
    }, 0);
  };

  // A tile fills its saved sample, a whole brief that can be sent as it is; where the sample marks a
  // product phrase, that phrase is selected, ready to be typed over. A tile with no sample fills its
  // template and selects the first bracket.
  const pickTemplate = (template: { text: string }, sample: { text: string; blank?: { start: number; end: number } } | null) => {
    const value = sample?.text ?? template.text;
    setText(value);
    setFailure(null);
    selectIn(sample ? (sample.blank ?? null) : findBracket(value));
  };

  // On arrival the caret is in the brief. A brief from the URL is treated like a clicked template.
  useEffect(() => {
    if (prefill.current) selectIn(findBracket(prefill.current));
    else textRef.current?.focus({ preventScroll: true });
  }, []);

  // The composer unmounts on submit; keep keyboard focus on the wait's one control instead of the page body.
  useEffect(() => {
    if (phase === 'parsing') document.getElementById(CANCEL_ID)?.focus({ preventScroll: true });
  }, [phase]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void submit();
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      const el = e.currentTarget;
      const next = findBracket(el.value, el.selectionEnd);
      if (next) {
        e.preventDefault();
        el.setSelectionRange(next.start, next.end);
      }
    }
  };

  const fieldReady = !meta.isLoading && !field.isLoading;
  const message =
    failure === 'not_a_brief' ? copy.notABrief : failure === 'no_candidates' ? copy.noCandidates : failure === 'network' ? copy.network : null;

  const hint = unfilled ? copy.fillBrackets : text.trim().length < MIN_LEN ? copy.submitHint : null;
  return (
    <PageShell
      area="brand"
      register={busy ? 'tool' : 'stage'}
      rail={<BrandRail page={busy ? 'match' : 'brief'} />}
      identity={{ name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact }}
      // A short window gives its room to the brief and the tiles: with the step rail above the page, the
      // spacing here is tighter, so the tiles (the saved samples) stay whole above the fold at 1024 x 576.
      className="[@media(max-height:640px)]:pb-2 [@media(max-height:640px)]:pt-3"
    >
      {/* Resting: the composer column and the globe, standing free, beside it from 980 px (one column below, globe last).
          Waiting: the Field takes the main column and the brief becomes the side column. */}
      <div
        className={
          busy
            ? 'flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(300px,28vw,360px)] lg:items-start lg:gap-6'
            : 'flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(320px,34%,420px)] lg:items-start lg:gap-x-8 xl:gap-x-10'
        }
      >
        {busy ? (
          <div className="rise lg:col-start-2 lg:row-start-1">
            <BriefQuote text={text} brief={parsed?.brief ?? null} pending={parsed === null} />
          </div>
        ) : (
          // The column starts a fixed step below the Field's top edge on a tall window, so a message that
          // appears in the composer never moves the headline.
          <Stagger className="flex min-w-0 flex-col gap-5 lg:pt-[clamp(0px,calc((100vh-756px)*0.5),88px)] [@media(max-height:640px)]:gap-3">
            {/* Between the h1 size and the display size: about twice the h1 on a wide window. */}
            <h1 className="m-0 text-[clamp(36px,3.9vw,60px)] font-[700] uppercase leading-[0.95] tracking-[-0.015em] text-fg-1 [text-wrap:balance]">
              {copy.heading}
            </h1>

            {/* The composer: the field on top, a footer bar with the count, the template language and the one primary button. */}
            <div
              className={cn(
                'lift-2 rounded-lg transition-shadow duration-press ease-stage',
                'has-[textarea:focus]:shadow-[0_0_0_2px_var(--accent),inset_0_1px_0_rgba(255,255,255,0.06),0_18px_40px_-24px_rgba(0,0,0,0.9)]',
              )}
            >
              <div
                className="cursor-text px-5 pb-3 pt-4"
                onClick={(e) => {
                  if (e.target === e.currentTarget) textRef.current?.focus();
                }}
              >
                <TextArea
                  ref={textRef}
                  label={copy.textLabel}
                  placeholder={copy.textPlaceholder}
                  value={text}
                  onChange={(v) => {
                    setText(v);
                    if (failure) setFailure(null);
                  }}
                  maxLength={MAX_LEN}
                  onKeyDown={onKeyDown}
                  size="lg"
                  bare
                  hideCounter
                  rows={short ? 3 : 4}
                  className="gap-2 [&>label]:text-micro [&>label]:text-fg-3"
                />
              </div>

              {message ? (
                <div role="alert" className="rise flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule-1 px-5 py-2.5 text-body text-fg-1">
                  <CircleAlert aria-hidden="true" size={15} className="shrink-0 text-state-no" />
                  <span className="min-w-0 flex-1">{message}</span>
                  {failure === 'network' ? (
                    <Button variant="ghost" size="sm" onClick={() => void submit()}>
                      {copy.retry}
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <div className="flex items-center gap-x-3 gap-y-2 rounded-b-lg border-t border-rule-1 bg-tint-1 py-2.5 pl-5 pr-2.5 max-sm:flex-wrap">
                <span
                  className={cn(
                    'figure shrink-0 text-[12px] font-[480] leading-4 transition-colors duration-press ease-stage',
                    text.length >= MAX_LEN ? 'text-fg-1' : 'text-fg-3',
                  )}
                >
                  {text.length} / {MAX_LEN}
                </span>
                {/* Under 560 px the reason takes its own line under the button: beside it there is no room for a sentence. */}
                <span className="ml-auto flex min-w-0 items-center gap-2.5 max-sm:flex-wrap max-sm:justify-end">
                  <Segmented
                    label={copy.templateLang}
                    value={lang}
                    onChange={setLang}
                    items={[
                      { value: 'ro', label: 'RO' },
                      { value: 'en', label: 'EN' },
                    ]}
                  />
                  {/* Why the button cannot be pressed yet, beside it and never cut: the page says what it waits for. */}
                  {hint ? (
                    <span key={hint} id={HINT_ID} role="status" className={cn('rise min-w-0 text-right text-label max-sm:order-last max-sm:basis-full', unfilled ? 'text-fg-1' : 'text-fg-2')}>
                      {hint}
                    </span>
                  ) : null}
                  <Button
                    size="lg"
                    shape="pill"
                    onClick={() => void submit()}
                    disabled={!canSubmit}
                    aria-describedby={hint ? HINT_ID : undefined}
                    className="shrink-0"
                    iconRight={<ArrowRight aria-hidden="true" />}
                  >
                    {copy.submit}
                  </Button>
                </span>
              </div>
            </div>

            {meta.isError ? (
              <ErrorState title={copy.pageDataError} onRetry={() => void meta.refetch()} />
            ) : meta.data ? (
              // A step lower than the column's own gap: the templates are a second thing, after the brief.
              <div className="mt-5 [@media(max-height:640px)]:mt-0">
                <TemplateCards templates={meta.data.briefTemplates} samples={meta.data.sampleBriefs} lang={lang} text={text} onPick={pickTemplate} />
              </div>
            ) : (
              <div aria-hidden="true" className="mt-5 flex flex-col gap-3 [@media(max-height:640px)]:mt-0">
                <Skeleton width={132} height={10} />
                <div className={TILES}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} shape="block" height={112} className="rounded-[18px]" />
                  ))}
                </div>
              </div>
            )}
          </Stagger>
        )}

        {meta.isError ? null : (
          <figure
            // At rest the globe stands free on the page; during a match it is the framed panel with its bar.
            className={cn(
              'm-0 flex min-w-0 flex-col',
              busy
                ? // Sized from the window, so the whole Field with both captions is above the fold at any height.
                  'mf-frame h-[clamp(300px,calc(100dvh_-_356px),640px)] lg:col-start-1 lg:row-start-1 lg:h-[min(760px,calc(100dvh_-_var(--nav-h)_-_68px))] lg:min-h-[300px]'
                : 'mf-free settle-item h-[340px] lg:h-[min(620px,calc(100dvh_-_var(--nav-h)_-_117px))] lg:min-h-[320px]',
            )}
            style={busy ? undefined : ({ '--i': 2 } as CSSProperties)}
          >
            {busy ? (
              <div className="relative z-[2] flex h-11 shrink-0 items-center gap-3 border-b border-rule-1 bg-surface-1 pl-4 pr-2">
                {/* Until the candidates arrive the line is a shimmer: work in progress. */}
                {parsed === null ? (
                  <span className="flex-1">
                    <Skeleton width={212} height={9} />
                  </span>
                ) : (
                  <CandidatePanel candidates={parsed.candidates} focusId={phase === 'ranking' ? focusId : null} className="rise flex-1" />
                )}
                <Button id={CANCEL_ID} variant="quiet" size="sm" onClick={cancel}>
                  {copy.cancel}
                </Button>
              </div>
            ) : null}
            <div className="relative min-h-0 flex-1">
              {fieldReady ? (
                <MatchField
                  status={phase}
                  field={field.data}
                  coverage={parsed?.coverage ?? null}
                  candidates={parsed?.candidates ?? null}
                  winnerIds={phase === 'resolved' ? winnerIds : null}
                  onFocus={setFocusId}
                  onResolved={onResolved}
                  className="absolute inset-0"
                />
              ) : busy ? (
                <Skeleton shape="block" height="100%" className="rounded-none" />
              ) : (
                <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                  <Skeleton shape="circle" width={240} />
                </div>
              )}
            </div>
          </figure>
        )}
      </div>
    </PageShell>
  );
}
