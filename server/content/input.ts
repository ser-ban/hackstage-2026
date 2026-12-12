// What the content plan is written from (docs/15-content-addon.md section 4): the brief, the
// brand, the deliverable and the profile. Built from an accepted offer and the loaded dataset.
import type { Deliverable, Offer } from "../../shared/contracts";
import type { Dataset } from "../store/dataset";

export interface ContentInput {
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
}

export function contentInputFor(offer: Offer, dataset: Dataset): ContentInput {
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
  };
}
