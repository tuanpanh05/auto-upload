import { app, clipboard, ipcMain } from 'electron';
import { z } from 'zod';
import { ALLOWED_IPC_CHANNELS, IPC_CHANNELS } from '@shared/ipc-channels';
import type { AppInfo, IpcResult, SystemHealth } from '@shared/types';
import { getDatabaseHealth, getDatabasePath } from '../database/connection';
import { detectChrome, openUrlInChrome } from '../services/chrome-service';
import { logger } from '../services/logger';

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

const rendererErrorSchema = z.object({
  message: z.string().min(1).max(2000),
  source: z.string().max(256).optional(),
  stack: z.string().max(4000).optional(),
});

function registerSafeHandler<T>(
  channel: string,
  handler: (event: Electron.IpcMainInvokeEvent, ...args: unknown[]) => Promise<T> | T
): void {
  if (!ALLOWED_IPC_CHANNELS.has(channel)) {
    throw new Error(`Attempted to register non-whitelisted IPC channel: ${channel}`);
  }

  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, async (event, ...args): Promise<IpcResult<T>> => {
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

export function registerIpcHandlers(): void {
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
      userDataPath: app.getPath('userData'),
      databasePath: getDatabasePath(),
      logFilePath: logger.getLogFilePath(),
    };
  });

  registerSafeHandler<SystemHealth>(IPC_CHANNELS.APP_HEALTH_CHECK, () => {
    return {
      checkedAt: new Date().toISOString(),
      ipcConnected: true,
      database: getDatabaseHealth(),
      chrome: detectChrome(),
    };
  });

  registerSafeHandler(IPC_CHANNELS.CHROME_CHECK, (_event, rawPayload) => {
    const parsed = chromeCheckSchema.parse(rawPayload ?? {});
    return detectChrome(parsed.customPath);
  });

  registerSafeHandler(IPC_CHANNELS.CHROME_OPEN_URL, (_event, rawPayload) => {
    const parsed = chromeOpenUrlSchema.parse(rawPayload);
    return openUrlInChrome(parsed.url, parsed.customPath);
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
