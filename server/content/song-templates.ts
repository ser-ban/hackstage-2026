// The template fallback of the song studio (docs/15-content-addon.md section 10): five formats a
// creator can film with the song, in Romanian and English. No concept shows the artist, and no
// text names them. `sound` is a direction (which part of the song), never a title.
import { CONCEPT_IDS, CONCEPT_LIMITS, type Concept, type ConceptFormat, type ConceptId } from "../../shared/contracts";
import type { SongInput } from "./input";
import { clamp, formatsFor, safe } from "./templates";

type Lang = "ro" | "en";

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
  /** The closing sentence of `whyItFits`, after the mood line. */
  fit: string;
}

const TEMPLATES: Record<Lang, Record<ConceptFormat, SongTemplate>> = {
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
      fit: "O primă ascultare filmată subiectiv îl lasă pe privitor să o audă la fel.",
    },
    product_in_hand: {
      title: "Telefonul în mână",
      hook: (v) => `Un telefon în mână, cu ${v.song} pe ecran.`,
      beats: [
        "Mâna ține telefonul, piesa pe ecran, fundal simplu",
        "Degetul apasă play; mâna se mișcă pe ritm",
        "La refren apare a doua mână, cu o mișcare simplă",
        "Telefonul se întoarce spre cameră: titlul piesei, pe tot ecranul",
      ],
      onScreenText: (v) => [v.song, "încearcă mișcarea"],
      caption: (v) => `O mișcare pentru refrenul de la ${v.song}. Încearc-o.`,
      sound: "refrenul piesei, cam 15 secunde",
      fit: "Un telefon în mână și o mișcare simplă țin piesa în prim-plan.",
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
      fit: "O zi obișnuită cu piesa pe fundal arată unde își are locul.",
    },
    before_after: {
      title: "Înainte și după refren",
      hook: () => "Aceeași cameră înainte și după refren, cu altă stare.",
      beats: [
        "Cadru fix: o cameră liniștită, înainte de refren",
        "Palma acoperă obiectivul pe ultima bătaie din strofă",
        "Începe refrenul: același cadru, alte lumini, altă ținută",
        "Text pe ecran cu titlul piesei",
      ],
      onScreenText: (v) => ["înainte de refren", "după", v.song],
      caption: (v) => `Aceeași cameră, înainte și după refrenul de la ${v.song}.`,
      sound: "ultimul vers din strofă, apoi refrenul",
      fit: "Tăietura pe refren îi dă stării un singur moment clar.",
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
      fit: "A first listen filmed point-of-view lets the viewer hear it the same way.",
    },
    product_in_hand: {
      title: "Phone in hand",
      hook: (v) => `A phone in one hand, with ${v.song} on the screen.`,
      beats: [
        "A hand holds the phone, the song on the screen, plain background",
        "A thumb presses play; the hand moves with the beat",
        "A second hand joins on the chorus with one simple move",
        "The phone turns to the camera: the song title, full screen",
      ],
      onScreenText: (v) => [v.song, "try the move"],
      caption: (v) => `One move for the chorus of ${v.song}. Try it.`,
      sound: "the chorus of the song, about 15 seconds",
      fit: "A phone in hand and one simple move keep the song in front.",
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
      fit: "An ordinary day with the song under it shows where it belongs.",
    },
    before_after: {
      title: "Before and after the chorus",
      hook: () => "The same room before and after the chorus, in a different mood.",
      beats: [
        "Fixed shot of a quiet room, before the chorus",
        "A palm covers the lens on the last beat of the verse",
        "The chorus starts: the same shot, other lights, another outfit",
        "Text on screen with the song title",
      ],
      onScreenText: (v) => ["before the chorus", "after", v.song],
      caption: (v) => `The same room, before and after the chorus of ${v.song}.`,
      sound: "the last line of the verse, then the chorus",
      fit: "The cut on the chorus gives that mood one clear moment.",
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
      fit: "One line on screen helps people pick up the words.",
    },
  },
};

/** The formats of one song, chosen from its title alone. */
export function songFormatsFor(song: string, count = 3): ConceptFormat[] {
  return formatsFor(`song:${song.trim().toLowerCase()}`, count);
}

/** One concept from the song template of `format`. `whyItFits` rests on the mood line. */
export function songTemplateConcept(format: ConceptFormat, id: ConceptId, input: SongInput): Concept {
  const ro = input.lang === "ro";
  const template = TEMPLATES[input.lang][format];
  const v: Vars = { song: safe(input.song, ro ? "piesa nouă" : "the new song", 40) };
  const mood = safe(input.mood, "", 70);
  const why = mood === "" ? template.fit : ro ? `Starea piesei: „${mood}”. ${template.fit}` : `The mood is "${mood}". ${template.fit}`;
  return {
    id,
    format,
    title: clamp(template.title, CONCEPT_LIMITS.title),
    hook: clamp(template.hook(v), CONCEPT_LIMITS.hook),
    beats: template.beats.map((beat) => clamp(beat, CONCEPT_LIMITS.beat)),
    onScreenText: template.onScreenText(v).map((text) => clamp(text, CONCEPT_LIMITS.onScreenText)),
    caption: `${clamp(template.caption(v), CONCEPT_LIMITS.caption - 4)} #ad`,
    sound: clamp(template.sound, CONCEPT_LIMITS.sound),
    whyItFits: clamp(why, CONCEPT_LIMITS.whyItFits),
  };
}

export function songFallbackConcepts(input: SongInput): Concept[] {
  return songFormatsFor(input.song, 3).map((format, i) => songTemplateConcept(format, CONCEPT_IDS[i], input));
}
