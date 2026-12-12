// The creator's own words: the tag, the emoji rule, the description test, and the strings that
// ship without a model (templates and saved runs).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CONCEPT_IDS, CONCEPT_LIMITS, STUDIO_PRESET, type Concept } from "../../shared/contracts";
import { DEFAULT_DATA_DIR, loadDataset } from "../store/dataset";
import { loadSeedRows, OfferStore } from "../store/offers";
import { hasVoiceBan } from "./banned";
import { borrowsExampleIdea, captionTag, emojiAllowed, EXAMPLE_LINES, finishCaption, isExampleLine, isPlainDescription, voiceProblem } from "./creator-voice";
import { conceptProblem } from "./guards";
import { contentInputFor, type ContentInput, type SongInput } from "./input";
import { CONTENT_PROMPT_VERSION, CONTENT_SYSTEM, STUDIO_SYSTEM, VOICE_COPY_SYSTEM, conceptsRequest, voiceCopyRequest } from "./prompt";
import { SavedRunSchema } from "./saved-runs";
import { SONG_TEMPLATE_FORMATS, songTemplateConcept } from "./song-templates";
import { DEAL_TEMPLATE_FORMATS, templateConcept } from "./templates";

const dataset = loadDataset();
const offers = new OfferStore(dataset, loadSeedRows(DEFAULT_DATA_DIR), { bootId: "test" });
const tavo = contentInputFor(offers.get("off_demo_tavo")!, dataset);
const song = (lang: "ro" | "en"): SongInput => ({ kind: "song", lang, artist: STUDIO_PRESET.artist, label: STUDIO_PRESET.label, song: STUDIO_PRESET.song, mood: STUDIO_PRESET.mood });

// The scenes of the two flat lines the lead quoted.
const terrace = { hook: "Dansezi pe terasă când începe refrenul.", beats: ["Pui telefonul pe masa de pe terasă și îl lași să filmeze", "Faci patru pași pe prima bătaie a refrenului", "Te întorci spre telefon când se termină refrenul"] };
const backstage = { hook: "TAVO își șterge fruntea și deschide doza în culise.", beats: ["TAVO își lasă prosopul pe umăr după concert", "TAVO deschide o doză ZMEU Energy lângă geanta de concert", "TAVO bea din doză, apoi își strânge geanta"] };

describe("a description is not a post", () => {
  it("the flat lines the lead quoted are caught, and the lines he would post are not", () => {
    // caption
    expect(isPlainDescription("Dansez pe Morenito pe terasa mea.", terrace, ["Morenito"])).toBe(true);
    expect(isPlainDescription("am zis că nu mai dansez pe terasă. apoi a ieșit Morenito 🌴", terrace, ["Morenito"])).toBe(false);
    expect(isPlainDescription("După concert, beau ZMEU Energy fără zahăr în culise.", backstage, ["ZMEU Energy"])).toBe(true);
    expect(isPlainDescription("după concert vreau două lucruri: liniște și doza asta. fără zahăr.", backstage, ["ZMEU Energy"])).toBe(false);
    // voiceover
    expect(isPlainDescription("Sunt pe terasă, încerc câțiva pași. Las telefonul să filmeze.", terrace, ["Morenito"])).toBe(true);
    expect(isPlainDescription("Vecinii deja mă știu. Piesa asta nu mă lasă să stau jos. Hai, încearcă și tu pașii!", terrace, ["Morenito"])).toBe(false);
    // onScreenText: a label of the scene against a hook
    expect(isPlainDescription("pași pe terasă", terrace, ["Morenito"])).toBe(true);
    expect(isPlainDescription("pov: a început refrenul", terrace, ["Morenito"])).toBe(false);
  });

  it("English, and what the test does not claim", () => {
    const walk = { hook: "You film your shoes stepping onto a sunlit path.", beats: ["You walk forward, filming your shoes from above", "You tap each foot twice on the chorus", "You turn at the edge of the path and walk on"] };
    expect(isPlainDescription("I am filming my shoes on a sunlit path.", walk, ["Morenito"])).toBe(true);
    expect(isPlainDescription("I came out for some headspace. what song gets you walking?", walk, ["Morenito"])).toBe(false);
    // A line about something that is not in the scene is not called a description, whatever its worth.
    expect(isPlainDescription("Ziua asta a fost lungă și grea.", terrace)).toBe(false);
    // One content word is too little to judge.
    expect(isPlainDescription("terasa mea", terrace)).toBe(false);
  });

  it("a model that hands the prompt's examples back is caught; their ideas in other words are caught for a saved run", () => {
    for (const line of EXAMPLE_LINES) expect(isExampleLine(line), line).toBe(true);
    expect(isExampleLine("hai, incearca si tu pasii")).toBe(true);
    expect(isExampleLine("Tu ce piesă pui pe repeat?")).toBe(false);
    const says = (...voiceover: string[]) => ({ voiceover, onScreenText: ["x"], caption: "y #ad" });
    expect(borrowsExampleIdea(says("Am zis că azi stau cuminte.", "Apoi a început piesa."))).toBe(true);
    expect(borrowsExampleIdea(says("Morenito mi-a schimbat planul pentru seara asta."))).toBe(true);
    expect(borrowsExampleIdea(says("I said I was staying in tonight."))).toBe(true);
    expect(borrowsExampleIdea({ voiceover: ["x"], onScreenText: ["y"], caption: "după un concert îmi place liniștea #ad" })).toBe(true);
    expect(borrowsExampleIdea(says("Uneori am nevoie de ritm, nu de planuri.", "Tu ce piesă pui pe repeat?"))).toBe(false);
    // The examples are in every prompt that asks for these fields, with the order not to reuse them.
    for (const system of [CONTENT_SYSTEM, STUDIO_SYSTEM, VOICE_COPY_SYSTEM]) {
      for (const line of EXAMPLE_LINES) expect(system).toContain(line.replace(/!$/, ""));
      expect(system).toContain("is rejected");
      expect(system).toContain("never describe the video");
    }
  });
});

