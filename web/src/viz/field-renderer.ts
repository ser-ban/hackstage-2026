// The canvas painter of the Field, levels 1 and 2. One canvas, no shadowBlur, no layout reads inside
// a frame. Paints black (transparent), neutrals and the accent only; the accent appears when winners lock.
//
// Level 1: the field, candidates on the orbit, one handle label; the core is a DOM element drawn by
//          the owner. Level 2 adds the drawn core, attention that visibly travels, several labels
//          that never overlap, and the winner lock.
// Level 3: the field is a globe. Every profile is one dot on a slowly turning sphere (its niche is
//          a patch of the surface), a ring runs round it, and a round lens travels over the dots and
//          enlarges what is under it. While ranking the candidates leave the globe for the ring, and
//          the lens is the attention: it rests on one candidate at a time and names it in a tag.
//          The find: when the candidates arrive the whole face is under the lens for a moment, their
//          dots light up, and one after another each becomes its monogram circle and is brought to
//          the ring. Every circle is a real candidate; the order they leave in is choreography.
//          The lens only enlarges; it never marks a dot as found. No text is drawn on the sphere.
//          Geometry in globe-layout.ts, from the public mathematics only; levels 1 and 2 are unchanged.
//          The globe is drawn as a solid ball: a body lit from the upper left, a shadow under it,
//          the far dots behind the body and the near ones on it, larger towards the viewer, and a
//          ring in the plane of its equator that passes behind and in front. Both the body and the
//          shadow are bitmaps made when the size changes, never in a frame.
//
// thinking-orbs/engine, confirmed on the installed 0.3.2 by reading its type declarations and by
// running the geometry functions (probe at size 64 and 180, 12 Dec):
//   - MODE_FRAMES[mode](size, t, opts) returns a finished frame: dots already z-sorted, lines first.
//     It does not need finalizeFrame.
//   - Coordinates are CSS px in a size x size box with the origin top-left; the geometry scales with
//     `size` (at 180 the globe spans 17 to 163), dot radii scale sub-linearly (0.5 to 1.9 px there).
//   - `t` is in seconds; the React component's preset `speed` is a multiplier on it.
//   - `white` is an ink value (0 = darkest ink on paper); on black it is mirrored, so 1 - white is
//     the brightness. `a` is an optional alpha.
//   - resolvePreset only takes sizes 64, 32 and 20; the 64 preset is used and drawn larger.
//   - The geometry functions allocate their arrays on every call; that part of the "no per-frame
//     allocation" rule cannot be met while the library's geometry is used.
import { MODE_FRAMES, resolvePreset, type OrbFrame } from 'thinking-orbs/engine';
import type { CreatorCard, FieldTuple } from '@shared/contracts';
import { monogram } from '@/ui';
import {
  easeStage,
  layoutField,
  lockDelay,
  nodeRadius,
  orbitAngleAt,
  orbitStride,
  orbitTable,
  resolvedRole,
  stageGeometry,
  type FieldLayout,
  type StageGeometry,
} from './field-layout';
import { assignFaces, FACE_CELL, FACE_COLS, facesAtlas, loadFaces } from './faces';
import { avatarRadius, GLOBE_LEAN, GLOBE_TILT, globeMatrix, globeRadii, layoutGlobe, lensWarp, RING_GAP, type GlobeLayout } from './globe-layout';
import type { MatchFieldStatus } from './match-run';

export interface FieldScene {
  status: MatchFieldStatus;
  nodes: CreatorCard[];
  focusId: string | null;
  winners: string[];
  handedOff: boolean;
}

export interface FieldColors {
  /** Candidates, focus ring, labels, the core. */
  bright: string;
  /** Field dots. */
  quiet: string;
  /** Winners only. */
  match: string;
  /** Corner radius of a handle tag (level 3), CSS px: the look's small radius. */
  tagRadius?: number;
}

interface Bucket {
  r: number;
  alpha: number;
  hollow: boolean;
  idx: Uint32Array;
}

interface NodeState {
  id: string;
  index: number;
  handle: string;
  /** Width of the handle at the label font, measured when the candidates arrive. */
  labelW: number;
  /** Index of the profile's dot in the field, or -1 when the field does not hold it. */
  fi: number;
  sx: number;
  sy: number;
  restR: number;
  restAlpha: number;
  nodeR: number;
  /** Place on the orbit as a fraction of its length. */
  slot: number;
  x: number;
  y: number;
  /** Position in winnerIds, or -1. */
  order: number;
  /** A non-winner that has returned to its place in the field. */
  back: boolean;
  sprite: HTMLCanvasElement | null;
  /** Level 3 trial: its cell in the atlas of faces, or -1 for the monogram. */
  face: number;
  /** Level 3: when this candidate leaves the globe, ms after the candidates arrive. */
  delay: number;
  /** How far it is from its dot (0) to its place on the orbit (1), in this frame. */
  k: number;
}

const TAU = Math.PI * 2;
const ARRIVE_MS = 600;
const LEAVE_MS = 400;
const DRIFT_PX = 2.2;
const DRIFT_W1 = 0.00045;
const DRIFT_W2 = 0.00037;
const ORBIT_SPIN = 0.0000085; // turns per ms while ranking: one turn in about two minutes
const PULSE_MS = 1200;
const PULSE_BAND = 18;
const FOCUS_R = 15;
const WINNER_R = 12;
const SPRITE_R = 20;
const ALPHA_STEPS = [0.58, 0.66, 0.74, 0.8];
const DIM_ALPHA = 0.3;
// The canvas uses the page's one typeface, read from the token (tokens.css names it, nothing else does).
const FONT = (typeof document !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim()) || 'sans-serif';
const LABEL_FONT = `520 16px ${FONT}`;
const LABEL_H = 22;
const LABEL_GAP = 6;
const MAX_LABELS = 6;
const MAX_DISCS = 48;
const TRAIL = 3;
const TRAIL_MS = 2_100;
const TRAVEL_MS = 280;
const LOCK_PULSE_MS = 260;
const RIPPLE_MS = 440;
const CORE_FADE_MS = 300;
const CORE_DOT_SCALE = 1.4;
const CORE_ALPHA_STEPS = 6;

// Level 3: the globe and the lens.
const SPIN_W = TAU / 76_000; // radians per ms at rest: one turn in 76 s
const PERSPECTIVE = 0.15;
const DEPTH_STEPS = 5;
/** Steps 0 and 1 are the far side: they are drawn first and the body goes over them. */
const FAR_STEPS = 2;
const DEPTH_ALPHA = [0.5, 0.62, 0.5, 0.8, 1];
const DEPTH_SCALE = [0.7, 0.8, 0.92, 1.1, 1.3];
/** How much of the far side the body lets through. */
const BODY_ALPHA = 0.84;
const RING_SEGMENTS = 48;
const RING_OUT = 8;
const LENS_MAX = 2048;
// The find: the candidates leave the globe one after another, in the server's order.
const FOUND_STAGGER_MS = 320;
const FOUND_FLIGHT_MS = 380;
const LENS_ZOOM = 1.6;
const LENS_GROW = 0.9;
const LENS_NODE_R = 26;
/** Level 3: the candidate under the lens, larger than a circle on the ring. */
const GLOBE_FOCUS_R = 18;
const SWEEP_MS = 2_400;
const TAG_H = 28;
const TAG_PAD = 9;
/** A quiet dot at alpha 1 is about as light as a bright one at this alpha. */
const QUIET_AS_BRIGHT = 0.56;

type CoreMode = 'still' | 'searching' | 'connecting';

interface DotGroup {
  r: number;
  hollow: boolean;
  idx: Uint32Array;
}

