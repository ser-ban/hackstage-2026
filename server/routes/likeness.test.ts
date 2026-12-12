// Likeness and consent: the two endpoints, the admin reset, and the gate on a talking preview.
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { ContentPlanSchema, LikenessRosterItemSchema, LikenessRosterSchema, type Concept } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter } from "../ai/testing";
import { buildApp } from "../app";
import type { ImageAdapter, TalkAdapter, VideoAdapter } from "../content/preview-adapters";
import type { VoiceAdapter } from "../content/voice";

const TAVO = "tiktok:tavo";
const patchUrl = (creatorId: string, managerId?: string) => `/api/likeness/${encodeURIComponent(creatorId)}${managerId ? `?managerId=${managerId}` : ""}`;

describe("GET /api/likeness and PATCH /api/likeness/:creatorId", () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({ webDist: "/nonexistent" });
  });
  afterAll(async () => {
    await app.close();
  });
  const list = async (query = "?managerId=mgr_label") => app.inject({ method: "GET", url: `/api/likeness${query}` });
  const patch = (creatorId: string, payload: unknown, managerId?: string) => app.inject({ method: "PATCH", url: patchUrl(creatorId, managerId), payload: payload as object });

  it("GET /api/likeness/:creatorId reads one record: an independent's own, a managed creator's, and 404 for anyone else", async () => {
    const one = (creatorId: string, managerId?: string) => app.inject({ method: "GET", url: patchUrl(creatorId, managerId) });
    // An independent creator who has changed nothing: the seeded record, in the shape of the list.
    const LAVINIA = "instagram:lavinia.mereuta.fit";
    const seeded = await one(LAVINIA, "independent");
    expect(seeded.statusCode).toBe(200);
    expect(LikenessRosterItemSchema.parse(seeded.json())).toMatchObject({
      creatorId: LAVINIA,
      name: expect.any(String),
      handle: "lavinia.mereuta.fit",
      platform: "instagram",
      tier: expect.any(String),
      authority: expect.any(Number),
      consent: "preview",
      excluded: [],
      until: null,
      faceOnFile: false,
      voiceOnFile: false,
    });
    expect(seeded.payload).not.toMatch(/cents|rate|price|€|EUR/i);
    // The same record without naming who holds it.
    expect((await one(LAVINIA)).json()).toEqual(seeded.json());
    // After her own change, the read gives what the PATCH answered.
    const changed = await patch(LAVINIA, { consent: "none", excluded: ["crypto"], until: "2027-03-31" }, "independent");
    expect(changed.statusCode).toBe(200);
    const after = await one(LAVINIA, "independent");
    expect(after.json()).toEqual(changed.json());
    expect(LikenessRosterItemSchema.parse(after.json())).toMatchObject({ consent: "none", excluded: ["crypto"], until: "2027-03-31" });
    await patch(LAVINIA, { consent: "preview", excluded: [], until: null }, "independent");

    // A managed creator: the record as the label holds it, the same item as in the list.
    const tavo = await one(TAVO, "mgr_label");
    expect(tavo.statusCode).toBe(200);
    expect(tavo.json()).toEqual(LikenessRosterSchema.parse((await list()).json()).creators[0]);
    expect((await one(TAVO)).json()).toEqual(tavo.json());
    expect(LikenessRosterItemSchema.parse(tavo.json())).toMatchObject({ creatorId: TAVO, consent: "preview", faceOnFile: true, voiceOnFile: true });

    // Someone else's record, an unknown id, an unknown manager.
    for (const res of [await one(TAVO, "independent"), await one(TAVO, "mgr_agency"), await one(LAVINIA, "mgr_label"), await one("tiktok:nobody", "independent"), await one("tiktok:nobody")]) {
      expect(res.statusCode).toBe(404);
      expect(res.json().error).toMatchObject({ code: "not_found", message: expect.any(String) });
    }
    const unknown = await one(TAVO, "mgr_nobody");
    expect(unknown.statusCode).toBe(400);
    expect(unknown.json().error.code).toBe("invalid_request");
  });

  it("lists the label's 23 creators with name, handle, tier and platform, and no money field", async () => {
    const res = await list();
    expect(res.statusCode).toBe(200);
    const body = LikenessRosterSchema.parse(res.json());
    expect(body.managerId).toBe("mgr_label");
    expect(body.creators).toHaveLength(23);
    expect(body.creators[0]).toEqual({
      creatorId: TAVO,
      name: "TAVO",
      handle: "tavo",
      tier: "macro",
      platform: "tiktok",
      authority: 88,
      consent: "preview",
      // From data/media/: the generated portrait, and the saved clips made with a cloned voice.
      faceOnFile: true,
      faceKind: "fictional",
      voiceOnFile: true,
      excluded: [],
      until: null,
      updatedAt: "2026-12-12T12:40:00.000Z",
    });
    const count = (consent: string) => body.creators.filter((item) => item.consent === consent).length;
    expect([count("preview"), count("licensed"), count("none")]).toEqual([20, 2, 1]);
    // What is on file: TAVO's portrait and voice, and the portrait of one more creator of the label.
    expect(body.creators.filter((item) => item.faceOnFile || item.voiceOnFile).map((item) => item.creatorId)).toEqual([TAVO, "tiktok:kaiser.nord"]);
    expect(body.creators.filter((item) => item.voiceOnFile).map((item) => item.creatorId)).toEqual([TAVO]);
    expect(res.payload).not.toMatch(/cents|rate|price|€|EUR/i);
    // The label is the default; the other manager's roster starts at preview too, with one creator at none.
    expect(LikenessRosterSchema.parse((await list("")).json()).managerId).toBe("mgr_label");
    const agency = LikenessRosterSchema.parse((await list("?managerId=mgr_agency")).json());
    expect(agency.creators).toHaveLength(8);
    expect(agency.creators.filter((item) => item.consent === "none").map((item) => item.creatorId)).toEqual(["instagram:controller.si.cafea"]);
    expect(agency.creators.filter((item) => item.consent === "preview")).toHaveLength(7);
  });

  it("an unknown manager answers 400 invalid_request", async () => {
    const res = await list("?managerId=mgr_other");
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("invalid_request");
  });

  it("a change answers the creator's record and shows in the list", async () => {
    const id = "tiktok:student.in.cluj";
    const res = await patch(id, { consent: "preview", excluded: ["gambling", "crypto"], until: "2027-09-30" });
    expect(res.statusCode).toBe(200);
    const item = LikenessRosterItemSchema.parse(res.json());
    expect(item).toMatchObject({ creatorId: id, name: "Teodor Marinescu", consent: "preview", excluded: ["gambling", "crypto"], until: "2027-09-30", faceOnFile: false, faceKind: null, voiceOnFile: false });
    expect(item.updatedAt).not.toBe("2026-12-12T12:40:00.000Z");
    const listed = LikenessRosterSchema.parse((await list()).json()).creators.find((entry) => entry.creatorId === id);
    expect(listed).toEqual(item);
    // One field at a time; the others stay.
    expect(LikenessRosterItemSchema.parse((await patch(id, { until: null })).json())).toMatchObject({ consent: "preview", excluded: ["gambling", "crypto"], until: null });
    expect(LikenessRosterItemSchema.parse((await patch(id, { excluded: [] }, "mgr_label")).json())).toMatchObject({ consent: "preview", excluded: [], until: null });
  });

  it("refuses a body that does not match: 400 invalid_request, and nothing changes", async () => {
    const before = (await list()).json();
    for (const body of [{}, { consent: "yes" }, { excluded: ["weapons"] }, { excluded: ["alcohol", "alcohol"] }, { until: "next year" }, { until: "2027-02-30" }, { consent: "preview", faceOnFile: true }, { voiceOnFile: true }]) {
      const res = await patch("tiktok:fps.pe.zero", body);
      expect(res.statusCode, JSON.stringify(body)).toBe(400);
      expect(res.json().error.code).toBe("invalid_request");
    }
    const empty = await app.inject({ method: "PATCH", url: patchUrl("tiktok:fps.pe.zero") });
    expect(empty.statusCode).toBe(400);
    expect((await list()).json()).toEqual(before);
  });

  it("an unknown creator, an independent one under a manager, a signed one as independent and another manager's creator answer 404 not_found", async () => {
    const agencyId = LikenessRosterSchema.parse((await list("?managerId=mgr_agency")).json()).creators[0].creatorId;
    for (const [id, managerId] of [["tiktok:nobody", undefined], ["tiktok:ada.solc", undefined], ["tiktok:ada.solc", "mgr_agency"], [TAVO, "independent"], ["tiktok:nobody", "independent"], [agencyId, "mgr_label"], [TAVO, "mgr_agency"]] as const) {
      const res = await patch(id, { consent: "licensed" }, managerId);
      expect(res.statusCode, id).toBe(404);
      expect(res.json().error.code).toBe("not_found");
    }
    expect(LikenessRosterSchema.parse((await list()).json()).creators[0].consent).toBe("preview");
    // The agency sets the record of its own creator.
    expect((await patch(agencyId, { consent: "preview" }, "mgr_agency")).statusCode).toBe(200);
  });

  it("an independent creator sets their own record, and no list shows it", async () => {
    const res = await patch("tiktok:ada.solc", { excluded: ["alcohol"], until: "2027-03-31" }, "independent");
    expect(res.statusCode).toBe(200);
    // Seeded at preview, with the generated portrait on file.
    expect(LikenessRosterItemSchema.parse(res.json())).toMatchObject({ creatorId: "tiktok:ada.solc", name: "Ada Solc", consent: "preview", excluded: ["alcohol"], until: "2027-03-31", faceOnFile: true, faceKind: "fictional", voiceOnFile: false });
    for (const query of ["?managerId=mgr_label", "?managerId=mgr_agency"]) {
      expect(LikenessRosterSchema.parse((await list(query)).json()).creators.some((item) => item.creatorId === "tiktok:ada.solc")).toBe(false);
    }
    // The list answers for a manager's roster only.
    const all = await list("?managerId=independent");
    expect(all.statusCode).toBe(400);
    expect(all.json().error.code).toBe("invalid_request");
  });

  it("the admin reset puts every record back to the seed", async () => {
    await patch(TAVO, { consent: "none", excluded: ["politics"] });
    expect(LikenessRosterSchema.parse((await list()).json()).creators[0]).toMatchObject({ consent: "none", excluded: ["politics"] });
    expect((await app.inject({ method: "POST", url: "/api/admin/reset" })).statusCode).toBe(200);
    const body = LikenessRosterSchema.parse((await list()).json());
    expect(body.creators[0]).toMatchObject({ consent: "preview", excluded: [], updatedAt: "2026-12-12T12:40:00.000Z" });
    expect(body.creators.filter((item) => item.consent === "licensed").map((item) => item.creatorId)).toEqual(["instagram:kosmetika.diana.blu", "tiktok:ramasul.bun"]);
    expect(body.creators.filter((item) => item.consent === "none").map((item) => item.creatorId)).toEqual(["instagram:veda.lorin"]);
    expect(LikenessRosterSchema.parse((await list("?managerId=mgr_agency")).json()).creators.filter((item) => item.consent === "none")).toHaveLength(1);
  });
});