describe("the tag and the emoji of a caption", () => {
  it("the tag is the brand or the song as one word, without diacritics", () => {
    expect(captionTag(tavo)).toBe("#ZMEUEnergy");
    expect(captionTag(song("ro"))).toBe("#Morenito");
    expect(captionTag({ ...song("ro"), song: "Dor de tine, încă o dată" })).toBe("#Dordetineincaodata");
    expect(captionTag({ ...tavo, brandName: "!" })).toBe("");
    expect(finishCaption("am zis ce aveam de zis #fyp #AD #zmeuenergy", tavo)).toBe("am zis ce aveam de zis #ZMEUEnergy #ad");
    expect(finishCaption("fără nume", { ...tavo, brandName: "!" })).toBe("fără nume #ad");
  });

  it("the song or the brand left standing alone at the end of a caption is dropped: the tag names it", () => {
    // The caption seen on staging.
    const stray = "Uneori îmi trebuie doar o piesă bună ca să mă urnesc. Morenito #Morenito #ad";
    const clean = "Uneori îmi trebuie doar o piesă bună ca să mă urnesc. #Morenito #ad";
    expect(finishCaption(stray, song("ro"))).toBe(clean);
    for (const written of ["Uneori îmi trebuie doar o piesă bună ca să mă urnesc. Morenito #ad", "Uneori îmi trebuie doar o piesă bună ca să mă urnesc. Morenito", "Uneori îmi trebuie doar o piesă bună ca să mă urnesc. # Morenito #ad", "Uneori îmi trebuie doar o piesă bună ca să mă urnesc. MORENITO. #ad"]) {
      expect(finishCaption(written, song("ro")), written).toBe(clean);
    }
    // A caption that does not name the song is left as it is: nothing is added to it.
    expect(finishCaption("Uneori îmi trebuie doar o piesă bună ca să mă urnesc.", song("ro"))).toBe(clean);
    // The song inside a sentence stays.
    expect(finishCaption("Morenito e pe repeat la mine azi. Tu ce asculți?", song("ro"))).toBe("Morenito e pe repeat la mine azi. Tu ce asculți? #Morenito #ad");
    expect(finishCaption("azi ascult doar Morenito", song("ro"))).toBe("azi ascult doar Morenito #Morenito #ad");
    expect(finishCaption("Morenito", song("ro"))).toBe("Morenito #Morenito #ad");
    // The same for the brand of a deal.
    expect(finishCaption("după un set, îmi iau un moment doar pentru mine. ZMEU Energy #ZMEUEnergy #ad", tavo)).toBe("după un set, îmi iau un moment doar pentru mine. #ZMEUEnergy #ad");
    expect(finishCaption("pauza mea de după scenă - ZMEU Energy", tavo)).toBe("pauza mea de după scenă #ZMEUEnergy #ad");
    expect(finishCaption("fără zahăr, cu ZMEU Energy.", tavo)).toBe("fără zahăr, cu ZMEU Energy. #ZMEUEnergy #ad");
  });

  it("one emoji in the studio; in a deal only for a creator whose own posts carry emoji", () => {
    expect(emojiAllowed(song("en"))).toBe(true);
    expect(emojiAllowed(tavo)).toBe(false);
    const withEmoji: ContentInput = { ...tavo, profile: { ...tavo.profile, captions: ["Repetiții 🔥", "Backstage 🎤"] } };
    expect(emojiAllowed(withEmoji)).toBe(true);
    // The request tells the model which of the two holds, and the tag to close with.
    expect(conceptsRequest(tavo).user).toContain("Caption tag: #ZMEUEnergy");
    expect(conceptsRequest(tavo).user).toContain("Emoji: none");
    expect(conceptsRequest(withEmoji).user).toContain("Emoji: at most one");
    expect(conceptsRequest(song("ro")).user).toContain("Caption tag: #Morenito");
    expect(conceptsRequest(song("ro")).user).toContain("Emoji: at most one");
  });

  it("what stays banned in the creator's own words", () => {
    for (const line of ["cel mai tare refren", "the greatest chorus", "doar azi, la concert", "last chance to hear it", "link în bio", "link in bio", "rezultate din prima", "it really works", "cod de reducere în descriere"]) {
      expect(hasVoiceBan(line), line).toBe(true);
    }
    for (const line of ["tu ce asculți?", "nu mai pot fără piesa asta", "what's yours?", "pov: iar ești în întârziere", "Tu ce ronțăi când înveți?"]) expect(hasVoiceBan(line), line).toBe(false);
  });
});

