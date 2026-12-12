import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ParseResponse } from '@shared/contracts';
import { EXAMPLE_BRAND } from '@/app/example-brand';
import { useCampaignStore, useField, useMeta, useParseBrief, useShortlist } from '@/lib';
import { Button, ErrorState, PageShell, Skeleton, TextArea } from '@/ui';
import { MatchField, type MatchFieldOrigin, type MatchFieldStatus } from '@/viz';
import { BriefQuote } from './BriefQuote';
import { CandidatePanel } from './CandidatePanel';
import { copy } from './copy';
import { SampleChips } from './SampleChips';

const TEXT_ID = 'brief-text';
const MAX_LEN = 2000;
const MIN_LEN = 5;

type Failure = 'not_a_brief' | 'no_candidates' | 'network';

/** A0 composer and A1 wait in place. Owns the request state machine. */
export function ComposerPage() {
  const navigate = useNavigate();
  const meta = useMeta();
  const field = useField();
  const parseMutation = useParseBrief();
  const shortlistMutation = useShortlist();

  const [text, setText] = useState(() => useCampaignStore.getState().briefText);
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
  const canSubmit = text.trim().length >= MIN_LEN && !busy;

  const submit = useCallback(async () => {
    if (!canSubmit) return;
    const mine = ++run.current;
    const alive = () => run.current === mine;
    setFailure(null);
    setParsed(null);
    setWinnerIds(null);
    setFocusId(null);
    setPhase('parsing');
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

  const pickSample = (sample: { text: string; blank?: { start: number; end: number } }) => {
    setText(sample.text);
    setFailure(null);
    const blank = sample.blank;
    setTimeout(() => {
      const el = document.getElementById(TEXT_ID) as HTMLTextAreaElement | null;
      if (!el) return;
      el.focus();
      if (blank) el.setSelectionRange(blank.start, blank.end);
    }, 0);
  };

  const fieldReady = !meta.isLoading && !field.isLoading;
  const message =
    failure === 'not_a_brief' ? copy.notABrief : failure === 'no_candidates' ? copy.noCandidates : failure === 'network' ? copy.network : null;

  return (
    <PageShell area="brand" identity={{ name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact }}>
      <div className="flex flex-col gap-6">
        <h1 className="m-0 text-h1 text-fg-1">{copy.heading}</h1>

        <div className="flex max-w-col-content flex-col gap-4">
          {parsed ? (
            <BriefQuote text={text} brief={parsed.brief} />
          ) : (
            <TextArea
              id={TEXT_ID}
              label={copy.textLabel}
              placeholder={copy.textPlaceholder}
              value={text}
              onChange={(v) => {
                setText(v);
                if (failure) setFailure(null);
              }}
              maxLength={MAX_LEN}
              onSubmit={() => void submit()}
              disabled={busy}
            />
          )}

          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" onClick={() => void submit()} disabled={!canSubmit && !busy} loading={busy}>
              {copy.submit}
            </Button>
            {busy ? (
              <Button variant="quiet" onClick={cancel}>
                {copy.cancel}
              </Button>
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

          {meta.isError ? (
            <ErrorState title={copy.pageDataError} onRetry={() => void meta.refetch()} />
          ) : meta.data ? (
            <SampleChips samples={meta.data.sampleBriefs} text={text} disabled={busy} onPick={pickSample} />
          ) : (
            <Skeleton width={240} height={36} />
          )}
        </div>

        {meta.isError ? null : (
          <div className="flex flex-col gap-2">
            <div className="relative aspect-video w-full max-w-[960px] overflow-hidden rounded-md">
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
            {parsed ? <CandidatePanel candidates={parsed.candidates} focusId={phase === 'ranking' ? focusId : null} /> : null}
          </div>
        )}
      </div>
    </PageShell>
  );
}
