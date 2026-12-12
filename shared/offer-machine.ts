// The offer state machine (docs/04-contracts.md section 5). Pure code: the clock is passed in.
import type { Actor, Offer, OfferActionRequest, OfferEvent, OfferStatus } from "./contracts";
import { isValidPrice } from "./pricing";

export type OfferActionType = OfferActionRequest["type"];
export type OfferDecision = "accept" | "counter" | "decline";

export const OPEN_STATUSES: readonly OfferStatus[] = ["sent", "viewed", "countered"];
export const TERMINAL_STATUSES: readonly OfferStatus[] = ["accepted", "declined"];

export function isTerminal(status: OfferStatus): boolean {
  return status === "accepted" || status === "declined";
}

/** Who is awaited in each status; null when closed. */
export function awaitingFor(status: OfferStatus): Actor | null {
  if (status === "sent" || status === "viewed") return "manager";
  if (status === "countered") return "brand";
  return null;
}

/**
 * The legal actions for one side. Manager on `sent` or `viewed`: all three. Brand on `countered`:
 * accept and decline. Otherwise none. The UI renders only these buttons.
 */
export function allowedActions(offer: Offer, actor: Actor): Array<"accept" | "counter" | "decline"> {
  if (actor === "manager" && (offer.status === "sent" || offer.status === "viewed")) {
    return ["accept", "counter", "decline"];
  }
  if (actor === "brand" && offer.status === "countered") {
    return ["accept", "decline"];
  }
  return [];
}

export type TransitionErrorCode = "invalid_transition" | "not_your_turn" | "invalid_price";

export type TransitionResult =
  | { ok: true; offer: Offer; changed: boolean }
  | { ok: false; status: 400 | 409; code: TransitionErrorCode; message: string };

function fail(status: 400 | 409, code: TransitionErrorCode, message: string): TransitionResult {
  return { ok: false, status, code, message };
}

/**
 * Applies one action to an offer and returns the new offer, or the error of the grid.
 * Precedence: terminal status (invalid_transition), wrong side (not_your_turn), a second counter
 * (invalid_transition), then the price check (invalid_price). Never mutates its input.
 */
export function applyAction(
  offer: Offer,
  action: { actor: Actor; type: OfferActionType; priceCents?: number; note?: string },
  nowIso: string,
): TransitionResult {
  const { actor, type } = action;

  if (type === "view") {
    // Only the manager's first look at a `sent` offer changes anything.
    if (offer.status === "sent" && actor === "manager") {
      const event: OfferEvent = { type: "viewed", actor, at: nowIso, priceCents: null, note: null };
      return {
        ok: true,
        changed: true,
        offer: {
          ...offer,
          status: "viewed",
          awaiting: "manager",
          version: offer.version + 1,
          updatedAt: nowIso,
          events: [...offer.events, event],
        },
      };
    }
    return { ok: true, changed: false, offer };
  }

  if (isTerminal(offer.status)) {
    return fail(409, "invalid_transition", `The offer is already ${offer.status}.`);
  }
  if (awaitingFor(offer.status) !== actor) {
    return fail(409, "not_your_turn", `The offer is waiting for the ${awaitingFor(offer.status)}.`);
  }
  if (type === "counter" && offer.status === "countered") {
    return fail(409, "invalid_transition", "The offer was already countered once.");
  }

  let priceCents = offer.currentPriceCents;
  if (type === "counter") {
    if (!isValidPrice(action.priceCents) || action.priceCents === offer.currentPriceCents) {
      return fail(
        400,
        "invalid_price",
        "A counter needs a price in 50 EUR steps, between 50 and 100 000 EUR, different from the current price.",
      );
    }
    priceCents = action.priceCents;
  }

  const events: OfferEvent[] = [...offer.events];
  // Implicit view: a manager acting on a `sent` offer has seen it.
  if (offer.status === "sent" && actor === "manager") {
    events.push({ type: "viewed", actor, at: nowIso, priceCents: null, note: null });
  }

  const nextStatus: OfferStatus = type === "accept" ? "accepted" : type === "decline" ? "declined" : "countered";
  const note = type === "accept" ? null : (action.note ?? null);
  events.push({ type: nextStatus, actor, at: nowIso, priceCents: type === "decline" ? null : priceCents, note });

  return {
    ok: true,
    changed: true,
    offer: {
      ...offer,
      status: nextStatus,
      awaiting: awaitingFor(nextStatus),
      version: offer.version + (events.length - offer.events.length),
      updatedAt: nowIso,
      currentPriceCents: priceCents,
      agreedPriceCents: nextStatus === "accepted" ? priceCents : null,
      events,
    },
  };
}
