// Dataset loader: roster (required), index (optional) and managers into memory.
// `lane`, `tier` and each manager's `rosterCount` and `rosterByKind` are derived here, never read from the files.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { INDEX_STATUS, MANAGER_IDS, NICHES, PLATFORMS } from "../../shared/constants";
import {
  CreatorCardSchema,
  CreatorProfileSchema,
  ManagerSchema,
  SampleBriefSchema,
  BriefTemplateSchema,
  type AnchorKind,
  type BriefTemplate,
  type CreatorCard,
  type CreatorProfile,
  type Estimate,
  type Lane,
  type Manager,
  type SampleBrief,
} from "../../shared/contracts";
import { deliverableFor, estimateUnit, tierFor, unitAnchor } from "../../shared/pricing";

export const DEFAULT_DATA_DIR = fileURLToPath(new URL("../../data", import.meta.url));

/** One row of data/roster.json or data/index.json (docs/06-data.md section 2). */
const RowSchema = z.object({
  id: z.string(),
  handle: z.string().min(1),
  platform: z.enum(PLATFORMS),
  name: z.string().min(1).max(60),
  kind: z.enum(["creator", "artist"]),
  niches: z.array(z.enum(NICHES)).min(1).max(3),
  followers: z.number().int().nonnegative(),
  engagementPct: z.number().nonnegative(),
  // Supplied with the data file. Read and passed on as it is; never derived here.
  authority: z.number().int().min(0).max(100),
  city: z.string().nullable(),
  bio: z.string().max(220),
  recentCaptions: z.array(z.string().max(140)).max(3),
  managerId: z.enum(MANAGER_IDS).nullable(),
  rateFromCents: z.number().int().positive().nullable(),
  synthetic: z.boolean(),
});
export type DataRow = z.infer<typeof RowSchema>;

const DataFileSchema = z.object({ version: z.string().min(1), rows: z.array(RowSchema) });
const ManagersFileSchema = z.array(ManagerSchema.omit({ rosterCount: true, rosterByKind: true })).length(2);
const BriefsFileSchema = z.object({
  samples: z.array(SampleBriefSchema),
  templates: z.array(BriefTemplateSchema).optional(),
  testSet: z.array(z.unknown()).optional(),
});

export interface LoadedProfile {
  row: DataRow;
  card: CreatorCard;
  /** Roster lane only: the estimate and anchor for one unit. Null in the index lane. */
  unit: { estimate: Estimate; anchorCents: number; anchorKind: AnchorKind } | null;
}

export interface Dataset {
  dataVersion: string;
  byId: Map<string, LoadedProfile>;
  roster: LoadedProfile[];
  index: LoadedProfile[];
  managers: Manager[];
  sampleBriefs: SampleBrief[];
  briefTemplates: BriefTemplate[];
}

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, "utf8"));
}

function buildProfile(row: DataRow, lane: Lane, managers: Map<string, Manager>): LoadedProfile {
  const manager = row.managerId ? managers.get(row.managerId) : undefined;
  if (row.managerId && !manager) throw new Error(`Row ${row.id}: unknown managerId ${row.managerId}`);
  const card = CreatorCardSchema.parse({
    id: row.id,
    lane,
    platform: row.platform,
    handle: row.handle,
    name: row.name,
    kind: row.kind,
    followers: row.followers,
    tier: tierFor(row.followers),
    niches: row.niches,
    city: row.city,
    engagementPct: row.engagementPct,
    authority: row.authority,
    manager: manager ? { id: manager.id, name: manager.name, type: manager.type } : null,
  });
  if (lane === "index") return { row, card, unit: null };
  const estimate = estimateUnit(row.platform, row.followers, row.engagementPct);
  return { row, card, unit: { estimate, ...unitAnchor(estimate, row.rateFromCents) } };
}

export function loadDataset(dataDir: string = DEFAULT_DATA_DIR): Dataset {
  const rosterFile = DataFileSchema.parse(readJson(path.join(dataDir, "roster.json")));
  const indexPath = path.join(dataDir, "index.json");
  const indexFile = existsSync(indexPath) ? DataFileSchema.parse(readJson(indexPath)) : null;
  const managerRows = ManagersFileSchema.parse(readJson(path.join(dataDir, "managers.json")));

  const managers = new Map<string, Manager>();
  for (const row of managerRows) {
    const own = rosterFile.rows.filter((r) => r.managerId === row.id);
    const artist = own.filter((r) => r.kind === "artist").length;
    managers.set(row.id, { ...row, rosterCount: own.length, rosterByKind: { artist, creator: own.length - artist } });
  }

  const byId = new Map<string, LoadedProfile>();
  const add = (row: DataRow, lane: Lane): LoadedProfile => {
    if (row.id !== `${row.platform}:${row.handle.toLowerCase()}`) {
      throw new Error(`Row ${row.id}: id is not <platform>:<handle lowercased>`);
    }
    if (byId.has(row.id)) throw new Error(`Row ${row.id}: the id appears more than once across the data files`);
    if (lane === "index" && (row.rateFromCents !== null || row.managerId !== null || row.synthetic)) {
      throw new Error(`Index row ${row.id}: rateFromCents and managerId must be null and synthetic false`);
    }
    const profile = buildProfile(row, lane, managers);
    byId.set(row.id, profile);
    return profile;
  };

  const roster = rosterFile.rows.map((row) => add(row, "roster"));
  const index = indexFile ? indexFile.rows.map((row) => add(row, "index")) : [];

  const briefsPath = path.join(dataDir, "seed", "briefs.json");
  const briefsFile = existsSync(briefsPath) ? BriefsFileSchema.parse(readJson(briefsPath)) : null;
  const sampleBriefs = briefsFile?.samples ?? [];
  const briefTemplates = briefsFile?.templates ?? [];

  return {
    dataVersion: indexFile ? `${rosterFile.version}+${indexFile.version}` : rosterFile.version,
    byId,
    roster,
    index,
    managers: [...managers.values()],
    sampleBriefs,
    briefTemplates,
  };
}

/** The profile served by GET /api/creators/:id. An index profile has no money field. */
export function profileOf(loaded: LoadedProfile): CreatorProfile {
  const extras = {
    bio: loaded.row.bio,
    recentCaptions: loaded.row.recentCaptions,
    synthetic: loaded.row.synthetic,
  };
  if (loaded.unit === null) {
    return CreatorProfileSchema.parse({ ...loaded.card, ...extras, status: INDEX_STATUS });
  }
  return CreatorProfileSchema.parse({
    ...loaded.card,
    ...extras,
    deliverable: deliverableFor(loaded.card.platform, 1),
    estimate: loaded.unit.estimate,
    anchorCents: loaded.unit.anchorCents,
    anchorKind: loaded.unit.anchorKind,
  });
}