// The gate, with scripted adapters: no network, short timings. Plans come from the templates.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const MP4 = Buffer.from("clip-bytes-0123456789");
const MP3 = Buffer.from("ID3-fake-mp3-bytes");

async function gateApp() {
  const calls = { image: 0, talk: 0, video: 0, voice: 0 };
  const job = { requestId: "req", statusUrl: "https://example.invalid/status", responseUrl: "https://example.invalid/result" };
  const image: ImageAdapter = {
    async generate() {
      calls.image += 1;
      return JPEG;
    },
  };
  const voice: VoiceAdapter = {
    kind: "cloned",
    async synthesize() {
      calls.voice += 1;
      return MP3;
    },
  };
  const talk: TalkAdapter = {
    audio: "inline",
    async submit() {
      calls.talk += 1;
      return job;
    },
    status: async () => "completed",
    download: async () => MP4,
  };
  const video: VideoAdapter = {
    async submit() {
      calls.video += 1;
      return job;
    },
    status: async () => "completed",
    download: async () => MP4,
  };
  const app = await buildApp({
    webDist: "/nonexistent",
    committedCache: false,
    adapters: [fakeAdapter([{ kind: "ok", data: { setting: "A rehearsal room with flight cases.", still: "A hand holds a plain can on a table.", motion: "The hand lifts the can." } }])],
    env: { ...FAKE_ENV, AI_MODE: "cache_only" },
    preview: { image, video, voice, talk, publicBaseUrl: null, pollMs: 10, capMs: 2_000, runtimeDir: mkdtempSync(path.join(os.tmpdir(), "likeness-gate-")) },
  });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const planUrl = (id: string) => `/api/offers/${id}/content-plan`;
  // The manager's view: the brand is given nothing of a preview before it is shared.
  const plan = async (id: string) => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${planUrl(id)}?viewer=manager` })).json());
  /** Allows generated media, approves the first concept with (or without) the creator on camera, switches the model step on. */
  const prepare = async (id: string, onCamera: boolean): Promise<Concept> => {
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await plan(id)).concepts.find((item) => item.previewable !== onCamera)!;
    await post(`${planUrl(id)}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
    await post("/api/admin/ai-mode", { mode: "live" });
    return concept;
  };
  const preview = (id: string) => post(`${planUrl(id)}/preview`, { actor: "manager" });
  const consent = (creatorId: string, level: string, managerId?: string) => app.inject({ method: "PATCH", url: patchUrl(creatorId, managerId), payload: { consent: level } });
  const settled = async (id: string) => {
    for (let i = 0; i < 400; i += 1) {
      const now = await plan(id);
      if (now.preview.status === "ready" || now.preview.status === "failed") return now;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`the preview of ${id} did not finish`);
  };
  return { app, calls, plan, prepare, preview, consent, settled };
}

