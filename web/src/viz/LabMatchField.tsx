// /lab/matchfield: the harness for the Field. Fixtures only; nothing here talks to the server.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Avatar, Button, Chip, FlyIn, PageShell } from '@/ui';
import { FieldDebugContext, type FieldDebug } from './debug';
import { makeCoverage, makeFixture } from './lab-fixture';
import { BUILT_LEVEL, MatchField, STAGE_LEVEL, type MatchFieldOrigin, type MatchFieldStatus } from './MatchField';

const STATUSES: MatchFieldStatus[] = ['idle', 'parsing', 'ranking', 'resolved', 'error'];
const SOAK_RUNS = 20;

interface FrameStats {
  frames: number;
  avg: number;
  p95: number;
  worst: number;
  scriptAvg: number;
  scriptP95: number;
  scriptWorst: number;
}

interface SoakReport {
  running: boolean;
  matches: number;
  resolvedCalls: number;
  missed: number;
  doubled: number;
  earliest: number | null;
  latest: number | null;
  worstFrame: number;
  step: number;
  level: number;
  frames: FrameStats | null;
}

function summarise(intervals: number[], scripts: number[]): FrameStats | null {
  if (intervals.length === 0) return null;
  const sorted = (list: number[]) => [...list].sort((a, b) => a - b);
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  const at = (list: number[], q: number) => list[Math.min(list.length - 1, Math.floor(list.length * q))];
  const i = sorted(intervals);
  const s = sorted(scripts);
  return {
    frames: intervals.length,
    avg: mean(i),
    p95: at(i, 0.95),
    worst: i[i.length - 1],
    scriptAvg: mean(s),
    scriptP95: at(s, 0.95),
    scriptWorst: s[s.length - 1],
  };
}

const ms = (v: number | null | undefined) => (v === null || v === undefined ? 'n/a' : `${v.toFixed(1)} ms`);
const wait = (delay: number) => new Promise<void>((resolve) => setTimeout(resolve, delay));

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-28 shrink-0 text-label text-fg-3">{label}</span>
      {children}
    </div>
  );
}

function Pick<T extends string | number>({ value, options, onPick, name }: { value: T; options: readonly T[]; onPick: (v: T) => void; name: string }) {
  return (
    <>
      {options.map((o) => (
        <Chip key={String(o)} selected={o === value} onClick={() => onPick(o)}>
          <span data-lab={`${name}:${o}`}>{String(o)}</span>
        </Chip>
      ))}
    </>
  );
}

