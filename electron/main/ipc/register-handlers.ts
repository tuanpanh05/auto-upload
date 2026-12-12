import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, clipboard, dialog, ipcMain, nativeImage, shell } from 'electron';
import { z } from 'zod';
import { ALLOWED_IPC_CHANNELS, IPC_CHANNELS } from '@shared/ipc-channels';
import type {
  AppInfo,
  CsvImportPreview,
  CsvPreviewRow,
  IpcResult,
  SystemHealth,
} from '@shared/types';
import { getDatabaseHealth, getDatabasePath } from '../database/connection';
import { detectChrome, openUrlInChrome } from '../services/chrome-service';
import {
  CSV_TEMPLATE_CONTENT,
  parseAndClassifyGroupCsv,
} from '../services/csv-group-parser';
import { resolveSafeMediaAbsolutePath } from '../services/image-service';
import { logger } from '../services/logger';
import {
  attachImagesToContent,
  createContent,
  deleteContent,
  duplicateContent,
  getContentById,
  listContents,
  removeImageFromContent,
  reorderContentImages,
  updateContent,
} from '../repositories/content-repository';
import {
  batchInsertCsvGroups,
  createGroup,
  deleteGroup,
  getAllNormalizedGroupUrls,
  listGroups,
  updateGroup,
} from '../repositories/group-repository';
import {
  createCampaign,
  deleteCampaign,
  getCampaignById,
  getDashboardSummary,
  listCampaigns,
  listPublishingHistory,
  recordPublishingAction,
  setCampaignGroups,
  updateCampaign,
  updateCampaignItemStatus,
} from '../repositories/campaign-repository';
import {
  getAllSettings,
  getSettingValue,
  setSettingValue,
} from '../repositories/settings-repository';

const MAX_CSV_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

// Ephemeral preview store so Renderer never passes raw filesystem paths to commit
const csvPreviewStore = new Map<string, { createdAt: number; rows: CsvPreviewRow[] }>();

function pruneExpiredCsvPreviews(): void {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [key, entry] of csvPreviewStore.entries()) {
    if (entry.createdAt < cutoff) {
      csvPreviewStore.delete(key);
    }
  }
}

// ============================================================================
// Zod Schemas
// ============================================================================

const uuidSchema = z.string().min(1, 'ID không hợp lệ').max(128);

const chromeCheckSchema = z.object({
  customPath: z.string().max(512).optional(),
});

const chromeOpenUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .url('URL không hợp lệ')
    .refine(
      (value) => value.startsWith('https://') || value.startsWith('http://'),
      'Chỉ hỗ trợ giao thức http:// hoặc https://'
    ),
  customPath: z.string().max(512).optional(),
});

const clipboardCopySchema = z.object({
  text: z.string().min(1, 'Nội dung sao chép không được để trống').max(100_000),
});

const relativeMediaPathSchema = z.object({
  relativePath: z.string().min(1).max(512),
});

const settingsSetSchema = z.object({
  key: z.enum(['chromePath']),
  value: z.string().max(512),
});

const contentStatusSchema = z.enum(['draft', 'ready', 'archived']);
const contentListFilterSchema = z
  .object({
    search: z.string().max(200).optional(),
    status: z.enum(['all', 'draft', 'ready', 'archived']).optional(),
    tag: z.string().max(50).optional(),
  })
  .optional();

const contentCreateSchema = z.object({
  title: z.string().trim().min(1, 'Tiêu đề bài viết không được để trống').max(200),
  body: z.string().trim().min(1, 'Nội dung bài viết không được để trống').max(50_000),
  tags: z.array(z.string().max(40)).max(20).optional(),
  status: contentStatusSchema.optional(),
});

const contentUpdateSchema = contentCreateSchema.extend({
  id: uuidSchema,
});

const groupStatusSchema = z.enum(['active', 'inactive', 'archived']);
const groupListFilterSchema = z
  .object({
    search: z.string().max(200).optional(),
    status: z.enum(['all', 'active', 'inactive', 'archived']).optional(),
    category: z.string().max(100).optional(),
  })
  .optional();

const groupCreateSchema = z.object({
  name: z.string().trim().min(1, 'Tên nhóm không được để trống').max(200),
  url: z.string().trim().min(1, 'URL Facebook Group không được để trống').max(500),
  category: z.string().max(100).optional(),
  notes: z.string().max(2000).optional(),
  status: groupStatusSchema.optional(),
});

const groupUpdateSchema = groupCreateSchema.extend({
  id: uuidSchema,
});

