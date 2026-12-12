// pnpm data:check: the rules of docs/06-data.md section 6. Exits non-zero on any error.
// Reads the files as they are; it never changes them.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DELIVERABLE_BY_PLATFORM, MANAGER_IDS, NICHES, PLATFORMS, TIERS } from "../shared/constants";
import type { Platform } from "../shared/contracts";
import { computeDeal } from "../shared/money";
import { estimateUnit, isValidPrice, tierFor } from "../shared/pricing";
import { loadDataset } from "../server/store/dataset";
import { loadSeedRows, offerFromSeed } from "../server/store/offers";

const dataDir = process.argv[2] ?? fileURLToPath(new URL("../data", import.meta.url));

const errors: string[] = [];
const warnings: string[] = [];
const error = (rule: number, message: string) => errors.push(`rule ${rule}: ${message}`);
const warn = (message: string) => warnings.push(message);

type Row = Record<string, unknown> & { id: string };
type Lane = "roster" | "index";

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, "utf8"));
}

function readRows(file: string, lane: Lane): { version: string; rows: Row[] } {
  const raw = readJson(file) as { version?: unknown; rows?: unknown };
  if (typeof raw.version !== "string" || !Array.isArray(raw.rows)) {
    error(1, `${lane}: the file is not { version, rows }`);
    return { version: "", rows: [] };
  }
  return { version: raw.version, rows: raw.rows as Row[] };
}

const isString = (v: unknown): v is string => typeof v === "string";
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
// A link, an @ (which also covers e-mail addresses), or nine or more digits in a row (a phone number).
const TEXT_BAN = /http|@|(?:\+?\d[\s.-]?){9,}/i;

// Rules 1, 2, 3, 6, 7 for one row.
function checkRow(row: Row, lane: Lane): void {
  const id = isString(row.id) ? row.id : "(no id)";
  const bad = (rule: number, message: string) => error(rule, `${lane} ${id}: ${message}`);

  if (!isString(row.id)) bad(1, "id is not a string");
  if (!isString(row.handle) || /[@\s]/.test(row.handle) || row.handle === "") bad(1, "handle is empty or has @ or spaces");
  if (!PLATFORMS.includes(row.platform as Platform)) bad(1, `platform ${String(row.platform)}`);
  if (!isString(row.name) || row.name.length < 1) bad(1, "name is empty");
  if (row.kind !== "creator" && row.kind !== "artist") bad(1, `kind ${String(row.kind)}`);
  if (!isInt(row.followers) || row.followers < 1000) bad(1, "followers is not an integer of at least 1 000");
  const er = row.engagementPct;
  if (typeof er !== "number" || er < 0.1 || er > 30 || Math.abs(er * 10 - Math.round(er * 10)) > 1e-9) {
    bad(1, "engagementPct is not a number with one decimal between 0.1 and 30.0");
  }
  // Supplied data: the check is on its form only. Nothing here or elsewhere in the repository works the number out.
  if (!isInt(row.authority) || row.authority < 0 || row.authority > 100) bad(1, "authority is not an integer between 0 and 100");
  if (!(row.city === null || (isString(row.city) && row.city !== ""))) bad(1, "city is not a string or null");
  if (!isString(row.bio)) bad(1, "bio is not a string");
  if (!Array.isArray(row.recentCaptions) || row.recentCaptions.length > 3 || !row.recentCaptions.every(isString)) {
    bad(1, "recentCaptions is not 0 to 3 strings");
  }
  if (!(row.managerId === null || MANAGER_IDS.includes(row.managerId as (typeof MANAGER_IDS)[number]))) {
    bad(8, `managerId ${String(row.managerId)} is not one of the two managers`);
  }
  if (!(row.rateFromCents === null || isInt(row.rateFromCents))) bad(1, "rateFromCents is not an integer or null");
  if (typeof row.synthetic !== "boolean") bad(1, "synthetic is not a boolean");
  if (isString(row.id) && isString(row.handle) && isString(row.platform) && row.id !== `${row.platform}:${row.handle.toLowerCase()}`) {
    bad(1, "id is not <platform>:<handle lowercased>");
  }

  // Rule 2: niches.
  const niches = row.niches;
  if (!Array.isArray(niches) || niches.length < 1 || niches.length > 3) {
    bad(2, "niches is not 1 to 3 slugs");
  } else {
    for (const slug of niches) if (!NICHES.includes(slug as (typeof NICHES)[number])) bad(2, `niche ${String(slug)} is not in the taxonomy`);
    if (new Set(niches).size !== niches.length) bad(2, "duplicate niche");
  }

  // Rule 3: lane flags.
  if (lane === "roster" && row.synthetic !== true) bad(3, "synthetic must be true in the roster");
  if (lane === "index") {
    if (row.synthetic !== false) bad(3, "synthetic must be false in the index");
    if (row.managerId !== null) bad(3, "managerId must be null in the index");
    if (row.rateFromCents !== null) bad(3, "rateFromCents must be null in the index");
  }

  // Rule 6: rate card.
  if (isInt(row.rateFromCents) && PLATFORMS.includes(row.platform as Platform) && isInt(row.followers) && typeof er === "number") {
    const mid = estimateUnit(row.platform as Platform, row.followers, er).midCents;
    if (!isValidPrice(row.rateFromCents)) bad(6, `rateFromCents ${row.rateFromCents} is not a valid price step`);
    else if (row.rateFromCents < 0.5 * mid || row.rateFromCents > 2.5 * mid) {
      bad(6, `rateFromCents ${row.rateFromCents} is outside 0.5x to 2.5x the mid estimate ${mid}`);
    }
  }

  // Rule 7: text limits and banned content.
  if (isString(row.name) && row.name.length > 60) bad(7, "name is longer than 60 chars");
  if (isString(row.bio) && row.bio.length > 220) bad(7, "bio is longer than 220 chars");
  const texts: Array<[string, unknown]> = [["name", row.name], ["bio", row.bio], ["city", row.city]];
  if (Array.isArray(row.recentCaptions)) {
    row.recentCaptions.forEach((caption, i) => {
      texts.push([`caption ${i + 1}`, caption]);
      if (isString(caption) && caption.length > 140) bad(7, `caption ${i + 1} is longer than 140 chars`);
    });
  }
  for (const [field, text] of texts) {
    if (isString(text) && TEXT_BAN.test(text)) bad(7, `${field} contains a link, an @, an e-mail address or a phone number`);
  }
}

