import type { CsvPreviewRow, GroupStatus } from '@shared/types';
import { normalizeFacebookGroupUrl } from './group-url';

export const MAX_CSV_ROWS = 5000;

const HEADER_ALIASES: Record<string, 'name' | 'url' | 'category' | 'notes' | 'status'> = {
  name: 'name',
  group_name: 'name',
  groupname: 'name',
  'group name': 'name',
  ten_nhom: 'name',
  'ten nhom': 'name',
  'tên nhóm': 'name',

  url: 'url',
  group_url: 'url',
  groupurl: 'url',
  'group url': 'url',
  link: 'url',
  link_nhom: 'url',
  'link nhóm': 'url',

  category: 'category',
  topic: 'category',
  danh_muc: 'category',
  'danh muc': 'category',
  'danh mục': 'category',
  nhom_chu_de: 'category',

  notes: 'notes',
  note: 'notes',
  ghi_chu: 'notes',
  'ghi chu': 'notes',
  'ghi chú': 'notes',

  status: 'status',
  trang_thai: 'status',
  'trang thai': 'status',
  'trạng thái': 'status',
};

export function parseCsvMatrix(rawContent: string): string[][] {
  // Strip UTF-8 BOM if present
  const content = rawContent.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  // Drop completely empty trailing lines
  return rows.filter((row) => row.some((cell) => cell.trim().length > 0));
}

function normalizeStatus(raw: string): GroupStatus {
  const lower = raw.trim().toLowerCase();
  if (lower === 'inactive' || lower === 'tam_dung' || lower === 'tạm dừng') {
    return 'inactive';
  }
  if (lower === 'archived' || lower === 'luu_tru' || lower === 'lưu trữ') {
    return 'archived';
  }
  return 'active';
}

export function parseAndClassifyGroupCsv(
  rawContent: string,
  existingNormalizedUrls: ReadonlySet<string>
): CsvPreviewRow[] {
  const matrix = parseCsvMatrix(rawContent);
  if (matrix.length < 2) {
    throw new Error('Tệp CSV cần có ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu.');
  }

  const headerRow = matrix[0];
  const columnMap: Partial<Record<'name' | 'url' | 'category' | 'notes' | 'status', number>> = {};

  headerRow.forEach((cell, index) => {
    const key = cell.trim().toLowerCase();
    const mapped = HEADER_ALIASES[key];
    if (mapped && columnMap[mapped] === undefined) {
      columnMap[mapped] = index;
    }
  });

  if (columnMap.name === undefined || columnMap.url === undefined) {
    throw new Error(
      'Tệp CSV bắt buộc phải có cột "name" (hoặc "ten_nhom") và cột "url" (hoặc "link").'
    );
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_CSV_ROWS) {
    throw new Error(`Tệp CSV vượt quá giới hạn tối đa ${MAX_CSV_ROWS} dòng.`);
  }

  const seenInFile = new Set<string>();
  const results: CsvPreviewRow[] = [];

  for (let i = 0; i < dataRows.length; i += 1) {
    const row = dataRows[i];
    const rowNumber = i + 2; // 1-based including header
    const name = (row[columnMap.name] ?? '').trim();
    const rawUrl = (row[columnMap.url] ?? '').trim();
    const category =
      columnMap.category !== undefined ? (row[columnMap.category] ?? '').trim().slice(0, 100) : '';
    const notes =
      columnMap.notes !== undefined ? (row[columnMap.notes] ?? '').trim().slice(0, 2000) : '';
    const status =
      columnMap.status !== undefined ? normalizeStatus(row[columnMap.status] ?? '') : 'active';

    if (!name) {
      results.push({
        rowNumber,
        name: '',
        url: rawUrl,
        normalizedUrl: '',
        category,
        notes,
        status,
        classification: 'invalid',
        reason: 'Thiếu tên nhóm',
      });
      continue;
    }

    if (name.length > 200) {
      results.push({
        rowNumber,
        name: name.slice(0, 200),
        url: rawUrl,
        normalizedUrl: '',
        category,
        notes,
        status,
        classification: 'invalid',
        reason: 'Tên nhóm vượt quá 200 ký tự',
      });
      continue;
    }

    let normalizedUrl = '';
    let cleanUrl = rawUrl;
    try {
      const normalized = normalizeFacebookGroupUrl(rawUrl);
      normalizedUrl = normalized.normalizedUrl;
      cleanUrl = normalized.originalUrl;
    } catch (err) {
      results.push({
        rowNumber,
        name,
        url: rawUrl,
        normalizedUrl: '',
        category,
        notes,
        status,
        classification: 'invalid',
        reason: err instanceof Error ? err.message : 'URL không hợp lệ',
      });
      continue;
    }

    if (existingNormalizedUrls.has(normalizedUrl)) {
      results.push({
        rowNumber,
        name,
        url: cleanUrl,
        normalizedUrl,
        category,
        notes,
        status,
        classification: 'duplicate_in_db',
        reason: 'Nhóm đã tồn tại trong cơ sở dữ liệu',
      });
      continue;
    }

    if (seenInFile.has(normalizedUrl)) {
      results.push({
        rowNumber,
        name,
        url: cleanUrl,
        normalizedUrl,
        category,
        notes,
        status,
        classification: 'duplicate_in_file',
        reason: 'Trùng URL với một dòng trước đó trong tệp CSV',
      });
      continue;
    }

    seenInFile.add(normalizedUrl);
    results.push({
      rowNumber,
      name,
      url: cleanUrl,
      normalizedUrl,
      category,
      notes,
      status,
      classification: 'valid',
    });
  }

  return results;
}

export const CSV_TEMPLATE_CONTENT =
  '\uFEFFname,url,category,notes,status\r\n' +
  '"Cộng đồng Marketing Thực Chiến","https://www.facebook.com/groups/marketingthucchien","Marketing","Không đăng link rút gọn","active"\r\n' +
  '"Hội Mua Bán Bất Động Sản","https://www.facebook.com/groups/muabanbdsdemo","Bất động sản","Đăng bài kèm ảnh thật","active"\r\n';
