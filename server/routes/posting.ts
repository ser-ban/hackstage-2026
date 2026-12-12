// GET /api/offers/:id/posting-times: when to post the agreed content of an accepted offer, and
// why (docs/15-content-addon.md section 18). A suggestion, never a measurement. A saved sample
// answers first; else one small model call; else a plain rule of thumb. The answer for an offer
// is kept for the life of the process, so a page that polls never calls the model twice.
import type { FastifyInstance } from "fastify";
import { PostingTimesSchema, type PostingTimes } from "../../shared/contracts";
import { checked, HttpError, type AppContext } from "../context";
import { generatePosting } from "../posting/generate";
import { postingInputFor } from "../posting/input";
import { SavedPostings } from "../posting/saved";

export interface PostingRouteOptions {
  dataDir?: string;
  /** Read the saved samples of <dataDir>/cache/posting. Default true. */
  savedRuns?: boolean;
}

const MODEL_ROUTE = { config: { rateLimit: { max: 20, timeWindow: 60_000 } } };

export function registerPostingRoutes(app: FastifyInstance, ctx: AppContext, options: PostingRouteOptions = {}): void {
  const saved = options.dataDir && (options.savedRuns ?? true) ? SavedPostings.load(options.dataDir) : null;
  const kept = new Map<string, PostingTimes>();
  const running = new Map<string, Promise<PostingTimes>>();

  app.get("/api/offers/:id/posting-times", MODEL_ROUTE, async (request) => {
    const { id } = request.params as { id: string };
    const offer = ctx.store.get(id);
    if (!offer) throw new HttpError(404, "not_found", `No offer with the id ${id}.`);
    if (offer.status !== "accepted") throw new HttpError(409, "not_accepted", "Posting times are suggested once the offer is accepted.");

    const known = kept.get(id);
    if (known) return checked(ctx, PostingTimesSchema, known, "GET /api/offers/:id/posting-times", true);
    // Two pages asking at once share one call.
    let job = running.get(id);
    if (!job) {
      const input = postingInputFor(offer, ctx.dataset);
      job = generatePosting(input, { ai: ctx.ai, saved }).then((made) => {
        const answer: PostingTimes = { offerId: id, source: made.source, lang: input.lang, platform: input.platform, windows: made.windows };
        // A rule of thumb is not kept: the next request tries the model again once it is back.
        if (made.source === "ai") kept.set(id, answer);
        return answer;
      });
      running.set(id, job);
      void job.finally(() => running.delete(id));
    }
    return checked(ctx, PostingTimesSchema, await job, "GET /api/offers/:id/posting-times", true);
  });

  // A reset puts the offers back: the kept answers go with them.
  app.addHook("onResponse", async (request, reply) => {
    if (request.method === "POST" && request.url.startsWith("/api/admin/reset") && reply.statusCode < 300) kept.clear();
  });
}
