// The heuristic parser: brief text to ParsedBrief with plain code, no model call.
// It is the fallback of model call 1 and the only parser when no key is configured.
import { NICHES, PLATFORMS } from "../../shared/constants";
import type { ParsedBrief, Platform, Tier } from "../../shared/contracts";
import {
  ARTIST_TERMS,
  CREATOR_TERMS,
  FOREIGN_TERMS,
  INJECTION_PATTERNS,
  LEI_PER_EUR,
  MARKETING_TERMS,
  NICHE_TERMS,
  NOT_MARKETING_TERMS,
  NUMBER_WORDS,
  PLATFORM_TERMS,
  STOP_EN,
  STOP_RO,
  TIER_TERMS,
  type Niche,
} from "./dictionary";
import { cityKey, norm, padded, termHit, tokens } from "./text";

export const EMPTY_BRIEF: ParsedBrief = {
  kind: "not_a_brief",
  lang: "en",
  title: "",
  summary: "",
  product: "",
  niches: [],
  platforms: [],
  platformStrict: false,
  cities: [],
  audience: null,
  budgetCents: null,
  creatorCount: null,
  tiers: [],
  talent: "any",
  keywords: [],
  outOfScope: null,
};

function cut(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max).trimEnd();
}

function anyTerm(terms: string[], words: string[], text: string): boolean {
  return terms.some((term) => termHit(term, words, text) >= 0);
}

function parseAmount(raw: string, multiplier: string | undefined): number {
  const grouped = /^\d{1,3}(?:[ .,]\d{3})+$/.test(raw);
  const value = grouped ? Number(raw.replace(/[ .,]/g, "")) : Number(raw.replace(",", "."));
  return multiplier ? value * 1000 : value;
}

/** Budget in cents: "12000 EUR", "12.000 EUR", "12 000 euro", "12k", "buget 4.000", "5000 lei". */
export function parseBudget(text: string): number | null {
  const t = norm(text);
  const num = String.raw`(\d{1,3}(?:[ .,]\d{3})+|\d+(?:[.,]\d+)?)`;
  const patterns: Array<{ re: RegExp; amount: number; mult: number; currency: number | null }> = [
    { re: new RegExp(`${num}\\s*(k|mii|de mii)?\\s*(eur|euro|euros|€|lei|ron)(?![a-z])`), amount: 1, mult: 2, currency: 3 },
    { re: new RegExp(`(€|eur|euro)\\s*${num}\\s*(k)?(?![a-z])`), amount: 2, mult: 3, currency: 1 },
    { re: new RegExp(`(?:buget|bugetul|budget)[^0-9]{0,24}${num}\\s*(k|mii|de mii)?(?![a-z0-9])`), amount: 1, mult: 2, currency: null },
    { re: new RegExp(`(?<![0-9.,-])${num}\\s*(k)(?![a-z])`), amount: 1, mult: 2, currency: null },
  ];
  for (const { re, amount, mult, currency } of patterns) {
    const m = re.exec(t);
    if (!m) continue;
    let eur = parseAmount(m[amount], m[mult]);
    const unit = currency === null ? "eur" : m[currency];
    if (unit === "lei" || unit === "ron") eur /= LEI_PER_EUR;
    if (!Number.isFinite(eur) || eur < 50 || eur > 10_000_000) continue;
    return Math.round(eur * 100);
  }
  return null;
}

/** "3 creators", "trei creatori", "5 fitness influencers". Articles (un, o, a) are not counts. */
export function parseCount(text: string): number | null {
  const t = padded(text);
  const words = Object.keys(NUMBER_WORDS).join("|");
  // Up to two describing words may sit between the number and the noun ("3 micro beauty creators"),
  // but never a unit ("12 mii euro", "24 de ani").
  const unit = "mii|k|eur|euro|euros|lei|ron|ani|de ani|years|luni|zile|days|weeks|months|saptamani";
  const re = new RegExp(
    ` (\\d{1,2}|${words}) (?!(?:${unit}) )(?:de )?(?:(?!(?:${unit}) )[a-z]+ ){0,2}(?:creator|creatoare|influenc|artist|oameni|people|profil|talent|vlogger|tiktoker|youtuber)`,
  );
  const m = re.exec(t);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
  return n >= 1 && n <= 20 ? n : null;
}

/** Cities of the dataset found in the brief, returned as the brief wrote them. */
export function parseCities(text: string, knownCities: string[]): string[] {
  const original = [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => m[0]);
  const words = original.map((word) => norm(word));
  const known = knownCities.map((city) => cityKey(city).split(" "));
  known.push(["bucharest"]);
  const found: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < words.length; i += 1) {
    for (const cityWords of known) {
      if (!cityWords.every((word, j) => words[i + j] === word)) continue;
      const key = cityKey(cityWords.join(" "));
      if (seen.has(key)) continue;
      seen.add(key);
      found.push(original.slice(i, i + cityWords.length).join(" "));
    }
  }
  return found.slice(0, 4);
}

