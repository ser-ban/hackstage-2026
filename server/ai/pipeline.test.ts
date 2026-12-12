import { describe, expect, it } from "vitest";
import { ParseResponseSchema, ShortlistSchema, type ParsedBrief } from "../../shared/contracts";
import { Matcher } from "../match/matcher";
import { EMPTY_BRIEF } from "../match/parser";
import { loadDataset } from "../store/dataset";
import type { CallTimeouts } from "./calls";
import { applyGuards, guardWords, mentionsMoney, numbersAreKnown, renderEvidence } from "./guards";
import { BriefPipeline } from "./pipeline";
import { candidateLine } from "./prompts";
import { AiRuntime } from "./runtime";
import { ALIASES } from "./schemas";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "./testing";

const dataset = loadDataset();
const matcher = new Matcher(dataset);
// Short timeouts so a hanging provider fails the test quickly.
const timeouts: CallTimeouts = { parseMs: 40, parseRetryMs: 30, rerankMs: 60, rerankRetryWithinMs: 30, rerankTotalMs: 100 };
const S01 = dataset.sampleBriefs[0].text;

function setup(steps: FakeStep[], env: Record<string, string> = FAKE_ENV) {
  const adapter = fakeAdapter(steps);
  const ai = new AiRuntime({ env, adapters: [adapter] });
  return { adapter, ai, pipeline: new BriefPipeline(matcher, ai, timeouts) };
}

const modelBrief = {
  kind: "brief", lang: "ro", title: "Lansare băutură energizantă", summary: "Lansare înainte de sezonul de festivaluri.",
  product: "băutură energizantă fără zahăr", niches: ["music", "fitness"], platforms: ["tiktok"], platformStrict: false,
  cities: ["București", "Cluj", "Constanța"], audience: "18-24", budgetCents: 1200000, creatorCount: null, tiers: [],
  talent: "any", keywords: ["Festival", "sală", "antrenament"], outOfScope: null,
};
const brief: ParsedBrief = { ...EMPTY_BRIEF, kind: "brief", lang: "ro", niches: ["music", "fitness"], platforms: ["tiktok"], cities: ["Cluj"], budgetCents: 1200000 };
const ids = matcher.match(brief).candidates.map((v) => v.entry.profile.card.id);
const sent = (() => {
  const { roster, index } = matcher.judgeCandidates(brief, ids);
  return [...roster, ...index];
})();
const aliasOf = (id: string) => ALIASES[sent.findIndex((v) => v.entry.profile.card.id === id)];
const pick = (id: string, reason: string, evidence: string[] = ["cap1"], caveat: string | null = null) => ({ id: aliasOf(id), reason, evidence, caveat });
const goodOutput = {
  roster: [
    pick("tiktok:tavo", "Artist trap din București, cu scene mari de festival.", ["bio", "city"]),
    pick("tiktok:ada.solc", "Studentă din Cluj care filmează antrenamente la 6 dimineața.", ["cap1"]),
    pick("tiktok:kaiser.nord", "Trap din București, backstage la concerte."),
  ],
  index: [],
};

