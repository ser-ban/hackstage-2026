// Estimate, anchor and price checks (docs/04-contracts.md sections 1, 5 and 6). Pure code.
import {
  DELIVERABLE_BY_PLATFORM,
  ENGAGEMENT_BASE_PCT,
  ENGAGEMENT_FACTOR_MAX,
  ENGAGEMENT_FACTOR_MIN,
  PLATFORM_FACTOR,
  PRICE_MAX_CENTS,
  PRICE_MIN_CENTS,
  PRICE_STEP_CENTS,
  TIER_BOUNDS,
} from "./constants";
import type { AnchorKind, Deliverable, Estimate, Platform, Tier } from "./contracts";

const STEP_EUR = 50;
const MIN_MID_EUR = 100;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The raw unit estimate in euros, before rounding. */
export function rawEstimateEur(platform: Platform, followers: number, engagementPct: number): number {
  const engagementFactor = clamp(engagementPct / ENGAGEMENT_BASE_PCT, ENGAGEMENT_FACTOR_MIN, ENGAGEMENT_FACTOR_MAX);
  return 0.5 * Math.pow(followers, 0.65) * PLATFORM_FACTOR[platform] * engagementFactor;
}

/**
 * The estimate for one unit of the platform's deliverable, in cents.
 * mid = raw rounded to the nearest 50 EUR (half up), minimum 100.
 * low = 0.85 * mid and high = 1.2 * mid, each rounded to the nearest 50 (half up).
 */
export function estimateUnit(platform: Platform, followers: number, engagementPct: number): Estimate {
  const raw = rawEstimateEur(platform, followers, engagementPct);
  const midEur = Math.max(MIN_MID_EUR, Math.floor(raw / STEP_EUR + 0.5) * STEP_EUR);
  // Integer arithmetic so a half (e.g. 0.85 * 1500 = 1275) always rounds up.
  const lowEur = Math.floor((midEur * 85 + 2500) / 5000) * STEP_EUR;
  const highEur = Math.floor((midEur * 120 + 2500) / 5000) * STEP_EUR;
  return { lowCents: lowEur * 100, midCents: midEur * 100, highCents: highEur * 100 };
}

/** Unit anchor: the rate card if the row has one, else the mid estimate. */
export function unitAnchor(
  estimate: Estimate,
  rateFromCents: number | null,
): { anchorCents: number; anchorKind: AnchorKind } {
  return rateFromCents !== null
    ? { anchorCents: rateFromCents, anchorKind: "rate_card" }
    : { anchorCents: estimate.midCents, anchorKind: "estimate" };
}

/** Multiplies the unit values by the quantity. */
export function forQuantity(
  unit: { estimate: Estimate; anchorCents: number },
  qty: number,
): { estimate: Estimate; anchorCents: number } {
  return {
    estimate: {
      lowCents: unit.estimate.lowCents * qty,
      midCents: unit.estimate.midCents * qty,
      highCents: unit.estimate.highCents * qty,
    },
    anchorCents: unit.anchorCents * qty,
  };
}

/** The manager's price check: the number on the table against the anchor. */
export function priceVerdict(
  currentCents: number,
  anchorCents: number,
): { verdict: "below" | "meets" | "above"; diffCents: number; suggestedCounterCents: number | null } {
  const diffCents = currentCents - anchorCents;
  const verdict = diffCents < 0 ? "below" : diffCents > 0 ? "above" : "meets";
  return { verdict, diffCents, suggestedCounterCents: verdict === "below" ? anchorCents : null };
}

/** A price a person can enter: an integer multiple of 50 EUR between 50 and 100 000 EUR. */
export function isValidPrice(cents: unknown): cents is number {
  return (
    typeof cents === "number" &&
    Number.isInteger(cents) &&
    cents >= PRICE_MIN_CENTS &&
    cents <= PRICE_MAX_CENTS &&
    cents % PRICE_STEP_CENTS === 0
  );
}

/** Tier from followers: nano under 25 000; micro to 99 999; mid to 499 999; macro above. */
export function tierFor(followers: number): Tier {
  if (followers >= TIER_BOUNDS.macro) return "macro";
  if (followers >= TIER_BOUNDS.mid) return "mid";
  if (followers >= TIER_BOUNDS.micro) return "micro";
  return "nano";
}

/** The one deliverable type of a platform. */
export function deliverableFor(platform: Platform, qty = 1): Deliverable {
  return { type: DELIVERABLE_BY_PLATFORM[platform], qty };
}
