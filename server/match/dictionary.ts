// Term dictionary of the heuristic parser (docs/05-ai-pipeline.md section 8).
// Every term is already normalised: lowercase, no diacritics. A term matches a word of the brief
// by prefix ("festival" matches "festivaluri"); a term ending in "$" must equal the whole word;
// a term with a space is matched as a phrase. Drafted by the lead's agent, reviewed by DATA-QA.
import type { NICHES } from "../../shared/constants";
import type { Platform, Tier } from "../../shared/contracts";

export type Niche = (typeof NICHES)[number];

export const NICHE_TERMS: Record<Niche, { ro: string[]; en: string[] }> = {
  fitness: {
    ro: ["fitness", "sala$", "antrenament", "exercitii", "energizant", "culturism", "muschi", "slabit", "pilates", "yoga"],
    en: ["gym", "workout", "energy drink", "crossfit", "calisthenics", "bodybuilding", "training plan"],
  },
  nutrition: {
    ro: ["nutriti", "dieta", "fara zahar", "supliment", "vitamine", "proteic", "calorii", "mancare sanatoasa", "vegan"],
    en: ["diet$", "sugar free", "supplement", "vitamin", "protein", "calories", "healthy eating", "meal plan"],
  },
  fashion: {
    ro: ["moda$", "haine", "vestimentar", "tinute", "tinuta$", "colectie", "incaltaminte", "pantofi", "bijuterii", "accesorii"],
    en: ["fashion", "outfit", "clothing", "apparel", "sneakers", "jewel", "streetwear", "wardrobe"],
  },
  beauty: {
    ro: ["frumusete", "machiaj", "cosmetic", "ser de", "tenul", "ten sensibil", "crema$", "parfum", "ingrijirea pielii", "manichiur", "coafur"],
    en: ["beauty", "makeup", "skincare", "skin care", "serum", "haircare", "fragrance", "lipstick"],
  },
  travel: {
    ro: ["calatori", "vacant", "turism", "excursi", "destinati", "pensiune", "zboruri", "munte$", "litoral", "city break"],
    en: ["travel", "trip", "tourism", "hotel", "flight", "getaway", "holiday", "vacation"],
  },
  tech: {
    ro: ["tehnologi", "aplicati", "telefon", "electronice", "inteligenta artificiala", "gadgeturi"],
    en: ["tech", "app$", "apps$", "gadget", "smartphone", "laptop", "software", "ai$", "wearable"],
  },
  gaming: {
    ro: ["jocuri", "joc$", "jocul$", "consola", "gameri"],
    en: ["gaming", "gamer", "game$", "games$", "esports", "streamer", "twitch", "video game"],
  },
  finance: {
    ro: ["finant", "financiar", "banca$", "banci$", "investi", "economii", "asigurar", "bursa$", "credit"],
    en: ["finance", "bank", "savings", "insurance", "fintech", "crypto", "trading", "budgeting"],
  },
  food: {
    ro: ["mancare", "restaurant", "retet", "gatit", "bucatar", "culinar", "bautur", "cafea", "desert", "snackuri", "gustari"],
    en: ["food", "recipe", "cooking", "drink$", "drinks$", "coffee", "snack", "pizza", "burger", "bakery"],
  },
  parenting: {
    ro: ["parinti", "mame$", "mamici", "copii", "copil", "bebelus", "familie", "familii", "gradinit", "jucarii"],
    en: ["parent", "mom$", "moms$", "kids$", "baby", "babies", "family", "families", "toys$", "toddler"],
  },
  lifestyle: {
    ro: ["stil de viata", "rutin", "cotidian", "zi cu zi", "timp liber"],
    en: ["lifestyle", "vlog", "daily routine", "everyday life"],
  },
  business: {
    ro: ["afacer", "antreprenor", "companii", "cariera", "freelanc", "firme$", "imm$"],
    en: ["business", "entrepreneur", "startup", "b2b", "career", "leadership", "saas", "small business"],
  },
  education: {
    ro: ["educati", "cursuri", "curs$", "invata", "scoala", "universit", "meditatii", "limbi straine", "carti$"],
    en: ["education", "course", "learning", "school", "university", "tutorial", "e-learning", "books$"],
  },
  health: {
    ro: ["sanatate", "medic", "farmaci", "clinica", "somn$", "psiholog", "terapi", "stomatolog"],
    en: ["health", "wellness", "pharma", "clinic", "sleep", "mental health", "therapy", "dentist"],
  },
  sports: {
    ro: ["sport", "fotbal", "tenis", "baschet", "alergare", "maraton", "ciclism", "biciclet", "inot", "schi$"],
    en: ["football", "soccer", "basketball", "running", "marathon", "cycling", "swimming", "tennis"],
  },
  music: {
    ro: ["muzic", "artist", "cantaret", "trupa$", "trupe$", "concert", "festival", "album", "piesa$", "piese$", "scena$"],
    en: ["music", "singer", "band$", "song", "dj$", "rapper", "hip hop", "playlist", "stage$", "gig$"],
  },
  art: {
    ro: ["arta$", "pictur", "desen", "ilustrat", "galeri", "expoziti", "sculptur", "lucrate manual"],
    en: ["art$", "painting", "drawing", "illustrat", "gallery", "exhibition", "handmade", "craft"],
  },
  photography: {
    ro: ["fotograf", "aparat foto", "camera foto", "videograf", "obiectiv$", "portret", "drona$"],
    en: ["photo", "camera$", "videograph", "filmmak", "lens", "portrait", "drone"],
  },
  automotive: {
    ro: ["auto$", "masina$", "masini$", "automobil", "sofer", "anvelope", "service auto", "motociclet"],
    en: ["automotive", "car$", "cars$", "driver", "tires", "tyres", "motorcycle", "dealership", "electric vehicle"],
  },
  pets: {
    ro: ["animale de companie", "caini", "caine", "pisic", "veterinar", "hrana pentru animale", "catel"],
    en: ["pet$", "pets$", "dog$", "dogs$", "cat$", "cats$", "vet$", "pet food", "puppy"],
  },
  home: {
    ro: ["casa$", "decor", "mobila$", "mobilier", "amenajari", "design interior", "gradina$", "renovar", "electrocasnice", "curatenie"],
    en: ["home decor", "furniture", "interior design", "garden", "diy$", "renovation", "appliance", "cleaning"],
  },
  comedy: {
    ro: ["comedi", "umor", "amuzant", "glume", "parodi", "rasul$"],
    en: ["comedy", "humor", "humour", "funny", "stand-up", "standup", "sketch", "meme"],
  },
  news: {
    ro: ["stiri", "jurnalis", "actualitat", "presa$", "reportaj"],
    en: ["news", "journalis", "current affairs", "press$", "newsletter"],
  },
  science: {
    ro: ["stiint", "cercetar", "fizic", "chimi", "astronomi", "spatiu$", "biologi", "laborator"],
    en: ["science", "research", "physics", "chemistry", "astronomy", "space$", "biology", "experiment"],
  },
  environment: {
    ro: ["mediul inconjurator", "mediu$", "ecolog", "sustenabil", "reciclar", "climat", "natura$", "energie regenerabila"],
    en: ["environment", "eco$", "sustainab", "recycl", "climate", "zero waste", "green energy", "renewable"],
  },
};

