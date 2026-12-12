import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LikenessRosterItemSchema } from "../../shared/contracts";
import { SavedClips } from "../content/saved-clips";
import { DEFAULT_DATA_DIR, loadDataset } from "./dataset";
import { LikenessStore, loadLikenessSeed, voiceCreators, type LikenessFacts } from "./likeness";
import { loadSeedRows } from "./offers";

const dataset = loadDataset();
const seed = loadLikenessSeed(DEFAULT_DATA_DIR);
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "likeness-test-"));
const AT = Date.parse("2026-12-12T13:00:00.000Z");
const facts: LikenessFacts = {
  faceKind: (id) => (id === "tiktok:tavo" || id === "tiktok:ada.solc" ? "fictional" : null),
  voiceOnFile: (id) => id === "tiktok:tavo",
};
const store = (options: { persistDir?: string; now?: () => number } = {}) => new LikenessStore(dataset, seed, { now: () => AT, facts, ...options });

describe("the seed, data/likeness.json", () => {
  it("has one record for each creator a manager signed: the label's 23 first, then the agency's 8", () => {
    const of = (managerId: string) => dataset.roster.filter((profile) => profile.row.managerId === managerId).map((profile) => profile.card.id);
    expect(of("mgr_label")).toHaveLength(23);
    expect(of("mgr_agency")).toHaveLength(8);
    expect(seed.roster.map((row) => row.creatorId)).toEqual([...of("mgr_label"), ...of("mgr_agency")]);
  });

  it("keeps the independent creators in a list of their own: every one of the roster holds their own record", () => {
    const independent = dataset.roster.filter((profile) => profile.row.managerId === null).map((profile) => profile.card.id);
    expect(seed.independent.map((row) => row.creatorId)).toEqual(independent);
    expect(seed.independent).toHaveLength(271);
    expect(seed.independent.find((row) => row.creatorId === "tiktok:ada.solc")).toEqual({ creatorId: "tiktok:ada.solc", consent: "preview", excluded: [], until: null, updatedAt: "2026-12-12T14:10:00.000Z" });
    expect(dataset.byId.get("tiktok:ada.solc")?.row.managerId).toBeNull();
  });

  it("the roster starts at preview, two at licensed until a day in 2027 with one category ruled out, and exactly three at none: one per kind of manager, none of them in a saved shortlist", () => {
    const all = [...seed.roster, ...seed.independent];
    const by = (consent: string) => all.filter((row) => row.consent === consent);
    expect(all).toHaveLength(302);
    expect(by("preview")).toHaveLength(297);
    expect(by("preview")[0].creatorId).toBe("tiktok:tavo");
    expect(by("licensed").map((row) => row.creatorId)).toEqual(["instagram:kosmetika.diana.blu", "tiktok:ramasul.bun"]);
    for (const row of by("licensed")) {
      expect(row.until).toMatch(/^2027-\d\d-\d\d$/);
      expect(row.excluded).toHaveLength(1);
    }
    expect(by("none").map((row) => row.creatorId)).toEqual(["instagram:veda.lorin", "instagram:controller.si.cafea", "instagram:anamaria.yoga.sibiu"]);
    expect(by("none").map((row) => dataset.byId.get(row.creatorId)?.row.managerId)).toEqual(["mgr_label", "mgr_agency", null]);
    for (const row of by("none")) expect(row).toMatchObject({ excluded: [], until: null });
    // The gate can be shown on purpose, and never by accident on a creator of a sample shortlist.
    const cacheDir = path.join(DEFAULT_DATA_DIR, "cache");
    const shortlisted = readdirSync(cacheDir)
      .filter((name) => /^s\d+\.json$/.test(name))
      .flatMap((name) => {
        const shortlist = (JSON.parse(readFileSync(path.join(cacheDir, name), "utf8")) as { shortlist: { roster: { creator: { id: string } }[]; index: { creator: { id: string } }[] } }).shortlist;
        return [...shortlist.roster, ...shortlist.index].map((item) => item.creator.id);
      });
    expect(shortlisted.length).toBeGreaterThan(40);
    for (const row of by("none")) expect(shortlisted).not.toContain(row.creatorId);
  });

  it("a row in the wrong list, or for nobody, stops the boot", () => {
    const row = { creatorId: "tiktok:ada.solc", consent: "preview" as const, excluded: [], until: null, updatedAt: "2026-12-12T12:40:00.000Z" };
    // An independent creator is not on a manager's roster, and a signed creator does not hold their own record.
    expect(() => new LikenessStore(dataset, [row])).toThrow(/tiktok:ada.solc/);
    expect(() => new LikenessStore(dataset, { roster: [row], independent: [] })).toThrow(/tiktok:ada.solc/);
    expect(() => new LikenessStore(dataset, { roster: [], independent: [{ ...row, creatorId: "tiktok:tavo" }] })).toThrow(/tiktok:tavo/);
    expect(() => new LikenessStore(dataset, [{ ...row, creatorId: "tiktok:nobody" }])).toThrow(/tiktok:nobody/);
    expect(() => new LikenessStore(dataset, { roster: [], independent: [{ ...row, creatorId: "tiktok:nobody" }] })).toThrow(/tiktok:nobody/);
    expect(new LikenessStore(dataset, { roster: [], independent: [row] }).inForce("tiktok:ada.solc")).toBe("preview");
  });
});

