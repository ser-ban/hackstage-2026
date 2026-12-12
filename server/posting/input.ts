// What a posting-time suggestion is written from: the platform and the deliverable of the deal,
// what the profile holds (niches, city, bio, recent captions) and the brief, which names the
// audience the brand wants. There is no audience data in the build, and none is asked for here.
import type { Deliverable, Offer, Platform } from "../../shared/contracts";
import type { Dataset } from "../store/dataset";

export interface PostingInput {
  offerId: string;
  lang: "ro" | "en";
  platform: Platform;
  deliverable: Deliverable;
  brandName: string;
  brief: { title: string; text: string };
  profile: {
    name: string;
    kind: "creator" | "artist";
    niches: string[];
    city: string | null;
    bio: string;
    captions: string[];
  };
}

export function postingInputFor(offer: Offer, dataset: Dataset): PostingInput {
  const row = dataset.byId.get(offer.creator.id)?.row;
  return {
    offerId: offer.id,
    lang: offer.brief.lang,
    platform: offer.creator.platform,
    deliverable: offer.deliverable,
    brandName: offer.brand.name,
    brief: { title: offer.brief.title, text: offer.brief.text },
    profile: {
      name: offer.creator.name,
      kind: offer.creator.kind,
      niches: [...offer.creator.niches],
      city: offer.creator.city,
      bio: row?.bio ?? "",
      captions: row?.recentCaptions.slice(0, 3) ?? [],
    },
  };
}
