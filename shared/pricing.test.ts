import { describe, expect, it } from "vitest";
import { estimateUnit, forQuantity, isValidPrice, priceVerdict, rawEstimateEur, tierFor, unitAnchor } from "./pricing";

const eur = (e: { lowCents: number; midCents: number; highCents: number }) => [e.lowCents / 100, e.midCents / 100, e.highCents / 100];

describe("estimate sanity points", () => {
  const points: Array<["instagram" | "tiktok" | "youtube", number, number, number, [number, number, number]]> = [
    ["instagram", 10_000, 3.5, 199.1, [150, 200, 250]],
    ["instagram", 48_000, 3.5, 551.8, [450, 550, 650]],
    ["instagram", 640_000, 3.5, 2971.6, [2500, 2950, 3550]],
    ["instagram", 1_000_000, 3.5, 3971.6, [3350, 3950, 4750]],
    ["tiktok", 18_000, 6.1, 328.1, [300, 350, 400]],
    ["youtube", 72_000, 2.0, 804.4, [700, 800, 950]],
    ["tiktok", 1_187_400, 3.5, 3996.7, [3400, 4000, 4800]],
    ["tiktok", 205_300, 4.1, 1496.2, [1300, 1500, 1800]],
  ];
  for (const [platform, followers, engagement, raw, expected] of points) {
    it(`${platform}, ${followers}, ${engagement}%`, () => {
      expect(rawEstimateEur(platform, followers, engagement)).toBeCloseTo(raw, 1);
      expect(eur(estimateUnit(platform, followers, engagement))).toEqual(expected);
    });
  }

  it("has a floor of 100 EUR", () => {
    expect(estimateUnit("tiktok", 1_000, 1.0).midCents).toBe(10_000);
  });
});

describe("anchor, quantity, verdict, price step, tier", () => {
  const estimate = estimateUnit("tiktok", 205_300, 4.1);

  it("unitAnchor", () => {
    expect(unitAnchor(estimate, 150_000)).toEqual({ anchorCents: 150_000, anchorKind: "rate_card" });
    expect(unitAnchor(estimate, null)).toEqual({ anchorCents: 150_000, anchorKind: "estimate" });
    expect(unitAnchor(estimateUnit("tiktok", 1_187_400, 3.5), 400_000).anchorCents).toBe(400_000);
  });

  it("forQuantity", () => {
    expect(forQuantity({ estimate, anchorCents: 150_000 }, 3)).toEqual({
      estimate: { lowCents: 390_000, midCents: 450_000, highCents: 540_000 },
      anchorCents: 450_000,
    });
  });

  it("priceVerdict", () => {
    expect(priceVerdict(350_000, 400_000)).toEqual({ verdict: "below", diffCents: -50_000, suggestedCounterCents: 400_000 });
    expect(priceVerdict(400_000, 400_000)).toEqual({ verdict: "meets", diffCents: 0, suggestedCounterCents: null });
    expect(priceVerdict(450_000, 400_000)).toEqual({ verdict: "above", diffCents: 50_000, suggestedCounterCents: null });
  });

  it("isValidPrice", () => {
    expect(isValidPrice(5_000)).toBe(true);
    expect(isValidPrice(10_000_000)).toBe(true);
    expect(isValidPrice(0)).toBe(false);
    expect(isValidPrice(4_999)).toBe(false);
    expect(isValidPrice(7_500)).toBe(false);
    expect(isValidPrice(10_005_000)).toBe(false);
    expect(isValidPrice(5000.5)).toBe(false);
    expect(isValidPrice(undefined)).toBe(false);
  });

  it("tierFor", () => {
    expect(tierFor(24_999)).toBe("nano");
    expect(tierFor(25_000)).toBe("micro");
    expect(tierFor(99_999)).toBe("micro");
    expect(tierFor(100_000)).toBe("mid");
    expect(tierFor(499_999)).toBe("mid");
    expect(tierFor(500_000)).toBe("macro");
  });
});
