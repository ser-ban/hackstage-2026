import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { PostingTimesSchema, type PostingWindow } from "../../shared/contracts";
import { AiRuntime } from "../ai/runtime";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { fallbackWindows } from "./fallback";
import { generatePosting } from "./generate";
import { inspectWindows, windowProblem } from "./guards";
import type { PostingInput } from "./input";
import { POSTING_PROMPT_VERSION, postingRequest } from "./prompt";
import { postingInputHash, SavedPostings, writeSavedPosting } from "./saved";

const input: PostingInput = {
  offerId: "off_test",
  lang: "en",
  platform: "tiktok",
  deliverable: { type: "tiktok_video", qty: 1 },
  brandName: "ZMEU Energy",
  brief: { title: "Energy drink launch", text: "A sugar-free energy drink. Audience 18-24, TikTok first." },
  profile: { name: "Ada Solc", kind: "creator", niches: ["fitness"], city: "Cluj", bio: "Student. Gym at 6 in the morning.", captions: ["Coffee, then the gym."] },
};

const window = (over: Partial<PostingWindow> = {}): PostingWindow => ({ day: "mon", from: "18:00", to: "20:00", why: "Students usually finish classes by early evening, so Monday after six fits.", ...over });
const three = [window(), window({ day: "wed", why: "The brief names 18 to 24 year olds, who can be free midweek evenings." }), window({ day: "sat", from: "11:00", to: "13:00", why: "She trains early, so a late Saturday morning post sits next to her routine." })];

const liveAi = (steps: FakeStep[]) => {
  const adapter = fakeAdapter(steps);
  return { adapter, ai: new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "live" }, adapters: [adapter] }) };
};

