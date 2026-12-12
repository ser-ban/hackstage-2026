// MatchField: the one component BRAND mounts. It owns the contract (captions, attention, the
// timer-driven hand-off) and picks which level draws: level 0 is DOM only and always available;
// the canvas level is lazy-loaded, and level 0 shows while it loads and after any failure.
import { Component, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Coverage, CreatorCard, FieldTuple } from '@shared/contracts';
import { Avatar, Sheen } from '@/ui';
import { FieldDebugContext } from './debug';
import { useMatchRun, type MatchFieldOrigin, type MatchFieldStatus, type MatchRun } from './match-run';
import './matchfield.css';

export type { MatchFieldOrigin, MatchFieldStatus } from './match-run';

export interface MatchFieldProps {
  status: MatchFieldStatus;
  /** Every profile in both lanes, from useField(). Optional: without it only candidates are drawn. */
  field?: FieldTuple[];
  /** The coverage object of the parse response, passed unchanged. */
  coverage?: Coverage | null;
  /** Required non-null when status is ranking or resolved. Up to 40, in the server's order. */
  candidates: CreatorCard[] | null;
  /** Required non-null when status is resolved. Every id is one of the candidates. */
  winnerIds: string[] | null;
  /** The candidate currently under attention; null when attention ends. */
  onFocus?: (creatorId: string | null) => void;
  /** Viewport centre and diameter of each winner node at hand-off, in winnerIds order. Fires once per winnerIds value. */
  onResolved?: (origins: MatchFieldOrigin[]) => void;
  /** `auto` reads ?viz=, then localStorage `matchfield.mode`, then picks canvas; dom under reduced motion or after a failure. */
  mode?: 'auto' | 'canvas' | 'dom';
  className?: string;
}

/** The one canvas level `canvas` means. Changes only by a commit, after that level passed its gate. */
export const STAGE_LEVEL = 3;
/** The highest canvas level that exists in this folder. */
export const BUILT_LEVEL = 3;
export const MODE_STORAGE_KEY = 'matchfield.mode';

const CORE_DOTS = 12;

// "Any internal error switches to the DOM level for the rest of the session."
let canvasFailed = false;
let chunkMs = 0;
const FieldCanvas = lazy(() => {
  const t0 = performance.now();
  return import('./FieldCanvas').then((m) => {
    chunkMs = performance.now() - t0;
    return m;
  });
});

const readChunkMs = () => chunkMs;

const REDUCED = '(prefers-reduced-motion: reduce)';
function subscribeReduced(listener: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener('change', listener);
  return () => mq.removeEventListener('change', listener);
}
const readReduced = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED).matches;

function chosenMode(mode: 'auto' | 'canvas' | 'dom'): 'canvas' | 'dom' {
  if (mode !== 'auto') return mode;
  try {
    const fromQuery = new URLSearchParams(window.location.search).get('viz');
    if (fromQuery === 'canvas' || fromQuery === 'dom') return fromQuery;
    const stored = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (stored === 'canvas' || stored === 'dom') return stored;
  } catch {
    /* no storage: fall through */
  }
  return 'canvas';
}

/** Level 0: DOM only. A CSS ring of twelve dots as the core, the candidates as a grid of monograms. */
function Level0({ run }: { run: MatchRun }) {
  const debug = useContext(FieldDebugContext);
  const onLevel = debug?.onLevel;
  useEffect(() => {
    onLevel?.(0);
  }, [onLevel]);

  const nodeEls = useRef(new Map<string, HTMLElement>());
  const { setOriginReader } = run;
  useEffect(() => {
    setOriginReader((id) => {
      const el = nodeEls.current.get(id);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0) return null;
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, size: rect.width };
    });
    return () => setOriginReader(null);
  }, [setOriginReader]);

  const winnerSet = useMemo(() => new Set(run.winners), [run.winners]);
  return (
    <div className="mf-stage">
      <div className="mf-core" data-thinking={run.thinking} aria-hidden="true">
        {Array.from({ length: CORE_DOTS }, (_, i) => {
          const angle = (i / CORE_DOTS) * Math.PI * 2 - Math.PI / 2;
          return (
            <span
              key={i}
              className="mf-core-dot"
              style={{ transform: `translate(${Math.cos(angle) * 28}px, ${Math.sin(angle) * 28}px)`, animationDelay: `${i * 100}ms` }}
            />
          );
        })}
      </div>
      {run.nodes.length > 0 ? (
        <div className="mf-grid">
          {run.nodes.map((creator, i) => {
            const isWinner = winnerSet.has(creator.id);
            return (
              <span
                key={creator.id}
                ref={(el) => {
                  if (el) nodeEls.current.set(creator.id, el);
                  else nodeEls.current.delete(creator.id);
                }}
                className="mf-node"
                data-focus={run.focusId === creator.id}
                data-winner={isWinner}
                data-dim={run.status === 'resolved' && !isWinner}
                title={`@${creator.handle}`}
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              >
                <Avatar id={creator.id} name={creator.name} size="md" photo={creator.lane === 'roster'} />
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** Catches a level that throws while rendering and shows the fallback instead. */
class LevelGuard extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Field({ status, field, coverage, candidates, winnerIds, onFocus, onResolved, mode = 'auto', className }: MatchFieldProps) {
  const debug = useContext(FieldDebugContext);
  const run = useMatchRun({ status, field, coverage, candidates, winnerIds, onFocus, onResolved });

  const systemReduced = useSyncExternalStore(subscribeReduced, readReduced, () => false);
  const reduced = debug?.reducedMotion ?? systemReduced;
  const [failed, setFailed] = useState(canvasFailed);
  const wanted = useMemo(() => chosenMode(mode), [mode]);
  const level = wanted === 'dom' || reduced || failed ? 0 : Math.max(0, Math.min(BUILT_LEVEL, debug?.level ?? STAGE_LEVEL));

  // The captions' own height, so the canvas keeps its orbit and labels above them at any size.
  const captionsRef = useRef<HTMLDivElement>(null);
  const [reserve, setReserve] = useState(104);
  useEffect(() => {
    const el = captionsRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const read = () => setReserve(el.offsetHeight);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, []);

  const fail = useRef(() => {
    canvasFailed = true;
    setFailed(true);
  }).current;

  const dom = <Level0 run={run} />;
  return (
    <div className={['mf-root', className].filter(Boolean).join(' ')} data-status={status} data-level={level}>
      {level >= 1 ? (
        <LevelGuard fallback={dom} onError={fail}>
          <Suspense fallback={dom}>
            <FieldCanvas run={run} field={field} level={level} reserve={reserve} onFail={fail} chunkMs={readChunkMs} />
          </Suspense>
        </LevelGuard>
      ) : (
        dom
      )}
      <div ref={captionsRef} className="mf-captions" aria-live="polite">
        {/* While the model works, a band of light crosses the status words (docs/17-design-v2.md, sheen). */}
        {run.phase ? <p className="mf-phase">{run.thinking ? <Sheen>{run.phase}</Sheen> : run.phase}</p> : null}
        {run.line ? <p className="mf-count">{run.line}</p> : null}
      </div>
    </div>
  );
}

/** The match visual. Fills its parent; the parent sets the size. It never throws. */
export function MatchField(props: MatchFieldProps) {
  return (
    <LevelGuard fallback={<div className={['mf-root', props.className].filter(Boolean).join(' ')} data-level={0} />}>
      <Field {...props} />
    </LevelGuard>
  );
}
