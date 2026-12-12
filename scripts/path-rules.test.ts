import { describe, expect, it } from "vitest";
import { violations } from "./path-rules";

describe("check:paths rules", () => {
  it("a builder may write only its feature folder, its plan, its log and its board", () => {
    expect(
      violations("build/brand", [
        "web/src/features/brand/Shortlist.tsx", "docs/plans/brand.md", "docs/ai-log/octav.md", "docs/board/brand.md",
      ]),
    ).toEqual([]);
    expect(violations("build/brand", ["web/src/features/inbox/Inbox.tsx", "shared/contracts.ts", "package.json", "web/src/ui/Button.tsx"])).toEqual([
      "web/src/features/inbox/Inbox.tsx", "shared/contracts.ts", "package.json", "web/src/ui/Button.tsx",
    ]);
    expect(violations("build/inbox", ["web/src/features/deal/Summary.tsx", "web/src/features/inbox/copy.ts"])).toEqual([]);
  });

  it("lead/server: shared, server, data, scripts, the ops page and its route registration", () => {
    expect(
      violations("lead/server", ["shared/money.ts", "server/app.ts", "data/cache/s01.json", "scripts/smoke.ts", "web/src/app/ops/OpsPage.tsx", "web/src/app/router.tsx", "docs/ai-log/serban-l2.md"]),
    ).toEqual([]);
    expect(violations("lead/server", ["package.json", "web/src/lib/hooks.ts", "web/src/app/RoleEntry.tsx"])).toEqual([
      "package.json", "web/src/lib/hooks.ts", "web/src/app/RoleEntry.tsx",
    ]);
  });

  it("lead/foundation: root files and the web skeleton, never shared or server", () => {
    expect(violations("lead/foundation", ["package.json", "pnpm-lock.yaml", "web/src/ui/Button.tsx", "docs/board/lead.md"])).toEqual([]);
    expect(violations("lead/foundation", ["shared/contracts.ts", "server/index.ts"])).toEqual(["shared/contracts.ts", "server/index.ts"]);
  });

  it("an extra prefix widens one run; a branch without a rule has no answer", () => {
    expect(violations("build/brand", ["web/src/features/deal/Summary.tsx"])).toEqual(["web/src/features/deal/Summary.tsx"]);
    expect(violations("build/brand", ["web/src/features/deal/Summary.tsx"], ["web/src/features/deal/"])).toEqual([]);
    expect(violations("feature/unknown", ["a.ts"])).toBeNull();
  });
});