describe("call 1: parse", () => {
  it("live: the model's brief is cut to the contract and the plain filter picks the candidates", async () => {
    const { pipeline, adapter } = setup([{ kind: "ok", data: modelBrief }]);
    const res = ParseResponseSchema.parse(await pipeline.parse(S01, Date.now()));
    expect(res).toMatchObject({ source: "ai", provider: "openai", cached: false });
    expect(res.brief.niches).toEqual(["music", "fitness"]);
    expect(res.brief.keywords).toEqual(["festival", "sala", "antrenament"]);
    expect(res.candidates.map((c) => c.id)).toContain("tiktok:tavo");
    expect(res.coverage.level).toBe("good");
    expect(adapter.requests).toHaveLength(1);
    expect(adapter.requests[0].user).toContain(S01);
    expect(adapter.requests[0].timeoutMs).toBe(40);
  });

  it.each([
    ["timeout", { kind: "hang" }],
    ["provider_error", { kind: "provider_error" }],
    ["invalid_output (not JSON)", { kind: "invalid_json" }],
    ["invalid_output (wrong shape)", { kind: "ok", data: { kind: "brief" } }],
  ] as Array<[string, FakeStep]>)("%s twice falls back to the heuristic parser", async (_name, step) => {
    const { pipeline, adapter, ai } = setup([step]);
    const res = ParseResponseSchema.parse(await pipeline.parse(S01, Date.now()));
    expect(res).toMatchObject({ source: "fallback", provider: null });
    expect(res.brief.kind).toBe("brief");
    expect(res.candidates.map((c) => c.id)).toContain("tiktok:ada.solc");
    // One attempt and exactly one retry, the retry with its own shorter timeout.
    expect(adapter.requests.map((r) => r.timeoutMs)).toEqual([40, 30]);
    expect(ai.stats().modelCalls).toBe(2);
  });

  it("a failed first attempt is retried once and the retry's answer is used", async () => {
    const { pipeline, adapter } = setup([{ kind: "provider_error" }, { kind: "ok", data: modelBrief }]);
    const res = await pipeline.parse(S01, Date.now());
    expect(res.source).toBe("ai");
    expect(adapter.requests).toHaveLength(2);
  });

  it("not_a_brief from the model answers with empty defaults and no candidates", async () => {
    const { pipeline } = setup([{ kind: "ok", data: { ...modelBrief, kind: "not_a_brief", lang: "en" } }]);
    const res = ParseResponseSchema.parse(await pipeline.parse("hello there", Date.now()));
    expect(res.brief).toEqual({ ...EMPTY_BRIEF, lang: "en" });
    expect(res.candidates).toEqual([]);
    expect(res.source).toBe("ai");
  });

  it("cache_only, or no key: the model is never called", async () => {
    const off = setup([{ kind: "ok", data: modelBrief }], { ...FAKE_ENV, AI_MODE: "cache_only" });
    expect((await off.pipeline.parse(S01, Date.now())).source).toBe("fallback");
    expect((await off.pipeline.shortlist(brief, ids, Date.now())).source).toBe("fallback");
    expect(off.adapter.requests).toHaveLength(0);
    const noKey = new BriefPipeline(matcher, new AiRuntime({ env: {} }), timeouts);
    expect((await noKey.parse(S01, Date.now())).source).toBe("fallback");
  });
});

describe("call 2: rerank", () => {
  it("live: aliases map back to the candidates, data is re-read, chips are rendered by the server", async () => {
    const { pipeline, adapter } = setup([{ kind: "ok", data: goodOutput }]);
    const res = ShortlistSchema.parse(await pipeline.shortlist(brief, ids, Date.now()));
    expect(res).toMatchObject({ source: "ai", provider: "openai", cached: false });
    expect(res.roster.map((item) => item.creator.id)).toEqual(["tiktok:tavo", "tiktok:ada.solc", "tiktok:kaiser.nord"]);
    const [tavo, ada] = res.roster;
    expect(tavo).toMatchObject({ rank: 1, reasonSource: "ai", reason: "Artist trap din București, cu scene mari de festival.", fitLevel: "strong", anchorCents: 400000 });
    expect(tavo.creator).toEqual(dataset.byId.get("tiktok:tavo")!.card);
    expect(tavo.evidence.map((chip) => chip.kind)).toEqual(["bio", "city"]);
    expect(ada.evidence).toEqual([{ kind: "caption", label: "\"6 dimineața, sala goală, cel mai bun antrenament\"" }]);
    // The request carries aliases and facts, one line per candidate, under the static alias enum.
    const user = adapter.requests[0].user;
    expect(user).toContain(`${aliasOf("tiktok:ada.solc")} | roster | creator | TikTok | 205k | fitness, lifestyle | Cluj | ER 4.1% | managed: no | from 1500 EUR | bio: `);
    expect(user).not.toContain("ada.solc");
    expect(adapter.requests[0].timeoutMs).toBe(60);
  });

  it("a timeout is not retried: the naive order with template reasons answers", async () => {
    const { pipeline, adapter } = setup([{ kind: "hang" }]);
    const res = ShortlistSchema.parse(await pipeline.shortlist(brief, ids, Date.now()));
    expect(res).toMatchObject({ source: "fallback", provider: null });
    expect(res.roster).toHaveLength(8);
    expect(res.roster.every((item) => item.reasonSource === "template")).toBe(true);
    expect(adapter.requests).toHaveLength(1);
  });

  it.each([
    ["provider_error", { kind: "provider_error" }],
    ["invalid_output", { kind: "ok", data: { roster: "none" } }],
  ] as Array<[string, FakeStep]>)("a fast %s is retried once; a second failure falls back", async (_name, step) => {
    const failing = setup([step]);
    const res = await failing.pipeline.shortlist(brief, ids, Date.now());
    expect(res.source).toBe("fallback");
    expect(res.roster.length).toBeGreaterThan(0);
    expect(failing.adapter.requests).toHaveLength(2);

    const recovering = setup([step, { kind: "ok", data: goodOutput }]);
    expect((await recovering.pipeline.shortlist(brief, ids, Date.now())).source).toBe("ai");
    expect(recovering.adapter.requests).toHaveLength(2);
  });

  it("a slow failure is not retried", async () => {
    const { pipeline, adapter } = setup([{ kind: "provider_error", delayMs: 45 }]);
    expect((await pipeline.shortlist(brief, ids, Date.now())).source).toBe("fallback");
    expect(adapter.requests).toHaveLength(1);
  });

  it("two failed calls open the breaker: the next brief does not reach the provider", async () => {
    const { pipeline, adapter, ai } = setup([{ kind: "hang" }]);
    await pipeline.shortlist(brief, ids, Date.now());
    await pipeline.shortlist(brief, ids, Date.now());
    expect(ai.stats().breaker).toBe("open");
    const calls = adapter.requests.length;
    expect((await pipeline.shortlist(brief, ids, Date.now())).source).toBe("fallback");
    expect((await pipeline.parse(S01, Date.now())).source).toBe("fallback");
    expect(adapter.requests).toHaveLength(calls);
  });
});

