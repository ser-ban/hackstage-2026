// The plain-code matcher: strict filter, relaxations, naive score, coverage, candidates, and the
// fallback shortlist with template reasons (docs/05-ai-pipeline.md section 8). No model call.
// It is never removed: it is the fallback tier and the mode every laptop without a key runs in.
import { INDEX_STATUS } from "../../shared/constants";
import type {
  Coverage,
  CreatorCard,
  Evidence,
  FitLevel,
  IndexItem,
  Lane,
  ParsedBrief,
  ParseResponse,
  Platform,
  RosterItem,
  Shortlist,
} from "../../shared/contracts";
import { compactFollowers } from "../../shared/format";
import { deliverableFor } from "../../shared/pricing";
import type { Dataset, LoadedProfile } from "../store/dataset";
import { ADJACENT, NICHE_LABEL_RO, type Niche } from "./dictionary";
import { heuristicParse } from "./parser";
import { norm, sameCity, stem, tokens } from "./text";

export type Relaxation = Coverage["relaxed"][number];
const RELAX_ORDER: Relaxation[] = ["platform", "tier", "budget", "niche"];

export const GOOD_MIN = 6;
export const THIN_MIN = 2;
/** A thin or empty list is filled, one relaxation at a time, until it holds this many. */
export const FILL_TARGET = 12;
/** With every relaxation applied and still fewer than this, the closest profiles of any niche fill in. */
const LAST_RESORT_MIN = 4;
const PLATFORM_SHARE = 0.6;
const QUOTA = { rosterOnly: 40, roster: 16, index: 24 };
const LIST_MAX = { rosterOnly: 8, roster: 6, index: 8 };

// The coverage banner strings of docs/02-product.md (A2, "States"), word for word.
export const COVERAGE_MESSAGES = {
  good: "",
  thin: "Thin coverage for this brief. These are the closest matches, not good ones.",
  none: "Outside what this roster covers. These are the closest profiles by audience.",
  notABrief: "That does not read like a brief. Tell us what you are promoting, to whom, and roughly what you can spend.",
  noCandidates: "No profile fits this brief. Edit the brief and try again.",
} as const;
const MESSAGES = COVERAGE_MESSAGES;

const PLATFORM_NAME: Record<Platform, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };

interface Indexed {
  profile: LoadedProfile;
  /** Normalised words of the bio and the captions. */
  words: string[];
  captionWords: string[][];
  engagementPct: number;
  reachPct: number;
}

/** What the plain filter says about one profile for one brief. */
export interface Verdict {
  entry: Indexed;
  /** False when a hard rule excludes the profile: the talent kind, or a strict platform. */
  eligible: boolean;
  /** The constraints this profile does not meet; empty for a strict match. */
  violations: Relaxation[];
  /** With a niche violation: true when one of its niches is adjacent to a brief niche. */
  adjacent: boolean;
  matched: { niche: Niche | null; platform: boolean; city: boolean; tier: boolean; keywords: string[] };
  score: number;
}

function percentile(values: number[], value: number): number {
  if (values.length <= 1) return 0.5;
  const below = values.filter((v) => v < value).length;
  return below / (values.length - 1);
}

function byNaiveOrder(a: Verdict, b: Verdict): number {
  return (
    a.violations.length - b.violations.length ||
    b.score - a.score ||
    b.entry.profile.card.followers - a.entry.profile.card.followers ||
    a.entry.profile.card.id.localeCompare(b.entry.profile.card.id)
  );
}

export class Matcher {
  private readonly entries = new Map<string, Indexed>();
  private readonly knownCities: string[];

  constructor(private readonly dataset: Dataset) {
    for (const lane of [dataset.roster, dataset.index]) {
      const byNiche = new Map<string, number[]>();
      const byTier = new Map<string, number[]>();
      for (const profile of lane) {
        const niche = profile.card.niches[0];
        byNiche.set(niche, [...(byNiche.get(niche) ?? []), profile.card.engagementPct]);
        byTier.set(profile.card.tier, [...(byTier.get(profile.card.tier) ?? []), profile.card.followers]);
      }
      for (const profile of lane) {
        this.entries.set(profile.card.id, {
          profile,
          words: tokens([profile.row.bio, ...profile.row.recentCaptions].join(" ")),
          captionWords: profile.row.recentCaptions.map((caption) => tokens(caption)),
          engagementPct: percentile(byNiche.get(profile.card.niches[0]) ?? [], profile.card.engagementPct),
          reachPct: percentile(byTier.get(profile.card.tier) ?? [], profile.card.followers),
        });
      }
    }
    this.knownCities = [...new Set([...dataset.roster, ...dataset.index].map((p) => p.card.city).filter((c): c is string => c !== null))];
  }

