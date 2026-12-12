import React from 'react';
import {
  FileText,
  FolderKanban,
  History,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Settings,
  Users,
} from 'lucide-react';
import { NAV_ITEMS, type NavSectionId } from '@/types/navigation';
import { useUiStore } from '@/stores/useUiStore';
import { useAppStore } from '@/stores/useAppStore';

const NAV_ICONS: Record<NavSectionId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  content: FileText,
  groups: Users,
  campaigns: FolderKanban,
  publishing: Send,
  history: History,
  settings: Settings,
};

export function Sidebar() {
  const activeNav = useUiStore((s) => s.activeNav);
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const setActiveNav = useUiStore((s) => s.setActiveNav);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const appInfo = useAppStore((s) => s.appInfo);

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-slate-800 bg-sidebar text-slate-200 transition-all duration-150 ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-wide text-white">
              GROUP PUBLISHER
            </div>
            <div className="text-[11px] text-slate-400">Desktop Workspace</div>
          </div>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          title={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4" aria-label="Điều hướng chính">
        {NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              {!sidebarCollapsed && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.sprintBadge && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        isActive
                          ? 'bg-blue-500 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.sprintBadge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
        {sidebarCollapsed ? (
          <div className="text-center font-mono text-[10px]">
            v{appInfo?.version ?? '0.1'}
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <span>Sprint 1 — Foundation</span>
            <span className="font-mono text-slate-500">
              v{appInfo?.version ?? '0.1.0'}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
