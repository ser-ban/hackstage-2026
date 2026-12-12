import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { ContentPlanSchema } from "../../shared/contracts";
import { buildApp } from "../app";
import { conceptTexts, hasBannedWord } from "../content/guards";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ webDist: "/nonexistent", committedCache: false });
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
      mediaPolicy: "strategy_only",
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
    for (const id of ["off_seed_diana", "off_seed_cosmin", "off_seed_irina"]) {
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
    const res = await approve("off_seed_diana", "manager");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("not_accepted");
    expect((await approve("off_demo_ada", "manager", "k9")).statusCode).toBe(400);
    expect((await post(`${planUrl("off_demo_ada")}/actions`, { actor: "manager", type: "edit", conceptId: "k1" })).statusCode).toBe(400);
  });
});

describe("media policy and the preview endpoint", () => {
  const setPolicy = (id: string, actor: string, mediaPolicy: string) =>
    post(`${planUrl(id)}/actions`, { actor, type: "set_media_policy", mediaPolicy });
  const preview = (id: string, actor = "manager") => post(`${planUrl(id)}/preview`, { actor });
  const policyOf = async (id: string) => ContentPlanSchema.parse((await get(planUrl(id))).json()).mediaPolicy;

  it("a plan is strategy only by default and the preview endpoint refuses", async () => {
    expect(await policyOf("off_demo_tavo")).toBe("strategy_only");
    const res = await preview("off_demo_tavo", "manager");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("preview_not_allowed");
  });

  it("only the manager starts a preview: the brand answers 409 not_your_turn, whatever the policy", async () => {
    const before = await preview("off_demo_tavo", "brand");
    expect(before.statusCode).toBe(409);
    expect(before.json().error.code).toBe("not_your_turn");
    expect(ContentPlanSchema.parse(before.json().error.details.plan).preview.status).toBe("none");
    await setPolicy("off_demo_tavo", "manager", "preview_allowed");
    expect((await preview("off_demo_tavo", "brand")).json().error.code).toBe("not_your_turn");
    await setPolicy("off_demo_tavo", "manager", "strategy_only");
  });

  it("the brand cannot change the policy: 409 not_your_turn", async () => {
    const res = await setPolicy("off_demo_tavo", "brand", "preview_allowed");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("not_your_turn");
    expect(await policyOf("off_demo_tavo")).toBe("strategy_only");
  });

  it("the manager switches it on; the preview is then unavailable, not refused", async () => {
    const on = await setPolicy("off_demo_tavo", "manager", "preview_allowed");
    expect(on.statusCode).toBe(200);
    expect(ContentPlanSchema.parse(on.json()).mediaPolicy).toBe("preview_allowed");
    // off_demo_tavo has an approved concept (k2) from the tests above. With no provider here the
    // preview is "unavailable" whatever its format: a faceless concept has no video model, and one
    // with the creator on camera has no talking model (TAVO has a face reference).
    const plan = ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json());
    const approved = plan.concepts.find((concept) => concept.id === plan.approvedConceptId)!;
    const res = await preview("off_demo_tavo");
    expect(res.statusCode).toBe(409);
    expect(approved).toBeDefined();
    // The manager is given the creator's face reference; the brand is not, before a preview is shared.
    expect(plan.faceReference).toBeNull();
    expect(ContentPlanSchema.parse((await get(`${planUrl("off_demo_tavo")}?viewer=manager`)).json()).faceReference).toEqual({ url: "/api/media/person/tavo.jpg", kind: "fictional" });
    expect(res.json().error.code).toBe("preview_unavailable");
    expect(plan.preview.status).toBe("none");
    expect(plan.approvedConceptId).toBe("k2");
  });

  it("a concept with the creator on camera can have a preview only when the creator has a face reference", async () => {
    await post("/api/admin/reset");
    for (const id of ["off_demo_ada", "off_seed_oana"]) {
      const plan = ContentPlanSchema.parse((await get(planUrl(id))).json());
      expect(plan.concepts.map((concept) => concept.previewable)).toContain(true);
      expect(plan.concepts.map((concept) => concept.previewable)).toContain(false);
      expect((await setPolicy(id, "manager", "preview_allowed")).statusCode).toBe(200);
    }
    const ada = ContentPlanSchema.parse((await get(planUrl("off_demo_ada"))).json());
    const faceless = ada.concepts.find((concept) => concept.previewable)!;
    expect((await approve("off_demo_ada", "manager", faceless.id)).statusCode).toBe(200);
    expect((await preview("off_demo_ada")).json().error.code).toBe("preview_unavailable");

    const oana = ContentPlanSchema.parse((await get(planUrl("off_seed_oana"))).json());
    const onCamera = oana.concepts.find((concept) => !concept.previewable)!;
    expect((await approve("off_seed_oana", "manager", onCamera.id)).statusCode).toBe(200);
    const res = await preview("off_seed_oana");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("not_previewable");
    await post("/api/admin/reset");
    await approve("off_demo_tavo", "manager", "k2");
  });

  it("allowed but nothing approved: 409 not_approved", async () => {
    expect((await setPolicy("off_demo_ada", "manager", "preview_allowed")).statusCode).toBe(200);
    const res = await preview("off_demo_ada");
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("not_approved");
  });

  it("the manager switches it off again and the endpoint refuses again", async () => {
    const off = await setPolicy("off_demo_tavo", "manager", "strategy_only");
    expect(off.statusCode).toBe(200);
    expect(ContentPlanSchema.parse(off.json()).mediaPolicy).toBe("strategy_only");
    expect((await preview("off_demo_tavo")).json().error.code).toBe("preview_not_allowed");
    expect((await setPolicy("off_demo_tavo", "manager", "maybe")).statusCode).toBe(400);
    expect((await setPolicy("off_seed_diana", "manager", "preview_allowed")).json().error.code).toBe("not_accepted");
  });
});

describe("reset", () => {
  it("POST /api/admin/reset clears the plans with the offers", async () => {
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).approvedConceptId).toBe("k2");
    expect((await post("/api/admin/reset")).statusCode).toBe(200);
    expect((await post(`${planUrl("off_demo_tavo")}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" })).statusCode).toBe(200);
    expect((await post("/api/admin/reset")).statusCode).toBe(200);
    const plan = ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json());
    expect(plan.approvedConceptId).toBeNull();
    expect(plan.approvedAt).toBeNull();
    expect(plan.mediaPolicy).toBe("strategy_only");
    expect((await approve("off_demo_tavo", "manager", "k3")).statusCode).toBe(200);
  });

  it("a stage reset removes the demo offers, and their plans with them", async () => {
    expect((await post("/api/admin/reset", { includeDemoCampaign: false })).statusCode).toBe(200);
    expect((await get(planUrl("off_demo_tavo"))).statusCode).toBe(404);
    expect((await post("/api/admin/reset")).statusCode).toBe(200);
    expect(ContentPlanSchema.parse((await get(planUrl("off_demo_tavo"))).json()).approvedConceptId).toBeNull();
  });

  it("a failed reset (wrong token) clears nothing", async () => {
    const guarded = await buildApp({ webDist: "/nonexistent", committedCache: false, adminToken: "secret" });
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
