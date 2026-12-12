// The creator's own words: `voiceover`, `onScreenText` and `caption` (docs/15-content-addon.md,
// "Creator voice"). They are what the creator says and posts to their followers, so they follow
// their own rules and not the interface checklist of docs/16-copy-rules.md: they may ask a
// question, start in lower case and carry one emoji, and they must never be a description of the
// video. This file holds what code can know about them: the tag a caption ends with, whether an
// emoji is allowed, and a cheap test for a line that only describes the scene.
import { CONCEPT_LIMITS, type Concept } from "../../shared/contracts";
import { normalizeText } from "../../shared/format";
import { isSongInput, type ConceptInput } from "./input";
import { styleProfile } from "./style";

/** At most this many characters in a caption, tags included. */
export const CAPTION_MAX = CONCEPT_LIMITS.caption;

/** The tag a caption carries before "#ad": the brand of a deal or the song of the studio, as one word. Empty when the name has no letters. */
export function captionTag(input: ConceptInput): string {
  const name = isSongInput(input) ? input.song : input.brandName;
  const word = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
  return word.length >= 2 && word.length <= 30 ? `#${word}` : "";
}

/**
 * One emoji is allowed in a caption of the studio, where no single creator is known. In a deal it
 * is allowed only when the creator's own bio or recent captions use emoji (the profile of style.ts).
 */
export function emojiAllowed(input: ConceptInput): boolean {
  return isSongInput(input) ? true : styleProfile(input.profile.bio, input.profile.captions).emoji !== "none";
}

export const EMOJI = /\p{Extended_Pictographic}/gu;

const nameKey = (text: string): string => normalizeText(text).replace(/[^a-z0-9]+/g, "");

/**
 * The caption as it is stored: its own words, then the tag, then "#ad" last. Hashtags the model
 * wrote are dropped. So is the brand or the song when the model leaves it standing alone at the
 * end, as a tag without its "#" ("... ca să mă urnesc. Morenito"): the tag already names it, and
 * a caption that does not name the song or the brand in a sentence is fine as it is.
 */