function matrix(rows: Row[], lane: Lane): void {
  console.log(`\nCoverage matrix, ${lane} lane (primary niche x platform; tiers nano/micro/mid/macro)`);
  console.log(`${"niche".padEnd(13)} ${"instagram".padStart(9)} ${"tiktok".padStart(7)} ${"youtube".padStart(8)} ${"total".padStart(6)}   tiers`);
  for (const niche of NICHES) {
    const own = rows.filter((row) => Array.isArray(row.niches) && row.niches[0] === niche);
    const by = (platform: string) => own.filter((row) => row.platform === platform).length;
    const tiers = TIERS.map((tier) => own.filter((row) => isInt(row.followers) && tierFor(row.followers) === tier).length);
    console.log(
      `${niche.padEnd(13)} ${String(by("instagram")).padStart(9)} ${String(by("tiktok")).padStart(7)} ${String(by("youtube")).padStart(8)} ${String(own.length).padStart(6)}   ${tiers.join("/")}`,
    );
    if (lane === "roster") {
      if (by("instagram") < 3 || by("tiktok") < 3 || by("youtube") < 2) warn(`roster niche ${niche}: below 3 instagram, 3 tiktok or 2 youtube`);
      if (tiers[0] < 2 || tiers[1] < 3 || tiers[2] < 2 || tiers[3] < 1) warn(`roster niche ${niche}: tiers ${tiers.join("/")} are below 2 nano, 3 micro, 2 mid, 1 macro`);
    } else if (own.length < 12) {
      warn(`index niche ${niche}: ${own.length} rows, fewer than 12`);
    }
  }
  const by = (platform: string) => rows.filter((row) => row.platform === platform).length;
  console.log(`${"total".padEnd(13)} ${String(by("instagram")).padStart(9)} ${String(by("tiktok")).padStart(7)} ${String(by("youtube")).padStart(8)} ${String(rows.length).padStart(6)}`);
}

