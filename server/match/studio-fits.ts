// Song studio: which of a manager's own creators fit the mood of a song. Plain code, no model
// call, no money: the answer is a card and one template reason per creator.
import { NICHES } from "../../shared/constants";
import type { CreatorCard, Platform, StudioRosterFits, Tier } from "../../shared/contracts";
import type { Dataset, LoadedProfile } from "../store/dataset";
import { NICHE_TERMS, type Niche } from "./dictionary";
import { padded, termHit, tokens } from "./text";

export const STUDIO_FITS_MAX = 6;

type Weights = Partial<Record<Niche, number>>;

/**
 * Mood and genre words, and the kinds of creator content that usually carry such a song.
 * Terms are normalised (lowercase, no diacritics) and match like the niche dictionary:
 * a word prefix, "word$" for a whole word, a phrase when it has a space.
 */
export const MOOD_TERMS: Array<{ terms: string[]; niches: Weights }> = [
  // There is no dance niche in the taxonomy: movement content lives under fitness and lifestyle.
  { terms: ["latin", "reggaeton", "salsa", "bachata", "afro", "dance", "dans", "club", "party", "petrecere"], niches: { lifestyle: 1, fitness: 0.8, fashion: 0.8, comedy: 0.3 } },
  { terms: ["pop$"], niches: { lifestyle: 1, fashion: 0.8, beauty: 0.6 } },
  { terms: ["summer", "vara$", "veri$", "beach", "plaja", "sun$", "sunny", "soare", "holiday", "vacant", "sea$", "litoral"], niches: { travel: 1, lifestyle: 0.8, fashion: 0.6, food: 0.4 } },
  { terms: ["trap$", "rap$", "hip hop", "drill", "street", "strada"], niches: { fashion: 0.8, gaming: 0.8, comedy: 0.6, sports: 0.5 } },
  { terms: ["rock", "indie", "alternativ", "punk", "metal"], niches: { art: 0.8, photography: 0.6, gaming: 0.5, lifestyle: 0.4 } },
  { terms: ["sad$", "trist", "ballad", "balada", "love", "dragoste", "slow", "acoustic", "acustic", "heartbreak", "despartire", "romantic"], niches: { lifestyle: 1, beauty: 0.6, fashion: 0.5, art: 0.5 } },
  { terms: ["workout", "energy", "energic", "gym", "sala$", "hype", "motivat"], niches: { fitness: 1, sports: 0.8 } },
  { terms: ["chill", "lofi", "lo fi", "cozy", "relax", "calm"], niches: { lifestyle: 0.8, home: 0.6, gaming: 0.6, food: 0.5 } },
  { terms: ["funny", "amuzant", "meme", "glum", "umor"], niches: { comedy: 1 } },
  { terms: ["electronic", "edm$", "techno", "house$"], niches: { gaming: 0.6, fashion: 0.6, lifestyle: 0.6, fitness: 0.5 } },
  { terms: ["winter", "iarna", "christmas", "craciun"], niches: { home: 0.8, food: 0.8, lifestyle: 0.6, parenting: 0.4 } },
];

/** With no recognised word: the content that carries most songs. */
const DEFAULT_WEIGHTS: Weights = { lifestyle: 1, fashion: 0.6, comedy: 0.6 };
/** A song is music: a creator who also covers music always counts a little. */
const MUSIC_WEIGHT = 0.5;

const PLATFORM_SCORE: Record<Platform, number> = { tiktok: 1, instagram: 0.8, youtube: 0.4 };
const PLATFORM_NAME: Record<Platform, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };
const POSITION_WEIGHT = [1, 0.6, 0.4];
const TIER_ORDER: Tier[] = ["macro", "mid", "micro", "nano"];

/** The niche weights a mood line asks for. */
export function moodNiches(mood: string): Map<Niche, number> {
  const words = tokens(mood);
  const flat = padded(mood);
  const weights = new Map<Niche, number>();
  const add = (niche: Niche, value: number) => weights.set(niche, (weights.get(niche) ?? 0) + value);

  for (const entry of MOOD_TERMS) {
    if (!entry.terms.some((term) => termHit(term, words, flat) >= 0)) continue;
    for (const [niche, value] of Object.entries(entry.niches)) add(niche as Niche, value as number);
  }
  // A mood line may also name a niche outright ("fitness anthem", "piesă pentru gameri").
  for (const niche of NICHES) {
    if (niche === "music") continue;
    if ([...NICHE_TERMS[niche].ro, ...NICHE_TERMS[niche].en].some((term) => termHit(term, words, flat) >= 0)) add(niche, 1);
  }
  if (weights.size === 0) for (const [niche, value] of Object.entries(DEFAULT_WEIGHTS)) add(niche as Niche, value as number);
  add("music", MUSIC_WEIGHT);
  return weights;
}

interface Scored {
  profile: LoadedProfile;
  score: number;
  matched: Niche[];
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinWords(items: string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** One line, built from the card. No price, no fee, no budget. */
export function studioReason(card: CreatorCard, matched: Niche[]): string {
  const who = `${capitalize(card.niches[0])} creator on ${PLATFORM_NAME[card.platform]}${card.city ? `, based in ${card.city}` : ""}`;
  const why = matched.length > 0 ? `${joinWords(matched.slice(0, 2))} content fits the song's mood` : "the closest of the label's creators for this mood";
  return `${who}; ${why}.`;
}

/**
 * Up to six of the manager's creators (kind `creator`), best fit first, with every size the
 * manager has: the best macro, mid, micro and nano each get a place before the rest is filled.
 */
export function studioRosterFits(dataset: Dataset, managerId: "mgr_label" | "mgr_agency", mood: string): StudioRosterFits {
  const weights = moodNiches(mood);
  const top = Math.max(...weights.values());
  const scored: Scored[] = dataset.roster
    .filter((profile) => profile.row.managerId === managerId && profile.card.kind === "creator")
    .map((profile) => {
      const { card } = profile;
      const matched = card.niches.filter((niche) => weights.has(niche));
      const niche = card.niches.reduce((sum, slug, i) => sum + (weights.get(slug) ?? 0) * POSITION_WEIGHT[i], 0) / top;
      const score = 3 * niche + PLATFORM_SCORE[card.platform] + 0.2 * Math.min(1, card.engagementPct / 10);
      return { profile, score, matched };
    })
    .sort((a, b) => b.score - a.score || b.profile.card.followers - a.profile.card.followers || a.profile.card.id.localeCompare(b.profile.card.id));

  const picked: Scored[] = [];
  for (const tier of TIER_ORDER) {
    const best = scored.find((item) => item.profile.card.tier === tier);
    if (best && picked.length < STUDIO_FITS_MAX) picked.push(best);
  }
  for (const item of scored) {
    if (picked.length >= STUDIO_FITS_MAX) break;
    if (!picked.includes(item)) picked.push(item);
  }
  picked.sort((a, b) => scored.indexOf(a) - scored.indexOf(b));

  return {
    managerId,
    mood: mood.trim(),
    fits: picked.map((item) => ({
      creator: { ...item.profile.card, lane: "roster" as const },
      reason: studioReason(item.profile.card, item.matched),
    })),
  };
}
