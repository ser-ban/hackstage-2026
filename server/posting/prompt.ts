// The model call behind "When to post": the prompt, the strict JSON schema and its zod twin.
// The model is told what it does not have (audience data) and is asked to reason only from what
// it is given, and to say which part of the input led to each window. POSTING_PROMPT_VERSION
// changes whenever a text here changes: it invalidates the saved samples.
import { z } from "zod";
import { POSTING_DAYS } from "../../shared/contracts";
import { deliverableLabel } from "../../shared/format";
import type { ModelRequest } from "../ai/types";
import type { PostingInput } from "./input";

export const POSTING_PROMPT_VERSION = "2026-12-13.p3";
export const POSTING_TIMEOUT_MS = 8_000;
const MAX_OUTPUT_TOKENS = 500;

export const POSTING_SCHEMA_NAME = "posting_times";

/** Strict form: every property required, no extra properties. */
export const POSTING_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["windows"],
  properties: {
    windows: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "from", "to", "why"],
        properties: {
          day: { type: "string", enum: [...POSTING_DAYS] },
          from: { type: "string" },
          to: { type: "string" },
          why: { type: "string" },
        },
      },
    },
  },
};

/** Loose on purpose: the guards judge each window on its own. */
export const PostingOutputSchema = z.object({ windows: z.array(z.record(z.unknown())) });

const PLATFORM_NAME = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" } as const;
const LANGUAGE = { ro: "Romanian, with diacritics", en: "English" } as const;

const SYSTEM = `You suggest when a creator should post one piece of sponsored content.

What you have: the platform, the kind of content, what the creator's profile says (niches, city, bio, recent captions) and the brand's brief, which says who the brand wants to reach.
What you do not have: any audience data. No activity by hour, no past results, no measurements. Do not write as if you had them.

How to think: picture one person the brief wants to reach, and their week. When are they free to watch on this platform. Then look at what the creator's own bio and captions say about the creator's day, and prefer a time when this post would sit naturally next to what they already post.

Return exactly 3 windows of one week.
- day: mon, tue, wed, thu, fri, sat or sun. Use three different days.
- from and to: local time in Romania, 24-hour HH:MM, minutes 00 or 30. A window is two hours long and ends before midnight.
- why: one sentence, at most 110 characters, in the language asked for. It has two halves: a fact taken from the input (the audience the brief names, a niche, the city, something a caption says about the creator's day), then why that fact points to this day and this hour. A reason that would fit any hour is not a reason.

Rules for "why":
- It is a reason, not a measurement. Never mention data, statistics, studies, analytics, an algorithm, peak hours, percentages or "most active".
- You do not know what the audience does. When the sentence says when the audience, or any group of people (students, women 22-35, followers), is free or what it does, say it as likely and never as a fact: "can", "may", "usually", "often" in English; "poate", "pot", "de obicei", "probabil" in Romanian. "Students can watch after classes", never "Students watch after classes".
- Plain words a creator would use when planning a week. No exclamation mark, no question mark, no emoji, no hashtag.
- Each window has its own reason, built on a different fact.
- Write about the creator and the audience in the third person. Never "I", "my", "we", "you" or "your". Words copied from a caption go inside quotation marks.
- Do not name the brand or its product. Do not promise a result. Do not say "the bio" or "the caption": say what it says.
- End the sentence with a period.`;

export function postingRequest(input: PostingInput): ModelRequest {
  const lines = [
    `Language for "why": ${LANGUAGE[input.lang]}.`,
    `Platform: ${PLATFORM_NAME[input.platform]}.`,
    `Content: ${deliverableLabel(input.deliverable.type, input.deliverable.qty)}.`,
    `Creator: ${input.profile.name}, ${input.profile.kind}. Niches: ${input.profile.niches.join(", ") || "none given"}. City: ${input.profile.city ?? "not given"}.`,
    input.profile.bio ? `Bio: ${input.profile.bio}` : null,
    input.profile.captions.length > 0 ? `Recent captions:\n${input.profile.captions.map((caption) => `- ${caption}`).join("\n")}` : null,
    `Brand: ${input.brandName}.`,
    `Brief: ${input.brief.text}`,
  ];
  return {
    task: "posting_times",
    system: SYSTEM,
    user: lines.filter((line): line is string => line !== null).join("\n"),
    schemaName: POSTING_SCHEMA_NAME,
    jsonSchema: POSTING_JSON_SCHEMA,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    timeoutMs: POSTING_TIMEOUT_MS,
  };
}
