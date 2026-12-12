import { useEffect, useState } from 'react';
import { Edit3, FolderKanban, Plus, Send, Trash2 } from 'lucide-react';
import type { CampaignDetail, CampaignStatus, CampaignSummary } from '@shared/types';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';
import { desktopBridge } from '@/lib/desktop-bridge';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CampaignFormModal } from './CampaignFormModal';

const STATUS_META: Record<
  CampaignStatus,
  { label: string; tone: 'primary' | 'success' | 'warning' | 'neutral' }
> = {
  active: { label: 'Đang chạy', tone: 'primary' },
  completed: { label: 'Hoàn tất', tone: 'success' },
  draft: { label: 'Bản nháp', tone: 'warning' },
  archived: { label: 'Lưu trữ', tone: 'neutral' },
};

export function CampaignsPage() {
  const campaigns = useBusinessStore((s) => s.campaigns);
  const loading = useBusinessStore((s) => s.campaignsLoading);
  const contents = useBusinessStore((s) => s.contents);
  const groups = useBusinessStore((s) => s.groups);
  const fetchCampaigns = useBusinessStore((s) => s.fetchCampaigns);
  const fetchContents = useBusinessStore((s) => s.fetchContents);
  const fetchGroups = useBusinessStore((s) => s.fetchGroups);
  const fetchDashboardSummary = useBusinessStore((s) => s.fetchDashboardSummary);
  const selectCampaign = useBusinessStore((s) => s.selectCampaign);

  const setActiveNav = useUiStore((s) => s.setActiveNav);
  const pushNotification = useUiStore((s) => s.pushNotification);

  const [formOpen, setFormOpen] = useState(false);
  const [editingDetail, setEditingDetail] = useState<CampaignDetail | null>(null);
  const [deletingCampaign, setDeletingCampaign] = useState<CampaignSummary | null>(null);

  const reload = () => {
    void fetchCampaigns();
    void fetchDashboardSummary();
  };

  useEffect(() => {
    void fetchCampaigns();
    void fetchContents();
    void fetchGroups();
  }, [fetchCampaigns, fetchContents, fetchGroups]);

  const handleOpenEdit = async (summary: CampaignSummary) => {
    const res = await desktopBridge.getCampaign(summary.id);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể tải chiến dịch', message: res.error.message });
      return;
    }
    setEditingDetail(res.data);
    setFormOpen(true);
  };

  const handleLaunchAssistant = async (summary: CampaignSummary) => {
    await selectCampaign(summary.id);
    setActiveNav('publishing');
  };

  const handleConfirmDelete = async () => {
    if (!deletingCampaign) return;
    const res = await desktopBridge.deleteCampaign(deletingCampaign.id);
    setDeletingCampaign(null);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể xóa chiến dịch', message: res.error.message });
      return;
    }
    pushNotification({ tone: 'success', title: 'Đã xóa chiến dịch' });
    reload();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Danh sách chiến dịch ({campaigns.length})
          </h2>
          <p className="text-xs text-slate-500">
            Kết hợp nội dung bài viết với các Facebook Groups mục tiêu để thực hiện đăng bài trong Publishing Assistant.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingDetail(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Tạo chiến dịch
        </button>
      </div>

      {loading && campaigns.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">Đang tải danh sách chiến dịch...</div>
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="Chưa có chiến dịch nào"
          description="Tạo chiến dịch đầu tiên bằng cách chọn một bài viết và danh sách các Facebook Groups bạn muốn đăng."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingDetail(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Tạo chiến dịch đầu tiên
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((camp) => {
            const meta = STATUS_META[camp.status] ?? STATUS_META.active;
            const progressPct =
              camp.totalGroups > 0
                ? Math.round((camp.confirmedCount / camp.totalGroups) * 100)
                : 0;

            return (
              <article
                key={camp.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900">{camp.name}</h3>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-500">
                    Bài viết:{' '}
                    <span className="font-medium text-slate-700">
                      {camp.contentTitle ?? 'Chưa gắn bài viết'}
                    </span>
                  </p>

                  {camp.notes && (
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">{camp.notes}</p>
                  )}

                  {/* Progress bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Tiến độ xác nhận ({camp.confirmedCount}/{camp.totalGroups} nhóm)
                      </span>
                      <span className="font-semibold text-slate-900">{progressPct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-slate-500">
                      <span>Chờ đăng: {camp.pendingCount}</span>
                      <span>Đã xác nhận: {camp.confirmedCount}</span>
                      <span>Bỏ qua: {camp.skippedCount}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void handleLaunchAssistant(camp)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Mở Publishing Assistant
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleOpenEdit(camp)}
                      title="Chỉnh sửa chiến dịch"
                      className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCampaign(camp)}
                      title="Xóa chiến dịch"
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <CampaignFormModal
        open={formOpen}
        editingCampaign={editingDetail}
        contents={contents}
        groups={groups}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          pushNotification({
            tone: 'success',
            title: editingDetail ? 'Đã cập nhật chiến dịch' : 'Đã tạo chiến dịch mới',
          });
          reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingCampaign)}
        title="Xóa chiến dịch"
        message={`Bạn có chắc muốn xóa chiến dịch "${deletingCampaign?.name ?? ''}"?`}
        confirmLabel="Xóa chiến dịch"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingCampaign(null)}
      />
    </div>
  );
}
