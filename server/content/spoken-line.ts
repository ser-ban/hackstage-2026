// The spoken lines of a talking clip, written so that one take of the voice sounds like one
// person talking. Measured on 12 Dec (docs/15-content-addon.md section 21): a comma inside a
// short opening sentence, and sentences of a few syllables, come out as fragments that each end
// on a full fall of the voice ("Sunt la Hackstage. În București. Zmeu Energy. Fără zahăr.").
// The rules, counted in syllables:
//
//   1. the opening sentence is one clause with no comma, 8 to 22 syllables;
//   2. no sentence under 8 syllables, and none of one or two words;
//   3. at most one comma in a sentence, and never one that leaves fewer than 5 syllables at the
//      start or the end of the sentence;
//   5. no sentence past 30 syllables.
//
// The first study set the opening at 16 syllables at most. The second (section 23) measured
// three shapes with openings of 19 and 20 syllables that pass the cadence checks as often or
// more often, one of them the line the lead called the better hook, so the bound is 22 here.
// The same lines have a second sentence of 22 and 23 syllables; rule 5 is the study's own 30.
//
// They are proven for Romanian only, so only Romanian lines are judged and repaired. What a
// comma breaks is repaired when the line is sent to the voice (`talkSpokenText` in voice.ts):
// the commas of the opening sentence are taken out, and so is any comma that leaves a fragment
// or is one too many. The card keeps the line as it was written. What cannot be repaired that
// way (a sentence that is itself a fragment, or far too long) fails the concept in the guard.
import { syllablesOf } from "./syllables";

export const LINE_RULES = { openingMin: 8, openingShort: 16, openingMax: 22, sentenceMin: 8, sentenceMax: 30, wordsMin: 3, fragmentMin: 5 } as const;

/** The sentences of the lines, in order, each with its closing mark. */
export function sentencesOf(lines: readonly string[]): string[] {
  const text = lines.map((line) => line.trim()).filter(Boolean).join(" ");
  return (text.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? []).map((sentence) => sentence.trim()).filter(Boolean);
}

const plain = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N} ]/gu, "").toLocaleLowerCase("ro").trim();
/** "Brand, one fact!" is the one short sentence that keeps its comma: the approved take has it. */
function isBrandPhrase(sentence: string, brand: string): boolean {
  const parts = sentence.split(",");
  return brand !== "" && parts.length === 2 && plain(parts[0]) === plain(brand);
}

/**
 * One sentence as it is sent to the voice: without the commas that would make it stop and start.
 * The opening sentence loses all of them (one clause, one breath). Any other sentence keeps at
 * most one, and only where both sides are 5 syllables or more; with two such commas the one
 * nearer the middle stays. The brand phrase keeps its comma.
 *
 * `breaths`: under the pause rule (take-pauses.ts) a breath of up to 0.30 s at a comma is
 * allowed, and what must not happen is a comma in a short opening. So there only an opening of
 * up to 16 syllables (the first study's bound) loses its commas; a longer one is treated like
 * any other sentence and may keep one comma between two full halves.
 */
export function withoutBreakingCommas(sentence: string, opening: boolean, brand = "", breaths = false): string {
  if (!sentence.includes(",")) return sentence;
  const drop = (text: string) => text.replace(/\s*,\s*/g, " ");
  if (opening && !(breaths && syllablesOf(sentence) > LINE_RULES.openingShort)) return drop(sentence);
  if (isBrandPhrase(sentence, brand)) return sentence;
  const parts = sentence.split(",").map((part) => part.trim());
  // A comma between parts i and i+1 may stay when what is before it and what is after it are both 5 syllables or more.
  const total = syllablesOf(sentence);
  const before = parts.map((_, i) => syllablesOf(parts.slice(0, i + 1).join(" ")));
  const kept = parts
    .slice(0, -1)
    .map((_, i) => i)
    .filter((i) => before[i] >= LINE_RULES.fragmentMin && total - before[i] >= LINE_RULES.fragmentMin && syllablesOf(parts[i]) >= LINE_RULES.fragmentMin && syllablesOf(parts[i + 1]) >= LINE_RULES.fragmentMin)
    .sort((a, b) => Math.abs(before[a] - total / 2) - Math.abs(before[b] - total / 2))[0];
  return parts.map((part, i) => (i === 0 ? part : `${i - 1 === kept ? "," : ""} ${part}`)).join("");
}

/** The lines as the voice gets them, sentence by sentence (Romanian only; other languages are sent as written). */
export function sentencesForVoice(sentences: readonly string[], lang: "ro" | "en", brand = "", breaths = false): string[] {
  return lang === "ro" ? sentences.map((sentence, i) => withoutBreakingCommas(sentence, i === 0, brand, breaths)) : [...sentences];
}

/**
 * Why these lines would come out as fragments when spoken in one take, whatever is done to
 * their commas; empty when they are fine. In the order of the rules.
 */
export function talkingLineProblems(lines: readonly string[], lang: "ro" | "en"): string[] {
  if (lang !== "ro") return [];
  const problems: string[] = [];
  sentencesOf(lines).forEach((sentence, i) => {
    const syllables = syllablesOf(sentence);
    const words = sentence.split(/\s+/).filter((word) => /\p{L}/u.test(word)).length;
    if (i === 0 && (syllables < LINE_RULES.openingMin || syllables > LINE_RULES.openingMax)) problems.push(`the opening sentence has ${syllables} syllables, not ${LINE_RULES.openingMin} to ${LINE_RULES.openingMax}: "${sentence}"`);
    else if (syllables < LINE_RULES.sentenceMin || words < LINE_RULES.wordsMin) problems.push(`a sentence of ${syllables} syllables is a fragment: "${sentence}"`);
    if (i > 0 && syllables > LINE_RULES.sentenceMax) problems.push(`a sentence of ${syllables} syllables is too long for one breath: "${sentence}"`);
  });
  return problems;
}
