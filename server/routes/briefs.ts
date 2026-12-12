// POST /api/briefs/parse and POST /api/shortlists. Fixture behaviour for now; never 5xx.
import type { FastifyInstance } from "fastify";
import {
  ParseRequestSchema,
  ParseResponseSchema,
  ShortlistRequestSchema,
  ShortlistSchema,
} from "../../shared/contracts";
import { checked, parseBody, sleep, type AppContext } from "../context";
import {
  FIXTURE_PARSE_DELAY_MS,
  FIXTURE_SHORTLIST_DELAY_MS,
  fixtureParse,
  fixtureShortlist,
} from "../match/fixture";

const MODEL_ROUTE = { config: { rateLimit: { max: 20, timeWindow: 60_000 } } };

export function registerBriefRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post("/api/briefs/parse", MODEL_ROUTE, async (request) => {
    const startedAt = Date.now();
    parseBody(ParseRequestSchema, request.body);
    if (ctx.fixtureDelays) await sleep(FIXTURE_PARSE_DELAY_MS);
    return checked(ctx, ParseResponseSchema, fixtureParse(ctx.dataset, startedAt), "POST /api/briefs/parse", true);
  });

  app.post("/api/shortlists", MODEL_ROUTE, async (request) => {
    const startedAt = Date.now();
    const body = parseBody(ShortlistRequestSchema, request.body);
    if (ctx.fixtureDelays) await sleep(FIXTURE_SHORTLIST_DELAY_MS);
    return checked(
      ctx,
      ShortlistSchema,
      fixtureShortlist(ctx.dataset, body.brief, body.candidateIds, startedAt),
      "POST /api/shortlists",
      true,
    );
  });
}
