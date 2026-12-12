// Likeness and consent (docs/15-content-addon.md section 15): what each signed creator agreed to,
// as the label records it. One record per creator, in memory, seeded at boot from
// data/likeness.json; with DATA_DIR set it is also written to <DATA_DIR>/likeness.json and read
// back at boot, like the offers. A creator with no record reads as `none`. A creator on a
// manager's roster has the record the manager keeps; a creator with no manager holds their own.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  consentInForce,
  LikenessPatchRequestSchema,
  LikenessSchema,
  type FaceReferenceKind,
  type Likeness,
  type LikenessConsent,
  type LikenessPatchRequest,
  type LikenessRosterItem,
} from "../../shared/contracts";
import type { Dataset, LoadedProfile } from "./dataset";

/** What is stored: the creator and what the label set. What is on file is worked out on every read. */
const StoredSchema = LikenessSchema.pick({ consent: true, excluded: true, until: true }).extend({
  creatorId: z.string().min(3),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, "ISO 8601 UTC with milliseconds"),
});
export type StoredLikeness = z.infer<typeof StoredSchema>;
export const LikenessSeedFileSchema = z.array(StoredSchema);

/**
 * The seed, data/likeness.json, in two lists that are kept apart: `roster` for creators a manager
 * signed, `independent` for creators with no manager, who hold their own record.
 */
export const LikenessSeedSchema = z.object({ roster: LikenessSeedFileSchema, independent: LikenessSeedFileSchema.default([]) }).strict();
export type LikenessSeed = z.infer<typeof LikenessSeedSchema>;

/** What the server holds for a creator. Read from data/media/, never from a request. */
export interface LikenessFacts {
  /** The kind of the creator's face reference (data/media/people/manifest.json), or null. */
  faceKind: (creatorId: string) => FaceReferenceKind | null;
  /** True when a clip saved for this creator was made with a voice cloned from a sample. */
  voiceOnFile: (creatorId: string) => boolean;
}

const NO_FACTS: LikenessFacts = { faceKind: () => null, voiceOnFile: () => false };

/**
 * The creators with a voice on file. The talking pipeline has one voice for every creator, the
 * one of the environment; a voice belongs to a creator only where a saved clip of one of their
 * deals was filed as `cloned` (data/media/manifest.json). `clonedKeys` are the plan keys of those
 * clips, `offers` says whose deal a key is.
 */
export function voiceCreators(clonedKeys: string[], offers: { id: string; creatorId: string }[]): Set<string> {
  const keys = new Set(clonedKeys);
  return new Set(offers.filter((offer) => keys.has(offer.id)).map((offer) => offer.creatorId));
}

export class LikenessStore {
  private records = new Map<string, StoredLikeness>();
  private persistWarned = false;
  private readonly facts: LikenessFacts;
  private readonly seedRows: StoredLikeness[];

  constructor(
    private readonly dataset: Dataset,
    /** The two lists of the seed file, or the roster list alone. */
    seed: LikenessSeed | StoredLikeness[],
    private readonly options: { persistDir?: string; now?: () => number; facts?: LikenessFacts } = {},
  ) {
    this.facts = options.facts ?? NO_FACTS;
    const lists = Array.isArray(seed) ? { roster: seed, independent: [] } : seed;
    for (const row of lists.roster) {
      const profile = dataset.byId.get(row.creatorId);
      if (!profile || profile.row.managerId === null) throw new Error(`Likeness seed ${row.creatorId}: not a creator on a manager's roster`);
    }
    for (const row of lists.independent) {
      const profile = dataset.byId.get(row.creatorId);
      if (!profile || profile.card.lane !== "roster" || profile.row.managerId !== null) throw new Error(`Likeness seed ${row.creatorId}: not an independent creator of the example roster`);
    }
    this.seedRows = [...lists.roster, ...lists.independent];
    if (!this.loadPersisted()) this.seed();
  }

