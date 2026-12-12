// The one in-memory store of offers: seeded at boot, optional write-through when DATA_DIR is set.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { DELIVERABLE_BY_PLATFORM } from "../../shared/constants";
import {
  CreateOfferRequestSchema,
  OfferSchema,
  type CreateOfferRequest,
  type Offer,
  type OfferActionRequest,
} from "../../shared/contracts";
import { applyAction, awaitingFor, type TransitionResult } from "../../shared/offer-machine";
import { forQuantity, isValidPrice } from "../../shared/pricing";
import type { Dataset } from "./dataset";

/** A seed row in script form (docs/06-data.md section 5.1). */
const SeedRowSchema = CreateOfferRequestSchema.omit({ priceCents: true }).extend({
  demoCampaign: z.boolean(),
  script: z
    .array(
      z.object({
        type: z.enum(["sent", "viewed", "countered", "accepted", "declined"]),
        priceCents: z.number().int().optional(),
        note: z.string().max(280).optional(),
        ageMinutes: z.number().nonnegative(),
      }),
    )
    .min(1),
});
export type SeedRow = z.infer<typeof SeedRowSchema>;
export const SeedFileSchema = z.array(SeedRowSchema);

export type CreateResult =
  | { ok: true; offer: Offer; created: boolean }
  | { ok: false; status: 400 | 404; code: "not_found" | "not_bookable" | "invalid_price" | "invalid_request"; message: string };

export interface OfferFilter {
  inbox?: "mgr_label" | "mgr_agency" | "independent";
  campaignId?: string;
}

/** Builds a new `sent` offer. The server fills creator, managerId, payee, anchor and events. */
export function buildOffer(req: CreateOfferRequest, dataset: Dataset, nowIso: string): CreateResult {
  const profile = dataset.byId.get(req.creatorId);
  if (!profile) return { ok: false, status: 404, code: "not_found", message: `No creator with the id ${req.creatorId}.` };
  if (profile.card.lane !== "roster" || profile.unit === null) {
    return { ok: false, status: 400, code: "not_bookable", message: "Offers exist only for profiles of the example roster." };
  }
  if (req.deliverable.type !== DELIVERABLE_BY_PLATFORM[profile.card.platform]) {
    return {
      ok: false,
      status: 400,
      code: "invalid_request",
      message: `The deliverable for ${profile.card.platform} is ${DELIVERABLE_BY_PLATFORM[profile.card.platform]}.`,
    };
  }
  if (!isValidPrice(req.priceCents)) {
    return { ok: false, status: 400, code: "invalid_price", message: "The price must be in 50 EUR steps, between 50 and 100 000 EUR." };
  }
  const total = forQuantity({ estimate: profile.unit.estimate, anchorCents: profile.unit.anchorCents }, req.deliverable.qty);
  const offer: Offer = {
    id: req.id,
    campaignId: req.campaignId,
    version: 1,
    status: "sent",
    awaiting: awaitingFor("sent"),
    createdAt: nowIso,
    updatedAt: nowIso,
    brand: req.brand,
    brief: req.brief,
    budgetCents: req.budgetCents,
    creator: profile.card,
    managerId: profile.row.managerId,
    payee: profile.row.managerId ? "company" : "individual",
    fit: req.fit,
    deliverable: req.deliverable,
    dueDate: req.dueDate,
    message: req.message,
    anchorCents: total.anchorCents,
    anchorKind: profile.unit.anchorKind,
    proposedPriceCents: req.priceCents,
    currentPriceCents: req.priceCents,
    agreedPriceCents: null,
    events: [{ type: "sent", actor: "brand", at: nowIso, priceCents: req.priceCents, note: null }],
  };
  return { ok: true, offer: OfferSchema.parse(offer), created: true };
}

/** Plays one seed script through the state machine; step times are minutes before `bootMs`. */
export function offerFromSeed(row: SeedRow, dataset: Dataset, bootMs: number): Offer {
  const at = (ageMinutes: number) => new Date(bootMs - ageMinutes * 60_000).toISOString();
  const [first, ...rest] = row.script;
  if (first.type !== "sent" || first.priceCents === undefined) {
    throw new Error(`Seed ${row.id}: the script must start with a priced "sent" step`);
  }
  const { demoCampaign: _demo, script: _script, ...request } = row;
  const created = buildOffer({ ...request, priceCents: first.priceCents }, dataset, at(first.ageMinutes));
  if (!created.ok) throw new Error(`Seed ${row.id}: ${created.code}: ${created.message}`);
  let offer = created.offer;
  for (const step of rest) {
    let result: TransitionResult;
    if (step.type === "viewed") {
      result = applyAction(offer, { actor: "manager", type: "view" }, at(step.ageMinutes));
    } else if (step.type === "countered") {
      result = applyAction(offer, { actor: "manager", type: "counter", priceCents: step.priceCents, note: step.note }, at(step.ageMinutes));
    } else if (step.type === "accepted" || step.type === "declined") {
      const actor = awaitingFor(offer.status) ?? "manager";
      result = applyAction(offer, { actor, type: step.type === "accepted" ? "accept" : "decline", note: step.note }, at(step.ageMinutes));
    } else {
      throw new Error(`Seed ${row.id}: a second "sent" step`);
    }
    if (!result.ok || !result.changed) throw new Error(`Seed ${row.id}: the step "${step.type}" is not a legal move`);
    offer = result.offer;
  }
  return OfferSchema.parse(offer);
}

