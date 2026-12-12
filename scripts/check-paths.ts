// pnpm check:paths [branch] [--base <ref>] [--allow <prefix>]...
// Compares the files a branch changed (against its merge base with origin/main) with the paths
// that branch may write (CLAUDE.md, "Who owns what"). Exits non-zero when a file is outside them.
// Default branch: the one checked out. Run it before every merge to main.
import { execFileSync } from "node:child_process";
import { BRANCH_RULES, MERGE_ONLY, violations } from "./path-rules";

const args = process.argv.slice(2);
const values = (name: string): string[] => args.flatMap((arg, i) => (arg === `--${name}` && args[i + 1] ? [args[i + 1]] : []));
const positional = args.filter((arg, i) => !arg.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));

const git = (...argv: string[]): string => execFileSync("git", argv, { encoding: "utf8" }).trim();

function main(): number {
  const current = git("branch", "--show-current");
  const branch = positional[0] ?? current;
  const base = values("base")[0] ?? "origin/main";
  const extra = values("allow");

  if (MERGE_ONLY.includes(branch)) {
    console.log(`check:paths: ${branch} only receives merges. Nothing to compare.`);
    return 0;
  }
  // A branch that is not checked out is read from the remote.
  const ref = branch === current ? "HEAD" : (() => {
    try {
      git("rev-parse", "--verify", "--quiet", branch);
      return branch;
    } catch {
      return `origin/${branch}`;
    }
  })();

  let files: string[];
  try {
    const mergeBase = git("merge-base", base, ref);
    files = git("diff", "--name-only", mergeBase, ref).split("\n").filter(Boolean);
    // Uncommitted work counts too when the branch is the one checked out.
    if (branch === current) {
      const dirty = [...git("diff", "--name-only", "HEAD").split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean);
      files = [...new Set([...files, ...dirty])];
    }
  } catch (error) {
    console.error(`check:paths: git could not compare ${ref} with ${base}. Run git fetch origin first.`, (error as Error).message.split("\n")[0]);
    return 1;
  }

  const outside = violations(branch, files, extra);
  if (outside === null) {
    console.log(`check:paths: no rule for the branch "${branch}". Known branches: ${Object.keys(BRANCH_RULES).join(", ")}.`);
    console.log("  Pass the paths it may write with --allow <prefix> (repeatable), or add the branch to scripts/path-rules.ts.");
    if (extra.length === 0) return 1;
    const left = files.filter((file) => !extra.some((prefix) => (prefix.endsWith("/") ? file.startsWith(prefix) : file === prefix)) && !file.startsWith("docs/ai-log/") && !file.startsWith("docs/board/"));
    for (const file of left) console.log(`  outside: ${file}`);
    console.log(left.length === 0 ? `check:paths: ${files.length} changed file(s), all inside the given paths.` : `check:paths: ${left.length} file(s) outside the given paths.`);
    return left.length === 0 ? 0 : 1;
  }

  console.log(`check:paths: ${branch} against ${base}: ${files.length} changed file(s).`);
  for (const file of outside) console.log(`  outside: ${file}`);
  console.log(outside.length === 0 ? "check:paths: every changed file is inside the branch's paths." : `check:paths: ${outside.length} file(s) outside the branch's paths.`);
  return outside.length === 0 ? 0 : 1;
}

process.exit(main());
