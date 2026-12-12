// Offers: list (the polled endpoint), get, create (idempotent on id), actions (the state machine).
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  CreateOfferRequestSchema,
  OfferActionRequestSchema,
  OfferSchema,
  OffersResponseSchema,
} from "../../shared/contracts";
import { checked, HttpError, parseBody, type AppContext } from "../context";

const ListQuerySchema = z.object({
  inbox: z.enum(["mgr_label", "mgr_agency", "independent"]).optional(),
  campaignId: z.string().min(1).optional(),
});

export function registerOfferRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/offers", async (request) => {
    const query = parseBody(ListQuerySchema, request.query);
    return checked(
      ctx,
      OffersResponseSchema,
      { offers: ctx.store.list(query), version: ctx.store.version, bootId: ctx.bootId },
      "GET /api/offers",
    );
  });

  app.get("/api/offers/:id", async (request) => {
    const { id } = request.params as { id: string };
    const offer = ctx.store.get(id);
    if (!offer) throw new HttpError(404, "not_found", `No offer with the id ${id}.`);
    return checked(ctx, OfferSchema, offer, "GET /api/offers/:id");
  });

  app.post("/api/offers", async (request, reply) => {
    // The same id again, with any body, returns the existing offer with 200.
    const rawId = (request.body as { id?: unknown } | null | undefined)?.id;
    const existing = typeof rawId === "string" ? ctx.store.get(rawId) : undefined;
    if (existing) return checked(ctx, OfferSchema, existing, "POST /api/offers");

    const body = parseBody(CreateOfferRequestSchema, request.body);
    const result = ctx.store.create(body);
    if (!result.ok) throw new HttpError(result.status, result.code, result.message);
    reply.code(result.created ? 201 : 200);
    return checked(ctx, OfferSchema, result.offer, "POST /api/offers");
  });

  app.post("/api/offers/:id/actions", async (request) => {
    const { id } = request.params as { id: string };
    const body = parseBody(OfferActionRequestSchema, request.body);
    const result = ctx.store.act(id, body);
    if (result === null) throw new HttpError(404, "not_found", `No offer with the id ${id}.`);
    if (!result.ok) {
      const current = ctx.store.get(id);
      // Every 409 carries the current offer.
      throw new HttpError(result.status, result.code, result.message, result.status === 409 ? { offer: current } : undefined);
    }
    return checked(ctx, OfferSchema, result.offer, "POST /api/offers/:id/actions");
  });
}