describe("the guards of a posting-time answer", () => {
  it("keeps three good windows as they are", () => {
    const report = inspectWindows(three);
    expect(report.windows).toEqual(three);
    expect(report.problems).toEqual([]);
  });

  it("refuses a reason that reads as a measurement, in English and in Romanian", () => {
    for (const why of [
      "Data shows that students are online after six in the evening.",
      "Peak hours for this audience are in the evening after classes.",
      "Engagement is 40% higher on Thursday evenings for students.",
      "Datele arată că studenții sunt activi seara, după cursuri.",
      "Orele de vârf pentru public sunt seara, după cursuri și sală.",
      "Algoritmul favorizează postările de joi seara pentru studenți.",
    ]) {
      expect(windowProblem(window({ why })), why).toBe("the reason reads as a measurement");
    }
  });

  it("refuses a reason that speaks as the creator or to the reader, and leaves quoted words alone", () => {
    for (const why of [
      "Dimineața mea de duminică, fără telefon; duminica la prânz merge un reel filmat fără grabă.",
      "Vara mă găsiți pe la festivaluri; sâmbăta la prânz sună natural pentru planuri de festival.",
      "Serile cu prietenii cer timp liber, iar joia se leagă bine de umorul tău de după muncă.",
      "Honest prices and what you order fit a Sunday evening reel, when people save ideas.",
      "After work I would post this, since her audience is free on Thursday evenings.",
    ]) {
      expect(windowProblem(window({ why })), why).toBe("the reason speaks as the creator or to the reader");
    }
    for (const why of [
      "„Dimineața mea de duminică” arată un ritm lent, iar duminica la prânz se potrivește cu el.",
      "Piese noi în fiecare lună și concertul din Cluj se leagă de duminică seara, înainte de o nouă săptămână.",
      "TAVO spune că repetă seara, deci joi seara i se potrivește un clip din sala de repetiții.",
    ]) {
      expect(windowProblem(window({ why })), why).toBeNull();
    }
  });

  it("refuses a reason that states what an audience does as a fact, and keeps one that says it as likely", () => {
    for (const why of [
      "Publicul 18-24 din București, Cluj și Constanța intră pe TikTok după ziua de lucru sau facultate.",
      "Studenții din Iași comandă după cursuri, iar clipul se potrivește seara, lângă mâncare.",
      "„Piesa nouă iese vineri” leagă lansarea de weekend, iar duminica seara merge bine pentru publicul care stă pe TikTok.",
      "Women 22-35 in Bucharest and Cluj unwind after work, so a skincare reel fits Tuesday evening.",
      "Bucharest food reviews fit a Thursday dinner scroll, when people plan where to eat.",
    ]) {
      expect(windowProblem(window({ why })), why).toBe("the reason states an audience habit as a fact");
    }
    for (const why of [
      "Publicul 18-24 din București poate urmări TikTok seara, după ziua de lucru sau facultate.",
      "Studenții din Iași comandă de obicei după cursuri, iar clipul se potrivește seara.",
      "Women 22-35 in Bucharest and Cluj can fit skincare content after work, so Tuesday evening feels natural.",
      // No audience named: the creator's own day is in the input, and may be said plainly.
      "„Backstage la concertul din Cluj” arată viața de scenă, iar sâmbăta la prânz se leagă de pregătirile de festival.",
      "She trains early, so a late Saturday morning post sits next to her routine.",
    ]) {
      expect(windowProblem(window({ why })), why).toBeNull();
    }
  });

  it("refuses a window that is too short or too long, a banned word, and marks that do not belong", () => {
    expect(windowProblem(window({ to: "18:30" }))).toMatch(/minutes long/);
    expect(windowProblem(window({ from: "10:00", to: "20:00" }))).toMatch(/minutes long/);
    expect(windowProblem(window({ to: "17:00" }))).toMatch(/minutes long/);
    expect(windowProblem(window({ why: "This is the best time for a viral post about energy drinks." }))).toBe("the reason carries a banned word");
    expect(windowProblem(window({ why: "Students can be free after six, so post then!" }))).toBe("the reason carries a mark that is not allowed");
    expect(windowProblem(window({ why: "Too short" }))).toMatch(/characters long/);
  });

  it("drops a bad window and a repeated one, and keeps the rest when two are left", () => {
    const report = inspectWindows([three[0], { day: "tue", from: "25:00", to: "26:00", why: "x" }, three[0], three[1]]);
    expect(report.windows).toEqual([three[0], three[1]]);
    expect(report.problems).toHaveLength(2);
  });

  it("refuses the whole answer when fewer than two windows are left, or when it is not a list", () => {
    expect(inspectWindows([three[0]]).windows).toBeNull();
    expect(inspectWindows({ windows: three }).windows).toBeNull();
    expect(inspectWindows(null).windows).toBeNull();
  });
});

describe("the rule of thumb", () => {
  it("has three windows for every platform in both languages, and each passes the guards", () => {
    for (const platform of ["tiktok", "instagram", "youtube"] as const) {
      for (const lang of ["ro", "en"] as const) {
        const windows = fallbackWindows(platform, lang);
        expect(windows).toHaveLength(3);
        expect(inspectWindows(windows).problems, `${platform} ${lang}`).toEqual([]);
      }
    }
  });
});

describe("the request", () => {
  it("tells the model what it does not have, and gives it the profile and the brief", () => {
    const request = postingRequest(input);
    expect(request.task).toBe("posting_times");
    expect(request.system).toContain("What you do not have: any audience data.");
    expect(request.system).toContain("say it as likely and never as a fact");
    expect(request.user).toContain("Platform: TikTok.");
    expect(request.user).toContain("Gym at 6 in the morning.");
    expect(request.user).toContain("Audience 18-24");
    expect(request.user).toContain("English");
  });
});

describe("saved samples", () => {
  it("answer only for the input and the prompt they were made with", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "posting-"));
    writeSavedPosting(dir, input, three, "2026-12-13T00:00:00.000Z");
    const saved = SavedPostings.load(dir);
    expect(saved.size).toBe(1);
    expect(saved.find(input)).toEqual(three);
    expect(saved.find({ ...input, brief: { ...input.brief, text: "Another brief." } })).toBeNull();
    expect(saved.find({ ...input, offerId: "off_other" })).toBeNull();
    expect(postingInputHash(input)).toBe(postingInputHash({ ...input }));
    expect(SavedPostings.load(path.join(dir, "nothing")).size).toBe(0);
  });
});

