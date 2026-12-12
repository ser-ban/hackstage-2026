import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { SongUploadResponseSchema } from "../../shared/contracts";
import { buildApp } from "../app";

const options = { holdResults: false, webDist: "/nonexistent", committedCache: false };
// Not real audio: the server stores and serves bytes, it does not decode them.
const bytes = Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 251));
let dir: string;
let app: FastifyInstance;

const put = (target: FastifyInstance, name: string, body: Buffer, type = "audio/mpeg", token: string | null = "secret") =>
  target.inject({
    method: "PUT",
    url: `/api/admin/media/songs/${name}`,
    payload: body,
    headers: { "content-type": type, ...(token ? { "x-admin-token": token } : {}) },
  });

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "songs-"));
  app = await buildApp({ ...options, persistDir: dir, adminToken: "secret" });
});
afterAll(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("PUT /api/admin/media/songs/:name", () => {
  it("needs the admin token", async () => {
    for (const token of [null, "wrong"]) {
      const res = await put(app, "excerpt.mp3", bytes, "audio/mpeg", token);
      expect([res.statusCode, res.json().error.code]).toEqual([401, "unauthorized"]);
    }
    expect(existsSync(path.join(dir, "songs"))).toBe(false);
  });

  it("stores the file under DATA_DIR/songs and says where it is served", async () => {
    const res = await put(app, "summer-single-01.mp3", bytes);
    expect(res.statusCode).toBe(200);
    expect(SongUploadResponseSchema.parse(res.json())).toEqual({ ok: true, name: "summer-single-01.mp3", bytes: 1000, url: "/api/media/songs/summer-single-01.mp3" });
    expect(readdirSync(path.join(dir, "songs"))).toEqual(["summer-single-01.mp3"]);
    // audio/mp4 with either extension; a second upload replaces the first.
    expect((await put(app, "refren.m4a", bytes, "audio/mp4")).statusCode).toBe(200);
    expect((await put(app, "refren.mp4", bytes, "audio/mp4; codecs=mp4a")).statusCode).toBe(200);
    expect((await put(app, "refren.m4a", bytes.subarray(0, 10), "audio/mp4")).json().bytes).toBe(10);
  });

  it("refuses a bad name, a wrong type, an empty or oversized body", async () => {
    const bad = async (name: string, body: Buffer, type: string) => {
      const res = await put(app, name, body, type);
      return [res.statusCode, res.json().error.code];
    };
    for (const name of ["Song.mp3", "song_one.mp3", "song.wav", "song", "a".repeat(41) + ".mp3", "..%2Fescape.mp3", ".mp3"]) {
      expect(await bad(name, bytes, "audio/mpeg")).toEqual([400, "invalid_request"]);
    }
    expect(await bad("song.mp3", bytes, "audio/mp4")).toEqual([400, "invalid_request"]);
    expect(await bad("song.m4a", bytes, "audio/mpeg")).toEqual([400, "invalid_request"]);
    expect(await bad("song.mp3", bytes, "application/octet-stream")).toEqual([400, "invalid_request"]);
    expect(await bad("song.mp3", Buffer.alloc(0), "audio/mpeg")).toEqual([400, "invalid_request"]);
    expect(await bad("song.mp3", Buffer.alloc(2 * 1024 * 1024 + 1), "audio/mpeg")).toEqual([400, "invalid_request"]);
    expect((await put(app, "at-the-limit.mp3", Buffer.alloc(2 * 1024 * 1024, 1))).statusCode).toBe(200);
    expect(readdirSync(path.join(dir, "songs")).sort()).toEqual(["at-the-limit.mp3", "refren.m4a", "refren.mp4", "summer-single-01.mp3"]);
  });

  it("without DATA_DIR the upload answers 409 no_data_dir", async () => {
    const plain = await buildApp({ ...options, adminToken: "secret" });
    try {
      const res = await put(plain, "song.mp3", bytes);
      expect([res.statusCode, res.json().error.code]).toEqual([409, "no_data_dir"]);
      expect((await plain.inject({ method: "GET", url: "/api/media/songs/song.mp3" })).statusCode).toBe(404);
    } finally {
      await plain.close();
    }
  });
});

describe("GET /api/media/songs/:name", () => {
  const get = (name: string, range?: string) => app.inject({ method: "GET", url: `/api/media/songs/${name}`, headers: range ? { range } : {} });

  it("is public and sends the right content type", async () => {
    const mp3 = await get("summer-single-01.mp3");
    expect(mp3.statusCode).toBe(200);
    expect(mp3.headers["content-type"]).toBe("audio/mpeg");
    expect(mp3.headers["accept-ranges"]).toBe("bytes");
    expect(mp3.headers["content-length"]).toBe("1000");
    expect(mp3.rawPayload.equals(bytes)).toBe(true);
    expect((await get("refren.mp4")).headers["content-type"]).toBe("audio/mp4");
    expect((await get("refren.m4a")).headers["content-type"]).toBe("audio/mp4");
  });

  it("answers range requests", async () => {
    const part = await get("summer-single-01.mp3", "bytes=100-199");
    expect(part.statusCode).toBe(206);
    expect(part.headers["content-range"]).toBe("bytes 100-199/1000");
    expect(part.headers["content-length"]).toBe("100");
    expect(part.rawPayload.equals(bytes.subarray(100, 200))).toBe(true);
    const open = await get("summer-single-01.mp3", "bytes=990-");
    expect([open.statusCode, open.headers["content-range"], open.rawPayload.length]).toEqual([206, "bytes 990-999/1000", 10]);
    const tail = await get("summer-single-01.mp3", "bytes=-5");
    expect([tail.statusCode, tail.headers["content-range"]]).toEqual([206, "bytes 995-999/1000"]);
    const beyond = await get("summer-single-01.mp3", "bytes=0-99999");
    expect([beyond.statusCode, beyond.headers["content-range"]]).toEqual([206, "bytes 0-999/1000"]);
    const past = await get("summer-single-01.mp3", "bytes=5000-6000");
    expect([past.statusCode, past.headers["content-range"]]).toEqual([416, "bytes */1000"]);
  });

  it("404 for an unknown name, 400 for a name that is not allowed", async () => {
    const missing = await get("nothing-here.mp3");
    expect([missing.statusCode, missing.json().error.code]).toEqual([404, "not_found"]);
    expect((await get("Bad_Name.mp3")).statusCode).toBe(400);
  });

  it("the admin reset does not delete songs", async () => {
    const reset = await app.inject({ method: "POST", url: "/api/admin/reset", headers: { "x-admin-token": "secret" } });
    expect(reset.statusCode).toBe(200);
    expect((await get("summer-single-01.mp3")).statusCode).toBe(200);
    expect(readdirSync(path.join(dir, "songs"))).toContain("summer-single-01.mp3");
  });
});
