import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ParseResponseSchema, ShortlistSchema } from "../../shared/contracts";
import { Matcher } from "../match/matcher";
import { loadDataset } from "../store/dataset";
import { parseKey, ResultCache, shortlistKey, type CacheFile } from "./cache";
import { BriefPipeline } from "./pipeline";
import { AiRuntime } from "./runtime";
import { ALIASES } from "./schemas";
import { FAKE_ENV, fakeAdapter } from "./testing";

const dataset = loadDataset();
const matcher = new Matcher(dataset);
const S01 = dataset.sampleBriefs[0].text;
const versions = { dataVersion: dataset.dataVersion, promptVersion: "test-prompts" };

const modelBrief = {
  kind: "brief", lang: "ro", title: "Lansare băutură energizantă", summary: "Lansare înainte de sezonul de festivaluri.",
  product: "băutură energizantă", niches: ["music", "fitness"], platforms: ["tiktok"], platformStrict: false,
  cities: ["București", "Cluj"], audience: "18-24", budgetCents: 1200000, creatorCount: null, tiers: [],
  talent: "any", keywords: ["festival"], outOfScope: null,
};
const picks = (n: number, word: string) => ({
  roster: Array.from({ length: n }, (_, i) => ({ id: ALIASES[i], reason: `${word} pentru brief.`, evidence: ["niche"], caveat: null })),
  index: [],
});

describe("cache keys", () => {
  it("parse: case, diacritics, whitespace and trailing punctuation do not matter", () => {
    expect(parseKey("Lansăm o băutură  energizantă.")).toBe(parseKey("  lansam o bautura energizanta"));
    expect(parseKey("Lansăm o băutură energizantă!?")).toBe(parseKey("LANSĂM O BĂUTURĂ\nENERGIZANTĂ"));
    expect(parseKey("Lansăm o băutură energizantă")).not.toBe(parseKey("Lansăm o băutură energizantă fără zahăr"));
  });

  it("shortlist: key order of the brief and the order of the ids do not matter; the content does", () => {
    const brief = matcher.parseText(S01);
    const shuffled = Object.fromEntries(Object.entries(brief).reverse()) as typeof brief;
    expect(shortlistKey(brief, ["b", "a", "c"])).toBe(shortlistKey(shuffled, ["c", "b", "a", "a"]));
    expect(shortlistKey(brief, ["a", "b"])).not.toBe(shortlistKey(brief, ["a", "c"]));
    expect(shortlistKey(brief, ["a"])).not.toBe(shortlistKey({ ...brief, budgetCents: 1 }, ["a"]));
  });
});

describe("memory cache", () => {
  it("a successful live answer is stored; the same brief answers identically without a call, as cached", async () => {
    const adapter = fakeAdapter([{ kind: "ok", data: modelBrief }, { kind: "ok", data: picks(8, "Potrivit") }, { kind: "ok", data: picks(8, "Altceva") }]);
    const ai = new AiRuntime({ env: FAKE_ENV, adapters: [adapter] });
    const pipeline = new BriefPipeline(matcher, ai, undefined, new ResultCache(versions));

    const first = ParseResponseSchema.parse(await pipeline.parse(S01, Date.now()));
    expect(first).toMatchObject({ source: "ai", cached: false });
    const again = ParseResponseSchema.parse(await pipeline.parse(`  ${S01.toUpperCase()}  `, Date.now()));
    expect(again).toMatchObject({ source: "ai", provider: "openai", cached: true });
    expect({ ...again, cached: false, tookMs: 0 }).toEqual({ ...first, tookMs: 0 });
    expect(adapter.requests).toHaveLength(1);

    const ids = first.candidates.map((c) => c.id);
    const list = ShortlistSchema.parse(await pipeline.shortlist(first.brief, ids, Date.now()));
    expect(list).toMatchObject({ source: "ai", cached: false });
    for (let i = 0; i < 3; i += 1) {
      const repeat = ShortlistSchema.parse(await pipeline.shortlist(first.brief, [...ids].reverse(), Date.now()));
      expect(repeat.cached).toBe(true);
      expect({ ...repeat, cached: false, tookMs: 0 }).toEqual({ ...list, tookMs: 0 });
    }
    expect(adapter.requests).toHaveLength(2);
    expect(ai.stats().cacheHits).toBe(4);

    // cache_only still serves what is cached; anything else comes from the matcher.
    ai.setMode("cache_only");
    expect(await pipeline.parse(S01, Date.now())).toMatchObject({ source: "ai", cached: true });
    expect(await pipeline.parse("Căutăm creatori de food din Iași.", Date.now())).toMatchObject({ source: "fallback", cached: false });
    expect(adapter.requests).toHaveLength(2);
  });

  it("a fallback answer is never stored", async () => {
    const adapter = fakeAdapter([{ kind: "provider_error" }]);
    const pipeline = new BriefPipeline(matcher, new AiRuntime({ env: FAKE_ENV, adapters: [adapter] }), undefined, new ResultCache(versions));
    expect(await pipeline.parse(S01, Date.now())).toMatchObject({ source: "fallback", cached: false });
    expect(await pipeline.parse(S01, Date.now())).toMatchObject({ source: "fallback", cached: false });
  });
});

