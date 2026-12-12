// The part of the contract every level shares: which candidates are shown, where attention is,
// the captions, and the timer-driven hand-off. Levels only draw what this hook says.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Coverage, CreatorCard, FieldTuple } from '@shared/contracts';
import { captionCounts, countLine, funnelLine, phaseCaptions } from './captions';

export type MatchFieldStatus = 'idle' | 'parsing' | 'ranking' | 'resolved' | 'error';
export type MatchFieldOrigin = { id: string; x: number; y: number; size: number };
/** How a level reports where a winner node is, in viewport coordinates. Null: no origin for that id. */
export type OriginReader = (id: string) => { x: number; y: number; size: number } | null;

export const MAX_CANDIDATES = 40;
export const VISIT_MS = 700;
export const ARRIVE_MS = 600;
export const STILL_RANKING_MS = 10_000;
export const HANDOFF_MS = 900;

export interface MatchRunInput {
  status: MatchFieldStatus;
  field?: FieldTuple[];
  coverage?: Coverage | null;
  candidates: CreatorCard[] | null;
  winnerIds: string[] | null;
  onFocus?: (creatorId: string | null) => void;
  onResolved?: (origins: MatchFieldOrigin[]) => void;
}

export interface MatchRun {
  status: MatchFieldStatus;
  /** The candidates drawn: at most 40, in the server's order; empty unless ranking or resolved. */
  nodes: CreatorCard[];
  /** The candidate under attention, or null. */
  focusId: string | null;
  /** Winner ids in order, only while resolved. */
  winners: string[];
  /** True from the moment onResolved has fired for the current winners: their nodes are gone. */
  handedOff: boolean;
  thinking: boolean;
  phase: string | null;
  line: string | null;
  /** The drawing level registers how to read a winner's place; the last one to register wins. */
  setOriginReader: (reader: OriginReader | null) => void;
}

const NO_WINNERS: string[] = [];
const NO_NODES: CreatorCard[] = [];

export function useMatchRun(input: MatchRunInput): MatchRun {
  const { status, field, coverage, candidates, winnerIds } = input;
  const shown = useMemo(() => (candidates ?? NO_NODES).slice(0, MAX_CANDIDATES), [candidates]);
  const active = status === 'ranking' || status === 'resolved';

  const onFocusRef = useRef(input.onFocus);
  onFocusRef.current = input.onFocus;
  const onResolvedRef = useRef(input.onResolved);
  onResolvedRef.current = input.onResolved;
  const originReader = useRef<OriginReader | null>(null);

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

  // Attention visits the candidates in the server's order, one about every 700 ms. Choreography:
  // the model compares all of them in one call, and no caption claims otherwise.
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const count = shown.length;
  useEffect(() => {
    if (status !== 'ranking' || count === 0) {
      setFocusIndex(null);
      return;
    }
    setFocusIndex(null);
    let t: ReturnType<typeof setInterval> | null = null;
    // Attention starts once the candidates have arrived.
    const start = setTimeout(() => {
      setFocusIndex(0);
      t = setInterval(() => setFocusIndex((i) => ((i ?? -1) + 1) % count), VISIT_MS);
    }, ARRIVE_MS);
    return () => {
      clearTimeout(start);
      if (t) clearInterval(t);
    };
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
      // Unmounted while a candidate is under attention: attention ends.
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

  // Hand-off: exactly once per winnerIds value, 900 ms after it arrives. A timer, never a frame.
  const winnersKey = status === 'resolved' && winnerIds ? winnerIds.join('\u0000') : null;
  const firedKey = useRef<string | null>(null);
  const winnersRef = useRef(winnerIds);
  winnersRef.current = winnerIds;
  const [handedOffKey, setHandedOffKey] = useState<string | null>(null);
  useEffect(() => {
    if (winnersKey === null) {
      // A new run starts clean: the same winners may be handed off again after it.
      if (status !== 'resolved') {
        firedKey.current = null;
        setHandedOffKey(null);
      }
      return;
    }
    if (firedKey.current === winnersKey) return;
    const t = setTimeout(() => {
      firedKey.current = winnersKey;
      const origins: MatchFieldOrigin[] = [];
      const read = originReader.current;
      for (const id of winnersRef.current ?? []) {
        let at: ReturnType<OriginReader> = null;
        try {
          at = read ? read(id) : null;
        } catch {
          at = null;
        }
        if (at && at.size > 0) origins.push({ id, x: at.x, y: at.y, size: at.size }); // unknown id: skipped
      }
      setHandedOffKey(winnersKey);
      try {
        onResolvedRef.current?.(origins);
      } catch {
        /* a consumer error never breaks the Field */
      }
    }, HANDOFF_MS);
    return () => clearTimeout(t);
  }, [winnersKey, status]);

  // Captions: every number is a field of a server response (section 2.2).
  const counts = captionCounts(field, coverage, candidates ? shown.length : null);
  const c = shown.length;
  let phase: string | null = null;
  if (status === 'parsing') phase = phaseCaptions.parsing;
  else if (status === 'ranking') {
    if (c === 0) phase = phaseCaptions.none;
    else if (rankPhase === 0) phase = phaseCaptions.arrived(c);
    else if (rankPhase === 1) phase = phaseCaptions.comparing(c);
    else phase = phaseCaptions.stillRanking(c);
  } else if (status === 'resolved') phase = phaseCaptions.resolved((winnerIds ?? NO_WINNERS).length);

  let line: string | null = null;
  if (counts) {
    line = active && counts.m !== null ? funnelLine({ t: counts.t, m: counts.m, c: counts.c }) : countLine(counts);
  }

  const winners = status === 'resolved' && winnerIds ? winnerIds : NO_WINNERS;
  const [setOriginReader] = useState(() => (reader: OriginReader | null) => {
    originReader.current = reader;
  });

  return {
    status,
    nodes: active ? shown : NO_NODES,
    focusId,
    winners,
    handedOff: winnersKey !== null && handedOffKey === winnersKey,
    thinking: status === 'parsing' || status === 'ranking',
    phase,
    line,
    setOriginReader,
  };
}
