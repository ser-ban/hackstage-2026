// pnpm demo:local [--no-build]
// Builds the web app, serves everything from this laptop on 0.0.0.0:8787 and prints the address
// the second laptop opens. Needs no internet after it has started: with no key (or with
// AI_MODE=cache_only) rehearsed briefs come from the committed cache and every other brief from
// the plain-code matcher.
import { execFileSync } from "node:child_process";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { startServer } from "../server/start";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT) || 8787;

if (!process.argv.includes("--no-build")) {
  console.log("demo:local: building the web app.");
  execFileSync("pnpm", ["exec", "vite", "build"], { cwd: root, stdio: "inherit" });
}

process.on("unhandledRejection", (reason) => console.error("[process] unhandledRejection (not fatal):", reason));
process.on("uncaughtException", (error) => console.error("[process] uncaughtException (not fatal):", error));

await startServer(port);

const addresses = Object.values(networkInterfaces())
  .flat()
  .filter((net): net is NonNullable<typeof net> => Boolean(net) && net!.family === "IPv4" && !net!.internal)
  .map((net) => net.address);

console.log("\ndemo:local is running.");
console.log(`  this laptop:    http://localhost:${port}/brand`);
if (addresses.length === 0) {
  console.log("  no network address found: join the hotspot or the wifi, then run this again.");
}
for (const address of addresses) {
  console.log(`  second laptop:  http://${address}:${port}/inbox`);
  console.log(`  ops:            http://${address}:${port}/ops`);
}
console.log("  Both laptops must be on the same network. Stop with Ctrl+C.");
