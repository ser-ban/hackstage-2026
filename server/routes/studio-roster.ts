// GET /api/studio/roster-fits?mood=<text>&managerId=mgr_label
// The Song studio asks which of the label's own signed creators fit a song's mood. Plain code,
// read only, and no money field in the answer (the contract shape is strict).
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MANAGER_IDS } from "../../shared/constants";
import { StudioRosterFitsSchema } from "../../shared/contracts";
import { checked, parseBody, type AppContext } from "../context";
import { studioRosterFits } from "../match/studio-fits";

const QuerySchema = z.object({
  mood: z.string().trim().min(2).max(200),
  managerId: z.enum(MANAGER_IDS).default("mgr_label"),
});

export function registerStudioRosterRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/studio/roster-fits", async (request) => {
    const query = parseBody(QuerySchema, request.query);
    return checked(ctx, StudioRosterFitsSchema, studioRosterFits(ctx.dataset, query.managerId, query.mood), "GET /api/studio/roster-fits");
  });
}