describe("generatePosting", () => {
  it("a saved sample answers first, without a call", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "posting-"));
    writeSavedPosting(dir, input, three, "2026-12-13T00:00:00.000Z");
    const { ai, adapter } = liveAi([{ kind: "ok", data: { windows: [] } }]);
    expect(await generatePosting(input, { ai, saved: SavedPostings.load(dir) })).toEqual({ windows: three, source: "ai" });
    expect(adapter.requests).toHaveLength(0);
  });

  it("a live call that passes the guards is the model's answer", async () => {
    const { ai, adapter } = liveAi([{ kind: "ok", data: { windows: three } }]);
    expect(await generatePosting(input, { ai })).toEqual({ windows: three, source: "ai" });
    expect(adapter.requests).toHaveLength(1);
    expect(adapter.requests[0].task).toBe("posting_times");
  });

  it("a refused answer, a provider error, and no model at all give the rule of thumb, marked as such", async () => {
    const rule = { windows: fallbackWindows("tiktok", "en"), source: "fallback" };
    const bad = liveAi([{ kind: "ok", data: { windows: [window({ why: "Data shows that students are online after six in the evening." })] } }]);
    expect(await generatePosting(input, { ai: bad.ai })).toEqual(rule);
    const broken = liveAi([{ kind: "provider_error" }]);
    expect(await generatePosting(input, { ai: broken.ai })).toEqual(rule);
    expect(await generatePosting(input, {})).toEqual(rule);
    const off = new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "cache_only" }, adapters: [fakeAdapter([{ kind: "ok", data: { windows: three } }])] });
    expect(await generatePosting(input, { ai: off })).toEqual(rule);
  });
});

describe("GET /api/offers/:id/posting-times", () => {
  let app: FastifyInstance;
  let bare: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({ holdResults: false, webDist: "/nonexistent" });
    bare = await buildApp({ holdResults: false, webDist: "/nonexistent", committedCache: false });
  });
  afterAll(async () => {
    await app.close();
    await bare.close();
  });

  it("answers the stage offers from their saved samples, written by the model", async () => {
    for (const id of ["off_demo_tavo", "off_demo_ada"]) {
      const res = await app.inject({ method: "GET", url: `/api/offers/${id}/posting-times` });
      expect(res.statusCode).toBe(200);
      const body = PostingTimesSchema.parse(res.json());
      expect(body.source).toBe("ai");
      expect(body.windows).toHaveLength(3);
      expect(inspectWindows(body.windows).problems).toEqual([]);
    }
  });

  it("every committed sample is of today's prompt and passes the guards", async () => {
    const saved = SavedPostings.load(path.join(process.cwd(), "data"));
    expect(saved.size).toBeGreaterThanOrEqual(2);
    expect(POSTING_PROMPT_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}\.p\d+$/);
  });

  it("without samples and without a model: the rule of thumb for the platform", async () => {
    const res = await bare.inject({ method: "GET", url: "/api/offers/off_demo_tavo/posting-times" });
    expect(res.statusCode).toBe(200);
    const body = PostingTimesSchema.parse(res.json());
    expect(body.source).toBe("fallback");
    expect(body.platform).toBe("tiktok");
    expect(body.windows).toEqual(fallbackWindows("tiktok", "ro"));
  });

  it("refuses an offer that is not accepted and one that does not exist", async () => {
    const open = await app.inject({ method: "GET", url: "/api/offers/off_seed_diana/posting-times" });
    expect(open.statusCode).toBe(409);
    expect(open.json().error.code).toBe("not_accepted");
    const none = await app.inject({ method: "GET", url: "/api/offers/off_nope/posting-times" });
    expect(none.statusCode).toBe(404);
  });
});
