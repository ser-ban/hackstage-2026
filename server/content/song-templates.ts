// The template fallback of the song studio (docs/15-content-addon.md section 10): five formats a
// creator can film with the song (two of them with the creator on camera), in Romanian and
// English. No concept shows the artist, and no text names them. `sound` is a direction (which part of the song), never a title.
import { CONCEPT_IDS, CONCEPT_LIMITS, isPreviewableFormat, type Concept, type ConceptFormat, type ConceptId } from "../../shared/contracts";
import type { SongInput } from "./input";
import { hasBannedWord } from "./banned";
import { captionTag } from "./creator-voice";
import { clamp, safe } from "./templates";

type Lang = "ro" | "en";

/** The three slots of a song plan and the formats that fill each. */
export const SONG_GROUPS = {
  movement: ["dance", "transition"],
  routine: ["get_ready", "day_in_life"],
  faceless: ["pov", "text_overlay"],
} as const satisfies Record<string, readonly ConceptFormat[]>;

export const SONG_TEMPLATE_FORMATS = ["transition", "get_ready", "day_in_life", "pov", "text_overlay"] as const;
type SongTemplateFormat = (typeof SONG_TEMPLATE_FORMATS)[number];

interface Vars {
  /** The song title, at most 40 characters. */
  song: string;
}

interface SongTemplate {
  title: string;
  hook: (v: Vars) => string;
  beats: string[];
  // The creator's own words (docs/15-content-addon.md, "Creator voice"): why this song, for
  // them, right now, and a question back to the viewer. Never a lyric, never a description.
  onScreenText: (v: Vars) => string[];
  caption: (v: Vars) => string;
  sound: string;
  /** What the creator says before the music takes over. Never a lyric. */
  voiceover: (v: Vars) => string[];
  /** The closing sentence of `whyItFits`, after the mood line. */
  fit: string;
}

