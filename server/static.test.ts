import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  mkdirSync(path.join(dist, "hero"));
  writeFileSync(path.join(dist, "hero", "film.mp4"), Buffer.alloc(1000, 7));
  app = await buildApp({ holdResults: false, webDist: dist });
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

  it("serves the film of the first page with a week of cache and answers range requests", async () => {
    const whole = await app.inject({ method: "GET", url: "/hero/film.mp4" });
    expect(whole.statusCode).toBe(200);
    expect(whole.headers["content-type"]).toBe("video/mp4");
    expect(whole.headers["cache-control"]).toBe("public, max-age=604800");
    expect(whole.headers["accept-ranges"]).toBe("bytes");
    const part = await app.inject({ method: "GET", url: "/hero/film.mp4", headers: { range: "bytes=100-199" } });
    expect(part.statusCode).toBe(206);
    expect(part.headers["content-range"]).toBe("bytes 100-199/1000");
    expect(part.rawPayload.length).toBe(100);
    // Other built files keep the default: a browser asks again each time.
    const asset = await app.inject({ method: "GET", url: "/assets/app.js" });
    expect(asset.headers["cache-control"]).not.toContain("604800");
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

describe("write-through persistence (DATA_DIR)", () => {
  it("writes atomically and falls back to the seed when the file cannot be read", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "offers-"));
    try {
      writeFileSync(path.join(dir, "offers.json"), "{not json");
      const app = await buildApp({ holdResults: false, webDist: "/nonexistent", persistDir: dir, committedCache: false });
      const before = (await app.inject({ method: "GET", url: "/api/offers" })).json();
      expect(before.offers).toHaveLength(23);
      await app.inject({ method: "POST", url: "/api/offers/off_seed_diana/actions", payload: { actor: "manager", type: "view" } });
      await app.close();
      const written = JSON.parse(readFileSync(path.join(dir, "offers.json"), "utf8"));
      expect(written).toHaveLength(23);
      expect(written.find((offer: { id: string }) => offer.id === "off_seed_diana").status).toBe("viewed");
      expect(existsSync(path.join(dir, "offers.json.tmp"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("an unwritable DATA_DIR keeps the offers in memory and the server answering", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "offers-"));
    try {
      const blocked = path.join(dir, "a-file");
      writeFileSync(blocked, "x");
      const app = await buildApp({ holdResults: false, webDist: "/nonexistent", persistDir: path.join(blocked, "nested"), committedCache: false });
      const res = await app.inject({ method: "POST", url: "/api/offers/off_seed_diana/actions", payload: { actor: "manager", type: "view" } });
      expect(res.statusCode).toBe(200);
      expect(res.json().status).toBe("viewed");
      expect((await app.inject({ method: "GET", url: "/api/offers/off_seed_diana" })).json().status).toBe("viewed");
      await app.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reloads the offers of the previous process instead of the seed", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "offers-"));
    try {
      const first = await buildApp({ holdResults: false, webDist: "/nonexistent", persistDir: dir });
      await first.inject({ method: "POST", url: "/api/admin/reset", payload: { includeDemoCampaign: false } });
      const acted = await first.inject({
        method: "POST",
        url: "/api/offers/off_seed_diana/actions",
        payload: { actor: "manager", type: "decline", note: "Nu de data aceasta." },
      });
      expect(acted.json().status).toBe("declined");
      const before = (await first.inject({ method: "GET", url: "/api/offers" })).json();
      await first.close();

      const second = await buildApp({ holdResults: false, webDist: "/nonexistent", persistDir: dir });
      const after = (await second.inject({ method: "GET", url: "/api/offers" })).json();
      await second.close();
      expect(after.offers).toEqual(before.offers);
      expect(after.offers).toHaveLength(21);
      expect(after.bootId).not.toBe(before.bootId);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
