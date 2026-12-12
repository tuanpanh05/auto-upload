import crypto from 'node:crypto';
import type {
  CampaignDetail,
  CampaignGroupItem,
  CampaignItemStatus,
  CampaignStatus,
  CampaignSummary,
  CreateCampaignInput,
  DashboardSummary,
  HistoryListFilter,
  PublishingLogEntry,
  UpdateCampaignInput,
} from '@shared/types';
import { getDatabase } from '../database/connection';
import { getContentById } from './content-repository';

interface CampaignSummaryRow {
  id: string;
  name: string;
  content_id: string | null;
  content_title: string | null;
  status: string;
  notes: string;
  total_groups: number;
  confirmed_count: number;
  skipped_count: number;
  pending_count: number;
  created_at: string;
  updated_at: string;
}

interface CampaignItemRow {
  id: string;
  campaign_id: string;
  group_id: string;
  group_name: string;
  group_url: string;
  group_category: string;
  group_notes: string;
  status: string;
  user_confirmed_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface HistoryRow {
  id: string;
  campaign_item_id: string | null;
  campaign_id: string | null;
  campaign_name: string | null;
  group_id: string | null;
  group_name: string | null;
  group_url: string | null;
  action: string;
  status: string;
  note: string;
  created_at: string;
}

function mapCampaignSummary(row: CampaignSummaryRow): CampaignSummary {
  return {
    id: row.id,
    name: row.name,
    contentId: row.content_id,
    contentTitle: row.content_title,
    status: row.status as CampaignStatus,
    notes: row.notes,
    totalGroups: row.total_groups ?? 0,
    confirmedCount: row.confirmed_count ?? 0,
    skippedCount: row.skipped_count ?? 0,
    pendingCount: row.pending_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCampaignItem(row: CampaignItemRow): CampaignGroupItem {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    groupId: row.group_id,
    groupName: row.group_name,
    groupUrl: row.group_url,
    groupCategory: row.group_category,
    groupNotes: row.group_notes,
    status: row.status as CampaignItemStatus,
    userConfirmedAt: row.user_confirmed_at,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapHistoryRow(row: HistoryRow): PublishingLogEntry {
  return {
    id: row.id,
    campaignItemId: row.campaign_item_id,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    groupId: row.group_id,
    groupName: row.group_name,
    groupUrl: row.group_url,
    action: row.action,
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function listCampaigns(): CampaignSummary[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `
      SELECT
        c.id,
        c.name,
        c.content_id,
        ct.title AS content_title,
        c.status,
        c.notes,
        COUNT(ci.id) AS total_groups,
        SUM(CASE WHEN ci.status = 'published_user_confirmed' THEN 1 ELSE 0 END) AS confirmed_count,
        SUM(CASE WHEN ci.status = 'skipped' THEN 1 ELSE 0 END) AS skipped_count,
        SUM(CASE WHEN ci.status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
        c.created_at,
        c.updated_at
      FROM campaigns c
      LEFT JOIN contents ct ON ct.id = c.content_id
      LEFT JOIN campaign_group_items ci ON ci.campaign_id = c.id
      GROUP BY c.id
      ORDER BY c.updated_at DESC
    `
    )
    .all() as CampaignSummaryRow[];

  return rows.map(mapCampaignSummary);
}

export function getCampaignById(id: string): CampaignDetail | null {
  const db = getDatabase();
  const summaryRow = db
    .prepare(
      `
      SELECT
        c.id,
        c.name,
        c.content_id,
        ct.title AS content_title,
        c.status,
        c.notes,
        COUNT(ci.id) AS total_groups,
        SUM(CASE WHEN ci.status = 'published_user_confirmed' THEN 1 ELSE 0 END) AS confirmed_count,
        SUM(CASE WHEN ci.status = 'skipped' THEN 1 ELSE 0 END) AS skipped_count,
        SUM(CASE WHEN ci.status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
        c.created_at,
        c.updated_at
      FROM campaigns c
      LEFT JOIN contents ct ON ct.id = c.content_id
      LEFT JOIN campaign_group_items ci ON ci.campaign_id = c.id
      WHERE c.id = ?
      GROUP BY c.id
    `
    )
    .get(id) as CampaignSummaryRow | undefined;

  if (!summaryRow) return null;

  const itemRows = db
    .prepare(
      `
      SELECT
        ci.id,
        ci.campaign_id,
        ci.group_id,
        g.name AS group_name,
        g.url AS group_url,
        g.category AS group_category,
        g.notes AS group_notes,
        ci.status,
        ci.user_confirmed_at,
        ci.notes,
        ci.created_at,
        ci.updated_at
      FROM campaign_group_items ci
      INNER JOIN facebook_groups g ON g.id = ci.group_id
      WHERE ci.campaign_id = ?
      ORDER BY
        CASE ci.status
          WHEN 'pending' THEN 0
          WHEN 'published_user_confirmed' THEN 1
          ELSE 2
        END ASC,
        g.name ASC
    `
    )
    .all(id) as CampaignItemRow[];

  const content = summaryRow.content_id ? getContentById(summaryRow.content_id) : null;

  return {
    ...mapCampaignSummary(summaryRow),
    content,
    items: itemRows.map(mapCampaignItem),
  };
}

export function createCampaign(input: CreateCampaignInput): CampaignDetail {
  const db = getDatabase();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const status: CampaignStatus = input.status ?? 'active';
  const uniqueGroupIds = Array.from(new Set(input.groupIds));

  db.transaction(() => {
    db.prepare(
      `
      INSERT INTO campaigns (id, name, content_id, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(
      id,
      input.name.trim(),
      input.contentId ?? null,
      status,
      (input.notes ?? '').trim(),
      now,
      now
    );

    const insertItem = db.prepare(
      `
      INSERT INTO campaign_group_items (id, campaign_id, group_id, status, user_confirmed_at, notes, created_at, updated_at)
      VALUES (?, ?, ?, 'pending', NULL, '', ?, ?)
    `
    );

    for (const groupId of uniqueGroupIds) {
      insertItem.run(crypto.randomUUID(), id, groupId, now, now);
    }
  })();

  const created = getCampaignById(id);
  if (!created) {
    throw new Error('Không thể tải lại chiến dịch sau khi tạo.');
  }
  return created;
}

export function updateCampaign(input: UpdateCampaignInput): CampaignDetail {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT id, status FROM campaigns WHERE id = ?')
    .get(input.id) as { id: string; status: string } | undefined;

  if (!existing) {
    throw new Error('Không tìm thấy chiến dịch cần cập nhật.');
  }

  const now = new Date().toISOString();
  db.prepare(
    `
    UPDATE campaigns
    SET name = ?, content_id = ?, status = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `
  ).run(
    input.name.trim(),
    input.contentId ?? null,
    input.status ?? existing.status,
    (input.notes ?? '').trim(),
    now,
    input.id
  );

  const updated = getCampaignById(input.id);
  if (!updated) {
    throw new Error('Không thể tải lại chiến dịch sau khi cập nhật.');
  }
  return updated;
}

export function deleteCampaign(id: string): { deleted: boolean } {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
  return { deleted: result.changes > 0 };
}

export function setCampaignGroups(campaignId: string, groupIds: string[]): CampaignDetail {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT id FROM campaigns WHERE id = ?')
    .get(campaignId) as { id: string } | undefined;

  if (!existing) {
    throw new Error('Không tìm thấy chiến dịch.');
  }

  const targetSet = new Set(groupIds);
  const now = new Date().toISOString();

  db.transaction(() => {
    const currentRows = db
      .prepare('SELECT id, group_id FROM campaign_group_items WHERE campaign_id = ?')
      .all(campaignId) as Array<{ id: string; group_id: string }>;

    const currentGroupIds = new Set(currentRows.map((r) => r.group_id));

    const deleteStmt = db.prepare('DELETE FROM campaign_group_items WHERE id = ?');
    for (const row of currentRows) {
      if (!targetSet.has(row.group_id)) {
        deleteStmt.run(row.id);
      }
    }

    const insertStmt = db.prepare(
      `
      INSERT INTO campaign_group_items (id, campaign_id, group_id, status, user_confirmed_at, notes, created_at, updated_at)
      VALUES (?, ?, ?, 'pending', NULL, '', ?, ?)
    `
    );

    for (const groupId of targetSet) {
      if (!currentGroupIds.has(groupId)) {
        insertStmt.run(crypto.randomUUID(), campaignId, groupId, now, now);
      }
    }

    db.prepare('UPDATE campaigns SET updated_at = ? WHERE id = ?').run(now, campaignId);
  })();

  const updated = getCampaignById(campaignId);
  if (!updated) {
    throw new Error('Không thể tải lại chiến dịch.');
  }
  return updated;
}

export function updateCampaignItemStatus(
  itemId: string,
  status: CampaignItemStatus,
  note?: string
): CampaignGroupItem {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT id, campaign_id, group_id, notes FROM campaign_group_items WHERE id = ?')
    .get(itemId) as
    | { id: string; campaign_id: string; group_id: string; notes: string }
    | undefined;

  if (!existing) {
    throw new Error('Không tìm thấy mục nhóm trong chiến dịch.');
  }

  const now = new Date().toISOString();
  const confirmedAt = status === 'published_user_confirmed' ? now : null;
  const finalNote = note !== undefined ? note.trim() : existing.notes;

  db.transaction(() => {
    db.prepare(
      `
      UPDATE campaign_group_items
      SET status = ?, user_confirmed_at = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `
    ).run(status, confirmedAt, finalNote, now, itemId);

    db.prepare('UPDATE campaigns SET updated_at = ? WHERE id = ?').run(
      now,
      existing.campaign_id
    );

    db.prepare(
      `
      INSERT INTO publishing_logs (id, campaign_item_id, group_id, action, status, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(
      crypto.randomUUID(),
      existing.id,
      existing.group_id,
      'status_updated',
      status,
      finalNote,
      now
    );
  })();

  const updatedRow = db
    .prepare(
      `
      SELECT
        ci.id,
        ci.campaign_id,
        ci.group_id,
        g.name AS group_name,
        g.url AS group_url,
        g.category AS group_category,
        g.notes AS group_notes,
        ci.status,
        ci.user_confirmed_at,
        ci.notes,
        ci.created_at,
        ci.updated_at
      FROM campaign_group_items ci
      INNER JOIN facebook_groups g ON g.id = ci.group_id
      WHERE ci.id = ?
    `
    )
    .get(itemId) as CampaignItemRow;

  return mapCampaignItem(updatedRow);
}

export function recordPublishingAction(
  itemId: string,
  action: 'opened_chrome' | 'copied_content' | 'copied_image',
  note = ''
): PublishingLogEntry {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT id, campaign_id, group_id, status FROM campaign_group_items WHERE id = ?')
    .get(itemId) as
    | { id: string; campaign_id: string; group_id: string; status: string }
    | undefined;

  if (!existing) {
    throw new Error('Không tìm thấy mục nhóm trong chiến dịch.');
  }

  const logId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `
    INSERT INTO publishing_logs (id, campaign_item_id, group_id, action, status, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `
  ).run(logId, existing.id, existing.group_id, action, existing.status, note.trim(), now);

  const row = db
    .prepare(
      `
      SELECT
        l.id,
        l.campaign_item_id,
        ci.campaign_id,
        c.name AS campaign_name,
        l.group_id,
        g.name AS group_name,
        g.url AS group_url,
        l.action,
        l.status,
        l.note,
        l.created_at
      FROM publishing_logs l
      LEFT JOIN campaign_group_items ci ON ci.id = l.campaign_item_id
      LEFT JOIN campaigns c ON c.id = ci.campaign_id
      LEFT JOIN facebook_groups g ON g.id = l.group_id
      WHERE l.id = ?
    `
    )
    .get(logId) as HistoryRow;

  return mapHistoryRow(row);
}

export function listPublishingHistory(filter?: HistoryListFilter): PublishingLogEntry[] {
  const db = getDatabase();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter?.status && filter.status !== 'all') {
    conditions.push('l.status = ?');
    params.push(filter.status);
  }

  if (filter?.search && filter.search.trim().length > 0) {
    const pattern = `%${filter.search.trim()}%`;
    conditions.push('(g.name LIKE ? OR c.name LIKE ? OR l.note LIKE ? OR l.action LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = Math.min(Math.max(filter?.limit ?? 150, 1), 500);
  params.push(limit);

  const rows = db
    .prepare(
      `
      SELECT
        l.id,
        l.campaign_item_id,
        ci.campaign_id,
        c.name AS campaign_name,
        l.group_id,
        g.name AS group_name,
        g.url AS group_url,
        l.action,
        l.status,
        l.note,
        l.created_at
      FROM publishing_logs l
      LEFT JOIN campaign_group_items ci ON ci.id = l.campaign_item_id
      LEFT JOIN campaigns c ON c.id = ci.campaign_id
      LEFT JOIN facebook_groups g ON g.id = l.group_id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT ?
    `
    )
    .all(...params) as HistoryRow[];

  return rows.map(mapHistoryRow);
}

export function getDashboardSummary(): DashboardSummary {
  const db = getDatabase();
  const totalContents = (
    db.prepare('SELECT COUNT(*) AS count FROM contents').get() as { count: number }
  ).count;
  const totalGroups = (
    db.prepare('SELECT COUNT(*) AS count FROM facebook_groups').get() as { count: number }
  ).count;
  const totalCampaigns = (
    db.prepare('SELECT COUNT(*) AS count FROM campaigns').get() as { count: number }
  ).count;
  const userConfirmedPosts = (
    db
      .prepare(
        "SELECT COUNT(*) AS count FROM campaign_group_items WHERE status = 'published_user_confirmed'"
      )
      .get() as { count: number }
  ).count;

  const recentLogs = listPublishingHistory({ limit: 8 });

  return {
    totalContents,
    totalGroups,
    totalCampaigns,
    userConfirmedPosts,
    recentLogs,
  };
}