  private nowMs(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  /** Today as YYYY-MM-DD (UTC): the day `until` is compared with. */
  private today(): string {
    return new Date(this.nowMs()).toISOString().slice(0, 10);
  }

  private seed(): void {
    this.records.clear();
    for (const row of this.seedRows) this.records.set(row.creatorId, row);
  }

  private persistPath(): string | null {
    return this.options.persistDir ? path.join(this.options.persistDir, "likeness.json") : null;
  }

  private loadPersisted(): boolean {
    const file = this.persistPath();
    if (!file || !existsSync(file)) return false;
    try {
      const rows = LikenessSeedFileSchema.parse(JSON.parse(readFileSync(file, "utf8")));
      // A record of a creator who has left the data is dropped.
      for (const row of rows) if (this.dataset.byId.has(row.creatorId)) this.records.set(row.creatorId, row);
      // A creator the seed has gained since the file was written starts from the seed.
      for (const row of this.seedRows) if (!this.records.has(row.creatorId)) this.records.set(row.creatorId, row);
      return true;
    } catch (error) {
      console.warn(`[store] could not read ${file}; likeness records start from the seed.`, error);
      this.records.clear();
      return false;
    }
  }

  private changed(): void {
    const file = this.persistPath();
    if (!file) return;
    try {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(`${file}.tmp`, JSON.stringify([...this.records.values()]));
      renameSync(`${file}.tmp`, file);
    } catch (error) {
      if (!this.persistWarned) {
        console.warn(`[store] DATA_DIR is not writable; likeness records are kept in memory only (${error instanceof Error ? error.message : "unknown error"}).`);
      }
      this.persistWarned = true;
    }
  }

  get size(): number {
    return this.records.size;
  }

  /** The record of any creator. With none stored: `none`, nothing excluded, no end date, never updated. */
  get(creatorId: string): Likeness {
    const stored = this.records.get(creatorId);
    const faceKind = this.facts.faceKind(creatorId);
    return {
      consent: stored?.consent ?? "none",
      faceOnFile: faceKind !== null,
      faceKind,
      voiceOnFile: this.facts.voiceOnFile(creatorId),
      excluded: stored?.excluded ?? [],
      until: stored?.until ?? null,
      updatedAt: stored?.updatedAt ?? null,
    };
  }

  /** The level that holds today: the recorded one, or `none` once its end date has passed. */
  inForce(creatorId: string): LikenessConsent {
    return consentInForce(this.get(creatorId), this.today());
  }

  private item(profile: LoadedProfile): LikenessRosterItem {
    const { id, name, handle, tier, platform, authority } = profile.card;
    return { creatorId: id, name, handle, tier, platform, authority, ...this.get(id) };
  }

  /** Every creator of one manager's roster, in roster order. */
  roster(managerId: string): LikenessRosterItem[] {
    return this.dataset.roster.filter((profile) => profile.row.managerId === managerId).map((profile) => this.item(profile));
  }

  /**
   * One creator of the example roster, as the list gives it. With `managerId` named, only when
   * the record is that manager's (`null`: the creator has no manager and holds their own);
   * without it, whoever holds the record. Null answer: no such creator on the roster, or the
   * record is someone else's.
   */
  one(creatorId: string, managerId?: string | null): LikenessRosterItem | null {
    const profile = this.dataset.byId.get(creatorId);
    if (!profile || profile.card.lane !== "roster") return null;
    if (managerId !== undefined && profile.row.managerId !== managerId) return null;
    return this.item(profile);
  }

  /**
   * Sets what the request names and stamps the record. `managerId` null: the creator has no
   * manager and sets their own. Null answer: no such creator on that manager's roster, or the
   * creator is not independent.
   */
  patch(managerId: string | null, creatorId: string, body: LikenessPatchRequest): LikenessRosterItem | null {
    const profile = this.dataset.byId.get(creatorId);
    if (!profile || profile.card.lane !== "roster" || profile.row.managerId !== managerId) return null;
    const change = LikenessPatchRequestSchema.parse(body);
    const current = this.records.get(creatorId);
    this.records.set(creatorId, {
      creatorId,
      consent: change.consent ?? current?.consent ?? "none",
      excluded: change.excluded ?? current?.excluded ?? [],
      until: change.until !== undefined ? change.until : (current?.until ?? null),
      updatedAt: new Date(this.nowMs()).toISOString(),
    });
    this.changed();
    return this.item(profile);
  }

  /** Back to the seed (the admin reset). */
  reset(): void {
    this.seed();
    this.changed();
  }
}

export function loadLikenessSeed(dataDir: string): LikenessSeed {
  const file = path.join(dataDir, "likeness.json");
  if (!existsSync(file)) return { roster: [], independent: [] };
  return LikenessSeedSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}
