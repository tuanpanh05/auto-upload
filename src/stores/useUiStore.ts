import { create } from 'zustand';
import type { NavSectionId } from '@/types/navigation';

export type NotificationTone = 'info' | 'success' | 'warning' | 'error';

export interface UiNotification {
  id: string;
  tone: NotificationTone;
  title: string;
  message?: string;
}

interface UiState {
  activeNav: NavSectionId;
  sidebarCollapsed: boolean;
  notifications: UiNotification[];
  setActiveNav: (nav: NavSectionId) => void;
  toggleSidebar: () => void;
  pushNotification: (notification: Omit<UiNotification, 'id'>) => void;
  dismissNotification: (id: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  activeNav: 'dashboard',
  sidebarCollapsed: false,
  notifications: [],

  setActiveNav: (activeNav) => set({ activeNav }),

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  pushNotification: (notification) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      notifications: [...state.notifications.slice(-3), { ...notification, id }],
    }));
  },

  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
}));
