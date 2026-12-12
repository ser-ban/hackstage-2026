// The template fallback of the song studio (docs/15-content-addon.md section 10): five formats a
// creator can film with the song (two of them with the creator on camera), in Romanian and
// English. No concept shows the artist, and no text names them. `sound` is a direction (which part of the song), never a title.
import { CONCEPT_IDS, CONCEPT_LIMITS, isPreviewableFormat, type Concept, type ConceptFormat, type ConceptId } from "../../shared/contracts";
import type { SongInput } from "./input";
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
  onScreenText: (v: Vars) => string[];
  caption: (v: Vars) => string;
  sound: string;
  /** What the creator says or mouths while the song plays. Never a lyric. */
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
      onScreenText: (v) => [`prima ascultare: ${clamp(v.song, 23)}`, "cu sonorul pornit"],
      caption: (v) => `Prima ascultare: ${v.song}. Dă sonorul mai tare.`,
      sound: "piesa, de la prima bătaie a refrenului",
      voiceover: (v) => [`Prima dată când ascult ${v.song}.`],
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
      onScreenText: (v) => [v.song, "așteaptă refrenul"],
      caption: (v) => `Am schimbat ținuta pe refrenul de la ${v.song}.`,
      sound: "ultimul vers din strofă, apoi refrenul",
      voiceover: (v) => [`Stați să vină refrenul.`],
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
      onScreenText: (v) => ["mă pregătesc", v.song],
      caption: (v) => `Mă pregătesc de ieșit cu ${v.song} pe fundal.`,
      sound: "piesa, din strofă în refren, cam 20 de secunde",
      voiceover: (v) => [`Mă pregătesc de ieșit și am pus ${v.song}.`],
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
      onScreenText: (v) => ["o zi cu piesa", v.song],
      caption: (v) => `Ziua mea, cu ${v.song} pe fundal.`,
      sound: "piesa, din strofă în refren, cam 20 de secunde",
      voiceover: (v) => [`Azi am avut ${v.song} pe fundal toată ziua.`],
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
      onScreenText: (v) => ["un vers, cuvânt cu cuvânt", v.song],
      caption: (v) => `Versul pe care îl tot aud din ${v.song}.`,
      sound: "piesa, versul care apare pe ecran",
      voiceover: (v) => [`Versul ăsta nu-mi mai iese din cap.`],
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
      onScreenText: (v) => [`first listen: ${clamp(v.song, 26)}`, "sound on"],
      caption: (v) => `First listen of ${v.song}. Sound on.`,
      sound: "the song itself, from the first beat of the chorus",
      voiceover: (v) => [`My first time hearing ${v.song}.`],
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
      onScreenText: (v) => [v.song, "wait for the chorus"],
      caption: (v) => `I changed outfits on the chorus of ${v.song}.`,
      sound: "the last line of the verse, then the chorus",
      voiceover: (v) => [`Wait for the chorus.`],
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
      onScreenText: (v) => ["getting ready", v.song],
      caption: (v) => `I am getting ready to go out with ${v.song} on.`,
      sound: "the song, verse into chorus, about 20 seconds",
      voiceover: (v) => [`I am getting ready to go out and I put ${v.song} on.`],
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
      onScreenText: (v) => ["a day with the song", v.song],
      caption: (v) => `My day, with ${v.song} under it.`,
      sound: "the song, verse into chorus, about 20 seconds",
      voiceover: (v) => [`I had ${v.song} on in the background all day.`],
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
      onScreenText: (v) => ["one line, word by word", v.song],
      caption: (v) => `The line I keep hearing from ${v.song}.`,
      sound: "the song, the line that is shown on screen",
      voiceover: (v) => [`This line will not leave my head.`],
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
    caption: `${clamp(template.caption(v), CONCEPT_LIMITS.caption - 4)} #ad`,
    sound: clamp(template.sound, CONCEPT_LIMITS.sound),
    voiceover: template.voiceover(v).map((line) => clamp(line, CONCEPT_LIMITS.voiceover)),
    whyItFits: clamp(why, CONCEPT_LIMITS.whyItFits),
  };
}

export function songFallbackConcepts(input: SongInput): Concept[] {
  return songFormatsFor(input.song, 3).map((format, i) => songTemplateConcept(format, CONCEPT_IDS[i], input));
}
