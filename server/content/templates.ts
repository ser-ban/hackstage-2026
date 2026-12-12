// The template fallback of the content plan: seven format templates (four faceless, three with
// the creator on camera), in Romanian and English, filled from the offer's brand, deliverable, creator name, niches and captions.
// Plain code, no model. Nothing here names a real person, brand, song or sound, and nothing
// claims a trend: every `sound` is a direction, every `whyItFits` rests on the profile.
import {
  CONCEPT_IDS,
  CONCEPT_LIMITS,
  isPreviewableFormat,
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

/** The deal templates that exist: four faceless formats and three with the creator on camera. */
const FACELESS_FORMATS = ["pov", "product_in_hand", "before_after", "text_overlay"] as const;
const ON_CAMERA_FORMATS = ["day_in_life", "get_ready", "talk_to_camera"] as const;
export const DEAL_TEMPLATE_FORMATS = [...FACELESS_FORMATS, ...ON_CAMERA_FORMATS] as const;
type DealTemplateFormat = (typeof DEAL_TEMPLATE_FORMATS)[number];

/**
 * The formats of one offer, chosen from the offer id alone: the same id always gives the same
 * formats in the same order. The first three are the fallback plan and always mix the two kinds:
 * one faceless, one with the creator on camera, then one more of either. The rest follow, for
 * the guards to pick a replacement from.
 */
export function formatsFor(offerId: string, count = 3): ConceptFormat[] {
  const h = hash(offerId);
  const faceless = FACELESS_FORMATS[h % FACELESS_FORMATS.length];
  const onCamera = ON_CAMERA_FORMATS[(h >>> 4) % ON_CAMERA_FORMATS.length];
  const rest = DEAL_TEMPLATE_FORMATS.filter((format) => format !== faceless && format !== onCamera);
  const turn = (h >>> 8) % rest.length;
  const ordered: ConceptFormat[] = [faceless, onCamera, ...rest.slice(turn), ...rest.slice(0, turn)];
  return ordered.slice(0, Math.min(count, ordered.length));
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
  /** What the creator says, first person, the way people talk to a phone. */
  voiceover: (v: Vars) => string[];
  /** The closing sentence of `whyItFits`: why this format suits the deliverable. */
  fit: (v: Vars) => string;
}

const TEMPLATES: Record<Lang, Record<DealTemplateFormat, Template>> = {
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
      voiceover: (v) => [`Uite ce am în mână acum.`, `E ${v.brand} și vine cu mine peste tot.`],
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
      voiceover: (v) => [`Vă arăt de aproape cum arată ${v.brand}.`],
      fit: (v) => `Un ${v.deliverable} cu produsul în mână rămâne la fel de direct.`,
    },
    day_in_life: {
      title: "O zi obișnuită",
      hook: (v) => `${v.name} pornește filmarea în timp ce iese pe ușă.`,
      beats: (v) => [
        `Dimineață, ${v.name} își pregătește lucrurile pentru ziua de lucru`,
        `La jumătatea zilei deschide produsul ${v.brand} în fața camerei`,
        "Seara, un cadru scurt cu ce a rămas de făcut",
      ],
      onScreenText: (v) => ["o zi obișnuită", `pauza cu ${clamp(v.brand, 30)}`],
      caption: (v) => `O zi obișnuită și pauza mea cu ${v.brand}.`,
      sound: "instrumental lo-fi, cald, tempo lent",
      voiceover: (v) => [`Vă iau cu mine azi.`, `Pe la prânz fac o pauză cu ${v.brand}.`],
      fit: (v) => `Un ${v.deliverable} despre o zi obișnuită continuă aceeași poveste.`,
    },
    get_ready: {
      title: "Pregătirea",
      hook: (v) => `${v.name} sprijină telefonul și începe să se pregătească.`,
      beats: (v) => [
        `${v.name} își alege lucrurile pentru ziua respectivă, în fața camerei`,
        `Produsul ${v.brand} ajunge în geantă, cu eticheta spre cameră`,
        `Ultimul cadru, ${v.name} ia geanta și iese din cadru`,
      ],
      onScreenText: (v) => ["mă pregătesc", `iau ${clamp(v.brand, 28)} cu mine`],
      caption: (v) => `Mă pregătesc de plecare și iau ${v.brand} cu mine.`,
      sound: "beat lejer, tempo mediu, fără voce",
      voiceover: (v) => [`Mă pregătesc de plecare.`, `${v.brand} vine cu mine în geantă.`],
      fit: (v) => `Un ${v.deliverable} filmat la pregătire arată produsul în rutina de zi cu zi.`,
    },
    talk_to_camera: {
      title: "Pe scurt, la cameră",
      hook: (v) => `${v.name} ține telefonul în mână și începe să vorbească.`,
      beats: (v) => [
        `${v.name} spune în două propoziții ce este produsul ${v.brand}`,
        "Îl arată spre cameră și spune când îl folosește",
        "Încheie cu o întrebare pentru cei care se uită",
      ],
      onScreenText: (v) => [v.brand, "pe scurt"],
      caption: (v) => `V-am spus pe scurt ce cred despre ${v.brand}.`,
      sound: "fără muzică, doar vocea și sunetul camerei",
      voiceover: (v) => [`Vreau să vă spun pe scurt despre ${v.brand}.`, `Vă zic și când îmi prinde bine.`],
      fit: (v) => `Un ${v.deliverable} vorbit la cameră sună ca restul postărilor de pe pagină.`,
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
      voiceover: (v) => [`Așa arăta masa înainte.`, `Și așa arată cu ${v.brand} pe ea.`],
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
      voiceover: (v) => [`Trei lucruri despre ${v.brand}, pe scurt.`, `Le aveți scrise pe ecran.`],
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
      voiceover: (v) => [`Look what I have in my hand right now.`, `It is ${v.brand}, and it comes everywhere with me.`],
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
      voiceover: (v) => [`Let me show you ${v.brand} up close.`],
      fit: (v) => `With the product in hand, this ${v.deliverable} stays just as direct.`,
    },
    day_in_life: {
      title: "An ordinary day",
      hook: (v) => `${v.name} starts filming on the way out of the door.`,
      beats: (v) => [
        `Morning, ${v.name} packs for the working day`,
        `Midday, ${v.name} opens the ${v.brand} product on camera`,
        "Evening, one short shot of what is left to do",
      ],
      onScreenText: (v) => ["an ordinary day", `a break with ${clamp(v.brand, 27)}`],
      caption: (v) => `An ordinary day and my break with ${v.brand}.`,
      sound: "lo-fi instrumental, warm, slow tempo",
      voiceover: (v) => [`Come along with me today.`, `Around noon I take a break with ${v.brand}.`],
      fit: (v) => `As an ordinary day, this ${v.deliverable} continues the same story.`,
    },
    get_ready: {
      title: "Getting ready",
      hook: (v) => `${v.name} props up the phone and starts getting ready.`,
      beats: (v) => [
        `${v.name} picks out things for the day, facing the camera`,
        `The ${v.brand} product goes into the bag, label to the camera`,
        `Last shot, ${v.name} takes the bag and leaves the frame`,
      ],
      onScreenText: (v) => ["getting ready", `${clamp(v.brand, 26)} comes along`],
      caption: (v) => `I am getting ready to leave and ${v.brand} comes with me.`,
      sound: "easy beat, medium tempo, no vocals",
      voiceover: (v) => [`I am getting ready to leave.`, `${v.brand} goes in the bag with me.`],
      fit: (v) => `Filmed while getting ready, this ${v.deliverable} shows the product in a daily routine.`,
    },
    talk_to_camera: {
      title: "Straight to camera",
      hook: (v) => `${v.name} holds the phone and starts talking.`,
      beats: (v) => [
        `${v.name} says in two sentences what the ${v.brand} product is`,
        `${v.name} holds it up to the camera and says when it gets used`,
        `${v.name} ends with a question for the viewers`,
      ],
      onScreenText: (v) => [v.brand, "in short"],
      caption: (v) => `I told you in short what I think about ${v.brand}.`,
      sound: "no music, only the voice and the room",
      voiceover: (v) => [`I want to tell you about ${v.brand} in short.`, `I will also say when I reach for it.`],
      fit: (v) => `Spoken to camera, this ${v.deliverable} sounds like the other posts on the page.`,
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
      voiceover: (v) => [`This is the table before.`, `And this is the table with ${v.brand} on it.`],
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
      voiceover: (v) => [`Three things about ${v.brand}, quickly.`, `They are written on the screen.`],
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
  // A format without a deal template (dance, transition) is answered with the point-of-view one.
  const known = (DEAL_TEMPLATE_FORMATS as readonly string[]).includes(format) ? (format as DealTemplateFormat) : "pov";
  const template = TEMPLATES[input.lang][known];
  const v = varsFor(input);
  return {
    id,
    format: known,
    previewable: isPreviewableFormat(known),
    title: clamp(template.title, CONCEPT_LIMITS.title),
    hook: clamp(template.hook(v), CONCEPT_LIMITS.hook),
    beats: template.beats(v).map((beat) => clamp(beat, CONCEPT_LIMITS.beat)),
    onScreenText: template.onScreenText(v).map((text) => clamp(text, CONCEPT_LIMITS.onScreenText)),
    caption: `${clamp(template.caption(v), CONCEPT_LIMITS.caption - 4)} #ad`,
    sound: clamp(template.sound, CONCEPT_LIMITS.sound),
    voiceover: template.voiceover(v).map((line) => clamp(line, CONCEPT_LIMITS.voiceover)),
    whyItFits: whyItFits(input, v, template.fit(v), index),
  };
}

/** The whole fallback plan: three concepts, three formats, chosen from the offer id. */
export function fallbackConcepts(input: ContentInput): Concept[] {
  return formatsFor(input.offerId, 3).map((format, i) => templateConcept(format, CONCEPT_IDS[i], input, i));
}
