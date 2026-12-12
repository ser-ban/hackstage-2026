// What a model's answer has to pass before a window reaches the screen. Each window is judged on
// its own: a bad one is dropped. Fewer than two good windows and the whole answer is refused, and
// the caller answers with the plain rule of thumb.
import { PostingWindowSchema, type PostingWindow } from "../../shared/contracts";
import { normalizeText } from "../../shared/format";
import { hasBannedWord } from "../content/banned";

export const MIN_WINDOWS = 2;
export const MAX_WINDOWS = 3;
const MIN_MINUTES = 60;
const MAX_MINUTES = 180;
export const WHY_MAX = 140;

// A reason must not read as a measurement: the build has no audience data. Diacritics and case
// are ignored (the text is normalised first), so the Romanian forms are written plain.
const MEASUREMENT_PATTERNS = [
  /%/,
  /\bdata (show|shows|say|says|suggest|suggests)\b/,
  /\bdatele\b/,
  /\bstatistic[a-z]*\b/,
  /\banalytics\b/,
  /\banaliz[a-z]*\b/,
  /\bstud(y|ies)\b/,
  /\bstudi(i|ile|ul|u)\b/,
  /\bresearch\b/,
  /\bcercetar[a-z]*\b/,
  /\balgorithm[a-z]*\b/,
  /\balgoritm[a-z]*\b/,
  /\bpeak\b/,
  /\bvarf[a-z]*\b/,
  /\bmost active\b/,
  /\bcei mai activi\b/,
  /\bcele mai active\b/,
  /\bengagement\b/,
  /\bmasurat[a-z]*\b/,
  /\bmeasured\b/,
];

// A reason is written about the creator and the audience, like "why it fits" on a concept: never
// as the creator ("my Sunday morning") and never to the reader ("your humour"). Words quoted from
// a caption are left alone. Checked on the normalised text, so the Romanian forms are plain.
const QUOTED = /[„“"«][^„“”"»]*[”"»]/g;
const PERSON_PATTERNS = [/\b(eu|ma|mea|meu|mei|mele|imi|mine)\b/, /\b(tu|ta|tau|tai|tale|tine|iti)\b/, /\b(my|me|we|our|you|your|yours)\b/];
const ENGLISH_I = /(^|[^\p{L}])I([^\p{L}]|$)/u;

/** True when a reason speaks as "I" or to "you" outside quotation marks. */
export function speaksInPerson(why: string): boolean {
  const own = why.replace(QUOTED, " ");
  const plain = normalizeText(own);
  return ENGLISH_I.test(own) || PERSON_PATTERNS.some((pattern) => pattern.test(plain));
}

// A reason must not state what an audience does as a fact: nothing here is measured, so a habit of
// "the audience", "students" or "women 22-35" is a likelihood. A reason that names such a group has
// to carry a word that says so ("can", "usually", "poate", "de obicei"). Words quoted from a caption
// are left alone. Checked on the normalised text, so the Romanian forms are plain.
const AUDIENCE_PATTERNS = [
  /\b(public(ul|ului)?|audient[a-z]*|urmaritor[a-z]*|fani(i|lor)?|spectator[a-z]*|lumea|oameni(i|lor)?)\b/,
  /\b(studenti(i|lor)?|studentele(lor)?|elevi(i|lor)?|tineri(i|lor)?|adolescenti(i|lor)?|incepatori(i|lor)?|baieti(i|lor)?|fete(le|lor)?|femei(le|lor)?|barbati(i|lor)?|parinti(i|lor)?)\b/,
  /\b(audience|followers|fans|viewers|people|students|teens|teenagers|beginners|women|men|girls|boys|guys|parents|travelers|travellers|commuters|crowd)\b/,
  // An age range, as a brief names its audience: "18-24", "22 to 35".
  /\b[1-6]\d\s?(-|–|to|la)\s?[1-6]\d\b(?!:)/,
];
const HEDGE_PATTERNS = [
  /\b(poate|pot|putea|probabil|adesea|deseori|uneori|tinde|tind)\b/,
  /\bde (obicei|regula)\b/,
  /\b(s-)?ar\b/,
  /\b(may|might|can|could|would|usually|often|likely|probably|typically|tend|tends)\b/,
];

/** True when a reason names an audience and says what it does with no word of likelihood. */
export function statesAudienceHabit(why: string): boolean {
  const plain = normalizeText(why.replace(QUOTED, " "));
  return AUDIENCE_PATTERNS.some((pattern) => pattern.test(plain)) && !HEDGE_PATTERNS.some((pattern) => pattern.test(plain));
}

const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));

/** Why one window cannot be shown, or null. */
export function windowProblem(window: PostingWindow): string | null {
  const length = minutes(window.to) - minutes(window.from);
  if (length < MIN_MINUTES || length > MAX_MINUTES) return `the window is ${length} minutes long`;
  const why = window.why.trim();
  if (why.length < 12 || why.length > WHY_MAX) return `the reason is ${why.length} characters long`;
  if (/[!?#]/.test(why) || /\p{Extended_Pictographic}/u.test(why)) return "the reason carries a mark that is not allowed";
  if (hasBannedWord(why)) return "the reason carries a banned word";
  const plain = normalizeText(why);
  if (MEASUREMENT_PATTERNS.some((pattern) => pattern.test(plain))) return "the reason reads as a measurement";
  if (speaksInPerson(why)) return "the reason speaks as the creator or to the reader";
  if (statesAudienceHabit(why)) return "the reason states an audience habit as a fact";
  return null;
}

export interface WindowsReport {
  /** The windows that may be shown, in the order given, or null when there are too few. */
  windows: PostingWindow[] | null;
  problems: string[];
}

/** Judges a model's answer. Never throws. */
export function inspectWindows(answer: unknown): WindowsReport {
  const problems: string[] = [];
  const good: PostingWindow[] = [];
  const list = Array.isArray(answer) ? answer : [];
  if (!Array.isArray(answer)) problems.push("the answer is not a list");
  for (const [index, item] of list.entries()) {
    const raw = item as { why?: unknown } | null;
    const parsed = PostingWindowSchema.safeParse(raw && typeof raw.why === "string" ? { ...raw, why: raw.why.trim() } : raw);
    if (!parsed.success) {
      problems.push(`window ${index + 1}: ${parsed.error.issues[0]?.message ?? "not a window"}`);
      continue;
    }
    const problem = windowProblem(parsed.data);
    if (problem) {
      problems.push(`window ${index + 1}: ${problem}`);
      continue;
    }
    // The same slot or the same sentence twice says nothing new.
    if (good.some((kept) => (kept.day === parsed.data.day && kept.from === parsed.data.from) || normalizeText(kept.why) === normalizeText(parsed.data.why))) {
      problems.push(`window ${index + 1}: repeats another one`);
      continue;
    }
    good.push(parsed.data);
    if (good.length === MAX_WINDOWS) break;
  }
  if (good.length < MIN_WINDOWS) return { windows: null, problems: [...problems, `only ${good.length} window(s) left`] };
  return { windows: good, problems };
}
