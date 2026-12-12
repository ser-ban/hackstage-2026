// Builds the one Fastify app: every /api route, the error envelope, static serving of the web app.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyInstance } from "fastify";
import { nanoid } from "nanoid";
import { ResultCache } from "./ai/cache";
import type { CallTimeouts } from "./ai/calls";
import { BriefPipeline } from "./ai/pipeline";
import { PROMPT_VERSION } from "./ai/prompts";
import { AiRuntime } from "./ai/runtime";
import type { ProviderAdapter } from "./ai/types";
import { envelope, HttpError, type AppContext } from "./context";
import { Matcher } from "./match/matcher";
import { registerAdminRoutes } from "./routes/admin";
import { registerBriefRoutes } from "./routes/briefs";
import { registerCampaignRoutes } from "./routes/campaigns";
import { registerContentRoutes, type ContentRouteOptions } from "./routes/content";
import { registerCreatorRoutes } from "./routes/creators";
import { registerLikenessRoutes } from "./routes/likeness";
import { registerOfferRoutes } from "./routes/offers";
import { registerPostingRoutes } from "./routes/posting";
import { registerSongRoutes } from "./routes/songs";
import { registerStudioRosterRoutes } from "./routes/studio-roster";
import { registerSystemRoutes } from "./routes/system";
import { DEFAULT_DATA_DIR, loadDataset } from "./store/dataset";
import { FaceReferences } from "./content/face-refs";
import { SavedClips } from "./content/saved-clips";
import { LikenessStore, loadLikenessSeed, voiceCreators } from "./store/likeness";
import { loadSeedRows, OfferStore } from "./store/offers";

export interface AppOptions {
  /** Folder with roster.json, managers.json, optional index.json and seed/. Default: <repo>/data. */
  dataDir?: string;
  /** If set, offers are also written to <persistDir>/offers.json and reloaded at boot. */
  persistDir?: string;
  /** Null or unset: the admin routes are open. */
  adminToken?: string | null;
  /** Hold instant answers of the two brief endpoints to their minimum duration. Off in tests. */
  holdResults?: boolean;
  /** The built web app. Default: <repo>/web/dist. */
  webDist?: string;
  production?: boolean;
  logger?: boolean;
  now?: () => number;
  env?: Record<string, string | undefined>;
  /** Provider adapters that are ready to call. None is registered until a key exists. */
  adapters?: ProviderAdapter[];
  /** Read data/cache/ at boot. Default true; tests of the matcher turn it off. */
  committedCache?: boolean;
  /** Timeouts of the two model calls. Tests shorten them. */
  timeouts?: CallTimeouts;
  /** Layer 2 of the content add-on: scripted preview adapters and short timings, for tests. */
  preview?: ContentRouteOptions["preview"];
}

const DEFAULT_WEB_DIST = fileURLToPath(new URL("../web/dist", import.meta.url));

