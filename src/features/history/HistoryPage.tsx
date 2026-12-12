import { useEffect, useState } from 'react';
import { History as HistoryIcon, Search } from 'lucide-react';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

const ACTION_LABELS: Record<string, string> = {
  opened_chrome: 'Mở Google Chrome',
  copied_content: 'Sao chép nội dung',
  copied_image: 'Sao chép hình ảnh',
  status_updated: 'Cập nhật trạng thái',
};

function renderStatusBadge(status: string) {
  if (status === 'published_user_confirmed') {
    return <Badge tone="success">Published (User Confirmed)</Badge>;
  }
  if (status === 'skipped') {
    return <Badge tone="neutral">Đã bỏ qua</Badge>;
  }
  return <Badge tone="warning">Chờ đăng</Badge>;
}

export function HistoryPage() {
  const logs = useBusinessStore((s) => s.historyLogs);
  const loading = useBusinessStore((s) => s.historyLoading);
  const fetchHistory = useBusinessStore((s) => s.fetchHistory);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    void fetchHistory({ search, status: statusFilter });
  }, [search, statusFilter, fetchHistory]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo chiến dịch, tên nhóm, ghi chú..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="published_user_confirmed">Published (User Confirmed)</option>
          <option value="pending">Chờ đăng</option>
          <option value="skipped">Đã bỏ qua</option>
        </select>
      </div>

      {loading && logs.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">Đang tải lịch sử...</div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="h-5 w-5" />}
          title="Chưa có lịch sử thao tác nào"
          description="Khi bạn mở Facebook Group bằng Chrome, sao chép nội dung hoặc xác nhận trạng thái đăng bài trong Publishing Assistant, nhật ký sẽ được ghi lại tại đây."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Thời gian</th>
                  <th className="px-4 py-3 font-medium">Chiến dịch</th>
                  <th className="px-4 py-3 font-medium">Facebook Group</th>
                  <th className="px-4 py-3 font-medium">Thao tác</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500">
                      {new Date(entry.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">
                      {entry.campaignName ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800">
                      {entry.groupName ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {ACTION_LABELS[entry.action] ?? entry.action}
                    </td>
                    <td className="px-4 py-3">{renderStatusBadge(entry.status)}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-500">
                      {entry.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