function main(): void {
  console.log(`data:check on ${dataDir}`);
  const roster = readRows(path.join(dataDir, "roster.json"), "roster");
  const indexPath = path.join(dataDir, "index.json");
  const index = existsSync(indexPath) ? readRows(indexPath, "index") : null;

  // Rules 1 to 3, 6, 7 per row; ids unique across both files.
  const seen = new Map<string, Lane>();
  const check = (rows: Row[], lane: Lane) => {
    for (const row of rows) {
      checkRow(row, lane);
      if (isString(row.id)) {
        if (seen.has(row.id)) error(1, `${lane} ${row.id}: the id is already used in the ${seen.get(row.id)} file`);
        seen.set(row.id, lane);
      }
    }
  };
  check(roster.rows, "roster");
  if (index) check(index.rows, "index");

  // Rule 4: roster composition.
  for (const niche of NICHES) {
    const n = roster.rows.filter((row) => Array.isArray(row.niches) && row.niches[0] === niche).length;
    if (n < 12) error(4, `roster: primary niche ${niche} has ${n} profiles, fewer than 12`);
  }
  const label = roster.rows.filter((row) => row.managerId === "mgr_label");
  const agency = roster.rows.filter((row) => row.managerId === "mgr_agency");
  const labelArtists = label.filter((row) => row.kind === "artist");
  const labelCreators = label.filter((row) => row.kind === "creator");
  if (label.length !== 23) error(4, `roster: ${label.length} mgr_label rows, expected exactly 23`);
  if (labelArtists.length !== 13) error(4, `roster: ${labelArtists.length} mgr_label artists, expected exactly 13`);
  if (labelCreators.length !== 10) error(4, `roster: ${labelCreators.length} mgr_label creators, expected exactly 10`);
  for (const row of labelArtists) {
    if (!Array.isArray(row.niches) || row.niches[0] !== "music") error(4, `roster ${row.id}: a label artist must have the primary niche music`);
  }
  // Every artist of the roster is signed to the label.
  for (const row of roster.rows) {
    if (row.kind === "artist" && row.managerId !== "mgr_label") error(4, `roster ${row.id}: an artist must be a mgr_label row`);
  }
  if (agency.length !== 8) error(4, `roster: ${agency.length} mgr_agency rows, expected exactly 8`);
  for (const row of agency) {
    if (row.kind !== "creator") error(4, `roster ${row.id}: a mgr_agency row must be a creator`);
  }
  for (const row of [...label, ...agency]) {
    if (!isInt(row.rateFromCents)) error(4, `roster ${row.id}: a managed row must have rateFromCents`);
  }

  // Rule 5: the two hero rows.
  const heroes: Array<[string, Record<string, unknown>, number]> = [
    ["tiktok:tavo", { name: "TAVO", kind: "artist", niches: ["music"], followers: 1187400, engagementPct: 3.5, city: "București", managerId: "mgr_label", rateFromCents: 400000 }, 400000],
    ["tiktok:ada.solc", { name: "Ada Solc", kind: "creator", niches: ["fitness", "lifestyle"], followers: 205300, engagementPct: 4.1, city: "Cluj", managerId: null, rateFromCents: 150000 }, 150000],
  ];
  for (const [id, expected, mid] of heroes) {
    const row = roster.rows.find((r) => r.id === id);
    if (!row) {
      error(5, `the hero row ${id} is missing`);
      continue;
    }
    for (const [field, value] of Object.entries(expected)) {
      if (JSON.stringify(row[field]) !== JSON.stringify(value)) error(5, `${id}: ${field} is ${JSON.stringify(row[field])}, expected ${JSON.stringify(value)}`);
    }
    if (isInt(row.followers) && typeof row.engagementPct === "number") {
      const got = estimateUnit("tiktok", row.followers, row.engagementPct).midCents;
      if (got !== mid) error(5, `${id}: the formula gives mid ${got}, expected ${mid}`);
    }
  }

  // Rule 8: managers.
  try {
    const managers = readJson(path.join(dataDir, "managers.json")) as Array<{ id?: unknown }>;
    const ids = Array.isArray(managers) ? managers.map((m) => m.id) : [];
    if (ids.length !== 2 || !MANAGER_IDS.every((id) => ids.includes(id))) error(8, `managers.json must hold exactly ${MANAGER_IDS.join(" and ")}`);
  } catch (e) {
    error(8, `managers.json cannot be read: ${(e as Error).message}`);
  }

  // Rules 9 and 10: seed offers, played through the real loader and state machine.
  try {
    const dataset = loadDataset(dataDir);
    const seedRows = loadSeedRows(dataDir);
    const bootMs = Date.parse("2026-12-12T16:12:30.000Z");
    const offers = [];
    for (const row of seedRows) {
      const profile = dataset.byId.get(row.creatorId);
      if (!profile || profile.card.lane !== "roster") {
        error(9, `seed ${row.id}: the creator ${row.creatorId} is not in the roster`);
        continue;
      }
      if (row.deliverable.type !== DELIVERABLE_BY_PLATFORM[profile.card.platform]) error(9, `seed ${row.id}: the deliverable type does not match the platform`);
      if (row.brief.text.length < 5) error(9, `seed ${row.id}: brief.text is shorter than 5 chars`);
      for (const step of row.script) {
        if (step.priceCents !== undefined && !isValidPrice(step.priceCents)) error(9, `seed ${row.id}: the price ${step.priceCents} is not a valid step`);
      }
      try {
        offers.push(offerFromSeed(row, dataset, bootMs));
      } catch (e) {
        error(9, (e as Error).message);
      }
    }
    if (seedRows.length === 0) warn("data/seed/offers.json is missing or empty");
    const totals = computeDeal("cmp_demo", offers).totals;
    const expected = { subtotalCents: 550000, platformFeeCents: 55000, totalCents: 605000, withheldTotalCents: 9000, copyrightContracts: 1, servicesAgreements: 1, budgetLeftCents: 595000 };
    for (const [field, value] of Object.entries(expected)) {
      const got = totals[field as keyof typeof totals];
      if (got !== value) error(10, `cmp_demo ${field} is ${String(got)}, expected ${value}`);
    }
  } catch (e) {
    error(9, `the loader or the seed file fails: ${(e as Error).message.slice(0, 400)}`);
  }

  // Rule 11: briefs.json.
  const briefsPath = path.join(dataDir, "seed", "briefs.json");
  if (!existsSync(briefsPath)) {
    error(11, "data/seed/briefs.json is missing");
  } else {
    const briefs = readJson(briefsPath) as { samples?: Array<Record<string, unknown>>; testSet?: Array<Record<string, unknown>> };
    const samples = briefs.samples ?? [];
    const all = [...samples, ...(briefs.testSet ?? [])];
    const ids = all.map((b) => b.id);
    if (new Set(ids).size !== ids.length) error(11, "brief ids are not unique");
    for (const brief of all) {
      if (!isString(brief.text) || brief.text.length < 5 || brief.text.length > 2000) error(11, `brief ${String(brief.id)}: text is not 5 to 2 000 chars`);
    }
    for (const sample of samples) {
      if (!isString(sample.label) || sample.label.length > 24) error(11, `sample ${String(sample.id)}: label is missing or longer than 24 chars`);
    }
    const s01 = samples.find((b) => b.id === "s01");
    const blank = s01?.blank as { start?: unknown; end?: unknown } | undefined;
    if (!s01) error(11, "s01 is missing");
    else if (s01.lang !== "ro") error(11, "s01 must have lang ro");
    else if (!blank || !isInt(blank.start) || !isInt(blank.end) || blank.start < 0 || blank.end <= blank.start || !isString(s01.text) || blank.end > s01.text.length) {
      error(11, "s01 must have a blank inside its text");
    }
  }

  // Warnings and the matrix.
  matrix(roster.rows, "roster");
  if (index) matrix(index.rows, "index");
  const cities = new Set(roster.rows.map((row) => row.city).filter(isString));
  if (cities.size < 8) warn(`roster: only ${cities.size} distinct cities`);
  const captions = new Map<string, string>();
  for (const row of [...roster.rows, ...(index?.rows ?? [])]) {
    if (!Array.isArray(row.recentCaptions)) continue;
    for (const caption of row.recentCaptions) {
      if (!isString(caption)) continue;
      const first = captions.get(caption);
      if (first !== undefined && first !== row.id) warn(`caption repeated across rows: "${caption}" (${first}, ${row.id})`);
      else captions.set(caption, row.id);
    }
  }

  console.log(`\nroster: ${roster.rows.length} rows (${roster.version}); index: ${index ? `${index.rows.length} rows (${index.version})` : "no file"}; cities: ${cities.size}`);
  console.log(`\nwarnings: ${warnings.length}`);
  for (const message of warnings) console.log(`  warn  ${message}`);
  console.log(`errors: ${errors.length}`);
  for (const message of errors) console.log(`  ERROR ${message}`);
  console.log(errors.length === 0 ? "data:check passed" : "data:check FAILED");
  process.exit(errors.length === 0 ? 0 : 1);
}

main();