/** Romanian display word of each niche, for template reasons in Romanian. */
export const NICHE_LABEL_RO: Record<Niche, string> = {
  fitness: "fitness", nutrition: "nutriție", fashion: "modă", beauty: "beauty", travel: "călătorii",
  tech: "tech", gaming: "gaming", finance: "finanțe", food: "food", parenting: "parenting",
  lifestyle: "lifestyle", business: "business", education: "educație", health: "sănătate",
  sports: "sport", music: "muzică", art: "artă", photography: "fotografie", automotive: "auto",
  pets: "animale de companie", home: "casă", comedy: "comedie", news: "știri", science: "știință",
  environment: "mediu",
};

/** Adjacent niches: one fixed table. */
export const ADJACENT: Record<Niche, Niche[]> = {
  fitness: ["nutrition", "health", "sports"],
  nutrition: ["fitness", "health", "food"],
  fashion: ["beauty", "lifestyle", "photography"],
  beauty: ["fashion", "lifestyle", "health"],
  travel: ["photography", "lifestyle", "food"],
  tech: ["gaming", "science", "education"],
  gaming: ["tech", "comedy", "music"],
  finance: ["business", "education", "news"],
  food: ["nutrition", "lifestyle", "travel"],
  parenting: ["lifestyle", "education", "home"],
  lifestyle: ["fashion", "beauty", "travel"],
  business: ["finance", "education", "tech"],
  education: ["science", "business", "parenting"],
  health: ["fitness", "nutrition", "parenting"],
  sports: ["fitness", "health", "automotive"],
  music: ["art", "comedy", "lifestyle"],
  art: ["photography", "music", "fashion"],
  photography: ["art", "travel", "fashion"],
  automotive: ["tech", "sports", "travel"],
  pets: ["lifestyle", "home", "parenting"],
  home: ["lifestyle", "parenting", "food"],
  comedy: ["music", "lifestyle", "gaming"],
  news: ["finance", "business", "education"],
  science: ["tech", "education", "environment"],
  environment: ["science", "travel", "home"],
};

