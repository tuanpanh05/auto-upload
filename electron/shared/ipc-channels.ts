export const IPC_CHANNELS = {
  APP_GET_INFO: 'app:get-info',
  APP_HEALTH_CHECK: 'app:health-check',
  CHROME_CHECK: 'chrome:check',
  CHROME_OPEN_URL: 'chrome:open-url',
  CLIPBOARD_COPY_TEXT: 'clipboard:copy-text',
  LOGGER_REPORT_RENDERER_ERROR: 'logger:report-renderer-error',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export const ALLOWED_IPC_CHANNELS: ReadonlySet<string> = new Set(
  Object.values(IPC_CHANNELS)
);
