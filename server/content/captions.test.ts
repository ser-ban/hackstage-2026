import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ContentPreview } from "../../shared/contracts";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { CaptionSource, captionChunks, chunkLine, cuesFromWords, mp3DurationMs, proportionalCues, titleCues, WHOLE_CLIP_END_MS } from "./captions";

const wordCount = (chunk: string) => chunk.split(" ").length;

describe("chunkLine", () => {
  it("keeps a line of up to four words whole", () => {
    expect(chunkLine("Zmeu Energy fără zahăr")).toEqual(["Zmeu Energy fără zahăr"]);
    expect(chunkLine("  Încă aud  setul ")).toEqual(["Încă aud setul"]);
  });

  it("cuts a longer line into even chunks of at most four words", () => {
    expect(chunkLine("Zece minute până urc pe scenă!")).toEqual(["Zece minute până", "urc pe scenă!"]);
    expect(chunkLine("unu doi trei patru cinci")).toEqual(["unu doi trei", "patru cinci"]);
    expect(chunkLine("unu doi trei patru cinci șase șapte opt nouă")).toEqual(["unu doi trei", "patru cinci șase", "șapte opt nouă"]);
  });

  it("cuts at a comma when both sides have at least two words", () => {
    expect(chunkLine("ZMEU Energy, fără zahăr.")).toEqual(["ZMEU Energy,", "fără zahăr."]);
    expect(chunkLine("N-are zahăr, de-asta îl beau după concert.")).toEqual(["N-are zahăr,", "de-asta îl beau", "după concert."]);
  });

  it("joins a single word to its neighbour instead of showing it alone", () => {
    expect(chunkLine("Da, îl iau cu mine.")).toEqual(["Da, îl iau", "cu mine."]);
    expect(chunkLine("Îl iau cu mine, mereu.")).toEqual(["Îl iau cu", "mine, mereu."]);
  });

  it("gives a line of one word as it is, and nothing for an empty line", () => {
    expect(chunkLine("Gata!")).toEqual(["Gata!"]);
    expect(chunkLine("   ")).toEqual([]);
  });

  it("gives two to four words per chunk for every spoken line of the saved runs", () => {
    for (const key of ["off_demo_tavo", "off_demo_ada", "studio_en_morenito", "studio_ro_morenito"]) {
      const run = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "cache", "content", `${key}.json`), "utf8")) as { concepts: { voiceover: string[] }[] };
      for (const concept of run.concepts) {
        const chunks = captionChunks(concept.voiceover);
        expect(chunks.join(" ")).toBe(concept.voiceover.join(" "));
        for (const chunk of chunks) {
          expect(wordCount(chunk)).toBeGreaterThanOrEqual(2);
          expect(wordCount(chunk)).toBeLessThanOrEqual(4);
        }
      }
    }
  });
});

describe("captionChunks", () => {
  it("never lets a chunk cross from one line into the next", () => {
    expect(captionChunks(["Am puțin timp până la cursuri!", "O iau cu mine."])).toEqual(["Am puțin timp", "până la cursuri!", "O iau cu mine."]);
  });
});

describe("proportionalCues", () => {
  it("spreads the chunks over the window in proportion to their characters, with no gap", () => {
    // 4, 8 and 4 characters without spaces: a quarter, a half, a quarter of 4 000 ms.
    expect(proportionalCues(["ab cd", "abcd efgh", "abcd"], { startMs: 200, endMs: 4200 })).toEqual([
      { text: "ab cd", startMs: 200, endMs: 1200 },
      { text: "abcd efgh", startMs: 1200, endMs: 3200 },
      { text: "abcd", startMs: 3200, endMs: 4200 },
    ]);
  });

  it("covers the whole window whatever the rounding", () => {
    const cues = proportionalCues(["Mai trec o", "dată prin set", "înainte de repetiție!", "ZMEU Energy,", "fără zahăr."], { startMs: 0, endMs: 6138 });
    expect(cues[0]?.startMs).toBe(0);
    expect(cues[cues.length - 1]?.endMs).toBe(6138);
    cues.forEach((cue, i) => {
      expect(cue.endMs).toBeGreaterThan(cue.startMs);
      if (i > 0) expect(cue.startMs).toBe(cues[i - 1]?.endMs);
    });
  });

  it("gives nothing for no chunks", () => {
    expect(proportionalCues([], { startMs: 0, endMs: 1000 })).toEqual([]);
  });
});

describe("cuesFromWords", () => {
  const words = [
    { text: "Zmeu", start: 0.1, end: 0.4 },
    { text: " ", start: 0.4, end: 0.45 },
    { text: "Energy,", start: 0.45, end: 0.9 },
    { text: " ", start: 0.9, end: 1.0 },
    { text: "fără", start: 1.0, end: 1.3 },
    { text: " ", start: 1.3, end: 1.35 },
    { text: "zahăr.", start: 1.35, end: 1.8 },
    { text: " ", start: 1.8, end: 2.6 },
    { text: "Îl", start: 2.6, end: 2.7 },
    { text: " ", start: 2.7, end: 2.75 },
    { text: "iau.", start: 2.75, end: 3.0 },
  ];

  it("starts a cue with its first word; it ends when the next starts or 300 ms after its last word", () => {
    // The text shown keeps the card's capitals; the audio was made from the title-case spelling.
    expect(cuesFromWords(["ZMEU Energy,", "fără zahăr.", "Îl iau."], words)).toEqual([
      { text: "ZMEU Energy,", startMs: 100, endMs: 1000 },
      { text: "fără zahăr.", startMs: 1000, endMs: 2100 },
      { text: "Îl iau.", startMs: 2600, endMs: 3300 },
    ]);
  });

  it("answers null when the words do not match the chunks one to one", () => {
    expect(cuesFromWords(["ZMEU Energy,", "fără zahăr."], words)).toBeNull();
    expect(cuesFromWords(["ZMEU Energy,"], [])).toBeNull();
  });
});

