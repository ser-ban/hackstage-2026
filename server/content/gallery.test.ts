// The gallery of saved clips and the deals the seed starts with: no network, no provider.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, GalleryResponseSchema, OffersResponseSchema, type GalleryItem } from "../../shared/contracts";
import { FAKE_ENV } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { loadSeedRows } from "../store/offers";
import { previewCopy } from "../../web/src/features/content/copy";
import { GALLERY_LABELS, galleryLabels } from "./gallery";
import { loadSeedPlans } from "./seed-plans";

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "gallery-test-"));
const MEDIA = path.join(DEFAULT_DATA_DIR, "media");
const SEEDED = loadSeedPlans(DEFAULT_DATA_DIR);

async function appWith(persistDir?: string) {
  const app = await buildApp({ webDist: "/nonexistent", env: { ...FAKE_ENV, AI_MODE: "cache_only" }, persistDir, preview: { image: null, video: null, voice: null, talk: null, sound: null, runtimeDir: tmp() } });
  const get = (url: string) => app.inject({ method: "GET", url });
  const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
  const gallery = async (viewer?: "brand" | "manager") => GalleryResponseSchema.parse((await get(`/api/content/gallery${viewer ? `?viewer=${viewer}` : ""}`)).json());
  const plan = async (id: string, viewer: "brand" | "manager" = "brand") => ContentPlanSchema.parse((await get(`/api/offers/${id}/content-plan?viewer=${viewer}`)).json());
  return { app, get, post, gallery, plan };
}

