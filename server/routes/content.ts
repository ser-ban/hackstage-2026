// The content plan of an accepted offer (docs/15-content-addon.md section 3): read (created on
// the first call), approve (the manager, once), preview (layer 2, not built: always unavailable).
import type { FastifyInstance } from "fastify";
import {
  ContentPlanActionRequestSchema,
  ContentPlanSchema,
  ContentPreviewRequestSchema,
  type Offer,
} from "../../shared/contracts";
import { contentInputFor } from "../content/input";
import { ContentPlanStore } from "../content/plans";
import { checked, HttpError, parseBody, type AppContext } from "../context";

const RESET_PATH = "/api/admin/reset";

export function registerContentRoutes(app: FastifyInstance, ctx: AppContext, plans: ContentPlanStore = new ContentPlanStore()): void {
  /** 404 for an unknown offer, 409 `not_accepted` unless it is accepted. */
  const acceptedOffer = (id: string): Offer => {
    const offer = ctx.store.get(id);
    if (!offer) throw new HttpError(404, "not_found", `No offer with the id ${id}.`);
    if (offer.status !== "accepted") {
      throw new HttpError(409, "not_accepted", "The content plan opens when the offer is accepted.");
    }
    return offer;
  };

  // Reset clears the plans with the offers. The plans live in this file's store, so the reset
  // is observed here rather than in the admin route.
  app.addHook("onResponse", async (request, reply) => {
    if (request.method === "POST" && request.url.split("?")[0] === RESET_PATH && reply.statusCode === 200) plans.clear();
  });

  app.get("/api/offers/:id/content-plan", async (request) => {
    const { id } = request.params as { id: string };
    const offer = acceptedOffer(id);
    const plan = await plans.getOrCreate(contentInputFor(offer, ctx.dataset));
    return checked(ctx, ContentPlanSchema, plan, "GET /api/offers/:id/content-plan", true);
  });

  app.post("/api/offers/:id/content-plan/actions", async (request) => {
    const { id } = request.params as { id: string };
    const body = parseBody(ContentPlanActionRequestSchema, request.body);
    const offer = acceptedOffer(id);
    const current = await plans.getOrCreate(contentInputFor(offer, ctx.dataset));
    // The brand never acts on the plan, before or after the manager has.
    if (body.actor !== "manager") {
      const message = body.type === "approve" ? "Only the manager approves a concept." : "Only the manager allows a generated preview.";
      throw new HttpError(409, "not_your_turn", message, { plan: current });
    }
    if (body.type === "set_media_policy") {
      const plan = plans.setMediaPolicy(id, body.mediaPolicy);
      if (plan === null) throw new HttpError(409, "invalid_transition", "The content plan was reset. Open it again.");
      return checked(ctx, ContentPlanSchema, plan, "POST /api/offers/:id/content-plan/actions", true);
    }
    const result = plans.approve(id, body.conceptId);
    if (result === null) throw new HttpError(409, "invalid_transition", "The content plan was reset. Open it again.");
    if (!result.ok) throw new HttpError(409, result.code, result.message, { plan: result.plan });
    return checked(ctx, ContentPlanSchema, result.plan, "POST /api/offers/:id/content-plan/actions", true);
  });

  // Layer 2. Generation is opt-in: the endpoint refuses until the manager has allowed a preview.
  // After that it needs an approved concept, and then a provider or a saved clip, which do not
  // exist yet, so the last answer is always "unavailable" and the web renders no button.
  app.post("/api/offers/:id/content-plan/preview", async (request) => {
    const { id } = request.params as { id: string };
    parseBody(ContentPreviewRequestSchema, request.body);
    const offer = acceptedOffer(id);
    const plan = await plans.getOrCreate(contentInputFor(offer, ctx.dataset));
    if (plan.mediaPolicy !== "preview_allowed") {
      throw new HttpError(409, "preview_not_allowed", "The manager has not allowed generated media for this deal.", { plan });
    }
    if (plan.approvedConceptId === null) {
      throw new HttpError(409, "not_approved", "A preview needs an approved concept.", { plan });
    }
    throw new HttpError(409, "preview_unavailable", "No preview is available for this content plan.", { plan });
  });
}