  /** The heuristic parser, with the cities of the loaded data. */
  parseText(text: string): ParsedBrief {
    return heuristicParse(text, this.knownCities);
  }

  /** The plain filter and the naive score for one profile. */
  judge(entry: Indexed, brief: ParsedBrief): Verdict {
    const { card } = entry.profile;
    const violations: Relaxation[] = [];

    // Niche: primary 1.0, secondary 0.6, adjacent 0.3.
    let nicheScore = 0;
    let matchedNiche: Niche | null = null;
    card.niches.forEach((niche, i) => {
      const value = i === 0 ? 1.0 : 0.6;
      if (brief.niches.includes(niche) && value > nicheScore) {
        nicheScore = value;
        matchedNiche = niche;
      }
    });
    let adjacent = false;
    if (matchedNiche === null) {
      adjacent = brief.niches.some((wanted) => card.niches.some((own) => ADJACENT[wanted].includes(own)));
      if (adjacent) nicheScore = 0.3;
      violations.push("niche");
    }

    const platformAt = brief.platforms.indexOf(card.platform);
    const platformOk = brief.platforms.length === 0 || platformAt >= 0;
    if (!platformOk) violations.unshift("platform");
    const tierOk = brief.tiers.length === 0 || brief.tiers.includes(card.tier);
    if (!tierOk) violations.push("tier");
    const unit = entry.profile.unit;
    if (brief.budgetCents !== null && unit !== null && unit.anchorCents > brief.budgetCents) violations.push("budget");

    const talentOk =
      brief.talent === "any" || (brief.talent === "artists" ? card.kind === "artist" : card.kind === "creator");
    const eligible = talentOk && !(brief.platformStrict && !platformOk);

    const city = card.city !== null && brief.cities.some((wanted) => sameCity(wanted, card.city as string));
    const keywords = brief.keywords.filter((keyword) => {
      const root = stem(norm(keyword));
      return root.length >= 3 && entry.words.some((word) => word.startsWith(root));
    });

    const platformScore = platformAt < 0 ? 0 : platformAt === 0 ? 1 : 0.7;
    const score =
      3.0 * nicheScore +
      1.5 * platformScore +
      1.0 * (city ? 1 : 0) +
      1.0 * (Math.min(3, keywords.length) / 3) +
      0.5 * entry.engagementPct +
      0.5 * entry.reachPct;

    violations.sort((a, b) => RELAX_ORDER.indexOf(a) - RELAX_ORDER.indexOf(b));
    return {
      entry,
      eligible,
      violations,
      adjacent,
      matched: { niche: matchedNiche, platform: brief.platforms.length > 0 && platformAt >= 0, city, tier: brief.tiers.length > 0 && tierOk, keywords },
      score,
    };
  }

  /** Strict matches, the relaxations needed to fill the list, the coverage level, the candidates. */
  match(brief: ParsedBrief): { coverage: Coverage; candidates: Verdict[] } {
    const sizes = { rosterSize: this.dataset.roster.length, indexSize: this.dataset.index.length };
    if (brief.kind === "not_a_brief") {
      return {
        coverage: { level: "none", strictMatches: 0, considered: 0, ...sizes, relaxed: [], message: MESSAGES.notABrief },
        candidates: [],
      };
    }

    const verdicts = [...this.entries.values()].map((entry) => this.judge(entry, brief)).filter((v) => v.eligible);
    const strict = verdicts.filter((v) => v.violations.length === 0);
    const level: Coverage["level"] =
      brief.outOfScope !== null || strict.length < THIN_MIN ? "none" : strict.length < GOOD_MIN ? "thin" : "good";

    // Fill a short list by relaxing one constraint at a time, in the fixed order.
    let pool = strict;
    if (strict.length < GOOD_MIN) {
      const allowed = new Set<Relaxation>();
      for (const step of RELAX_ORDER) {
        if (pool.length >= FILL_TARGET) break;
        if (step === "platform" && (brief.platformStrict || brief.platforms.length === 0)) continue;
        if (step === "tier" && brief.tiers.length === 0) continue;
        if (step === "budget" && brief.budgetCents === null) continue;
        allowed.add(step);
        pool = verdicts.filter(
          (v) => v.violations.every((x) => allowed.has(x)) && (!v.violations.includes("niche") || v.adjacent),
        );
      }
      if (pool.length < LAST_RESORT_MIN) {
        // Nothing adjacent either: the closest profiles of any niche, by score.
        pool = verdicts.filter((v) => v.violations.every((x) => allowed.has(x) || x === "niche"));
      }
    }

    const hasIndex = this.dataset.index.length > 0;
    const pick = (lane: Lane, quota: number): Verdict[] => {
      const cap = Math.ceil(quota * PLATFORM_SHARE);
      const perPlatform: Record<string, number> = {};
      const out: Verdict[] = [];
      for (const v of pool.filter((x) => x.entry.profile.card.lane === lane).sort(byNaiveOrder)) {
        const platform = v.entry.profile.card.platform;
        if (!brief.platformStrict && (perPlatform[platform] ?? 0) >= cap) continue;
        perPlatform[platform] = (perPlatform[platform] ?? 0) + 1;
        out.push(v);
        if (out.length === quota) break;
      }
      return out;
    };
    const candidates = hasIndex ? [...pick("roster", QUOTA.roster), ...pick("index", QUOTA.index)] : pick("roster", QUOTA.rosterOnly);

    // Name only the relaxations that the candidates really went through.
    return {
      coverage: {
        level,
        strictMatches: strict.length,
        considered: candidates.length,
        ...sizes,
        relaxed: RELAX_ORDER.filter((step) => candidates.some((v) => v.violations.includes(step))),
        message: candidates.length === 0 ? MESSAGES.noCandidates : MESSAGES[level],
      },
      candidates,
    };
  }

