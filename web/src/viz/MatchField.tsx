// MatchField, level 0: DOM only. Nothing is imported from the orb package at this level.
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Coverage, CreatorCard, FieldTuple } from '@shared/contracts';
import { Avatar } from '@/ui';
import { captionCounts, countLine, funnelLine, phaseCaptions } from './captions';
import './matchfield.css';

export type MatchFieldStatus = 'idle' | 'parsing' | 'ranking' | 'resolved' | 'error';
export type MatchFieldOrigin = { id: string; x: number; y: number; size: number };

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
  /** Level 0 is the `dom` mode; the canvas levels arrive behind this same prop. */
  mode?: 'auto' | 'canvas' | 'dom';
  className?: string;
}

/** The one canvas level `canvas` means. Changes only by a commit. Level 0 is always available as `dom`. */
export const STAGE_LEVEL = 1;

const MAX_CANDIDATES = 40;
const VISIT_MS = 700;
const ARRIVE_MS = 600;
const STILL_RANKING_MS = 10_000;
const HANDOFF_MS = 900;
const CORE_DOTS = 12;

function Level0({ status, field, coverage, candidates, winnerIds, onFocus, onResolved, className }: MatchFieldProps) {
  const shown = useMemo(() => (candidates ?? []).slice(0, MAX_CANDIDATES), [candidates]);
  const active = status === 'ranking' || status === 'resolved';
  const nodes = active ? shown : [];

  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;
  const onResolvedRef = useRef(onResolved);
  onResolvedRef.current = onResolved;
  const nodeEls = useRef(new Map<string, HTMLElement>());

  // Phase of the ranking caption: 0 arrived, 1 comparing, 2 still ranking. Timer-driven.
  const [rankPhase, setRankPhase] = useState<0 | 1 | 2>(0);
  useEffect(() => {
    if (status !== 'ranking') return;
    setRankPhase(0);
    const a = setTimeout(() => setRankPhase(1), ARRIVE_MS);
    const b = setTimeout(() => setRankPhase(2), STILL_RANKING_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [status]);

  // Attention: a ring hops between candidates in the server's order. Choreography, not a claim.
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const count = shown.length;
  useEffect(() => {
    if (status !== 'ranking' || count === 0) {
      setFocusIndex(null);
      return;
    }
    setFocusIndex(0);
    const t = setInterval(() => setFocusIndex((i) => ((i ?? -1) + 1) % count), VISIT_MS);
    return () => clearInterval(t);
  }, [status, count]);

  const focusId = focusIndex !== null && status === 'ranking' ? (shown[focusIndex]?.id ?? null) : null;
  const lastFocus = useRef<string | null>(null);
  useEffect(() => {
    if (lastFocus.current === focusId) return;
    lastFocus.current = focusId;
    try {
      onFocusRef.current?.(focusId);
    } catch {
      /* a consumer error never breaks the Field */
    }
  }, [focusId]);
  useEffect(
    () => () => {
      // Unmount while a candidate is under attention: attention ends.
      if (lastFocus.current !== null) {
        lastFocus.current = null;
        try {
          onFocusRef.current?.(null);
        } catch {
          /* ignore */
        }
      }
    },
    [],
  );

  // Hand-off: exactly once per winnerIds value, 900 ms after it arrives. Timer-driven.
  const winnersKey = status === 'resolved' && winnerIds ? winnerIds.join('\u0000') : null;
  const firedKey = useRef<string | null>(null);
  const winnersRef = useRef(winnerIds);
  winnersRef.current = winnerIds;
  useEffect(() => {
    if (winnersKey === null) {
      // A new run starts clean: the same winners may be handed off again after it.
      if (status !== 'resolved') firedKey.current = null;
      return;
    }
    if (firedKey.current === winnersKey) return;
    const t = setTimeout(() => {
      firedKey.current = winnersKey;
      const origins: MatchFieldOrigin[] = [];
      for (const id of winnersRef.current ?? []) {
        const el = nodeEls.current.get(id);
        if (!el) continue; // unknown winner id: skipped, no origin
        const rect = el.getBoundingClientRect();
        if (rect.width === 0) continue;
        origins.push({ id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, size: rect.width });
      }
      try {
        onResolvedRef.current?.(origins);
      } catch {
        /* a consumer error never breaks the Field */
      }
    }, HANDOFF_MS);
    return () => clearTimeout(t);
  }, [winnersKey, status]);

  const winnerSet = useMemo(() => new Set(status === 'resolved' ? (winnerIds ?? []) : []), [status, winnerIds]);
  const w = (winnerIds ?? []).length;

  // Captions: every number is a field of a server response.
  const counts = captionCounts(field, coverage, candidates ? shown.length : null);
  const c = shown.length;
  let phase: string | null = null;
  if (status === 'parsing') phase = phaseCaptions.parsing;
  else if (status === 'ranking') {
    if (c === 0) phase = phaseCaptions.none;
    else if (rankPhase === 0) phase = phaseCaptions.arrived(c);
    else if (rankPhase === 1) phase = phaseCaptions.comparing(c);
    else phase = phaseCaptions.stillRanking(c);
  } else if (status === 'resolved') phase = phaseCaptions.resolved(w);

  let line: string | null = null;
  if (counts) {
    line = active && counts.m !== null ? funnelLine({ t: counts.t, m: counts.m, c: counts.c }) : countLine(counts);
  }

  const thinking = status === 'parsing' || status === 'ranking';

  return (
    <div className={['mf-root', className].filter(Boolean).join(' ')} data-status={status} data-level={0}>
      <div className="mf-stage">
        <div className="mf-core" data-thinking={thinking} aria-hidden="true">
          {Array.from({ length: CORE_DOTS }, (_, i) => {
            const angle = (i / CORE_DOTS) * Math.PI * 2 - Math.PI / 2;
            return (
              <span
                key={i}
                className="mf-core-dot"
                style={{
                  transform: `translate(${Math.cos(angle) * 28}px, ${Math.sin(angle) * 28}px)`,
                  animationDelay: `${i * 100}ms`,
                }}
              />
            );
          })}
        </div>
        {nodes.length > 0 ? (
          <div className="mf-grid">
            {nodes.map((creator, i) => {
              const isWinner = winnerSet.has(creator.id);
              return (
                <span
                  key={creator.id}
                  ref={(el) => {
                    if (el) nodeEls.current.set(creator.id, el);
                    else nodeEls.current.delete(creator.id);
                  }}
                  className="mf-node"
                  data-focus={focusId === creator.id}
                  data-winner={isWinner}
                  data-dim={status === 'resolved' && !isWinner}
                  title={`@${creator.handle}`}
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                >
                  <Avatar id={creator.id} name={creator.name} size="md" />
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
      <div className="mf-captions" aria-live="polite">
        {phase ? <p className="mf-phase">{phase}</p> : null}
        {line ? <p className="mf-count">{line}</p> : null}
      </div>
    </div>
  );
}

/** It never throws: an internal error leaves the box in place with nothing drawn. */
class Guard extends Component<{ className?: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    /* swallowed on purpose */
  }
  render() {
    if (this.state.failed) return <div className={['mf-root', this.props.className].filter(Boolean).join(' ')} data-level={0} />;
    return this.props.children;
  }
}

/** The match visual. Fills its parent; the parent sets the size. */
export function MatchField(props: MatchFieldProps) {
  return (
    <Guard className={props.className}>
      <Level0 {...props} />
    </Guard>
  );
}
