// Where a creator's content happens. A preview has to show a real scenario for that creator, so
// the place of the scene is worked out by code from the profile (kind, niches, bio, captions) and
// from the concept's own hook and beats, and the scene description is held to it. A musician is
// in a rehearsal room, backstage or a studio, never in a living room.
import type { Concept } from "../../shared/contracts";
import { normalizeText } from "../../shared/format";
import type { ContentInput, SongInput } from "./input";

export interface World {
  /** The place and its light, in English, with the objects that belong there. */
  place: string;
  /** False when a home interior would be the wrong world for this creator and concept. */
  homeAllowed: boolean;
}

const has = (text: string, pattern: RegExp) => pattern.test(text);

const MUSIC = {
  rehearsal: "a band rehearsal room: guitar amplifiers, cables on the floor, a microphone stand, black flight cases, a set list on a music stand, low warm lamp light",
  backstage: "backstage at a concert venue: black flight cases, coiled cables, a microphone stand, a dark curtain with warm stage light behind it",
  studio: "a small recording studio: a microphone on a stand with a pop filter, headphones, a mixing desk with faders, dim warm light",
};

const BY_NICHE: Record<string, World> = {
  fitness: { place: "a gym: rubber floor, a dumbbell rack, a training bench, a gym bag and a towel, cool overhead light", homeAllowed: false },
  sports: { place: "a sports ground or a gym: a training bench, a sports bag, a water bottle, daylight or cool overhead light", homeAllowed: false },
  travel: { place: "a city street or a station platform: a backpack, a suitcase handle, daylight", homeAllowed: false },
  automotive: { place: "inside a parked car or beside it: a steering wheel, a dashboard, daylight through the windscreen", homeAllowed: false },
  gaming: { place: "a gaming desk: a keyboard, a mouse, a headset, the glow of a monitor that shows no text", homeAllowed: true },
  tech: { place: "a work desk: a laptop that shows no text, a phone, cables, daylight from the side", homeAllowed: true },
  food: { place: "a kitchen counter: a cutting board, a pan, ingredients, daylight", homeAllowed: true },
  beauty: { place: "a bathroom shelf or a dressing table: a mirror edge, brushes, plain bottles, soft daylight", homeAllowed: true },
  fashion: { place: "a clothes rail and a full-length mirror edge: hangers, shoes on the floor, daylight", homeAllowed: true },
};

/** The world of a deal: the profile's kind and niches, narrowed by what the concept itself says. */
export function worldForDeal(input: ContentInput, concept: Pick<Concept, "hook" | "beats">): World {
  const profile = input.profile;
  const said = normalizeText([concept.hook, ...concept.beats].join(" "));
  const posts = normalizeText([profile.bio, ...profile.captions].join(" "));

  if (profile.kind === "artist" || profile.niches.includes("music")) {
    // The concept decides between the three; the captions break a tie; rehearsal is the default.
    for (const text of [said, posts]) {
      if (has(text, /\b(studio\w*|inregistr\w*|record\w*|microfon\w* de studio)\b/)) return { place: MUSIC.studio, homeAllowed: false };
      if (has(text, /\b(backstage|culise\w*|concert\w*|scen[aei]\w*|stage)\b/)) return { place: MUSIC.backstage, homeAllowed: false };
      if (has(text, /\b(repeti\w*|rehears\w*|setlist\w*|setul\w*|set list)\b/)) return { place: MUSIC.rehearsal, homeAllowed: false };
    }
    return { place: MUSIC.rehearsal, homeAllowed: false };
  }

  // Packing a bag happens at home, whoever packs it.
  if (has(said, /\b(rucsac\w*|bagaj\w*|backpack|suitcase|valiz\w*|pat\w*|bed)\b/)) {
    return { place: "a student room: an open backpack on a bed, folded clothes, daylight from a window", homeAllowed: true };
  }
  if (has(said, /\b(curs\w*|campus\w*|facultate\w*|amfiteatr\w*|caiet\w*|lecture|class\w*|notebook\w*)\b/) && !has(said, /\b(sala|sală|gym|antrenament\w*|set\w*)\b/)) {
    return { place: "a university campus: a corridor bench or a lecture hall desk, a backpack, notebooks, daylight", homeAllowed: false };
  }
  for (const niche of profile.niches) {
    const world = BY_NICHE[niche];
    if (world) return world;
  }
  return { place: "the place the beats name, with the ordinary objects of that place and its own natural light", homeAllowed: true };
}

/** The world of a song concept: the place and the light the mood line implies. */
export function worldForSong(input: SongInput): World {
  const mood = normalizeText(input.mood);
  if (has(mood, /\b(night|club|party|noapte|petrecere)\b/)) {
    return { place: "a city street at night: warm street lamps, dry asphalt, lit shop windows without signs", homeAllowed: false };
  }
  if (has(mood, /\b(summer|sun\w*|latin\w*|beach|tropical|vara|vară|soare|plaja|plajă)\b/)) {
    return { place: "a city pavement on a summer evening: plain grey paving slabs, warm low sun, long shadows, a kerb and a parked bicycle wheel at the edge", homeAllowed: false };
  }
  return { place: "a city street in soft evening light: plain paving slabs, a wall, long shadows", homeAllowed: false };
}

/** Words that put a scene in a home. Sentences with them are cut when the world is not a home. */
export const HOME_TERMS =
  /\b(living room|sitting room|lounge|sofa|couch|armchair|kitchen|bedroom|dining table|coffee table|house ?plants?|potted plants?|pot plant|houseplant|windowsill|window sill|home office|rug|bookshelf|bookcase|fireplace)\b/i;