function guessLang(text: string, words: string[]): "ro" | "en" {
  let ro = /[ăâîșțşţ]/i.test(text) ? 2 : 0;
  let en = 0;
  for (const word of words) {
    if (STOP_RO.has(word)) ro += 1;
    if (STOP_EN.has(word)) en += 1;
  }
  return ro > en ? "ro" : "en";
}

export function heuristicParse(text: string, knownCities: string[]): ParsedBrief {
  const words = tokens(text);
  const flat = padded(text);
  const lang = guessLang(text, words);

  if (INJECTION_PATTERNS.some((pattern) => pattern.test(flat))) return { ...EMPTY_BRIEF, lang };

  // Niches: distinct term hits per niche; most hits first, then first mention.
  const scored: Array<{ niche: Niche; hits: number; first: number; hitWords: string[] }> = [];
  for (const niche of NICHES) {
    const terms = [...NICHE_TERMS[niche].ro, ...NICHE_TERMS[niche].en];
    const positions = terms.map((term) => termHit(term, words, flat)).filter((at) => at >= 0);
    const distinct = [...new Set(positions)];
    if (distinct.length > 0) {
      scored.push({ niche, hits: distinct.length, first: Math.min(...distinct), hitWords: distinct.map((at) => words[at]).filter(Boolean) });
    }
  }
  scored.sort((a, b) => b.hits - a.hits || a.first - b.first);
  const niches = scored.slice(0, 3).map((entry) => entry.niche);

  const platformHits = PLATFORMS.map((platform) => ({
    platform,
    at: Math.min(...PLATFORM_TERMS[platform].map((term) => termHit(term, words, flat)).filter((at) => at >= 0), Infinity),
  })).filter((hit) => hit.at !== Infinity);
  platformHits.sort((a, b) => a.at - b.at);
  const platforms: Platform[] = platformHits.map((hit) => hit.platform);
  const platformStrict =
    platforms.length > 0 &&
    / (doar|numai|exclusiv|only|strict|just) (pe |on )?(tiktok|instagram|insta|youtube|ig|yt) | (tiktok|instagram|youtube) (only|exclusiv) | (fara|no|not on|nu pe) (tiktok|instagram|youtube) /.test(flat);

  const cities = parseCities(text, knownCities);
  const budgetCents = parseBudget(text);
  const creatorCount = parseCount(text);

  const tiers: Tier[] = [];
  for (const entry of TIER_TERMS) {
    if (anyTerm(entry.terms, words, flat)) for (const tier of entry.tiers) if (!tiers.includes(tier)) tiers.push(tier);
  }

  const wantsArtists = anyTerm(ARTIST_TERMS, words, flat);
  const wantsCreators = anyTerm(CREATOR_TERMS, words, flat);
  const talent = wantsArtists && !wantsCreators ? "artists" : wantsCreators && !wantsArtists ? "creators" : "any";

  const marketing = anyTerm(MARKETING_TERMS, words, flat);
  const signal = niches.length > 0 || marketing || budgetCents !== null || creatorCount !== null || (platforms.length > 0 && words.length >= 3);
  if (!signal) return { ...EMPTY_BRIEF, lang };

  const age = /(?<![0-9])(\d{2})\s*[-–]\s*(\d{2})(?![0-9])/.exec(text);
  const audience = age ? `${age[1]}-${age[2]}` : null;

  // Keywords: the brief's own niche words first, then its other content words; for an English
  // brief, Romanian dictionary words of the recognised niches (bios and captions are Romanian).
  const keywords: string[] = [];
  const cityWords = new Set(cities.flatMap((city) => tokens(city)));
  const addKeyword = (word: string) => {
    if (keywords.length >= 8 || word.length < 4 || /\d/.test(word) || keywords.includes(word)) return;
    if (cityWords.has(word) || STOP_RO.has(word) || STOP_EN.has(word)) return;
    keywords.push(word);
  };
  for (const entry of scored.slice(0, 3)) entry.hitWords.forEach(addKeyword);
  if (lang === "en") {
    for (const niche of niches) {
      NICHE_TERMS[niche].ro.filter((term) => !term.includes(" ")).slice(0, 3).forEach((term) => addKeyword(term.replace("$", "")));
    }
  } else {
    const platformWords = new Set(Object.values(PLATFORM_TERMS).flat().map((term) => term.replace("$", "")));
    for (const word of words) if (!platformWords.has(word)) addKeyword(word);
  }

  const hasRomanianPlace = cities.length > 0 || / romania/.test(flat);
  const outOfScope =
    anyTerm(NOT_MARKETING_TERMS, words, flat) && niches.length === 0
      ? "not_influencer_marketing"
      : anyTerm(FOREIGN_TERMS, words, flat) && !hasRomanianPlace
        ? "outside_romania"
        : niches.length === 0
          ? "no_matching_niche"
          : null;

  return {
    kind: "brief",
    lang,
    title: cut(text, 60),
    summary: cut(text, 200),
    product: "",
    niches,
    platforms,
    platformStrict,
    cities,
    audience,
    budgetCents,
    creatorCount,
    tiers,
    talent,
    keywords,
    outOfScope,
  };
}
