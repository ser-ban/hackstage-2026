// The canvas levels. Lazy-loaded; level 0 renders while this chunk loads and whenever anything in
// here fails. Level 1 keeps the orb component as a DOM core over the canvas; on level 2 the core is
// drawn into the canvas by the renderer; on level 3 the field is a globe with a lens, and at rest the
// lens follows the pointer.
//
// From the installed thinking-orbs 0.3.2 (README and type declarations only): `ThinkingOrb` takes
// `state`, `size` (64, 32 or 20), `theme`, `paused` and passes other canvas attributes through. That
// is all level 1 uses.
import { useContext, useEffect, useRef } from 'react';
import { ThinkingOrb, type OrbState } from 'thinking-orbs';
import type { FieldTuple } from '@shared/contracts';
import { FieldDebugContext } from './debug';
import { FieldRenderer } from './field-renderer';
import type { MatchFieldStatus, MatchRun } from './match-run';

export interface FieldCanvasProps {
  run: MatchRun;
  field?: FieldTuple[];
  /** Called once when this level cannot go on (an error, or the last degrade step): the DOM level takes over. */
  onFail: () => void;
  /** 1, 2 or 3: which canvas level draws. */
  level: number;
  /** Height the captions take at the bottom of the box, CSS px. */
  reserve: number;
  /** Time the chunk took to load, for the lab readout. */
  chunkMs: () => number;
}

const WINDOW = 30;
const SLOW_MS = 20;
const LAST_CANVAS_STEP = 3;
// The ladder is for slowness that lasts, not for a page that is still loading. Frames in the first
// seconds after the loop starts (a page opening, a tab coming back) are not judged, and one long
// frame counts as this much at most: on a 60 Hz screen two dropped frames in half a second would
// otherwise be enough to step down, and four such half seconds to leave the canvas for good.
const WARM_MS = 3_000;
const HITCH_MS = 50;

const CORE_STATE: Record<MatchFieldStatus, { state: OrbState; paused: boolean }> = {
  idle: { state: 'breathing', paused: true },
  error: { state: 'breathing', paused: true },
  parsing: { state: 'searching', paused: false },
  ranking: { state: 'connecting', paused: false },
  resolved: { state: 'connecting', paused: true },
};

