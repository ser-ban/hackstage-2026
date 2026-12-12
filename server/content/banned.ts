// Rule 1 of docs/15-content-addon.md: no trend claims. These words never reach the screen.
import { normalizeText } from "../../shared/format";

export const BANNED_WORDS = ["trending", "viral", "top performing"] as const;

// Case and diacritics are ignored; "virale", "viralul" and "top-performing" count too.
const BANNED_PATTERNS = [/\btrending\b/, /\bviral[a-z]*\b/, /\btop[\s-]+performing\b/];

export function hasBannedWord(text: string): boolean {
  const plain = normalizeText(text);
  return BANNED_PATTERNS.some((pattern) => pattern.test(plain));
}
