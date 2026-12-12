// Admin routes, guarded by the header x-admin-token when ADMIN_TOKEN is set.
import type { FastifyInstance, FastifyRequest } from "fastify";
import {
  AdminResetRequestSchema,
  AdminResetResponseSchema,
  AdminStatsSchema,
  AiModeRequestSchema,
  AiModeResponseSchema,
} from "../../shared/contracts";
import { checked, HttpError, parseBody, type AppContext } from "../context";

export function registerAdminRoutes(app: FastifyInstance, ctx: AppContext): void {
  const guard = async (request: FastifyRequest) => {
    if (ctx.adminToken === null) return;
    if (request.headers["x-admin-token"] !== ctx.adminToken) {
      throw new HttpError(401, "unauthorized", "The admin token is missing or wrong.");
    }
  };

  app.post("/api/admin/reset", { preHandler: guard }, async (request) => {
    const body = parseBody(AdminResetRequestSchema, request.body ?? undefined);
    const offers = ctx.store.reset(body?.includeDemoCampaign ?? true);
    return checked(ctx, AdminResetResponseSchema, { ok: true as const, offers }, "POST /api/admin/reset");
  });

  app.post("/api/admin/ai-mode", { preHandler: guard }, async (request) => {
    const body = parseBody(AiModeRequestSchema, request.body);
    ctx.ai.mode = body.mode;
    return checked(ctx, AiModeResponseSchema, { mode: ctx.ai.mode }, "POST /api/admin/ai-mode");
  });

  // No model call exists yet: the counters are real and empty.
  app.get("/api/admin/stats", { preHandler: guard }, async () =>
    checked(
      ctx,
      AdminStatsSchema,
      { calls: [], breaker: "closed" as const, cacheHits: 0, modelCalls: 0 },
      "GET /api/admin/stats",
    ),
  );
}
