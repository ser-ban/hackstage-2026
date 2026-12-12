// Fixture behaviour of the two brief endpoints, until the plain-code matcher replaces it
// (prompts/lead-00-skeleton-server.md). No model call.
import type {
  Coverage,
  CreatorCard,
  ParsedBrief,
  ParseResponse,
  RosterItem,
  Shortlist,
} from "../../shared/contracts";
import { deliverableFor } from "../../shared/pricing";
import type { Dataset, LoadedProfile } from "../store/dataset";

export const FIXTURE_PARSE_DELAY_MS = 1_200;
export const FIXTURE_SHORTLIST_DELAY_MS = 2_500;
const FIXTURE_HEROES = ["tiktok:tavo", "tiktok:ada.solc"];
const MAX_CANDIDATES = 40;
const MAX_ROSTER_ITEMS = 8;

/** The ParsedBrief example of docs/04-contracts.md section 3. */
export const FIXTURE_BRIEF: ParsedBrief = {
  kind: "brief",
  lang: "en",
  title: "ZMEU Energy summer launch",
  summary:
    "Launch of a sugar-free energy drink for students and young gym-goers; TikTok first, Bucharest and Cluj.",
  product: "sugar-free energy drink",
  niches: ["music", "fitness"],
  platforms: ["tiktok"],
  platformStrict: false,
  cities: ["Bucharest", "Cluj"],
  audience: "18-24",
  budgetCents: 1200000,
  creatorCount: 2,
  tiers: [],
  talent: "any",
  keywords: ["energie", "sala", "antrenament", "festival", "studenti"],
  outOfScope: null,
};

function fixtureCoverage(dataset: Dataset, brief: ParsedBrief): Coverage {
  const none = brief.kind === "not_a_brief" || brief.outOfScope !== null;
  return {
    level: none ? "none" : "good",
    strictMatches: none ? 0 : 40,
    considered: 40,
    rosterSize: dataset.roster.length,
    indexSize: 0,
    relaxed: [],
    message: none ? "No close match for this brief in the example roster." : "",
  };
}

export function fixtureParse(dataset: Dataset, startedAt: number): ParseResponse {
  const heroes = FIXTURE_HEROES.map((id) => dataset.byId.get(id)).filter(
    (profile): profile is LoadedProfile => profile !== undefined && profile.card.lane === "roster",
  );
  const others = dataset.roster.filter((profile) => !FIXTURE_HEROES.includes(profile.card.id));
  const candidates: CreatorCard[] = [...heroes, ...others].slice(0, MAX_CANDIDATES).map((profile) => profile.card);
  return {
    brief: FIXTURE_BRIEF,
    coverage: fixtureCoverage(dataset, FIXTURE_BRIEF),
    candidates,
    source: "fallback",
    provider: null,
    cached: false,
    tookMs: Math.max(0, Date.now() - startedAt),
  };
}

const PLATFORM_NAME = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" } as const;

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "<Primary niche> <kind> on <platform><, based in city>; matches <constraints>." in `ro` or `en`. */
export function templateReason(card: CreatorCard, brief: ParsedBrief): string {
  const niche = card.niches[0];
  const platform = PLATFORM_NAME[card.platform];
  const nicheFits = brief.niches.some((slug) => card.niches.includes(slug));
  const platformFits = brief.platforms.includes(card.platform);
  let reason: string;
  if (brief.lang === "ro") {
    const kind = card.kind === "artist" ? "Artist" : "Creator";
    const matches = [nicheFits ? "nișa" : null, platformFits ? "platforma" : null].filter(Boolean).join(" și ");
    reason = `${kind} de ${niche} pe ${platform}${card.city ? `, din ${card.city}` : ""}; ${
      matches ? `se potrivește cu ${matches} din brief` : "cel mai apropiat profil disponibil"
    }.`;
  } else {
    const matches = [nicheFits ? "niche" : null, platformFits ? "platform" : null].filter(Boolean).join(" and ");
    reason = `${capitalize(niche)} ${card.kind} on ${platform}${card.city ? `, based in ${card.city}` : ""}; ${
      matches ? `matches the brief's ${matches}` : "the closest available profile"
    }.`;
  }
  return reason.length > 180 ? `${reason.slice(0, 179)}…` : reason;
}

export function fixtureShortlist(
  dataset: Dataset,
  brief: ParsedBrief,
  candidateIds: string[],
  startedAt: number,
): Shortlist {
  const coverage = fixtureCoverage(dataset, brief);
  const seen = new Set<string>();
  const picked: LoadedProfile[] = [];
  for (const id of candidateIds) {
    const profile = dataset.byId.get(id);
    // Unknown ids are dropped silently. The fixture lists roster profiles only.
    if (!profile || profile.unit === null || seen.has(id)) continue;
    seen.add(id);
    picked.push(profile);
    if (picked.length === MAX_ROSTER_ITEMS) break;
  }

  let budgetLeft = brief.budgetCents;
  let picks = 0;
  const roster: RosterItem[] = picked.map((profile, i) => {
    const unit = profile.unit!;
    let inBudgetPick = false;
    if (budgetLeft !== null && unit.anchorCents <= budgetLeft && (brief.creatorCount === null || picks < brief.creatorCount)) {
      inBudgetPick = true;
      budgetLeft -= unit.anchorCents;
      picks += 1;
    }
    return {
      rank: i + 1,
      creator: { ...profile.card, lane: "roster" },
      // No relaxation and no caveat in the fixture: strong, unless coverage is none.
      fitLevel: coverage.level === "none" ? "loose" : "strong",
      reason: templateReason(profile.card, brief),
      reasonSource: "template",
      evidence: [{ kind: "niche", label: profile.card.niches[0] }],
      caveat: null,
      deliverable: deliverableFor(profile.card.platform, 1),
      estimate: unit.estimate,
      anchorCents: unit.anchorCents,
      anchorKind: unit.anchorKind,
      inBudgetPick,
    };
  });

  return {
    roster,
    index: [],
    coverage,
    source: "fallback",
    provider: null,
    tookMs: Math.max(0, Date.now() - startedAt),
    cached: false,
  };
}
