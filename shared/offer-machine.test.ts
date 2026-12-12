import { describe, expect, it } from "vitest";
import { OfferSchema, type Actor, type Offer, type OfferStatus } from "./contracts";
import { tavoOffer } from "./fixtures.test-data";
import { allowedActions, applyAction, awaitingFor, type OfferActionType } from "./offer-machine";

const NOW = "2026-12-12T15:00:00.000Z";
const accepted: Offer = OfferSchema.parse(tavoOffer);

function at(status: OfferStatus): Offer {
  const events = { sent: 1, viewed: 2, countered: 3, accepted: 4, declined: 4 }[status];
  const list = accepted.events.slice(0, events);
  if (status === "declined") list[3] = { ...list[3], type: "declined", priceCents: null };
  const current = status === "sent" || status === "viewed" ? 350000 : 400000;
  return OfferSchema.parse({
    ...accepted,
    status,
    awaiting: awaitingFor(status),
    version: events,
    currentPriceCents: current,
    agreedPriceCents: status === "accepted" ? 400000 : null,
    events: list,
  });
}

type Cell = OfferStatus | "unchanged" | "not_your_turn" | "invalid_transition";
// One row per status and actor: view, accept, decline, counter (the grid of 04-contracts.md section 5).
const GRID: Array<[OfferStatus, Actor, Cell, Cell, Cell, Cell]> = [
  ["sent", "manager", "viewed", "accepted", "declined", "countered"],
  ["sent", "brand", "unchanged", "not_your_turn", "not_your_turn", "not_your_turn"],
  ["viewed", "manager", "unchanged", "accepted", "declined", "countered"],
  ["viewed", "brand", "unchanged", "not_your_turn", "not_your_turn", "not_your_turn"],
  ["countered", "manager", "unchanged", "not_your_turn", "not_your_turn", "not_your_turn"],
  ["countered", "brand", "unchanged", "accepted", "declined", "invalid_transition"],
  ["accepted", "manager", "unchanged", "invalid_transition", "invalid_transition", "invalid_transition"],
  ["accepted", "brand", "unchanged", "invalid_transition", "invalid_transition", "invalid_transition"],
  ["declined", "manager", "unchanged", "invalid_transition", "invalid_transition", "invalid_transition"],
  ["declined", "brand", "unchanged", "invalid_transition", "invalid_transition", "invalid_transition"],
];
const ACTIONS: OfferActionType[] = ["view", "accept", "decline", "counter"];

describe("state grid, every cell", () => {
  for (const [status, actor, ...cells] of GRID) {
    cells.forEach((cell, i) => {
      const type = ACTIONS[i];
      it(`${status} / ${actor} / ${type} -> ${cell}`, () => {
        const before = at(status);
        const frozen = JSON.stringify(before);
        // A valid counter price, so only the grid decides.
        const result = applyAction(before, { actor, type, priceCents: 450000, note: type === "accept" ? undefined : "n" }, NOW);
        expect(JSON.stringify(before)).toBe(frozen);
        if (cell === "unchanged") {
          expect(result).toEqual({ ok: true, changed: false, offer: before });
        } else if (cell === "not_your_turn" || cell === "invalid_transition") {
          expect(result.ok).toBe(false);
          if (!result.ok) {
            expect(result.code).toBe(cell);
            expect(result.status).toBe(409);
          }
        } else {
          expect(result.ok).toBe(true);
          if (result.ok) {
            const next = OfferSchema.parse(result.offer);
            expect(result.changed).toBe(true);
            expect(next.status).toBe(cell);
            expect(next.awaiting).toBe(cell === "countered" ? "brand" : cell === "viewed" ? "manager" : null);
            expect(next.updatedAt).toBe(NOW);
            // Implicit view: a manager's accept, decline or counter on `sent` adds two events.
            const added = status === "sent" && type !== "view" ? 2 : 1;
            expect(next.events.length).toBe(before.events.length + added);
            expect(next.version).toBe(before.version + added);
            if (added === 2) expect(next.events[next.events.length - 2].type).toBe("viewed");
            expect(next.events[next.events.length - 1].type).toBe(cell);
            expect(next.proposedPriceCents).toBe(350000);
            if (cell === "accepted") expect(next.agreedPriceCents).toBe(before.currentPriceCents);
            else expect(next.agreedPriceCents).toBeNull();
            if (cell === "countered") expect(next.currentPriceCents).toBe(450000);
            else expect(next.currentPriceCents).toBe(before.currentPriceCents);
          }
        }
      });
    });
  }
});

describe("counter price check and precedence", () => {
  it.each([undefined, 400001, 0, 2500, 10_005_000, 350000, 5000.5])("counter with %s is invalid_price", (priceCents) => {
    const result = applyAction(at("viewed"), { actor: "manager", type: "counter", priceCents }, NOW);
    expect(result).toMatchObject({ ok: false, status: 400, code: "invalid_price" });
  });

  it("terminal beats wrong side beats second counter beats price", () => {
    expect(applyAction(at("accepted"), { actor: "manager", type: "counter" }, NOW)).toMatchObject({ code: "invalid_transition" });
    expect(applyAction(at("sent"), { actor: "brand", type: "counter" }, NOW)).toMatchObject({ code: "not_your_turn" });
    expect(applyAction(at("countered"), { actor: "manager", type: "counter" }, NOW)).toMatchObject({ code: "not_your_turn" });
    expect(applyAction(at("countered"), { actor: "brand", type: "counter" }, NOW)).toMatchObject({ code: "invalid_transition" });
  });

  it("keeps the note on decline and counter", () => {
    const declined = applyAction(at("viewed"), { actor: "manager", type: "decline", note: "Calendar plin." }, NOW);
    expect(declined.ok && declined.offer.events.at(-1)?.note).toBe("Calendar plin.");
    const countered = applyAction(at("viewed"), { actor: "manager", type: "counter", priceCents: 400000 }, NOW);
    expect(countered.ok && countered.offer.events.at(-1)).toEqual({ type: "countered", actor: "manager", at: NOW, priceCents: 400000, note: null });
  });
});

describe("allowedActions", () => {
  it("matches the grid", () => {
    expect(allowedActions(at("sent"), "manager")).toEqual(["accept", "counter", "decline"]);
    expect(allowedActions(at("viewed"), "manager")).toEqual(["accept", "counter", "decline"]);
    expect(allowedActions(at("countered"), "brand")).toEqual(["accept", "decline"]);
    for (const [status, actor] of [["sent", "brand"], ["viewed", "brand"], ["countered", "manager"], ["accepted", "manager"], ["accepted", "brand"], ["declined", "manager"], ["declined", "brand"]] as Array<[OfferStatus, Actor]>) {
      expect(allowedActions(at(status), actor)).toEqual([]);
    }
  });
});
