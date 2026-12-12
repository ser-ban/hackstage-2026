// The brief pipeline behind the two endpoints: model call, then plain code, with the matcher as
// the answer whenever the model step is off, slow, failing or invalid. Never throws for a brief.
import type { ParsedBrief, ParseResponse, Shortlist } from "../../shared/contracts";
import type { Matcher } from "../match/matcher";
import type { ResultCache } from "./cache";
import { DEFAULT_TIMEOUTS, parseWithModel, rerankWithModel, type CallTimeouts } from "./calls";
import { applyGuards } from "./guards";
import { candidateLine, rerankUser } from "./prompts";
import type { AiRuntime } from "./runtime";
import { ALIASES } from "./schemas";

export class BriefPipeline {
  constructor(
    private readonly matcher: Matcher,
    private readonly ai: AiRuntime,
    private readonly timeouts: CallTimeouts = DEFAULT_TIMEOUTS,
    /** Without a cache every brief goes to the model or the matcher (`pnpm cache:warm` runs this way). */
    private readonly cache: ResultCache | null = null,
  ) {}

  /** POST /api/briefs/parse: model call 1 (or the heuristic parser), then the plain filter. */
  async parse(text: string, startedAt: number): Promise<ParseResponse> {
    // A cached answer is served in every mode, identical each time; it keeps its stored source.
    const hit = this.cache?.getParse(text);
    if (hit) {
      this.ai.recordCacheHit();
      return { ...hit, cached: true, tookMs: Math.max(0, Date.now() - startedAt) };
    }
    if (this.ai.shouldCallModel()) {
      const parsed = await parseWithModel(this.ai, text, this.timeouts);
      if (parsed) {
        const { coverage, candidates } = this.matcher.match(parsed.brief);
        const response: ParseResponse = {
          brief: parsed.brief,
          coverage,
          candidates: candidates.map((v) => v.entry.profile.card),
          source: "ai",
          provider: parsed.provider,
          cached: false,
          tookMs: Math.max(0, Date.now() - startedAt),
        };
        this.cache?.setParse(text, response);
        return response;
      }
    }
    return this.matcher.parse(text, startedAt);
  }

  /** POST /api/shortlists: model call 2 on exactly the given candidates, guards, or the naive order. */
  async shortlist(brief: ParsedBrief, candidateIds: string[], startedAt: number): Promise<Shortlist> {
    const hit = this.cache?.getShortlist(brief, candidateIds);
    if (hit) {
      this.ai.recordCacheHit();
      return { ...hit, cached: true, tookMs: Math.max(0, Date.now() - startedAt) };
    }
    const { roster, index } = this.matcher.judgeCandidates(brief, candidateIds);
    const sent = [...roster, ...index].slice(0, ALIASES.length);
    if (brief.kind === "not_a_brief" || sent.length === 0 || !this.ai.shouldCallModel()) {
      return this.matcher.shortlist(brief, candidateIds, startedAt);
    }

    const coverage = this.matcher.coverageFor(brief, sent.length);
    const sizes = this.matcher.listSizes();
    const lines = sent.map((v, i) => candidateLine(ALIASES[i], v));
    const answer = await rerankWithModel(this.ai, rerankUser(brief, coverage.level, sizes, lines), this.timeouts);
    if (!answer) return this.matcher.shortlist(brief, candidateIds, startedAt);

    const picks = applyGuards({ output: answer.output, sent, lines, brief, sizes });
    if (picks.replaced > 0 || picks.dropped > 0) {
      console.warn(`[ai] guards: ${picks.replaced} reason(s) replaced with a template, ${picks.dropped} pick(s) dropped.`);
    }
    const response = this.matcher.assemble(brief, coverage, picks, { source: "ai", provider: answer.provider, startedAt });
    this.cache?.setShortlist(brief, candidateIds, response);
    return response;
  }
}
