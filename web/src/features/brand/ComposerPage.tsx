import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ParseResponse } from '@shared/contracts';
import { readBriefPrefill } from '@/app';
import { EXAMPLE_BRAND } from '@/app/example-brand';
import { useCampaignStore, useField, useMeta, useParseBrief, useShortlist } from '@/lib';
import { Button, ErrorState, PageShell, Skeleton, TextArea } from '@/ui';
import { MatchField, type MatchFieldOrigin, type MatchFieldStatus } from '@/viz';
import { BriefQuote } from './BriefQuote';
import { findBracket, hasBrackets } from './brackets';
import { CandidatePanel } from './CandidatePanel';
import { copy } from './copy';
import { SampleChips } from './SampleChips';
import { TemplateChips } from './TemplateChips';

const MAX_LEN = 2000;
const MIN_LEN = 5;

type Failure = 'not_a_brief' | 'no_candidates' | 'network';

// From 1100 px the composer and the Field sit side by side (REQ-lead-11). One Field instance either way.
const WIDE = '(min-width: 1100px)';
const subscribeWide = (cb: () => void) => {
  if (typeof window.matchMedia !== 'function') return () => {};
  const mq = window.matchMedia(WIDE);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const readWide = () => typeof window.matchMedia === 'function' && window.matchMedia(WIDE).matches;
function useWide() {
  return useSyncExternalStore(subscribeWide, readWide, () => true);
}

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
        return;
      }
      if (resp.candidates.length === 0) {
        setPhase('idle');
        setFailure('no_candidates');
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
    }
  }, [canSubmit, text, parseMutation, shortlistMutation]);

  const cancel = () => {
    run.current += 1;
    setPhase('idle');
    setParsed(null);
    setWinnerIds(null);
    setFocusId(null);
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

  const pickSample = (sample: { text: string; blank?: { start: number; end: number } }) => {
    setText(sample.text);
    setFailure(null);
    selectIn(sample.blank ?? null);
  };

  const pickTemplate = (value: string) => {
    setText(value);
    setFailure(null);
    selectIn(findBracket(value));
  };

  // A brief from the URL is treated like a clicked template.
  useEffect(() => {
    if (prefill.current) selectIn(findBracket(prefill.current));
  }, []);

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

  const wide = useWide();
  const fieldReady = !meta.isLoading && !field.isLoading;
  const message =
    failure === 'not_a_brief' ? copy.notABrief : failure === 'no_candidates' ? copy.noCandidates : failure === 'network' ? copy.network : null;

  const field_ = meta.isError ? null : (
    <div
      className={
        busy
          ? 'relative w-full max-w-[960px] overflow-hidden rounded-md'
          : wide
            ? 'relative h-[calc(100vh-136px)] max-h-[720px] min-h-[440px] w-full overflow-hidden rounded-md'
            : 'relative aspect-video w-full overflow-hidden rounded-md'
      }
      style={busy ? { height: 'clamp(440px, calc(100vh - 300px), 640px)' } : undefined}
    >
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
      ) : (
        <Skeleton shape="block" height="100%" />
      )}
    </div>
  );

  return (
    <PageShell area="brand" identity={{ name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact }}>
      <div
        className={busy ? 'flex flex-col gap-3' : wide ? 'grid grid-cols-[minmax(0,55fr)_minmax(0,45fr)] items-start gap-10' : 'flex flex-col gap-6'}
      >
        {busy ? (
          <div className="flex max-w-col-content flex-col gap-3">
            <BriefQuote
              text={text}
              brief={parsed?.brief ?? null}
              compact
              trailing={
                <Button variant="quiet" size="sm" onClick={cancel}>
                  {copy.cancel}
                </Button>
              }
            />
            {/* Above the Field so it stays in view at 1280 x 720 (REQ-lead-12). */}
            <CandidatePanel candidates={parsed?.candidates ?? []} focusId={phase === 'ranking' ? focusId : null} />
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-6">
            <h1 className={wide ? 'm-0 text-display text-fg-1' : 'm-0 text-h1 text-fg-1'}>{copy.heading}</h1>
            <div className="flex flex-col gap-4">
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
              />

              <div className="flex flex-wrap items-center gap-4">
                <Button size="lg" onClick={() => void submit()} disabled={!canSubmit}>
                  {copy.submit}
                </Button>
                {unfilled ? (
                  <span className="text-body text-fg-3">{copy.fillBrackets}</span>
                ) : text.trim().length < MIN_LEN ? (
                  <span className="text-body text-fg-3">{copy.submitHint}</span>
                ) : null}
              </div>

              {message ? (
                <div role="alert" className="flex flex-wrap items-center gap-3 text-body-lg text-fg-1">
                  <span>{message}</span>
                  {failure === 'network' ? (
                    <Button variant="ghost" size="sm" onClick={() => void submit()}>
                      {copy.retry}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Below 1100 px the Field comes before the chips, so its top is on the first screen (REQ-lead-11). */}
            {wide ? null : field_}

            {meta.isError ? (
              <ErrorState title={copy.pageDataError} onRetry={() => void meta.refetch()} />
            ) : meta.data ? (
              <div className="flex flex-col gap-4">
                <TemplateChips templates={meta.data.briefTemplates} text={text} onPick={(t) => pickTemplate(t.text)} />
                <SampleChips samples={meta.data.sampleBriefs} text={text} onPick={pickSample} />
              </div>
            ) : (
              <Skeleton width={240} height={36} />
            )}
          </div>
        )}
        {/* The same element holds the Field in the wide composer and in the wait, so it is not remounted on submit. */}
        {busy || wide ? <div className={busy ? undefined : 'sticky top-6'}>{field_}</div> : null}
      </div>
    </PageShell>
  );
}