export default function FieldCanvas({ run, field, level, reserve, onFail, chunkMs }: FieldCanvasProps) {
  const debug = useContext(FieldDebugContext);
  const debugRef = useRef(debug);
  debugRef.current = debug;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  const chunkRef = useRef(chunkMs);
  chunkRef.current = chunkMs;
  // What the renderer should show, kept so a renderer created later starts from the current props.
  const { status, nodes, focusId, winners, handedOff } = run;
  const latest = useRef({ field, status, nodes, focusId, winners, handedOff, level, reserve });
  latest.current = { field, status, nodes, focusId, winners, handedOff, level, reserve };
  const orbRef = useRef<HTMLDivElement>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FieldRenderer | null>(null);
  const loop = useRef({
    raf: 0,
    running: false,
    visible: true,
    last: 0,
    /** Frames before this time are drawn but not judged. */
    warmUntil: 0,
    win: new Float32Array(WINDOW),
    n: 0,
    sum: 0,
    /** Step reached by the ladder itself; never goes back up. */
    auto: 0,
    /** Step in force: the ladder's or the lab's minimum, whichever is higher. */
    step: 0,
    size: null as null | (() => void),
    place: null as null | (() => void),
    kick: null as null | (() => void),
  }).current;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let renderer: FieldRenderer;
    try {
      const cs = getComputedStyle(wrap);
      renderer = new FieldRenderer(canvas, {
        bright: cs.getPropertyValue('--fg-1').trim() || '#fdfdfd',
        quiet: cs.getPropertyValue('--fg-3').trim() || '#9c9c9c',
        // The winners' colour is the accent, read from the token; white if the token is missing.
        match: cs.getPropertyValue('--accent').trim() || '#ffffff',
        tagRadius: Number.parseFloat(cs.getPropertyValue('--radius-sm')) || 0,
      });
    } catch {
      onFailRef.current();
      return;
    }
    rendererRef.current = renderer;
    let dead = false;
    try {
      const now = latest.current;
      renderer.setLevel(now.level);
      renderer.setReserve(now.reserve);
      renderer.setField(now.field);
      renderer.setScene({ status: now.status, nodes: now.nodes, focusId: now.focusId, winners: now.winners, handedOff: now.handedOff }, performance.now());
    } catch {
      onFailRef.current();
      return;
    }

    const fail = () => {
      if (dead) return;
      loop.running = false;
      cancelAnimationFrame(loop.raf);
      onFailRef.current();
    };

    const stop = () => {
      loop.running = false;
      loop.last = 0;
      cancelAnimationFrame(loop.raf);
    };

    const tick = (now: number) => {
      if (dead || !loop.running) return;
      const t0 = performance.now();
      try {
        renderer.frame(now);
      } catch {
        fail();
        return;
      }
      const script = performance.now() - t0;
      const interval = loop.last ? now - loop.last : 0;
      loop.last = now;
      const d = debugRef.current;
      if (interval > 0 && interval < 250 && now >= loop.warmUntil) {
        const counted = Math.min(interval, HITCH_MS);
        const slot = loop.n % WINDOW;
        loop.sum += counted - loop.win[slot];
        loop.win[slot] = counted;
        loop.n += 1;
        // The ladder: a rolling 30-frame average over 20 ms steps down once and stays there.
        if (d?.autoDegrade !== false && loop.n >= WINDOW && loop.sum / WINDOW > SLOW_MS) {
          loop.auto += 1;
          loop.n = 0;
          loop.sum = 0;
          loop.win.fill(0);
          if (loop.auto > LAST_CANVAS_STEP) {
            fail(); // step 4: the DOM level
            return;
          }
          applyStep();
        }
      }
      d?.onFrame?.(interval, script, loop.step);
      if (renderer.settled(now)) {
        stop(); // 2 s after resolved the cards need the main thread
        return;
      }
      loop.raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (dead || loop.running || !loop.visible || document.hidden) return;
      loop.running = true;
      loop.last = 0;
      loop.warmUntil = performance.now() + WARM_MS;
      loop.raf = requestAnimationFrame(tick);
    };

    const size = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w <= 0 || h <= 0) return;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w * h > 1_200_000) dpr = Math.min(dpr, 1.5);
      if (loop.step >= 1) dpr = 1;
      try {
        renderer.resize(w, h, dpr);
      } catch {
        fail();
        return;
      }
      placeOrb();
      kick();
    };

    // The level 1 DOM core sits where the renderer puts the core.
    const placeOrb = () => {
      const orb = orbRef.current;
      if (!orb) return;
      const at = renderer.coreCentre();
      orb.style.left = `${at.x}px`;
      orb.style.top = `${at.y}px`;
    };
    loop.place = placeOrb;

    const applyStep = () => {
      const step = Math.min(LAST_CANVAS_STEP, Math.max(loop.auto, debugRef.current?.degradeStep ?? 0));
      const wasLow = loop.step >= 1;
      loop.step = step;
      renderer.setStep(step);
      if (step >= 1 !== wasLow) size();
    };

    loop.size = applyStep;
    loop.kick = kick;
    applyStep();

    const ro = new ResizeObserver(size);
    ro.observe(wrap);
    size();
    const io = new IntersectionObserver((entries) => {
      loop.visible = entries[entries.length - 1]?.isIntersecting ?? true;
      if (loop.visible) kick();
      else stop();
    });
    io.observe(wrap);
    const onVisibility = () => {
      if (document.hidden) stop();
      else kick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    // Level 3: at rest the lens goes where the pointer is. A finger is not a pointer that hovers.
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      renderer.setPointer({
        x: ((e.clientX - rect.left) / rect.width) * wrap.clientWidth,
        y: ((e.clientY - rect.top) / rect.height) * wrap.clientHeight,
      });
    };
    const onPointerLeave = () => renderer.setPointer(null);
    wrap.addEventListener('pointermove', onPointerMove);
    wrap.addEventListener('pointerleave', onPointerLeave);
    debugRef.current?.onChunk?.(chunkRef.current());
    debugRef.current?.onLevel?.(latest.current.level);

    return () => {
      dead = true;
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      renderer.dispose();
      rendererRef.current = null;
      loop.size = null;
      loop.kick = null;
      loop.place = null;
    };
  }, [loop]);

  // The lab's minimum degrade step.
  const minStep = debug?.degradeStep ?? 0;
  useEffect(() => {
    loop.size?.();
    loop.kick?.();
  }, [loop, minStep]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    try {
      renderer.setLevel(level);
      renderer.setReserve(reserve);
    } catch {
      onFailRef.current();
      return;
    }
    loop.place?.();
    loop.kick?.();
    debugRef.current?.onLevel?.(level);
  }, [level, reserve, loop]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    try {
      renderer.setField(field);
    } catch {
      onFailRef.current();
      return;
    }
    loop.kick?.();
  }, [field, loop]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    try {
      renderer.setScene({ status, nodes, focusId, winners, handedOff }, performance.now());
    } catch {
      onFailRef.current();
      return;
    }
    loop.kick?.();
  }, [status, nodes, focusId, winners, handedOff, loop]);

  // Where a winner node is, in viewport coordinates, at the moment of the hand-off.
  const { setOriginReader } = run;
  useEffect(() => {
    setOriginReader((id) => {
      const renderer = rendererRef.current;
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!renderer || !canvas || !wrap) return null;
      const at = renderer.originOf(id);
      if (!at) return null;
      const rect = canvas.getBoundingClientRect();
      const w = wrap.clientWidth || rect.width || 1;
      const h = wrap.clientHeight || rect.height || 1;
      const sx = rect.width / w;
      const sy = rect.height / h;
      return { x: rect.left + at.x * sx, y: rect.top + at.y * sy, size: at.size * sx };
    });
    return () => setOriginReader(null);
  }, [setOriginReader]);

  const core = CORE_STATE[status] ?? CORE_STATE.idle;
  return (
    <div ref={wrapRef} className="mf-canvas-wrap">
      <canvas ref={canvasRef} className="mf-canvas" aria-hidden="true" />
      {level === 1 ? (
        <div ref={orbRef} className="mf-orb" aria-hidden="true">
          <ThinkingOrb size={64} theme="dark" state={core.state} paused={core.paused} aria-hidden="true" />
        </div>
      ) : null}
    </div>
  );
}