/** The file a media address is served from, under data/media/. */
const fileOf = (url: string) => path.join(MEDIA, url.split("/").pop() as string);
/** The order of the top-level boxes of an mp4. */
function boxes(file: Buffer): string[] {
  const out: string[] = [];
  for (let at = 0; at + 8 <= file.length; ) {
    const size = file.readUInt32BE(at);
    out.push(file.toString("latin1", at + 4, at + 8));
    if (size < 8) break;
    at += size;
  }
  return out;
}
/** Width and height of a JPEG, read from its frame header. */
function jpegSize(file: Buffer): { width: number; height: number } {
  for (let at = 2; at + 9 < file.length; ) {
    const marker = file[at + 1];
    const length = file.readUInt16BE(at + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { height: file.readUInt16BE(at + 5), width: file.readUInt16BE(at + 7) };
    at += 2 + length;
  }
  throw new Error("no frame header");
}

describe("the deals the seed starts with", () => {
  it("fourteen accepted deals, each with a saved run, an approved concept and a shared preview that both sides see", async () => {
    const t = await appWith();
    try {
      expect(SEEDED).toHaveLength(14);
      const deals = new Map(loadSeedRows(DEFAULT_DATA_DIR).map((row) => [row.id, row]));
      for (const row of SEEDED) {
        expect(deals.get(row.offerId)?.script.at(-1)?.type, row.offerId).toBe("accepted");
        for (const viewer of ["brand", "manager"] as const) {
          const plan = await t.plan(row.offerId, viewer);
          expect(plan, `${row.offerId} for the ${viewer}`).toMatchObject({ source: "ai", approvedConceptId: row.conceptId, mediaPolicy: "preview_allowed" });
          expect(plan.preview, `${row.offerId} for the ${viewer}`).toMatchObject({ status: "ready", saved: true, released: true, url: `/api/media/preview/${row.offerId}-${row.conceptId}.mp4`, available: false });
          expect(Date.parse(plan.approvedAt as string)).toBeGreaterThan(Date.parse(plan.createdAt));
        }
      }
      // The two stage examples start as before: nothing approved, nothing shared.
      for (const id of ["off_demo_tavo", "off_demo_ada"]) {
        expect(await t.plan(id, "manager")).toMatchObject({ approvedConceptId: null, mediaPolicy: "strategy_only", preview: { status: "none", released: false } });
      }
    } finally {
      await t.app.close();
    }
  });

  it("both resets put the seeded plans back; a manager's change to one of them does not survive a reset", async () => {
    const t = await appWith();
    try {
      const id = SEEDED[0].offerId;
      await t.post(`/api/offers/${id}/content-plan/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "strategy_only" });
      expect((await t.plan(id)).preview.status).toBe("none");
      for (const body of [{ includeDemoCampaign: false }, undefined]) {
        expect((await t.post("/api/admin/reset", body)).statusCode).toBe(200);
        for (const row of SEEDED) expect((await t.plan(row.offerId)).preview, row.offerId).toMatchObject({ status: "ready", released: true });
      }
    } finally {
      await t.app.close();
    }
  });

  it("an offers file written by an older build gains the new deals at boot, and not the stage offers a stage reset left out", async () => {
    const dir = tmp();
    const first = await appWith(dir);
    await first.post("/api/admin/reset", { includeDemoCampaign: false });
    await first.app.close();
    // As a build before the gallery wrote it: the seven offers of then.
    const file = path.join(dir, "offers.json");
    const older = (JSON.parse(readFileSync(file, "utf8")) as Array<{ id: string }>).filter((offer) => !SEEDED.some((row) => row.offerId === offer.id));
    expect(older).toHaveLength(7);
    writeFileSync(file, JSON.stringify(older));
    writeFileSync(path.join(dir, "content-plans.json"), "[]");
    const next = await appWith(dir);
    try {
      const offers = OffersResponseSchema.parse((await next.get("/api/offers")).json()).offers;
      expect(offers).toHaveLength(21);
      expect(offers.some((offer) => offer.campaignId === "cmp_demo")).toBe(false);
      for (const row of SEEDED) expect((await next.plan(row.offerId)).preview, row.offerId).toMatchObject({ status: "ready", released: true });
    } finally {
      await next.app.close();
    }
  });
});

describe("GET /api/content/gallery", () => {
  it("the brand is given the fourteen shared clips, the studio clip and the consented clip, newest first, and nothing of the stage examples", async () => {
    const t = await appWith();
    try {
      const body = await t.gallery();
      expect(body.viewer).toBe("brand");
      const ids = body.items.map((item) => item.id);
      expect(ids).toHaveLength(16);
      expect(ids.filter((id) => id.startsWith("off_seed_")).sort()).toEqual(SEEDED.map((row) => `${row.offerId}-${row.conceptId}`).sort());
      expect(ids).toEqual(expect.arrayContaining(["studio_en_morenito-k3", "consented"]));
      expect(ids.some((id) => id.startsWith("off_demo_"))).toBe(false);
      const times = body.items.map((item) => item.savedAt);
      expect([...times].sort().reverse()).toEqual(times);
      // The default viewer is the brand; an unknown one is refused.
      expect((await t.get("/api/content/gallery?viewer=nobody")).statusCode).toBe(400);
      expect(JSON.stringify(body)).not.toMatch(/cents|price|EUR/i);
    } finally {
      await t.app.close();
    }
  });

  it("the new clips: at least 8 creators and 4 brands, ten faceless and four talking, each with its creator, brand, concept, labels and deal", async () => {
    const t = await appWith();
    try {
      const deals = (await t.gallery()).items.filter((item) => item.id.startsWith("off_seed_"));
      expect(new Set(deals.map((item) => item.creator?.id)).size).toBe(14);
      expect(new Set(deals.map((item) => item.brand))).toEqual(new Set(["ZMEU Energy", "Brumela", "Fuguța", "Larma Fest", "Miau Bun"]));
      expect(deals.filter((item) => item.clipKind === "faceless")).toHaveLength(10);
      expect(deals.filter((item) => item.clipKind === "talking")).toHaveLength(4);
      expect(new Set(deals.map((item) => item.creator?.platform))).toEqual(new Set(["tiktok", "instagram", "youtube"]));
      expect(new Set(deals.map((item) => item.creator?.tier))).toEqual(new Set(["nano", "micro", "mid", "macro"]));
      for (const item of deals) {
        expect(item.creator, item.id).toMatchObject({ id: expect.stringContaining(":"), name: expect.any(String), handle: expect.any(String), authority: expect.any(Number) });
        expect(item.offerId, item.id).toBe(item.id.slice(0, -3));
        expect(item.title.length, item.id).toBeGreaterThan(3);
        expect(item.caption, item.id).toMatch(/#ad$/);
        expect(item.durationS, item.id).toBeGreaterThanOrEqual(5);
        expect(item.durationS, item.id).toBeLessThanOrEqual(10);
        expect(item.labels[0], item.id).toBe(GALLERY_LABELS.fictional);
        expect(item.cues.length, item.id).toBeGreaterThan(0);
        if (item.clipKind === "talking") {
          // The voice is inside the clip; the person and the voice are named.
          expect(item, item.id).toMatchObject({ audioUrl: null, voice: "placeholder", bed: false });
          expect(item.labels, item.id).toEqual([GALLERY_LABELS.fictional, GALLERY_LABELS.faceFictional, GALLERY_LABELS.voicePlaceholder]);
        } else {
          // No voice: the clip plays with its generated sound bed.
          expect(item, item.id).toMatchObject({ voice: null, bed: true, music: false, audioUrl: expect.stringMatching(/-bed\.mp3$/) });
          expect(item.labels, item.id).toEqual([GALLERY_LABELS.fictional, GALLERY_LABELS.bed]);
        }
      }
    } finally {
      await t.app.close();
    }
  });

  it("every file of every item is in the repository: a clip under 2 MB that plays from its first bytes, a poster 360 px wide, the sound", async () => {
    const t = await appWith();
    try {
      const items = (await t.gallery("manager")).items;
      expect(items).toHaveLength(19);
      for (const item of items) {
        const clip = readFileSync(fileOf(item.url));
        const order = boxes(clip);
        expect(order.indexOf("moov"), item.id).toBeGreaterThanOrEqual(0);
        expect(order.indexOf("moov"), item.id).toBeLessThan(order.indexOf("mdat"));
        if (item.id.startsWith("off_seed_")) expect(clip.length, item.id).toBeLessThan(2_000_000);
        expect(item.posterUrl, item.id).toMatch(/-thumb\.jpg$/);
        const poster = readFileSync(fileOf(item.posterUrl as string));
        expect(jpegSize(poster), item.id).toEqual({ width: 360, height: 640 });
        expect(poster.length, item.id).toBeLessThan(60_000);
        if (item.audioUrl) expect(existsSync(fileOf(item.audioUrl)), item.id).toBe(true);
        // Served by the media route, the poster included.
        for (const url of [item.url, item.posterUrl as string]) expect((await t.get(url)).statusCode, url).toBe(200);
      }
    } finally {
      await t.app.close();
    }
  });

  it("the release rule: the manager sees a stage clip at once, the brand only after the manager has shared that preview", async () => {
    const t = await appWith();
    try {
      const of = (items: GalleryItem[]) => items.filter((item) => item.id.startsWith("off_demo_")).map((item) => item.id).sort();
      expect(of((await t.gallery("manager")).items)).toEqual(["off_demo_ada-k1", "off_demo_tavo-k1", "off_demo_tavo-k2"]);
      expect(of((await t.gallery("brand")).items)).toEqual([]);
      // The stage path for TAVO's faceless concept: allowed, approved, the saved clip served.
      const actions = "/api/offers/off_demo_tavo/content-plan/actions";
      await t.post(actions, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      await t.post(actions, { actor: "manager", type: "approve", conceptId: "k1" });
      expect(ContentPlanSchema.parse((await t.post("/api/offers/off_demo_tavo/content-plan/preview", { actor: "manager" })).json()).preview.status).toBe("ready");
      expect(of((await t.gallery("brand")).items)).toEqual([]);
      expect((await t.post(actions, { actor: "manager", type: "release_preview" })).statusCode).toBe(200);
      // Exactly the shared preview: the talking clip of the same deal was not shared.
      expect(of((await t.gallery("brand")).items)).toEqual(["off_demo_tavo-k1"]);
      const item = (await t.gallery("brand")).items.find((entry) => entry.id === "off_demo_tavo-k1") as GalleryItem;
      expect(item).toMatchObject({ offerId: "off_demo_tavo", brand: "ZMEU Energy", voice: "cloned", creator: { id: "tiktok:tavo", tier: "macro" } });
      expect(item.labels).toEqual([GALLERY_LABELS.fictional, GALLERY_LABELS.voiceCloned, GALLERY_LABELS.bed]);
    } finally {
      await t.app.close();
    }
  });

  it("a clip whose deal does not exist right now is still described from the seed, with no link", async () => {
    const t = await appWith();
    try {
      await t.post("/api/admin/reset", { includeDemoCampaign: false });
      const tavo = (await t.gallery("manager")).items.find((item) => item.id === "off_demo_tavo-k2") as GalleryItem;
      expect(tavo).toMatchObject({ offerId: null, clipKind: "talking", brand: "ZMEU Energy", creator: { name: "TAVO" }, voice: "cloned" });
      expect(tavo.labels).toEqual([GALLERY_LABELS.fictional, GALLERY_LABELS.faceFictional, GALLERY_LABELS.voiceCloned]);
    } finally {
      await t.app.close();
    }
  });

  it("the consented clip and the studio clip have no deal; the labels are the words of the content plan page", async () => {
    const t = await appWith();
    try {
      const items = (await t.gallery()).items;
      const consented = items.find((item) => item.id === "consented") as GalleryItem;
      expect(consented).toMatchObject({ creator: null, displayName: "Serban Stirosu", title: "Serban Stirosu", brand: null, offerId: null, clipKind: "talking", voice: "cloned", caption: null });
      expect(consented.labels).toEqual([GALLERY_LABELS.consented, GALLERY_LABELS.faceConsented]);
      expect(consented.labels.join(" ")).not.toMatch(/fictional/i);
      const studio = items.find((item) => item.id === "studio_en_morenito-k3") as GalleryItem;
      expect(studio).toMatchObject({ creator: null, displayName: null, brand: null, offerId: null, clipKind: "faceless", voice: null, bed: true });
      // One wording for both places.
      expect(GALLERY_LABELS).toMatchObject({
        fictional: previewCopy.label,
        faceFictional: previewCopy.faceFictional,
        faceConsented: previewCopy.faceConsented,
        faceConsentedOnly: previewCopy.faceConsentedOnly,
        voiceCloned: previewCopy.voiceCloned,
        voicePlaceholder: previewCopy.voicePlaceholder,
        bed: previewCopy.bed,
        music: previewCopy.music,
      });
      expect(galleryLabels({ clipKind: "talking", face: "consented", voice: "placeholder", audioUrl: null, bed: false, music: false })).toEqual([GALLERY_LABELS.fictional, GALLERY_LABELS.faceConsentedOnly, GALLERY_LABELS.voicePlaceholder]);
      expect(galleryLabels({ clipKind: "faceless", face: null, voice: null, audioUrl: "/api/media/songs/x.mp3", bed: false, music: true })).toEqual([GALLERY_LABELS.fictional, GALLERY_LABELS.music]);
    } finally {
      await t.app.close();
    }
  });
});
