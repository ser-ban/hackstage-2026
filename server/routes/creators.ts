// GET /api/creators/:id (the id arrives URL-encoded; Fastify decodes it).
import type { FastifyInstance } from "fastify";
import { HttpError, type AppContext } from "../context";
import { profileOf } from "../store/dataset";

export function registerCreatorRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/creators/:id", async (request) => {
    const { id } = request.params as { id: string };
    const profile = ctx.dataset.byId.get(id) ?? ctx.dataset.byId.get(id.toLowerCase());
    if (!profile) throw new HttpError(404, "not_found", `No creator with the id ${id}.`);
    // profileOf parses against CreatorProfileSchema: an index profile can carry no money field.
    return profileOf(profile);
  });
}
