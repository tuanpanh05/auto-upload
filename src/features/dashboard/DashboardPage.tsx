import {
  CheckCircle2,
  Clock,
  Database,
  FileText,
  FolderKanban,
  Globe,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppStore } from '@/stores/useAppStore';
import { useBusinessStore } from '@/stores/useBusinessStore';

const QUICK_START_STEPS = [
  {
    step: '01',
    title: 'Quản lý nội dung & hình ảnh',
    description:
      'Soạn thảo nội dung bài đăng, gắn thẻ phân loại và đính kèm hình ảnh cục bộ trong Content Manager (Sprint 2).',
  },
  {
    step: '02',
    title: 'Tổ chức danh sách Facebook Groups',
    description:
      'Lưu trữ URL nhóm, phân loại nhóm theo chủ đề và nhập danh sách nhóm từ tệp CSV trong Group Manager (Sprint 2).',
  },
  {
    step: '03',
    title: 'Tạo chiến dịch & chuẩn bị bài đăng',
    description:
      'Chọn nội dung và các nhóm mục tiêu trong Campaign Manager để chuẩn bị quy trình đăng bài (Sprint 3).',
  },
  {
    step: '04',
    title: 'Mở Chrome, sao chép & tự xác nhận',
    description:
      'Mở URL nhóm bằng Google Chrome bên ngoài, sao chép nội dung vào clipboard, tự đăng bài trên Facebook và đánh dấu trạng thái Published (User Confirmed).',
  },
] as const;

export function DashboardPage() {
  const appInfo = useAppStore((s) => s.appInfo);
  const systemHealth = useAppStore((s) => s.systemHealth);
  const summary = useBusinessStore((s) => s.summary);

  const metricPlaceholders = [
    {
      label: 'Bài viết đã lưu',
      value: summary.totalContents,
      icon: FileText,
      note: 'Placeholder — Triển khai ở Sprint 2',
    },
    {
      label: 'Facebook Groups',
      value: summary.totalGroups,
      icon: Users,
      note: 'Placeholder — Triển khai ở Sprint 2',
    },
    {
      label: 'Chiến dịch',
      value: summary.totalCampaigns,
      icon: FolderKanban,
      note: 'Placeholder — Triển khai ở Sprint 3',
    },
    {
      label: 'Đã xác nhận đăng (User Confirmed)',
      value: summary.userConfirmedPosts,
      icon: CheckCircle2,
      note: 'Placeholder — Triển khai ở Sprint 3',
    },
  ];

  const dbStatus = systemHealth?.database;
  const chromeStatus = systemHealth?.chrome;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone="primary">Sprint 1 — Foundation</Badge>
            <span className="text-xs text-slate-600">
              Offline-first Desktop Architecture
            </span>
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Nền tảng ứng dụng GROUP PUBLISHER đã sẵn sàng
          </h2>
          <p className="text-xs text-slate-600">
            Các chỉ số nghiệp vụ bên dưới đang ở trạng thái placeholder (chưa có dữ liệu nghiệp vụ)
            và sẽ được kết nối với các màn hình quản lý trong Sprint 2 và Sprint 3.
          </p>
        </div>
      </div>

      {/* Placeholder overview metrics */}
      <section aria-label="Chỉ số tổng quan">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metricPlaceholders.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {metric.label}
                  </span>
                  <Icon className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-slate-900">
                    {metric.value ?? '—'}
                  </span>
                  <span className="text-xs text-slate-400">chưa có dữ liệu</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">{metric.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Real Foundation Diagnostics + Recent Activity */}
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
                  <div className="font-medium text-slate-900">
                    Preload &amp; IPC Layer
                  </div>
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
                  <div className="font-medium text-slate-900">
                    SQLite Database (better-sqlite3)
                  </div>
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
                  <div className="font-medium text-slate-900">
                    Google Chrome (Trình duyệt ngoài)
                  </div>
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
          subtitle="Lịch sử xác nhận đăng bài cục bộ"
        >
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Clock className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-700">
              Chưa có hoạt động nghiệp vụ
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Nhật ký thao tác và trạng thái bài đăng do người dùng xác nhận sẽ hiển thị
              tại đây sau khi triển khai Sprint 3.
            </p>
          </div>
        </Card>
      </div>

      {/* Quick Start Guide */}
      <Card
        title="Hướng dẫn sử dụng nhanh"
        subtitle="Quy trình hỗ trợ đăng bài thủ công an toàn — không tự động hóa thao tác Facebook"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {QUICK_START_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex gap-3.5 rounded-lg border border-slate-100 bg-slate-50/60 p-4"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-600 text-xs font-semibold text-white">
                {item.step}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
