// The word lists of docs/16-copy-rules.md (items 2 and 10) and of decision B7, for tests and
// guards. Rule 1 of docs/15-content-addon.md (trend claims) lives in banned.ts.

/** Item 2: hype. */
export const HYPE_WORDS = [
  "seamless",
  "effortless",
  "powerful",
  "unlock",
  "elevate",
  "supercharge",
  "revolutionary",
  "game-changing",
  "cutting-edge",
  "next-level",
  "magic",
] as const;

/** Item 10: nothing claims more than the product does. */
export const CLAIM_WORDS = ["trending", "guaranteed", "best", "official"] as const;

/** Decision B7: never used as a claim. */
export const PAPERWORK_WORDS = ["legal advice", "guaranteed", "official", "compliant", "signed", "paid", "filed"] as const;
