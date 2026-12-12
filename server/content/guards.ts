// The guards of docs/15-content-addon.md section 4, in code, run on every model answer:
//   1. the schema and its lengths (after trimming, cutting extra items and fixing the "#ad" ending);
//   2. three distinct formats in the right mix: a deal has at least one faceless format and one
//      with the creator on camera; a song has one movement, one routine and one faceless format;
//   3. the banned words (rule 1, items 2 and 10 of docs/16-copy-rules.md, the no-ai-slop list);
//   4. the planning fields (title, hook, beats, sound, whyItFits) follow the interface rules: no
//      exclamation mark, question mark, emoji or "not just X" contrast. The creator's own words
//      (voiceover, onScreenText, caption) follow the creator-voice rules instead: a question, an
//      exclamation mark and a lower-case start are allowed, one emoji in the caption when the
//      creator uses emoji, the caption ends with the brand or song tag and "#ad", and never a
//      superlative, fake urgency, "link in bio" or a promise. Everywhere: no em dash, no money;
//      spoken lines of at most 12 words each (14 with the creator on camera) and 30 together,
//      none shared by two concepts;
//   4a. what a model has just written is also judged by `voiceProblem`: a caption or spoken
//      lines that only describe the video are rejected;
//   5. `sound` is a direction, never a title or an artist;
//   6. no name from outside the input (rule 2); in the studio, never the artist or the label.
// A concept that fails is replaced by the template of a format not yet used; with two failures
// the whole plan is the fallback.
import { CONCEPT_IDS, CONCEPT_LIMITS, ConceptSchema, isPreviewableFormat, type Concept, type ConceptFormat } from "../../shared/contracts";
import { normalizeText } from "../../shared/format";
import { hasBannedWord, hasVoiceBan } from "./banned";
import { captionTag, EMOJI, emojiAllowed, finishCaption, voiceProblem } from "./creator-voice";
import { fallbackFor, formatOrderFor, templateFor } from "./fallback";
import { formatFitProblem, repairForFormat } from "./format-fit";
import { isSongInput, type ConceptInput } from "./input";
import { SONG_GROUPS } from "./song-templates";
import { talkingLineProblems } from "./spoken-line";

export { BANNED_WORDS, hasBannedWord } from "./banned";

export function conceptTexts(concept: Concept): string[] {
  return [concept.title, concept.hook, ...concept.voiceover, ...concept.beats, ...concept.onScreenText, concept.caption, concept.sound, concept.whyItFits];
}

const tidy = (value: unknown): unknown => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : value);
// Shots and on-screen texts are lines, not sentences: a closing full stop is dropped.
const tidyLine = (value: unknown): unknown => (typeof value === "string" ? (tidy(value) as string).replace(/(?<!\.)\.$/, "") : value);
const tidyList = (value: unknown, max: number): unknown =>
  Array.isArray(value) ? value.map(tidyLine).filter((item) => item !== "").slice(0, max) : value;

/**
 * What code settles before judging: whitespace, more items than the contract allows, and the
 * ending of the caption. The caption keeps its own words and punctuation and always ends with
 * the tag of the brand or the song and then "#ad"; any hashtag the model wrote is dropped.
 * Without an input (a caller that only tidies) the caption ends with "#ad" alone. Nothing else is
 * rewritten.
 */
export function normaliseConcept(candidate: unknown, id: Concept["id"], input?: ConceptInput): unknown {
  if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) return candidate;
  const raw = candidate as Record<string, unknown>;
  const caption =
    typeof raw.caption === "string"
      ? input
        ? finishCaption(raw.caption, input)
        : `${raw.caption.replace(/#ad\b/gi, " ").replace(/\s+/g, " ").trim()} #ad`.trim()
      : raw.caption;
  // A faceless concept asks only for what hands and a product can show (format-fit.ts): a hook
  // or a shot that ends in a sip or a smile loses that part here, before it is judged.
  const shots = repairForFormat({ format: raw.format, hook: tidy(raw.hook), beats: tidyList(raw.beats, CONCEPT_LIMITS.beatsMax) }, input?.lang ?? "en");
  return {
    id,
    format: raw.format,
    // Set by code from the format, never taken from the model.
    previewable: typeof raw.format === "string" && isPreviewableFormat(raw.format),
    title: tidy(raw.title),
    hook: input ? shots.hook : tidy(raw.hook),
    beats: input ? shots.beats : tidyList(raw.beats, CONCEPT_LIMITS.beatsMax),
    onScreenText: tidyList(raw.onScreenText, CONCEPT_LIMITS.onScreenMax),
    caption,
    sound: tidy(raw.sound),
    // Spoken lines keep their punctuation.
    voiceover: Array.isArray(raw.voiceover) ? raw.voiceover.map(tidy).filter((line) => line !== "").slice(0, CONCEPT_LIMITS.voiceoverMax) : raw.voiceover,
    whyItFits: tidy(raw.whyItFits),
  };
}

