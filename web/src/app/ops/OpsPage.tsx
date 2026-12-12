import { useState, type FormEvent, type ReactNode } from 'react';
import { adminQueryEnabled, useAdminReset, useAdminStats, useAiMode, useHealth, type ClientError } from '@/lib';
import { cn } from '@/lib';
import { Banner, Button, Chip, ErrorState, Overline, PageShell, Skeleton, Stagger, Surface, toast } from '@/ui';
import { uploadSong } from './song-upload';

// Keys fixed by docs/03-architecture.md section 3 and docs/08-match-field.md section 3.
const TOKEN_KEY = 'ops.token';
const VISUAL_MODE_KEY = 'matchfield.mode';

const copy = {
  title: 'Ops',
  tokenTitle: 'Admin token',
  tokenLabel: 'Admin token',
  tokenHelp: 'Kept in this tab only. Nothing on this page asks the admin endpoints before a token is saved. A server that runs without a token accepts any value.',
  tokenRejected: 'Token not accepted.',
  tokenFirst: 'Enter the admin token first.',
  tokenSave: 'Save token',
  tokenSaved: 'Token saved for this tab.',
  tokenCleared: 'Token cleared.',
  healthTitle: 'Server',
  healthError: 'The server did not answer.',
  modeTitle: 'AI mode',
  modeLive: 'Live',
  modeCacheOnly: 'Cache only',
  modeHelp: 'In cache only the server makes no model call. Rehearsed briefs come from the cache, every other brief from the plain-code matcher.',
  modeSetLive: 'AI mode set to live.',
  modeSetCacheOnly: 'AI mode set to cache only.',
  modeNoKey: 'No model key on this server. Briefs are answered from the cache and the plain-code matcher.',
  modeKept: 'The server stayed in cache only. The model step is not configured.',
  resetTitle: 'Offers',
  reset: 'Reset',
  resetHelp: 'Restores the seed offers, with the demo campaign.',
  stageReset: 'Stage reset',
  stageResetHelp: 'Restores the seed offers without the demo campaign. Use it before going on stage.',
  callsTitle: 'Last 20 model calls',
  callsEmpty: 'No model call since the server started.',
  callsDenied: 'Enter the admin token to see the calls.',
  visualTitle: 'Match visual',
  visualHelp: 'Applies to this browser. Reload the brand page after changing it.',
  songTitle: 'Song excerpt for the studio',
  songLabel: 'Audio file, mp3 or m4a, at most 2 MB',
  songUpload: 'Upload',
  songHelp: 'The file is kept on the server volume, not in the repository. Reset does not delete it.',
  songNoDataDir: 'This server has no data folder, so it cannot keep the file.',
  failed: 'Not done',
  denied: 'The admin token is missing or wrong.',
} as const;

const VISUAL_MODES = [
  { value: 'auto', label: 'Auto' },
  { value: 'canvas', label: 'Canvas' },
  { value: 'dom', label: 'DOM' },
] as const;
type VisualMode = (typeof VISUAL_MODES)[number]['value'];

function readStored(storage: 'session' | 'local', key: string): string {
  try {
    return (storage === 'session' ? window.sessionStorage : window.localStorage).getItem(key) ?? '';
  } catch {
    return '';
  }
}

function writeStored(storage: 'session' | 'local', key: string, value: string): void {
  try {
    const store = storage === 'session' ? window.sessionStorage : window.localStorage;
    if (value === '') store.removeItem(key);
    else store.setItem(key, value);
  } catch {
    // Storage is blocked: the value lives for this page view only.
  }
}

function reportError(error: ClientError): void {
  toast({ title: copy.failed, body: error.status === 401 ? copy.denied : error.message, tone: 'error' });
}

/** One panel of the page: its name as an overline in a head bar, then the controls. */
function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <Surface level={1} padding="none" as="section" className={cn('flex flex-col', className)}>
      <div className="flex h-9 items-center border-b border-rule-1 px-4">
        <Overline as="h2">{title}</Overline>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">{children}</div>
    </Surface>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Overline as="dt">{label}</Overline>
      <dd className="m-0 truncate text-body text-fg-1">{value}</dd>
    </div>
  );
}

const fieldLabel = 'text-label text-fg-3';
const help = 'm-0 text-label text-fg-3';

function uptime(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  return `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`;
}

