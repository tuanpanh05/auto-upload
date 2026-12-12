import { ArrowLeft, ArrowRight, FolderOpen, ImagePlus, Trash2 } from 'lucide-react';
import type { ContentImage } from '@shared/types';
import { desktopBridge } from '@/lib/desktop-bridge';
import { useUiStore } from '@/stores/useUiStore';

interface ImageGalleryManagerProps {
  contentId: string;
  images: ContentImage[];
  onImagesChanged: (images: ContentImage[]) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageGalleryManager({
  contentId,
  images,
  onImagesChanged,
}: ImageGalleryManagerProps) {
  const pushNotification = useUiStore((s) => s.pushNotification);

  const handleAttach = async () => {
    const res = await desktopBridge.attachImages(contentId);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể đính kèm ảnh', message: res.error.message });
      return;
    }
    onImagesChanged(res.data);
  };

  const handleRemove = async (imageId: string) => {
    const res = await desktopBridge.removeImage(contentId, imageId);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể xóa ảnh', message: res.error.message });
      return;
    }
    onImagesChanged(images.filter((img) => img.id !== imageId));
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    const res = await desktopBridge.reorderImages(
      contentId,
      reordered.map((img) => img.id)
    );
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không thể sắp xếp ảnh', message: res.error.message });
      return;
    }
    onImagesChanged(res.data);
  };

  const handleReveal = async (relativePath: string) => {
    const res = await desktopBridge.revealMediaInFolder(relativePath);
    if (!res.ok) {
      pushNotification({ tone: 'error', title: 'Không mở được thư mục', message: res.error.message });
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-slate-800">
            Hình ảnh đính kèm ({images.length}/10)
          </h3>
          <p className="text-[11px] text-slate-500">
            Ảnh được sao chép an toàn vào thư mục dữ liệu ứng dụng (PNG, JPG, WEBP, GIF, tối đa 10 MB/ảnh).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleAttach()}
          disabled={images.length >= 10}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          Thêm ảnh
        </button>
      </div>

      {images.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white py-6 text-center text-xs text-slate-400">
          Chưa có hình ảnh nào được đính kèm cho bài viết này.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="group overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              <div className="relative aspect-square bg-slate-100">
                <img
                  src={img.mediaUrl}
                  alt={img.fileName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-2">
                <div className="truncate text-[11px] font-medium text-slate-700" title={img.fileName}>
                  {img.fileName}
                </div>
                <div className="text-[10px] text-slate-400">
                  {formatBytes(img.fileSizeBytes)}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => void handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="Đưa lên trước"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMove(idx, 1)}
                      disabled={idx === images.length - 1}
                      title="Đưa ra sau"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => void handleReveal(img.filePath)}
                      title="Mở trong thư mục"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <FolderOpen className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemove(img.id)}
                      title="Xóa ảnh"
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
