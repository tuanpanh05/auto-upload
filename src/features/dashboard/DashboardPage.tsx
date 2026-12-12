import { useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  FileText,
  FolderKanban,
  Globe,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppStore } from '@/stores/useAppStore';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';

const QUICK_START_STEPS = [
  {
    step: '01',
    title: 'Soạn bài viết & đính kèm ảnh',
    description:
      'Tạo nội dung mẫu và đính kèm hình ảnh cục bộ trong Content Manager.',
    nav: 'content' as const,
  },
  {
    step: '02',
    title: 'Quản lý Facebook Groups',
    description:
      'Thêm từng nhóm hoặc nhập danh sách nhóm hàng loạt bằng tệp CSV trong Group Manager.',
    nav: 'groups' as const,
  },
  {
    step: '03',
    title: 'Tạo chiến dịch đăng bài',
    description:
      'Chọn bài viết và các nhóm mục tiêu cần đăng trong Campaign Manager.',
    nav: 'campaigns' as const,
  },
  {
    step: '04',
    title: 'Mở Chrome, sao chép & xác nhận',
    description:
      'Mở từng nhóm bằng Google Chrome, copy nội dung/ảnh, đăng thủ công và đánh dấu Published (User Confirmed).',
    nav: 'publishing' as const,
  },
] as const;

export function DashboardPage() {
  const appInfo = useAppStore((s) => s.appInfo);
  const systemHealth = useAppStore((s) => s.systemHealth);
  const summary = useBusinessStore((s) => s.dashboardSummary);
  const fetchDashboardSummary = useBusinessStore((s) => s.fetchDashboardSummary);
  const setActiveNav = useUiStore((s) => s.setActiveNav);

  useEffect(() => {
    void fetchDashboardSummary();
  }, [fetchDashboardSummary]);

  const metrics = [
    {
      label: 'Bài viết đã lưu',
      value: summary?.totalContents ?? 0,
      icon: FileText,
      nav: 'content' as const,
    },
    {
      label: 'Facebook Groups',
      value: summary?.totalGroups ?? 0,
      icon: Users,
      nav: 'groups' as const,
    },
    {
      label: 'Chiến dịch',
      value: summary?.totalCampaigns ?? 0,
      icon: FolderKanban,
      nav: 'campaigns' as const,
    },
    {
      label: 'Đã xác nhận đăng (User Confirmed)',
      value: summary?.userConfirmedPosts ?? 0,
      icon: CheckCircle2,
      nav: 'history' as const,
    },
  ];

  const dbStatus = systemHealth?.database;
  const chromeStatus = systemHealth?.chrome;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Metrics */}
      <section aria-label="Chỉ số tổng quan">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <button
                key={metric.label}
                type="button"
                onClick={() => setActiveNav(metric.nav)}
                className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50/20"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {metric.label}
                  </span>
                  <Icon className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-3 text-2xl font-semibold text-slate-900">
                  {metric.value}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Diagnostics + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          title="Trạng thái nền tảng hệ thống"
          subtitle="Dữ liệu kiểm tra thực tế từ Main Process qua Preload IPC"
          className="lg:col-span-2"
        >
          <div className="divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-3 first:pt-0">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <div>
                  <div className="font-medium text-slate-900">Preload &amp; IPC Layer</div>
                  <div className="text-xs text-slate-500">
                    contextIsolation: true · nodeIntegration: false · sandbox: true
                  </div>
                </div>
              </div>
              <Badge tone={systemHealth?.ipcConnected ? 'success' : 'warning'}>
                {systemHealth?.ipcConnected ? 'Đã kết nối' : 'Chưa kết nối'}
              </Badge>
            </div>

            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2.5">
                <Database className="h-4 w-4 text-emerald-600" />
                <div className="min-w-0">
                  <div className="font-medium text-slate-900">SQLite Database (better-sqlite3)</div>
                  <div className="truncate text-xs text-slate-500">
                    {dbStatus?.path || 'Chưa xác định đường dẫn'}
                  </div>
                </div>
              </div>
              <Badge tone={dbStatus?.status === 'ready' ? 'success' : 'danger'}>
                {dbStatus?.status === 'ready'
                  ? `Sẵn sàng · ${dbStatus.tableCount} bảng · v${dbStatus.schemaVersion}`
                  : 'Lỗi khởi tạo'}
              </Badge>
            </div>

            <div className="flex items-center justify-between py-3 last:pb-0">
              <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-slate-600" />
                <div className="min-w-0">
                  <div className="font-medium text-slate-900">Google Chrome (Trình duyệt ngoài)</div>
                  <div className="truncate text-xs text-slate-500">
                    {chromeStatus?.executablePath ??
                      chromeStatus?.message ??
                      'Đang kiểm tra trình duyệt...'}
                  </div>
                </div>
              </div>
              <Badge tone={chromeStatus?.available ? 'success' : 'warning'}>
                {chromeStatus?.available ? 'Khả dụng' : 'Chưa tìm thấy'}
              </Badge>
            </div>
          </div>

          {appInfo && (
            <div className="mt-4 rounded-lg bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
              <span className="font-medium text-slate-700">Thư mục userData:</span>{' '}
              <span className="font-mono break-all">{appInfo.userDataPath}</span>
            </div>
          )}
        </Card>

        <Card
          title="Hoạt động gần đây"
          subtitle="Nhật ký thao tác cục bộ mới nhất"
          action={
            <button
              type="button"
              onClick={() => setActiveNav('history')}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Xem tất cả
            </button>
          }
        >
          {!summary || summary.recentLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Clock className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-700">
                Chưa có hoạt động nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Bắt đầu một chiến dịch trong Publishing Assistant để theo dõi lịch sử tại đây.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {summary.recentLogs.slice(0, 6).map((log) => (
                <li key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-800">
                      {log.groupName ?? log.campaignName ?? 'Thao tác'}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {new Date(log.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {log.status === 'published_user_confirmed'
                      ? 'Published (User Confirmed)'
                      : log.action}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Quick Start */}
      <Card
        title="Quy trình sử dụng nhanh"
        subtitle="Nhấn vào từng bước để mở nhanh module tương ứng"
        action={
          <button
            type="button"
            onClick={() => setActiveNav('publishing')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Send className="h-3.5 w-3.5" />
            Publishing Assistant
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {QUICK_START_STEPS.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveNav(item.nav)}
              className="flex gap-3.5 rounded-lg border border-slate-100 bg-slate-50/60 p-4 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-600 text-xs font-semibold text-white">
                {item.step}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
