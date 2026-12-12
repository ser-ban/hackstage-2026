import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Coverage, CreatorCard, ParsedBrief, ParseResponse, Shortlist } from '@shared/contracts';
import { newId } from './ids';

export interface CampaignState {
  campaignId: string | null;
  briefText: string;
  brief: ParsedBrief | null;
  coverage: Coverage | null;
  candidates: CreatorCard[];
  shortlist: Shortlist | null;
  sentOfferIds: string[];
  /** Creates and returns a campaignId. The store holds one campaign. */
  start: (briefText: string) => string;
  setParsed: (resp: ParseResponse) => void;
  setShortlist: (s: Shortlist) => void;
  addSentOffer: (id: string) => void;
  reset: () => void;
}

const empty = {
  campaignId: null,
  briefText: '',
  brief: null,
  coverage: null,
  candidates: [],
  shortlist: null,
  sentOfferIds: [],
} satisfies Partial<CampaignState>;

/** Persisted to localStorage so a page reload on stage keeps the campaign. */
export const useCampaignStore = create<CampaignState>()(
  persist(
    (set) => ({
      ...empty,
      start: (briefText) => {
        const campaignId = newId('cmp');
        set({ ...empty, campaignId, briefText });
        return campaignId;
      },
      setParsed: (resp) => set({ brief: resp.brief, coverage: resp.coverage, candidates: resp.candidates }),
      setShortlist: (s) => set({ shortlist: s }),
      addSentOffer: (id) =>
        set((state) => (state.sentOfferIds.includes(id) ? state : { sentOfferIds: [...state.sentOfferIds, id] })),
      reset: () => set({ ...empty }),
    }),
    // Version 2: creator cards carry `authority`. A campaign stored by an earlier build is dropped, not shown without it.
    { name: 'campaign.v1', version: 2 },
  ),
);
