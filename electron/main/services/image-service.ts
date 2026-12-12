import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { logger } from './logger';

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGES_PER_CONTENT = 10;

const ALLOWED_IMAGE_EXTENSIONS: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export function getMediaImagesRoot(userDataPath: string): string {
  return path.resolve(userDataPath, 'media', 'images');
}

export function toMediaUrl(relativePath: string): string {
  const posixPath = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  return `gp-media://${encodeURI(posixPath)}`;
}

export function resolveSafeMediaAbsolutePath(
  userDataPath: string,
  relativePath: string
): string {
  const rootDir = getMediaImagesRoot(userDataPath);
  const cleaned = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned || cleaned.includes('\0')) {
    throw new Error('Đường dẫn tệp ảnh không hợp lệ');
  }

  const candidate = path.resolve(rootDir, cleaned);
  const rel = path.relative(rootDir, candidate);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Truy cập tệp ảnh ngoài thư mục media bị từ chối');
  }

  return candidate;
}

export interface CopiedImageResult {
  id: string;
  relativePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}

export function copyImageIntoManagedStorage(
  userDataPath: string,
  contentId: string,
  sourceFilePath: string
): CopiedImageResult {
  const resolvedSource = path.resolve(sourceFilePath);
  if (!fs.existsSync(resolvedSource)) {
    throw new Error(`Không tìm thấy tệp ảnh: ${path.basename(resolvedSource)}`);
  }

  const stat = fs.statSync(resolvedSource);
  if (!stat.isFile()) {
    throw new Error(`Đường dẫn không phải tệp hợp lệ: ${path.basename(resolvedSource)}`);
  }

  if (stat.size <= 0 || stat.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(
      `Tệp "${path.basename(resolvedSource)}" vượt quá giới hạn 10 MB hoặc bị rỗng.`
    );
  }

  const ext = path.extname(resolvedSource).toLowerCase();
  const mimeType = ALLOWED_IMAGE_EXTENSIONS[ext];
  if (!mimeType) {
    throw new Error(
      `Định dạng ảnh không được hỗ trợ (${ext || 'không xác định'}). Chỉ hỗ trợ PNG, JPG, JPEG, WEBP, GIF.`
    );
  }

  const imageId = crypto.randomUUID();
  const contentDir = path.join(getMediaImagesRoot(userDataPath), contentId);
  fs.mkdirSync(contentDir, { recursive: true });

  const storedFileName = `${imageId}${ext}`;
  const destAbsPath = path.join(contentDir, storedFileName);
  fs.copyFileSync(resolvedSource, destAbsPath);

  const relativePath = `${contentId}/${storedFileName}`;

  return {
    id: imageId,
    relativePath,
    fileName: path.basename(resolvedSource),
    mimeType,
    fileSizeBytes: stat.size,
  };
}

export function deleteManagedImageFile(userDataPath: string, relativePath: string): void {
  try {
    const absPath = resolveSafeMediaAbsolutePath(userDataPath, relativePath);
    if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  } catch (error) {
    logger.warn('ImageService', 'Failed to delete managed image file', {
      relativePath,
      error,
    });
  }
}

export function deleteContentMediaFolder(userDataPath: string, contentId: string): void {
  try {
    const folderAbs = resolveSafeMediaAbsolutePath(userDataPath, contentId);
    if (fs.existsSync(folderAbs)) {
      fs.rmSync(folderAbs, { recursive: true, force: true });
    }
  } catch (error) {
    logger.warn('ImageService', 'Failed to delete content media folder', {
      contentId,
      error,
    });
  }
}
