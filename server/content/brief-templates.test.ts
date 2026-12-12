import { describe, expect, it } from "vitest";
import { BriefTemplateSchema, MetaSchema } from "../../shared/contracts";
import { normalizeText } from "../../shared/format";
import { buildApp } from "../app";
import { loadDataset } from "../store/dataset";
import { BANNED_WORDS, hasBannedWord } from "./banned";
import { CLAIM_WORDS, HYPE_WORDS, PAPERWORK_WORDS, SLOP_WORDS } from "./copy-words";

const templates = loadDataset().briefTemplates;
const placeholders = (text: string) => text.match(/\[[^\][]+\]/g) ?? [];

const KINDS = ["launch", "event", "app", "song", "ambassador"];
const NEEDED = {
  ro: { platform: "[platformă]", audience: "[vârstă]", budget: "[sumă]" },
  en: { platform: "[platform]", audience: "[age range]", budget: "[amount]" },
};

describe("brief templates (data/seed/briefs.json, key templates)", () => {
  it("ten templates: five kinds, each in Romanian and English", () => {
    expect(templates.map((template) => template.id).sort()).toEqual(KINDS.flatMap((kind) => [`t_${kind}_en`, `t_${kind}_ro`]).sort());
    for (const template of templates) {
      expect(BriefTemplateSchema.parse(template)).toEqual(template);
      expect(template.id.endsWith(`_${template.lang}`)).toBe(true);
    }
  });

  it("each has a label within the limit and at least three placeholders", () => {
    for (const template of templates) {
      expect(template.label.length, template.id).toBeLessThanOrEqual(24);
      expect(placeholders(template.text).length, template.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("each names a platform, an audience and a budget placeholder", () => {
    for (const template of templates) {
      for (const needed of Object.values(NEEDED[template.lang])) expect(template.text, template.id).toContain(needed);
    }
  });

  it("two to four short sentences, no exclamation mark, no dash for drama", () => {
    for (const template of templates) {
      const sentences = template.text.split(/(?<=\.)\s+/);
      expect(sentences.length, template.id).toBeGreaterThanOrEqual(2);
      expect(sentences.length, template.id).toBeLessThanOrEqual(4);
      for (const sentence of sentences) expect(sentence.length, `${template.id}: ${sentence}`).toBeLessThanOrEqual(90);
      expect(template.text, template.id).not.toMatch(/[!?—–]| - /);
    }
  });

  it("no word from the banned lists", () => {
    for (const template of templates) {
      const plain = normalizeText(`${template.label} ${template.text}`);
      expect(hasBannedWord(plain), template.id).toBe(false);
      for (const word of [...BANNED_WORDS, ...HYPE_WORDS, ...CLAIM_WORDS, ...PAPERWORK_WORDS, ...SLOP_WORDS]) {
        expect(plain, `${template.id}: ${word}`).not.toMatch(new RegExp(`\\b${word}\\b`));
      }
    }
  });

  it("Romanian templates are written with diacritics", () => {
    for (const template of templates.filter((item) => item.lang === "ro")) {
      expect(template.text, template.id).toMatch(/[ăâîșț]/);
      expect(template.text, template.id).not.toMatch(/[şţ]/);
    }
  });

  it("the song template is a label's: an artist, a song, creators making clips with it", () => {
    const ro = templates.find((template) => template.id === "t_song_ro")!;
    const en = templates.find((template) => template.id === "t_song_en")!;
    expect(placeholders(ro.text)).toEqual(expect.arrayContaining(["[artist]", "[piesă]"]));
    expect(placeholders(en.text)).toEqual(expect.arrayContaining(["[artist]", "[song]"]));
  });

  it("GET /api/meta returns them, and the samples are untouched", async () => {
    const app = await buildApp({ webDist: "/nonexistent" });
    try {
      const meta = MetaSchema.parse((await app.inject({ method: "GET", url: "/api/meta" })).json());
      expect(meta.briefTemplates).toEqual(templates);
      expect(meta.sampleBriefs[0].id).toBe("s01");
    } finally {
      await app.close();
    }
  });
});