export async function buildApp(options: AppOptions = {}): Promise<FastifyInstance> {
  const env = options.env ?? {};
  const dataDir = options.dataDir ?? DEFAULT_DATA_DIR;
  const dataset = loadDataset(dataDir);
  const bootId = nanoid(10);
  const seedOffers = loadSeedRows(dataDir);
  const store = new OfferStore(dataset, seedOffers, {
    persistDir: options.persistDir,
    now: options.now,
    bootId,
  });
  // Likeness and consent. What is on file comes from data/media/: the face references, and the
  // saved clips that were made with a voice cloned from a sample (off with the saved runs).
  // One set of face references for the whole app: the ones of the repository, and the portraits
  // made on demand for fictional creators, kept under DATA_DIR when there is one.
  const faces = new FaceReferences(options.preview?.faces === false ? null : dataDir, options.persistDir ? path.join(options.persistDir, "people") : null);
  const withVoice = voiceCreators(new SavedClips((options.committedCache ?? true) ? dataDir : null).clonedVoiceKeys(), seedOffers);
  const likeness = new LikenessStore(dataset, loadLikenessSeed(dataDir), {
    persistDir: options.persistDir,
    now: options.now,
    facts: { faceKind: (creatorId) => faces.find(creatorId)?.kind ?? null, voiceOnFile: (creatorId) => withVoice.has(creatorId) },
  });

  const matcher = new Matcher(dataset);
  const ai = new AiRuntime({ env, adapters: options.adapters, now: options.now });
  const cache = new ResultCache({ dataVersion: dataset.dataVersion, promptVersion: PROMPT_VERSION });
  if (options.committedCache ?? true) cache.loadCommitted(path.join(dataDir, "cache"));
  const ctx: AppContext = {
    dataset,
    matcher,
    pipeline: new BriefPipeline(matcher, ai, options.timeouts, cache),
    store,
    likeness,
    bootId,
    startedAtMs: Date.now(),
    sha: env.RAILWAY_GIT_COMMIT_SHA || "dev",
    ai,
    adminToken: options.adminToken || null,
    holdResults: options.holdResults ?? true,
    production: options.production ?? false,
  };

  const app = Fastify({ logger: options.logger ?? false, trustProxy: true, bodyLimit: 256 * 1024 });

  // An empty JSON body is "no body" (POST /api/admin/reset has an optional body).
  app.addContentTypeParser("application/json", { parseAs: "string" }, (_request, body, done) => {
    const text = typeof body === "string" ? body.trim() : "";
    if (text === "") return done(null, undefined);
    try {
      done(null, JSON.parse(text));
    } catch {
      done(new HttpError(400, "invalid_request", "The request body is not valid JSON."), undefined);
    }
  });

  await app.register(rateLimit, {
    global: false,
    max: 20,
    timeWindow: 60_000,
    errorResponseBuilder: () => new HttpError(429, "rate_limited", "Too many briefs in one minute. Try again shortly."),
  });

  // Pages and API answers are never indexed.
  app.addHook("onSend", async (_request, reply) => {
    reply.header("x-robots-tag", "noindex");
  });

  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof HttpError) {
      return reply.code(error.status).send(envelope(error.code, error.message, error.details));
    }
    const status = (error as { statusCode?: number }).statusCode;
    const message = error instanceof Error ? error.message : "Unexpected error.";
    if (status === 429) return reply.code(429).send(envelope("rate_limited", "Too many requests. Try again shortly."));
    if (status === 404) return reply.code(404).send(envelope("not_found", message));
    if (typeof status === "number" && status >= 400 && status < 500) {
      return reply.code(400).send(envelope("invalid_request", message));
    }
    request.log.error(error);
    console.error(`[error] ${request.method} ${request.url}:`, error);
    return reply.code(500).send(envelope("internal_error", "Something went wrong on the server."));
  });

  registerSystemRoutes(app, ctx);
  registerBriefRoutes(app, ctx);
  registerCreatorRoutes(app, ctx);
  registerOfferRoutes(app, ctx);
  registerContentRoutes(app, ctx, { dataDir, savedRuns: options.committedCache, env, persistDir: options.persistDir, preview: options.preview, faces });
  registerPostingRoutes(app, ctx, { dataDir, savedRuns: options.committedCache });
  registerStudioRosterRoutes(app, ctx);
  registerLikenessRoutes(app, ctx);
  registerSongRoutes(app, ctx, { persistDir: options.persistDir });
  registerCampaignRoutes(app, ctx);
  registerAdminRoutes(app, ctx);

  // The built web app, with the single-page fallback for every non-/api GET.
  const webDist = options.webDist ?? DEFAULT_WEB_DIST;
  const hasWeb = existsSync(path.join(webDist, "index.html"));
  if (hasWeb) await app.register(fastifyStatic, { root: webDist, wildcard: false });
  // The film of the first page: large files whose names carry their version, so a browser keeps them
  // for a week. Range requests are answered by the static handler (206), so a seek is one small fetch.
  app.addHook("onSend", async (request, reply) => {
    if (request.method === "GET" && request.url.startsWith("/hero/") && reply.statusCode < 400) {
      reply.header("cache-control", "public, max-age=604800");
    }
  });

  app.setNotFoundHandler((request, reply) => {
    const isApi = request.url === "/api" || request.url.startsWith("/api/");
    if (!isApi && request.method === "GET" && hasWeb) {
      return reply.type("text/html; charset=utf-8").sendFile("index.html");
    }
    const message = isApi
      ? `No route ${request.method} ${request.url}.`
      : "The web app is not built yet. Run the build, or use the Vite dev server on port 5173.";
    return reply.code(404).send(envelope("not_found", message));
  });

  if (ctx.adminToken === null) app.log.warn("ADMIN_TOKEN is unset: the admin routes are open (local use only).");
  return app;
}
