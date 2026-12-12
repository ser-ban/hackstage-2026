// Boot: one process, listening on 0.0.0.0:$PORT (default 8787).
import { startServer } from "./start";

process.on("unhandledRejection", (reason) => {
  console.error("[process] unhandledRejection (not fatal):", reason);
});
process.on("uncaughtException", (error) => {
  console.error("[process] uncaughtException (not fatal):", error);
});

await startServer();
