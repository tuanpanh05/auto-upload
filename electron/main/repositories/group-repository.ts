import crypto from 'node:crypto';
import type {
  CreateGroupInput,
  CsvImportCommitResult,
  CsvPreviewRow,
  FacebookGroup,
  GroupListFilter,
  GroupListResponse,
  GroupStatus,
  UpdateGroupInput,
} from '@shared/types';
import { getDatabase } from '../database/connection';
import { normalizeFacebookGroupUrl } from '../services/group-url';

interface GroupRow {
  id: string;
  name: string;
  url: string;
  normalized_url: string;
  category: string;
  notes: string;
  status: string;
  created_at: string;
  updated_at: string;
}

function mapGroupRow(row: GroupRow): FacebookGroup {
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    normalizedUrl: row.normalized_url,
    category: row.category,
    notes: row.notes,
    status: row.status as GroupStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getAllNormalizedGroupUrls(): Set<string> {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT normalized_url FROM facebook_groups WHERE normalized_url != ''")
    .all() as Array<{ normalized_url: string }>;
  return new Set(rows.map((r) => r.normalized_url));
}

export function listGroups(filter?: GroupListFilter): GroupListResponse {
  const db = getDatabase();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter?.status && filter.status !== 'all') {
    conditions.push('status = ?');
    params.push(filter.status);
  }

  if (filter?.category && filter.category.trim().length > 0 && filter.category !== 'all') {
    conditions.push('category = ?');
    params.push(filter.category.trim());
  }

  if (filter?.search && filter.search.trim().length > 0) {
    const pattern = `%${filter.search.trim()}%`;
    conditions.push('(name LIKE ? OR url LIKE ? OR category LIKE ? OR notes LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `
      SELECT id, name, url, normalized_url, category, notes, status, created_at, updated_at
      FROM facebook_groups
      ${whereClause}
      ORDER BY updated_at DESC
    `
    )
    .all(...params) as GroupRow[];

  const categoryRows = db
    .prepare(
      "SELECT DISTINCT category FROM facebook_groups WHERE category != '' ORDER BY category ASC"
    )
    .all() as Array<{ category: string }>;

  return {
    items: rows.map(mapGroupRow),
    categories: categoryRows.map((r) => r.category),
  };
}

export function createGroup(input: CreateGroupInput): FacebookGroup {
  const db = getDatabase();
  const { originalUrl, normalizedUrl } = normalizeFacebookGroupUrl(input.url);

  const duplicate = db
    .prepare('SELECT id, name FROM facebook_groups WHERE normalized_url = ?')
    .get(normalizedUrl) as { id: string; name: string } | undefined;

  if (duplicate) {
    throw new Error(`Facebook Group này đã tồn tại ("${duplicate.name}").`);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const status: GroupStatus = input.status ?? 'active';
  const category = (input.category ?? '').trim();
  const notes = (input.notes ?? '').trim();

  db.prepare(
    `
    INSERT INTO facebook_groups (id, name, url, normalized_url, category, notes, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `
  ).run(id, input.name.trim(), originalUrl, normalizedUrl, category, notes, status, now, now);

  return {
    id,
    name: input.name.trim(),
    url: originalUrl,
    normalizedUrl,
    category,
    notes,
    status,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateGroup(input: UpdateGroupInput): FacebookGroup {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT id FROM facebook_groups WHERE id = ?')
    .get(input.id) as { id: string } | undefined;

  if (!existing) {
    throw new Error('Không tìm thấy Facebook Group cần cập nhật.');
  }

  const { originalUrl, normalizedUrl } = normalizeFacebookGroupUrl(input.url);

  const duplicate = db
    .prepare('SELECT id, name FROM facebook_groups WHERE normalized_url = ? AND id != ?')
    .get(normalizedUrl, input.id) as { id: string; name: string } | undefined;

  if (duplicate) {
    throw new Error(`URL này đã thuộc về nhóm khác ("${duplicate.name}").`);
  }

  const now = new Date().toISOString();
  const status: GroupStatus = input.status ?? 'active';
  const category = (input.category ?? '').trim();
  const notes = (input.notes ?? '').trim();

  db.prepare(
    `
    UPDATE facebook_groups
    SET name = ?, url = ?, normalized_url = ?, category = ?, notes = ?, status = ?, updated_at = ?
    WHERE id = ?
  `
  ).run(input.name.trim(), originalUrl, normalizedUrl, category, notes, status, now, input.id);

  const updated = db
    .prepare(
      'SELECT id, name, url, normalized_url, category, notes, status, created_at, updated_at FROM facebook_groups WHERE id = ?'
    )
    .get(input.id) as GroupRow;

  return mapGroupRow(updated);
}

export function deleteGroup(id: string): { deleted: boolean } {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM facebook_groups WHERE id = ?').run(id);
  return { deleted: result.changes > 0 };
}

export function batchInsertCsvGroups(rows: CsvPreviewRow[]): CsvImportCommitResult {
  const db = getDatabase();
  const now = new Date().toISOString();

  const existingUrls = getAllNormalizedGroupUrls();
  let insertedCount = 0;
  let skippedDuplicateCount = 0;
  let invalidCount = 0;

  const insertStmt = db.prepare(
    `
    INSERT INTO facebook_groups (id, name, url, normalized_url, category, notes, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `
  );

  db.transaction(() => {
    for (const row of rows) {
      if (row.classification === 'invalid') {
        invalidCount += 1;
        continue;
      }

      if (
        row.classification === 'duplicate_in_db' ||
        row.classification === 'duplicate_in_file' ||
        existingUrls.has(row.normalizedUrl)
      ) {
        skippedDuplicateCount += 1;
        continue;
      }

      insertStmt.run(
        crypto.randomUUID(),
        row.name,
        row.url,
        row.normalizedUrl,
        row.category,
        row.notes,
        row.status,
        now,
        now
      );
      existingUrls.add(row.normalizedUrl);
      insertedCount += 1;
    }
  })();

  return {
    insertedCount,
    skippedDuplicateCount,
    invalidCount,
  };
}
