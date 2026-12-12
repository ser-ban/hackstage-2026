import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { ContentPlanSchema } from "../../shared/contracts";
import { buildApp } from "../app";
import { conceptTexts, hasBannedWord } from "../content/guards";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ fixtureDelays: false, webDist: "/nonexistent" });
});
afterAll(async () => {
  await app.close();
});

const get = (url: string) => app.inject({ method: "GET", url });
const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
const planUrl = (id: string) => `/api/offers/${id}/content-plan`;
const approve = (id: string, actor: string, conceptId = "k2") => post(`${planUrl(id)}/actions`, { actor, type: "approve", conceptId });

describe("GET /api/offers/:id/content-plan", () => {
  it("an accepted offer gets a plan with three distinct formats, in the brief's language", async () => {
    const res = await get(planUrl("off_demo_tavo"));
    expect(res.statusCode).toBe(200);
    const plan = ContentPlanSchema.parse(res.json());
    expect(plan).toMatchObject({
      offerId: "off_demo_tavo",
      source: "fallback",
      lang: "ro",
      approvedConceptId: null,
      approvedAt: null,
      preview: { status: "none", kind: null, url: null, posterUrl: null, saved: false },
    });
    expect(plan.concepts.map((concept) => concept.id)).toEqual(["k1", "k2", "k3"]);
    expect(new Set(plan.concepts.map((concept) => concept.format)).size).toBe(3);
    const text = plan.concepts.flatMap(conceptTexts);
    expect(text.join("\n")).toContain("ZMEU Energy");
    expect(text.join("\n")).toContain("TAVO");
    expect(text.some(hasBannedWord)).toBe(false);
    expect(text.join("\n")).not.toMatch(/€|\bEUR\b/);
  });

  it("the stored plan is returned on later calls", async () => {
    const first = (await get(planUrl("off_demo_ada"))).json();
    const second = (await get(planUrl("off_demo_ada"))).json();
    expect(second).toEqual(first);
    expect(ContentPlanSchema.parse(first).lang).toBe("ro");
  });

  it("an English brief gets an English plan", async () => {
    const plan = ContentPlanSchema.parse((await get(planUrl("off_seed_oana"))).json());
    expect(plan.lang).toBe("en");
    expect(plan.concepts[0].whyItFits).toContain("posts about");
  });

  it("an offer that is not accepted answers 409 not_accepted", async () => {
    for (const id of ["off_seed_veda", "off_seed_cosmin", "off_seed_irina"]) {
      const res = await get(planUrl(id));
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("not_accepted");
    }
  });

  it("an unknown offer answers 404", async () => {
    const res = await get(planUrl("off_nope"));
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe("not_found");
  });
});

describe("POST /api/offers/:id/content-plan/actions", () => {
  it("the brand cannot approve: 409 not_your_turn", async () => {
    const res = await approve("off_demo_tavo", "brand");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("not_your_turn");
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).approvedConceptId).toBeNull();
  });

  it("the manager approves once; a second approve answers 409 invalid_transition", async () => {
    const first = await approve("off_demo_tavo", "manager", "k2");
    expect(first.statusCode).toBe(200);
    const plan = ContentPlanSchema.parse(first.json());
    expect(plan.approvedConceptId).toBe("k2");
    expect(plan.approvedAt).not.toBeNull();

    for (const conceptId of ["k2", "k3"]) {
      const again = await approve("off_demo_tavo", "manager", conceptId);
      expect(again.statusCode).toBe(409);
      expect(again.json().error.code).toBe("invalid_transition");
      expect(again.json().error.details.plan.approvedConceptId).toBe("k2");
    }
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).approvedConceptId).toBe("k2");
    // The brand is still not the one who approves.
    expect((await approve("off_demo_tavo", "brand")).json().error.code).toBe("not_your_turn");
  });

  it("approving creates the plan when it was never read", async () => {
    const res = await approve("off_seed_oana", "manager", "k1");
    expect(res.statusCode).toBe(200);
    expect(ContentPlanSchema.parse(res.json()).approvedConceptId).toBe("k1");
  });

  it("a non-accepted offer answers 409 not_accepted, a bad body 400", async () => {
    const res = await approve("off_seed_veda", "manager");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("not_accepted");
    expect((await approve("off_demo_ada", "manager", "k9")).statusCode).toBe(400);
    expect((await post(`${planUrl("off_demo_ada")}/actions`, { actor: "manager", type: "edit", conceptId: "k1" })).statusCode).toBe(400);
  });
});

describe("POST /api/offers/:id/content-plan/preview (layer 2, not built)", () => {
  it("answers 409 preview_unavailable and leaves the preview at none", async () => {
    const res = await post(`${planUrl("off_demo_tavo")}/preview`, { actor: "manager" });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("preview_unavailable");
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).preview.status).toBe("none");
  });
});

describe("reset", () => {
  it("POST /api/admin/reset clears the plans with the offers", async () => {
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).approvedConceptId).toBe("k2");
    expect((await post("/api/admin/reset")).statusCode).toBe(200);
    const plan = ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json());
    expect(plan.approvedConceptId).toBeNull();
    expect(plan.approvedAt).toBeNull();
    expect((await approve("off_demo_tavo", "manager", "k3")).statusCode).toBe(200);
  });

  it("a stage reset removes the demo offers, and their plans with them", async () => {
    expect((await post("/api/admin/reset", { includeDemoCampaign: false })).statusCode).toBe(200);
    expect((await get(planUrl("off_demo_tavo"))).statusCode).toBe(404);
    expect((await post("/api/admin/reset")).statusCode).toBe(200);
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).approvedConceptId).toBeNull();
  });

  it("a failed reset (wrong token) clears nothing", async () => {
    const guarded = await buildApp({ fixtureDelays: false, webDist: "/nonexistent", adminToken: "secret" });
    try {
      const approveRes = await guarded.inject({ method: "POST", url: `${planUrl("off_demo_ada")}/actions`, payload: { actor: "manager", type: "approve", conceptId: "k1" } });
      expect(approveRes.statusCode).toBe(200);
      expect((await guarded.inject({ method: "POST", url: "/api/admin/reset" })).statusCode).toBe(401);
      expect((await guarded.inject({ method: "GET", url: planUrl("off_demo_ada") })).json().approvedConceptId).toBe("k1");
      expect((await guarded.inject({ method: "POST", url: "/api/admin/reset", headers: { "x-admin-token": "secret" } })).statusCode).toBe(200);
      expect((await guarded.inject({ method: "GET", url: planUrl("off_demo_ada") })).json().approvedConceptId).toBeNull();
    } finally {
      await guarded.close();
    }
  });
});
