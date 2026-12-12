import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Info,
  Send,
  SkipForward,
} from 'lucide-react';
import type { CampaignGroupItem, CampaignItemStatus } from '@shared/types';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';
import { desktopBridge } from '@/lib/desktop-bridge';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

const ITEM_STATUS_META: Record<
  CampaignItemStatus,
  { label: string; tone: 'warning' | 'success' | 'neutral' }
> = {
  pending: { label: 'Chờ đăng', tone: 'warning' },
  published_user_confirmed: { label: 'Published (User Confirmed)', tone: 'success' },
  skipped: { label: 'Đã bỏ qua', tone: 'neutral' },
};

export function PublishingPage() {
  const campaigns = useBusinessStore((s) => s.campaigns);
  const activeCampaignId = useBusinessStore((s) => s.activeCampaignId);
  const activeCampaign = useBusinessStore((s) => s.activeCampaign);
  const fetchCampaigns = useBusinessStore((s) => s.fetchCampaigns);
  const selectCampaign = useBusinessStore((s) => s.selectCampaign);
  const refreshActiveCampaign = useBusinessStore((s) => s.refreshActiveCampaign);
  const fetchDashboardSummary = useBusinessStore((s) => s.fetchDashboardSummary);

  const setActiveNav = useUiStore((s) => s.setActiveNav);
  const pushNotification = useUiStore((s) => s.pushNotification);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignItemStatus>('all');
  const [noteInput, setNoteInput] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    void fetchCampaigns();
  }, [fetchCampaigns]);

  useEffect(() => {
    if (!activeCampaignId && campaigns.length > 0) {
      void selectCampaign(campaigns[0].id);
    }
  }, [activeCampaignId, campaigns, selectCampaign]);

  const filteredItems = useMemo(() => {
    if (!activeCampaign) return [];
    if (statusFilter === 'all') return activeCampaign.items;
    return activeCampaign.items.filter((item) => item.status === statusFilter);
  }, [activeCampaign, statusFilter]);

  const selectedItem: CampaignGroupItem | null = useMemo(() => {
    if (!activeCampaign || activeCampaign.items.length === 0) return null;
    if (selectedItemId) {
      const found = activeCampaign.items.find((i) => i.id === selectedItemId);
      if (found) return found;
    }
    return filteredItems[0] ?? activeCampaign.items[0] ?? null;
  }, [activeCampaign, filteredItems, selectedItemId]);

  useEffect(() => {
    setNoteInput(selectedItem?.notes ?? '');
  }, [selectedItem?.id, selectedItem?.notes]);

  const handleOpenChrome = async (item: CampaignGroupItem) => {
    const res = await desktopBridge.openUrlInChrome(item.groupUrl);
    if (!res.ok) {
      pushNotification({
        tone: 'error',
        title: 'Không thể mở Google Chrome',
        message: res.error.message,
      });
      return;
    }
    await desktopBridge.recordPublishingAction(item.id, 'opened_chrome', item.groupUrl);
    pushNotification({
      tone: 'info',
      title: 'Đã mở Facebook Group trong Google Chrome',
      message: item.groupName,
    });
  };

  const handleCopyContent = async (item: CampaignGroupItem) => {
    if (!activeCampaign?.content) return;
    const res = await desktopBridge.copyText(activeCampaign.content.body);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi sao chép', message: res.error.message });
      return;
    }
    await desktopBridge.recordPublishingAction(item.id, 'copied_content');
    pushNotification({
      tone: 'success',
      title: 'Đã sao chép nội dung bài viết vào clipboard',
    });
  };

  const handleCopyImage = async (item: CampaignGroupItem, relativePath: string, fileName: string) => {
    const res = await desktopBridge.copyImage(relativePath);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi sao chép ảnh', message: res.error.message });
      return;
    }
    await desktopBridge.recordPublishingAction(item.id, 'copied_image', fileName);
    pushNotification({
      tone: 'success',
      title: `Đã sao chép ảnh "${fileName}" vào clipboard`,
      message: 'Bạn có thể nhấn Ctrl+V trực tiếp vào khung đăng bài trên Facebook.',
    });
  };

  const handleRevealImage = async (relativePath: string) => {
    const res = await desktopBridge.revealMediaInFolder(relativePath);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không mở được thư mục', message: res.error.message });
    }
  };

  const handleUpdateStatus = async (item: CampaignGroupItem, status: CampaignItemStatus) => {
    setUpdatingStatus(true);
    const res = await desktopBridge.updatePublishingItemStatus(item.id, status, noteInput);
    setUpdatingStatus(false);

    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể cập nhật trạng thái', message: res.error.message });
      return;
    }

    await refreshActiveCampaign();
    void fetchCampaigns();
    void fetchDashboardSummary();

    if (status === 'published_user_confirmed') {
      pushNotification({
        tone: 'success',
        title: 'Đã ghi nhận: Published (User Confirmed)',
        message: item.groupName,
      });
      // Advance to next pending group automatically
      const nextPending = activeCampaign?.items.find(
        (other) => other.id !== item.id && other.status === 'pending'
      );
      if (nextPending) {
        setSelectedItemId(nextPending.id);
      }
    } else if (status === 'skipped') {
      pushNotification({ tone: 'info', title: 'Đã bỏ qua nhóm', message: item.groupName });
    }
  };

  if (campaigns.length === 0) {
    return (
      <div className="mx-auto max-w-4xl">
        <EmptyState
          icon={<Send className="h-5 w-5" />}
          title="Chưa có chiến dịch để thực hiện đăng bài"
          description="Hãy tạo ít nhất một chiến dịch (gồm bài viết và danh sách Facebook Groups) trong Campaign Manager trước khi sử dụng Publishing Assistant."
          action={
            <button
              type="button"
              onClick={() => setActiveNav('campaigns')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Đi tới Campaign Manager
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Campaign Selector & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-700">Chiến dịch:</label>
          <select
            value={activeCampaignId ?? ''}
            onChange={(e) => {
              setSelectedItemId(null);
              void selectCampaign(e.target.value);
            }}
            className="min-w-[260px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.confirmedCount}/{c.totalGroups})
              </option>
            ))}
          </select>
        </div>

        {activeCampaign && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="warning">Chờ đăng: {activeCampaign.pendingCount}</Badge>
            <Badge tone="success">Đã xác nhận: {activeCampaign.confirmedCount}</Badge>
            <Badge tone="neutral">Bỏ qua: {activeCampaign.skippedCount}</Badge>
          </div>
        )}
      </div>

      {/* Main 2-column Publishing Workspace */}
      {activeCampaign && activeCampaign.items.length === 0 ? (
        <EmptyState
          icon={<Send className="h-5 w-5" />}
          title="Chiến dịch này chưa có Facebook Group nào"
          description="Hãy mở Campaign Manager để thêm các nhóm mục tiêu vào chiến dịch này."
          action={
            <button
              type="button"
              onClick={() => setActiveNav('campaigns')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Chỉnh sửa chiến dịch
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Target Groups List */}
          <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <span className="text-xs font-semibold text-slate-800">
                Nhóm mục tiêu ({filteredItems.length})
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | CampaignItemStatus)}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
              >
                <option value="all">Tất cả</option>
                <option value="pending">Chờ đăng</option>
                <option value="published_user_confirmed">Đã xác nhận</option>
                <option value="skipped">Đã bỏ qua</option>
              </select>
            </div>

            <div className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">
              {filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                const meta = ITEM_STATUS_META[item.status] ?? ITEM_STATUS_META.pending;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    className={`flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors ${
                      isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 line-clamp-1">
                        {item.groupName}
                      </span>
                      <Badge tone={meta.tone} className="shrink-0 text-[10px]">
                        {item.status === 'published_user_confirmed'
                          ? 'Đã xác nhận'
                          : meta.label}
                      </Badge>
                    </div>
                    {item.groupCategory && (
                      <span className="text-[11px] text-slate-500">{item.groupCategory}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Assisted Manual Publishing Panel */}
          <div className="space-y-4 lg:col-span-8">
            {selectedItem && (
              <>
                {/* Group Header + Chrome Action */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                          {selectedItem.groupName}
                        </h2>
                        <Badge tone={ITEM_STATUS_META[selectedItem.status].tone}>
                          {ITEM_STATUS_META[selectedItem.status].label}
                        </Badge>
                      </div>
                      <p className="mt-1 break-all font-mono text-xs text-slate-500">
                        {selectedItem.groupUrl}
                      </p>
                      {selectedItem.groupNotes && (
                        <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                          <strong>Lưu ý nội quy nhóm:</strong> {selectedItem.groupNotes}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleOpenChrome(selectedItem)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Mở nhóm bằng Google Chrome
                    </button>
                  </div>
                </div>

                {/* Prepared Content & Images */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Nội dung chuẩn bị:{' '}
                        {activeCampaign?.content?.title ?? 'Chưa gắn bài viết cho chiến dịch'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Sao chép nội dung và hình ảnh, sau đó dán trực tiếp vào khung đăng bài trên Facebook.
                      </p>
                    </div>

                    {activeCampaign?.content && (
                      <button
                        type="button"
                        onClick={() => void handleCopyContent(selectedItem)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Sao chép nội dung
                      </button>
                    )}
                  </div>

                  {activeCampaign?.content ? (
                    <div className="mt-4 space-y-4">
                      <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
                        {activeCampaign.content.body}
                      </div>

                      {activeCampaign.content.images.length > 0 && (
                        <div>
                          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <ImageIcon className="h-3.5 w-3.5" />
                            Hình ảnh đính kèm ({activeCampaign.content.images.length})
                          </div>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {activeCampaign.content.images.map((img) => (
                              <div
                                key={img.id}
                                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                              >
                                <img
                                  src={img.mediaUrl}
                                  alt={img.fileName}
                                  className="h-24 w-full object-cover"
                                />
                                <div className="flex items-center justify-between gap-1 p-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopyImage(selectedItem, img.filePath, img.fileName)
                                    }
                                    className="flex-1 rounded bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                                  >
                                    Copy ảnh
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleRevealImage(img.filePath)}
                                    title="Mở thư mục chứa ảnh"
                                    className="rounded p-1 text-slate-500 hover:bg-slate-100"
                                  >
                                    <FolderOpen className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-slate-500">
                      Chiến dịch này chưa chọn bài viết. Hãy vào Campaign Manager để gắn bài viết.
                    </p>
                  )}
                </div>

                {/* User Confirmation Box */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-start gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>
                      <strong>Xác nhận thủ công:</strong> Sau khi bạn tự dán nội dung và đăng bài
                      trên Google Chrome, hãy quay lại đây để đánh dấu trạng thái. Trạng thái{' '}
                      <strong>Published (User Confirmed)</strong> là trạng thái do người dùng tự
                      xác nhận, không phải trạng thái được Facebook xác minh.
                    </span>
                  </div>

                  <div className="mb-3">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Ghi chú thao tác (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Ví dụ: Đã đăng và chờ admin duyệt bài..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() =>
                        void handleUpdateStatus(selectedItem, 'published_user_confirmed')
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Xác nhận đã đăng (Published — User Confirmed)
                    </button>

                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleUpdateStatus(selectedItem, 'skipped')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <SkipForward className="h-4 w-4" />
                      Bỏ qua
                    </button>

                    {selectedItem.status !== 'pending' && (
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => void handleUpdateStatus(selectedItem, 'pending')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Đặt lại Chờ đăng
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