const csvCommitSchema = z.object({
  previewId: uuidSchema,
  skipDuplicates: z.boolean().optional(),
});

const campaignStatusSchema = z.enum(['draft', 'active', 'completed', 'archived']);
const campaignCreateSchema = z.object({
  name: z.string().trim().min(1, 'Tên chiến dịch không được để trống').max(200),
  contentId: z.string().max(128).nullable(),
  groupIds: z.array(uuidSchema).max(2000),
  status: campaignStatusSchema.optional(),
  notes: z.string().max(2000).optional(),
});

const campaignUpdateSchema = z.object({
  id: uuidSchema,
  name: z.string().trim().min(1, 'Tên chiến dịch không được để trống').max(200),
  contentId: z.string().max(128).nullable(),
  status: campaignStatusSchema.optional(),
  notes: z.string().max(2000).optional(),
});

const campaignSetGroupsSchema = z.object({
  campaignId: uuidSchema,
  groupIds: z.array(uuidSchema).max(2000),
});

const publishingUpdateStatusSchema = z.object({
  itemId: uuidSchema,
  status: z.enum(['pending', 'published_user_confirmed', 'skipped']),
  note: z.string().max(2000).optional(),
});

const publishingRecordActionSchema = z.object({
  itemId: uuidSchema,
  action: z.enum(['opened_chrome', 'copied_content', 'copied_image']),
  note: z.string().max(500).optional(),
});

const historyFilterSchema = z
  .object({
    search: z.string().max(200).optional(),
    status: z.string().max(64).optional(),
    limit: z.number().int().min(1).max(500).optional(),
  })
  .optional();

const rendererErrorSchema = z.object({
  message: z.string().min(1).max(2000),
  source: z.string().max(256).optional(),
  stack: z.string().max(4000).optional(),
});

// ============================================================================
// Sender Origin Verification & Safe Handler Wrapper
// ============================================================================

function isTrustedSenderFrame(event: Electron.IpcMainInvokeEvent): boolean {
  const url = event.senderFrame?.url ?? '';
  const isDev = process.env.NODE_ENV === 'development' && !app.isPackaged;
  if (isDev && url.startsWith('http://127.0.0.1:5173')) {
    return true;
  }
  if (url.startsWith('file://')) {
    return true;
  }
  return false;
}

function getOwnerWindow(event: Electron.IpcMainInvokeEvent): BrowserWindow | undefined {
  return BrowserWindow.fromWebContents(event.sender) ?? undefined;
}

function registerSafeHandler<T>(
  channel: string,
  handler: (event: Electron.IpcMainInvokeEvent, ...args: unknown[]) => Promise<T> | T
): void {
  if (!ALLOWED_IPC_CHANNELS.has(channel)) {
    throw new Error(`Attempted to register non-whitelisted IPC channel: ${channel}`);
  }

  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, async (event, ...args): Promise<IpcResult<T>> => {
    if (!isTrustedSenderFrame(event)) {
      logger.warn('Security', `Rejected IPC call from untrusted sender frame on ${channel}`, {
        url: event.senderFrame?.url,
      });
      return {
        ok: false,
        error: {
          code: 'UNTRUSTED_ORIGIN',
          message: 'Nguồn gọi IPC không được phép.',
        },
      };
    }

    try {
      const data = await handler(event, ...args);
      return { ok: true, data };
    } catch (err) {
      if (err instanceof z.ZodError) {
        const message = err.issues.map((issue) => issue.message).join('; ');
        logger.warn('IPC', `Validation failed on channel ${channel}`, { issues: err.issues });
        return {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message,
          },
        };
      }

      const message = err instanceof Error ? err.message : 'Lỗi không xác định khi xử lý IPC';
      logger.error('IPC', `Handler failed on channel ${channel}`, { error: err });
      return {
        ok: false,
        error: {
          code: 'IPC_HANDLER_ERROR',
          message,
        },
      };
    }
  });
}

// ============================================================================
// Registration
// ============================================================================