export const VOICEOVER_WORDS_PER_LINE = 12;
/**
 * With the creator on camera a line may be a question hook or a long opening statement: the
 * shapes that came out liveliest when spoken (section 23) open with 11 and 13 words. The prompt
 * asks for 12 at most; the total stays 30.
 */
export const VOICEOVER_WORDS_PER_LINE_ON_CAMERA = 14;
export const VOICEOVER_WORDS_TOTAL = 30;
/**
 * The spoken lines of a faceless concept have to fit its clip, whose length the video model sets
 * (ten seconds at most). Measured on 12 Dec with the voice of the faceless clips: 17 words took
 * 6.5 s, 23 words 7.3 s and 24 words 6.9 s, the silence at both ends included. 26 words stay
 * under nine seconds. A concept with the creator on camera has a clip as long as its voice, so
 * it keeps the general limit.
 */
export const VOICEOVER_WORDS_FACELESS = 26;

// Whole words only, also next to Romanian letters: "ronțăi" is not "RON".
const MONEY = /€|\$|(?<![\p{L}\p{N}])(?:eur|euro|euros|ron|lei|leu|usd|dolari|dollars?)(?![\p{L}\p{N}])/iu;
const SHOUT_OR_EMOJI = /[!?\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
const QUOTED = /["“”„«»]/;
// Patterns of the no-ai-slop skill that code can see: an em or en dash, and the binary contrast.
const DASH = /[—–]/;
const BINARY_CONTRAST = /\bnot just\b|\bnot only\b|\bnu doar\b|\bnu numai\b|\bisn't (?:just |only )?(?:a|an|the)\b[^.]*\bit's\b/i;

/** True when a `sound` reads as a title or an artist instead of a direction. */
export function soundNamesATitle(sound: string): boolean {
  if (/["“”„«»]|'[^']{2,}'|‘[^’]{2,}’/.test(sound)) return true;
  if (/\b(?:by|feat\.?|ft\.?|de la|de|a lui)\s+\p{Lu}/u.test(sound)) return true;
  if (/\p{Lu}[\p{L}'’]*\s+[-–—]\s+\p{Lu}/u.test(sound)) return true;
  // Two capitalised words in a row ("Blinding Lights", a first name and a surname).
  return /(?:^|[\s(])\p{Lu}[\p{L}'’]+\s+\p{Lu}[\p{L}'’]+/u.test(sound);
}

// A song concept says where in the song a shot lands: "the first beat of the chorus".
const SONG_MOMENT = /\b(chorus|verse|beat|beats|intro|drop|bridge|refren\w*|strof\w*|batai\w*|bataie|ritm\w*|beatul\w*)\b/;

const plainToken = (text: string): string => normalizeText(text).replace(/[^a-z0-9]/g, "");

/** Capitalised words that are not names: platforms, shot jargon, months and weekdays in English. */
const COMMON_CAPITALS = new Set(
  [
    "tiktok", "instagram", "youtube", "reel", "reels", "shorts", "story", "stories",
    "pov", "asmr", "diy", "grwm", "ugc", "dj", "mc", "tv", "led", "bpm", "ok", "am", "pm", "ad",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
    "romania", "romanian", "english", "latin",
  ],
);

interface InputWords {
  /** Every word of the input, in comparison form. */
  all: Set<string>;
  /** The words the input writes with a capital: its names. */
  names: string[];
}

/** Every word the input itself carries: names in the concept must come from here. */
function inputWords(input: ConceptInput): InputWords {
  const sources = isSongInput(input)
    ? [input.song, input.mood]
    : [input.brandName, input.brief.title, input.brief.text, input.profile.name, input.profile.city ?? "", input.profile.bio, ...input.profile.captions];
  const all = new Set<string>();
  const names = new Set<string>();
  for (const source of sources) {
    for (const piece of source.split(/[\s\-–—/.,;:!?()"“”„'’]+/)) {
      const token = plainToken(piece);
      if (token === "") continue;
      all.add(token);
      if (/^\p{Lu}/u.test(piece)) names.add(token);
    }
    // A name written as one word or as a hashtag: "ZMEUEnergy".
    const joined = plainToken(source);
    if (joined !== "" && joined.length <= 40) all.add(joined);
  }
  return { all, names: [...names] };
}

/**
 * Romanian inflects names: "Ada" gives "Adei", "Cluj" gives "Clujului". A word counts as a name
 * of the input when it is that name plus a short ending, or differs only in its last letters.
 */
function inflectedName(token: string, names: string[]): boolean {
  return names.some((name) => {
    if (name.length < 3) return false;
    let shared = 0;
    while (shared < name.length && shared < token.length && name[shared] === token[shared]) shared += 1;
    if (shared === name.length) return token.length - name.length <= 4;
    return shared >= name.length - 1 && Math.abs(token.length - name.length) <= 2;
  });
}

/**
 * Rule 2: a capitalised word in the middle of a sentence is a name, and a name must come from the
 * input. Returns the first one that does not, or null. A word that opens a text, a sentence or a
 * quotation is judged only by its shape (all capitals, or a capital inside the word); an ordinary
 * capitalised word in that position cannot be told from the start of a sentence.
 */
export function foreignName(texts: string[], input: ConceptInput): string | null {
  const words = inputWords(input);
  for (const text of texts) {
    let opening = true;
    for (const raw of text.split(/[\s\-–—/]+/)) {
      if (raw === "") continue;
      const startsQuote = /^[("“„«'‘]/.test(raw);
      const core = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").replace(/['’]s$/i, "");
      const capital = /^\p{Lu}/u.test(core) && core.length > 1;
      // A word that opens a sentence is judged only when its shape says "name": all capitals
      // ("ZARA") or a capital inside the word ("iPhone", "CapCut").
      const shapedLikeAName = /^\p{Lu}{2,}$/u.test(core) || /\p{Ll}\p{Lu}/u.test(core);
      // "I'm", "I'd", "I'll" and "I've" are the English first person, not names.
      const firstPerson = /^I['’](m|d|ll|ve)$/.test(core);
      const judged = core.length > 1 && !startsQuote && !firstPerson && ((capital && !opening) || shapedLikeAName);
      if (judged) {
        const token = plainToken(core);
        if (token !== "" && !words.all.has(token) && !COMMON_CAPITALS.has(token) && !inflectedName(token, words.names)) return core;
      }
      // A colon does not open a sentence: the prompt asks for lower case after it.
      opening = core === "" ? opening : /[.!?…]["”»’)]?$/.test(raw);
    }
  }
  return null;
}

/** Why a concept cannot be shown, or null when it can. */
/** A line that ends by counting itself: "Count: 20 words.", "(18 words)", "Cuvinte: 20". */
const WORD_COUNT_NOTE = /(?:\b(?:word )?count\s*:\s*\d+|\(\s*\d+\s+(?:words|cuvinte)\s*\)|\bcuvinte\s*:\s*\d+)/i;

export function conceptProblem(candidate: unknown, input: ConceptInput): string | null {
  const parsed = ConceptSchema.safeParse(candidate);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return `schema: ${issue.path.join(".")} ${issue.message}`;
  }
  const concept = parsed.data;
  const texts = conceptTexts(concept);
  // Spoken lines are short: at most 12 words each and 30 together, about six seconds out loud.
  const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
  const perLine = concept.previewable ? VOICEOVER_WORDS_PER_LINE : VOICEOVER_WORDS_PER_LINE_ON_CAMERA;
  if (concept.voiceover.some((line) => words(line) > perLine)) return `a spoken line of more than ${perLine} words`;
  const spokenWords = concept.voiceover.reduce((sum, line) => sum + words(line), 0);
  if (spokenWords > VOICEOVER_WORDS_TOTAL) return `spoken lines of more than ${VOICEOVER_WORDS_TOTAL} words together`;
  if (concept.previewable && spokenWords > VOICEOVER_WORDS_FACELESS) return `spoken lines of a faceless concept of more than ${VOICEOVER_WORDS_FACELESS} words together: they would not fit the clip`;
  // A faceless clip shows hands and a product: no sip, no smile, no look to the camera.
  const unfit = formatFitProblem(concept, input.lang);
  if (unfit) return unfit;
  const banned = texts.find(hasBannedWord);
  if (banned) return `banned word in "${banned}"`;
  // The plan (title, hook, beats, sound, whyItFits) is interface copy: plain and quiet.
  const planning = [concept.title, concept.hook, ...concept.beats, concept.sound, concept.whyItFits];
  // The creator's own words follow the creator-voice rules.
  const spokenOrShown = [...concept.voiceover, ...concept.onScreenText];
  const voice = [...spokenOrShown, concept.caption];
  const loud = planning.find((text) => SHOUT_OR_EMOJI.test(text));
  if (loud) return `exclamation mark, question mark or emoji in "${loud}"`;
  const contrast = planning.find((text) => BINARY_CONTRAST.test(text));
  if (contrast) return `binary contrast in "${contrast}"`;
  // The model counting its own words inside a line ("Count: 20 words."): seen in a saved run on 12 Dec.
  const counted = voice.find((text) => WORD_COUNT_NOTE.test(text));
  if (counted) return `a note about the word count in "${counted}"`;
  const voiceBan = voice.find(hasVoiceBan);
  if (voiceBan) return `a superlative, fake urgency, the sales line or a promise in "${voiceBan}"`;
  // An emoji is never spoken and never overlaid; a caption may carry one, when this creator uses them.
  const pictured = spokenOrShown.find((text) => text.match(EMOJI));
  if (pictured) return `emoji in "${pictured}"`;
  const emoji = concept.caption.match(EMOJI)?.length ?? 0;
  if (emoji > (emojiAllowed(input) ? 1 : 0)) return emojiAllowed(input) ? "more than one emoji in the caption" : "an emoji in the caption of a creator who uses none";
  const dash = texts.find((text) => DASH.test(text));
  if (dash) return `em or en dash in "${dash}"`;
  const money = texts.find((text) => MONEY.test(text));
  if (money) return `money in "${money}"`;
  // A hashtag only in the caption, and there only the tag of the brand or the song and "#ad", last.
  if ([...planning, ...spokenOrShown].some((text) => /#[\p{L}\p{N}_]/u.test(text))) return "a hashtag outside the caption";
  const tags = (concept.caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((tag) => tag.toLowerCase());
  const allowed = [captionTag(input).toLowerCase(), "#ad"].filter(Boolean);
  if (tags.some((tag) => !allowed.includes(tag)) || tags.filter((tag) => tag === "#ad").length !== 1 || tags.length > allowed.length) return "a hashtag other than the brand or song tag and #ad";
  if (soundNamesATitle(concept.sound)) return `sound names a title or an artist: "${concept.sound}"`;
  if (isSongInput(input)) {
    for (const name of [input.artist, input.label]) {
      const needle = normalizeText(name).trim();
      if (needle !== "" && texts.some((text) => new RegExp(`(^|[^a-z0-9])${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(normalizeText(text)))) {
        return `names ${name}`;
      }
    }
    if (plainToken(concept.sound).includes(plainToken(input.song)) && plainToken(input.song).length > 2) return "sound names the song title";
    if (!SONG_MOMENT.test(normalizeText([concept.hook, ...concept.beats].join(" ")))) return "no shot names the moment of the song it is cut to";
    // The creator never quotes the song: no quoted line in their own words.
    const quoted = voice.find((text) => QUOTED.test(text));
    if (quoted) return `a quoted line in "${quoted}"`;
  }
  const name = foreignName(texts, input);
  if (name) return `a name from outside the input: "${name}"`;
  return null;
}

/** One concept: the schema with its lengths and every content guard. */
export function conceptPasses(candidate: unknown, input: ConceptInput): candidate is Concept {
  return conceptProblem(candidate, input) === null;
}

export interface GuardedConcepts {
  concepts: Concept[];
  source: "ai" | "fallback";
}

export interface GuardReport extends GuardedConcepts {
  /** What was replaced and why, for the log. */
  problems: string[];
}

/**
 * Runs the guards over a model answer. `candidates` is whatever the model returned as its
 * concepts; ids are given by position. Zero failures: the answer, as `ai`. One failure: that slot
 * gets a template, still `ai`. Two or more, or not three items: the template fallback.
 */
export function inspectConcepts(candidates: unknown, input: ConceptInput): GuardReport {
  const fallback = (problems: string[]): GuardReport => ({ concepts: fallbackFor(input), source: "fallback", problems });
  if (!Array.isArray(candidates) || candidates.length !== 3) {
    return fallback([`expected 3 concepts, got ${Array.isArray(candidates) ? candidates.length : "no list"}`]);
  }

  const problems: string[] = [];
  const used = new Set<ConceptFormat>();
  const spoken = new Set<string>();
  const kept: Array<Concept | null> = candidates.map((candidate, i) => {
    const id = CONCEPT_IDS[i];
    const tidied = normaliseConcept(candidate, id, input);
    const problem = conceptProblem(tidied, input);
    if (problem) {
      problems.push(`${id}: ${problem}`);
      return null;
    }
    const concept = ConceptSchema.parse(tidied);
    // What a model has just written is also judged as the creator's own words.
    const flat = voiceProblem(concept, input);
    if (flat) {
      problems.push(`${id}: ${flat}`);
      return null;
    }
    // With the creator on camera the lines are spoken in one take: a sentence that is a fragment
    // comes out as a hard stop (spoken-line.ts). Commas are repaired at the voice; this is the rest.
    const fragment = !concept.previewable && !isSongInput(input) ? talkingLineProblems(concept.voiceover, input.lang)[0] : undefined;
    if (fragment) {
      problems.push(`${id}: ${fragment}`);
      return null;
    }
    // No two concepts of a plan share a spoken line: each words the product mention its own way.
    const repeated = concept.voiceover.find((line) => spoken.has(spokenKey(line)));
    if (repeated) {
      problems.push(`${id}: the spoken line "${repeated}" is already in another concept`);
      return null;
    }
    if (used.has(concept.format)) {
      problems.push(`${id}: the format ${concept.format} is used twice`);
      return null;
    }
    used.add(concept.format);
    for (const line of concept.voiceover) spoken.add(spokenKey(line));
    return concept;
  });
  // The mix of formats. A deal: at least one faceless and one with the creator on camera. A
  // song: one movement format, one routine format, one faceless. A concept that breaks the mix
  // is treated like any other failed concept.
  let wanted: (format: ConceptFormat) => boolean = () => true;
  if (isSongInput(input)) {
    const taken = new Set<string>();
    kept.forEach((concept, i) => {
      if (!concept) return;
      const group = songGroupOf(concept.format);
      if (group === null || taken.has(group)) {
        problems.push(`${CONCEPT_IDS[i]}: ${group === null ? `the format ${concept.format} is not a song format` : `a second ${group} format`}`);
        used.delete(concept.format);
        kept[i] = null;
      } else taken.add(group);
    });
    wanted = (format) => {
      const group = songGroupOf(format);
      return group !== null && !taken.has(group);
    };
  } else {
    const kinds = kept.map((concept) => (concept ? isPreviewableFormat(concept.format) : null));
    const present = kinds.filter((kind) => kind !== null);
    if (present.length === 3 && present.every((kind) => kind === present[0])) {
      problems.push(`k3: ${present[0] ? "no format with the creator on camera" : "no faceless format"}`);
      used.delete((kept[2] as Concept).format);
      kept[2] = null;
    }
    const left = kept.filter((concept): concept is Concept => concept !== null).map((concept) => isPreviewableFormat(concept.format));
    if (left.length === 2 && left[0] === left[1]) wanted = (format) => isPreviewableFormat(format) !== left[0];
  }
  if (problems.length >= 2) return fallback(problems);

  // The spare formats, in this input's own order, so the replacement is stable.
  const spare = formatOrderFor(input).filter((format) => !used.has(format) && wanted(format));
  if (kept.some((concept) => concept === null) && spare.length === 0) return fallback(problems);
  const concepts = kept.map((concept, i) => concept ?? templateFor(spare.shift() as ConceptFormat, CONCEPT_IDS[i], input, i));
  return { concepts, source: "ai", problems };
}

function songGroupOf(format: ConceptFormat): keyof typeof SONG_GROUPS | null {
  for (const [group, formats] of Object.entries(SONG_GROUPS)) {
    if ((formats as readonly string[]).includes(format)) return group as keyof typeof SONG_GROUPS;
  }
  return null;
}

/** A spoken line in comparison form: case, diacritics, punctuation and spacing ignored. */
const spokenKey = (line: string): string => normalizeText(line).replace(/[^a-z0-9]+/g, " ").trim();

export function guardConcepts(candidates: unknown, input: ConceptInput): GuardedConcepts {
  const { concepts, source } = inspectConcepts(candidates, input);
  return { concepts, source };
}
