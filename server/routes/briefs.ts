// POST /api/briefs/parse and POST /api/shortlists: the model step when it is live, else the plain-code matcher.
// Neither endpoint ever answers 5xx: any failure degrades to a result with source "fallback".
import type { FastifyInstance } from "fastify";
import {
  ParseRequestSchema,
  ParseResponseSchema,
  ShortlistRequestSchema,
  ShortlistSchema,
  type Coverage,
  type ParseResponse,
  type Shortlist,
} from "../../shared/contracts";
import { checked, parseBody, sleep, type AppContext } from "../context";
import { COVERAGE_MESSAGES } from "../match/matcher";
import { EMPTY_BRIEF } from "../match/parser";

const MODEL_ROUTE = { config: { rateLimit: { max: 20, timeWindow: 60_000 } } };

// An instant answer is held to these durations so the match visual always has time to play
// (docs/05-ai-pipeline.md section 2).
export const MIN_PARSE_MS = 700;
export const MIN_SHORTLIST_MS = 2_500;

async function hold(ctx: AppContext, startedAt: number, minMs: number): Promise<void> {
  const left = minMs - (Date.now() - startedAt);
  if (ctx.holdResults && left > 0) await sleep(left);
}

export function registerBriefRoutes(app: FastifyInstance, ctx: AppContext): void {
  const emptyCoverage = (): Coverage => ({
    level: "none",
    strictMatches: 0,
    considered: 0,
    rosterSize: ctx.dataset.roster.length,
    indexSize: ctx.dataset.index.length,
    relaxed: [],
    message: COVERAGE_MESSAGES.noCandidates,
  });

  app.post("/api/briefs/parse", MODEL_ROUTE, async (request) => {
    const startedAt = Date.now();
    const body = parseBody(ParseRequestSchema, request.body);
    let result: ParseResponse;
    try {
      result = await ctx.pipeline.parse(body.text, startedAt);
    } catch (error) {
      console.error("[match] parse failed; answering an empty fallback.", error);
      result = { brief: EMPTY_BRIEF, coverage: emptyCoverage(), candidates: [], source: "fallback", provider: null, cached: false, tookMs: 0 };
    }
    await hold(ctx, startedAt, MIN_PARSE_MS);
    result.tookMs = Math.max(0, Date.now() - startedAt);
    return checked(ctx, ParseResponseSchema, result, "POST /api/briefs/parse", true);
  });

  app.post("/api/shortlists", MODEL_ROUTE, async (request) => {
    const startedAt = Date.now();
    const body = parseBody(ShortlistRequestSchema, request.body);
    let result: Shortlist;
    try {
      result = await ctx.pipeline.shortlist(body.brief, body.candidateIds, startedAt);
    } catch (error) {
      console.error("[match] shortlist failed; answering an empty fallback.", error);
      result = { roster: [], index: [], coverage: emptyCoverage(), source: "fallback", provider: null, tookMs: 0, cached: false };
    }
    await hold(ctx, startedAt, MIN_SHORTLIST_MS);
    result.tookMs = Math.max(0, Date.now() - startedAt);
    return checked(ctx, ShortlistSchema, result, "POST /api/shortlists", true);
  });
}
