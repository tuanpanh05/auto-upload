import type { AppSettingsMap } from '@shared/types';
import { getDatabase } from '../database/connection';

const ALLOWED_SETTING_KEYS: ReadonlySet<keyof AppSettingsMap> = new Set(['chromePath']);

export function getAllSettings(): AppSettingsMap {
  const db = getDatabase();
  const rows = db.prepare('SELECT key, value FROM app_settings').all() as Array<{
    key: string;
    value: string;
  }>;

  const map: AppSettingsMap = {
    chromePath: '',
  };

  for (const row of rows) {
    if (row.key === 'chromePath') {
      map.chromePath = row.value;
    }
  }

  return map;
}

export function getSettingValue(key: keyof AppSettingsMap): string {
  const db = getDatabase();
  const row = db
    .prepare('SELECT value FROM app_settings WHERE key = ?')
    .get(key) as { value: string } | undefined;
  return row?.value ?? '';
}

export function setSettingValue(key: keyof AppSettingsMap, value: string): AppSettingsMap {
  if (!ALLOWED_SETTING_KEYS.has(key)) {
    throw new Error(`Khóa cấu hình không được hỗ trợ: ${key}`);
  }

  const db = getDatabase();
  const now = new Date().toISOString();

  db.prepare(
    `
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `
  ).run(key, value.trim(), now);

  return getAllSettings();
}
