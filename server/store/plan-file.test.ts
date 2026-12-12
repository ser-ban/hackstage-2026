import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, OffersResponseSchema } from "../../shared/contracts";
import { buildApp } from "../app";
import { planPersistence } from "./plan-file";

const options = { holdResults: false, webDist: "/nonexistent", committedCache: false };
const tmp = () => mkdtempSync(path.join(tmpdir(), "persist-"));
const PLAN = "/api/offers/off_demo_tavo/content-plan";

describe("DATA_DIR after a redeploy", () => {
  it("an offers file written by an older build that no longer parses falls back to the seed, without crashing", async () => {
    const dir = tmp();
    try {
      // Valid JSON, but offers in a shape this build does not know (fields missing, an unknown status).
      writeFileSync(path.join(dir, "offers.json"), JSON.stringify([{ id: "off_old_1", status: "withdrawn", price: 1200 }, { id: "off_old_2" }]));
      const app = await buildApp({ ...options, persistDir: dir });
      const offers = OffersResponseSchema.parse((await app.inject({ method: "GET", url: "/api/offers" })).json()).offers;
      expect(offers).toHaveLength(23);
      expect(offers.some((offer) => offer.id === "off_old_1")).toBe(false);
      expect((await app.inject({ method: "GET", url: "/api/health" })).statusCode).toBe(200);
      // The next change replaces the old file with one this build can read.
      await app.inject({ method: "POST", url: "/api/offers/off_seed_diana/actions", payload: { actor: "manager", type: "view" } });
      await app.close();
      expect(JSON.parse(readFileSync(path.join(dir, "offers.json"), "utf8"))).toHaveLength(23);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("content plans, the approval and the media policy survive a restart", async () => {
    const dir = tmp();
    try {
      const first = await buildApp({ ...options, persistDir: dir });
      const created = ContentPlanSchema.parse((await first.inject({ method: "GET", url: PLAN })).json());
      const approved = await first.inject({ method: "POST", url: `${PLAN}/actions`, payload: { actor: "manager", type: "approve", conceptId: created.concepts[1].id } });
      expect(approved.statusCode).toBe(200);
      const policy = await first.inject({ method: "POST", url: `${PLAN}/actions`, payload: { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" } });
      expect(policy.statusCode).toBe(200);
      const before = ContentPlanSchema.parse(policy.json());
      await first.close();
      expect(existsSync(path.join(dir, "content-plans.json"))).toBe(true);
      expect(existsSync(path.join(dir, "content-plans.json.tmp"))).toBe(false);

      const second = await buildApp({ ...options, persistDir: dir });
      const after = ContentPlanSchema.parse((await second.inject({ method: "GET", url: PLAN })).json());
      expect(after.createdAt).toBe(before.createdAt);
      expect(after.concepts).toEqual(before.concepts);
      expect(after.approvedConceptId).toBe(created.concepts[1].id);
      expect(after.approvedAt).toBe(before.approvedAt);
      expect(after.mediaPolicy).toBe("preview_allowed");
      // A second approve is still refused after the restart.
      const again = await second.inject({ method: "POST", url: `${PLAN}/actions`, payload: { actor: "manager", type: "approve", conceptId: created.concepts[0].id } });
      expect(again.statusCode).toBe(409);
      await second.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("the admin reset clears the persisted files as well as memory", async () => {
    const dir = tmp();
    try {
      const app = await buildApp({ ...options, persistDir: dir });
      const created = ContentPlanSchema.parse((await app.inject({ method: "GET", url: PLAN })).json());
      await app.inject({ method: "POST", url: `${PLAN}/actions`, payload: { actor: "manager", type: "approve", conceptId: created.concepts[0].id } });
      await app.inject({ method: "POST", url: "/api/offers/off_seed_diana/actions", payload: { actor: "manager", type: "decline" } });
      const reset = await app.inject({ method: "POST", url: "/api/admin/reset", payload: { includeDemoCampaign: false } });
      expect(reset.json()).toEqual({ ok: true, offers: 21 });
      await app.close();

      const offersOnDisk = JSON.parse(readFileSync(path.join(dir, "offers.json"), "utf8")) as Array<{ id: string; status: string }>;
      expect(offersOnDisk).toHaveLength(21);
      expect(offersOnDisk.find((offer) => offer.id === "off_seed_diana")?.status).toBe("sent");
      expect(JSON.parse(readFileSync(path.join(dir, "content-plans.json"), "utf8"))).toEqual([]);

      // After the restart the reset state is what comes back: no demo campaign, no plan.
      const next = await buildApp({ ...options, persistDir: dir });
      expect(OffersResponseSchema.parse((await next.inject({ method: "GET", url: "/api/offers" })).json()).offers).toHaveLength(21);
      expect((await next.inject({ method: "GET", url: PLAN })).statusCode).toBe(404);
      await next.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("planPersistence", () => {
  it("is off without DATA_DIR", () => {
    expect(planPersistence(undefined, () => true)).toBeUndefined();
  });

  it("skips plans of an older shape, plans without an accepted offer, and marks a lost job as failed", async () => {
    const dir = tmp();
    try {
      const app = await buildApp({ ...options, persistDir: dir });
      const plan = ContentPlanSchema.parse((await app.inject({ method: "GET", url: PLAN })).json());
      await app.close();
      const running = { ...plan, preview: { ...plan.preview, status: "rendering" } };
      const orphan = { ...plan, offerId: "off_gone" };
      writeFileSync(path.join(dir, "content-plans.json"), JSON.stringify([running, orphan, { offerId: "off_old", ideas: ["one"] }, "nonsense"]));

      const loaded = planPersistence(dir, (offerId) => offerId === "off_demo_tavo");
      expect(loaded?.initial.map((p) => p.offerId)).toEqual(["off_demo_tavo"]);
      expect(loaded?.initial[0].preview.status).toBe("failed");

      writeFileSync(path.join(dir, "content-plans.json"), "{broken");
      expect(planPersistence(dir, () => true)?.initial).toEqual([]);
      // The server still starts on that file.
      const again = await buildApp({ ...options, persistDir: dir });
      expect((await again.inject({ method: "GET", url: PLAN })).statusCode).toBe(200);
      await again.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
