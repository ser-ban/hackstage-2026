// Level 1 painter: the canvas field. One canvas, no shadowBlur, no per-frame allocation, no layout
// reads inside a frame. Paints black (transparent), neutrals and violet only.
import type { CreatorCard, FieldTuple } from '@shared/contracts';
import { monogram } from '@/ui';
import { easeStage, layoutField, lockDelay, nodeRadius, orbitAngleAt, orbitRadii, orbitTable, type FieldLayout } from './field-layout';
import type { MatchFieldStatus } from './match-run';

export interface FieldScene {
  status: MatchFieldStatus;
  nodes: CreatorCard[];
  focusId: string | null;
  winners: string[];
  handedOff: boolean;
}

export interface FieldColors {
  /** Candidates, focus ring, labels. */
  bright: string;
  /** Field dots. */
  quiet: string;
  /** Winners only. */
  match: string;
}

interface Bucket {
  r: number;
  alpha: number;
  hollow: boolean;
  idx: Uint32Array;
}

interface NodeState {
  id: string;
  handle: string;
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
}

const TAU = Math.PI * 2;
const ARRIVE_MS = 600;
const DRIFT_PX = 2.2;
const DRIFT_W1 = 0.00045;
const DRIFT_W2 = 0.00037;
const ORBIT_SPIN = 0.0000085; // turns per ms while ranking: one turn in about two minutes
const PULSE_MS = 1200;
const PULSE_BAND = 18;
const FOCUS_R = 15;
const WINNER_R = 12;
const CORE_CLEAR = 40;
const SPRITE_R = 16;
const ALPHA_STEPS = [0.58, 0.66, 0.74, 0.8];
const DIM_ALPHA = 0.3;
const FONT = '"Mona Sans Variable", system-ui, sans-serif';

