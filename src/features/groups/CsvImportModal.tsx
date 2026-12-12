import { useState } from 'react';
import type { CsvImportPreview } from '@shared/types';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { desktopBridge } from '@/lib/desktop-bridge';
import { useUiStore } from '@/stores/useUiStore';

interface CsvImportModalProps {
  preview: CsvImportPreview | null;
  onClose: () => void;
  onImported: () => void;
}

export function CsvImportModal({ preview, onClose, onImported }: CsvImportModalProps) {
  const pushNotification = useUiStore((s) => s.pushNotification);
  const [committing, setCommitting] = useState(false);

  if (!preview) return null;

  const handleCommit = async () => {
    setCommitting(true);
    const res = await desktopBridge.commitCsvImport(preview.previewId, true);
    setCommitting(false);

    if (!res.ok) {
      pushNotification({
        tone: 'error',
        title: 'Import CSV thất bại',
        message: res.error.message,
      });
      return;
    }

    pushNotification({
      tone: 'success',
      title: `Đã nhập ${res.data.insertedCount} nhóm từ CSV`,
      message:
        res.data.skippedDuplicateCount > 0 || res.data.invalidCount > 0
          ? `Bỏ qua ${res.data.skippedDuplicateCount} nhóm trùng và ${res.data.invalidCount} dòng lỗi.`
          : undefined,
    });
    onImported();
    onClose();
  };

  return (
    <Modal
      open={Boolean(preview)}
      title={`Xem trước Import CSV — ${preview.fileName}`}
      subtitle="Kiểm tra dữ liệu trước khi lưu vào cơ sở dữ liệu cục bộ"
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
            type="button"
            onClick={() => void handleCommit()}
            disabled={committing || preview.validCount === 0}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {committing
              ? 'Đang nhập...'
              : `Xác nhận nhập ${preview.validCount} nhóm hợp lệ`}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Tổng dòng</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {preview.totalRows}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <div className="text-[11px] text-emerald-700">Hợp lệ (sẽ nhập)</div>
            <div className="mt-1 text-lg font-semibold text-emerald-800">
              {preview.validCount}
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <div className="text-[11px] text-amber-700">Trùng lặp (bỏ qua)</div>
            <div className="mt-1 text-lg font-semibold text-amber-800">
              {preview.duplicateInDbCount + preview.duplicateInFileCount}
            </div>
          </div>
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
            <div className="text-[11px] text-rose-700">Không hợp lệ</div>
            <div className="mt-1 text-lg font-semibold text-rose-800">
              {preview.invalidCount}
            </div>
          </div>
        </div>

        <div className="max-h-80 overflow-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-600">
              <tr className="border-b border-slate-200">
                <th className="px-3 py-2 font-medium">Dòng</th>
                <th className="px-3 py-2 font-medium">Tên nhóm</th>
                <th className="px-3 py-2 font-medium">URL</th>
                <th className="px-3 py-2 font-medium">Kết quả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {preview.rows.slice(0, 200).map((row) => (
                <tr key={row.rowNumber} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2 font-mono text-slate-500">{row.rowNumber}</td>
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {row.name || '—'}
                  </td>
                  <td className="max-w-xs truncate px-3 py-2 font-mono text-[11px] text-slate-600">
                    {row.url || '—'}
                  </td>
                  <td className="px-3 py-2">
                    {row.classification === 'valid' && <Badge tone="success">Hợp lệ</Badge>}
                    {row.classification === 'duplicate_in_db' && (
                      <Badge tone="warning">Trùng DB</Badge>
                    )}
                    {row.classification === 'duplicate_in_file' && (
                      <Badge tone="warning">Trùng file</Badge>
                    )}
                    {row.classification === 'invalid' && (
                      <div className="flex flex-col gap-0.5">
                        <Badge tone="danger">Lỗi</Badge>
                        {row.reason && (
                          <span className="text-[11px] text-rose-600">{row.reason}</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
