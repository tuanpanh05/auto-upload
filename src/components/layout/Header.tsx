import { Database, RefreshCw } from 'lucide-react';
import { NAV_ITEMS } from '@/types/navigation';
import { useUiStore } from '@/stores/useUiStore';
import { useAppStore } from '@/stores/useAppStore';
import { Badge } from '@/components/ui/Badge';

export function Header() {
  const activeNav = useUiStore((s) => s.activeNav);
  const systemHealth = useAppStore((s) => s.systemHealth);
  const isLoading = useAppStore((s) => s.isLoading);
  const refreshHealth = useAppStore((s) => s.refreshHealth);

  const currentItem =
    NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  const dbReady = systemHealth?.database.status === 'ready';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold text-slate-900">
          {currentItem.label}
        </h1>
        <p className="truncate text-xs text-slate-500">
          {currentItem.description}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge tone={dbReady ? 'success' : 'warning'}>
          <Database className="h-3 w-3" />
          {dbReady
            ? `SQLite sẵn sàng (v${systemHealth?.database.schemaVersion ?? 0})`
            : 'Đang kiểm tra SQLite'}
        </Badge>

        <button
          type="button"
          onClick={() => void refreshHealth()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Kiểm tra hệ thống
        </button>
      </div>
    </header>
  );
}