export class FieldRenderer {
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private level = 1;
  private reserve = 0;
  private geo: StageGeometry = stageGeometry(1, 1, 0);
  private field: readonly FieldTuple[] | undefined;
  private layout: FieldLayout | null = null;
  private buckets: Bucket[] = [];
  private sortedDist = new Float32Array(0);
  private isCand = new Uint8Array(0);
  private maxDist = 1;
  private orbit = orbitTable(1, 1);

  private scene: FieldScene = { status: 'idle', nodes: [], focusId: null, winners: [], handedOff: false };
  private nodes: NodeState[] = [];
  private nodesKey = '';
  private winnersKey = '';
  private byId = new Map<string, NodeState>();

  private last = 0;
  private drift = 0;
  private dim = 0;
  private speed = 1;
  private spin = 0;
  private parseAt = 0;
  private rankAt = 0;
  private resolveAt = 0;
  private focusAt = 0;
  /** Candidates on their way back after an error: the time it started, or 0. */
  private leaveAt = 0;
  private step = 0;

  // Attention: the node under it, and the few it visited just before (their labels linger).
  private focus: NodeState | null = null;
  private trail: (NodeState | null)[] = [null, null, null];
  private trailAt = new Float64Array(TRAIL);

  // Labels accepted in this frame: x, y, w, h each. Reused, never reallocated.
  private rects = new Float32Array(MAX_LABELS * 4);
  private rectCount = 0;
  // Large discs of this frame (x, y, r each) that handles must not cover.
  private discs = new Float32Array(MAX_DISCS * 3);
  private discCount = 0;
  private discOwner = new Int16Array(MAX_DISCS);
  private labelX = 0;
  private labelY = 0;

  // The drawn core (level 2).
  private presets = {
    still: resolvePreset('breathing', 64),
    searching: resolvePreset('searching', 64),
    connecting: resolvePreset('connecting', 64),
  };
  private coreMode: CoreMode = 'still';
  private coreFrame: OrbFrame | null = null;
  private corePrev: OrbFrame | null = null;
  private coreSwapAt = 0;
  private coreT = 3;
  private coreSize = 0;