describe("LikenessStore", () => {
  it("reads the roster of one manager in roster order, with what is on file joined in", () => {
    const list = store().roster("mgr_label");
    expect(list).toHaveLength(23);
    for (const item of list) expect(LikenessRosterItemSchema.safeParse(item).success).toBe(true);
    expect(list[0]).toEqual({
      creatorId: "tiktok:tavo",
      name: "TAVO",
      handle: "tavo",
      tier: "macro",
      platform: "tiktok",
      authority: 88,
      consent: "preview",
      faceOnFile: true,
      faceKind: "fictional",
      voiceOnFile: true,
      excluded: [],
      until: null,
      updatedAt: "2026-12-12T12:40:00.000Z",
    });
    expect(list.filter((item) => item.faceOnFile)).toHaveLength(1);
    expect(list.filter((item) => item.voiceOnFile)).toHaveLength(1);
  });

  it("anyone without a record reads as none: with an empty seed, a manager's roster, an independent creator, an unknown id", () => {
    const s = new LikenessStore(dataset, { roster: [], independent: [] }, { now: () => AT, facts });
    const agency = s.roster("mgr_agency");
    expect(agency).toHaveLength(8);
    for (const item of agency) expect(item).toMatchObject({ consent: "none", excluded: [], until: null, updatedAt: null, faceOnFile: false, voiceOnFile: false });
    const other = dataset.roster.find((profile) => profile.row.managerId === null && profile.card.id !== "tiktok:ada.solc")!.card.id;
    expect(s.get(other)).toEqual({ consent: "none", faceOnFile: false, faceKind: null, voiceOnFile: false, excluded: [], until: null, updatedAt: null });
    expect(s.inForce(other)).toBe("none");
    expect(s.inForce("tiktok:nobody")).toBe("none");
  });

  it("an independent creator holds their own record: seeded at preview, set by themselves, on no manager's list", () => {
    const s = store();
    expect(s.get("tiktok:ada.solc")).toEqual({ consent: "preview", faceOnFile: true, faceKind: "fictional", voiceOnFile: false, excluded: [], until: null, updatedAt: "2026-12-12T14:10:00.000Z" });
    expect(s.inForce("tiktok:ada.solc")).toBe("preview");
    for (const managerId of ["mgr_label", "mgr_agency"]) expect(s.roster(managerId).some((item) => item.creatorId === "tiktok:ada.solc")).toBe(false);
    // No manager sets it; she does (`managerId` null).
    expect(s.patch("mgr_label", "tiktok:ada.solc", { consent: "none" })).toBeNull();
    expect(s.patch(null, "tiktok:ada.solc", { consent: "none", excluded: ["gambling"] })).toMatchObject({ creatorId: "tiktok:ada.solc", consent: "none", excluded: ["gambling"] });
    expect(s.inForce("tiktok:ada.solc")).toBe("none");
    // A signed creator does not set their own.
    expect(s.patch(null, "tiktok:tavo", { consent: "none" })).toBeNull();
    expect(s.patch(null, "tiktok:nobody", { consent: "preview" })).toBeNull();
    s.reset();
    expect(s.inForce("tiktok:ada.solc")).toBe("preview");
  });

  it("a change sets only the fields it names and stamps the record", () => {
    const s = store();
    const id = "tiktok:stil.de.birou.cu.ema";
    expect(s.patch("mgr_label", id, { consent: "licensed" })).toMatchObject({ creatorId: id, consent: "licensed", excluded: [], until: null, updatedAt: "2026-12-12T13:00:00.000Z" });
    expect(s.patch("mgr_label", id, { excluded: ["alcohol", "crypto"], until: "2027-03-31" })).toMatchObject({ consent: "licensed", excluded: ["alcohol", "crypto"], until: "2027-03-31" });
    expect(s.patch("mgr_label", id, { until: null })).toMatchObject({ consent: "licensed", excluded: ["alcohol", "crypto"], until: null });
    expect(s.patch("mgr_label", id, { consent: "none" })).toMatchObject({ consent: "none", excluded: ["alcohol", "crypto"] });
    // What is on file is not the label's to set: the same before and after.
    expect(s.patch("mgr_label", "tiktok:tavo", { consent: "none" })).toMatchObject({ consent: "none", faceOnFile: true, faceKind: "fictional", voiceOnFile: true });
  });

  it("refuses an unknown creator, another manager's creator and an independent one; the agency sets its own", () => {
    const s = store();
    expect(s.patch("mgr_label", "tiktok:nobody", { consent: "preview" })).toBeNull();
    expect(s.patch("mgr_label", "tiktok:ada.solc", { consent: "preview" })).toBeNull();
    const agencyId = s.roster("mgr_agency")[0].creatorId;
    const before = s.get(agencyId).consent;
    expect(s.patch("mgr_label", agencyId, { consent: "licensed" })).toBeNull();
    expect(s.get(agencyId).consent).toBe(before);
    expect(s.patch("mgr_agency", agencyId, { consent: "licensed" })).toMatchObject({ creatorId: agencyId, consent: "licensed" });
    expect(s.patch("mgr_agency", "tiktok:tavo", { consent: "none" })).toBeNull();
    expect(s.get("tiktok:tavo").consent).toBe("preview");
  });

  it("the level in force is none once the last day has passed", () => {
    let now = AT;
    const s = store({ now: () => now });
    expect(s.inForce("instagram:kosmetika.diana.blu")).toBe("licensed");
    now = Date.parse("2027-06-30T21:00:00.000Z");
    expect(s.inForce("instagram:kosmetika.diana.blu")).toBe("licensed");
    now = Date.parse("2027-07-01T00:00:01.000Z");
    expect(s.inForce("instagram:kosmetika.diana.blu")).toBe("none");
    expect(s.get("instagram:kosmetika.diana.blu").consent).toBe("licensed");
    expect(s.inForce("tiktok:tavo")).toBe("preview");
  });

  it("reset goes back to the seed", () => {
    const s = store();
    s.patch("mgr_label", "tiktok:tavo", { consent: "none", excluded: ["politics"] });
    s.patch("mgr_agency", s.roster("mgr_agency")[0].creatorId, { consent: "licensed" });
    s.reset();
    expect(s.size).toBe(302);
    expect(s.get("tiktok:tavo")).toMatchObject({ consent: "preview", excluded: [], updatedAt: "2026-12-12T12:40:00.000Z" });
    expect(s.roster("mgr_agency").map((item) => item.consent).sort()).toEqual(["none", ...Array<string>(7).fill("preview")]);
  });

  it("with a folder to write to, a change survives a restart and a reset writes the seed back", () => {
    const dir = tmp();
    const first = store({ persistDir: dir });
    first.patch("mgr_label", "tiktok:tavo", { consent: "licensed", until: "2027-01-31" });
    expect(JSON.parse(readFileSync(path.join(dir, "likeness.json"), "utf8"))).toHaveLength(302);

    const second = store({ persistDir: dir });
    expect(second.get("tiktok:tavo")).toMatchObject({ consent: "licensed", until: "2027-01-31", updatedAt: "2026-12-12T13:00:00.000Z" });
    second.reset();
    expect(store({ persistDir: dir }).get("tiktok:tavo")).toMatchObject({ consent: "preview", until: null });
  });

  it("a stored file written before the seed gained a creator: what it holds stays, the new creator starts from the seed", () => {
    const dir = tmp();
    // As a server of the first version wrote it: the label's roster only, with one change.
    const older = seed.roster.map((row) => (row.creatorId === "tiktok:tavo" ? { ...row, consent: "none", updatedAt: "2026-12-12T13:30:00.000Z" } : row));
    writeFileSync(path.join(dir, "likeness.json"), JSON.stringify(older));
    const s = store({ persistDir: dir });
    expect(s.get("tiktok:tavo")).toMatchObject({ consent: "none", updatedAt: "2026-12-12T13:30:00.000Z" });
    expect(s.inForce("tiktok:ada.solc")).toBe("preview");
    expect(s.size).toBe(302);
  });

  it("a stored file that cannot be read is ignored: the records start from the seed", () => {
    const dir = tmp();
    writeFileSync(path.join(dir, "likeness.json"), "{ not json");
    expect(store({ persistDir: dir }).get("tiktok:tavo").consent).toBe("preview");
    writeFileSync(path.join(dir, "likeness.json"), JSON.stringify([{ creatorId: "tiktok:tavo", consent: "everything" }]));
    expect(store({ persistDir: dir }).get("tiktok:tavo").consent).toBe("preview");
  });
});

describe("a voice on file", () => {
  it("belongs to the creator whose saved clips were made with a cloned voice, and to nobody else", () => {
    const clips = new SavedClips(DEFAULT_DATA_DIR);
    // In the committed data only the clips of the TAVO deal are filed as cloned; the other deal has a stock voice.
    expect(clips.clonedVoiceKeys()).toEqual(["off_demo_tavo"]);
    expect([...voiceCreators(clips.clonedVoiceKeys(), loadSeedRows(DEFAULT_DATA_DIR))]).toEqual(["tiktok:tavo"]);
    expect(voiceCreators(["studio_en_morenito"], loadSeedRows(DEFAULT_DATA_DIR)).size).toBe(0);
    expect(new SavedClips(null).clonedVoiceKeys()).toEqual([]);
  });
});
