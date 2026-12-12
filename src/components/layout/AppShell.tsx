import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAppStore } from '@/stores/useAppStore';
import { useUiStore } from '@/stores/useUiStore';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const error = useAppStore((s) => s.error);
  const clearError = useAppStore((s) => s.clearError);
  const notifications = useUiStore((s) => s.notifications);
  const dismissNotification = useUiStore((s) => s.dismissNotification);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header />

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="rounded p-1 text-rose-600 hover:bg-rose-100"
              aria-label="Đóng thông báo lỗi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {notifications.length > 0 && (
          <div className="space-y-2 border-b border-slate-200 bg-white px-6 py-2.5">
            {notifications.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
              >
                <div>
                  <span className="font-semibold text-slate-900">{item.title}</span>
                  {item.message && (
                    <span className="ml-2 text-slate-600">{item.message}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissNotification(item.id)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