const TEMPLATES: Record<Lang, Record<SongTemplateFormat, SongTemplate>> = {
  ro: {
    pov: {
      title: "Prima ascultare",
      hook: (v) => `POV: dai play la ${v.song} pentru prima dată.`,
      beats: [
        "Cadru subiectiv: mâna pune căștile",
        "Piesa începe; camera iese pe ușă",
        "Tăieturi pe ritm: stradă, scări, o fereastră",
        "Text pe ecran cu versul care îți rămâne în cap",
      ],
      onScreenText: () => ["pov: prima ascultare", "tu unde o asculți?"],
      caption: () => "prima ascultare o fac mereu din mers. voi cum faceți?",
      sound: "piesa, de la prima bătaie a refrenului",
      voiceover: (v) => ["Prima ascultare nu se repetă.", `Așa că ${v.song} merge cu mine pe drum.`, "Voi unde ați asculta-o prima dată?"],
      fit: "O primă ascultare filmată subiectiv îl lasă pe privitor să o audă la fel.",
    },
    transition: {
      title: "Tranziție pe refren",
      hook: () => "Stai în fața camerei, în haine de casă.",
      beats: [
        "Te miști ușor pe strofă, în haine de casă",
        "Pe prima bătaie a refrenului acoperi obiectivul cu palma",
        "Ridici palma și ești în același loc, în ținuta de ieșit în oraș",
      ],
      onScreenText: () => ["pov: vine refrenul", "arată-mi tranziția ta"],
      caption: () => "seara mea liniștită a ținut până la refren. arată-mi tranziția ta.",
      sound: "ultimul vers din strofă, apoi refrenul",
      voiceover: () => ["Seara asta trebuia să fie liniștită.", "Apoi a venit refrenul.", "Arată-mi și tu tranziția ta!"],
      fit: "Schimbarea de ținută pe refren îi dă stării un singur moment clar.",
    },
    get_ready: {
      title: "Mă pregătesc cu piesa",
      hook: () => "Sprijini telefonul de oglindă și dai play.",
      beats: [
        "Te pregătești de ieșit, cu piesa pornită din prima secundă",
        "Fiecare gest cade pe ritm, întâi geaca, apoi pantofii și cheile",
        "Când începe refrenul iei telefonul și ieși pe ușă",
      ],
      onScreenText: () => ["piesa mea de pregătit", "tu ce pui?"],
      caption: () => "am o piesă pentru serile în care mă pregătesc de ieșit. care e a voastră?",
      sound: "piesa, din strofă în refren, cam 20 de secunde",
      voiceover: (v) => ["Mă pregătesc mereu prea încet.", `Cu ${v.song} parcă merge mai repede.`, "Voi ce puneți când vă pregătiți?"],
      fit: "Pregătirea de ieșit, tăiată pe ritm, arată cum sună piesa într-o seară obișnuită.",
    },
    day_in_life: {
      title: "O zi cu piesa",
      hook: (v) => `O zi obișnuită, cu ${v.song} pe fundal.`,
      beats: [
        "Dimineață: mâna apasă play, piesa pornește încet",
        "Trei scene scurte din zi, tăiate pe ritm",
        "Refrenul cade pe partea din zi pe care o așteptai",
        "Seară: text pe ecran cu ora și titlul piesei",
      ],
      onScreenText: () => ["coloana sonoră de azi", "care e piesa ta?"],
      caption: () => "pentru zilele care au nevoie de coloană sonoră. care e piesa voastră de azi?",
      sound: "piesa, din strofă în refren, cam 20 de secunde",
      voiceover: (v) => ["Unele zile au nevoie de coloană sonoră.", `Azi a mea e ${v.song}.`, "Care e piesa zilei voastre?"],
      fit: "O zi obișnuită cu piesa pe fundal arată unde își are locul.",
    },
    text_overlay: {
      title: "Un vers pe ecran",
      hook: (v) => `Un vers din ${v.song}, cuvânt cu cuvânt pe ecran.`,
      beats: [
        "Un cadru simplu: o fereastră, o stradă sau un birou, fără oameni",
        "Cuvintele unui vers apar pe rând, pe ritm",
        "Versul rămâne pe ecran cât ține refrenul",
        "Final: titlul piesei, text simplu",
      ],
      onScreenText: () => ["partea care îmi rămâne în cap", "a ta care e?"],
      caption: () => "recunosc, am dat replay de prea multe ori. vouă ce parte vă rămâne în cap?",
      sound: "piesa, versul care apare pe ecran",
      voiceover: (v) => ["O parte din piesă mi-a rămas în cap.", `De-asta tot dau replay la ${v.song}.`, "Vouă care parte vă rămâne?"],
      fit: "Un vers pe ecran îi ajută pe oameni să prindă cuvintele.",
    },
  },
  en: {
    pov: {
      title: "The first listen",
      hook: (v) => `POV: you press play on ${v.song} for the first time.`,
      beats: [
        "Point-of-view shot: a hand puts in the headphones",
        "The song starts; the camera walks out of the door",
        "Cuts on the beat: street, stairs, a window",
        "Text on screen with the line that stays with you",
      ],
      onScreenText: () => ["pov: the first listen", "where do you listen?"],
      caption: () => "I always take a first listen on the move. how do you do yours?",
      sound: "the song itself, from the first beat of the chorus",
      voiceover: (v) => ["A first listen only happens once.", `So ${v.song} is coming on the walk with me.`, "Where would you hear it first?"],
      fit: "A first listen filmed point-of-view lets the viewer hear it the same way.",
    },
    transition: {
      title: "Outfit change on the chorus",
      hook: () => "You stand facing the camera in house clothes.",
      beats: [
        "You move a little to the verse, in house clothes",
        "On the first beat of the chorus your palm covers the lens",
        "The palm lifts and you stand in the same spot in a going-out outfit",
      ],
      onScreenText: () => ["pov: here comes the chorus", "show me your transition"],
      caption: () => "my quiet night lasted until the chorus. show me your transition.",
      sound: "the last line of the verse, then the chorus",
      voiceover: () => ["Tonight was meant to be quiet.", "Then the chorus came in.", "Show me your transition too!"],
      fit: "The outfit change on the chorus gives that mood one clear moment.",
    },
    get_ready: {
      title: "Getting ready with the song",
      hook: () => "You lean the phone on the mirror and press play.",
      beats: [
        "You get ready to go out, the song on from the first second",
        "Each move lands on the beat, first the jacket, then the shoes and the keys",
        "When the chorus starts you pick up the phone and walk out",
      ],
      onScreenText: () => ["my getting-ready song", "what is yours?"],
      caption: () => "I have a song for the nights I get ready to go out. what is yours?",
      sound: "the song, verse into chorus, about 20 seconds",
      voiceover: (v) => ["I always get ready too slowly.", `With ${v.song} on, it feels quicker.`, "What do you play when you get ready?"],
      fit: "Getting ready, cut on the beat, shows how the song sounds on an ordinary evening.",
    },
    day_in_life: {
      title: "A day with the song",
      hook: (v) => `An ordinary day, with ${v.song} playing under it.`,
      beats: [
        "Morning: a hand presses play, the song starts quietly",
        "Three short scenes of the day, cut on the beat",
        "The chorus lands on the part of the day you waited for",
        "Evening: text on screen with the hour and the song title",
      ],
      onScreenText: () => ["the soundtrack of today", "what is your song?"],
      caption: () => "for the days that need a soundtrack. what is yours today?",
      sound: "the song, verse into chorus, about 20 seconds",
      voiceover: (v) => ["Some days need a soundtrack.", `Mine today is ${v.song}.`, "What is the song of your day?"],
      fit: "An ordinary day with the song under it shows where it belongs.",
    },
    text_overlay: {
      title: "One line on screen",
      hook: (v) => `One line from ${v.song}, word by word on screen.`,
      beats: [
        "A simple shot: a window, a street or a desk, no people needed",
        "The words of one line appear one at a time, on the beat",
        "The line stays on screen for the length of the chorus",
        "End card: the song title in plain text",
      ],
      onScreenText: () => ["the part stuck in my head", "which part is yours?"],
      caption: () => "I admit it, I hit replay too many times. which part stays with you?",
      sound: "the song, the line that is shown on screen",
      voiceover: (v) => ["One part of this song stuck with me.", `That is why I keep replaying ${v.song}.`, "Which part stays with you?"],
      fit: "One line on screen helps people pick up the words.",
    },
  },
};

