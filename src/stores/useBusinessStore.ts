import { create } from 'zustand';

/**
 * Business domain store foundation.
 * Sprint 1 intentionally keeps domain collections empty with zero mock data.
 * Sprint 2 will populate content & group slices; Sprint 3 will add campaign & publishing slices.
 */
export interface BusinessSummary {
  totalContents: number | null;
  totalGroups: number | null;
  totalCampaigns: number | null;
  userConfirmedPosts: number | null;
}

interface BusinessState {
  summary: BusinessSummary;
  domainReady: boolean;
  resetBusinessState: () => void;
}

const INITIAL_SUMMARY: BusinessSummary = {
  totalContents: null,
  totalGroups: null,
  totalCampaigns: null,
  userConfirmedPosts: null,
};

export const useBusinessStore = create<BusinessState>((set) => ({
  summary: INITIAL_SUMMARY,
  domainReady: false,

  resetBusinessState: () =>
    set({
      summary: INITIAL_SUMMARY,
      domainReady: false,
    }),
}));
