// The template fallback of the content plan: five faceless format templates, in Romanian and
// English, filled from the offer's brand, deliverable, creator name, niches and captions.
// Plain code, no model. Nothing here names a real person, brand, song or sound, and nothing
// claims a trend: every `sound` is a direction, every `whyItFits` rests on the profile.
import {
  CONCEPT_FORMATS,
  CONCEPT_IDS,
  CONCEPT_LIMITS,
  type Concept,
  type ConceptFormat,
  type ConceptId,
} from "../../shared/contracts";
import { hasBannedWord } from "./banned";
import type { ContentInput } from "./input";

type Lang = "ro" | "en";

/** Cuts at a word boundary and ends with an ellipsis; never longer than `max`. */
export function clamp(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  const head = space > max * 0.6 ? cut.slice(0, space) : cut;
  return `${head.replace(/[\s.,;:!?-]+$/, "")}…`;
}

/** FNV-1a, 32 bit. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * The formats of one offer, chosen from the offer id alone: the same id always gives the same
 * formats in the same order. Five is prime, so any step walks all five without a repeat.
 */
export function formatsFor(offerId: string, count = 3): ConceptFormat[] {
  const h = hash(offerId);
  const start = h % CONCEPT_FORMATS.length;
  const step = 1 + ((h >>> 8) % (CONCEPT_FORMATS.length - 1));
  return Array.from({ length: Math.min(count, CONCEPT_FORMATS.length) }, (_, i) => CONCEPT_FORMATS[(start + i * step) % CONCEPT_FORMATS.length]);
}

const NICHE_RO: Record<string, string> = {
  fitness: "fitness",
  nutrition: "nutriție",
  fashion: "modă",
  beauty: "frumusețe",
  travel: "călătorii",
  tech: "tehnologie",
  gaming: "gaming",
  finance: "finanțe",
  food: "mâncare",
  parenting: "viața de părinte",
  lifestyle: "lifestyle",
  business: "afaceri",
  education: "educație",
  health: "sănătate",
  sports: "sport",
  music: "muzică",
  art: "artă",
  photography: "fotografie",
  automotive: "mașini",
  pets: "animale de companie",
  home: "casă",
  comedy: "umor",
  news: "știri",
  science: "știință",
  environment: "mediu",
};

const NICHE_EN: Record<string, string> = { automotive: "cars", environment: "the environment" };

const DELIVERABLE: Record<Lang, Record<string, string>> = {
  ro: { tiktok_video: "clip TikTok", ig_reel: "reel Instagram", yt_integration: "segment YouTube" },
  en: { tiktok_video: "TikTok video", ig_reel: "Instagram reel", yt_integration: "YouTube integration" },
};

interface Vars {
  /** The brand, at most 40 characters. */
  brand: string;
  /** The creator's name, at most 30 characters. */
  name: string;
  /** The primary niche, worded for the language. */
  niche: string;
  /** The deliverable, worded for the language. */
  deliverable: string;
}

interface Template {
  title: string;
  hook: (v: Vars) => string;
  beats: (v: Vars) => string[];
  onScreenText: (v: Vars) => string[];
  caption: (v: Vars) => string;
  sound: string;
  /** The closing sentence of `whyItFits`: why this format suits the deliverable. */
  fit: (v: Vars) => string;
}

