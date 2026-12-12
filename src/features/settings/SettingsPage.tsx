import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppStore } from '@/stores/useAppStore';

export function SettingsPage() {
  const appInfo = useAppStore((s) => s.appInfo);
  const systemHealth = useAppStore((s) => s.systemHealth);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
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
          <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
            <dt className="font-medium text-slate-600">Google Chrome</dt>
            <dd className="sm:col-span-2 flex flex-col gap-1">
              <div>
                <Badge tone={systemHealth?.chrome.available ? 'success' : 'warning'}>
                  {systemHealth?.chrome.available ? 'Đã tìm thấy' : 'Chưa tìm thấy'}
                </Badge>
              </div>
              <span className="break-all font-mono text-xs text-slate-600">
                {systemHealth?.chrome.executablePath ?? systemHealth?.chrome.message ?? '—'}
              </span>
            </dd>
          </div>
        </dl>
      </Card>

      <Card
        title="Cấu hình nâng cao"
        subtitle="Các tùy chọn chỉnh sửa đường dẫn Chrome và sao lưu dữ liệu sẽ được bổ sung ở Sprint 3–4"
      >
        <p className="text-sm text-slate-600">
          Trong Sprint 1 (Foundation), màn hình Settings hiển thị thông tin chẩn đoán
          thực tế từ Electron Main Process. Chức năng lưu đường dẫn Google Chrome tùy chỉnh
          và Backup/Restore cơ sở dữ liệu sẽ được hoàn thiện ở các Sprint tiếp theo.
        </p>
      </Card>
    </div>
  );
}
