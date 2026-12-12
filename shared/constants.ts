// Fixed names and values (docs/00-decisions.md section E, docs/04-contracts.md section 1).
// Pure constants: no I/O, importable from the server and the web app.

export const APP_NAME = "Lyren Market";

// Rates, integer basis points. A computed line is Math.round(base * bps / 10000).
export const PLATFORM_FEE_BPS = 1000;
export const WITHHOLDING_BPS = 600;
/** Display only: a label's own commission, shown to the manager as a preview. */
export const MANAGER_COMMISSION_BPS = 2000;

// Price step and limits, integer euro cents.
export const PRICE_STEP_CENTS = 5_000;
export const PRICE_MIN_CENTS = 5_000;
export const PRICE_MAX_CENTS = 10_000_000;

export const PLATFORMS = ["instagram", "tiktok", "youtube"] as const;
export const LANES = ["roster", "index"] as const;
export const TIERS = ["nano", "micro", "mid", "macro"] as const;

/** Lower follower bound of each tier: nano < 25 000 <= micro < 100 000 <= mid < 500 000 <= macro. */
export const TIER_BOUNDS = {
  nano: 0,
  micro: 25_000,
  mid: 100_000,
  macro: 500_000,
} as const;

/** The 25-slug niche taxonomy. The order is the nicheIndex used by /api/field. */
export const NICHES = [
  "fitness",
  "nutrition",
  "fashion",
  "beauty",
  "travel",
  "tech",
  "gaming",
  "finance",
  "food",
  "parenting",
  "lifestyle",
  "business",
  "education",
  "health",
  "sports",
  "music",
  "art",
  "photography",
  "automotive",
  "pets",
  "home",
  "comedy",
  "news",
  "science",
  "environment",
] as const;

export const DELIVERABLE_TYPES = ["tiktok_video", "ig_reel", "yt_integration"] as const;

/** The one deliverable type per platform. */
export const DELIVERABLE_BY_PLATFORM = {
  tiktok: "tiktok_video",
  instagram: "ig_reel",
  youtube: "yt_integration",
} as const;

export const QTY_MIN = 1;
export const QTY_MAX = 3;

// Estimate formula factors (docs/04-contracts.md section 6).
export const PLATFORM_FACTOR = { instagram: 1.0, tiktok: 0.9, youtube: 1.4 } as const;
export const ENGAGEMENT_BASE_PCT = 3.5;
export const ENGAGEMENT_FACTOR_MIN = 0.8;
export const ENGAGEMENT_FACTOR_MAX = 1.25;

// /api/field codes.
export const PLATFORM_CODE = { instagram: 0, tiktok: 1, youtube: 2 } as const;
export const LANE_CODE = { roster: 0, index: 1 } as const;

export const MANAGER_IDS = ["mgr_label", "mgr_agency"] as const;

export const POLL_MS = 1_000;

// Fixed strings of the deal documents.
export const VAT_NOTE = "+ VAT where applicable";
export const DEAL_DISCLAIMER =
  "Example documents from a prototype. Templates, not legal or tax advice. No payment is processed.";
export const INVOICE_DUE_DAYS = 15;

/** Status line of every index-lane profile and item. */
export const INDEX_STATUS = `Public profile. Not on ${APP_NAME} yet. Not contacted.`;
