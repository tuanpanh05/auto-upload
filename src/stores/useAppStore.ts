import { create } from 'zustand';
import type { AppInfo, SystemHealth } from '@shared/types';
import { desktopBridge } from '@/lib/desktop-bridge';

interface AppState {
  appInfo: AppInfo | null;
  systemHealth: SystemHealth | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  refreshHealth: () => Promise<void>;
  clearError: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  appInfo: null,
  systemHealth: null,
  isInitialized: false,
  isLoading: false,
  error: null,

  initialize: async () => {
    set({ isLoading: true, error: null });

    const [infoRes, healthRes] = await Promise.all([
      desktopBridge.getAppInfo(),
      desktopBridge.checkSystemHealth(),
    ]);

    if (!infoRes.ok) {
      set({
        isLoading: false,
        isInitialized: true,
        error: infoRes.error.message,
      });
      return;
    }

    if (!healthRes.ok) {
      set({
        appInfo: infoRes.data,
        isLoading: false,
        isInitialized: true,
        error: healthRes.error.message,
      });
      return;
    }

    set({
      appInfo: infoRes.data,
      systemHealth: healthRes.data,
      isLoading: false,
      isInitialized: true,
      error:
        healthRes.data.database.status === 'error'
          ? `Lỗi khởi tạo SQLite: ${healthRes.data.database.errorMessage ?? 'Không xác định'}`
          : null,
    });
  },

  refreshHealth: async () => {
    set({ isLoading: true, error: null });
    const healthRes = await desktopBridge.checkSystemHealth();
    if (!healthRes.ok) {
      set({
        isLoading: false,
        error: healthRes.error.message,
      });
      return;
    }

    set({
      systemHealth: healthRes.data,
      isLoading: false,
      error:
        healthRes.data.database.status === 'error'
          ? `Lỗi SQLite: ${healthRes.data.database.errorMessage ?? 'Không xác định'}`
          : null,
    });
  },

  clearError: () => set({ error: null }),
}));
