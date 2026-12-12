// Starts the one process: builds the app from the environment and listens on 0.0.0.0.
// Used by `pnpm start` / `pnpm dev` (server/index.ts) and by `pnpm demo:local`.
import type { FastifyInstance } from "fastify";
import { createOpenAiAdapter } from "./ai/openai-adapter";
import { buildApp } from "./app";

export async function startServer(port: number = Number(process.env.PORT) || 8787): Promise<FastifyInstance> {
  // A provider adapter exists only when its key does. With none the server runs in cache_only.
  const adapters = process.env.OPENAI_API_KEY ? [createOpenAiAdapter({ apiKey: process.env.OPENAI_API_KEY })] : [];

  const app = await buildApp({
    adapters,
    persistDir: process.env.DATA_DIR || undefined,
    adminToken: process.env.ADMIN_TOKEN || null,
    production: process.env.NODE_ENV === "production",
    logger: process.env.NODE_ENV === "production",
    env: process.env,
  });

  if (!process.env.ADMIN_TOKEN) {
    console.warn("[boot] ADMIN_TOKEN is unset: the admin routes are open (local use only).");
  }

  await app.listen({ host: "0.0.0.0", port });
  console.log(`[boot] listening on http://0.0.0.0:${port}`);
  return app;
}
