// Boot: one process, listening on 0.0.0.0:$PORT (default 8787).
import { startServer } from "./start";

process.on("unhandledRejection", (reason) => {
  console.error("[process] unhandledRejection (not fatal):", reason);
});
process.on("uncaughtException", (error) => {
  console.error("[process] uncaughtException (not fatal):", error);
});

const app = await startServer();

// A new deployment stops this one with SIGTERM. Close the listener and leave with code 0, so the
// host records a stop and not a crash.
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    const done = () => process.exit(0);
    // Open connections (a film being streamed, the event stream) must not hold the stop back.
    setTimeout(done, 3000).unref();
    void app.close().then(done, done);
  });
}
