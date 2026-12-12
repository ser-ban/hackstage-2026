// A faceless clip shows hands and a product, never a face. So a faceless concept (point of view,
// product in hand, before and after, text overlay) may only ask for what hands and a product can
// show: nobody takes a sip, tastes, bites, smiles, winks, talks to the camera or looks into it.
// A plan that asked for a sip gave a clip in which the can drifted out of the frame towards a
// mouth that is not there (seen on the demo, 12 Dec).
//
// The guard is plain code. A hook or a shot that ends with such an action is repaired by dropping
// that part ("opens the can and takes a sip" becomes "opens the can"); a hook or a shot that is
// nothing but the action, or a spoken line that tells of one, fails the concept, and a template
// takes its place like for any other failed concept.
import { isPreviewableFormat, type Concept } from "../../shared/contracts";

type Lang = "ro" | "en";

const edge = (words: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, "iu");

/** What only a mouth or a face can do, as a shot describes it (third person) or a creator says it (first person). */
const FACE_ONLY: Record<Lang, RegExp> = {
  ro: edge(
    [
      // The mouth: a sip, a taste, a bite.
      "(?:ia|iau|iei|luăm|trage|trag) (?:o |încă o |prima |câteva )?(?:gură|guri|înghițitură|înghițituri|îmbucătură|îmbucături|mușcătură|sorbitură)",
      "soarbe|sorb|sorbind|înghite|înghit|gustă|gustând|mușcă|mușc|mestecă|mestec",
      "(?:duce|duc|ridică|ridic) [^.,;]{0,40}(?:la|spre) (?:gură|buze)",
      // The face.
      "zâmbește|zâmbesc|zâmbind|zâmbet|râde|râd|râzând|rânjește|face cu ochiul|fac cu ochiul|clipește|se strâmbă|mă strâmb",
      "(?:privește|privesc|se uită|mă uit|uitându-se|privind) (?:direct |fix |drept )?(?:în|la|spre|către) (?:cameră|camera|telefon|telefonul|obiectiv|obiectivul|oglindă|oglinda)",
      "(?:vorbește|vorbesc|spune|spun|explică|explic) (?:direct |ceva )?(?:în|la|spre|către|cu) (?:cameră|camera|telefon|telefonul)",
      // Not "fața" and "gura" on their own: a can has a front and a bag has a mouth.
      "chipul|buzele|privirea|ochii|reacția|grimasă|grimasa|(?:își|îi) (?:verifică|vede|arată) fața",
    ].join("|"),
  ),
  en: edge(
    [
      "(?:takes?|taking|has|have|steals?) (?:a |another |one |the first |a long |a quick |a small )?(?:sip|sips|gulp|swig|bite|bites|taste|mouthful)",
      "sips?|sipping|gulps?|swallows?|tastes?|tasting|bites?|biting|chews?|chewing",
      "(?:lifts?|brings?|raises?) [^.,;]{0,40}to (?:his|her|their|my|the) (?:mouth|lips)",
      "smiles?|smiling|grins?|grinning|laughs?|laughing|winks?|winking|nods?|nodding|frowns?|pouts?",
      "(?:looks?|looking|stares?|glances?|gazes?) (?:straight |directly |right )?(?:at|into|to|toward|towards) (?:the |his |her |their |my )?(?:camera|phone|lens|mirror)",
      "(?:talks?|talking|speaks?|speaking|says?|explains?) (?:straight |directly )?(?:to|into|at) (?:the |his |her |their |my )?(?:camera|phone|lens)",
      "(?:his|her|their|my|the) (?:face|mouth|lips|eyes|expression|reaction|smile|grin)",
    ].join("|"),
  ),
};

/** Drinking and eating as such. A shot cannot show it; a creator may still say that they drink the thing. */
const CONSUMES: Record<Lang, RegExp> = {
  ro: edge("bea|bând|mănâncă|mâncând|ronțăie|degustă|se hidratează"),
  en: edge("drinks?|drinking|eats?|eating|munch(?:es|ing)?|crunch(?:es|ing)? on"),
};

/** The words that join two actions in one shot. A bare comma does not: it mostly adds how the shot is filmed. */
const JOINTS: Record<Lang, RegExp> = {
  ro: /\s*(?:,\s*(?:apoi|iar|și)\s+|\s+și apoi\s+|\s+apoi\s+|\s+și\s+|\s+iar\s+|;\s+)/iu,
  en: /\s*(?:,\s*(?:then|and then|and)\s+|\s+and then\s+|\s+then\s+|\s+and\s+|;\s+)/iu,
};
const JOIN_WITH: Record<Lang, string> = { ro: " și ", en: " and " };

/** The face-only action a shot asks for, or null. */
export function faceOnlyInShot(text: string, lang: Lang): string | null {
  return FACE_ONLY[lang].exec(text)?.[0] ?? CONSUMES[lang].exec(text)?.[0] ?? null;
}

/** The face-only action a spoken line tells of, or null. Saying that one drinks the product is not one. */
export function faceOnlyInSpeech(text: string, lang: Lang): string | null {
  return FACE_ONLY[lang].exec(text)?.[0] ?? null;
}

/**
 * A hook or a shot without its face-only part: the actions that hands can do are kept, in order.
 * Null when nothing is left to film. A text that asks for nothing of the kind comes back as it is.
 */
export function withoutFaceActions(text: string, lang: Lang): string | null {
  if (faceOnlyInShot(text, lang) === null) return text;
  const end = /[.!?…]$/.exec(text.trim())?.[0] ?? "";
  const parts = text
    .trim()
    .replace(/[.!?…]$/, "")
    .split(new RegExp(JOINTS[lang].source, "giu"))
    .map((part) => part.trim())
    .filter((part) => part !== "");
  const kept = parts.filter((part) => faceOnlyInShot(part, lang) === null);
  // What is left has to be an action of its own: more than a stray word or two.
  const rest = kept.join(JOIN_WITH[lang]);
  if (kept.length === 0 || rest.split(/\s+/).length < 2) return null;
  return `${rest.charAt(0).toLocaleUpperCase(lang)}${rest.slice(1)}${end}`;
}

/** Why a faceless concept does not fit its format, or null. A concept with the creator on camera is not asked. */
export function formatFitProblem(concept: Pick<Concept, "format" | "hook" | "beats" | "voiceover">, lang: Lang): string | null {
  if (!isPreviewableFormat(concept.format)) return null;
  for (const shot of [concept.hook, ...concept.beats]) {
    const action = faceOnlyInShot(shot, lang);
    if (action) return `a faceless shot asks for what only a face can do ("${action}") in "${shot}"`;
  }
  for (const line of concept.voiceover) {
    const action = faceOnlyInSpeech(line, lang);
    if (action) return `a spoken line of a faceless concept tells of what only a face can do ("${action}") in "${line}"`;
  }
  return null;
}

/**
 * The repair: the hook and the shots of a faceless concept lose their face-only parts where
 * something filmable is left. What cannot be repaired stays as it is and fails the guard.
 */
export function repairForFormat<T extends { format?: unknown; hook?: unknown; beats?: unknown }>(concept: T, lang: Lang): T {
  if (typeof concept.format !== "string" || !isPreviewableFormat(concept.format)) return concept;
  const fix = (text: unknown) => (typeof text === "string" ? (withoutFaceActions(text, lang) ?? text) : text);
  return { ...concept, hook: fix(concept.hook), beats: Array.isArray(concept.beats) ? concept.beats.map(fix) : concept.beats };
}