const TEMPLATES: Record<Lang, Record<ConceptFormat, Template>> = {
  ro: {
    pov: {
      title: "Din perspectiva ta",
      hook: (v) => `POV: ${v.brand} e deja în mâna ta.`,
      beats: (v) => [
        `Cadru subiectiv: mâna ia produsul ${v.brand} de pe masă`,
        "Prim-plan pe ambalaj, fără fețe în cadru",
        "Text pe ecran peste gestul de deschidere",
        `Tăietură pe un cadru obișnuit pentru pagină: ${v.niche}`,
      ],
      onScreenText: (v) => [`POV: ${clamp(v.brand, 34)}`, "încearcă și tu"],
      caption: (v) => `Așa se vede ${v.brand} din perspectiva mea.`,
      sound: "instrumental calm, ritm rar, fără voce",
      fit: (v) => `Un ${v.deliverable} filmat subiectiv păstrează același ton.`,
    },
    product_in_hand: {
      title: "Produsul în mână",
      hook: (v) => `În cadru e doar ${v.brand}.`,
      beats: (v) => [
        `Mâna ridică produsul ${v.brand} spre cameră, fundal simplu`,
        "Rotire lentă, eticheta se vede clar",
        "Trei detalii apar pe rând ca text pe ecran",
        `Produsul rămâne pe masă, lângă obiecte care țin de ${v.niche}`,
      ],
      onScreenText: (v) => [v.brand, "trei detalii, zece secunde"],
      caption: (v) => `Am ținut produsul ${v.brand} în mână și vi-l arăt exact cum e.`,
      sound: "beat minimal, tobe moi, tempo mediu",
      fit: (v) => `Un ${v.deliverable} cu produsul în mână rămâne la fel de direct.`,
    },
    day_in_life: {
      title: "O zi obișnuită",
      hook: (v) => `O zi cu ${v.name}, văzută doar prin mâini și obiecte.`,
      beats: (v) => [
        "Dimineață: mâna oprește alarma, lumină naturală",
        `Cadre scurte din zona de ${v.niche}: obiecte, mâini, detalii`,
        `Pauză: produsul ${v.brand} apare firesc pe masă`,
        "Seară: text pe ecran cu concluzia zilei",
      ],
      onScreenText: (v) => ["o zi obișnuită", `pauza cu ${clamp(v.brand, 30)}`],
      caption: (v) => `O zi obișnuită și pauza mea cu ${v.brand}.`,
      sound: "instrumental lo-fi, cald, tempo lent",
      fit: (v) => `Un ${v.deliverable} despre o zi obișnuită continuă aceeași poveste.`,
    },
    before_after: {
      title: "Înainte și după",
      hook: () => "Același cadru înainte și după, cu o singură schimbare.",
      beats: (v) => [
        "Cadru fix pe masă, înainte: totul așa cum era",
        `Mâna aduce produsul ${v.brand} în cadru`,
        "Tranziție: palma acoperă obiectivul",
        "Același cadru după, cu text pe ecran",
      ],
      onScreenText: (v) => ["înainte", "după", v.brand],
      caption: (v) => `Am schimbat un singur lucru în cadru, ${v.brand}.`,
      sound: "percuție scurtă pe tranziție, apoi instrumental luminos",
      fit: (v) => `Un ${v.deliverable} cu înainte și după are loc pe aceeași pagină.`,
    },
    text_overlay: {
      title: "Trei rânduri pe ecran",
      hook: (v) => `Trei lucruri de știut despre ${v.brand}, în zece secunde.`,
      beats: (v) => [
        `Cadru cu produsul ${v.brand} pe un fundal curat`,
        "Primul rând de text apare peste produs",
        "Al doilea și al treilea rând, câte unul pe tăietură",
        "Final: mâna ia produsul din cadru",
      ],
      onScreenText: (v) => ["trei lucruri de știut", v.brand],
      caption: (v) => `Am pus pe ecran trei lucruri despre ${v.brand}.`,
      sound: "instrumental ritmat, accente pe fiecare rând de text",
      fit: (v) => `Un ${v.deliverable} cu text pe ecran spune mesajul clar.`,
    },
  },
  en: {
    pov: {
      title: "Through your eyes",
      hook: (v) => `POV: ${v.brand} is already in your hand.`,
      beats: (v) => [
        `Point-of-view shot: a hand picks the ${v.brand} product off the table`,
        "Close-up on the packaging, no faces in frame",
        "Text on screen over the opening gesture",
        `Cut to a shot that is usual for the page: ${v.niche}`,
      ],
      onScreenText: (v) => [`POV: ${clamp(v.brand, 34)}`, "try it yourself"],
      caption: (v) => `This is how ${v.brand} looks from where I stand.`,
      sound: "calm instrumental, slow rhythm, no vocals",
      fit: (v) => `Shot point-of-view, this ${v.deliverable} keeps the same tone.`,
    },
    product_in_hand: {
      title: "Product in hand",
      hook: (v) => `Only ${v.brand} is in frame.`,
      beats: (v) => [
        `A hand lifts the ${v.brand} product to the camera, plain background`,
        "Slow turn, the label is easy to read",
        "Three details appear one by one as text on screen",
        `The product stays on the table, next to things that belong to ${v.niche}`,
      ],
      onScreenText: (v) => [v.brand, "three details, ten seconds"],
      caption: (v) => `I held the ${v.brand} product and I am showing it exactly as it is.`,
      sound: "minimal beat, soft drums, medium tempo",
      fit: (v) => `With the product in hand, this ${v.deliverable} stays just as direct.`,
    },
    day_in_life: {
      title: "An ordinary day",
      hook: (v) => `A day with ${v.name}, seen only through hands and objects.`,
      beats: (v) => [
        "Morning: a hand stops the alarm, natural light",
        `Short shots around ${v.niche}: objects, hands, details`,
        `Break: the ${v.brand} product sits on the table as part of the day`,
        "Evening: text on screen with the day's one-line verdict",
      ],
      onScreenText: (v) => ["an ordinary day", `a break with ${clamp(v.brand, 27)}`],
      caption: (v) => `An ordinary day and my break with ${v.brand}.`,
      sound: "lo-fi instrumental, warm, slow tempo",
      fit: (v) => `As an ordinary day, this ${v.deliverable} continues the same story.`,
    },
    before_after: {
      title: "Before and after",
      hook: () => "The same frame before and after, with one change.",
      beats: (v) => [
        "Fixed shot of a table, before: everything as it was",
        `A hand brings the ${v.brand} product into frame`,
        "Transition: a palm covers the lens",
        "The same frame after, with text on screen",
      ],
      onScreenText: (v) => ["before", "after", v.brand],
      caption: (v) => `I changed one thing in the frame, ${v.brand}.`,
      sound: "one short percussion hit on the cut, then a bright instrumental",
      fit: (v) => `As a before and after, this ${v.deliverable} sits on the same page.`,
    },
    text_overlay: {
      title: "Three lines on screen",
      hook: (v) => `Three things to know about ${v.brand}, in ten seconds.`,
      beats: (v) => [
        `The ${v.brand} product on a clean background`,
        "The first line of text appears over the product",
        "The second and third lines, one per cut",
        "End: a hand takes the product out of frame",
      ],
      onScreenText: (v) => ["three things to know", v.brand],
      caption: (v) => `I put three things about ${v.brand} on screen.`,
      sound: "rhythmic instrumental, an accent on every line of text",
      fit: (v) => `With text on screen, this ${v.deliverable} states the message plainly.`,
    },
  },
};