export function registerIpcHandlers(): void {
  const userDataPath = app.getPath('userData');

  // --- App & Health & Dashboard ---
  registerSafeHandler<AppInfo>(IPC_CHANNELS.APP_GET_INFO, () => {
    const isDev = process.env.NODE_ENV === 'development' && !app.isPackaged;
    return {
      name: app.getName(),
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      isDev,
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      chromeVersion: process.versions.chrome,
      userDataPath,
      databasePath: getDatabasePath(),
      logFilePath: logger.getLogFilePath(),
    };
  });

  registerSafeHandler<SystemHealth>(IPC_CHANNELS.APP_HEALTH_CHECK, () => {
    const dbHealth = getDatabaseHealth();
    let configuredChrome = '';
    if (dbHealth.status === 'ready') {
      try {
        configuredChrome = getSettingValue('chromePath');
      } catch {
        configuredChrome = '';
      }
    }
    return {
      checkedAt: new Date().toISOString(),
      ipcConnected: true,
      database: dbHealth,
      chrome: detectChrome(configuredChrome || undefined),
    };
  });

  registerSafeHandler(IPC_CHANNELS.DASHBOARD_GET_SUMMARY, () => getDashboardSummary());

  // --- Settings ---
  registerSafeHandler(IPC_CHANNELS.SETTINGS_GET_ALL, () => getAllSettings());

  registerSafeHandler(IPC_CHANNELS.SETTINGS_SET, (_event, rawPayload) => {
    const parsed = settingsSetSchema.parse(rawPayload);
    return setSettingValue(parsed.key, parsed.value);
  });

  registerSafeHandler(IPC_CHANNELS.SETTINGS_PICK_CHROME_PATH, async (event) => {
    const owner = getOwnerWindow(event);
    const result = await dialog.showOpenDialog(owner ?? BrowserWindow.getAllWindows()[0], {
      title: 'Chọn tệp thực thi Google Chrome (chrome.exe)',
      properties: ['openFile'],
      filters: [{ name: 'Google Chrome Executable', extensions: ['exe'] }],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true };
    }
    return { cancelled: false, path: result.filePaths[0] };
  });

  // --- Chrome, Clipboard & Media ---
  registerSafeHandler(IPC_CHANNELS.CHROME_CHECK, (_event, rawPayload) => {
    const parsed = chromeCheckSchema.parse(rawPayload ?? {});
    const effectivePath = parsed.customPath ?? getSettingValue('chromePath');
    return detectChrome(effectivePath || undefined);
  });

  registerSafeHandler(IPC_CHANNELS.CHROME_OPEN_URL, (_event, rawPayload) => {
    const parsed = chromeOpenUrlSchema.parse(rawPayload);
    const effectivePath = parsed.customPath ?? getSettingValue('chromePath');
    return openUrlInChrome(parsed.url, effectivePath || undefined);
  });

  registerSafeHandler(IPC_CHANNELS.CLIPBOARD_COPY_TEXT, (_event, rawPayload) => {
    const parsed = clipboardCopySchema.parse(rawPayload);
    clipboard.writeText(parsed.text);
    logger.info('Clipboard', 'Copied text to system clipboard', {
      length: parsed.text.length,
    });
    return {
      copied: true,
      length: parsed.text.length,
    };
  });

  registerSafeHandler(IPC_CHANNELS.CLIPBOARD_COPY_IMAGE, (_event, rawPayload) => {
    const parsed = relativeMediaPathSchema.parse(rawPayload);
    const absPath = resolveSafeMediaAbsolutePath(userDataPath, parsed.relativePath);
    if (!fs.existsSync(absPath)) {
      throw new Error('Không tìm thấy tệp hình ảnh trên đĩa.');
    }
    const image = nativeImage.createFromPath(absPath);
    if (image.isEmpty()) {
      throw new Error('Không thể đọc dữ liệu hình ảnh để sao chép.');
    }
    clipboard.writeImage(image);
    return { copied: true };
  });

  registerSafeHandler(IPC_CHANNELS.MEDIA_REVEAL_IN_FOLDER, (_event, rawPayload) => {
    const parsed = relativeMediaPathSchema.parse(rawPayload);
    const absPath = resolveSafeMediaAbsolutePath(userDataPath, parsed.relativePath);
    if (!fs.existsSync(absPath)) {
      throw new Error('Không tìm thấy tệp hình ảnh trên đĩa.');
    }
    shell.showItemInFolder(absPath);
    return { revealed: true };
  });

  // --- Content & Images (Sprint 2) ---
  registerSafeHandler(IPC_CHANNELS.CONTENT_LIST, (_event, rawPayload) => {
    const filter = contentListFilterSchema.parse(rawPayload);
    return listContents(filter);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_GET, (_event, rawPayload) => {
    const parsed = z.object({ id: uuidSchema }).parse(rawPayload);
    const item = getContentById(parsed.id);
    if (!item) {
      throw new Error('Không tìm thấy bài viết.');
    }
    return item;
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_CREATE, (_event, rawPayload) => {
    const parsed = contentCreateSchema.parse(rawPayload);
    return createContent(parsed);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_UPDATE, (_event, rawPayload) => {
    const parsed = contentUpdateSchema.parse(rawPayload);
    return updateContent(parsed);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_DELETE, (_event, rawPayload) => {
    const parsed = z.object({ id: uuidSchema }).parse(rawPayload);
    return deleteContent(parsed.id, userDataPath);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_DUPLICATE, (_event, rawPayload) => {
    const parsed = z.object({ id: uuidSchema }).parse(rawPayload);
    return duplicateContent(parsed.id);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_ATTACH_IMAGES, async (event, rawPayload) => {
    const parsed = z.object({ contentId: uuidSchema }).parse(rawPayload);
    const owner = getOwnerWindow(event);
    const dialogResult = await dialog.showOpenDialog(owner ?? BrowserWindow.getAllWindows()[0], {
      title: 'Chọn hình ảnh đính kèm cho bài viết',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Hình ảnh (PNG, JPG, WEBP, GIF)',
          extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'],
        },
      ],
    });

    if (dialogResult.canceled || dialogResult.filePaths.length === 0) {
      const existing = getContentById(parsed.contentId);
      return existing?.images ?? [];
    }

    return attachImagesToContent(parsed.contentId, dialogResult.filePaths, userDataPath);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_REMOVE_IMAGE, (_event, rawPayload) => {
    const parsed = z.object({ contentId: uuidSchema, imageId: uuidSchema }).parse(rawPayload);
    return removeImageFromContent(parsed.contentId, parsed.imageId, userDataPath);
  });

  registerSafeHandler(IPC_CHANNELS.CONTENT_REORDER_IMAGES, (_event, rawPayload) => {
    const parsed = z
      .object({
        contentId: uuidSchema,
        orderedImageIds: z.array(uuidSchema).min(1).max(20),
      })
      .parse(rawPayload);
    return reorderContentImages(parsed.contentId, parsed.orderedImageIds);
  });

  // --- Facebook Groups & CSV Import (Sprint 2) ---
  registerSafeHandler(IPC_CHANNELS.GROUPS_LIST, (_event, rawPayload) => {
    const filter = groupListFilterSchema.parse(rawPayload);
    return listGroups(filter);
  });

  registerSafeHandler(IPC_CHANNELS.GROUPS_CREATE, (_event, rawPayload) => {
    const parsed = groupCreateSchema.parse(rawPayload);
    return createGroup(parsed);
  });

  registerSafeHandler(IPC_CHANNELS.GROUPS_UPDATE, (_event, rawPayload) => {
    const parsed = groupUpdateSchema.parse(rawPayload);
    return updateGroup(parsed);
  });

  registerSafeHandler(IPC_CHANNELS.GROUPS_DELETE, (_event, rawPayload) => {
    const parsed = z.object({ id: uuidSchema }).parse(rawPayload);
    return deleteGroup(parsed.id);
  });

  registerSafeHandler<CsvImportPreview>(
    IPC_CHANNELS.GROUPS_PICK_AND_PREVIEW_CSV,
    async (event) => {
      pruneExpiredCsvPreviews();
      const owner = getOwnerWindow(event);
      const dialogResult = await dialog.showOpenDialog(
        owner ?? BrowserWindow.getAllWindows()[0],
        {
          title: 'Chọn tệp CSV danh sách Facebook Groups',
          properties: ['openFile'],
          filters: [{ name: 'CSV Files', extensions: ['csv'] }],
        }
      );

      if (dialogResult.canceled || dialogResult.filePaths.length === 0) {
        return {
          cancelled: true,
          previewId: '',
          fileName: '',
          totalRows: 0,
          validCount: 0,
          duplicateInDbCount: 0,
          duplicateInFileCount: 0,
          invalidCount: 0,
          rows: [],
        };
      }

      const filePath = dialogResult.filePaths[0];
      const stat = fs.statSync(filePath);
      if (stat.size > MAX_CSV_FILE_BYTES) {
        throw new Error('Tệp CSV vượt quá dung lượng tối đa 5 MB.');
      }

      const rawContent = fs.readFileSync(filePath, 'utf8');
      const existingUrls = getAllNormalizedGroupUrls();
      const rows = parseAndClassifyGroupCsv(rawContent, existingUrls);

      const previewId = crypto.randomUUID();
      csvPreviewStore.set(previewId, { createdAt: Date.now(), rows });

      return {
        cancelled: false,
        previewId,
        fileName: path.basename(filePath),
        totalRows: rows.length,
        validCount: rows.filter((r) => r.classification === 'valid').length,
        duplicateInDbCount: rows.filter((r) => r.classification === 'duplicate_in_db').length,
        duplicateInFileCount: rows.filter((r) => r.classification === 'duplicate_in_file').length,
        invalidCount: rows.filter((r) => r.classification === 'invalid').length,
        rows,
      };
    }
  );

  registerSafeHandler(IPC_CHANNELS.GROUPS_COMMIT_CSV_IMPORT, (_event, rawPayload) => {
    const parsed = csvCommitSchema.parse(rawPayload);
    const entry = csvPreviewStore.get(parsed.previewId);
    if (!entry) {
      throw new Error('Phiên xem trước CSV đã hết hạn. Vui lòng chọn lại tệp CSV.');
    }
    const result = batchInsertCsvGroups(entry.rows);
    csvPreviewStore.delete(parsed.previewId);
    logger.info('GroupImport', 'Committed CSV group import', result);
    return result;
  });

  registerSafeHandler(IPC_CHANNELS.GROUPS_EXPORT_CSV_TEMPLATE, async (event) => {
    const owner = getOwnerWindow(event);
    const saveResult = await dialog.showSaveDialog(owner ?? BrowserWindow.getAllWindows()[0], {
      title: 'Lưu tệp mẫu CSV danh sách Facebook Groups',
      defaultPath: 'facebook-groups-template.csv',
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
    });

    if (saveResult.canceled || !saveResult.filePath) {
      return { saved: false };
    }

    fs.writeFileSync(saveResult.filePath, CSV_TEMPLATE_CONTENT, 'utf8');
    return { saved: true, filePath: saveResult.filePath };
  });

  // --- Campaigns, Publishing Assistant & History (Sprint 3) ---
  registerSafeHandler(IPC_CHANNELS.CAMPAIGNS_LIST, () => listCampaigns());

  registerSafeHandler(IPC_CHANNELS.CAMPAIGNS_GET, (_event, rawPayload) => {
    const parsed = z.object({ id: uuidSchema }).parse(rawPayload);
    const detail = getCampaignById(parsed.id);
    if (!detail) {
      throw new Error('Không tìm thấy chiến dịch.');
    }
    return detail;
  });

  registerSafeHandler(IPC_CHANNELS.CAMPAIGNS_CREATE, (_event, rawPayload) => {
    const parsed = campaignCreateSchema.parse(rawPayload);
    return createCampaign(parsed);
  });

  registerSafeHandler(IPC_CHANNELS.CAMPAIGNS_UPDATE, (_event, rawPayload) => {
    const parsed = campaignUpdateSchema.parse(rawPayload);
    return updateCampaign(parsed);
  });

  registerSafeHandler(IPC_CHANNELS.CAMPAIGNS_DELETE, (_event, rawPayload) => {
    const parsed = z.object({ id: uuidSchema }).parse(rawPayload);
    return deleteCampaign(parsed.id);
  });

  registerSafeHandler(IPC_CHANNELS.CAMPAIGNS_SET_GROUPS, (_event, rawPayload) => {
    const parsed = campaignSetGroupsSchema.parse(rawPayload);
    return setCampaignGroups(parsed.campaignId, parsed.groupIds);
  });

  registerSafeHandler(IPC_CHANNELS.PUBLISHING_UPDATE_ITEM_STATUS, (_event, rawPayload) => {
    const parsed = publishingUpdateStatusSchema.parse(rawPayload);
    return updateCampaignItemStatus(parsed.itemId, parsed.status, parsed.note);
  });

  registerSafeHandler(IPC_CHANNELS.PUBLISHING_RECORD_ACTION, (_event, rawPayload) => {
    const parsed = publishingRecordActionSchema.parse(rawPayload);
    return recordPublishingAction(parsed.itemId, parsed.action, parsed.note);
  });

  registerSafeHandler(IPC_CHANNELS.HISTORY_LIST, (_event, rawPayload) => {
    const filter = historyFilterSchema.parse(rawPayload);
    return listPublishingHistory(filter);
  });

  // --- Renderer Error Logger ---
  registerSafeHandler(IPC_CHANNELS.LOGGER_REPORT_RENDERER_ERROR, (_event, rawPayload) => {
    const parsed = rendererErrorSchema.parse(rawPayload);
    logger.error('Renderer', parsed.message, {
      source: parsed.source,
      stack: parsed.stack,
    });
    return { logged: true };
  });

  logger.info('IPC', `Registered ${ALLOWED_IPC_CHANNELS.size} whitelisted IPC channels`);
}
