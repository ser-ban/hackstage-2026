// Authority is supplied data: read from the roster file and passed through. These tests hold the two
// promises made about it: every place that returns a creator carries the file's value unchanged, and
// nothing that ranks, levels, prices or prompts reads it.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Offer, ParsedBrief } from "../../shared/contracts";
import { candidateLine } from "../ai/prompts";
import { buildApp } from "../app";
import { Matcher } from "../match/matcher";
import { EMPTY_BRIEF } from "../match/parser";
import { studioRosterFits } from "../match/studio-fits";
import { DEFAULT_DATA_DIR, loadDataset, profileOf, type Dataset } from "./dataset";

const dataset = loadDataset();
const brief: ParsedBrief = {
  ...EMPTY_BRIEF,
  kind: "brief",
  niches: ["music", "fitness"],
  platforms: ["tiktok"],
  cities: ["București", "Cluj"],
  budgetCents: 1200000,
  keywords: ["festival"],
};

/** The same dataset with every Authority value replaced by one fixed number: a different set of supplied values. */
function withOtherValues(source: Dataset): Dataset {
  const swap = <T extends { row: { authority: number }; card: { authority: number } }>(profile: T): T => ({
    ...profile,
    row: { ...profile.row, authority: 0 },
    card: { ...profile.card, authority: 0 },
  });
  const roster = source.roster.map(swap);
  const index = source.index.map(swap);
  return { ...source, roster, index, byId: new Map([...roster, ...index].map((profile) => [profile.card.id, profile])) };
}

describe("authority: read from the data file", () => {
  it("every row has an integer from 0 to 100, and the card and the profile repeat it unchanged", () => {
    const file = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "roster.json"), "utf8")) as { rows: { id: string; authority: unknown }[] };
    expect(file.rows).toHaveLength(dataset.roster.length);
    for (const row of file.rows) {
      expect(Number.isInteger(row.authority)).toBe(true);
      expect(row.authority).toBeGreaterThanOrEqual(0);
      expect(row.authority).toBeLessThanOrEqual(100);
      const loaded = dataset.byId.get(row.id)!;
      expect(loaded.card.authority).toBe(row.authority);
      expect(profileOf(loaded).authority).toBe(row.authority);
    }
  });

  it("a row without it does not load", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "authority-"));
    try {
      const file = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "roster.json"), "utf8")) as { rows: Record<string, unknown>[] };
      delete file.rows[0].authority;
      writeFileSync(path.join(dir, "roster.json"), JSON.stringify(file));
      writeFileSync(path.join(dir, "managers.json"), readFileSync(path.join(DEFAULT_DATA_DIR, "managers.json")));
      expect(() => loadDataset(dir)).toThrow(/authority/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("authority: carried wherever a creator is returned", () => {
  const matcher = new Matcher(dataset);
  const value = (id: string) => dataset.byId.get(id)!.row.authority;

  it("candidates and shortlist items", () => {
    const { candidates } = matcher.match(brief);
    expect(candidates.length).toBeGreaterThan(0);
    const list = matcher.shortlist(brief, candidates.map((v) => v.entry.profile.card.id), Date.now());
    expect(list.roster.length).toBeGreaterThan(0);
    for (const item of list.roster) expect(item.creator.authority).toBe(value(item.creator.id));
  });

  it("offers, the studio's roster fits and the likeness list", async () => {
    const app = await buildApp({ holdResults: false, webDist: "/nonexistent" });
    try {
      const offers = (await app.inject({ method: "GET", url: "/api/offers" })).json().offers as Offer[];
      expect(offers.length).toBeGreaterThan(0);
      for (const offer of offers) expect(offer.creator.authority).toBe(value(offer.creator.id));
      const likeness = (await app.inject({ method: "GET", url: "/api/likeness?managerId=mgr_label" })).json() as { creators: { creatorId: string; authority: number }[] };
      expect(likeness.creators.length).toBeGreaterThan(0);
      for (const item of likeness.creators) expect(item.authority).toBe(value(item.creatorId));
    } finally {
      await app.close();
    }
    const fits = studioRosterFits(dataset, "mgr_label", "energetic");
    expect(fits.fits.length).toBeGreaterThan(0);
    for (const fit of fits.fits) expect(fit.creator.authority).toBe(value(fit.creator.id));
  });

  it("an offer saved before the field existed is read back with the file's value", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "authority-offers-"));
    try {
      const first = await buildApp({ holdResults: false, webDist: "/nonexistent", persistDir: dir });
      await first.inject({ method: "POST", url: "/api/offers/off_seed_diana/actions", payload: { actor: "manager", type: "view" } });
      await first.close();
      const file = path.join(dir, "offers.json");
      const saved = JSON.parse(readFileSync(file, "utf8")) as { creator: Record<string, unknown> }[];
      for (const offer of saved) delete offer.creator.authority;
      writeFileSync(file, JSON.stringify(saved));

      const second = await buildApp({ holdResults: false, webDist: "/nonexistent", persistDir: dir });
      const offers = (await second.inject({ method: "GET", url: "/api/offers" })).json().offers as Offer[];
      await second.close();
      expect(offers).toHaveLength(saved.length);
      for (const offer of offers) expect(offer.creator.authority).toBe(value(offer.creator.id));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("authority: display data only", () => {
  it("the matcher gives the same candidates, order, fit levels and anchors whatever the values are", () => {
    const strip = (list: ReturnType<Matcher["shortlist"]>) =>
      list.roster.map((item) => ({ id: item.creator.id, rank: item.rank, fit: item.fitLevel, anchor: item.anchorCents, inBudget: item.inBudgetPick, reason: item.reason }));
    const run = (source: Dataset) => {
      const matcher = new Matcher(source);
      const { coverage, candidates } = matcher.match(brief);
      const ids = candidates.map((v) => v.entry.profile.card.id);
      return { coverage, ids, scores: candidates.map((v) => v.score), list: strip(matcher.shortlist(brief, ids, 0)) };
    };
    const other = withOtherValues(dataset);
    expect(other.roster.some((profile, i) => profile.card.authority !== dataset.roster[i].card.authority)).toBe(true);
    expect(run(other)).toEqual(run(dataset));
  });

  it("the line a candidate gets in the model prompt does not carry it", () => {
    const matcher = new Matcher(dataset);
    const { candidates } = matcher.match(brief);
    const verdict = candidates[0];
    const line = candidateLine("c1", verdict);
    const marked = { ...verdict, entry: { ...verdict.entry, profile: { ...verdict.entry.profile, card: { ...verdict.entry.profile.card, authority: 7 }, row: { ...verdict.entry.profile.row, authority: 7 } } } };
    expect(candidateLine("c1", marked)).toBe(line);
    expect(line.toLowerCase()).not.toContain("authority");
  });
});