export function LabMatchField() {
  // Fixture
  const [size, setSize] = useState<60 | 520 | 3000>(520);
  const [lanes, setLanes] = useState<'roster' | 'roster+index'>('roster');
  const [candidateCount, setCandidateCount] = useState<40 | 6 | 0>(40);
  const [winnerCount, setWinnerCount] = useState<8 | 3 | 1>(8);
  const [coverageKind, setCoverageKind] = useState<'good' | 'thin' | 'none' | 'omit'>('good');
  const [withField, setWithField] = useState<'field' | 'no field'>('field');
  const fixture = useMemo(() => makeFixture(size, lanes === 'roster+index'), [size, lanes]);
  const candidates = useMemo(() => fixture.pool.slice(0, candidateCount), [fixture, candidateCount]);
  const winnerIds = useMemo(() => candidates.slice(0, winnerCount).map((c) => c.id), [candidates, winnerCount]);
  const coverage = useMemo(
    () => (coverageKind === 'omit' ? null : makeCoverage(coverageKind, fixture.field, candidates.length)),
    [coverageKind, fixture, candidates.length],
  );

  // Renderer choices
  const [mode, setMode] = useState<'auto' | 'canvas' | 'dom'>('canvas');
  const [level, setLevel] = useState<0 | 1 | 2 | 3>(STAGE_LEVEL as 0 | 1 | 2 | 3);
  const [degradeStep, setDegradeStep] = useState<0 | 1 | 2 | 3>(0);
  const [autoDegrade, setAutoDegrade] = useState<'on' | 'off'>('on');
  const [reduced, setReduced] = useState<'system' | 'reduce'>('system');
  const [box, setBox] = useState<'960x540' | '320x240' | 'free'>('960x540');

  // Match state
  const [status, setStatus] = useState<MatchFieldStatus>('idle');
  const [rankMs, setRankMs] = useState<3000 | 12000 | 25000>(3000);
  const [playing, setPlaying] = useState(false);
  const [origins, setOrigins] = useState<MatchFieldOrigin[] | null>(null);
  const [resolvedCalls, setResolvedCalls] = useState(0);
  const [lastDelay, setLastDelay] = useState<number | null>(null);
  const [focusLog, setFocusLog] = useState<string[]>([]);
  const [focusRate, setFocusRate] = useState(0);
  const after = status === 'ranking' || status === 'resolved';

  // Measurements, kept out of React state while frames run.
  const probe = useRef({
    intervals: [] as number[],
    scripts: [] as number[],
    soakIntervals: [] as number[],
    soakScripts: [] as number[],
    step: 0,
    level: 0,
    chunkMs: 0,
    resolvedAt: 0,
    resolvedCalls: 0,
    lastDelay: null as number | null,
    focusTimes: [] as number[],
    runId: 0,
  }).current;
  const [stats, setStats] = useState<FrameStats | null>(null);
  const [live, setLive] = useState({ step: 0, level: 0, chunkMs: 0 });
  const [soak, setSoak] = useState<SoakReport | null>(null);

  const debug = useMemo<FieldDebug>(
    () => ({
      level,
      degradeStep,
      autoDegrade: autoDegrade === 'on',
      reducedMotion: reduced === 'reduce' ? true : undefined,
      onFrame: (interval, script, step) => {
        probe.step = step;
        if (interval > 0 && interval < 250) {
          probe.intervals.push(interval);
          probe.scripts.push(script);
          probe.soakIntervals.push(interval);
          probe.soakScripts.push(script);
          if (probe.intervals.length > 600) {
            probe.intervals.splice(0, 300);
            probe.scripts.splice(0, 300);
          }
        }
      },
      onChunk: (loadMs) => {
        probe.chunkMs = loadMs;
      },
      onLevel: (l) => {
        probe.level = l;
      },
    }),
    [level, degradeStep, autoDegrade, reduced, probe],
  );

  useEffect(() => {
    const t = setInterval(() => {
      setStats(summarise(probe.intervals, probe.scripts));
      setLive({ step: probe.step, level: probe.level, chunkMs: probe.chunkMs });
      const now = performance.now();
      probe.focusTimes = probe.focusTimes.filter((at) => now - at < 2_000);
      setFocusRate(probe.focusTimes.length / 2);
    }, 500);
    return () => clearInterval(t);
  }, [probe]);

  const go = useCallback(
    (next: MatchFieldStatus) => {
      if (next === 'resolved') probe.resolvedAt = performance.now();
      else setOrigins(null);
      setStatus(next);
    },
    [probe],
  );

  const onFocus = useCallback(
    (id: string | null) => {
      probe.focusTimes.push(performance.now());
      setFocusLog((log) => [id ?? 'null', ...log].slice(0, 6));
    },
    [probe],
  );
  const onResolved = useCallback(
    (list: MatchFieldOrigin[]) => {
      probe.resolvedCalls += 1;
      probe.lastDelay = performance.now() - probe.resolvedAt;
      setOrigins(list);
      setResolvedCalls(probe.resolvedCalls);
      setLastDelay(probe.lastDelay);
    },
    [probe],
  );

  const play = useCallback(
    async (path: 'match' | 'error') => {
      const run = (probe.runId += 1);
      setPlaying(true);
      go('idle');
      await wait(200);
      go('parsing');
      await wait(1_500);
      if (path === 'error') {
        if (probe.runId === run) go('error');
        setPlaying(false);
        return;
      }
      if (probe.runId !== run) return;
      go('ranking');
      await wait(rankMs);
      if (probe.runId !== run) return;
      go('resolved');
      setPlaying(false);
    },
    [go, probe, rankMs],
  );

  const runSoak = useCallback(async () => {
    const run = (probe.runId += 1);
    probe.soakIntervals = [];
    probe.soakScripts = [];
    const report: SoakReport = {
      running: true,
      matches: 0,
      resolvedCalls: 0,
      missed: 0,
      doubled: 0,
      earliest: null,
      latest: null,
      worstFrame: 0,
      step: 0,
      level: 0,
      frames: null,
    };
    setSoak({ ...report });
    for (let i = 0; i < SOAK_RUNS; i += 1) {
      if (probe.runId !== run) return;
      go('parsing');
      await wait(400);
      go('ranking');
      await wait(1_700);
      const before = probe.resolvedCalls;
      go('resolved');
      await wait(2_300); // the hand-off is due at 900 ms; a second call inside this window would be a double
      const calls = probe.resolvedCalls - before;
      report.matches += 1;
      report.resolvedCalls += calls;
      if (calls === 0) report.missed += 1;
      if (calls > 1) report.doubled += 1;
      if (calls >= 1 && probe.lastDelay !== null) {
        report.earliest = report.earliest === null ? probe.lastDelay : Math.min(report.earliest, probe.lastDelay);
        report.latest = report.latest === null ? probe.lastDelay : Math.max(report.latest, probe.lastDelay);
      }
      report.frames = summarise(probe.soakIntervals, probe.soakScripts);
      report.worstFrame = report.frames?.worst ?? 0;
      report.step = probe.step;
      report.level = probe.level;
      setSoak({ ...report });
      go('idle');
      await wait(200);
    }
    report.running = false;
    setSoak({ ...report });
  }, [go, probe]);

  const boxStyle =
    box === '960x540'
      ? { width: 960, height: 540 }
      : box === '320x240'
        ? { width: 320, height: 240 }
        : { width: 960, height: 540, resize: 'both' as const, overflow: 'hidden' as const, minWidth: 320, minHeight: 240 };

  const focused = focusLog[0] && focusLog[0] !== 'null' ? candidates.find((c) => c.id === focusLog[0]) : undefined;

  return (
    <PageShell area="neutral" width="wide">
      <h1 className="m-0 text-h1">MatchField lab</h1>

      <div className="mt-4 flex flex-col gap-2">
        <Row label="Status">
          <Pick name="status" value={status} options={STATUSES} onPick={go} />
        </Row>
        <Row label="Play">
          <Button size="sm" variant="ghost" disabled={playing} onClick={() => void play('match')}>
            Play a match
          </Button>
          <Button size="sm" variant="ghost" disabled={playing} onClick={() => void play('error')}>
            Play the error path
          </Button>
          <span className="text-label text-fg-3">ranking for</span>
          <Pick name="rank" value={rankMs} options={[3000, 12000, 25000] as const} onPick={setRankMs} />
          <Button size="sm" variant="ghost" disabled={soak?.running === true} onClick={() => void runSoak()}>
            Soak: {SOAK_RUNS} matches
          </Button>
        </Row>
        <Row label="Field">
          <Pick name="size" value={size} options={[60, 520, 3000] as const} onPick={setSize} />
          <Pick name="lanes" value={lanes} options={['roster', 'roster+index'] as const} onPick={setLanes} />
          <Pick name="field" value={withField} options={['field', 'no field'] as const} onPick={setWithField} />
        </Row>
        <Row label="Candidates">
          <Pick name="cand" value={candidateCount} options={[40, 6, 0] as const} onPick={setCandidateCount} />
          <span className="text-label text-fg-3">winners</span>
          <Pick name="win" value={winnerCount} options={[8, 3, 1] as const} onPick={setWinnerCount} />
          <span className="text-label text-fg-3">coverage</span>
          <Pick name="cov" value={coverageKind} options={['good', 'thin', 'none', 'omit'] as const} onPick={setCoverageKind} />
        </Row>
        <Row label="Renderer">
          <Pick name="mode" value={mode} options={['auto', 'canvas', 'dom'] as const} onPick={setMode} />
          <span className="text-label text-fg-3">level</span>
          <Pick name="level" value={level} options={[0, 1, 2, 3] as const} onPick={setLevel} />
          <span className="text-label text-fg-3">
            (stage level {STAGE_LEVEL}; built up to {BUILT_LEVEL}, a higher choice draws {BUILT_LEVEL})
          </span>
          <span className="text-label text-fg-3">degrade step</span>
          <Pick name="step" value={degradeStep} options={[0, 1, 2, 3] as const} onPick={setDegradeStep} />
          <span className="text-label text-fg-3">ladder</span>
          <Pick name="ladder" value={autoDegrade} options={['on', 'off'] as const} onPick={setAutoDegrade} />
          <span className="text-label text-fg-3">motion</span>
          <Pick name="motion" value={reduced} options={['system', 'reduce'] as const} onPick={setReduced} />
        </Row>
        <Row label="Frame">
          <Pick name="box" value={box} options={['960x540', '320x240', 'free'] as const} onPick={setBox} />
        </Row>
      </div>

      <div className="mt-4 flex flex-wrap items-start gap-6">
        <div className="outline outline-1 outline-rule-2" style={boxStyle}>
          <FieldDebugContext.Provider value={debug}>
            <MatchField
              status={status}
              field={withField === 'field' ? fixture.field : undefined}
              coverage={after ? coverage : null}
              candidates={after ? candidates : null}
              winnerIds={status === 'resolved' ? winnerIds : null}
              onFocus={onFocus}
              onResolved={onResolved}
              mode={mode}
            />
          </FieldDebugContext.Provider>
        </div>

        <div className="flex min-w-[300px] max-w-[420px] flex-1 flex-col gap-4 text-body text-fg-2">
          <div data-lab="frames">
            <p className="m-0 text-label text-fg-3">Frame time (last frames)</p>
            <p className="tabular m-0">
              interval: avg {ms(stats?.avg)}, p95 {ms(stats?.p95)}, worst {ms(stats?.worst)}
            </p>
            <p className="tabular m-0">
              script: avg {ms(stats?.scriptAvg)}, p95 {ms(stats?.scriptP95)}, worst {ms(stats?.scriptWorst)}
            </p>
            <p className="tabular m-0">
              drawing level {live.level} | degrade step {live.step} | chunk load {ms(live.chunkMs)}
            </p>
          </div>
          <div data-lab="handoff">
            <p className="m-0 text-label text-fg-3">Hand-off</p>
            <p className="tabular m-0">
              onResolved calls: {resolvedCalls} | last delay: {ms(lastDelay)} | origins: {origins ? origins.length : 0}
            </p>
            <p className="m-0 break-all text-label text-fg-3">{origins ? JSON.stringify(origins.map((o) => [Math.round(o.x), Math.round(o.y), Math.round(o.size)])) : 'no payload yet'}</p>
          </div>
          <div data-lab="focus">
            <p className="m-0 text-label text-fg-3">onFocus ({focusRate.toFixed(1)} calls per second)</p>
            <p className="m-0">
              {focused
                ? `Candidate ${candidates.indexOf(focused) + 1} of ${candidates.length}: @${focused.handle}, ${focused.platform}, ${focused.niches[0]}`
                : 'No candidate under attention.'}
            </p>
            <p className="m-0 break-all text-label text-fg-3">{focusLog.join(' | ') || 'no calls yet'}</p>
          </div>
          {soak ? (
            <div data-lab="soak" data-running={soak.running}>
              <p className="m-0 text-label text-fg-3">Soak {soak.running ? '(running)' : '(done)'}</p>
              <p className="tabular m-0">
                matches {soak.matches} | onResolved calls {soak.resolvedCalls} | missed {soak.missed} | doubled {soak.doubled}
              </p>
              <p className="tabular m-0">
                delay: earliest {ms(soak.earliest)}, latest {ms(soak.latest)}
              </p>
              <p className="tabular m-0">
                interval: avg {ms(soak.frames?.avg)}, p95 {ms(soak.frames?.p95)}, worst {ms(soak.frames?.worst)} ({soak.frames?.frames ?? 0} frames)
              </p>
              <p className="tabular m-0">
                script: avg {ms(soak.frames?.scriptAvg)}, p95 {ms(soak.frames?.scriptP95)}, worst {ms(soak.frames?.scriptWorst)}
              </p>
              <p className="tabular m-0">
                final level {soak.level} | final degrade step {soak.step}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {origins ? (
        <div className="mt-6 flex flex-wrap gap-6" data-lab="cards">
          {winnerIds.map((id, i) => {
            const creator = candidates.find((c) => c.id === id);
            if (!creator) return null;
            return (
              <div key={`${resolvedCalls}:${id}`} className="flex w-[120px] flex-col items-center gap-2 rounded-md bg-surface-1 p-3">
                <FlyIn origin={origins.find((o) => o.id === id)} delayMs={i * 40}>
                  <Avatar id={creator.id} name={creator.name} size="lg" ring="match" />
                </FlyIn>
                <span className="max-w-full truncate text-label text-fg-2">{creator.name}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </PageShell>
  );
}
