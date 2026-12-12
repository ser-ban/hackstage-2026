// Likeness and consent (docs/15-content-addon.md section 15).
// GET   /api/likeness?managerId=mgr_label   the records of one manager's roster
// PATCH /api/likeness/:creatorId            { consent?, excluded?, until? }
// The manager is named in the query, as in the inbox: this demo has no sign-in. A creator with no
// manager holds their own record: `managerId=independent` on the PATCH, as the inbox names that
// view. The list answers for a manager's roster only. What is on file (face, voice) is read from
// data/media/ and cannot be set here. No money in either answer.
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MANAGER_IDS } from "../../shared/constants";
import { LikenessPatchRequestSchema, LikenessRosterItemSchema, LikenessRosterSchema } from "../../shared/contracts";
import { checked, HttpError, parseBody, type AppContext } from "../context";

const QuerySchema = z.object({
  managerId: z.enum(MANAGER_IDS).default("mgr_label"),
});

const PatchQuerySchema = z.object({
  managerId: z.enum([...MANAGER_IDS, "independent"]).default("mgr_label"),
});

export function registerLikenessRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/likeness", async (request) => {
    const query = parseBody(QuerySchema, request.query);
    return checked(ctx, LikenessRosterSchema, { managerId: query.managerId, creators: ctx.likeness.roster(query.managerId) }, "GET /api/likeness");
  });

  app.patch("/api/likeness/:creatorId", async (request) => {
    const { creatorId } = request.params as { creatorId: string };
    const query = parseBody(PatchQuerySchema, request.query);
    const body = parseBody(LikenessPatchRequestSchema, request.body);
    const item = ctx.likeness.patch(query.managerId === "independent" ? null : query.managerId, creatorId, body);
    if (item === null) throw new HttpError(404, "not_found", `No creator with the id ${creatorId} on this roster.`);
    return checked(ctx, LikenessRosterItemSchema, item, "PATCH /api/likeness/:creatorId");
  });
}
