export interface Migration {
  version: number;
  name: string;
  up: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: '001_initial_foundation_schema',
    up: `
      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS contents (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        tags TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS content_images (
        id TEXT PRIMARY KEY,
        content_id TEXT NOT NULL,
        file_path TEXT NOT NULL,
        file_name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_content_images_content_id
        ON content_images(content_id);

      CREATE TABLE IF NOT EXISTS facebook_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_facebook_groups_status
        ON facebook_groups(status);

      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        content_id TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS campaign_group_items (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL,
        group_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        user_confirmed_at TEXT,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
        FOREIGN KEY (group_id) REFERENCES facebook_groups(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_campaign_group_items_campaign_id
        ON campaign_group_items(campaign_id);

      CREATE TABLE IF NOT EXISTS publishing_logs (
        id TEXT PRIMARY KEY,
        campaign_item_id TEXT,
        group_id TEXT,
        action TEXT NOT NULL,
        status TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (campaign_item_id) REFERENCES campaign_group_items(id) ON DELETE SET NULL,
        FOREIGN KEY (group_id) REFERENCES facebook_groups(id) ON DELETE SET NULL
      );
    `,
  },
  {
    version: 2,
    name: '002_sprint2_and_sprint3_enhancements',
    up: `
      ALTER TABLE content_images ADD COLUMN mime_type TEXT NOT NULL DEFAULT '';
      ALTER TABLE content_images ADD COLUMN file_size_bytes INTEGER NOT NULL DEFAULT 0;

      ALTER TABLE facebook_groups ADD COLUMN normalized_url TEXT NOT NULL DEFAULT '';

      UPDATE facebook_groups
      SET normalized_url = lower(rtrim(trim(url), '/'))
      WHERE normalized_url = '';

      CREATE UNIQUE INDEX IF NOT EXISTS idx_facebook_groups_normalized_url
        ON facebook_groups(normalized_url)
        WHERE normalized_url != '';

      CREATE INDEX IF NOT EXISTS idx_contents_updated_at
        ON contents(updated_at DESC);

      CREATE INDEX IF NOT EXISTS idx_contents_status
        ON contents(status);

      CREATE INDEX IF NOT EXISTS idx_facebook_groups_category
        ON facebook_groups(category);

      CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_group_unique
        ON campaign_group_items(campaign_id, group_id);

      CREATE INDEX IF NOT EXISTS idx_publishing_logs_created_at
        ON publishing_logs(created_at DESC);
    `,
  },
];
