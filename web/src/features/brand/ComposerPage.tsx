import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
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
const CANCEL_ID = 'brief-cancel';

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

  const wide = 'min-[1100px]';
  return (
    <PageShell area="brand" identity={{ name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact }}>
      {/* Resting: one column below 1100 px (Field second), two columns from 1100 px. Waiting: one centred column. */}
      <div
        className={
          busy
            ? 'flex flex-col gap-2'
            : 'flex flex-col gap-6 min-[1100px]:grid min-[1100px]:grid-cols-[11fr_9fr] min-[1100px]:gap-x-10 min-[1100px]:gap-y-6'
        }
      >
        <div className={busy ? 'flex max-w-col-content flex-col gap-2' : 'flex flex-col gap-4 min-[1100px]:col-start-1 min-[1100px]:row-start-1'}>
          {busy ? null : <h1 className="m-0 text-h1 text-fg-1 min-[1100px]:text-display">{copy.heading}</h1>}
          {busy ? (
            <>
              <BriefQuote
                text={text}
                brief={parsed?.brief ?? null}
                compact
                oneLine
                trailing={
                  <Button id={CANCEL_ID} variant="quiet" size="sm" onClick={cancel}>
                    {copy.cancel}
                  </Button>
                }
              />
              <CandidatePanel candidates={parsed?.candidates ?? []} focusId={phase === 'ranking' ? focusId : null} />
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className={busy ? 'hidden' : `order-3 flex flex-col gap-4 ${wide}:order-none ${wide}:col-start-1 ${wide}:row-start-2`}>
          {meta.isError ? (
            <ErrorState title={copy.pageDataError} onRetry={() => void meta.refetch()} />
          ) : meta.data ? (
            <>
              <TemplateChips templates={meta.data.briefTemplates} text={text} onPick={(t) => pickTemplate(t.text)} />
              <SampleChips samples={meta.data.sampleBriefs} text={text} onPick={pickSample} />
            </>
          ) : (
            <Skeleton width={240} height={36} />
          )}
        </div>

        {meta.isError ? null : (
          <div
            className={
              busy
                ? 'relative w-full max-w-[960px] overflow-hidden rounded-md'
                : `relative order-2 w-full overflow-hidden rounded-md ${wide}:sticky ${wide}:top-24 ${wide}:order-none ${wide}:col-start-2 ${wide}:row-span-2 ${wide}:row-start-1 ${wide}:h-[calc(100vh-10rem)] ${wide}:min-h-[420px] ${wide}:self-start`
            }
            style={busy ? { height: 'clamp(480px, calc(100vh - 250px), 640px)' } : undefined}
          >
            <div className={busy ? 'contents' : 'absolute inset-0 max-[1099px]:static max-[1099px]:aspect-video'}>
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
          </div>
        )}
      </div>
    </PageShell>
  );
}
