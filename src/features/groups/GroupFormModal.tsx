import React, { useEffect, useState } from 'react';
import type { FacebookGroup, GroupStatus } from '@shared/types';
import { Modal } from '@/components/ui/Modal';
import { desktopBridge } from '@/lib/desktop-bridge';

interface GroupFormModalProps {
  open: boolean;
  editingGroup: FacebookGroup | null;
  existingCategories: string[];
  onClose: () => void;
  onSaved: () => void;
}

export function GroupFormModal({
  open,
  editingGroup,
  existingCategories,
  onClose,
  onSaved,
}: GroupFormModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<GroupStatus>('active');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingGroup) {
      setName(editingGroup.name);
      setUrl(editingGroup.url);
      setCategory(editingGroup.category);
      setNotes(editingGroup.notes);
      setStatus(editingGroup.status);
    } else {
      setName('');
      setUrl('');
      setCategory('');
      setNotes('');
      setStatus('active');
    }
    setFormError(null);
  }, [open, editingGroup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !url.trim()) {
      setFormError('Vui lòng nhập đầy đủ Tên nhóm và URL Facebook Group.');
      return;
    }

    setSaving(true);
    const payload = {
      name: name.trim(),
      url: url.trim(),
      category: category.trim(),
      notes: notes.trim(),
      status,
    };

    const res = editingGroup
      ? await desktopBridge.updateGroup({ id: editingGroup.id, ...payload })
      : await desktopBridge.createGroup(payload);

    setSaving(false);

    if (!res.ok) {
      setFormError(res.error.message);
      return;
    }

    onSaved();
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editingGroup ? 'Chỉnh sửa Facebook Group' : 'Thêm Facebook Group'}
      subtitle="URL sẽ được chuẩn hóa tự động và kiểm tra trùng lặp"
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="group-form"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : editingGroup ? 'Lưu thay đổi' : 'Thêm nhóm'}
          </button>
        </>
      }
    >
      <form id="group-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {formError}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Tên Facebook Group <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ví dụ: Cộng đồng Marketing Thực Chiến"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            URL nhóm <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.facebook.com/groups/ten-hoac-id-nhom"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Danh mục</label>
            <input
              type="text"
              list="group-categories-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Marketing, Bất động sản, Tuyển dụng..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <datalist id="group-categories-list">
              {existingCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Trạng thái</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as GroupStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="active">Đang hoạt động (Active)</option>
              <option value="inactive">Tạm dừng (Inactive)</option>
              <option value="archived">Lưu trữ (Archived)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Ghi chú nội quy nhóm
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Ví dụ: Không đăng link rút gọn, cần duyệt bài bởi admin..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </form>
    </Modal>
  );
}
