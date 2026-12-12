import { useEffect, useState } from 'react';
import {
  Copy,
  Edit3,
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { ContentItem, ContentStatus } from '@shared/types';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useUiStore } from '@/stores/useUiStore';
import { desktopBridge } from '@/lib/desktop-bridge';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ContentEditorModal } from './ContentEditorModal';

const STATUS_META: Record<
  ContentStatus,
  { label: string; tone: 'success' | 'warning' | 'neutral' }
> = {
  ready: { label: 'Sẵn sàng', tone: 'success' },
  draft: { label: 'Bản nháp', tone: 'warning' },
  archived: { label: 'Lưu trữ', tone: 'neutral' },
};

export function ContentPage() {
  const contents = useBusinessStore((s) => s.contents);
  const loading = useBusinessStore((s) => s.contentsLoading);
  const fetchContents = useBusinessStore((s) => s.fetchContents);
  const fetchDashboardSummary = useBusinessStore((s) => s.fetchDashboardSummary);
  const pushNotification = useUiStore((s) => s.pushNotification);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'all'>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ContentItem | null>(null);

  const reload = () => {
    void fetchContents({ search, status: statusFilter });
    void fetchDashboardSummary();
  };

  useEffect(() => {
    void fetchContents({ search, status: statusFilter });
  }, [search, statusFilter, fetchContents]);

  const handleDuplicate = async (item: ContentItem) => {
    const res = await desktopBridge.duplicateContent(item.id);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi nhân bản', message: res.error.message });
      return;
    }
    pushNotification({ tone: 'success', title: 'Đã nhân bản bài viết' });
    reload();
  };

  const handleCopyBody = async (item: ContentItem) => {
    const res = await desktopBridge.copyText(item.body);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Lỗi sao chép', message: res.error.message });
      return;
    }
    pushNotification({ tone: 'success', title: 'Đã sao chép nội dung vào clipboard' });
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    const res = await desktopBridge.deleteContent(deletingItem.id);
    setDeletingItem(null);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể xóa bài viết', message: res.error.message });
      return;
    }
    pushNotification({ tone: 'success', title: 'Đã xóa bài viết' });
    reload();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tiêu đề, nội dung, thẻ..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ContentStatus | 'all')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="ready">Sẵn sàng</option>
            <option value="draft">Bản nháp</option>
            <option value="archived">Lưu trữ</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setEditorOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Tạo bài viết
        </button>
      </div>

      {/* Content List */}
      {loading && contents.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">Đang tải danh sách bài viết...</div>
      ) : contents.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="Chưa có bài viết nào"
          description="Tạo bài viết đầu tiên để lưu nội dung mẫu, gắn thẻ phân loại và đính kèm hình ảnh cho các chiến dịch đăng bài."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Tạo bài viết đầu tiên
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {contents.map((item) => {
            const meta = STATUS_META[item.status] ?? STATUS_META.draft;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                      {item.title}
                    </h3>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>

                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-600 line-clamp-4">
                    {item.body}
                  </p>

                  {item.images.length > 0 && (
                    <div className="mt-3 flex items-center gap-2">
                      {item.images.slice(0, 4).map((img) => (
                        <img
                          key={img.id}
                          src={img.mediaUrl}
                          alt={img.fileName}
                          className="h-12 w-12 rounded-md border border-slate-200 object-cover"
                        />
                      ))}
                      {item.images.length > 4 && (
                        <span className="flex h-12 w-12 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                          +{item.images.length - 4}
                        </span>
                      )}
                    </div>
                  )}

                  {item.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <ImageIcon className="h-3.5 w-3.5" />
                      {item.images.length} ảnh
                    </span>
                    <span>
                      Cập nhật: {new Date(item.updatedAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopyBody(item)}
                      title="Sao chép nội dung"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(item)}
                      title="Nhân bản bài viết"
                      className="rounded-lg px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                    >
                      Nhân bản
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setEditorOpen(true);
                      }}
                      title="Chỉnh sửa & quản lý ảnh"
                      className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      title="Xóa bài viết"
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

      <ContentEditorModal
        open={editorOpen}
        editingItem={editingItem}
        onClose={() => setEditorOpen(false)}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="Xóa bài viết"
        message={`Bạn có chắc muốn xóa bài viết "${deletingItem?.title ?? ''}"? Toàn bộ hình ảnh đính kèm của bài viết này cũng sẽ bị xóa khỏi lưu trữ cục bộ.`}
        confirmLabel="Xóa bài viết"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
}
