// The saved talking clip of a real person who agreed to it: the endpoint and the file behind it.
import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ConsentedClipSchema } from "../../shared/contracts";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { CONSENT_NOTE, ConsentedClips, NO_CONSENTED_CLIP } from "./consented";

const MP4 = Buffer.from("clip-bytes-0123456789");
const manifestIn = (dir: string, manifest: unknown, files: string[] = []) => {
  mkdirSync(path.join(dir, "media"), { recursive: true });
  for (const name of files) writeFileSync(path.join(dir, "media", name), MP4);
  writeFileSync(path.join(dir, "media", "manifest.json"), JSON.stringify(manifest));
  return new ConsentedClips(dir, "/api/media/preview");
};
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "consented-test-"));

describe("GET /api/content/consented-clip", () => {
  it("answers with the committed clip: its address, the name, the lines, the consent note and timed cues; the file is served with ranges", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    try {
      const res = await app.inject({ method: "GET", url: "/api/content/consented-clip" });
      expect(res.statusCode).toBe(200);
      const clip = ConsentedClipSchema.parse(res.json());
      expect(clip).toMatchObject({
        available: true,
        url: "/api/media/preview/consented-serban.mp4",
        displayName: "Serban Stirosu",
        voiceover: ["Mai trec o dată prin set înainte de repetiție.", "Zmeu Energy, fără zahăr!", "Îmi iau doza asta când repet piesele!"],
        note: "Face and voice from samples given with consent.",
      });
      // The cues are the lines in chunks, in order, inside the clip.
      expect(clip.cues.length).toBeGreaterThan(3);
      expect(clip.cues.map((cue) => cue.text).join(" ")).toBe(clip.voiceover.join(" "));
      for (const [i, cue] of clip.cues.entries()) {
        expect(cue.endMs).toBeGreaterThan(cue.startMs);
        if (i > 0) expect(cue.startMs).toBeGreaterThanOrEqual(clip.cues[i - 1]!.startMs);
      }
      expect(clip.cues[clip.cues.length - 1]!.endMs).toBeLessThan(6_200);

      const size = statSync(path.join(DEFAULT_DATA_DIR, "media", "consented-serban.mp4")).size;
      const whole = await app.inject({ method: "GET", url: clip.url! });
      expect(whole.statusCode).toBe(200);
      expect(whole.headers["content-type"]).toBe("video/mp4");
      expect(whole.rawPayload.length).toBe(size);
      expect(size).toBeLessThan(5 * 1024 * 1024);
      const part = await app.inject({ method: "GET", url: clip.url!, headers: { range: "bytes=0-99" } });
      expect(part.statusCode).toBe(206);
      expect(part.headers["content-range"]).toBe(`bytes 0-99/${size}`);
      // The voice take and the still are not served as clips of their own from this endpoint's file check.
      expect((await app.inject({ method: "GET", url: "/api/media/preview/consented-other.mp4" })).statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });

  it("with no saved clip it answers available: false and nothing else", async () => {
    const app = await buildApp({ webDist: "/nonexistent", committedCache: false });
    try {
      const res = await app.inject({ method: "GET", url: "/api/content/consented-clip" });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ available: false, url: null, displayName: null, voiceover: [], note: null, cues: [] });
      expect((await app.inject({ method: "GET", url: "/api/media/preview/consented-serban.mp4" })).statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });
});

describe("the consented section of the media manifest", () => {
  const section = { file: "c.mp4", audio: "c.mp3", displayName: "A Person", voiceover: ["One line."] };

  it("no section, a missing file, or a section that does not parse: no clip", () => {
    expect(new ConsentedClips(null, "/m").get()).toEqual(NO_CONSENTED_CLIP);
    expect(manifestIn(tmp(), { clips: [] }).get()).toEqual(NO_CONSENTED_CLIP);
    expect(manifestIn(tmp(), { clips: [], consented: section }).get().available).toBe(false);
    expect(manifestIn(tmp(), { clips: [], consented: { ...section, file: "../outside.mp4" } }, ["c.mp4"]).get().available).toBe(false);
    expect(manifestIn(tmp(), { clips: [], consented: { ...section, voiceover: [] } }, ["c.mp4"]).get().available).toBe(false);
  });

  it("the note defaults to the consent line; without cues the clip has no captions; only its own file is served", () => {
    const clips = manifestIn(tmp(), { clips: [], consented: section }, ["c.mp4"]);
    expect(clips.get()).toEqual({ available: true, url: "/api/media/preview/c.mp4", displayName: "A Person", voiceover: ["One line."], note: CONSENT_NOTE, cues: [] });
    expect(clips.has("c.mp4")).toBe(true);
    expect(clips.has("c.mp3")).toBe(false);
    const cues = [{ text: "One line.", startMs: 0, endMs: 900 }];
    const timed = manifestIn(tmp(), { clips: [], consented: { ...section, note: "Given with consent." }, captions: { "c.mp3": { source: "forced_alignment", madeAt: "2026-12-12T11:00:00.000Z", cues } } }, ["c.mp4"]);
    expect(timed.get()).toMatchObject({ note: "Given with consent.", cues });
  });

  it("the committed section names files that are in the repository, and the face row says consent was given", () => {
    const manifest = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "manifest.json"), "utf8")) as { consented: { file: string; audio: string; face: string } };
    for (const name of [manifest.consented.file, manifest.consented.audio]) expect(statSync(path.join(DEFAULT_DATA_DIR, "media", name)).size).toBeGreaterThan(10_000);
    const people = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "people", "manifest.json"), "utf8")) as { people: Array<{ file: string; kind: string; note: string }> };
    expect(people.people.find((row) => row.file === manifest.consented.face)).toMatchObject({ kind: "consented", note: expect.stringContaining("with his consent") });
  });
});