describe("titleCues", () => {
  it("is the first on-screen text for the whole clip", () => {
    expect(titleCues({ onScreenText: ["steps in the sun", "Morenito"] })).toEqual([{ text: "steps in the sun", startMs: 0, endMs: WHOLE_CLIP_END_MS }]);
  });
});

describe("mp3DurationMs", () => {
  it("reads the length of a saved mp3 from its frames", () => {
    // ffprobe says 6.139 s for this file; the frame count includes the encoder's padding.
    const duration = mp3DurationMs(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "off_demo_tavo-k1.mp3")));
    // The voice of TAVO k1 as it was recorded again for the new lines: 5.56 s.
    expect(duration).toBeGreaterThan(5500);
    expect(duration).toBeLessThan(5650);
  });

  it("answers null for bytes that are not an mp3", () => {
    expect(mp3DurationMs(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]))).toBeNull();
  });
});

describe("CaptionSource", () => {
  const ready = (over: Partial<ContentPreview> = {}): ContentPreview => ({
    status: "ready",
    kind: "video",
    url: "/api/media/preview/off_demo_tavo-k1.mp4",
    posterUrl: null,
    saved: true,
    available: false,
    audioUrl: "/api/media/preview/off_demo_tavo-k1.mp3",
    voice: "cloned",
    clipKind: "faceless",
    face: null,
    bed: false,
    bedUrl: null,
    music: false,
    ...over,
  });
  const tavo = () => (JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "cache", "content", "off_demo_tavo.json"), "utf8")) as { concepts: { voiceover: string[]; onScreenText: string[] }[] }).concepts[0]!;
  const source = new CaptionSource(path.join(DEFAULT_DATA_DIR, "media"));

  it("answers with the saved cues of a saved clip: two to four words each, in order, inside the audio", () => {
    const cues = source.cuesFor(ready(), tavo()) ?? [];
    expect(cues.map((cue) => cue.text).join(" ")).toBe(tavo().voiceover.join(" "));
    cues.forEach((cue, i) => {
      expect(cue.endMs).toBeGreaterThan(cue.startMs);
      if (i > 0) expect(cue.startMs).toBeGreaterThanOrEqual(cues[i - 1]?.endMs ?? 0);
    });
    // Aligned to the voice, not spread evenly: the first word is not at zero.
    expect(cues[0]?.startMs).toBeGreaterThan(0);
    expect(cues[cues.length - 1]?.endMs).toBeLessThan(7000);
  });

  it("has an entry for every voice track under data/media (the song clip has no voice)", () => {
    expect(source.size).toBeGreaterThanOrEqual(3);
  });

  it("falls back to the proportional timing over the mp3 when the spoken lines are not the ones that were timed", () => {
    const cues = source.cuesFor(ready(), { voiceover: ["Altă replică decât cea salvată."], onScreenText: ["x"] }) ?? [];
    expect(cues.map((cue) => cue.text)).toEqual(["Altă replică decât", "cea salvată."]);
    expect(cues[0]?.startMs).toBe(0);
    expect(cues[1]?.endMs).toBeGreaterThan(5500);
  });

  it("times a live preview from the mp3 beside the clip in the runtime folder", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "captions-"));
    writeFileSync(path.join(dir, "off_x-k1-abc.mp3"), readFileSync(path.join(DEFAULT_DATA_DIR, "media", "off_demo_ada-k1.mp3")));
    const live = new CaptionSource(null, [dir]);
    const cues = live.cuesFor(ready({ url: "/api/media/preview/off_x-k1-abc.mp4", saved: false, voice: "placeholder" }), { voiceover: ["I’m out for a short walk."], onScreenText: ["x"] }) ?? [];
    expect(cues.map((cue) => cue.text)).toEqual(["I’m out for", "a short walk."]);
    expect(cues[1]?.endMs).toBeGreaterThan(3400);
  });

  it("shows the title line when the clip has no voice, or no audio to measure", () => {
    const concept = { voiceover: ["I’m out for a short walk."], onScreenText: ["steps in the sun", "Morenito"] };
    const title = [{ text: "steps in the sun", startMs: 0, endMs: WHOLE_CLIP_END_MS }];
    expect(source.cuesFor(ready({ voice: null, audioUrl: null }), concept)).toEqual(title);
    expect(source.cuesFor(ready({ url: "/api/media/preview/nothing-k1.mp4" }), concept)).toEqual(title);
  });

  it("answers nothing until the clip is ready", () => {
    expect(source.cuesFor(ready({ status: "rendering", url: null }), tavo())).toBeUndefined();
    expect(source.cuesFor(ready(), undefined)).toBeUndefined();
  });
});
