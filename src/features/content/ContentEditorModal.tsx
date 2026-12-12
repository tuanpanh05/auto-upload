import React, { useEffect, useState } from 'react';
import type { ContentImage, ContentItem, ContentStatus } from '@shared/types';
import { Modal } from '@/components/ui/Modal';
import { desktopBridge } from '@/lib/desktop-bridge';
import { ImageGalleryManager } from './ImageGalleryManager';

interface ContentEditorModalProps {
  open: boolean;
  editingItem: ContentItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ContentEditorModal({
  open,
  editingItem,
  onClose,
  onSaved,
}: ContentEditorModalProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [status, setStatus] = useState<ContentStatus>('ready');
  const [images, setImages] = useState<ContentImage[]>([]);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setBody(editingItem.body);
      setTagsInput(editingItem.tags.join(', '));
      setStatus(editingItem.status);
      setImages(editingItem.images);
      setCreatedId(editingItem.id);
    } else {
      setTitle('');
      setBody('');
      setTagsInput('');
      setStatus('ready');
      setImages([]);
      setCreatedId(null);
    }
    setFormError(null);
  }, [open, editingItem]);

  const activeId = editingItem?.id ?? createdId;

  const parseTags = (raw: string): string[] =>
    raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Vui lòng nhập tiêu đề bài viết.');
      return;
    }
    if (!body.trim()) {
      setFormError('Vui lòng nhập nội dung bài viết.');
      return;
    }

    setSaving(true);
    const payload = {
      title: title.trim(),
      body: body.trim(),
      tags: parseTags(tagsInput),
      status,
    };

    const res = activeId
      ? await desktopBridge.updateContent({ id: activeId, ...payload })
      : await desktopBridge.createContent(payload);

    setSaving(false);

    if (!res.ok) {
      setFormError(res.error.message);
      return;
    }

    setCreatedId(res.data.id);
    setImages(res.data.images);
    onSaved();
    onClose();
  };

  return (
    <Modal
      open={open}
      title={activeId ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
      subtitle="Nội dung và hình ảnh được lưu cục bộ trong SQLite & thư mục dữ liệu ứng dụng"
      onClose={onClose}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Đóng
          </button>
          <button
            type="submit"
            form="content-editor-form"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : activeId ? 'Lưu thay đổi' : 'Tạo bài viết'}
          </button>
        </>
      }
    >
      <form id="content-editor-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Tiêu đề bài viết <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Chương trình ưu đãi tháng 12..."
              maxLength={200}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Trạng thái</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContentStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="ready">Sẵn sàng đăng (Ready)</option>
              <option value="draft">Bản nháp (Draft)</option>
              <option value="archived">Lưu trữ (Archived)</option>
            </select>
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700">
              Nội dung bài đăng <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-slate-400">{body.length} ký tự</span>
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={8}
            placeholder="Nhập nội dung bài viết sẽ dùng để sao chép và dán lên Facebook Group..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Thẻ phân loại (phân cách bằng dấu phẩy)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="marketing, khuyen-mai, san-pham-moi"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {activeId ? (
          <ImageGalleryManager
            contentId={activeId}
            images={images}
            onImagesChanged={(updated) => {
              setImages(updated);
              onSaved();
            }}
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
            Sau khi bấm <strong>Tạo bài viết</strong>, bạn có thể mở lại bài viết để đính kèm tối đa 10 hình ảnh.
          </div>
        )}
      </form>
    </Modal>
  );
}