/** A value from the offer goes into a sentence only if it carries no banned word. */
export function safe(value: string, substitute: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean === "" || hasBannedWord(clean)) return substitute;
  return clamp(clean, max);
}

function varsFor(input: ContentInput): Vars {
  const ro = input.lang === "ro";
  const slug = input.profile.niches[0] ?? "lifestyle";
  return {
    brand: safe(input.brandName, ro ? "brandul" : "the brand", 40),
    name: safe(input.profile.name, ro ? "creatorul" : "the creator", 30),
    niche: ro ? (NICHE_RO[slug] ?? slug) : (NICHE_EN[slug] ?? slug),
    deliverable: DELIVERABLE[input.lang][input.deliverable.type] ?? (ro ? "clip" : "video"),
  };
}

/** `whyItFits`: the profile's niche, one of its own captions when it has one, then the format. */
function whyItFits(input: ContentInput, v: Vars, fit: string, index: number): string {
  const ro = input.lang === "ro";
  const captions = input.profile.captions.map((caption) => caption.replace(/\s+/g, " ").trim()).filter((caption) => caption !== "" && !hasBannedWord(caption));
  const plain = ro ? `${v.name} postează despre ${v.niche}. ${fit}` : `${v.name} posts about ${v.niche}. ${fit}`;
  if (captions.length === 0) return clamp(plain, CONCEPT_LIMITS.whyItFits);

  const caption = captions[index % captions.length];
  const quoted = (text: string) =>
    ro ? `${v.name} postează despre ${v.niche}; o postare recentă: „${text}”. ${fit}` : `${v.name} posts about ${v.niche}; a recent post: "${text}". ${fit}`;
  const room = CONCEPT_LIMITS.whyItFits - quoted("").length;
  if (room < 20) return clamp(plain, CONCEPT_LIMITS.whyItFits);
  return clamp(quoted(clamp(caption, room)), CONCEPT_LIMITS.whyItFits);
}

/** One concept from the template of `format`. `index` picks which caption is quoted. */
export function templateConcept(format: ConceptFormat, id: ConceptId, input: ContentInput, index = 0): Concept {
  const template = TEMPLATES[input.lang][format];
  const v = varsFor(input);
  return {
    id,
    format,
    title: clamp(template.title, CONCEPT_LIMITS.title),
    hook: clamp(template.hook(v), CONCEPT_LIMITS.hook),
    beats: template.beats(v).map((beat) => clamp(beat, CONCEPT_LIMITS.beat)),
    onScreenText: template.onScreenText(v).map((text) => clamp(text, CONCEPT_LIMITS.onScreenText)),
    caption: `${clamp(template.caption(v), CONCEPT_LIMITS.caption - 4)} #ad`,
    sound: clamp(template.sound, CONCEPT_LIMITS.sound),
    whyItFits: whyItFits(input, v, template.fit(v), index),
  };
}

/** The whole fallback plan: three concepts, three formats, chosen from the offer id. */
export function fallbackConcepts(input: ContentInput): Concept[] {
  return formatsFor(input.offerId, 3).map((format, i) => templateConcept(format, CONCEPT_IDS[i], input, i));
}