export function finishCaption(caption: string, input: ConceptInput): string {
  let words = caption
    .replace(/#[\p{L}\p{N}_]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const name = nameKey(isSongInput(input) ? input.song : input.brandName);
  // The last fragment: what follows the last sentence end, or a dash, a bar or a stray "#". A
  // full stop after the name itself ("... Morenito.") is not that sentence end.
  const body = words.replace(/[.!?…\s]+$/, "");
  const cut = Math.max(...[".", "!", "?", "…", "|", "#", " - ", " – "].map((mark) => body.lastIndexOf(mark)));
  if (name.length >= 2 && cut >= 0 && nameKey(body.slice(cut + 1)) === name && nameKey(body.slice(0, cut + 1)).length > 0) {
    words = body
      .slice(0, cut + 1)
      .replace(/[\s#|–-]+$/, "")
      .trim();
  }
  return [words, captionTag(input), "#ad"].filter(Boolean).join(" ");
}

// Words that carry no content, in both languages, in comparison form (no diacritics, lower case).
const STOP = new Set(
  "si sau dar ca sa de la in pe cu din pentru un o unei unui ale al a ai e este sunt era fi am ai are avem aveti au ma te se ne va il o le imi iti isi mi ti si-a mai nu da ce cum cand unde care asta ast aia acest aceasta acum apoi tot doar chiar foarte prea fara dupa langa intre peste spre sub eu tu el ea noi voi ei ele meu mea mei mele tau ta lui ei nostru without after before and or but the a an of to in on at for with from my your his her our their is are was be am i you he she we they it this that these those then now just so very too not no me its im"
    .split(" "),
);

/** Content words of a text as crude stems: lower case, no diacritics, the first three letters ("bea" for "beau" and "bea"). */
function stems(text: string, skip: ReadonlySet<string>): string[] {
  return normalizeText(text)
    .replace(/#[a-z0-9_]+/g, " ")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3 && !STOP.has(word) && !skip.has(word))
    .map((word) => word.slice(0, 3));
}

// What makes a line more than a description: a question, an address to the viewer, an
// invitation, a wish, an opinion, a confession. Tested on the line without diacritics.
const STANCE = [
  /\?/,
  /\bpov\b/,
  // Romanian: wishes, opinions, confessions.
  /\b(vreau|voiam|vroiam|as vrea|mi-as|n-as|nu vreau)\b/,
  /\b(am zis|mi-am zis|zic|ziceam|recunosc|jur|sincer|pe bune|cred|credeam|stiam|nu stiu|habar)\b/,
  /\b(imi place|mi-a placut|ador|iubesc|urasc|nu suport|mi-e|mi e|imi e|n-am chef|am chef|dor de)\b/,
  /\b(nu pot|n-am|n-ai|nu mai|n-o sa|nu ma lasa|ma stiu|ma stie|vina mea|iar eu)\b/,
  /\b(pentru (zilele|serile|diminetile|momentele|cand)|piesa (pentru|asta|care)|melodia (pentru|asta|care))\b/,
  // Romanian: the viewer, and invitations.
  /\b(hai|haide|incearca|incercati|spune-mi|spuneti-mi|zi-mi|ziceti-mi|scrie-mi|scrieti-mi|arata-mi|foloseste|folositi|fa si tu|faceti si voi)\b/,
  /\b(si tu|tu ce|voi ce|voi cum|cine mai|al vostru|a voastra|voua|va zic|va spun|stiti)\b/,
  // English.
  /\b(i want|i wanted|i said|i swear|honestly|i think|i thought|i know|i knew|i love|i hate|i can't|i cant|i never|i'm not|i wasn't|i need|my excuse|guilty)\b/,
  /\b(for the days|for when|for the nights|for the mornings|the song for|this song|won't let me|can't sit)\b/,
  /\b(try it|try the|try this|tell me|show me|your turn|you too|who else|use the sound|use this sound|what's yours|what about you|do you|have you)\b/,
];

/**
 * A cheap test for a line that only says what is on screen: most of its content words are the
 * words of the hook and the beats, and it has no question, no address to the viewer, no wish, no
 * opinion and no invitation. It misses clever descriptions and it is not a judge of quality; a
 * person reads every saved run.
 */
export function isPlainDescription(text: string, concept: Pick<Concept, "hook" | "beats">, names: readonly string[] = []): boolean {
  const plain = normalizeText(text);
  if (STANCE.some((pattern) => pattern.test(plain))) return false;
  // The brand or the song is in every line by design: it does not count for or against.
  const skip = new Set(names.flatMap((name) => normalizeText(name).split(/[^a-z0-9]+/)).filter(Boolean));
  const own = stems(text, skip);
  if (own.length < 2) return false;
  const scene = new Set(stems([concept.hook, ...concept.beats].join(" "), skip));
  const shared = own.filter((stem) => scene.has(stem)).length;
  return shared / own.length >= 0.6;
}

/**
 * The example lines of the prompt (prompt.ts), in comparison form. A model that hands one back
 * has copied the example instead of writing for this creator.
 */
export const EXAMPLE_LINES = [
  "am zis că nu mai dansez pe terasă. apoi a ieșit Morenito",
  "după concert vreau două lucruri: liniște și doza asta. fără zahăr.",
  "Vecinii deja mă știu.",
  "Piesa asta nu mă lasă să stau jos.",
  "Hai, încearcă și tu pașii!",
  "pov: a început refrenul",
];
const lineKey = (line: string): string =>
  normalizeText(line)
    .replace(/#[a-z0-9_]+/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const EXAMPLE_KEYS = new Set(EXAMPLE_LINES.map(lineKey));

// The ideas of those examples, which a model also hands back in other words: changing one's
// mind about dancing or staying in, wanting quiet after a concert, the neighbours. On the studio
// preset in Romanian three answers of three did. A live plan keeps such a line (it is still a
// post, and a template in its place would be no better); a saved run does not: the warm script
// asks again.
const EXAMPLE_IDEAS = [
  /\b(schimbat (planul|planurile|gandul|parerea)|changed (my|the) (mind|plans?))\b/,
  /\b(am zis ca|mi-am zis ca|ziceam ca|i said i|i thought i|i told myself)\b.{0,40}\b(stau|cuminte|nu mai dansez|nu dansez|stay|staying|sit|still|dance)/,
  /\bdupa (un )?concert\b.{0,60}\blinist/,
  /\b(vecinii|vecinilor|neighbou?rs?)\b/,
];

/** True when a line is one of the prompt's own examples, word for word. */
export function isExampleLine(line: string): boolean {
  return EXAMPLE_KEYS.has(lineKey(line));
}

/** True when a line, or the spoken lines read as one text, carries an idea of the prompt's examples in other words. */
export function borrowsExampleIdea(concept: Pick<Concept, "voiceover" | "onScreenText" | "caption">): boolean {
  return [...concept.voiceover, concept.voiceover.join(" "), ...concept.onScreenText, concept.caption].some((line) => {
    const plain = normalizeText(line);
    return EXAMPLE_IDEAS.some((pattern) => pattern.test(plain));
  });
}

const ON_CAMERA = new Set(["talk_to_camera", "get_ready", "day_in_life", "dance", "transition"]);

/**
 * Why the creator's own words of a concept are not good enough to show, or null. Run on what a
 * model has just written. Saved runs are not judged by it: a person has read them, and the lines
 * of a concept with a recorded voice cannot change.
 */
export function voiceProblem(concept: Concept, input: ConceptInput): string | null {
  if (concept.voiceover.length < 2) return "fewer than two spoken lines";
  const copied = [...concept.voiceover, ...concept.onScreenText, concept.caption].find(isExampleLine);
  if (copied) return `a line taken from the prompt's examples: "${copied}"`;
  // The delivery rule proven by ear: on camera, the first line ends with a full stop.
  if (ON_CAMERA.has(concept.format) && /!\s*$/.test(concept.voiceover[0] ?? "")) return "the first spoken line of an on-camera concept ends with an exclamation mark";
  const names = isSongInput(input) ? [input.song] : [input.brandName];
  if (!isSongInput(input)) {
    const brand = normalizeText(input.brandName).trim();
    const said = brand === "" ? 0 : normalizeText(concept.voiceover.join(" ")).split(brand).length - 1;
    if (said > 1) return "the brand is said more than once in the spoken lines";
  }
  const caption = concept.caption.replace(/#[\p{L}\p{N}_]+/gu, " ");
  if (isPlainDescription(caption, concept, names)) return `the caption only describes the video: "${concept.caption}"`;
  if (isPlainDescription(concept.voiceover.join(" "), concept, names)) return `the spoken lines only describe the video: "${concept.voiceover.join(" ")}"`;
  return null;
}
