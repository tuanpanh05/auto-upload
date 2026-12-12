import { useEffect, useState } from 'react';
import { FolderSearch, RotateCcw, Save } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppStore } from '@/stores/useAppStore';
import { useUiStore } from '@/stores/useUiStore';
import { desktopBridge } from '@/lib/desktop-bridge';

export function SettingsPage() {
  const appInfo = useAppStore((s) => s.appInfo);
  const systemHealth = useAppStore((s) => s.systemHealth);
  const refreshHealth = useAppStore((s) => s.refreshHealth);
  const pushNotification = useUiStore((s) => s.pushNotification);

  const [chromePath, setChromePath] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await desktopBridge.getSettings();
      if (res.ok) {
        setChromePath(res.data.chromePath);
      }
    })();
  }, []);

  const handleBrowseChrome = async () => {
    const res = await desktopBridge.pickChromePath();
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi chọn tệp', message: res.error.message });
      return;
    }
    if (!res.data.cancelled && res.data.path) {
      setChromePath(res.data.path);
    }
  };

  const handleSaveChromePath = async (valueToSave: string) => {
    setSaving(true);
    const res = await desktopBridge.setSetting('chromePath', valueToSave);
    setSaving(false);

    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể lưu cấu hình', message: res.error.message });
      return;
    }

    setChromePath(res.data.chromePath);
    await refreshHealth();
    pushNotification({
      tone: 'success',
      title: valueToSave ? 'Đã lưu đường dẫn Google Chrome' : 'Đã đặt lại tự động phát hiện Chrome',
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card
        title="Cấu hình Google Chrome (Trình duyệt ngoài)"
        subtitle="Ứng dụng mở Facebook Groups trực tiếp bằng Google Chrome trên Windows — không nhúng Facebook vào ứng dụng"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-slate-700">Trạng thái phát hiện hiện tại</div>
              <div className="mt-0.5 break-all font-mono text-xs text-slate-600">
                {systemHealth?.chrome.executablePath ?? systemHealth?.chrome.message ?? '—'}
              </div>
            </div>
            <Badge tone={systemHealth?.chrome.available ? 'success' : 'warning'}>
              {systemHealth?.chrome.available ? 'Khả dụng' : 'Chưa tìm thấy'}
            </Badge>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Đường dẫn chrome.exe tùy chỉnh (để trống để tự động tìm trên Windows)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={chromePath}
                onChange={(e) => setChromePath(e.target.value)}
                placeholder="C:\Program Files\Google\Chrome\Application\chrome.exe"
                className="min-w-[260px] flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleBrowseChrome()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FolderSearch className="h-3.5 w-3.5" />
                Chọn tệp...
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveChromePath(chromePath)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Lưu cấu hình
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveChromePath('')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Dùng tự động phát hiện
            </button>
          </div>
        </div>
      </Card>

      <Card
        title="Thông tin môi trường & lưu trữ cục bộ"
        subtitle="Dữ liệu ứng dụng được lưu hoàn toàn trong thư mục userData của Windows"
      >
        <dl className="divide-y divide-slate-100 text-sm">
          <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
            <dt className="font-medium text-slate-600">Phiên bản ứng dụng</dt>
            <dd className="sm:col-span-2 font-mono text-slate-900">
              {appInfo?.version ?? '0.1.0'} ({appInfo?.isDev ? 'Development' : 'Production'})
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
            <dt className="font-medium text-slate-600">Runtime</dt>
            <dd className="sm:col-span-2 font-mono text-xs text-slate-700">
              Electron {appInfo?.electronVersion ?? '—'} · Node {appInfo?.nodeVersion ?? '—'} · Chromium{' '}
              {appInfo?.chromeVersion ?? '—'}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
            <dt className="font-medium text-slate-600">Thư mục userData</dt>
            <dd className="sm:col-span-2 break-all font-mono text-xs text-slate-700">
              {appInfo?.userDataPath ?? '—'}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
            <dt className="font-medium text-slate-600">Tệp SQLite Database</dt>
            <dd className="sm:col-span-2 break-all font-mono text-xs text-slate-700">
              {appInfo?.databasePath ?? '—'}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
            <dt className="font-medium text-slate-600">Tệp Log ứng dụng</dt>
            <dd className="sm:col-span-2 break-all font-mono text-xs text-slate-700">
              {appInfo?.logFilePath ?? '—'}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
