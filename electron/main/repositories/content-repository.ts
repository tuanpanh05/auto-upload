import crypto from 'node:crypto';
import type {
  ContentImage,
  ContentItem,
  ContentListFilter,
  ContentStatus,
  CreateContentInput,
  UpdateContentInput,
} from '@shared/types';
import { getDatabase } from '../database/connection';
import {
  copyImageIntoManagedStorage,
  deleteContentMediaFolder,
  deleteManagedImageFile,
  MAX_IMAGES_PER_CONTENT,
  toMediaUrl,
} from '../services/image-service';

interface ContentRow {
  id: string;
  title: string;
  body: string;
  tags: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface ContentImageRow {
  id: string;
  content_id: string;
  file_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  sort_order: number;
  created_at: string;
}

function parseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

function normalizeTags(tags?: string[]): string[] {
  if (!tags) return [];
  const unique = new Set<string>();
  for (const tag of tags) {
    const cleaned = tag.trim().toLowerCase();
    if (cleaned.length > 0 && cleaned.length <= 40) {
      unique.add(cleaned);
    }
    if (unique.size >= 20) break;
  }
  return Array.from(unique);
}

function mapImageRow(row: ContentImageRow): ContentImage {
  return {
    id: row.id,
    contentId: row.content_id,
    filePath: row.file_path,
    mediaUrl: toMediaUrl(row.file_path),
    fileName: row.file_name,
    mimeType: row.mime_type || '',
    fileSizeBytes: row.file_size_bytes || 0,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

function getImagesForContentIds(contentIds: string[]): Map<string, ContentImage[]> {
  const result = new Map<string, ContentImage[]>();
  if (contentIds.length === 0) return result;

  const db = getDatabase();
  const placeholders = contentIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `
      SELECT id, content_id, file_path, file_name, mime_type, file_size_bytes, sort_order, created_at
      FROM content_images
      WHERE content_id IN (${placeholders})
      ORDER BY sort_order ASC, created_at ASC
    `
    )
    .all(...contentIds) as ContentImageRow[];

  for (const row of rows) {
    const list = result.get(row.content_id) ?? [];
    list.push(mapImageRow(row));
    result.set(row.content_id, list);
  }

  return result;
}

function mapContentRow(row: ContentRow, images: ContentImage[]): ContentItem {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    tags: parseTags(row.tags),
    status: row.status as ContentStatus,
    images,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listContents(filter?: ContentListFilter): ContentItem[] {
  const db = getDatabase();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter?.status && filter.status !== 'all') {
    conditions.push('status = ?');
    params.push(filter.status);
  }

  if (filter?.search && filter.search.trim().length > 0) {
    const pattern = `%${filter.search.trim()}%`;
    conditions.push('(title LIKE ? OR body LIKE ? OR tags LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `
      SELECT id, title, body, tags, status, created_at, updated_at
      FROM contents
      ${whereClause}
      ORDER BY updated_at DESC
    `
    )
    .all(...params) as ContentRow[];

  const imageMap = getImagesForContentIds(rows.map((r) => r.id));
  let items = rows.map((row) => mapContentRow(row, imageMap.get(row.id) ?? []));

  if (filter?.tag && filter.tag.trim().length > 0) {
    const targetTag = filter.tag.trim().toLowerCase();
    items = items.filter((item) => item.tags.includes(targetTag));
  }

  return items;
}

export function getContentById(id: string): ContentItem | null {
  const db = getDatabase();
  const row = db
    .prepare(
      'SELECT id, title, body, tags, status, created_at, updated_at FROM contents WHERE id = ?'
    )
    .get(id) as ContentRow | undefined;

  if (!row) return null;

  const imageMap = getImagesForContentIds([row.id]);
  return mapContentRow(row, imageMap.get(row.id) ?? []);
}

export function createContent(input: CreateContentInput): ContentItem {
  const db = getDatabase();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const tags = normalizeTags(input.tags);
  const status: ContentStatus = input.status ?? 'draft';

  db.prepare(
    `
    INSERT INTO contents (id, title, body, tags, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `
  ).run(id, input.title.trim(), input.body.trim(), JSON.stringify(tags), status, now, now);

  return {
    id,
    title: input.title.trim(),
    body: input.body.trim(),
    tags,
    status,
    images: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function updateContent(input: UpdateContentInput): ContentItem {
  const db = getDatabase();
  const existing = getContentById(input.id);
  if (!existing) {
    throw new Error('Không tìm thấy bài viết cần cập nhật');
  }

  const now = new Date().toISOString();
  const tags = normalizeTags(input.tags);
  const status: ContentStatus = input.status ?? existing.status;

  db.prepare(
    `
    UPDATE contents
    SET title = ?, body = ?, tags = ?, status = ?, updated_at = ?
    WHERE id = ?
  `
  ).run(input.title.trim(), input.body.trim(), JSON.stringify(tags), status, now, input.id);

  const updated = getContentById(input.id);
  if (!updated) {
    throw new Error('Không thể đọc lại bài viết sau khi cập nhật');
  }
  return updated;
}

export function deleteContent(id: string, userDataPath: string): { deleted: boolean } {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM contents WHERE id = ?').run(id);
  if (result.changes > 0) {
    deleteContentMediaFolder(userDataPath, id);
  }
  return { deleted: result.changes > 0 };
}

export function duplicateContent(id: string): ContentItem {
  const existing = getContentById(id);
  if (!existing) {
    throw new Error('Không tìm thấy bài viết cần nhân bản');
  }

  return createContent({
    title: `${existing.title} (Bản sao)`,
    body: existing.body,
    tags: existing.tags,
    status: 'draft',
  });
}

export function attachImagesToContent(
  contentId: string,
  sourceFilePaths: string[],
  userDataPath: string
): ContentImage[] {
  const db = getDatabase();
  const existing = getContentById(contentId);
  if (!existing) {
    throw new Error('Không tìm thấy bài viết để đính kèm hình ảnh');
  }

  const currentCount = existing.images.length;
  if (currentCount + sourceFilePaths.length > MAX_IMAGES_PER_CONTENT) {
    throw new Error(
      `Mỗi bài viết chỉ hỗ trợ tối đa ${MAX_IMAGES_PER_CONTENT} hình ảnh (hiện có ${currentCount}).`
    );
  }

  const copiedImages = sourceFilePaths.map((filePath) =>
    copyImageIntoManagedStorage(userDataPath, contentId, filePath)
  );

  const now = new Date().toISOString();
  let nextSortOrder =
    existing.images.length > 0
      ? Math.max(...existing.images.map((img) => img.sortOrder)) + 1
      : 0;

  const insertStmt = db.prepare(
    `
    INSERT INTO content_images (id, content_id, file_path, file_name, mime_type, file_size_bytes, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `
  );

  const insertTx = db.transaction(() => {
    for (const img of copiedImages) {
      insertStmt.run(
        img.id,
        contentId,
        img.relativePath,
        img.fileName,
        img.mimeType,
        img.fileSizeBytes,
        nextSortOrder,
        now
      );
      nextSortOrder += 1;
    }
    db.prepare('UPDATE contents SET updated_at = ? WHERE id = ?').run(now, contentId);
  });

  try {
    insertTx();
  } catch (err) {
    // Roll back copied files if DB insert fails
    for (const img of copiedImages) {
      deleteManagedImageFile(userDataPath, img.relativePath);
    }
    throw err;
  }

  const updated = getContentById(contentId);
  return updated?.images ?? [];
}

export function removeImageFromContent(
  contentId: string,
  imageId: string,
  userDataPath: string
): { deleted: boolean } {
  const db = getDatabase();
  const row = db
    .prepare('SELECT file_path FROM content_images WHERE id = ? AND content_id = ?')
    .get(imageId, contentId) as { file_path: string } | undefined;

  if (!row) {
    return { deleted: false };
  }

  const now = new Date().toISOString();
  db.transaction(() => {
    db.prepare('DELETE FROM content_images WHERE id = ? AND content_id = ?').run(
      imageId,
      contentId
    );
    db.prepare('UPDATE contents SET updated_at = ? WHERE id = ?').run(now, contentId);
  })();

  deleteManagedImageFile(userDataPath, row.file_path);
  return { deleted: true };
}

export function reorderContentImages(
  contentId: string,
  orderedImageIds: string[]
): ContentImage[] {
  const db = getDatabase();
  const now = new Date().toISOString();
  const updateStmt = db.prepare(
    'UPDATE content_images SET sort_order = ? WHERE id = ? AND content_id = ?'
  );

  db.transaction(() => {
    orderedImageIds.forEach((imageId, index) => {
      updateStmt.run(index, imageId, contentId);
    });
    db.prepare('UPDATE contents SET updated_at = ? WHERE id = ?').run(now, contentId);
  })();

  const updated = getContentById(contentId);
  return updated?.images ?? [];
}
