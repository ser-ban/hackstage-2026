// GET /api/campaigns/:campaignId/deal: computed from the campaign's offers on every request.
import type { FastifyInstance } from "fastify";
import { DealDocumentsSchema } from "../../shared/contracts";
import { computeDeal } from "../../shared/money";
import { checked, type AppContext } from "../context";

export function registerCampaignRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/campaigns/:campaignId/deal", async (request) => {
    const { campaignId } = request.params as { campaignId: string };
    // An unknown campaign answers 200 with state "empty".
    return checked(ctx, DealDocumentsSchema, computeDeal(campaignId, ctx.store.all()), "GET /api/campaigns/:campaignId/deal");
  });
}
