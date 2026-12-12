import { describe, expect, it } from 'vitest';
import { parseAndClassifyGroupCsv } from '../electron/main/services/csv-group-parser';

describe('CSV Group Parser', () => {
  it('parses UTF-8 BOM, quoted commas, and classifies valid/duplicate/invalid rows', () => {
    const csv = [
      '\uFEFFname,url,category,notes,status',
      '"Nhóm A, Marketing",https://www.facebook.com/groups/groupA,Marketing,"Ghi chú 1",active',
      'Nhóm Trùng DB,https://m.facebook.com/groups/existingGroup/,Sales,,active',
      'Nhóm Trùng File,https://facebook.com/groups/groupa?ref=1,Marketing,,active',
      'Nhóm Sai Link,https://example.com/not-fb,Other,,active',
      ',https://www.facebook.com/groups/missingname,Other,,active',
    ].join('\r\n');

    const existing = new Set(['https://www.facebook.com/groups/existinggroup']);
    const rows = parseAndClassifyGroupCsv(csv, existing);

    expect(rows).toHaveLength(5);
    expect(rows[0].classification).toBe('valid');
    expect(rows[0].name).toBe('Nhóm A, Marketing');
    expect(rows[1].classification).toBe('duplicate_in_db');
    expect(rows[2].classification).toBe('duplicate_in_file');
    expect(rows[3].classification).toBe('invalid');
    expect(rows[4].classification).toBe('invalid');
  });

  it('supports Vietnamese header aliases', () => {
    const csv = 'ten_nhom,link,danh_muc,ghi_chu\nHội Công Nghệ,https://facebook.com/groups/techvn,Tech,OK';
    const rows = parseAndClassifyGroupCsv(csv, new Set());
    expect(rows).toHaveLength(1);
    expect(rows[0].classification).toBe('valid');
    expect(rows[0].category).toBe('Tech');
  });
});