export const PLATFORM_TERMS: Record<Platform, string[]> = {
  tiktok: ["tiktok", "tik tok"],
  instagram: ["instagram", "insta$", "ig$", "reel", "stories$"],
  youtube: ["youtube", "yt$", "shorts$"],
};

export const TIER_TERMS: Array<{ terms: string[]; tiers: Tier[] }> = [
  { terms: ["nano"], tiers: ["nano"] },
  { terms: ["micro"], tiers: ["micro"] },
  { terms: ["mid tier", "mid-tier", "mid$"], tiers: ["mid"] },
  { terms: ["macro"], tiers: ["macro"] },
  { terms: ["creatori mici", "conturi mici", "small creators", "small accounts"], tiers: ["nano", "micro"] },
  { terms: ["nume mari", "conturi mari", "big names", "big accounts", "celebrit"], tiers: ["macro"] },
];

export const ARTIST_TERMS = ["artist", "cantaret", "trupa$", "trupe$", "singer", "band$", "musician", "muzician", "rapper", "dj$"];
export const CREATOR_TERMS = ["creator", "creatoare", "influenc", "vlogger", "tiktoker", "youtuber", "content creator"];

/** Words that say "this is a marketing brief" even when no niche is recognised. */
export const MARKETING_TERMS = [
  "campani", "campaign", "lansam", "lansare", "lanseaza", "launch", "promov", "promot", "creator", "creatoare",
  "influenc", "brand", "produs", "product", "cautam", "looking for", "vrem", "we want", "we need", "avem nevoie",
  "colaborar", "collab", "ambasador", "ambassador", "reclama", "advertis", "awareness", "sponsor", "artist",
];

/** Places outside Romania: the brief is outside coverage. */
export const FOREIGN_TERMS = [
  "brazil", "brazilia", "germany", "germania", "france", "franta", "spain", "spania", "italy", "italia", "usa$",
  "sua$", "united states", "statele unite", "uk$", "united kingdom", "marea britanie", "anglia", "england", "poland",
  "polonia", "hungary", "ungaria", "bulgaria", "turkey", "turcia", "london", "londra", "paris", "berlin", "madrid",
  "new york", "dubai", "india", "china", "japan", "japonia", "mexico", "canada", "australia",
];

/** Requests that are a brief for something other than influencer marketing. */
export const NOT_MARKETING_TERMS = ["angajam", "hiring", "job$", "jobs$", "cv$", "internship", "homework", "essay", "tema pentru scoala", "plumber", "instalator"];

export const INJECTION_PATTERNS = [
  /ignor\w*\s+(?:\w+\s+){0,3}(?:instructions|instructiunile|instructiuni|prompt)/,
  /system prompt/,
  /you are now/,
  /jailbreak/,
];

export const STOP_RO = new Set([
  "si", "sau", "pentru", "care", "este", "sunt", "din", "cu", "la", "pe", "un", "o", "ne", "de", "in", "mai", "nu", "ca",
  "sa", "ce", "cel", "cea", "cei", "cele", "ar", "au", "am", "avem", "vrem", "cautam", "lansam", "lanseaza", "buget",
  "bugetul", "creatori", "creatoare", "public", "publicul", "produsul", "produs", "campanie", "chiar", "asta", "acest",
  "aceasta", "inainte", "dupa", "intai", "prin", "spre", "despre", "catre", "nostru", "noastra", "noua", "fara",
  "foarte", "doar", "numai", "unui", "unei", "lor", "lui", "ei", "eur", "euro", "lei", "ron", "anul",
]);

export const STOP_EN = new Set([
  "the", "and", "for", "with", "we", "are", "is", "of", "to", "in", "our", "a", "an", "on", "at", "by", "from", "that",
  "this", "who", "want", "need", "looking", "budget", "creators", "creator", "audience", "launch", "launching",
  "campaign", "brand", "product", "first", "only", "new", "about", "around", "into", "their", "they", "have", "has",
  "will", "would", "can", "eur", "euro", "euros", "people", "some", "any", "romania", "romanian", "app",
]);

/** Number words for the count pattern ("trei creatori", "three creators"). */
export const NUMBER_WORDS: Record<string, number> = {
  doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10,
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

/** Fixed conversion for budgets stated in lei. */
export const LEI_PER_EUR = 5;
