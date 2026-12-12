// What the content plan is written from (docs/15-content-addon.md section 4): the brief, the
// brand, the deliverable and the profile. Built from an accepted offer and the loaded dataset.
import type { Deliverable, Offer } from "../../shared/contracts";
import type { Dataset } from "../store/dataset";

export interface ContentInput {
  /** Absent or "deal": the plan of an accepted offer. */
  kind?: "deal";
  offerId: string;
  lang: "ro" | "en";
  brief: { title: string; text: string };
  brandName: string;
  deliverable: Deliverable;
  profile: {
    name: string;
    kind: "creator" | "artist";
    niches: string[];
    city: string | null;
    bio: string;
    captions: string[];
  };
  /**
   * How this creator talks, from data/voices.json, when there is a note. A hint for the words the
   * model writes in their name. Not part of what a saved run is tied to (saved-runs.ts): the
   * saved runs were written before the notes existed.
   */
  persona?: string;
}

export function contentInputFor(offer: Offer, dataset: Dataset, persona?: string | null): ContentInput {
  const row = dataset.byId.get(offer.creator.id)?.row;
  return {
    offerId: offer.id,
    lang: offer.brief.lang,
    brief: { title: offer.brief.title, text: offer.brief.text },
    brandName: offer.brand.name,
    deliverable: offer.deliverable,
    profile: {
      name: offer.creator.name,
      kind: offer.creator.kind,
      niches: [...offer.creator.niches],
      city: offer.creator.city,
      bio: row?.bio ?? "",
      captions: row?.recentCaptions.slice(0, 3) ?? [],
    },
    ...(persona ? { persona } : {}),
  };
}

/**
 * The second input: a song of the studio (docs/15-content-addon.md section 10). No offer, no
 * brand, no profile. The artist is named so the prompt can forbid showing them.
 */
export interface SongInput {
  kind: "song";
  lang: "ro" | "en";
  artist: string;
  label: string;
  song: string;
  mood: string;
}

/** Everything `generateConcepts` can write concepts from. */
export type ConceptInput = ContentInput | SongInput;

export function isSongInput(input: ConceptInput): input is SongInput {
  return input.kind === "song";
}