  /** Response of POST /api/briefs/parse in the plain-code tier. */
  parse(text: string, startedAt: number): ParseResponse {
    const brief = this.parseText(text);
    const { coverage, candidates } = this.match(brief);
    return {
      brief,
      coverage,
      candidates: candidates.map((v) => v.entry.profile.card),
      source: "fallback",
      provider: null,
      cached: false,
      tookMs: Math.max(0, Date.now() - startedAt),
    };
  }

  /** Verdicts for exactly the given ids, in naive order per lane; unknown ids are dropped. */
  judgeCandidates(brief: ParsedBrief, candidateIds: string[]): { roster: Verdict[]; index: Verdict[] } {
    const seen = new Set<string>();
    const found: Verdict[] = [];
    for (const id of candidateIds) {
      const entry = this.entries.get(id);
      if (!entry || seen.has(id)) continue;
      seen.add(id);
      found.push(this.judge(entry, brief));
    }
    const lane = (name: Lane) => found.filter((v) => v.entry.profile.card.lane === name).sort(byNaiveOrder);
    return { roster: lane("roster"), index: lane("index") };
  }

  /** Coverage for a shortlist request: recomputed for the brief; `considered` is what was compared. */
  coverageFor(brief: ParsedBrief, considered: number): Coverage {
    return { ...this.match(brief).coverage, considered };
  }

  /** How many items each lane of a shortlist may hold. */
  listSizes(): { roster: number; index: number } {
    const hasIndex = this.dataset.index.length > 0;
    return { roster: hasIndex ? LIST_MAX.roster : LIST_MAX.rosterOnly, index: hasIndex ? LIST_MAX.index : 0 };
  }

  /** Response of POST /api/shortlists in the plain-code tier: naive order, template reasons. */
  shortlist(brief: ParsedBrief, candidateIds: string[], startedAt: number): Shortlist {
    const { roster, index } = this.judgeCandidates(brief, candidateIds);
    const coverage = this.coverageFor(brief, roster.length + index.length);
    const sizes = this.listSizes();
    const picks = brief.kind === "not_a_brief"
      ? { roster: [], index: [] }
      : { roster: applyMix(roster, roster.slice(0, sizes.roster)).map((v) => ({ v })), index: index.slice(0, sizes.index).map((v) => ({ v })) };
    return this.assemble(brief, coverage, picks, { source: "fallback", provider: null, startedAt });
  }