/**
 * The formats of one song, chosen from its title alone. A song plan is always one movement
 * format, one routine format and one faceless format (docs/15-content-addon.md section 10).
 */
export function songFormatsFor(song: string, count = 3): ConceptFormat[] {
  let h = 0x811c9dc5;
  for (const char of `song:${song.trim().toLowerCase()}`) {
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const routine = SONG_GROUPS.routine[h % 2] === "get_ready" ? (["get_ready", "day_in_life"] as const) : (["day_in_life", "get_ready"] as const);
  const faceless = (h >>> 4) % 2 === 0 ? (["pov", "text_overlay"] as const) : (["text_overlay", "pov"] as const);
  const ordered: ConceptFormat[] = ["transition", routine[0], faceless[0], routine[1], faceless[1]];
  return ordered.slice(0, Math.min(count, ordered.length));
}

/** One concept from the song template of `format`. `whyItFits` rests on the mood line. */
export function songTemplateConcept(format: ConceptFormat, id: ConceptId, input: SongInput): Concept {
  const ro = input.lang === "ro";
  // A format without a song template is answered with the nearest one of its slot.
  const known: SongTemplateFormat = (SONG_TEMPLATE_FORMATS as readonly string[]).includes(format)
    ? (format as SongTemplateFormat)
    : format === "dance"
      ? "transition"
      : "pov";
  const template = TEMPLATES[input.lang][known];
  const v: Vars = { song: safe(input.song, ro ? "piesa nouă" : "the new song", 40) };
  const mood = safe(input.mood, "", 70);
  const why = mood === "" ? template.fit : ro ? `Starea piesei: „${mood}”. ${template.fit}` : `The mood is "${mood}". ${template.fit}`;
  return {
    id,
    format: known,
    previewable: isPreviewableFormat(known),
    title: clamp(template.title, CONCEPT_LIMITS.title),
    hook: clamp(template.hook(v), CONCEPT_LIMITS.hook),
    beats: template.beats.map((beat) => clamp(beat, CONCEPT_LIMITS.beat)),
    onScreenText: template.onScreenText(v).map((text) => clamp(text, CONCEPT_LIMITS.onScreenText)),
    // The caption ends with the song's tag and "#ad"; a title that cannot be shown gets no tag.
    caption: [clamp(template.caption(v), CONCEPT_LIMITS.caption - 40), hasBannedWord(input.song) ? "" : captionTag(input), "#ad"].filter(Boolean).join(" "),
    sound: clamp(template.sound, CONCEPT_LIMITS.sound),
    voiceover: template.voiceover(v).map((line) => clamp(line, CONCEPT_LIMITS.voiceover)),
    whyItFits: clamp(why, CONCEPT_LIMITS.whyItFits),
  };
}

export function songFallbackConcepts(input: SongInput): Concept[] {
  return songFormatsFor(input.song, 3).map((format, i) => songTemplateConcept(format, CONCEPT_IDS[i], input));
}
