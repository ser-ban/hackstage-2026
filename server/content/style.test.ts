import { describe, expect, it } from "vitest";
import { captionPreset, captionStyleFor, styleProfile, styleSummary } from "./style";

// Made-up captions, one set per branch of the rules.
const PLAIN = ["Rehearsal for the festival season, the new set is ready", "Backstage in Cluj, the hall is full", "New song out on Friday"];
const SHOUTED = ["NEW DROP FRIDAY", "TICKETS ARE LIVE", "SEE YOU IN CLUJ #tour"];
const EXCITED = ["We are back in the studio!", "Guess who is opening on Saturday!", "Soundcheck done"];
const LOWER = ["slow morning, first coffee", "packing for three days away", "rain on the window again"];
const LOWER_LONG = ["today i walked all the way across the old town with a camera and no plan at all, just looking", "a long quiet evening spent sorting two years of film scans into folders while the tea went cold", "notes from a week away"];
const EMOJI_SOME = ["Leg day done 💪", "What I eat on an exam day", "Gym at six, empty room", "Three days of festival in one bag"];
const EMOJI_OFTEN = ["Leg day done 💪", "Coffee first ☕", "Gym at six 🏋️"];

describe("styleProfile", () => {
  it("reads sentence case, no emoji and short lines from plain captions", () => {
    expect(styleProfile("Trap artist from Bucharest. New songs every month.", PLAIN)).toEqual({
      emoji: "none",
      casing: "sentence",
      avgWords: 7.3,
      exclamations: false,
      hashtags: false,
    });
  });

  it("reads capitals when most captions are in capitals, and ignores a hashtag for casing and length", () => {
    const profile = styleProfile("Band from Cluj.", SHOUTED);
    expect(profile.casing).toBe("capitals");
    expect(profile.hashtags).toBe(true);
    // "SEE YOU IN CLUJ #tour" counts four words.
    expect(profile.avgWords).toBe(3.3);
  });

  it("reads lowercase only when a line has no capital at all", () => {
    expect(styleProfile("", LOWER).casing).toBe("lowercase");
    expect(styleProfile("", ["slow morning", "Packing for three days", "Rain again"]).casing).toBe("sentence");
  });

  it("counts emoji as none, some (under half of the lines) or often (half or more)", () => {
    expect(styleProfile("Short workouts before class.", PLAIN).emoji).toBe("none");
    expect(styleProfile("Short workouts before class.", EMOJI_SOME).emoji).toBe("some");
    expect(styleProfile("Short workouts before class.", EMOJI_OFTEN).emoji).toBe("often");
    // An emoji in the bio alone is still "some".
    expect(styleProfile("Short workouts 💪 before class.", PLAIN).emoji).toBe("some");
  });

  it("flags exclamation marks from a third of the lines", () => {
    expect(styleProfile("", EXCITED).exclamations).toBe(true);
    expect(styleProfile("A calm bio. Another calm sentence.", ["One loud line!", "A calm one", "A calm one", "A calm one"]).exclamations).toBe(false);
  });

  it("does not count emoji or a dash as words", () => {
    expect(styleProfile("", ["Leg day done 💪", "Coffee - first ☕"]).avgWords).toBe(2.5);
  });

  it("falls back to the bio when there is no caption, and to a neutral profile when there is nothing", () => {
    expect(styleProfile("quiet bio in lowercase", []).casing).toBe("lowercase");
    expect(styleProfile("", [])).toEqual({ emoji: "none", casing: "sentence", avgWords: 0, exclamations: false, hashtags: false });
  });
});

describe("captionPreset", () => {
  it("capitals lean to bold", () => {
    expect(captionPreset(styleProfile("", SHOUTED))).toBe("bold");
  });

  it("exclamation marks lean to bold", () => {
    expect(captionPreset(styleProfile("", EXCITED))).toBe("bold");
  });

  it("lowercase and short lines lean to minimal", () => {
    expect(captionPreset(styleProfile("", LOWER))).toBe("minimal");
  });

  it("lowercase with long lines is not minimal", () => {
    expect(captionPreset(styleProfile("", LOWER_LONG))).toBe("clean");
  });

  it("emoji in some or most lines lean to label", () => {
    expect(captionPreset(styleProfile("Short workouts before class.", EMOJI_SOME))).toBe("label");
    expect(captionPreset(styleProfile("Short workouts before class.", EMOJI_OFTEN))).toBe("label");
  });

  it("bold wins over label, and minimal wins over label", () => {
    expect(captionPreset(styleProfile("", ["LEG DAY 💪", "COFFEE FIRST ☕"]))).toBe("bold");
    expect(captionPreset(styleProfile("", ["leg day 💪", "coffee first ☕"]))).toBe("minimal");
  });

  it("everything else is clean", () => {
    expect(captionPreset(styleProfile("Trap artist from Bucharest.", PLAIN))).toBe("clean");
  });
});

describe("styleSummary and captionStyleFor", () => {
  it("says what was matched in one line", () => {
    expect(styleSummary(styleProfile("Trap artist from Bucharest.", PLAIN))).toBe("no emoji, sentence case, short lines");
    expect(styleSummary(styleProfile("", SHOUTED))).toBe("no emoji, capitals, short lines, hashtags");
    expect(styleSummary(styleProfile("", EXCITED))).toBe("no emoji, sentence case, short lines, exclamation marks");
    expect(styleSummary(styleProfile("", LOWER_LONG))).toBe("no emoji, lowercase, long lines");
    expect(styleSummary(styleProfile("", ["a slow morning with the first coffee and a book by the window"]))).toBe("no emoji, lowercase, mid-length lines");
    expect(styleSummary(styleProfile("", EMOJI_OFTEN))).toBe("emoji in most posts, sentence case, short lines");
  });

  it("carries the emoji policy with the preset: a creator who writes without emoji gets none", () => {
    expect(captionStyleFor("Trap artist from Bucharest.", PLAIN)).toEqual({ preset: "clean", emoji: "none", summary: "no emoji, sentence case, short lines" });
    expect(captionStyleFor("Short workouts before class.", EMOJI_SOME)).toMatchObject({ preset: "label", emoji: "some" });
  });
});