describe("the request for one concept's own words", () => {
  const concept = { format: "day_in_life", title: "Pauză în culise", ...backstage, voiceover: ["Am ieșit de pe scenă și deschid un ZMEU Energy.", "Încă aud setul în cap."] };

  it("gives the plan and, for a recorded voice, the lines that must come back unchanged", () => {
    const recorded = voiceCopyRequest(tavo, concept, true);
    expect(recorded.task).toBe("content_plan");
    expect(recorded.user).toContain("hook: TAVO își șterge fruntea");
    expect(recorded.user).toContain("<Spoken lines, recorded>\nAm ieșit de pe scenă și deschid un ZMEU Energy.\nÎncă aud setul în cap.");
    expect(recorded.user).toContain("Caption tag: #ZMEUEnergy");
    expect(voiceCopyRequest(tavo, concept, false).user).not.toContain("recorded");
    expect(voiceCopyRequest(song("en"), concept, false).task).toBe("studio_plan");
  });
});

describe("the strings that ship without a model", () => {
  it("every fallback concept, in both languages, passes the guards and is not a description", () => {
    for (const lang of ["ro", "en"] as const) {
      const deal: ContentInput = { ...tavo, lang };
      for (const [i, format] of DEAL_TEMPLATE_FORMATS.entries()) {
        const concept = templateConcept(format, CONCEPT_IDS[i % 3], deal, i);
        expect(conceptProblem(concept, deal), `${lang} ${format}`).toBeNull();
        expect(voiceProblem(concept, deal), `${lang} ${format}`).toBeNull();
        expect(concept.caption.endsWith("#ZMEUEnergy #ad"), concept.caption).toBe(true);
        expect(concept.caption.length).toBeLessThanOrEqual(CONCEPT_LIMITS.caption);
        // The brand is said once, in the spoken lines; the caption leaves it to the tag.
        expect(concept.voiceover.join(" ").split("ZMEU Energy").length - 1, `${lang} ${format}`).toBe(1);
        expect(concept.caption.replace("#ZMEUEnergy", "")).not.toContain("ZMEU");
        expect(concept.voiceover.length).toBeGreaterThanOrEqual(2);
        // Every one of them turns to the viewer or takes a stance.
        expect([...concept.voiceover, concept.caption].join(" ")).toMatch(/\?|!/);
      }
      for (const [i, format] of SONG_TEMPLATE_FORMATS.entries()) {
        const concept = songTemplateConcept(format, CONCEPT_IDS[i % 3], song(lang));
        expect(conceptProblem(concept, song(lang)), `${lang} ${format}`).toBeNull();
        expect(voiceProblem(concept, song(lang)), `${lang} ${format}`).toBeNull();
        expect(concept.caption.endsWith("#Morenito #ad"), concept.caption).toBe(true);
      }
    }
  });

  it("a brand that cannot be shown gets no tag", () => {
    const concept = templateConcept("pov", "k1", { ...tavo, brandName: "Viral Drinks" }, 0);
    expect(concept.caption.endsWith(" #ad")).toBe(true);
    expect(concept.caption).not.toMatch(/#viral/i);
  });

  it("the saved runs are of today's prompt, pass the guards, and no caption of theirs describes its video", () => {
    const dir = path.join(DEFAULT_DATA_DIR, "cache", "content");
    const inputs: Record<string, ContentInput | SongInput> = {
      off_demo_tavo: tavo,
      off_demo_ada: contentInputFor(offers.get("off_demo_ada")!, dataset),
      studio_en_morenito: song("en"),
      studio_ro_morenito: song("ro"),
    };
    const files = readdirSync(dir).filter((name) => name.endsWith(".json"));
    // The deals of the gallery clips: every other saved run belongs to an accepted offer of the seed.
    for (const name of files.filter((file) => file.startsWith("off_seed_"))) inputs[name.replace(/\.json$/, "")] = contentInputFor(offers.get(name.replace(/\.json$/, ""))!, dataset);
    expect(files.sort()).toEqual(Object.keys(inputs).map((key) => `${key}.json`).sort());
    expect(files.length).toBe(18);
    for (const name of files) {
      const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
      const input = inputs[run.key]!;
      expect(run.promptVersion, name).toBe(CONTENT_PROMPT_VERSION);
      const tag = captionTag(input);
      for (const concept of run.concepts as Concept[]) {
        expect(conceptProblem(concept, input), `${name} ${concept.id}`).toBeNull();
        expect(concept.caption.endsWith(`${tag} #ad`), `${name} ${concept.id}: ${concept.caption}`).toBe(true);
        const names = "song" in input ? [input.song] : [input.brandName];
        expect(isPlainDescription(concept.caption.replace(/#\S+/g, " "), concept, names), `${name} ${concept.id}: ${concept.caption}`).toBe(false);
        expect([...concept.voiceover, ...concept.onScreenText, concept.caption].some(isExampleLine), `${name} ${concept.id}`).toBe(false);
        expect(borrowsExampleIdea(concept), `${name} ${concept.id}`).toBe(false);
      }
    }
  });

  it("a concept with a recorded voice says what its saved run says: the cues were timed from the same lines", () => {
    const manifest = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "manifest.json"), "utf8")) as {
      clips: Array<{ key: string; conceptId: string; voice: string | null; kind?: string }>;
      captions: Record<string, { cues: Array<{ text: string }> }>;
    };
    const recorded = manifest.clips.filter((clip) => clip.voice !== null);
    expect(recorded.map((clip) => `${clip.key} ${clip.conceptId}`).sort()).toEqual([
      "off_demo_ada k1",
      "off_demo_tavo k1",
      "off_demo_tavo k2",
      "off_seed_fuguta_cristina k3",
      "off_seed_fuguta_maria k3",
      "off_seed_zmeu_kaiser k2",
      "off_seed_zmeu_matei k1",
    ]);
    for (const clip of recorded) {
      const run = SavedRunSchema.parse(JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "cache", "content", `${clip.key}.json`), "utf8")));
      const concept = run.concepts.find((item) => item.id === clip.conceptId)!;
      // The cues are keyed by the voice track and carry the words that were sent to the voice.
      const cues = manifest.captions[`${clip.key}-${clip.conceptId}.mp3`]?.cues ?? [];
      expect(cues.map((cue) => cue.text).join(" "), `${clip.key} ${clip.conceptId}`).toBe(concept.voiceover.join(" "));
      // The lines were written by the creator-voice rules: two or three, the brand once, and for the talking clip a full stop first.
      const input = clip.key === "off_demo_tavo" ? tavo : contentInputFor(offers.get(clip.key)!, dataset);
      expect(voiceProblem(concept, input), `${clip.key} ${clip.conceptId}`).toBeNull();
      expect(concept.voiceover.join(" ").split(input.brandName).length - 1, `${clip.key} ${clip.conceptId}`).toBe(1);
      if (clip.kind === "talking") expect(concept.voiceover[0]!.endsWith(".")).toBe(true);
    }
  });
});
