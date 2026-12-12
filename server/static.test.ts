import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app";

let app: FastifyInstance;
let dist: string;

beforeAll(async () => {
  dist = mkdtempSync(path.join(tmpdir(), "web-dist-"));
  mkdirSync(path.join(dist, "assets"));
  writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>app</title>");
  writeFileSync(path.join(dist, "assets", "app.js"), "console.log('app');");
  app = await buildApp({ fixtureDelays: false, webDist: dist });
});
afterAll(async () => {
  await app.close();
  rmSync(dist, { recursive: true, force: true });
});

describe("static serving of the built web app", () => {
  it("serves index.html at / and built files by path", async () => {
    const root = await app.inject({ method: "GET", url: "/" });
    expect(root.statusCode).toBe(200);
    expect(root.body).toContain("<title>app</title>");
    expect(root.headers["x-robots-tag"]).toBe("noindex");
    const asset = await app.inject({ method: "GET", url: "/assets/app.js" });
    expect(asset.statusCode).toBe(200);
    expect(asset.body).toContain("console.log");
  });

  it("answers every other non-/api GET with index.html (single-page fallback)", async () => {
    for (const url of ["/brand", "/brand/c/cmp_demo/summary", "/inbox/o/off_demo_tavo?view=mgr_label", "/ops"]) {
      const res = await app.inject({ method: "GET", url });
      expect(res.statusCode).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(res.body).toContain("<title>app</title>");
    }
  });

  it("keeps the error envelope for unknown /api routes", async () => {
    const res = await app.inject({ method: "GET", url: "/api/nope" });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe("not_found");
    const post = await app.inject({ method: "POST", url: "/brand" });
    expect(post.statusCode).toBe(404);
  });
});