export class FieldRenderer {
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private field: readonly FieldTuple[] | undefined;
  private layout: FieldLayout | null = null;
  private buckets: Bucket[] = [];
  private sortedDist = new Float32Array(0);
  private isCand = new Uint8Array(0);
  private maxDist = 1;
  private orbit = orbitTable(1, 1);
  private rx = 1;
  private ry = 1;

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
  /** Width of the focused handle label, measured once per focus change, never per frame. */
  private focusLabelW = -1;
  private step = 0;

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
    const layout = this.field && this.field.length > 0 ? layoutField(this.field, this.width, this.height) : null;
    this.layout = layout;
    this.buckets = [];
    this.isCand = new Uint8Array(layout ? layout.count : 0);
    this.sortedDist = new Float32Array(layout ? layout.count : 0);
    this.maxDist = Math.hypot(this.width, this.height) / 2;
    const radii = orbitRadii(this.width, this.height);
    this.rx = radii.rx;
    this.ry = radii.ry;
    this.orbit = orbitTable(radii.rx, radii.ry);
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
    this.nodesKey = '';
    this.buildNodes();
  }

  setScene(scene: FieldScene, now: number): void {
    const prev = this.scene;
    this.scene = scene;
    if (scene.status !== prev.status) {
      if (scene.status === 'parsing') this.parseAt = now;
      if (scene.status === 'ranking') {
        this.rankAt = now;
        this.spin = 0;
      }
      if (scene.status === 'resolved') {
        // Props may arrive in any order: resolved without a ranking phase shows the nodes already gathered.
        if (prev.status !== 'ranking') this.rankAt = now - ARRIVE_MS;
        this.resolveAt = now;
      }
    }
    if (scene.focusId !== prev.focusId) {
      this.focusAt = now;
      this.focusLabelW = -1;
    }
    this.buildNodes();
    const winnersKey = scene.winners.join('\u0000');
    if (winnersKey !== this.winnersKey) {
      this.winnersKey = winnersKey;
      if (scene.status === 'resolved' && prev.status === 'resolved') this.resolveAt = now;
      for (const node of this.nodes) {
        node.order = -1;
        node.back = false;
      }
      scene.winners.forEach((id, i) => {
        const node = this.byId.get(id);
        if (node && node.order < 0) node.order = i;
      });
    }
  }

  private buildNodes(): void {
    const list = this.scene.nodes;
    let key = `${this.width}x${this.height}:${this.layout ? this.layout.count : 0}:`;
    for (const c of list) key += `${c.id}\u0000`;
    if (key === this.nodesKey) return;
    this.nodesKey = key;
    this.winnersKey = '\u0001'; // forces the winner orders to be re-read
    this.isCand.fill(0);
    this.byId.clear();
    const layout = this.layout;
    const cx = this.width / 2;
    const cy = this.height / 2;
    this.nodes = list.map((c, i) => {
      const fi = layout ? (layout.index.get(c.id) ?? -1) : -1;
      if (fi >= 0) this.isCand[fi] = 1;
      const node: NodeState = {
        id: c.id,
        handle: `@${c.handle}`,
        fi,
        sx: fi >= 0 && layout ? layout.x[fi] : cx,
        sy: fi >= 0 && layout ? layout.y[fi] : cy,
        restR: fi >= 0 && layout ? layout.r[fi] : 0,
        restAlpha: fi >= 0 && layout ? layout.alpha[fi] : 0,
        nodeR: nodeRadius(c.followers),
        slot: list.length > 0 ? i / list.length : 0,
        x: cx,
        y: cy,
        order: -1,
        back: false,
        sprite: this.makeSprite(c),
      };
      if (!this.byId.has(c.id)) this.byId.set(c.id, node);
      return node;
    });
    const winnersKey = this.scene.winners.join('\u0000');
    this.winnersKey = winnersKey;
    this.scene.winners.forEach((id, i) => {
      const node = this.byId.get(id);
      if (node && node.order < 0) node.order = i;
    });
  }

  /** Monogram bitmap, prepared when the candidates arrive, never during a transition. */
  private makeSprite(c: CreatorCard): HTMLCanvasElement | null {
    try {
      const m = monogram(c.id, c.name);
      const px = Math.round(SPRITE_R * 2 * Math.max(1, this.dpr));
      const el = document.createElement('canvas');
      el.width = px;
      el.height = px;
      const g = el.getContext('2d');
      if (!g) return null;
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
    return { x: this.width / 2 + Math.cos(a) * this.rx, y: this.height / 2 + Math.sin(a) * this.ry, size: WINNER_R * 2 };
  }

  /** True when nothing will change any more until the scene does: the loop may stop. */
  settled(now: number): boolean {
    return this.scene.status === 'resolved' && now - this.resolveAt > 2_000;
  }

  frame(now: number): void {
    const ctx = this.ctx;
    const { width, height, scene, layout } = this;
    if (width <= 0 || height <= 0) return;
    const dt = this.last === 0 ? 16 : Math.min(100, Math.max(0, now - this.last));
    this.last = now;

    const active = (scene.status === 'ranking' || scene.status === 'resolved') && this.nodes.length > 0;
    const dimTarget = active ? 1 : scene.status === 'parsing' ? 0.25 : 0;
    const speedTarget = scene.status === 'idle' || scene.status === 'error' ? 1 : scene.status === 'parsing' ? 0.5 : 0.3;
    const ease = 1 - Math.exp(-dt / 130);
    this.dim += (dimTarget - this.dim) * ease;
    this.speed += (speedTarget - this.speed) * ease;
    this.drift += dt * this.speed;
    if (scene.status === 'ranking') this.spin += dt * ORBIT_SPIN;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height / 2;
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
          ctx.globalAlpha = 0.4 * (1 - p);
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

    if (!active) {
      ctx.globalAlpha = 1;
      return;
    }

    // 3. Candidates: from their dots to the orbit; after resolve the ones not chosen go back.
    const rx = this.rx;
    const ry = this.ry;
    const kIn = easeStage((now - this.rankAt) / ARRIVE_MS);
    const resolved = scene.status === 'resolved';
    const kOut = resolved ? easeStage((now - this.resolveAt) / ARRIVE_MS) : 0;
    const winnerCount = scene.winners.length;
    let focus: NodeState | null = null;

    for (let n = 0; n < this.nodes.length; n += 1) {
      const node = this.nodes[n];
      const a = orbitAngleAt(this.orbit, node.slot + this.spin);
      const ox = cx + Math.cos(a) * rx;
      const oy = cy + Math.sin(a) * ry;
      if (resolved && node.order < 0) {
        node.x = ox + (node.sx - ox) * kOut;
        node.y = oy + (node.sy - oy) * kOut;
        if (kOut >= 1 && !node.back) {
          node.back = true;
          if (node.fi >= 0) this.isCand[node.fi] = 0; // an ordinary dot again
        }
      } else {
        node.x = node.sx + (ox - node.sx) * kIn;
        node.y = node.sy + (oy - node.sy) * kIn;
      }
      if (!resolved && node.id === scene.focusId) focus = node;
    }

    // Links: thin, neutral, "under consideration". Dropped on the second degrade step.
    if (this.step < 2) {
      ctx.strokeStyle = this.colors.bright;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.25 * kIn * (1 - kOut);
      ctx.beginPath();
      for (let n = 0; n < this.nodes.length; n += 1) {
        const node = this.nodes[n];
        if (node === focus || (resolved && node.order >= 0)) continue;
        this.link(cx, cy, node.x, node.y);
      }
      ctx.stroke();
      if (focus) {
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        this.link(cx, cy, focus.x, focus.y);
        ctx.stroke();
      }
    }

    // Plain candidate nodes, bright.
    ctx.fillStyle = this.colors.bright;
    for (let n = 0; n < this.nodes.length; n += 1) {
      const node = this.nodes[n];
      if (node === focus || node.back) continue;
      const isWinner = resolved && node.order >= 0;
      if (isWinner && (scene.handedOff || now >= this.resolveAt + lockDelay(node.order, winnerCount))) continue;
      let r = node.restR + (node.nodeR - node.restR) * kIn;
      let alpha = 1;
      if (resolved && !isWinner) {
        r = node.nodeR + (node.restR - node.nodeR) * kOut;
        alpha = 1 + (DIM_ALPHA - 1) * kOut;
        if (node.fi < 0) alpha = 1 - kOut; // not a dot of the field: it leaves
      }
      if (r <= 0 || alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, TAU);
      ctx.fill();
    }

    // The candidate under attention: monogram, white ring, handle. Never violet.
    if (focus) {
      const g = easeStage((now - this.focusAt) / 150);
      const r = focus.nodeR + (FOCUS_R - focus.nodeR) * g;
      ctx.globalAlpha = 1;
      this.disc(focus, r);
      ctx.strokeStyle = this.colors.bright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(focus.x, focus.y, r + 3, 0, TAU);
      ctx.stroke();
      ctx.font = `520 16px ${FONT}`;
      if (this.focusLabelW < 0) this.focusLabelW = ctx.measureText(focus.handle).width;
      // Outward from the core, unless the label would leave the box on that side.
      let right = focus.x >= cx;
      if (right && focus.x + r + 10 + this.focusLabelW > width - 4) right = false;
      else if (!right && focus.x - r - 10 - this.focusLabelW < 4) right = true;
      ctx.textBaseline = 'middle';
      ctx.textAlign = right ? 'left' : 'right';
      ctx.fillStyle = this.colors.bright;
      ctx.fillText(focus.handle, focus.x + (right ? r + 10 : -(r + 10)), focus.y);
    }

    // Winners: the first and only violet. They lock in order and are gone once handed off.
    if (resolved && !scene.handedOff) {
      for (let n = 0; n < this.nodes.length; n += 1) {
        const node = this.nodes[n];
        if (node.order < 0) continue;
        const since = now - (this.resolveAt + lockDelay(node.order, winnerCount));
        if (since < 0) continue;
        const bump = since < 300 ? Math.sin((since / 300) * Math.PI) * 0.35 : 0;
        const r = WINNER_R * (1 + bump);
        if (this.step < 2) {
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = this.colors.match;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          this.link(cx, cy, node.x, node.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        this.disc(node, r);
        ctx.strokeStyle = this.colors.match;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 3, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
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
  private link(cx: number, cy: number, x: number, y: number): void {
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy);
    if (d <= CORE_CLEAR + 4) return;
    this.ctx.moveTo(cx + (dx / d) * CORE_CLEAR, cy + (dy / d) * CORE_CLEAR);
    this.ctx.lineTo(x, y);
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
