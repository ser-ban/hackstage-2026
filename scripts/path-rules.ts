// The ownership table of CLAUDE.md as data: which paths each branch may write.
// A prefix ending in "/" covers a folder; any other entry is one file. "*" in the lead/foundation
// rule stands for a file at the repository root.

const EVERYONE = ["docs/ai-log/", "docs/board/"];

export const BRANCH_RULES: Record<string, string[]> = {
  "lead/foundation": [
    "*", "docs/", "prompts/", "web/index.html", "web/src/main.tsx", "web/src/vite-env.d.ts", "web/src/app/", "web/src/ui/",
    "web/src/lib/", "web/src/styles/", "web/src/viz/",
    // Once, in the skeleton: the placeholder files of the feature folders.
    "web/src/features/",
  ],
  // The ops page, and its one route registration in the router.
  "lead/server": ["shared/", "server/", "data/", "scripts/", "web/src/app/ops/", "web/src/app/router.tsx"],
  "lead/viz": ["web/src/viz/"],
  "build/brand": ["web/src/features/brand/", "docs/plans/brand.md"],
  "build/inbox": ["web/src/features/inbox/", "web/src/features/deal/", "docs/plans/inbox.md"],
  "pitch/demo": [
    "docs/pitch/", "docs/data/", "docs/10-demo-script.md", "docs/11-qa-answers.md", "docs/12-venue-plan.md",
    "docs/13-submission.md", "SUBMISSION.md", "OPEN-ITEMS.md",
  ],
};

/** Branches that only receive merges: there is nothing to compare. */
export const MERGE_ONLY = ["main", "demo"];

export function isAllowed(file: string, prefixes: string[]): boolean {
  return [...prefixes, ...EVERYONE].some((prefix) => {
    if (prefix === "*") return !file.includes("/");
    return prefix.endsWith("/") ? file.startsWith(prefix) : file === prefix;
  });
}

/** The changed files a branch may not write. `extra` adds prefixes for one run (a lead's reassignment). */
export function violations(branch: string, files: string[], extra: string[] = []): string[] | null {
  const rule = BRANCH_RULES[branch];
  if (!rule) return null;
  return files.filter((file) => !isAllowed(file, [...rule, ...extra]));
}