describe("guards on a call 2 result", () => {
  const lines = sent.map((v, i) => candidateLine(ALIASES[i], v));
  const sizes = { roster: 8, index: 0 };
  const run = (roster: unknown[]) => applyGuards({ output: { roster, index: [] } as never, sent, lines, brief, sizes });
  const tavoAt = sent.findIndex((v) => v.entry.profile.card.id === "tiktok:tavo");

  it("Id: an alias beyond the number sent, an unknown alias or a duplicate is dropped", () => {
    const beyond = ALIASES[sent.length] ?? "c40";
    const out = run([
      pick("tiktok:tavo", "Artist cu scene mari de festival."),
      { id: beyond, reason: "Nu există.", evidence: ["bio"], caveat: null },
      { id: "c99", reason: "Nu există.", evidence: ["bio"], caveat: null },
      pick("tiktok:tavo", "A doua oară."),
      pick("tiktok:ada.solc", "Antrenamente pentru studenți."),
      pick("tiktok:kaiser.nord", "Trap din București."),
    ]);
    expect(out.dropped).toBe(sent.length < 40 ? 3 : 2);
    expect(out.roster.map((p) => p.v.entry.profile.card.id)).toEqual(["tiktok:tavo", "tiktok:ada.solc", "tiktok:kaiser.nord"]);
  });

  it("Lane: an item goes to the lane its data says, whatever array the model used", () => {
    const out = applyGuards({
      output: { roster: [], index: [pick("tiktok:tavo", "Artist."), pick("tiktok:ada.solc", "Fitness."), pick("tiktok:kaiser.nord", "Trap.")] } as never,
      sent, lines, brief, sizes,
    });
    expect(out.index).toEqual([]);
    expect(out.roster).toHaveLength(3);
  });

  it("Money: a currency word or sign replaces the reason with a template", () => {
    expect(mentionsMoney("Tarif de la 4000 EUR")).toBe(true);
    expect(mentionsMoney("costă 500 de lei")).toBe(true);
    expect(mentionsMoney("€200")).toBe(true);
    expect(mentionsMoney("Neuronii și europenii")).toBe(false);
    const out = run([pick("tiktok:tavo", "Artist potrivit, de la 4000 EUR."), pick("tiktok:ada.solc", "Fitness."), pick("tiktok:kaiser.nord", "Trap.")]);
    expect(out.replaced).toBe(1);
    expect(out.roster[0].ai).toBeUndefined();
    const list = matcher.assemble(brief, matcher.coverageFor(brief, sent.length), out, { source: "ai", provider: "openai", startedAt: Date.now() });
    expect(list.roster[0]).toMatchObject({ reasonSource: "template" });
    expect(list.roster[0].reason).not.toMatch(/EUR/);
    expect(list.roster[1].reasonSource).toBe("ai");
  });

  it("Number: a digit sequence that is neither on the candidate's line nor in the brief replaces the reason", () => {
    expect(numbersAreKnown("Public 18-24, ER 3.5%", lines[tavoAt], JSON.stringify(brief))).toBe(true);
    expect(numbersAreKnown("Are 97 de concerte pe an", lines[tavoAt], JSON.stringify(brief))).toBe(false);
    expect(guardWords({ id: "c01", reason: "Are 900k urmăritori.", evidence: [], caveat: null }, lines[tavoAt], "{}")).toBeNull();
  });

  it("Length: a long reason is cut at a word boundary; a link or a handle becomes a template", () => {
    const long = `${"foarte potrivit pentru brief ".repeat(9)}acum`;
    const words = guardWords({ id: "c01", reason: long, evidence: [], caveat: "x ".repeat(80) }, lines[tavoAt], "{}");
    expect(words!.reason.length).toBeLessThanOrEqual(180);
    expect(words!.reason.endsWith("…")).toBe(true);
    expect(words!.caveat!.length).toBeLessThanOrEqual(120);
    expect(guardWords({ id: "c01", reason: "Vezi @tavo pe https://example.com", evidence: [], caveat: null }, lines[tavoAt], "{}")).toBeNull();
  });

  it("Evidence render: chips come from the data; an empty field is skipped; none left means niche", () => {
    const tavo = sent[tavoAt];
    expect(renderEvidence(["cap1", "city", "engagement", "reach"], tavo)).toEqual([
      { kind: "caption", label: "\"Repetiții pentru sezonul de festivaluri, setul nou e gata\"" },
      { kind: "city", label: "București" },
      { kind: "engagement", label: "3.5% engagement" },
    ]);
    const bio = renderEvidence(["bio"], tavo)[0];
    expect(bio.kind).toBe("bio");
    expect(bio.label.length).toBeLessThanOrEqual(64);
    expect(renderEvidence([], tavo)).toEqual([{ kind: "niche", label: "music" }]);
    const noCity = [...dataset.roster].find((p) => p.card.city === null)!;
    const verdict = matcher.judgeCandidates(brief, [noCity.card.id]).roster[0];
    expect(renderEvidence(["city"], verdict)[0].kind).toBe("niche");
  });

  it("Count: fewer than 3 valid roster picks are filled from the naive order up to 4; more than the size are cut", () => {
    const few = run([pick("tiktok:ada.solc", "Fitness.")]);
    expect(few.roster).toHaveLength(4);
    expect(few.roster[0].ai).toBeDefined();
    expect(few.roster.slice(1, 3).every((p) => p.ai === undefined)).toBe(true);
    const many = run(sent.slice(0, 12).map((v) => ({ id: ALIASES[sent.indexOf(v)], reason: "Potrivit.", evidence: ["niche"], caveat: null })));
    expect(many.roster).toHaveLength(8);
  });

  it("Mix: a list with no managed profile gets the best-scored managed candidate in its last place", () => {
    const independents = sent.filter((v) => v.entry.profile.card.manager === null).slice(0, 4);
    const out = run(independents.map((v) => ({ id: ALIASES[sent.indexOf(v)], reason: "Potrivit.", evidence: ["niche"], caveat: null })));
    expect(out.roster).toHaveLength(4);
    expect(out.roster.slice(0, 3).every((p) => p.v.entry.profile.card.manager === null)).toBe(true);
    expect(out.roster[3].v.entry.profile.card.manager).not.toBeNull();
    expect(out.roster[3].ai).toBeUndefined();
  });

  it("Fit level and Label: set by code; ai items say ai, template items say template", () => {
    const out = run([pick("tiktok:tavo", "Artist.", ["bio"], "Nu este din Cluj."), pick("tiktok:ada.solc", "Fitness."), pick("tiktok:kaiser.nord", "Trap.")]);
    const list = ShortlistSchema.parse(matcher.assemble(brief, matcher.coverageFor(brief, sent.length), out, { source: "ai", provider: "openai", startedAt: Date.now() }));
    expect(list.roster[0]).toMatchObject({ fitLevel: "partial", caveat: "Nu este din Cluj.", reasonSource: "ai" });
    expect(list.roster[1]).toMatchObject({ fitLevel: "strong", caveat: null, reasonSource: "ai" });
  });
});
