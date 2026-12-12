import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const tempBundlePath = path.join(os.tmpdir(), `gp-db-test-${Date.now()}.cjs`);

const testEntrySource = `
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDatabase, initializeDatabaseAtPath } from '${path
  .resolve(rootDir, 'electron/main/database/connection.ts')
  .replace(/\\/g, '/')}';
import {
  createContent,
  deleteContent,
  duplicateContent,
  listContents,
  updateContent,
} from '${path
  .resolve(rootDir, 'electron/main/repositories/content-repository.ts')
  .replace(/\\/g, '/')}';
import {
  batchInsertCsvGroups,
  createGroup,
  listGroups,
} from '${path
  .resolve(rootDir, 'electron/main/repositories/group-repository.ts')
  .replace(/\\/g, '/')}';
import {
  createCampaign,
  getCampaignById,
  getDashboardSummary,
  listPublishingHistory,
  recordPublishingAction,
  updateCampaignItemStatus,
} from '${path
  .resolve(rootDir, 'electron/main/repositories/campaign-repository.ts')
  .replace(/\\/g, '/')}';
import { parseAndClassifyGroupCsv } from '${path
  .resolve(rootDir, 'electron/main/services/csv-group-parser.ts')
  .replace(/\\/g, '/')}';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gp-db-suite-'));
const dbPath = path.join(tmpDir, 'data', 'test.db');

try {
  // 1. Migrations v1 -> v2
  const health = initializeDatabaseAtPath(dbPath, tmpDir);
  assert.equal(health.status, 'ready');
  assert.equal(health.schemaVersion, 2);
  assert.equal(health.inUserData, true);

  // 2. Content CRUD
  const c1 = createContent({ title: 'Bài 1', body: 'Nội dung 1', tags: ['sale', 'Sale'], status: 'ready' });
  assert.deepEqual(c1.tags, ['sale']);
  const c1Updated = updateContent({ id: c1.id, title: 'Bài 1 Updated', body: 'Nội dung mới', tags: ['promo'], status: 'ready' });
  assert.equal(c1Updated.title, 'Bài 1 Updated');
  const c2 = duplicateContent(c1.id);
  assert.equal(listContents().length, 2);
  assert.equal(deleteContent(c2.id, tmpDir).deleted, true);

  // 3. Group CRUD + duplicate rejection + CSV batch import
  const g1 = createGroup({ name: 'Nhóm 1', url: 'https://m.facebook.com/groups/TestGroup1/', category: 'Marketing' });
  assert.equal(g1.normalizedUrl, 'https://www.facebook.com/groups/testgroup1');
  assert.throws(() => createGroup({ name: 'Trùng', url: 'https://facebook.com/groups/testgroup1' }));

  const csvRows = parseAndClassifyGroupCsv(
    'name,url,category\\nNhóm 2,https://facebook.com/groups/testgroup2,Sales\\nTrùng DB,https://facebook.com/groups/testgroup1,Sales',
    new Set([g1.normalizedUrl])
  );
  const importRes = batchInsertCsvGroups(csvRows);
  assert.equal(importRes.insertedCount, 1);
  assert.equal(importRes.skippedDuplicateCount, 1);
  assert.equal(listGroups().items.length, 2);

  // 4. Campaign + Publishing Assistant + History + Dashboard
  const groups = listGroups().items;
  const camp = createCampaign({
    name: 'Chiến dịch A',
    contentId: c1.id,
    groupIds: groups.map((g) => g.id),
  });
  assert.equal(camp.totalGroups, 2);
  assert.equal(camp.pendingCount, 2);

  const firstItem = camp.items[0];
  recordPublishingAction(firstItem.id, 'opened_chrome', firstItem.groupUrl);
  recordPublishingAction(firstItem.id, 'copied_content');
  const confirmed = updateCampaignItemStatus(firstItem.id, 'published_user_confirmed', 'Đã đăng xong');
  assert.equal(confirmed.status, 'published_user_confirmed');
  assert.ok(confirmed.userConfirmedAt);

  const refreshedCamp = getCampaignById(camp.id);
  assert.equal(refreshedCamp?.confirmedCount, 1);
  assert.equal(refreshedCamp?.pendingCount, 1);

  const history = listPublishingHistory();
  assert.equal(history.length, 3);

  const summary = getDashboardSummary();
  assert.equal(summary.totalContents, 1);
  assert.equal(summary.totalGroups, 2);
  assert.equal(summary.totalCampaigns, 1);
  assert.equal(summary.userConfirmedPosts, 1);

  console.log('[PASS] All SQLite migration, repository, CSV, campaign, and history integration tests passed!');
} finally {
  closeDatabase();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
`;

await esbuild.build({
  stdin: {
    contents: testEntrySource,
    resolveDir: rootDir,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  outfile: tempBundlePath,
  external: ['better-sqlite3'],
  alias: {
    '@shared': path.resolve(rootDir, 'electron/shared'),
  },
});

const electronExe = path.resolve(rootDir, 'node_modules/electron/dist/electron.exe');
const result = spawnSync(electronExe, [tempBundlePath], {
  cwd: rootDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
    NODE_PATH: path.resolve(rootDir, 'node_modules'),
  },
});

try {
  fs.unlinkSync(tempBundlePath);
} catch {
  // ignore
}

process.exit(result.status ?? 1);