  // The globe and the lens (level 3).
  private globe: GlobeLayout | null = null;
  private globeFor: readonly FieldTuple[] | undefined;
  private groups: DotGroup[] = [];
  private gx = new Float32Array(0);
  private gy = new Float32Array(0);
  private depth = new Uint8Array(0);
  private matrix = new Float32Array(9);
  private rot = 0.9;
  private restR = 0;
  private gatheredR = 0;
  private globeR = 0;
  /** 0 the globe at rest, 1 gathered inside the orbit. */
  private gather = 0;
  private turn = 1;
  private lensCount = 0;
  private lensX = 0;
  private lensY = 0;
  private lensR = 0;
  private lensA = 0;
  private lensSet = false;
  private lensIdx = new Uint32Array(LENS_MAX);
  /** The ball itself, lit from the upper left, and the shadow under it: bitmaps, made with the size. */
  private body: HTMLCanvasElement | null = null;
  private bodyFor = 0;
  private shade: HTMLCanvasElement | null = null;
  private pointerX = 0;
  private pointerY = 0;
  private pointerOn = false;
  private labelH = LABEL_H;
  /** Radius of a candidate's circle on the orbit; 0 when candidates are plain nodes. */
  private avatarR = 0;
  private focusR = FOCUS_R;
  private winnerR = WINNER_R;
  /** Withdraws the wait for the atlas of faces, if one is pending. */
  private offFaces: (() => void) | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private colors: FieldColors,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    this.ctx = ctx;
  }

  /** Degrade step: 1 pixel ratio 1 (set by the owner), 2 no links, 3 half of the non-candidate dots. */
  setStep(step: number): void {
    this.step = step;
  }

  setLevel(level: number): void {
    if (level === this.level) return;
    this.level = level;
    this.coreFrame = null;
    this.corePrev = null;
    this.lensSet = false;
    this.relayout(); // the flat field and the globe keep different layouts
  }

  /** Where the pointer is over the Field, CSS px, or null when it has left. At rest the lens follows it. */
  setPointer(at: { x: number; y: number } | null): void {
    this.pointerOn = at !== null;
    if (at) {
      this.pointerX = at.x;
      this.pointerY = at.y;
    }
  }

  /** Height the captions take at the bottom of the box; the orbit and the labels stay above it. */
  setReserve(reserve: number): void {
    if (Math.abs(reserve - this.reserve) < 1) return;
    this.reserve = reserve;
    this.relayout();
  }

  /** Centre of the core in CSS px, for the level 1 DOM core. */
  coreCentre(): { x: number; y: number } {
    return { x: this.geo.cx, y: this.geo.cy };
  }

  resize(width: number, height: number, dpr: number): void {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.relayout();
  }

  setField(field: readonly FieldTuple[] | undefined): void {
    if (field === this.field) return;
    this.field = field;
    this.relayout();
  }

  private relayout(): void {
    if (this.width <= 0 || this.height <= 0) return;
    const geo = stageGeometry(this.width, this.height, this.reserve);
    this.geo = geo;
    this.orbit = orbitTable(geo.rx, geo.ry);
    const globeLevel = this.level >= 3;
    const layout =
      // Laid out inside the stage, so no profile's dot lies under the captions.
      !globeLevel && this.field && this.field.length > 0 ? layoutField(this.field, this.width, geo.stageH) : null;
    this.layout = layout;
    this.buckets = [];
    this.labelH = globeLevel ? TAG_H : LABEL_H;
    if (globeLevel) this.layoutGlobe();
    else this.globe = null;
    // The trial with faces: the pictures are asked for as soon as the globe is on screen, long
    // before a match. Circles made before they arrive are monograms and are made again then.
    if (globeLevel && !this.offFaces) this.offFaces = loadFaces(() => this.remakeSprites());
    this.isCand = new Uint8Array(layout ? layout.count : this.globe ? this.globe.count : 0);
    this.sortedDist = new Float32Array(layout ? layout.count : 0);
    this.maxDist = Math.hypot(this.width, geo.stageH) / 2 + 40;
    if (layout) {
      const groups = new Map<string, number[]>();
      for (let i = 0; i < layout.count; i += 1) {
        let a = 0;
        while (a < ALPHA_STEPS.length - 1 && layout.alpha[i] > ALPHA_STEPS[a]) a += 1;
        const key = `${layout.r[i]}|${a}|${layout.hollow[i]}`;
        let list = groups.get(key);
        if (!list) {
          list = [];
          groups.set(key, list);
        }
        list.push(i);
      }
      for (const [key, list] of groups) {
        const [r, a, hollow] = key.split('|');
        this.buckets.push({ r: Number(r), alpha: ALPHA_STEPS[Number(a)], hollow: hollow === '1', idx: Uint32Array.from(list) });
      }
      for (let k = 0; k < layout.count; k += 1) this.sortedDist[k] = layout.dist[layout.byDist[k]];
    }
    this.coreSize = 0; // the core geometry is asked again at the new size
    this.nodesKey = '';
    this.buildNodes();
  }

  /** The globe does not depend on the box: it is laid out once per field and only its radius follows the size. */
  private layoutGlobe(): void {
    const radii = globeRadii(this.geo, this.width);
    this.restR = radii.rest;
    this.gatheredR = radii.gathered;
    const bodyKey = Math.round(radii.rest * this.dpr);
    if (bodyKey !== this.bodyFor) {
      this.bodyFor = bodyKey;
      this.body = this.makeBody(radii.rest);
    }
    if (!this.shade) this.shade = this.makeShade();
    if (this.globe && this.globeFor === this.field) return;
    this.globeFor = this.field;
    const globe = this.field && this.field.length > 0 ? layoutGlobe(this.field) : null;
    this.globe = globe;
    this.groups = [];
    const count = globe ? globe.count : 0;
    this.gx = new Float32Array(count);
    this.gy = new Float32Array(count);
    this.depth = new Uint8Array(count);
    if (!globe) return;
    const lists = new Map<string, number[]>();
    for (let i = 0; i < count; i += 1) {
      const key = `${globe.r[i]}|${globe.hollow[i]}`;
      let list = lists.get(key);
      if (!list) {
        list = [];
        lists.set(key, list);
      }
      list.push(i);
    }
    for (const [key, list] of lists) {
      const [r, hollow] = key.split('|');
      this.groups.push({ r: Number(r), hollow: hollow === '1', idx: Uint32Array.from(list) });
    }
  }

  setScene(scene: FieldScene, now: number): void {
    const prev = this.scene;
    this.scene = scene;
    let keepLeaving = false;
    if (scene.status !== prev.status) {
      if (scene.status === 'parsing') this.parseAt = now;
      if (scene.status === 'ranking') {
        this.rankAt = now;
        this.spin = 0;
      }
      if (scene.status === 'resolved') {
        // Props may arrive in any order: resolved without a ranking phase shows the nodes already gathered.
        if (prev.status !== 'ranking') this.rankAt = now - ARRIVE_MS - FOUND_STAGGER_MS;
        this.resolveAt = now;
      }
      // An error (or a cancel) in the middle of ranking: the candidates travel back, they do not vanish.
      if ((scene.status === 'error' || scene.status === 'idle') && prev.status === 'ranking' && this.nodes.length > 0) {
        this.leaveAt = now;
        keepLeaving = true;
      } else if (scene.status !== 'error' && scene.status !== 'idle') {
        this.leaveAt = 0;
      }
    } else if (this.leaveAt > 0) {
      keepLeaving = true;
    }

    if (scene.focusId !== prev.focusId) {
      // The node attention just left keeps its label for a moment.
      if (this.focus) {
        for (let k = TRAIL - 1; k > 0; k -= 1) {
          this.trail[k] = this.trail[k - 1];
          this.trailAt[k] = this.trailAt[k - 1];
        }
        this.trail[0] = this.focus;
        this.trailAt[0] = now;
      }
      this.focusAt = now;
    }
    if (!keepLeaving) this.buildNodes();
    this.focus = scene.focusId ? (this.byId.get(scene.focusId) ?? null) : null;
    if (scene.status !== 'ranking') this.trail.fill(null);

    const winnersKey = scene.winners.join('\u0000');
    if (winnersKey !== this.winnersKey && !keepLeaving) {
      this.winnersKey = winnersKey;
      if (scene.status === 'resolved' && prev.status === 'resolved') this.resolveAt = now;
      this.readWinners();
    }
  }

  private readWinners(): void {
    for (const node of this.nodes) {
      node.order = -1;
      node.back = false;
    }
    this.scene.winners.forEach((id, i) => {
      const node = this.byId.get(id);
      if (node && node.order < 0) node.order = i;
    });
  }

  private buildNodes(): void {
    const list = this.scene.nodes;
    let key = `${this.level}:${this.width}x${this.height}:${this.reserve}:${this.isCand.length}:`;
    for (const c of list) key += `${c.id}\u0000`;
    if (key === this.nodesKey) return;
    this.nodesKey = key;
    this.leaveAt = 0;
    this.isCand.fill(0);
    this.byId.clear();
    this.trail.fill(null);
    this.focus = null;
    const layout = this.layout;
    const globe = this.globe;
    const pad = this.level >= 3 ? TAG_PAD * 2 : 0;
    const { cx, cy } = this.geo;
    this.ctx.font = LABEL_FONT;
    // From level 2 consecutive candidates sit far apart on the orbit; level 1 keeps them side by side.
    const stride = this.level >= 2 ? orbitStride(list.length) : 1;
    this.avatarR = this.level >= 3 ? avatarRadius(list.length, this.geo.rx, this.geo.ry) : 0;
    this.focusR = this.level >= 3 ? GLOBE_FOCUS_R : FOCUS_R;
    this.winnerR = Math.max(WINNER_R, this.avatarR);
    const faces = this.level >= 3 ? assignFaces(list) : null;
    const stagger = this.level >= 3 && list.length > 1 ? FOUND_STAGGER_MS / (list.length - 1) : 0;
    this.nodes = list.map((c, i) => {
      const fi = layout ? (layout.index.get(c.id) ?? -1) : globe ? (globe.index.get(c.id) ?? -1) : -1;
      if (fi >= 0) this.isCand[fi] = 1;
      const handle = `@${c.handle}`;
      const node: NodeState = {
        id: c.id,
        index: i,
        handle,
        labelW: this.ctx.measureText(handle).width + pad,
        fi,
        // On the globe a dot's place turns with it: sx, sy and the rest look are read again in every frame.
        sx: fi >= 0 && layout ? layout.x[fi] : cx,
        sy: fi >= 0 && layout ? layout.y[fi] : cy,
        restR: fi >= 0 ? (layout ? layout.r[fi] : globe ? globe.r[fi] : 0) : 0,
        restAlpha: fi >= 0 && layout ? layout.alpha[fi] : 0,
        nodeR: nodeRadius(c.followers),
        slot: list.length > 0 ? ((i * stride) % list.length) / list.length : 0,
        x: cx,
        y: cy,
        order: -1,
        back: false,
        sprite: this.makeSprite(c, faces ? faces[i] : -1),
        face: faces ? faces[i] : -1,
        delay: i * stagger,
        k: 0,
      };
      if (!this.byId.has(c.id)) this.byId.set(c.id, node);
      return node;
    });
    this.winnersKey = this.scene.winners.join('\u0000');
    this.readWinners();
    this.focus = this.scene.focusId ? (this.byId.get(this.scene.focusId) ?? null) : null;
  }

  /** The faces have arrived: the circles of the candidates on screen are made again. */
  private remakeSprites(): void {
    for (const node of this.nodes) {
      const c = this.scene.nodes[node.index];
      if (c && node.face >= 0) node.sprite = this.makeSprite(c, node.face);
    }
  }

  /** The ball: dark, lit from the upper left, with a thin lit edge and a soft highlight. Neutral greys only. */
  private makeBody(radius: number): HTMLCanvasElement | null {
    try {
      const px = Math.max(8, Math.round(radius * 2 * Math.max(1, this.dpr)));
      const el = document.createElement('canvas');
      el.width = px;
      el.height = px;
      const g = el.getContext('2d');
      if (!g) return null;
      const c = px / 2;
      g.beginPath();
      g.arc(c, c, c, 0, TAU);
      g.clip();
      const light = g.createRadialGradient(c - 0.36 * c, c - 0.42 * c, c * 0.05, c, c, c * 1.16);
      light.addColorStop(0, '#3c3c42');
      light.addColorStop(0.3, '#242428');
      light.addColorStop(0.66, '#141416');
      light.addColorStop(1, '#060607');
      g.fillStyle = light;
      g.fillRect(0, 0, px, px);
      const gloss = g.createRadialGradient(c - 0.4 * c, c - 0.46 * c, 0, c - 0.4 * c, c - 0.46 * c, c * 0.46);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = gloss;
      g.fillRect(0, 0, px, px);
      const edge = g.createLinearGradient(0, 0, px, px);
      edge.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
      edge.addColorStop(0.5, 'rgba(255, 255, 255, 0.07)');
      edge.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
      const line = Math.max(1, px / 240);
      g.strokeStyle = edge;
      g.lineWidth = line;
      g.beginPath();
      g.arc(c, c, c - line / 2, 0, TAU);
      g.stroke();
      return el;
    } catch {
      return null;
    }
  }

  /** The shadow the ball casts on the page under it: one soft black ellipse. */
  private makeShade(): HTMLCanvasElement | null {
    try {
      const el = document.createElement('canvas');
      el.width = 256;
      el.height = 64;
      const g = el.getContext('2d');
      if (!g) return null;
      g.translate(128, 32);
      g.scale(1, 0.25);
      const soft = g.createRadialGradient(0, 0, 0, 0, 0, 128);
      soft.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
      soft.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
      soft.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = soft;
      g.beginPath();
      g.arc(0, 0, 128, 0, TAU);
      g.fill();
      return el;
    } catch {
      return null;
    }
  }

  /**
   * Half of the ring. At rest it lies in the plane of the globe's equator, so it is an ellipse that
   * leans with the globe: the far half goes behind the ball and the near half in front of it. As
   * the candidates gather it opens into their orbit.
   */
  private strokeRing(near: boolean): void {
    const ctx = this.ctx;
    const { cx, cy, rx, ry } = this.geo;
    const k = this.gather;
    const reach = this.restR + RING_GAP + RING_OUT;
    const st = Math.sin(GLOBE_TILT);
    const cl = Math.cos(GLOBE_LEAN);
    const sl = Math.sin(GLOBE_LEAN);
    const from = near ? 0 : Math.PI;
    ctx.beginPath();
    for (let i = 0; i <= RING_SEGMENTS; i += 1) {
      const phi = from + (i / RING_SEGMENTS) * Math.PI;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const tx = cx + reach * (cl * c + st * sl * s);
      const ty = cy - reach * (sl * c - st * cl * s);
      const x = tx + (cx + rx * c - tx) * k;
      const y = ty + (cy + ry * s - ty) * k;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  /** Called by the owner when the canvas goes away. */
  dispose(): void {
    this.offFaces?.();
    this.offFaces = null;
  }

  /**
   * The bitmap of a candidate's circle, prepared when the candidates arrive, never during a
   * transition: the monogram, or (level 3 trial, `face` >= 0) a face from the atlas.
   */
  private makeSprite(c: CreatorCard, face: number): HTMLCanvasElement | null {
    try {
      const m = monogram(c.id, c.name);
      const px = Math.round(SPRITE_R * 2 * Math.max(1, this.dpr));
      const el = document.createElement('canvas');
      el.width = px;
      el.height = px;
      const g = el.getContext('2d');
      if (!g) return null;
      const atlas = face >= 0 ? facesAtlas() : null;
      if (atlas) {
        g.save();
        g.beginPath();
        g.arc(px / 2, px / 2, px / 2, 0, TAU);
        g.clip();
        g.drawImage(atlas, (face % FACE_COLS) * FACE_CELL, Math.floor(face / FACE_COLS) * FACE_CELL, FACE_CELL, FACE_CELL, 0, 0, px, px);
        g.restore();
        // A hairline, so a dark picture still reads as a circle on black.
        const line = Math.max(1, px / 36);
        g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        g.lineWidth = line;
        g.beginPath();
        g.arc(px / 2, px / 2, px / 2 - line / 2, 0, TAU);
        g.stroke();
        return el;
      }
      g.fillStyle = m.fill;
      g.beginPath();
      g.arc(px / 2, px / 2, px / 2, 0, TAU);
      g.fill();
      g.fillStyle = m.text;
      g.font = `600 ${Math.round(px * 0.38)}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(m.initials, px / 2, px / 2 + px * 0.03);
      return el;
    } catch {
      return null;
    }
  }

  /** Where a winner node is, in CSS px inside the canvas. Computed, not read back from the last frame. */
  originOf(id: string): { x: number; y: number; size: number } | null {
    const node = this.byId.get(id);
    if (!node || this.width <= 0) return null;
    const a = orbitAngleAt(this.orbit, node.slot + this.spin);
    return { x: this.geo.cx + Math.cos(a) * this.geo.rx, y: this.geo.cy + Math.sin(a) * this.geo.ry, size: this.winnerR * 2 };
  }

  /** True when nothing will change any more until the scene does: the loop may stop. */
  settled(now: number): boolean {
    return this.scene.status === 'resolved' && now - this.resolveAt > 2_000;
  }

  frame(now: number): void {
    const ctx = this.ctx;
    const { width, height, scene, layout, geo } = this;
    if (width <= 0 || height <= 0) return;
    const dt = this.last === 0 ? 16 : Math.min(100, Math.max(0, now - this.last));
    this.last = now;

    const leaving = this.leaveAt > 0;
    const kLeave = leaving ? easeStage((now - this.leaveAt) / LEAVE_MS) : 0;
    const active = ((scene.status === 'ranking' || scene.status === 'resolved') && this.nodes.length > 0) || leaving;
    const dimTarget = active && !leaving ? 1 : scene.status === 'parsing' ? 0.25 : 0;
    const speedTarget = scene.status === 'idle' || scene.status === 'error' ? 1 : scene.status === 'parsing' ? 0.5 : 0.3;
    const ease = 1 - Math.exp(-dt / 130);
    this.dim += (dimTarget - this.dim) * ease;
    this.speed += (speedTarget - this.speed) * ease;
    this.drift += dt * this.speed;
    if (scene.status === 'ranking') this.spin += dt * ORBIT_SPIN;
    const globeLevel = this.level >= 3;
    if (globeLevel) this.stepGlobe(now, dt, active && !leaving, ease);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (globeLevel) this.paintGlobe(active);
    const cx = geo.cx;
    const cy = geo.cy;
    const t1 = this.drift * DRIFT_W1;
    const t2 = this.drift * DRIFT_W2;

    // 1. The field: one path per bucket.
    if (layout) {
      const { x, y, phase, keep } = layout;
      const half = this.step >= 3;
      ctx.fillStyle = this.colors.quiet;
      ctx.strokeStyle = this.colors.quiet;
      ctx.lineWidth = 1;
      for (let b = 0; b < this.buckets.length; b += 1) {
        const bucket = this.buckets[b];
        const r = bucket.r;
        const idx = bucket.idx;
        ctx.globalAlpha = bucket.alpha + (DIM_ALPHA - bucket.alpha) * this.dim;
        ctx.beginPath();
        for (let k = 0; k < idx.length; k += 1) {
          const i = idx[k];
          if (active && this.isCand[i] === 1) continue;
          if (half && keep[i] === 0) continue;
          const px = x[i] + DRIFT_PX * Math.sin(t1 + phase[i]);
          const py = y[i] + DRIFT_PX * Math.cos(t2 + phase[i] * 1.7);
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, TAU);
        }
        if (bucket.hollow) ctx.stroke();
        else ctx.fill();
      }

      // 2. Parsing: a faint pulse travels outward from the core. Nothing is highlighted: nothing is known yet.
      if (scene.status === 'parsing') {
        const p = ((now - this.parseAt) % PULSE_MS) / PULSE_MS;
        const radius = p * this.maxDist;
        const from = this.lowerBound(radius - PULSE_BAND);
        const to = this.lowerBound(radius + PULSE_BAND);
        if (to > from) {
          ctx.globalAlpha = 0.45 * (1 - p);
          ctx.fillStyle = this.colors.bright;
          ctx.beginPath();
          for (let k = from; k < to; k += 1) {
            const i = layout.byDist[k];
            if (half && keep[i] === 0) continue;
            const px = x[i] + DRIFT_PX * Math.sin(t1 + phase[i]);
            const py = y[i] + DRIFT_PX * Math.cos(t2 + phase[i] * 1.7);
            const r = layout.r[i];
            ctx.moveTo(px + r, py);
            ctx.arc(px, py, r, 0, TAU);
          }
          ctx.fill();
        }
      }
    }

    // 3. The drawn core (level 2). Neutral; never the accent. On level 3 the globe is the centre.
    if (this.level === 2) this.paintCore(now, dt);

    if (!active) {
      if (globeLevel) this.paintLens();
      ctx.globalAlpha = 1;
      return;
    }

    // 4. Candidates: from their dots to the orbit; the ones not chosen go back after resolve, all of them after an error.
    const rx = geo.rx;
    const ry = geo.ry;
    const clear = globeLevel ? this.globeR + 8 : this.level >= 2 ? geo.coreD / 2 + 8 : 40;
    // What a candidate looks like once it is an ordinary dot again.
    const restDim = globeLevel ? 1 - 0.45 * this.dim : 1;
    const kIn = easeStage((now - this.rankAt) / ARRIVE_MS);
    const resolved = scene.status === 'resolved' && !leaving;
    const kOut = resolved ? easeStage((now - this.resolveAt) / ARRIVE_MS) : 0;
    const winnerCount = scene.winners.length;
    const focus = resolved || leaving ? null : this.focus;

    for (let n = 0; n < this.nodes.length; n += 1) {
      const node = this.nodes[n];
      if (globeLevel && node.fi >= 0) {
        // Its dot turns with the globe: it leaves from, and goes back to, where that dot is now.
        const level = this.depth[node.fi] & 7;
        node.sx = this.gx[node.fi];
        node.sy = this.gy[node.fi];
        node.restR = (this.globe ? this.globe.r[node.fi] : 0) * DEPTH_SCALE[level];
        node.restAlpha = DEPTH_ALPHA[level] * QUIET_AS_BRIGHT;
      }
      // Level 3: each candidate leaves in its turn. Levels 1 and 2: all together.
      const kin = globeLevel ? easeStage((now - this.rankAt - node.delay) / FOUND_FLIGHT_MS) : kIn;
      node.k = kin;
      const a = orbitAngleAt(this.orbit, node.slot + this.spin);
      const ox = cx + Math.cos(a) * rx;
      const oy = cy + Math.sin(a) * ry;
      if (leaving) {
        const hx = node.sx + (ox - node.sx) * kin;
        const hy = node.sy + (oy - node.sy) * kin;
        node.x = hx + (node.sx - hx) * kLeave;
        node.y = hy + (node.sy - hy) * kLeave;
      } else if (resolved && node.order < 0) {
        node.x = ox + (node.sx - ox) * kOut;
        node.y = oy + (node.sy - oy) * kOut;
        if (kOut >= 1 && !node.back) {
          node.back = true;
          if (node.fi >= 0) this.isCand[node.fi] = 0; // an ordinary dot again
        }
      } else {
        node.x = node.sx + (ox - node.sx) * kin;
        node.y = node.sy + (oy - node.sy) * kin;
      }
    }

    // Links: thin, neutral, "under consideration". Dropped on the second degrade step.
    if (this.step < 2) {
      ctx.strokeStyle = this.colors.bright;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.25 * kIn * (1 - kOut) * (1 - kLeave);
      ctx.beginPath();
      for (let n = 0; n < this.nodes.length; n += 1) {
        const node = this.nodes[n];
        if (node === focus || (resolved && node.order >= 0)) continue;
        this.link(cx, cy, node.x, node.y, clear);
      }
      ctx.stroke();
      if (focus) {
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = this.level >= 2 ? 1.5 : 1;
        ctx.beginPath();
        this.link(cx, cy, focus.x, focus.y, clear);
        ctx.stroke();
        // Attention arrives: a bright packet runs from the core to the node it now rests on.
        // (On level 3 the lens itself travels to the node.)
        if (this.level === 2) {
          const p = (now - this.focusAt) / TRAVEL_MS;
          if (p < 1) this.packet(cx, cy, focus.x, focus.y, clear, easeStage(p));
        }
      }
      // The node attention just left: its link settles back from bright to thin.
      const left = this.level >= 2 && !resolved && !leaving ? this.trail[0] : null;
      if (left && left !== focus) {
        const k = (now - this.trailAt[0]) / LEAVE_MS;
        if (k < 1) {
          ctx.globalAlpha = 0.25 * (1 - k);
          ctx.strokeStyle = this.colors.bright;
          ctx.lineWidth = 1;
          ctx.beginPath();
          this.link(cx, cy, left.x, left.y, clear);
          ctx.stroke();
        }
      }
    }

    // Plain candidate nodes, bright. On level 3 each is its monogram: a small circle, found on the
    // globe and brought to the ring.
    const avatarR = this.avatarR;
    const winnerR = this.winnerR;
    ctx.fillStyle = this.colors.bright;
    for (let n = 0; n < this.nodes.length; n += 1) {
      const node = this.nodes[n];
      if (node === focus || node.back) continue;
      // Once the result is in, a winner is never a plain dot: it is drawn with the winners below.
      const isWinner = resolved && node.order >= 0;
      if (isWinner) continue;
      const full = avatarR > 0 ? avatarR : node.nodeR;
      let r = node.restR + (full - node.restR) * node.k;
      let alpha = 1;
      if (leaving) {
        r += (node.restR - r) * kLeave;
        alpha = node.fi >= 0 ? 1 + (node.restAlpha * restDim - 1) * kLeave : 1 - kLeave;
      } else if (resolved) {
        r = full + (node.restR - full) * kOut;
        const rest = globeLevel ? node.restAlpha * restDim : DIM_ALPHA;
        alpha = node.fi >= 0 ? 1 + (rest - 1) * kOut : 1 - kOut; // not a dot of the field: it leaves
      }
      if (r <= 0 || alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      if (avatarR > 0 && node.sprite && r >= 4) {
        ctx.drawImage(node.sprite, node.x - r, node.y - r, r * 2, r * 2);
        continue;
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, TAU);
      ctx.fill();
    }

    // The lens: over the dots and the plain nodes, under the candidate it rests on and under every tag.
    if (globeLevel) this.paintLens();

    this.rectCount = 0;
    this.discCount = 0;
    const labels = geo.labels;
    if (labels) {
      ctx.font = LABEL_FONT;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
    }

    // The candidate under attention: monogram, white ring, handle. Never the accent.
    if (focus) {
      const g = easeStage((now - this.focusAt) / 150);
      const from = avatarR > 0 ? avatarR : focus.nodeR;
      const r = from + (this.focusR - from) * g;
      ctx.globalAlpha = 1;
      this.disc(focus, r);
      // Level 3: the lens is the ring round the candidate under attention.
      const reach = globeLevel ? LENS_NODE_R : this.focusR + 3;
      if (!globeLevel) {
        ctx.strokeStyle = this.colors.bright;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(focus.x, focus.y, r + 3, 0, TAU);
        ctx.stroke();
      }
      if (labels && this.placeLabel(focus, reach, true)) this.drawLabel(focus, 1);
      this.keepClear(focus.index, focus.x, focus.y, reach);

      // The few candidates attention visited just before keep their handle, so several are named at once.
      if (labels && this.level >= 2) {
        for (let k = 0; k < TRAIL; k += 1) {
          const node = this.trail[k];
          if (!node || node === focus) continue;
          const age = now - this.trailAt[k];
          if (age > TRAIL_MS) {
            this.trail[k] = null;
            continue;
          }
          if (!this.placeLabel(node, (avatarR > 0 ? avatarR : node.nodeR) + 2, false)) {
            this.trail[k] = null; // it would overlap: it goes, and does not come back
            continue;
          }
          // Legible while it is there (never under 0.6), then a short fade out.
          const fade = age > TRAIL_MS - 300 ? (TRAIL_MS - age) / 300 : 1;
          this.drawLabel(node, 0.72 * fade);
        }
      }
    }

    // Winners: the first and only accent. They lock in order and are gone once handed off.
    if (resolved && !scene.handedOff) {
      const strong = this.level >= 2;
      for (let n = 0; n < this.nodes.length; n += 1) {
        const node = this.nodes[n];
        if (node.order < 0) continue;
        const since = now - (this.resolveAt + lockDelay(node.order, winnerCount));
        if (resolvedRole(node.order, winnerCount, now - this.resolveAt) === 'chosen') {
          // Chosen, not yet locked: already its monogram, with a neutral ring and link. The accent comes with the lock.
          const g = easeStage((now - this.resolveAt) / 150);
          const from = avatarR > 0 ? avatarR : node.nodeR;
          const rc = from + (winnerR - from) * g;
          ctx.strokeStyle = this.colors.bright;
          if (this.step < 2) {
            ctx.globalAlpha = 0.4;
            ctx.lineWidth = 1;
            ctx.beginPath();
            this.link(cx, cy, node.x, node.y, clear);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          this.disc(node, rc);
          ctx.globalAlpha = 0.8;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(node.x, node.y, rc + 3, 0, TAU);
          ctx.stroke();
          continue;
        }
        const bump = since < LOCK_PULSE_MS ? Math.sin((since / LOCK_PULSE_MS) * Math.PI) * 0.35 : 0;
        const r = winnerR * (1 + bump);
        if (this.step < 2) {
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = this.colors.match;
          ctx.lineWidth = strong ? 2 : 1.5;
          ctx.beginPath();
          this.link(cx, cy, node.x, node.y, clear);
          ctx.stroke();
        }
        if (strong && since < RIPPLE_MS) {
          // The lock: one accent ring opens from the node and is gone.
          const e = since / RIPPLE_MS;
          ctx.globalAlpha = 1 - e;
          ctx.strokeStyle = this.colors.match;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(node.x, node.y, winnerR + 4 + 26 * easeStage(e), 0, TAU);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        this.disc(node, r);
        ctx.strokeStyle = this.colors.match;
        ctx.lineWidth = strong ? 2.5 : 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 3, 0, TAU);
        ctx.stroke();
      }
      if (strong && labels) {
        for (let n = 0; n < this.nodes.length; n += 1) {
          const node = this.nodes[n];
          if (node.order >= 0) this.keepClear(node.index, node.x, node.y, winnerR + 3);
        }
        // Their handles, in winner order, as many as fit without touching each other or a winner.
        for (let i = 0; i < winnerCount && this.rectCount < MAX_LABELS; i += 1) {
          const node = this.byId.get(scene.winners[i]);
          if (!node || node.order !== i) continue;
          const since = now - (this.resolveAt + lockDelay(i, winnerCount));
          if (since < 0) continue;
          if (this.placeLabel(node, winnerR + 3, false)) this.drawLabel(node, Math.min(1, since / 150), true);
        }
      }
    }

    if (leaving && kLeave >= 1) {
      // Back in the field: the dots are ordinary dots again.
      this.leaveAt = 0;
      this.nodesKey = '';
      this.buildNodes();
    }
    ctx.globalAlpha = 1;
  }

  /** The thinking core from the library's geometry, in our neutrals, at the core's place. */
  private paintCore(now: number, dt: number): void {
    const status = this.scene.status;
    const mode: CoreMode = status === 'parsing' ? 'searching' : status === 'ranking' || status === 'resolved' ? 'connecting' : 'still';
    const size = this.geo.coreD;
    const moving = status === 'parsing' || status === 'ranking';
    if (mode !== this.coreMode || size !== this.coreSize) {
      if (mode !== this.coreMode && this.coreFrame && size === this.coreSize) {
        this.corePrev = this.coreFrame;
        this.coreSwapAt = now;
      } else {
        this.corePrev = null;
      }
      this.coreMode = mode;
      this.coreSize = size;
      this.coreFrame = null;
    }
    const preset = this.presets[mode];
    if (moving) this.coreT += (dt / 1000) * preset.speed;
    // Still when idle, frozen when resolved: the geometry is asked again only while it moves.
    if (moving || !this.coreFrame) this.coreFrame = MODE_FRAMES[preset.mode](size, this.coreT, preset.opts);

    const ox = this.geo.cx - size / 2;
    const oy = this.geo.cy - size / 2;
    const gain = mode === 'still' ? 0.8 : 1;
    // The core sits on black: the few field dots that lie behind it do not show through.
    this.ctx.globalAlpha = 1;
    this.ctx.fillStyle = '#000';
    this.ctx.beginPath();
    this.ctx.arc(this.geo.cx, this.geo.cy, size / 2 + 4, 0, TAU);
    this.ctx.fill();
    const k = this.corePrev ? Math.min(1, (now - this.coreSwapAt) / CORE_FADE_MS) : 1;
    if (this.corePrev && k < 1) this.paintOrb(this.corePrev, ox, oy, 1 - k);
    else this.corePrev = null;
    this.paintOrb(this.coreFrame, ox, oy, k * gain);
  }

  private paintOrb(frame: OrbFrame, ox: number, oy: number, gain: number): void {
    const ctx = this.ctx;
    ctx.strokeStyle = this.colors.bright;
    ctx.fillStyle = this.colors.bright;
    const lines = frame.lines;
    for (let i = 0; i < lines.length; i += 1) {
      const l = lines[i];
      const alpha = (1 - l.white) * (l.a === undefined ? 1 : l.a) * gain;
      if (alpha <= 0.02) continue;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      ctx.lineWidth = Math.max(0.75, l.w);
      ctx.beginPath();
      ctx.moveTo(ox + l.x1, oy + l.y1);
      ctx.lineTo(ox + l.x2, oy + l.y2);
      ctx.stroke();
    }
    // Dots arrive far to near; neighbours share a brightness, so each run of one level is one path.
    const dots = frame.dots;
    let level = -1;
    let open = false;
    for (let i = 0; i < dots.length; i += 1) {
      const d = dots[i];
      const alpha = (1 - d.white) * (d.a === undefined ? 1 : d.a);
      const q = Math.min(CORE_ALPHA_STEPS, Math.max(1, Math.round(alpha * CORE_ALPHA_STEPS)));
      if (q !== level) {
        if (open) ctx.fill();
        level = q;
        ctx.globalAlpha = (q / CORE_ALPHA_STEPS) * gain;
        ctx.beginPath();
        open = true;
      }
      const r = Math.max(0.9, d.r * CORE_DOT_SCALE);
      const x = ox + d.x;
      const y = oy + d.y;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
    if (open) ctx.fill();
  }

  /**
   * Finds the place of a node's handle and reserves it: outward from the core, beyond the node, so a
   * handle lies outside the orbit and never over another candidate. False when it would leave the
   * stage, touch a handle already placed in this frame or cover a disc (unless `force`, which only
   * the focused node uses and which is always placed first).
   */
  private placeLabel(node: NodeState, r: number, force: boolean): boolean {
    if (this.rectCount >= MAX_LABELS) return false;
    const geo = this.geo;
    const h = this.labelH;
    const w = node.labelW;
    const dx = node.x - geo.cx;
    const dy = node.y - geo.cy;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;
    const ax = node.x + nx * (r + 10);
    const mid = node.y + ny * (r + 10) + ny * (h / 2 + 2);
    let x = nx > 0.35 ? ax : nx < -0.35 ? ax - w : ax - w / 2;
    const y = mid - h / 2;
    if (force) x = Math.min(this.width - 4 - w, Math.max(4, x));
    if (!force) {
      if (x < 4 || x + w > this.width - 4 || y < 2 || y + h > geo.stageH - 2) return false;
      const rects = this.rects;
      for (let k = 0; k < this.rectCount; k += 1) {
        const o = k * 4;
        if (
          x < rects[o] + rects[o + 2] + LABEL_GAP &&
          x + w + LABEL_GAP > rects[o] &&
          y < rects[o + 1] + rects[o + 3] + LABEL_GAP &&
          y + h + LABEL_GAP > rects[o + 1]
        ) {
          return false;
        }
      }
      const discs = this.discs;
      for (let k = 0; k < this.discCount; k += 1) {
        const o = k * 3;
        if (this.discOwner[k] === node.index) continue; // its own disc: the handle starts beside it
        const reach = discs[o + 2] + 4;
        if (x < discs[o] + reach && x + w > discs[o] - reach && y < discs[o + 1] + reach && y + h > discs[o + 1] - reach) return false;
      }
    }
    this.labelX = x;
    this.labelY = mid;
    const o = this.rectCount * 4;
    this.rects[o] = x;
    this.rects[o + 1] = y;
    this.rects[o + 2] = w;
    this.rects[o + 3] = h;
    this.rectCount += 1;
    return true;
  }

  /** Remembers a large disc (the focused node, a winner) so no other node's handle is put over it. */
  private keepClear(owner: number, x: number, y: number, r: number): void {
    if (this.discCount >= MAX_DISCS) return;
    this.discOwner[this.discCount] = owner;
    const o = this.discCount * 3;
    this.discs[o] = x;
    this.discs[o + 1] = y;
    this.discs[o + 2] = r;
    this.discCount += 1;
  }

  /** Draws the handle at the place `placeLabel` just found. On level 3 it is a tag: a black plate with a hairline, the accent for a winner. */
  private drawLabel(node: NodeState, alpha: number, chosen = false): void {
    const ctx = this.ctx;
    if (this.level >= 3) {
      const x = this.labelX;
      const y = this.labelY - TAG_H / 2;
      ctx.globalAlpha = 0.9 * alpha;
      ctx.fillStyle = '#000';
      this.tagPath(x, y, node.labelW, TAG_H);
      ctx.fill();
      ctx.globalAlpha = (chosen ? 1 : 0.34) * alpha;
      ctx.strokeStyle = chosen ? this.colors.match : this.colors.bright;
      ctx.lineWidth = chosen ? 1.5 : 1;
      this.tagPath(x + 0.5, y + 0.5, node.labelW - 1, TAG_H - 1);
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.colors.bright;
      ctx.fillText(node.handle, x + TAG_PAD, this.labelY + 1);
      return;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.colors.bright;
    ctx.fillText(node.handle, this.labelX, this.labelY);
  }

  private tagPath(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx;
    const radius = Math.min(this.colors.tagRadius ?? 0, h / 2);
    ctx.beginPath();
    if (radius > 0 && typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, radius);
    else ctx.rect(x, y, w, h);
  }

  /** Level 3 dynamics: the spin, the globe's size, and where the lens is heading. */
  private stepGlobe(now: number, dt: number, gathered: boolean, ease: number): void {
    const status = this.scene.status;
    const { cx, cy } = this.geo;
    // The globe turns faster while the brief is read and almost rests while candidates are compared.
    const turnTarget = status === 'parsing' ? 2.4 : status === 'ranking' ? 0.4 : status === 'resolved' ? 0.25 : 1;
    this.turn += (turnTarget - this.turn) * ease;
    this.rot += dt * SPIN_W * this.turn;
    this.gather += ((gathered ? 1 : 0) - this.gather) * ease;
    const R = this.restR + (this.gatheredR - this.restR) * this.gather;
    this.globeR = R;

    const roam = Math.min(78, Math.max(28, R * 0.42));
    const focus = status === 'ranking' && this.leaveAt === 0 ? this.focus : null;
    let tx = cx;
    let ty = cy;
    let tr = roam;
    let ta = 1;
    let tau = 260;
    if (status === 'resolved') {
      // The result is in: attention ends, the lens goes.
      tx = this.lensX;
      ty = this.lensY;
      tr = this.lensR;
      ta = 0;
    } else if (focus) {
      tx = focus.x;
      ty = focus.y;
      tr = LENS_NODE_R;
      tau = 55;
    } else if (status === 'ranking' && this.nodes.length > 0 && now - this.rankAt < ARRIVE_MS) {
      // The find: for a moment the whole face is under the lens, and the candidates leave from under it.
      tr = R + 8;
      tau = 90;
    } else if (status === 'parsing') {
      // The search: a steady sweep over the whole face. It never dwells on a dot: nothing is known yet.
      const a = ((now - this.parseAt) / SWEEP_MS) * TAU - Math.PI / 2;
      const reach = R * (0.44 + 0.2 * Math.sin(a * 1.7));
      tx = cx + Math.cos(a) * reach;
      ty = cy + Math.sin(a) * reach;
      tau = 110;
    } else if ((status === 'idle' || status === 'error') && this.pointerOn && this.pointerY < this.geo.stageH) {
      // At rest the lens answers the pointer.
      tx = this.pointerX;
      ty = this.pointerY;
      tau = 80;
    } else {
      const a = this.drift * 0.00042;
      tx = cx + R * (0.46 * Math.sin(a) + 0.14 * Math.sin(a * 2.7 + 1));
      ty = cy + R * (0.4 * Math.cos(a * 0.83 + 0.4) + 0.12 * Math.sin(a * 2.1));
    }
    // The lens stays whole inside the Field: its rim never meets the edge of the canvas.
    const pad = tr + 6;
    if (this.width > pad * 2) tx = Math.min(this.width - pad, Math.max(pad, tx));
    if (this.geo.stageH > pad * 2) ty = Math.min(this.geo.stageH - pad, Math.max(pad, ty));
    if (!this.lensSet) {
      this.lensSet = true;
      this.lensX = tx;
      this.lensY = ty;
      this.lensR = tr;
      this.lensA = 0;
    }
    const k = 1 - Math.exp(-dt / tau);
    this.lensX += (tx - this.lensX) * k;
    this.lensY += (ty - this.lensY) * k;
    this.lensR += (tr - this.lensR) * (1 - Math.exp(-dt / 120));
    this.lensA += (ta - this.lensA) * (1 - Math.exp(-dt / 140));
  }

  /**
   * Level 3: the ring, then every profile as a dot on the sphere, far side first. The dots under the
   * lens are left out here and drawn enlarged, spread from the lens centre.
   */
  private paintGlobe(active: boolean): void {
    const ctx = this.ctx;
    const { cx, cy } = this.geo;
    const R = this.globeR;

    // Under everything: the shadow the ball casts, then the far half of the ring.
    if (this.shade) {
      ctx.globalAlpha = 1 - 0.5 * this.gather;
      ctx.drawImage(this.shade, cx - R * 0.86, cy + R * 0.94, R * 1.72, R * 0.3);
    }
    ctx.strokeStyle = this.colors.bright;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.12 + 0.04 * this.gather;
    this.strokeRing(false);

    const globe = this.globe;
    this.lensCount = 0;
    if (!globe) {
      this.paintBody();
      ctx.globalAlpha = 0.22;
      this.strokeRing(true);
      return;
    }
    const { ux, uy, uz, keep } = globe;
    const { gx, gy, depth, isCand, lensIdx } = this;
    const m = globeMatrix(this.rot, this.matrix);
    const m0 = m[0];
    const m1 = m[1];
    const m2 = m[2];
    const m3 = m[3];
    const m4 = m[4];
    const m5 = m[5];
    const m6 = m[6];
    const m7 = m[7];
    const m8 = m[8];
    const lensOn = this.lensA > 0.02;
    const lx = this.lensX;
    const ly = this.lensY;
    const lr = this.lensR;
    const lr2 = lr * lr;
    const half = this.step >= 3;
    let lc = 0;
    for (let i = 0; i < globe.count; i += 1) {
      const x = ux[i];
      const y = uy[i];
      const z = uz[i];
      const dz = m6 * x + m7 * y + m8 * z;
      const reach = R * (1 + PERSPECTIVE * dz);
      const px = cx + (m0 * x + m1 * y + m2 * z) * reach;
      const py = cy - (m3 * x + m4 * y + m5 * z) * reach;
      gx[i] = px;
      gy[i] = py;
      const level = dz < -0.45 ? 0 : dz < -0.05 ? 1 : dz < 0.32 ? 2 : dz < 0.7 ? 3 : 4;
      // Bit 3: not drawn in the plain passes (a candidate away on the orbit, a dropped half, a dot under the lens).
      if ((active && isCand[i] === 1) || (half && keep[i] === 0)) {
        depth[i] = level | 8;
        continue;
      }
      if (lensOn && dz > 0 && lc < LENS_MAX) {
        const dx = px - lx;
        const dy = py - ly;
        if (dx * dx + dy * dy < lr2) {
          lensIdx[lc] = i;
          lc += 1;
          depth[i] = level | 8;
          continue;
        }
      }
      depth[i] = level;
    }
    this.lensCount = lc;

    const dimmed = 1 - 0.45 * this.dim;
    ctx.fillStyle = this.colors.quiet;
    ctx.strokeStyle = this.colors.quiet;
    ctx.lineWidth = 1;
    for (let level = 0; level < DEPTH_STEPS; level += 1) {
      // The far side is done: the ball goes over it, and the near side is drawn on the ball.
      if (level === FAR_STEPS) {
        this.paintBody();
        ctx.fillStyle = this.colors.quiet;
        ctx.strokeStyle = this.colors.quiet;
        ctx.lineWidth = 1;
      }
      ctx.globalAlpha = DEPTH_ALPHA[level] * dimmed;
      const scale = DEPTH_SCALE[level];
      for (let g = 0; g < this.groups.length; g += 1) {
        const group = this.groups[g];
        const r = group.r * scale;
        const idx = group.idx;
        ctx.beginPath();
        for (let k = 0; k < idx.length; k += 1) {
          const i = idx[k];
          if (depth[i] !== level) continue;
          ctx.moveTo(gx[i] + r, gy[i]);
          ctx.arc(gx[i], gy[i], r, 0, TAU);
        }
        if (group.hollow) ctx.stroke();
        else ctx.fill();
      }
    }

    if (lc > 0) this.paintLensDots(globe, lc);

    // The near half of the ring passes in front of the ball.
    ctx.strokeStyle = this.colors.bright;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.26 - 0.1 * this.gather;
    this.strokeRing(true);
  }

  private paintBody(): void {
    if (!this.body) return;
    const R = this.globeR;
    this.ctx.globalAlpha = BODY_ALPHA;
    this.ctx.drawImage(this.body, this.geo.cx - R, this.geo.cy - R, R * 2, R * 2);
  }

  /** Under the lens: larger and lighter towards its centre, in three steps so nothing pops at the rim. */
  private paintLensDots(globe: GlobeLayout, lc: number): void {
    const ctx = this.ctx;
    const { gx, gy, depth, lensIdx } = this;
    const { hollow } = globe;
    const lx = this.lensX;
    const ly = this.lensY;
    const lr = this.lensR;
    const a = this.lensA;
    const zoom = 1 + (LENS_ZOOM - 1) * a;
    ctx.fillStyle = this.colors.bright;
    ctx.strokeStyle = this.colors.bright;
    for (let band = 0; band < 3; band += 1) {
      const from = band === 0 ? 0.8 : band === 1 ? 0.5 : 0;
      const to = band === 0 ? 1.01 : band === 1 ? 0.8 : 0.5;
      ctx.globalAlpha = (band === 0 ? 0.58 : band === 1 ? 0.78 : 0.96) * (0.7 + 0.3 * a);
      for (let pass = 0; pass < 2; pass += 1) {
        if (pass === 1 && !globe.bothLanes) break;
        let any = false;
        ctx.beginPath();
        for (let k = 0; k < lc; k += 1) {
          const i = lensIdx[k];
          if (hollow[i] !== pass) continue;
          const dx = gx[i] - lx;
          const dy = gy[i] - ly;
          const d = Math.sqrt(dx * dx + dy * dy);
          const u = d / lr;
          if (u < from || u >= to) continue;
          const w = d > 0.001 ? (lensWarp(u, zoom) * lr) / d : 1;
          const px = lx + dx * w;
          const py = ly + dy * w;
          const r = globe.r[i] * DEPTH_SCALE[depth[i] & 7] * (1 + LENS_GROW * a * (1 - u * u));
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, TAU);
          any = true;
        }
        if (!any) continue;
        if (pass === 1) ctx.stroke();
        else ctx.fill();
      }
    }
  }

  /** The lens itself: a thin circle with the faintest glass in it. */
  private paintLens(): void {
    const a = this.lensA;
    if (a <= 0.02) return;
    const ctx = this.ctx;
    ctx.fillStyle = this.colors.bright;
    ctx.globalAlpha = 0.035 * a;
    ctx.beginPath();
    ctx.arc(this.lensX, this.lensY, this.lensR, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.62 * a;
    ctx.strokeStyle = this.colors.bright;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(this.lensX, this.lensY, this.lensR, 0, TAU);
    ctx.stroke();
  }

  private disc(node: NodeState, r: number): void {
    const ctx = this.ctx;
    if (node.sprite) {
      ctx.drawImage(node.sprite, node.x - r, node.y - r, r * 2, r * 2);
      return;
    }
    ctx.fillStyle = this.colors.bright;
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, TAU);
    ctx.fill();
  }

  /** A segment from the edge of the core's clear zone to a node. */
  private link(cx: number, cy: number, x: number, y: number, clear: number): void {
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy);
    if (d <= clear + 4) return;
    this.ctx.moveTo(cx + (dx / d) * clear, cy + (dy / d) * clear);
    this.ctx.lineTo(x, y);
  }

  /** A short bright stroke at fraction `p` of the way from the core to a node. */
  private packet(cx: number, cy: number, x: number, y: number, clear: number, p: number): void {
    const ctx = this.ctx;
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy);
    if (d <= clear + 4) return;
    const ux = dx / d;
    const uy = dy / d;
    const head = clear + (d - clear) * p;
    const tail = Math.max(clear, head - 26);
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = this.colors.bright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + ux * tail, cy + uy * tail);
    ctx.lineTo(cx + ux * head, cy + uy * head);
    ctx.stroke();
    ctx.fillStyle = this.colors.bright;
    ctx.beginPath();
    ctx.arc(cx + ux * head, cy + uy * head, 2.5, 0, TAU);
    ctx.fill();
  }

  private lowerBound(value: number): number {
    const arr = this.sortedDist;
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid] < value) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
}