/** `/ops`: the lead's page. Health, the AI kill switch, the two resets, recent model calls, the visual mode. */
export function OpsPage() {
  const [token, setToken] = useState(() => readStored('session', TOKEN_KEY));
  const [draft, setDraft] = useState(token);
  const [visual, setVisual] = useState<VisualMode>(() => {
    const stored = readStored('local', VISUAL_MODE_KEY);
    return stored === 'canvas' || stored === 'dom' ? stored : 'auto';
  });

  const [song, setSong] = useState<File | null>(null);
  const [songBusy, setSongBusy] = useState(false);
  const [songResult, setSongResult] = useState<{ ok: boolean; text: string } | null>(null);

  const health = useHealth();
  const stats = useAdminStats(token);
  // No admin request goes out before a token is saved; a refused token is reported once, not retried.
  const hasToken = adminQueryEnabled(token);
  const rejected = hasToken && stats.error?.status === 401;
  const aiMode = useAiMode();
  const reset = useAdminReset();

  const saveToken = (event: FormEvent) => {
    event.preventDefault();
    const next = draft.trim();
    writeStored('session', TOKEN_KEY, next);
    setToken(next);
    toast({ title: next === '' ? copy.tokenCleared : copy.tokenSaved });
  };

  const switchMode = (mode: 'live' | 'cache_only') => {
    if (!hasToken) {
      toast({ title: copy.failed, body: copy.tokenFirst, tone: 'error' });
      return;
    }
    aiMode.mutate(
      { token, mode },
      {
        onSuccess: (answer) => {
          if (answer.mode === mode) toast({ title: mode === 'live' ? copy.modeSetLive : copy.modeSetCacheOnly });
          else toast({ title: copy.modeKept, tone: 'error' });
        },
        onError: reportError,
      },
    );
  };

  const runReset = (includeDemoCampaign: boolean) => {
    if (!hasToken) return;
    reset.mutate(
      { token, includeDemoCampaign },
      {
        onSuccess: (answer) =>
          toast({ title: `${includeDemoCampaign ? copy.reset : copy.stageReset} done. ${answer.offers} offers in the store.` }),
        onError: reportError,
      },
    );
  };

  const sendSong = (event: FormEvent) => {
    event.preventDefault();
    if (!song || songBusy) return;
    if (!hasToken) {
      setSongResult({ ok: false, text: copy.tokenFirst });
      return;
    }
    setSongBusy(true);
    setSongResult(null);
    uploadSong(song, token)
      .then((answer) => setSongResult({ ok: true, text: `Stored as ${answer.name}, ${Math.ceil(answer.bytes / 1024)} KB. Served at ${answer.url}` }))
      .catch((error: ClientError) =>
        setSongResult({ ok: false, text: error.status === 401 ? copy.denied : error.code === 'no_data_dir' ? copy.songNoDataDir : error.message }),
      )
      .finally(() => setSongBusy(false));
  };

  const chooseVisual = (mode: VisualMode) => {
    writeStored('local', VISUAL_MODE_KEY, mode === 'auto' ? '' : mode);
    setVisual(mode);
  };

  const resetting = reset.isPending ? reset.variables?.includeDemoCampaign : undefined;

  return (
    <PageShell area="neutral" width="default">
      <h1 className="m-0 text-h1 text-fg-1">{copy.title}</h1>
      <Stagger className="mt-5 grid gap-3 lg:grid-cols-2">
        <Section title={copy.tokenTitle}>
          <form onSubmit={saveToken} className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className={fieldLabel}>{copy.tokenLabel}</span>
              <input
                type="password"
                name="ops-token"
                autoComplete="off"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="field w-full"
              />
            </label>
            <Button type="submit" variant="ghost" className="mb-0.5">
              {copy.tokenSave}
            </Button>
          </form>
          {rejected ? <ErrorState compact title={copy.tokenRejected} /> : null}
          <p className={help}>{copy.tokenHelp}</p>
        </Section>

        <Section title={copy.healthTitle}>
          {health.data ? (
            <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <Fact label="App" value={health.data.appName} />
              <Fact label="Commit" value={health.data.sha.slice(0, 7)} />
              <Fact label="Boot" value={health.data.bootId} />
              <Fact label="Up for" value={uptime(health.data.uptimeS)} />
              <Fact label="AI mode" value={health.data.aiMode === 'live' ? copy.modeLive : copy.modeCacheOnly} />
              <Fact label="Provider" value={health.data.provider ?? 'none'} />
              <Fact label="Roster" value={health.data.rosterSize} />
              <Fact label="Index" value={health.data.indexSize} />
            </dl>
          ) : health.isError ? (
            <ErrorState compact title={copy.healthError} onRetry={() => void health.refetch()} />
          ) : (
            <Skeleton lines={3} />
          )}
        </Section>

        <Section title={copy.modeTitle}>
          {health.data ? (
            health.data.provider === null ? (
              <Banner tone="info">{copy.modeNoKey}</Banner>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={copy.modeTitle}>
                  <Chip size="lg" selected={health.data.aiMode === 'live'} onClick={() => switchMode('live')}>
                    {copy.modeLive}
                  </Chip>
                  <Chip size="lg" selected={health.data.aiMode === 'cache_only'} onClick={() => switchMode('cache_only')}>
                    {copy.modeCacheOnly}
                  </Chip>
                </div>
                <p className={help}>{copy.modeHelp}</p>
              </>
            )
          ) : (
            <Skeleton lines={2} />
          )}
        </Section>

        <Section title={copy.resetTitle}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-2">
              <Button variant="ghost" loading={resetting === true} disabled={reset.isPending || !hasToken} onClick={() => runReset(true)}>
                {copy.reset}
              </Button>
              <p className={help}>{copy.resetHelp}</p>
            </div>
            <div className="flex flex-col items-start gap-2">
              <Button variant="ghost" loading={resetting === false} disabled={reset.isPending || !hasToken} onClick={() => runReset(false)}>
                {copy.stageReset}
              </Button>
              <p className={help}>{copy.stageResetHelp}</p>
            </div>
          </div>
          {!hasToken ? <p className={help}>{copy.tokenFirst}</p> : null}
        </Section>

        <Section title={copy.visualTitle}>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={copy.visualTitle}>
            {VISUAL_MODES.map((mode) => (
              <Chip key={mode.value} size="lg" selected={visual === mode.value} onClick={() => chooseVisual(mode.value)}>
                {mode.label}
              </Chip>
            ))}
          </div>
          <p className={help}>{copy.visualHelp}</p>
        </Section>

        <Section title={copy.songTitle}>
          <form onSubmit={sendSong} className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className={fieldLabel}>{copy.songLabel}</span>
              <input
                type="file"
                name="song"
                accept=".mp3,.m4a,.mp4,audio/mpeg,audio/mp4"
                onChange={(event) => {
                  setSong(event.target.files?.[0] ?? null);
                  setSongResult(null);
                }}
                className="field w-full cursor-pointer py-[5px] pl-[5px] text-label text-fg-2 file:mr-3 file:h-[26px] file:cursor-pointer file:rounded-sm file:border-0 file:bg-tint-3 file:px-2.5 file:text-[12px] file:font-[560] file:text-fg-1 hover:file:bg-rule-2"
              />
            </label>
            <Button type="submit" variant="ghost" loading={songBusy} disabled={!song || songBusy} className="mb-0.5">
              {copy.songUpload}
            </Button>
          </form>
          {songResult ? (
            <p role="status" className="m-0 break-all text-label text-fg-1">
              {songResult.ok ? songResult.text : `${copy.failed}. ${songResult.text}`}
            </p>
          ) : (
            <p className={help}>{copy.songHelp}</p>
          )}
        </Section>

        <Section title={copy.callsTitle} className="lg:col-span-2">
          {!hasToken ? (
            <p className="m-0 text-label text-fg-2">{copy.callsDenied}</p>
          ) : rejected ? (
            <p className="m-0 text-label text-fg-2">{copy.tokenRejected}</p>
          ) : stats.data ? (
            <>
              <dl className="m-0 grid grid-cols-3 gap-x-6 sm:max-w-[420px]">
                <Fact label="Model calls" value={stats.data.modelCalls} />
                <Fact label="Cache hits" value={stats.data.cacheHits} />
                <Fact label="Breaker" value={stats.data.breaker} />
              </dl>
              {stats.data.calls.length === 0 ? (
                <p className="m-0 text-label text-fg-2">{copy.callsEmpty}</p>
              ) : (
                <div className="-mx-4 -mb-4 max-h-80 overflow-auto border-t border-rule-1">
                  <table className="figure w-full border-collapse text-left text-label">
                    <thead>
                      <tr>
                        <Overline as="th" className="py-2 pl-4 pr-3 text-left">
                          Time
                        </Overline>
                        <Overline as="th" className="py-2 pr-3 text-left">
                          Call
                        </Overline>
                        <Overline as="th" className="py-2 pr-3 text-left">
                          Model
                        </Overline>
                        <Overline as="th" className="py-2 pr-3 text-right">
                          ms
                        </Overline>
                        <Overline as="th" className="py-2 pr-4 text-left">
                          Outcome
                        </Overline>
                      </tr>
                    </thead>
                    <tbody>
                      {[...stats.data.calls].reverse().map((call, i) => (
                        <tr key={`${call.at}-${i}`} className="border-t border-rule-1 text-fg-1 hover:bg-tint-1">
                          <td className="py-2 pl-4 pr-3 text-fg-2">{new Date(call.at).toLocaleTimeString('en-GB')}</td>
                          <td className="py-2 pr-3">{call.task}</td>
                          <td className="py-2 pr-3 text-fg-2">
                            {call.provider} {call.model}
                          </td>
                          <td className="py-2 pr-3 text-right">{call.ms}</td>
                          <td className="py-2 pr-4">{call.outcome}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : stats.isError ? (
            <ErrorState compact title={copy.healthError} onRetry={() => void stats.refetch()} />
          ) : (
            <Skeleton lines={3} />
          )}
        </Section>
      </Stagger>
    </PageShell>
  );
}