  /**
   * Builds the Shortlist from ranked picks. Name, handle, followers, city, manager, estimate and
   * anchor are always read from the loaded data; the fit level is always set here, by code.
   * A pick without model words gets the template reason, evidence and caveat.
   */
  assemble(
    brief: ParsedBrief,
    coverage: Coverage,
    picks: { roster: Pick[]; index: Pick[] },
    meta: { source: Shortlist["source"]; provider: Shortlist["provider"]; startedAt: number },
  ): Shortlist {
    const words = (pick: Pick) => {
      const template = templateCaveat(pick.v, brief, coverage);
      const caveat = pick.ai ? (pick.ai.caveat ?? template) : template;
      return {
        fitLevel: capFitLevel(fitLevelOf(coverage.level, pick.v.violations.length, caveat), pick.v, brief),
        reason: pick.ai ? pick.ai.reason : templateReason(pick.v, brief),
        reasonSource: pick.ai ? ("ai" as const) : ("template" as const),
        evidence: pick.ai && pick.ai.evidence.length > 0 ? pick.ai.evidence.slice(0, 3) : templateEvidence(pick.v),
        caveat,
      };
    };

    let budgetLeft = brief.budgetCents;
    let chosen = 0;
    const roster: RosterItem[] = picks.roster
      .filter((pick) => pick.v.entry.profile.unit !== null)
      .map((pick, i) => {
        const { card } = pick.v.entry.profile;
        const unit = pick.v.entry.profile.unit!;
        let inBudgetPick = false;
        if (budgetLeft !== null && unit.anchorCents <= budgetLeft && (brief.creatorCount === null || chosen < brief.creatorCount)) {
          inBudgetPick = true;
          budgetLeft -= unit.anchorCents;
          chosen += 1;
        }
        return {
          rank: i + 1,
          creator: { ...card, lane: "roster" as const },
          ...words(pick),
          deliverable: deliverableFor(card.platform, 1),
          estimate: unit.estimate,
          anchorCents: unit.anchorCents,
          anchorKind: unit.anchorKind,
          inBudgetPick,
        };
      });
    const index: IndexItem[] = picks.index
      .filter((pick) => pick.v.entry.profile.unit === null)
      .map((pick, i) => ({
        rank: i + 1,
        creator: { ...pick.v.entry.profile.card, lane: "index" as const, manager: null },
        ...words(pick),
        status: INDEX_STATUS,
      }));

    return {
      roster,
      index,
      coverage,
      source: meta.source,
      provider: meta.provider,
      tookMs: Math.max(0, Date.now() - meta.startedAt),
      cached: false,
    };
  }
}

/** One ranked item: the filter's verdict and, when the model wrote them, its words after the guards. */
export interface Pick {
  v: Verdict;
  ai?: { reason: string; evidence: Evidence[]; caveat: string | null };
}

/** The fit level rule of docs/04-contracts.md section 4; the same in the AI tier and the fallback tier. */
export function fitLevelOf(level: Coverage["level"], relaxations: number, caveat: string | null): FitLevel {
  if (level === "none" || relaxations >= 2) return "loose";
  // Under thin coverage the banner says "the closest matches, not good ones": no item is strong.
  if (level === "thin" || relaxations === 1 || caveat !== null) return "partial";
  return "strong";
}

/** Does the profile's own text speak of the audience the brief names ("18-24", "studenți")? */
export function audienceMatches(v: Verdict, brief: ParsedBrief): boolean {
  if (brief.audience === null) return false;
  const wanted = tokens(brief.audience);
  // An age range counts when the profile names the same numbers; a word when the profile has it.
  const numbers = wanted.filter((token) => /^\d+$/.test(token));
  if (numbers.length > 0 && numbers.every((number) => v.entry.words.includes(number))) return true;
  return wanted.some((token) => {
    const root = stem(token);
    return !/^\d+$/.test(token) && root.length >= 4 && v.entry.words.some((word) => word.startsWith(root));
  });
}

/**
 * Caps on the fit level that a person reading the card would agree with, applied by code after
 * the rule above and after the model, in both tiers. A level that is always "strong" tells the
 * brand nothing.
 * - The brief names cities and the profile is in none of them: at most `partial`.
 * - The brief names platforms and the profile's platform is none of them: at most `partial`.
 * - The brief names niches and the profile has none of them, and its own text does not speak of
 *   the brief's audience either: `loose`.
 * The reason and the caveat stay as they were written.
 */
export function capFitLevel(level: FitLevel, v: Verdict, brief: ParsedBrief): FitLevel {
  if (brief.niches.length > 0 && v.matched.niche === null && !audienceMatches(v, brief)) return "loose";
  const offCity = brief.cities.length > 0 && !v.matched.city;
  const offPlatform = brief.platforms.length > 0 && !brief.platforms.includes(v.entry.profile.card.platform);
  return level === "strong" && (offCity || offPlatform) ? "partial" : level;
}

/**
 * The roster list rule: when the candidates include a managed profile and the list has none, the
 * best-scored managed candidate replaces the last item; the same for an independent.
 */
