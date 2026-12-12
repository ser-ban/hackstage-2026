// Rule 1 of docs/15-content-addon.md: no trend claims. These words never reach the screen.
// The guards also drop the hype and claim words of docs/16-copy-rules.md (items 2 and 10).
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

const BANNED_PATTERNS = [...TREND_PATTERNS, ...COPY_PATTERNS];

export function hasBannedWord(text: string): boolean {
  const plain = normalizeText(text);
  return BANNED_PATTERNS.some((pattern) => pattern.test(plain));
}