export class OfferStore {
  private offers = new Map<string, Offer>();
  private counter = 0;
  private persistWarned = false;
  readonly bootId: string;

  constructor(
    private readonly dataset: Dataset,
    private readonly seedRows: SeedRow[],
    private readonly options: { persistDir?: string; now?: () => number; bootId: string },
  ) {
    this.bootId = options.bootId;
    if (!this.loadPersisted()) this.seed(true);
  }

  private nowMs(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  private nowIso(): string {
    return new Date(this.nowMs()).toISOString();
  }

  get version(): number {
    return this.counter;
  }

  private seed(includeDemoCampaign: boolean): void {
    const bootMs = this.nowMs();
    this.offers.clear();
    for (const row of this.seedRows) {
      if (!includeDemoCampaign && row.demoCampaign) continue;
      this.offers.set(row.id, offerFromSeed(row, this.dataset, bootMs));
    }
  }

  private persistPath(): string | null {
    return this.options.persistDir ? path.join(this.options.persistDir, "offers.json") : null;
  }

  /**
   * An offer saved by an earlier build may hold a creator card without a field the card has since gained
   * (`authority`). The missing field is filled from the dataset, where the row still exists; everything the
   * offer recorded stays as it was.
   */
  private withCurrentCards(raw: unknown): unknown {
    if (!Array.isArray(raw)) return raw;
    return raw.map((offer: unknown) => {
      const creator = (offer as { creator?: { id?: unknown; authority?: unknown } } | null)?.creator;
      if (!creator || creator.authority !== undefined || typeof creator.id !== "string") return offer;
      const current = this.dataset.byId.get(creator.id)?.card;
      return current ? { ...(offer as object), creator: { ...creator, authority: current.authority } } : offer;
    });
  }

  private loadPersisted(): boolean {
    const file = this.persistPath();
    if (!file || !existsSync(file)) return false;
    try {
      const offers = z.array(OfferSchema).parse(this.withCurrentCards(JSON.parse(readFileSync(file, "utf8"))));
      for (const offer of offers) this.offers.set(offer.id, offer);
      // An offer the seed has gained since the file was written starts from the seed, so a new
      // build brings its new example deals without a reset. Only outside the demo campaign: its
      // offers are left out on purpose by the stage reset and are made again on stage.
      const bootMs = this.nowMs();
      for (const row of this.seedRows) {
        if (!row.demoCampaign && !this.offers.has(row.id)) this.offers.set(row.id, offerFromSeed(row, this.dataset, bootMs));
      }
      return true;
    } catch (error) {
      console.warn(`[store] could not read ${file}; starting from the seed.`, error);
      this.offers.clear();
      return false;
    }
  }

  private changed(): void {
    this.counter += 1;
    const file = this.persistPath();
    if (!file) return;
    try {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(`${file}.tmp`, JSON.stringify([...this.offers.values()]));
      renameSync(`${file}.tmp`, file);
    } catch (error) {
      if (!this.persistWarned) {
        console.warn(`[store] DATA_DIR is not writable; offers are kept in memory only (${error instanceof Error ? error.message : "unknown error"}).`);
      }
      this.persistWarned = true;
    }
  }

  all(): Offer[] {
    return [...this.offers.values()];
  }

  /** Sorted by updatedAt, newest first. Both filters may combine. */
  list(filter: OfferFilter = {}): Offer[] {
    return this.all()
      .filter((offer) => {
        if (filter.campaignId !== undefined && offer.campaignId !== filter.campaignId) return false;
        if (filter.inbox === "independent") return offer.managerId === null;
        if (filter.inbox !== undefined) return offer.managerId === filter.inbox;
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
  }

  get(id: string): Offer | undefined {
    return this.offers.get(id);
  }

  /** Idempotent on id: the same id again returns the existing offer, whatever the body. */
  create(req: CreateOfferRequest): CreateResult {
    const existing = this.offers.get(req.id);
    if (existing) return { ok: true, offer: existing, created: false };
    const result = buildOffer(req, this.dataset, this.nowIso());
    if (result.ok) {
      this.offers.set(result.offer.id, result.offer);
      this.changed();
    }
    return result;
  }

  act(id: string, action: OfferActionRequest): TransitionResult | null {
    const offer = this.offers.get(id);
    if (!offer) return null;
    const result = applyAction(offer, action, this.nowIso());
    if (result.ok && result.changed) {
      this.offers.set(id, OfferSchema.parse(result.offer));
      this.changed();
    }
    return result;
  }

  /** Restores the seed; with `false` the cmp_demo offers are left out ("Stage reset"). */
  reset(includeDemoCampaign: boolean): number {
    this.seed(includeDemoCampaign);
    this.changed();
    return this.offers.size;
  }
}

export function loadSeedRows(dataDir: string): SeedRow[] {
  const file = path.join(dataDir, "seed", "offers.json");
  if (!existsSync(file)) return [];
  return SeedFileSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}
