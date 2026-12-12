// The creator's own writing style, worked out with plain code from the bio and the recent
// captions (docs/15-content-addon.md, "Captions on preview clips"). It picks one of the four
// caption presets and decides whether subtitles may carry emoji. A heuristic, not a trained
// model: every rule is in this file and has a test.
import type { CaptionEmoji, CaptionPreset, CaptionStyle } from "../../shared/contracts";

export interface StyleProfile {
  /** How many of the creator's lines carry an emoji: none of them, some, or at least half. */
  emoji: CaptionEmoji;
  /** How the captions are cased: mostly capitals, mostly without any capital, or sentence case. */
  casing: "sentence" | "lowercase" | "capitals";
  /** Average words per caption, to one decimal. Hashtags and emoji are not counted as words. */
  avgWords: number;
  /** An exclamation mark in at least a third of the lines. */
  exclamations: boolean;
  /** A hashtag in any line. */
  hashtags: boolean;
}

/** A caption of at most this many words on average counts as short. */
export const SHORT_LINE_WORDS = 8;
/** Above this average the lines count as long. */
export const LONG_LINE_WORDS = 14;

const EMOJI = /\p{Extended_Pictographic}/u;
const HASHTAG = /(^|\s)#[\p{L}\p{N}_]+/u;
const LETTERS = /\p{L}/gu;
const UPPER = /\p{Lu}/gu;

const count = (text: string, pattern: RegExp): number => text.match(pattern)?.length ?? 0;

/** Words of a line, without hashtags and without tokens that hold no letter or digit (emoji, dashes). */
function words(line: string): string[] {
  return line
    .split(/\s+/)
    .filter((token) => token !== "" && !token.startsWith("#") && /[\p{L}\p{N}]/u.test(token));
}

function casingOf(line: string): StyleProfile["casing"] {
  // Hashtags are left out: "#AD" on a lowercase line does not make it capitals.
  const text = words(line).join(" ");
  const letters = count(text, LETTERS);
  const upper = count(text, UPPER);
  if (letters >= 3 && upper / letters >= 0.7) return "capitals";
  if (letters > 0 && upper === 0) return "lowercase";
  return "sentence";
}

/**
 * The profile of one creator. Emoji, exclamation marks and hashtags are read from the bio and the
 * captions together. Casing and length are read from the captions, because a bio is prose; with no
 * caption they are read from the bio.
 */
export function styleProfile(bio: string, recentCaptions: readonly string[]): StyleProfile {
  const captions = recentCaptions.map((line) => line.trim()).filter(Boolean);
  const bioLine = bio.trim();
  const all = bioLine ? [bioLine, ...captions] : captions;
  const posts = captions.length > 0 ? captions : all;
  if (all.length === 0) return { emoji: "none", casing: "sentence", avgWords: 0, exclamations: false, hashtags: false };

  const withEmoji = all.filter((line) => EMOJI.test(line)).length;
  const emoji: CaptionEmoji = withEmoji === 0 ? "none" : withEmoji * 2 >= all.length ? "often" : "some";

  const casings = posts.map(casingOf);
  const share = (kind: StyleProfile["casing"]) => casings.filter((value) => value === kind).length / casings.length;
  const casing: StyleProfile["casing"] = share("capitals") > 0.5 ? "capitals" : share("lowercase") > 0.5 ? "lowercase" : "sentence";

  const avgWords = Math.round((posts.reduce((sum, line) => sum + words(line).length, 0) / posts.length) * 10) / 10;
  const exclamations = all.filter((line) => line.includes("!")).length * 3 >= all.length;
  const hashtags = all.some((line) => HASHTAG.test(line));
  return { emoji, casing, avgWords, exclamations, hashtags };
}

/**
 * The preset rules, first match wins:
 * 1. captions in capitals, or exclamation marks: `bold`;
 * 2. lowercase captions that are short on average: `minimal`;
 * 3. emoji in some or most lines: `label`;
 * 4. anything else: `clean`.
 */
export function captionPreset(profile: StyleProfile): CaptionPreset {
  if (profile.casing === "capitals" || profile.exclamations) return "bold";
  if (profile.casing === "lowercase" && profile.avgWords <= SHORT_LINE_WORDS) return "minimal";
  if (profile.emoji !== "none") return "label";
  return "clean";
}

/** What was matched, in one line for the page: "no emoji, sentence case, short lines". */
export function styleSummary(profile: StyleProfile): string {
  const parts = [
    profile.emoji === "none" ? "no emoji" : profile.emoji === "some" ? "emoji in some posts" : "emoji in most posts",
    profile.casing === "sentence" ? "sentence case" : profile.casing,
    profile.avgWords <= SHORT_LINE_WORDS ? "short lines" : profile.avgWords > LONG_LINE_WORDS ? "long lines" : "mid-length lines",
  ];
  if (profile.exclamations) parts.push("exclamation marks");
  if (profile.hashtags) parts.push("hashtags");
  return parts.join(", ");
}

/** The style a plan carries: the preset, the emoji policy for the subtitles, and the summary. */
export function captionStyleFor(bio: string, recentCaptions: readonly string[]): CaptionStyle {
  const profile = styleProfile(bio, recentCaptions);
  return { preset: captionPreset(profile), emoji: profile.emoji, summary: styleSummary(profile) };
}
