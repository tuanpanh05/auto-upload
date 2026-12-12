import { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type { CsvImportPreview, FacebookGroup, GroupStatus } from '@shared/types';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';
import { desktopBridge } from '@/lib/desktop-bridge';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GroupFormModal } from './GroupFormModal';
import { CsvImportModal } from './CsvImportModal';

const STATUS_META: Record<
  GroupStatus,
  { label: string; tone: 'success' | 'warning' | 'neutral' }
> = {
  active: { label: 'Hoạt động', tone: 'success' },
  inactive: { label: 'Tạm dừng', tone: 'warning' },
  archived: { label: 'Lưu trữ', tone: 'neutral' },
};

export function GroupsPage() {
  const groups = useBusinessStore((s) => s.groups);
  const categories = useBusinessStore((s) => s.groupCategories);
  const loading = useBusinessStore((s) => s.groupsLoading);
  const fetchGroups = useBusinessStore((s) => s.fetchGroups);
  const fetchDashboardSummary = useBusinessStore((s) => s.fetchDashboardSummary);
  const pushNotification = useUiStore((s) => s.pushNotification);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<GroupStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<FacebookGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<FacebookGroup | null>(null);
  const [csvPreview, setCsvPreview] = useState<CsvImportPreview | null>(null);

  const reload = () => {
    void fetchGroups({ search, status: statusFilter, category: categoryFilter });
    void fetchDashboardSummary();
  };

  useEffect(() => {
    void fetchGroups({ search, status: statusFilter, category: categoryFilter });
  }, [search, statusFilter, categoryFilter, fetchGroups]);

  const handlePickCsv = async () => {
    const res = await desktopBridge.pickAndPreviewCsv();
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi đọc tệp CSV', message: res.error.message });
      return;
    }
    if (!res.data.cancelled) {
      setCsvPreview(res.data);
    }
  };

  const handleExportTemplate = async () => {
    const res = await desktopBridge.exportCsvTemplate();
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi xuất mẫu CSV', message: res.error.message });
      return;
    }
    if (res.data.saved) {
      pushNotification({
        tone: 'success',
        title: 'Đã lưu tệp mẫu CSV',
        message: res.data.filePath,
      });
    }
  };

  const handleOpenChrome = async (group: FacebookGroup) => {
    const res = await desktopBridge.openUrlInChrome(group.url);
    if (!res.ok) {
      pushNotification({
        tone: 'error',
        title: 'Không thể mở Google Chrome',
        message: res.error.message,
      });
    }
  };

  const handleCopyUrl = async (url: string) => {
    const res = await desktopBridge.copyText(url);
    if (res.ok) {
      pushNotification({ tone: 'success', title: 'Đã sao chép URL nhóm' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingGroup) return;
    const res = await desktopBridge.deleteGroup(deletingGroup.id);
    setDeletingGroup(null);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể xóa nhóm', message: res.error.message });
      return;
    }
    pushNotification({ tone: 'success', title: 'Đã xóa Facebook Group' });
    reload();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên nhóm, URL, danh mục..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as GroupStatus | 'all')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Tạm dừng</option>
            <option value="archived">Lưu trữ</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportTemplate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Mẫu CSV
          </button>
          <button
            type="button"
            onClick={() => void handlePickCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingGroup(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Thêm nhóm
          </button>
        </div>
      </div>

      {/* Table */}
      {loading && groups.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">Đang tải danh sách nhóm...</div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Chưa có Facebook Group nào"
          description="Thêm từng Facebook Group hoặc nhập hàng loạt từ tệp CSV để bắt đầu tổ chức danh sách nhóm đăng bài."
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePickCsv()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingGroup(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Thêm nhóm
              </button>
            </div>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Tên nhóm</th>
                  <th className="px-4 py-3 font-medium">Danh mục</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Ghi chú</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {groups.map((group) => {
                  const meta = STATUS_META[group.status] ?? STATUS_META.active;
                  return (
                    <tr key={group.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{group.name}</div>
                        <div className="mt-0.5 max-w-md truncate font-mono text-[11px] text-slate-500">
                          {group.url}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {group.category || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-500">
                        {group.notes || <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => void handleOpenChrome(group)}
                            title="Mở nhóm bằng Google Chrome"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyUrl(group.url)}
                            title="Sao chép URL"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGroup(group);
                              setFormOpen(true);
                            }}
                            title="Chỉnh sửa"
                            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingGroup(group)}
                            title="Xóa nhóm"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <GroupFormModal
        open={formOpen}
        editingGroup={editingGroup}
        existingCategories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={reload}
      />

      <CsvImportModal
        preview={csvPreview}
        onClose={() => setCsvPreview(null)}
        onImported={reload}
      />

      <ConfirmDialog
        open={Boolean(deletingGroup)}
        title="Xóa Facebook Group"
        message={`Bạn có chắc muốn xóa nhóm "${deletingGroup?.name ?? ''}" khỏi danh sách?`}
        confirmLabel="Xóa nhóm"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingGroup(null)}
      />
    </div>
  );
}
