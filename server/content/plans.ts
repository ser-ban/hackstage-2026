// Content plans, in memory, one per accepted offer. They live beside the offers: created on the
// first read, approved once, cleared whenever the offers are reset. With DATA_DIR set they are
// also written to a file and read back at boot (server/store/plan-file.ts).
import { ContentPlanSchema, type ConceptId, type ContentPlan, type ContentPreview, type MediaPolicy } from "../../shared/contracts";
import { generateConcepts, type ConceptGenerator } from "./generate";
import type { ContentInput } from "./input";
import { fallbackConcepts } from "./templates";

export type ApproveResult =
  | { ok: true; plan: ContentPlan }
  | { ok: false; code: "invalid_transition"; message: string; plan: ContentPlan };

export class ContentPlanStore {
  private plans = new Map<string, ContentPlan>();
  private pending = new Map<string, Promise<ContentPlan>>();
  /** Bumped by clear(): a plan still being written when the reset happened is not stored. */
  private epoch = 0;

  constructor(
    private readonly now: () => number = Date.now,
    /** Model call 3 with its saved runs and fallback. Default: the templates. */
    private readonly generate: ConceptGenerator = (input) => generateConcepts(input),
    /** Write-through when DATA_DIR is set: the plans read at boot, and where every change goes. */
    private readonly persistence?: { initial: ContentPlan[]; save: (plans: ContentPlan[]) => void },
  ) {
    for (const plan of persistence?.initial ?? []) this.plans.set(plan.offerId, plan);
  }

  private changed(): void {
    this.persistence?.save([...this.plans.values()]);
  }

  get size(): number {
    return this.plans.size;
  }

  get(offerId: string): ContentPlan | undefined {
    return this.plans.get(offerId);
  }

  /** The stored plan, or a new one. Two first reads at the same moment share one generation. */
  async getOrCreate(input: ContentInput): Promise<ContentPlan> {
    const existing = this.plans.get(input.offerId);
    if (existing) return existing;
    const running = this.pending.get(input.offerId);
    if (running) return running;

    const epoch = this.epoch;
    const job = this.build(input)
      .then((plan) => {
        if (epoch === this.epoch) {
          this.plans.set(input.offerId, plan);
          this.changed();
        }
        return plan;
      })
      .finally(() => {
        if (this.pending.get(input.offerId) === job) this.pending.delete(input.offerId);
      });
    this.pending.set(input.offerId, job);
    return job;
  }

  private async build(input: ContentInput): Promise<ContentPlan> {
    const base = {
      offerId: input.offerId,
      lang: input.lang,
      approvedConceptId: null,
      approvedAt: null,
      mediaPolicy: "strategy_only" as const,
      preview: { status: "none" as const, kind: null, url: null, posterUrl: null, saved: false, available: false, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false },
      productPhotoUrl: null,
      faceReference: null,
      createdAt: new Date(this.now()).toISOString(),
    };
    try {
      const generated = await this.generate(input);
      const plan = ContentPlanSchema.safeParse({ ...base, source: generated.source, concepts: generated.concepts });
      if (plan.success) return plan.data;
      console.error(`[content] the generated plan for ${input.offerId} does not match the contract; using the templates.`);
    } catch (error) {
      console.error(`[content] generating the plan for ${input.offerId} failed; using the templates.`, error);
    }
    return { ...base, source: "fallback", concepts: fallbackConcepts(input) };
  }

  /**
   * A plan of the seed (seed-plans.ts): stored as it is, unless the offer already has one. The
   * deals of the saved gallery clips start approved, with their preview shared.
   */
  seed(plan: ContentPlan): boolean {
    if (this.plans.has(plan.offerId) || this.pending.has(plan.offerId)) return false;
    this.plans.set(plan.offerId, plan);
    this.changed();
    return true;
  }

  /** Sets the approved concept once. A second approve is an invalid transition. */
  approve(offerId: string, conceptId: ConceptId): ApproveResult | null {
    const plan = this.plans.get(offerId);
    if (!plan) return null;
    if (plan.approvedConceptId !== null) {
      return { ok: false, code: "invalid_transition", message: "A concept is already approved for this offer.", plan };
    }
    const next: ContentPlan = { ...plan, approvedConceptId: conceptId, approvedAt: new Date(this.now()).toISOString() };
    this.plans.set(offerId, next);
    this.changed();
    return { ok: true, plan: next };
  }

  /** The opt-in switch for a generated preview. The manager may turn it on and off again. */
  setMediaPolicy(offerId: string, mediaPolicy: MediaPolicy): ContentPlan | null {
    const plan = this.plans.get(offerId);
    if (!plan) return null;
    if (plan.mediaPolicy === mediaPolicy) return plan;
    // Switching generated media off also takes the preview away.
    const preview: ContentPreview =
      mediaPolicy === "strategy_only"
        ? { status: "none", kind: null, url: null, posterUrl: null, saved: false, available: false, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false }
        : plan.preview;
    const next: ContentPlan = { ...plan, mediaPolicy, preview };
    this.plans.set(offerId, next);
    this.changed();
    return next;
  }

  /**
   * Layer 2: the state of the preview, written by the job runner. Refused (false) when the plan
   * is not the one the job was started for, or when generated media was switched off meanwhile.
   */
  setPreview(offerId: string, createdAt: string, preview: ContentPreview): boolean {
    const plan = this.plans.get(offerId);
    if (!plan || plan.createdAt !== createdAt || plan.mediaPolicy !== "preview_allowed") return false;
    // Whether the brand may see it is the manager's to say, never the runner's. A finished clip
    // that gets a later part (its sound bed) stays as it was; a new render starts unshared again.
    const released = preview.status === "ready" && plan.preview.status === "ready" && plan.preview.released === true;
    this.plans.set(offerId, { ...plan, preview: { ...preview, released } });
    this.changed();
    return true;
  }

  /**
   * The manager shares a finished preview with the brand. Sharing twice changes nothing. Null:
   * no such plan. `ok: false`: there is no finished preview to share.
   */
  releasePreview(offerId: string): { ok: boolean; plan: ContentPlan } | null {
    const plan = this.plans.get(offerId);
    if (!plan) return null;
    if (plan.preview.status !== "ready") return { ok: false, plan };
    if (plan.preview.released === true) return { ok: true, plan };
    const next: ContentPlan = { ...plan, preview: { ...plan.preview, released: true } };
    this.plans.set(offerId, next);
    this.changed();
    return { ok: true, plan: next };
  }

  clear(): void {
    this.epoch += 1;
    this.plans.clear();
    this.pending.clear();
    this.changed();
  }
}
