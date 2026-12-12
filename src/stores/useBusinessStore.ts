import { create } from 'zustand';
import type {
  CampaignDetail,
  CampaignSummary,
  ContentItem,
  ContentListFilter,
  DashboardSummary,
  FacebookGroup,
  GroupListFilter,
  HistoryListFilter,
  PublishingLogEntry,
} from '@shared/types';
import { desktopBridge } from '@/lib/desktop-bridge';

interface BusinessState {
  // Dashboard
  dashboardSummary: DashboardSummary | null;
  // Content
  contents: ContentItem[];
  contentsLoading: boolean;
  // Groups
  groups: FacebookGroup[];
  groupCategories: string[];
  groupsLoading: boolean;
  // Campaigns & Publishing
  campaigns: CampaignSummary[];
  campaignsLoading: boolean;
  activeCampaignId: string | null;
  activeCampaign: CampaignDetail | null;
  activeCampaignLoading: boolean;
  // History
  historyLogs: PublishingLogEntry[];
  historyLoading: boolean;
  // Actions
  fetchDashboardSummary: () => Promise<void>;
  fetchContents: (filter?: ContentListFilter) => Promise<void>;
  fetchGroups: (filter?: GroupListFilter) => Promise<void>;
  fetchCampaigns: () => Promise<void>;
  selectCampaign: (id: string | null) => Promise<void>;
  refreshActiveCampaign: () => Promise<void>;
  fetchHistory: (filter?: HistoryListFilter) => Promise<void>;
  resetBusinessState: () => void;
}

export const useBusinessStore = create<BusinessState>((set, get) => ({
  dashboardSummary: null,
  contents: [],
  contentsLoading: false,
  groups: [],
  groupCategories: [],
  groupsLoading: false,
  campaigns: [],
  campaignsLoading: false,
  activeCampaignId: null,
  activeCampaign: null,
  activeCampaignLoading: false,
  historyLogs: [],
  historyLoading: false,

  fetchDashboardSummary: async () => {
    const res = await desktopBridge.getDashboardSummary();
    if (res.ok) {
      set({ dashboardSummary: res.data });
    }
  },

  fetchContents: async (filter) => {
    set({ contentsLoading: true });
    const res = await desktopBridge.listContents(filter);
    if (res.ok) {
      set({ contents: res.data, contentsLoading: false });
    } else {
      set({ contentsLoading: false });
    }
  },

  fetchGroups: async (filter) => {
    set({ groupsLoading: true });
    const res = await desktopBridge.listGroups(filter);
    if (res.ok) {
      set({
        groups: res.data.items,
        groupCategories: res.data.categories,
        groupsLoading: false,
      });
    } else {
      set({ groupsLoading: false });
    }
  },

  fetchCampaigns: async () => {
    set({ campaignsLoading: true });
    const res = await desktopBridge.listCampaigns();
    if (res.ok) {
      set({ campaigns: res.data, campaignsLoading: false });
    } else {
      set({ campaignsLoading: false });
    }
  },

  selectCampaign: async (id) => {
    if (!id) {
      set({ activeCampaignId: null, activeCampaign: null });
      return;
    }
    set({ activeCampaignId: id, activeCampaignLoading: true });
    const res = await desktopBridge.getCampaign(id);
    if (res.ok) {
      set({ activeCampaign: res.data, activeCampaignLoading: false });
    } else {
      set({ activeCampaign: null, activeCampaignLoading: false });
    }
  },

  refreshActiveCampaign: async () => {
    const id = get().activeCampaignId;
    if (!id) return;
    const res = await desktopBridge.getCampaign(id);
    if (res.ok) {
      set({ activeCampaign: res.data });
    }
  },

  fetchHistory: async (filter) => {
    set({ historyLoading: true });
    const res = await desktopBridge.listHistory(filter);
    if (res.ok) {
      set({ historyLogs: res.data, historyLoading: false });
    } else {
      set({ historyLoading: false });
    }
  },

  resetBusinessState: () =>
    set({
      dashboardSummary: null,
      contents: [],
      groups: [],
      groupCategories: [],
      campaigns: [],
      activeCampaignId: null,
      activeCampaign: null,
      historyLogs: [],
    }),
}));
