import { describe, expect, it } from 'vitest';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';

describe('Zustand Stores', () => {
  it('initializes business store with clean empty collections', () => {
    const state = useBusinessStore.getState();
    expect(state.dashboardSummary).toBeNull();
    expect(state.contents).toEqual([]);
    expect(state.groups).toEqual([]);
    expect(state.campaigns).toEqual([]);
    expect(state.historyLogs).toEqual([]);
  });

  it('switches active navigation and toggles sidebar in UI store', () => {
    const ui = useUiStore.getState();
    expect(ui.activeNav).toBe('dashboard');
    ui.setActiveNav('publishing');
    expect(useUiStore.getState().activeNav).toBe('publishing');

    const initialCollapsed = useUiStore.getState().sidebarCollapsed;
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarCollapsed).toBe(!initialCollapsed);
  });
});
