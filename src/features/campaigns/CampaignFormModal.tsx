import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { CampaignDetail, CampaignStatus, ContentItem, FacebookGroup } from '@shared/types';
import { Modal } from '@/components/ui/Modal';
import { desktopBridge } from '@/lib/desktop-bridge';

interface CampaignFormModalProps {
  open: boolean;
  editingCampaign: CampaignDetail | null;
  contents: ContentItem[];
  groups: FacebookGroup[];
  onClose: () => void;
  onSaved: (campaignId: string) => void;
}

export function CampaignFormModal({
  open,
  editingCampaign,
  contents,
  groups,
  onClose,
  onSaved,
}: CampaignFormModalProps) {
  const [name, setName] = useState('');
  const [contentId, setContentId] = useState<string>('');
  const [status, setStatus] = useState<CampaignStatus>('active');
  const [notes, setNotes] = useState('');
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(new Set());
  const [groupSearch, setGroupSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingCampaign) {
      setName(editingCampaign.name);
      setContentId(editingCampaign.contentId ?? '');
      setStatus(editingCampaign.status);
      setNotes(editingCampaign.notes);
      setSelectedGroupIds(new Set(editingCampaign.items.map((item) => item.groupId)));
    } else {
      setName('');
      setContentId(contents[0]?.id ?? '');
      setStatus('active');
      setNotes('');
      setSelectedGroupIds(new Set());
    }
    setGroupSearch('');
    setFormError(null);
  }, [open, editingCampaign, contents]);

  const filteredGroups = useMemo(() => {
    const q = groupSearch.trim().toLowerCase();
    return groups.filter((g) => {
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.url.toLowerCase().includes(q)
      );
    });
  }, [groups, groupSearch]);

  const toggleGroup = (id: string) => {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFilteredActive = () => {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      for (const g of filteredGroups) {
        if (g.status === 'active') next.add(g.id);
      }
      return next;
    });
  };

  const clearSelected = () => setSelectedGroupIds(new Set());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Vui lòng nhập tên chiến dịch.');
      return;
    }

    setSaving(true);
    const groupIdArray = Array.from(selectedGroupIds);

    if (editingCampaign) {
      const updateRes = await desktopBridge.updateCampaign({
        id: editingCampaign.id,
        name: name.trim(),
        contentId: contentId || null,
        status,
        notes: notes.trim(),
      });
      if (!updateRes.ok) {
        setSaving(false);
        setFormError(updateRes.error.message);
        return;
      }

      const groupsRes = await desktopBridge.setCampaignGroups(editingCampaign.id, groupIdArray);
      setSaving(false);
      if (!groupsRes.ok) {
        setFormError(groupsRes.error.message);
        return;
      }

      onSaved(editingCampaign.id);
      onClose();
      return;
    }

    const createRes = await desktopBridge.createCampaign({
      name: name.trim(),
      contentId: contentId || null,
      groupIds: groupIdArray,
      status,
      notes: notes.trim(),
    });
    setSaving(false);

    if (!createRes.ok) {
      setFormError(createRes.error.message);
      return;
    }

    onSaved(createRes.data.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editingCampaign ? 'Chỉnh sửa chiến dịch' : 'Tạo chiến dịch mới'}
      subtitle="Chọn bài viết và danh sách Facebook Groups mục tiêu"
      onClose={onClose}
      size="xl"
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
            form="campaign-form"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : editingCampaign ? 'Lưu thay đổi' : 'Tạo chiến dịch'}
          </button>
        </>
      }
    >
      <form id="campaign-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Tên chiến dịch <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Chiến dịch giới thiệu sản phẩm tuần 2"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Trạng thái</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CampaignStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Đang chạy (Active)</option>
              <option value="draft">Bản nháp (Draft)</option>
              <option value="completed">Hoàn tất (Completed)</option>
              <option value="archived">Lưu trữ (Archived)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Bài viết sử dụng
          </label>
          <select
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="">— Chưa chọn bài viết —</option>
            {contents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.images.length} ảnh)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Ghi chú chiến dịch</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Mục tiêu, khung giờ đăng gợi ý..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Group Selector */}
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-slate-800">
                Chọn Facebook Groups mục tiêu ({selectedGroupIds.size} nhóm đã chọn)
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={selectAllFilteredActive}
                className="text-blue-600 hover:underline"
              >
                Chọn tất cả nhóm hoạt động
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={clearSelected}
                className="text-slate-500 hover:underline"
              >
                Bỏ chọn hết
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder="Lọc nhanh danh sách nhóm..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
            {filteredGroups.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Không có nhóm nào phù hợp. Hãy thêm nhóm trong Group Manager trước.
              </div>
            ) : (
              filteredGroups.map((group) => (
                <label
                  key={group.id}
                  className="flex cursor-pointer items-center gap-3 px-3 py-2 text-xs hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedGroupIds.has(group.id)}
                    onChange={() => toggleGroup(group.id)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900">{group.name}</div>
                    <div className="truncate text-[11px] text-slate-500">
                      {group.category ? `${group.category} · ` : ''}
                      {group.url}
                    </div>
                  </div>
                </label>
              ))
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
