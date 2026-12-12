import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { StudioRosterFitsSchema } from "../../shared/contracts";
import { buildApp } from "../app";
import { moodNiches, studioReason, studioRosterFits } from "../match/studio-fits";
import { loadDataset } from "../store/dataset";

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp({ holdResults: false, webDist: "/nonexistent", committedCache: false });
});
afterAll(async () => {
  await app.close();
});
const fits = async (query: string) => app.inject({ method: "GET", url: `/api/studio/roster-fits?${query}` });

describe("mood to niches", () => {
  it("Latin pop, summer: lifestyle and fashion lead, with travel, fitness and music behind", () => {
    const weights = moodNiches("Latin pop, summer");
    const ranked = [...weights.entries()].sort((a, b) => b[1] - a[1]).map(([niche]) => niche);
    expect(ranked.slice(0, 2)).toEqual(["lifestyle", "fashion"]);
    for (const niche of ["travel", "fitness", "music"]) expect(ranked).toContain(niche);
    expect(weights.has("finance")).toBe(false);
  });

  it("Romanian, diacritics and a niche named outright", () => {
    expect(moodNiches("Piesă de vară, dans").get("travel")).toBeGreaterThan(0);
    expect(moodNiches("piesa de VARA").get("travel")).toBe(moodNiches("Piesă de vară").get("travel"));
    expect(moodNiches("hype track for gamers").get("gaming")).toBeGreaterThan(0);
    expect(moodNiches("trap, noapte").get("fashion")).toBeGreaterThan(0);
  });

  it("an unknown mood still gets the content that carries most songs", () => {
    const weights = moodNiches("zzz qqq");
    expect(weights.get("lifestyle")).toBe(1);
    expect(weights.get("music")).toBe(0.5);
  });
});

describe("GET /api/studio/roster-fits", () => {
  it("returns up to 6 of the label's own creators, every size present, no money field", async () => {
    const res = await fits("mood=Latin%20pop%2C%20summer&managerId=mgr_label");
    expect(res.statusCode).toBe(200);
    const body = StudioRosterFitsSchema.parse(res.json());
    expect(body.managerId).toBe("mgr_label");
    expect(body.mood).toBe("Latin pop, summer");
    expect(body.fits).toHaveLength(6);
    for (const fit of body.fits) {
      expect(fit.creator.kind).toBe("creator");
      expect(fit.creator.manager).toEqual({ id: "mgr_label", name: "Velar Music", type: "label" });
      expect(Object.keys(fit).sort()).toEqual(["creator", "reason"]);
      expect(fit.reason.length).toBeLessThanOrEqual(180);
      expect(fit.reason).not.toMatch(/€|\b(eur|euro|lei|ron|price|fee|budget|rate)\b/i);
    }
    expect(new Set(body.fits.map((fit) => fit.creator.tier))).toEqual(new Set(["nano", "micro", "mid", "macro"]));
    expect(new Set(body.fits.map((fit) => fit.creator.id)).size).toBe(6);
    // TikTok and Instagram first.
    expect(body.fits.every((fit) => fit.creator.platform !== "youtube")).toBe(true);
    // A lifestyle or fashion creator leads for this mood.
    expect(["lifestyle", "fashion"]).toContain(body.fits[0].creator.niches[0]);
    // Nothing that looks like money anywhere in the payload.
    expect(JSON.stringify(res.json())).not.toMatch(/Cents|anchor|estimate|rateFrom/);
  });

  it("the manager defaults to the label; the agency gets its own creators", async () => {
    const byDefault = StudioRosterFitsSchema.parse((await fits("mood=Latin%20pop")).json());
    expect(byDefault.managerId).toBe("mgr_label");
    const agency = StudioRosterFitsSchema.parse((await fits("mood=Latin%20pop&managerId=mgr_agency")).json());
    expect(agency.fits.length).toBeGreaterThan(0);
    expect(agency.fits.every((fit) => fit.creator.manager?.id === "mgr_agency")).toBe(true);
  });

  it("a different mood ranks different creators first", async () => {
    const gym = StudioRosterFitsSchema.parse((await fits("mood=workout%20energy")).json());
    expect(gym.fits[0].creator.niches).toContain("fitness");
    const funny = StudioRosterFitsSchema.parse((await fits("mood=piesa%20amuzanta%2C%20meme")).json());
    expect(funny.fits[0].creator.niches).toContain("comedy");
  });

  it("a missing or unknown parameter answers 400 invalid_request", async () => {
    for (const query of ["", "mood=a", "mood=Latin%20pop&managerId=mgr_other"]) {
      const res = await fits(query);
      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe("invalid_request");
    }
  });
});

describe("studioRosterFits", () => {
  const dataset = loadDataset();

  it("never returns an artist or another manager's creator, and is the same on every call", () => {
    const a = studioRosterFits(dataset, "mgr_label", "Latin pop, summer");
    const b = studioRosterFits(dataset, "mgr_label", "Latin pop, summer");
    expect(a).toEqual(b);
    expect(a.fits.every((fit) => fit.creator.kind === "creator" && fit.creator.manager?.id === "mgr_label")).toBe(true);
  });

  it("the reason is built from the card", () => {
    const card = dataset.byId.get("tiktok:o.zi.cu.mine.buc")!.card;
    expect(studioReason(card, ["lifestyle"])).toBe("Lifestyle creator on TikTok, based in București; lifestyle content fits the song's mood.");
    expect(studioReason(card, [])).toBe("Lifestyle creator on TikTok, based in București; the closest of the label's creators for this mood.");
  });
});