export function applyMix(candidates: Verdict[], list: Verdict[]): Verdict[] {
  const out = [...list];
  const managed = (v: Verdict) => v.entry.profile.card.manager !== null;
  for (const want of [true, false]) {
    // A list of one cannot hold both kinds.
    if (out.length < 2 || out.some((v) => managed(v) === want)) continue;
    const best = candidates.find((v) => managed(v) === want);
    if (best) out[out.length - 1] = best;
  }
  return out;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinWords(items: string[], and: string): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cutAt = text.lastIndexOf(" ", max - 1);
  return `${text.slice(0, cutAt > max / 2 ? cutAt : max - 1).replace(/[\s,;.]+$/, "")}…`;
}

/** "<Primary niche> <kind> on <platform><, based in city>; matches <constraints>." in `ro` or `en`. */
export function templateReason(v: Verdict, brief: ParsedBrief): string {
  const card: CreatorCard = v.entry.profile.card;
  const platform = PLATFORM_NAME[card.platform];
  const { matched } = v;
  if (brief.lang === "ro") {
    const kind = card.kind === "artist" ? "Artist" : "Creator";
    const fits = [
      matched.niche ? "nișa" : null,
      matched.platform ? "platforma" : null,
      matched.city ? "orașul" : null,
      matched.tier ? "mărimea" : null,
    ].filter((x): x is string => x !== null);
    const tail = fits.length > 0 ? `se potrivește cu ${joinWords(fits, "și")} din brief` : "cel mai apropiat profil disponibil";
    return clip(`${kind} de ${NICHE_LABEL_RO[card.niches[0]]} pe ${platform}${card.city ? `, din ${card.city}` : ""}; ${tail}.`, 180);
  }
  const fits = [
    matched.niche ? "niche" : null,
    matched.platform ? "platform" : null,
    matched.city ? "city" : null,
    matched.tier ? "size" : null,
  ].filter((x): x is string => x !== null);
  const tail = fits.length > 0 ? `matches the brief's ${joinWords(fits, "and")}` : "the closest available profile";
  return clip(`${capitalize(card.niches[0])} ${card.kind} on ${platform}${card.city ? `, based in ${card.city}` : ""}; ${tail}.`, 180);
}

/** What does not fit, or null. No amount of money is ever named. */
export function templateCaveat(v: Verdict, brief: ParsedBrief, coverage: Coverage): string | null {
  const card = v.entry.profile.card;
  const ro = brief.lang === "ro";
  const parts: string[] = [];
  for (const x of v.violations) {
    if (x === "platform") {
      const wanted = brief.platforms.map((p) => PLATFORM_NAME[p]).join(ro ? " sau " : " or ");
      parts.push(ro ? `pe ${PLATFORM_NAME[card.platform]}, nu pe ${wanted}` : `on ${PLATFORM_NAME[card.platform]}, not ${wanted}`);
    } else if (x === "tier") {
      parts.push(ro ? `profil ${card.tier}, în afara mărimii cerute` : `${card.tier} profile, outside the size asked for`);
    } else if (x === "budget") {
      parts.push(ro ? "tariful de pornire depășește bugetul din brief" : "starting rate is above what the brief allows");
    } else if (brief.niches.length > 0) {
      parts.push(ro ? `nișă ${v.adjacent ? "apropiată" : "diferită"}: ${NICHE_LABEL_RO[card.niches[0]]}` : `${v.adjacent ? "adjacent" : "different"} niche: ${card.niches[0]}`);
    }
  }
  if (parts.length === 0 && coverage.level === "none") {
    parts.push(
      brief.outOfScope === "outside_romania"
        ? ro ? "profil din România; brieful cere altă țară" : "based in Romania; the brief asks for another country"
        : ro ? "cel mai apropiat profil, nu o potrivire directă" : "closest available profile, not a direct match",
    );
  }
  if (parts.length === 0) return null;
  return clip(`${capitalize(parts.join("; "))}.`, 120);
}

/** 1 to 3 chips rendered from dataset fields, original text with diacritics. */
export function templateEvidence(v: Verdict): Evidence[] {
  const { card, row } = v.entry.profile;
  const chips: Evidence[] = [];
  const roots = v.matched.keywords.map((keyword) => stem(norm(keyword)));
  const captionAt = v.entry.captionWords.findIndex((words) => roots.some((root) => words.some((word) => word.startsWith(root))));
  if (captionAt >= 0) chips.push({ kind: "caption", label: `"${row.recentCaptions[captionAt]}"` });
  if (v.matched.city && card.city) chips.push({ kind: "city", label: card.city });
  chips.push({ kind: "niche", label: v.matched.niche ?? card.niches[0] });
  if (chips.length < 2) chips.push({ kind: "reach", label: `${compactFollowers(card.followers)} followers` });
  return chips.slice(0, 3);
}
