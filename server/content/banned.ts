// Rule 1 of docs/15-content-addon.md: no trend claims. These words never reach the screen.
// The guards also drop the hype and claim words of docs/16-copy-rules.md (items 2 and 10) and
// the "Banned outright" words of the no-ai-slop skill.
import { normalizeText } from "../../shared/format";

export const BANNED_WORDS = ["trending", "viral", "top performing"] as const;

// Case and diacritics are ignored; "virale", "viralul" and "top-performing" count too.
const TREND_PATTERNS = [/\btrending\b/, /\bviral[a-z]*\b/, /\btop[\s-]+performing\b/];

// docs/16-copy-rules.md items 2 and 10: hype and claims, with their common endings and the
// Romanian forms a model is likely to write.
const COPY_PATTERNS = [
  /\bseamless(ly)?\b/,
  /\beffortless(ly)?\b/,
  /\bpowerful\b/,
  /\bunlock(s|ed|ing)?\b/,
  /\belevat(e|es|ed|ing)\b/,
  /\bsupercharg(e|es|ed|ing)\b/,
  /\brevolutionary\b/,
  /\brevolutionar[a-z]*\b/,
  /\bgame[\s-]+chang(ing|er)\b/,
  /\bcutting[\s-]+edge\b/,
  /\bnext[\s-]+level\b/,
  /\bmagic[a-z]*\b/,
  /\bguaranteed?\b/,
  /\bgarantat[a-z]*\b/,
  /\bbest\b/,
  /\bofficial(ly)?\b/,
  /\boficial[a-z]*\b/,
];

// The "Banned outright" list of .claude/skills/no-ai-slop/SKILL.md, with common endings.
const SLOP_PATTERNS = [
  /\bdelv(e|es|ed|ing)\b/,
  /\bfoster(s|ed|ing)?\b/,
  /\bleverag(e|es|ed|ing)\b/,
  /\butiliz(e|es|ed|ing)\b/,
  /\bfacilitat(e|es|ed|ing)\b/,
  /\bempower(s|ed|ing)?\b/,
  /\bstreamlin(e|es|ed|ing)\b/,
  /\brobust\b/,
  /\bparadigm shift\b/,
  /\bgame[\s-]+changers?\b/,
  /\bthis is huge\b/,
  /\bthis changes everything\b/,
  /\btapestry\b/,
  /\brealms?\b/,
  /\bbeacons?\b/,
  /\bmultifaceted\b/,
  /\bmeticulous(ly)?\b/,
  /\bintricate\b/,
  /\bparamount\b/,
  /\btransformative\b/,
  /\bembark(s|ed|ing)?\b/,
  /\bharness(es|ed|ing)?\b/,
  /\bever[\s-]+evolving\b/,
];

const BANNED_PATTERNS = [...TREND_PATTERNS, ...COPY_PATTERNS, ...SLOP_PATTERNS];

export function hasBannedWord(text: string): boolean {
  const plain = normalizeText(text);
  return BANNED_PATTERNS.some((pattern) => pattern.test(plain));
}
