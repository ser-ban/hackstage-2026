// Guards: plain code run on every result of model call 2 (docs/05-ai-pipeline.md section 7).
// The names are those of the table. The Data and Fit level guards live in Matcher.assemble, which
// re-reads every displayed field from the loaded data and sets `fitLevel` by code.
import type { Evidence, ParsedBrief } from "../../shared/contracts";
import { compactFollowers } from "../../shared/format";
import { applyMix, type Pick, type Verdict } from "../match/matcher";
import type { EvidenceRef, ModelPick, RerankOutput } from "./schemas";
import { ALIASES } from "./schemas";

const MONEY = /€|\b(?:eur|euro|euros|euroi|lei|leu|ron)\b/i;
const LINK_OR_HANDLE = /https?:\/\/|www\.|@/i;
const REASON_MAX = 180;
const CAVEAT_MAX = 120;
/** Fewer valid roster picks than this: the list is filled from the naive order. */
const ROSTER_MIN = 3;
const ROSTER_FILL_TO = 4;

export interface GuardInput {
  output: RerankOutput;
  /** The candidates in the order they were sent: alias c01 is sent[0]. */
  sent: Verdict[];
  /** The line each candidate was sent as, by alias index. */
  lines: string[];
  brief: ParsedBrief;
  sizes: { roster: number; index: number };
}

function cutAtWord(text: string, max: number): string | null {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const at = clean.lastIndexOf(" ", max - 1);
  if (at < max / 2) return null;
  return `${clean.slice(0, at).replace(/[\s,;:.]+$/, "")}…`;
}

/** Number guard: every digit sequence must occur on the candidate's line or in the brief. */
export function numbersAreKnown(text: string, line: string, briefText: string): boolean {
  const known = `${line} ${briefText}`;
  return (text.match(/\d+/g) ?? []).every((digits) => new RegExp(`(?<!\\d)${digits}(?!\\d)`).test(known));
}

/** Money guard: no currency word or sign. */
export function mentionsMoney(text: string): boolean {
  return MONEY.test(text);
}

/** Evidence render guard: chips are built by the server from the cited fields, never from model text. */
export function renderEvidence(refs: EvidenceRef[], v: Verdict): Evidence[] {
  const { card, row } = v.entry.profile;
  const chips: Evidence[] = [];
  const add = (chip: Evidence | null) => {
    if (chip && !chips.some((c) => c.kind === chip.kind && c.label === chip.label)) chips.push(chip);
  };
  const render = (ref: EvidenceRef): Evidence | null => {
    if (ref === "cap1" || ref === "cap2" || ref === "cap3") {
      const caption = row.recentCaptions[Number(ref.slice(3)) - 1];
      return caption ? { kind: "caption", label: `"${caption}"` } : null;
    }
    if (ref === "bio") {
      const fragment = row.bio ? cutAtWord(row.bio, 60) ?? row.bio.slice(0, 60) : null;
      return fragment ? { kind: "bio", label: `"${fragment}"` } : null;
    }
    if (ref === "city") return card.city ? { kind: "city", label: card.city } : null;
    if (ref === "niche") return { kind: "niche", label: v.matched.niche ?? card.niches[0] };
    if (ref === "engagement") return { kind: "engagement", label: `${card.engagementPct}% engagement` };
    return { kind: "reach", label: `${compactFollowers(card.followers)} followers` };
  };
  for (const ref of refs) add(render(ref));
  // A cited field that is empty is skipped; if none remain, niche then reach.
  if (chips.length === 0) add(render("niche"));
  if (chips.length === 0) add(render("reach"));
  return chips.slice(0, 3);
}

/** Number, Money and Length guards for one pick. Null means: use the template instead. */
export function guardWords(pick: ModelPick, line: string, briefText: string): { reason: string; caveat: string | null } | null {
  const reason = cutAtWord(pick.reason, REASON_MAX);
  if (!reason) return null;
  const rawCaveat = pick.caveat && pick.caveat.trim() !== "" ? cutAtWord(pick.caveat, CAVEAT_MAX) : null;
  if (pick.caveat && pick.caveat.trim() !== "" && rawCaveat === null) return null;
  const both = `${reason} ${rawCaveat ?? ""}`;
  if (mentionsMoney(both) || LINK_OR_HANDLE.test(both) || !numbersAreKnown(both, line, briefText)) return null;
  return { reason, caveat: rawCaveat };
}

/** Runs every guard and returns the picks per lane, ready for Matcher.assemble. */
export function applyGuards(input: GuardInput): { roster: Pick[]; index: Pick[]; replaced: number; dropped: number } {
  const { output, sent, lines, brief, sizes } = input;
  const briefText = JSON.stringify(brief);
  const seen = new Set<number>();
  const roster: Pick[] = [];
  const index: Pick[] = [];
  let replaced = 0;
  let dropped = 0;

  // The model's two arrays are read in order; the lane of an item is the lane of its data.
  for (const pick of [...output.roster, ...output.index]) {
    // Id guard: an alias beyond the number sent, or a duplicate, is invalid.
    const at = ALIASES.indexOf(pick.id);
    if (at < 0 || at >= sent.length || seen.has(at)) {
      dropped += 1;
      continue;
    }
    seen.add(at);
    const v = sent[at];
    const words = guardWords(pick, lines[at] ?? "", briefText);
    if (!words) replaced += 1;
    const item: Pick = words ? { v, ai: { ...words, evidence: renderEvidence(pick.evidence, v) } } : { v };
    // Lane guard.
    (v.entry.profile.card.lane === "roster" ? roster : index).push(item);
  }

  // Count guard.
  let rosterList = roster.slice(0, sizes.roster);
  const rosterSent = sent.filter((v) => v.entry.profile.card.lane === "roster");
  if (rosterList.length < ROSTER_MIN) {
    for (const v of rosterSent) {
      if (rosterList.length >= Math.min(ROSTER_FILL_TO, sizes.roster)) break;
      if (!rosterList.some((pick) => pick.v === v)) rosterList.push({ v });
    }
  }

  // Mix guard: one managed and one independent when the candidates include them.
  const mixed = applyMix(rosterSent, rosterList.map((pick) => pick.v));
  rosterList = mixed.map((v) => rosterList.find((pick) => pick.v === v) ?? { v });

  return { roster: rosterList, index: index.slice(0, sizes.index), replaced, dropped };
}
