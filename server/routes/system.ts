// GET /api/health, /api/meta, /api/field.
import type { FastifyInstance } from "fastify";
import {
  APP_NAME,
  DELIVERABLE_BY_PLATFORM,
  LANE_CODE,
  MANAGER_COMMISSION_BPS,
  NICHES,
  PLATFORM_CODE,
  PLATFORM_FEE_BPS,
  WITHHOLDING_BPS,
} from "../../shared/constants";
import { FieldResponseSchema, HealthSchema, MetaSchema, type FieldTuple } from "../../shared/contracts";
import { checked, type AppContext } from "../context";

export function registerSystemRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/health", async () =>
    checked(
      ctx,
      HealthSchema,
      {
        ok: true as const,
        appName: APP_NAME,
        sha: ctx.sha,
        bootId: ctx.bootId,
        uptimeS: Math.max(0, Math.round((Date.now() - ctx.startedAtMs) / 1000)),
        aiMode: ctx.ai.mode,
        provider: ctx.ai.provider,
        rosterSize: ctx.dataset.roster.length,
        indexSize: ctx.dataset.index.length,
      },
      "GET /api/health",
    ),
  );

  app.get("/api/meta", async () =>
    checked(
      ctx,
      MetaSchema,
      {
        appName: APP_NAME,
        niches: [...NICHES],
        deliverableTypes: { ...DELIVERABLE_BY_PLATFORM },
        rates: {
          platformFeeBps: PLATFORM_FEE_BPS,
          withholdingBps: WITHHOLDING_BPS,
          managerCommissionBps: MANAGER_COMMISSION_BPS,
        },
        managers: ctx.dataset.managers,
        sampleBriefs: ctx.dataset.sampleBriefs,
        briefTemplates: ctx.dataset.briefTemplates,
        rosterSize: ctx.dataset.roster.length,
        indexSize: ctx.dataset.index.length,
      },
      "GET /api/meta",
    ),
  );

  // Every profile in both lanes; computed once, the dataset does not change after boot.
  const nodes: FieldTuple[] = [...ctx.dataset.roster, ...ctx.dataset.index].map((profile) => [
    profile.card.id,
    NICHES.indexOf(profile.card.niches[0]),
    PLATFORM_CODE[profile.card.platform],
    profile.card.followers,
    LANE_CODE[profile.card.lane],
  ]);
  const field = checked(ctx, FieldResponseSchema, { nodes }, "GET /api/field");
  app.get("/api/field", async () => field);
}