describe("the gate: a talking preview needs a consent level above none", () => {
  it("the plan carries the level in force, beside the face reference", async () => {
    const t = await gateApp();
    try {
      expect(await t.plan("off_demo_tavo")).toMatchObject({ faceReference: { kind: "fictional" }, likenessConsent: "preview" });
      // An independent creator holds her own record: the seed has her at preview.
      expect(await t.plan("off_demo_ada")).toMatchObject({ faceReference: { kind: "fictional" }, likenessConsent: "preview" });
      await t.consent(TAVO, "licensed");
      expect((await t.plan("off_demo_tavo")).likenessConsent).toBe("licensed");
    } finally {
      await t.app.close();
    }
  });

  it("at none a talking preview is refused with 409 consent_required and nothing is generated; at preview it starts", async () => {
    const t = await gateApp();
    try {
      expect((await t.consent(TAVO, "none")).statusCode).toBe(200);
      const concept = await t.prepare("off_demo_tavo", true);
      expect(concept.previewable).toBe(false);
      const blocked = await t.plan("off_demo_tavo");
      expect(blocked.likenessConsent).toBe("none");
      // The control does not exist: the server would refuse.
      expect(blocked.preview).toMatchObject({ status: "none", available: false });

      const refused = await t.preview("off_demo_tavo");
      expect(refused.statusCode).toBe(409);
      expect(refused.json().error).toMatchObject({ code: "consent_required", message: "The consent on record for this creator allows no generated face or voice." });
      expect(ContentPlanSchema.parse(refused.json().error.details.plan)).toMatchObject({ likenessConsent: "none", preview: { status: "none" } });
      expect(t.calls).toEqual({ image: 0, talk: 0, video: 0, voice: 0 });

      expect((await t.consent(TAVO, "preview")).statusCode).toBe(200);
      expect((await t.plan("off_demo_tavo")).preview.available).toBe(true);
      const started = await t.preview("off_demo_tavo");
      expect(started.statusCode).toBe(200);
      expect(ContentPlanSchema.parse(started.json())).toMatchObject({ likenessConsent: "preview", preview: { status: "queued", clipKind: "talking", face: "fictional" } });
      expect((await t.settled("off_demo_tavo")).preview).toMatchObject({ status: "ready", clipKind: "talking" });
      expect(t.calls).toMatchObject({ talk: 1, video: 0 });

      // A preview that exists keeps playing when the level goes back to none; the plan says what the level is.
      await t.consent(TAVO, "none");
      expect(await t.plan("off_demo_tavo")).toMatchObject({ likenessConsent: "none", preview: { status: "ready", clipKind: "talking" } });
    } finally {
      await t.app.close();
    }
  });

  it("licensed allows a talking preview too", async () => {
    const t = await gateApp();
    try {
      await t.consent(TAVO, "licensed");
      await t.prepare("off_demo_tavo", true);
      expect((await t.preview("off_demo_tavo")).statusCode).toBe(200);
      expect((await t.settled("off_demo_tavo")).preview.clipKind).toBe("talking");
    } finally {
      await t.app.close();
    }
  });

  it("an independent creator's own record decides: refused once she sets none, started at her seeded level", async () => {
    const t = await gateApp();
    try {
      // No manager sets her record; she does.
      expect((await t.consent("tiktok:ada.solc", "none")).statusCode).toBe(404);
      expect((await t.consent("tiktok:ada.solc", "none", "independent")).statusCode).toBe(200);
      await t.prepare("off_demo_ada", true);
      expect(await t.plan("off_demo_ada")).toMatchObject({ likenessConsent: "none", preview: { available: false } });
      const res = await t.preview("off_demo_ada");
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("consent_required");
      expect(t.calls).toEqual({ image: 0, talk: 0, video: 0, voice: 0 });

      // Back to the seed: preview.
      expect((await t.app.inject({ method: "POST", url: "/api/admin/reset" })).statusCode).toBe(200);
      await t.prepare("off_demo_ada", true);
      expect(await t.plan("off_demo_ada")).toMatchObject({ likenessConsent: "preview", preview: { available: true } });
      expect((await t.preview("off_demo_ada")).statusCode).toBe(200);
      expect((await t.settled("off_demo_ada")).preview).toMatchObject({ status: "ready", clipKind: "talking", face: "fictional" });
      expect(t.calls).toMatchObject({ talk: 1 });
    } finally {
      await t.app.close();
    }
  });

  it("a faceless preview uses no likeness and is never refused for consent", async () => {
    const t = await gateApp();
    try {
      await t.consent(TAVO, "none");
      await t.consent("tiktok:ada.solc", "none", "independent");
      for (const id of ["off_demo_tavo", "off_demo_ada"]) {
        const concept = await t.prepare(id, false);
        expect(concept.previewable).toBe(true);
        const before = await t.plan(id);
        expect(before).toMatchObject({ likenessConsent: "none", preview: { available: true } });
        const res = await t.preview(id);
        expect(res.statusCode, id).toBe(200);
        expect(ContentPlanSchema.parse(res.json()).preview).toMatchObject({ status: "queued", clipKind: "faceless" });
        expect((await t.settled(id)).preview).toMatchObject({ status: "ready", clipKind: "faceless", face: null });
      }
      expect(t.calls).toMatchObject({ talk: 0, video: 2 });
    } finally {
      await t.app.close();
    }
  });

  it("the earlier refusals keep their order: the policy, the approval and the face reference come first", async () => {
    const t = await gateApp();
    try {
      await t.consent(TAVO, "none");
      const res = await t.preview("off_demo_tavo");
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("preview_not_allowed");
    } finally {
      await t.app.close();
    }
  });
});

describe("the gate and the saved talking clip of the stage example", () => {
  it("at none the saved clip is not started; at preview it answers ready at once", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    try {
      const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
      const url = "/api/offers/off_demo_tavo/content-plan";
      const plan = async () => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=manager` })).json());
      const talking = (await plan()).concepts.find((concept) => concept.format === "day_in_life")!;
      await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: talking.id });
      expect((await plan()).preview.available).toBe(true);

      await app.inject({ method: "PATCH", url: patchUrl(TAVO), payload: { consent: "none" } });
      expect((await plan()).preview.available).toBe(false);
      const refused = await post(`${url}/preview`, { actor: "manager" });
      expect(refused.statusCode).toBe(409);
      expect(refused.json().error.code).toBe("consent_required");

      await app.inject({ method: "PATCH", url: patchUrl(TAVO), payload: { consent: "preview" } });
      const played = ContentPlanSchema.parse((await post(`${url}/preview`, { actor: "manager" })).json());
      expect(played).toMatchObject({ likenessConsent: "preview", preview: { status: "ready", saved: true, clipKind: "talking", face: "fictional", voice: "cloned" } });
    } finally {
      await app.close();
    }
  });
});
