import { describe, expect, it } from 'vitest';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';

describe('Zustand Stores Foundation', () => {
  it('initializes business store with null placeholders and no fake data', () => {
    const state = useBusinessStore.getState();
    expect(state.domainReady).toBe(false);
    expect(state.summary.totalContents).toBeNull();
    expect(state.summary.totalGroups).toBeNull();
    expect(state.summary.totalCampaigns).toBeNull();
    expect(state.summary.userConfirmedPosts).toBeNull();
  });

  it('switches active navigation and toggles sidebar in UI store', () => {
    const ui = useUiStore.getState();
    expect(ui.activeNav).toBe('dashboard');
    ui.setActiveNav('settings');
    expect(useUiStore.getState().activeNav).toBe('settings');

    const initialCollapsed = useUiStore.getState().sidebarCollapsed;
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarCollapsed).toBe(!initialCollapsed);
  });
});
