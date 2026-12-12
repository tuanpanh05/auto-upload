import { useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAppStore } from '@/stores/useAppStore';
import { useUiStore } from '@/stores/useUiStore';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ContentPage } from '@/features/content/ContentPage';
import { GroupsPage } from '@/features/groups/GroupsPage';
import { CampaignsPage } from '@/features/campaigns/CampaignsPage';
import { PublishingPage } from '@/features/publishing/PublishingPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

export function App() {
  const activeNav = useUiStore((s) => s.activeNav);
  const initialize = useAppStore((s) => s.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const renderPage = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardPage />;
      case 'content':
        return <ContentPage />;
      case 'groups':
        return <GroupsPage />;
      case 'campaigns':
        return <CampaignsPage />;
      case 'publishing':
        return <PublishingPage />;
      case 'history':
        return <HistoryPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
}