describe("committed cache", () => {
  const makeFile = async (): Promise<CacheFile> => {
    const adapter = fakeAdapter([{ kind: "ok", data: modelBrief }, { kind: "ok", data: picks(8, "Potrivit") }]);
    const pipeline = new BriefPipeline(matcher, new AiRuntime({ env: FAKE_ENV, adapters: [adapter] }));
    const parse = await pipeline.parse(S01, Date.now());
    const shortlist = await pipeline.shortlist(parse.brief, parse.candidates.map((c) => c.id), Date.now());
    return { ...versions, sampleId: "s01", text: S01, warmedAt: new Date().toISOString(), parse, shortlist };
  };

  it("a file made with the same data and prompts answers with no key at all", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "cache-"));
    try {
      const file = await makeFile();
      writeFileSync(path.join(dir, "s01.json"), JSON.stringify(file));
      writeFileSync(path.join(dir, "broken.json"), "{nope");
      const cache = new ResultCache(versions);
      expect(cache.loadCommitted(dir)).toEqual({ loaded: 1, skipped: 1 });

      const ai = new AiRuntime({ env: {} });
      const pipeline = new BriefPipeline(matcher, ai, undefined, cache);
      const parse = await pipeline.parse(S01, Date.now());
      expect(parse).toMatchObject({ source: "ai", provider: "openai", cached: true });
      expect(parse.brief).toEqual(file.parse.brief);
      const list = await pipeline.shortlist(parse.brief, parse.candidates.map((c) => c.id), Date.now());
      expect(list).toMatchObject({ source: "ai", cached: true });
      expect(list.roster).toEqual(file.shortlist.roster);
      expect(ai.stats()).toMatchObject({ cacheHits: 2, modelCalls: 0 });
      // The product phrase typed over: a new text, not in the cache.
      expect(await pipeline.parse(S01.replace("o băutură energizantă fără zahăr", "un baton proteic"), Date.now())).toMatchObject({ source: "fallback", cached: false });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("a file made with other data or other prompts is ignored", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "cache-"));
    try {
      const file = await makeFile();
      writeFileSync(path.join(dir, "old-prompts.json"), JSON.stringify({ ...file, promptVersion: "older" }));
      writeFileSync(path.join(dir, "old-data.json"), JSON.stringify({ ...file, dataVersion: "roster-older" }));
      const cache = new ResultCache(versions);
      expect(cache.loadCommitted(dir)).toEqual({ loaded: 0, skipped: 2 });
      expect(cache.getParse(S01)).toBeNull();
      expect(new ResultCache(versions).loadCommitted(path.join(dir, "missing"))).toEqual({ loaded: 0, skipped: 0 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
