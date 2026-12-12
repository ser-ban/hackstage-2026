// A place for licensed music that must not be in the repository: an excerpt of a song the lead is
// cleared to use at the event. The file is uploaded by an admin, stored under <DATA_DIR>/songs/
// and served from there. It never enters git, and the admin reset does not delete it.
//
//   PUT /api/admin/media/songs/:name   admin token; body = the audio file, at most 2 MB
//   GET /api/media/songs/:name         public; right content type; range requests
import { createReadStream, existsSync, mkdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { SongUploadResponseSchema } from "../../shared/contracts";
import { checked, HttpError, type AppContext } from "../context";

export const SONG_MAX_BYTES = 2 * 1024 * 1024;
export const SONGS_FOLDER = "songs";
/** `[a-z0-9-]{1,40}` plus the extension. Nothing else reaches the file system. */
const SONG_NAME = /^[a-z0-9-]{1,40}\.(mp3|m4a|mp4)$/;
const TYPE_BY_EXTENSION: Record<string, "audio/mpeg" | "audio/mp4"> = { mp3: "audio/mpeg", m4a: "audio/mp4", mp4: "audio/mp4" };

function songName(request: FastifyRequest): string {
  const { name } = request.params as { name: string };
  if (!SONG_NAME.test(name)) {
    throw new HttpError(400, "invalid_request", "The name is 1 to 40 of a-z, 0-9 and the hyphen, then .mp3, .m4a or .mp4.");
  }
  return name;
}

function sendRange(reply: FastifyReply, file: string, type: string, range: string | undefined): FastifyReply {
  const size = statSync(file).size;
  reply.header("content-type", type).header("accept-ranges", "bytes").header("cache-control", "no-store");
  const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (match && (match[1] !== "" || match[2] !== "")) {
    // "a-b", "a-" or the last n bytes "-n".
    const start = match[1] === "" ? Math.max(0, size - Number(match[2])) : Number(match[1]);
    const end = match[1] === "" || match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
    if (start >= size || start > end) return reply.code(416).header("content-range", `bytes */${size}`).send();
    return reply
      .code(206)
      .header("content-range", `bytes ${start}-${end}/${size}`)
      .header("content-length", end - start + 1)
      .send(createReadStream(file, { start, end }));
  }
  return reply.header("content-length", size).send(createReadStream(file));
}

export function registerSongRoutes(app: FastifyInstance, ctx: AppContext, options: { persistDir?: string } = {}): void {
  const dir = options.persistDir ? path.join(options.persistDir, SONGS_FOLDER) : null;

  // The body of an upload is the audio file itself.
  app.addContentTypeParser(["audio/mpeg", "audio/mp4"], { parseAs: "buffer", bodyLimit: SONG_MAX_BYTES }, (_request, body, done) => {
    done(null, body);
  });

  const guard = async (request: FastifyRequest) => {
    if (ctx.adminToken !== null && request.headers["x-admin-token"] !== ctx.adminToken) {
      throw new HttpError(401, "unauthorized", "The admin token is missing or wrong.");
    }
  };

  app.put("/api/admin/media/songs/:name", { preHandler: guard, bodyLimit: SONG_MAX_BYTES }, async (request) => {
    const name = songName(request);
    if (dir === null) throw new HttpError(409, "no_data_dir", "This server has no DATA_DIR, so it has nowhere to keep the file.");
    const type = String(request.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    const expected = TYPE_BY_EXTENSION[name.split(".").pop() as string];
    if (type !== expected) {
      throw new HttpError(400, "invalid_request", `A file named ${name} must be sent as ${expected}.`);
    }
    const body = request.body;
    if (!Buffer.isBuffer(body) || body.length === 0) throw new HttpError(400, "invalid_request", "The body is the audio file; it is empty.");

    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, name);
    writeFileSync(`${file}.tmp`, body);
    renameSync(`${file}.tmp`, file);
    return checked(ctx, SongUploadResponseSchema, { ok: true as const, name, bytes: body.length, url: `/api/media/songs/${name}` }, "PUT /api/admin/media/songs/:name");
  });

  app.get("/api/media/songs/:name", async (request, reply) => {
    const name = songName(request);
    const file = dir === null ? null : path.join(dir, name);
    if (file === null || !existsSync(file)) throw new HttpError(404, "not_found", `No song excerpt named ${name}.`);
    return sendRange(reply, file, TYPE_BY_EXTENSION[name.split(".").pop() as string], request.headers.range);
  });
}
