export const IPC_CHANNELS = {
  // App & System
  APP_GET_INFO: 'app:get-info',
  APP_HEALTH_CHECK: 'app:health-check',
  DASHBOARD_GET_SUMMARY: 'dashboard:get-summary',

  // Settings
  SETTINGS_GET_ALL: 'settings:get-all',
  SETTINGS_SET: 'settings:set',
  SETTINGS_PICK_CHROME_PATH: 'settings:pick-chrome-path',

  // Chrome & Clipboard & Shell helpers
  CHROME_CHECK: 'chrome:check',
  CHROME_OPEN_URL: 'chrome:open-url',
  CLIPBOARD_COPY_TEXT: 'clipboard:copy-text',
  CLIPBOARD_COPY_IMAGE: 'clipboard:copy-image',
  MEDIA_REVEAL_IN_FOLDER: 'media:reveal-in-folder',

  // Content & Images (Sprint 2)
  CONTENT_LIST: 'content:list',
  CONTENT_GET: 'content:get',
  CONTENT_CREATE: 'content:create',
  CONTENT_UPDATE: 'content:update',
  CONTENT_DELETE: 'content:delete',
  CONTENT_DUPLICATE: 'content:duplicate',
  CONTENT_ATTACH_IMAGES: 'content:attach-images',
  CONTENT_REMOVE_IMAGE: 'content:remove-image',
  CONTENT_REORDER_IMAGES: 'content:reorder-images',

  // Facebook Groups & CSV Import (Sprint 2)
  GROUPS_LIST: 'groups:list',
  GROUPS_CREATE: 'groups:create',
  GROUPS_UPDATE: 'groups:update',
  GROUPS_DELETE: 'groups:delete',
  GROUPS_PICK_AND_PREVIEW_CSV: 'groups:pick-and-preview-csv',
  GROUPS_COMMIT_CSV_IMPORT: 'groups:commit-csv-import',
  GROUPS_EXPORT_CSV_TEMPLATE: 'groups:export-csv-template',

  // Campaigns & Publishing Assistant & History (Sprint 3)
  CAMPAIGNS_LIST: 'campaigns:list',
  CAMPAIGNS_GET: 'campaigns:get',
  CAMPAIGNS_CREATE: 'campaigns:create',
  CAMPAIGNS_UPDATE: 'campaigns:update',
  CAMPAIGNS_DELETE: 'campaigns:delete',
  CAMPAIGNS_SET_GROUPS: 'campaigns:set-groups',
  PUBLISHING_UPDATE_ITEM_STATUS: 'publishing:update-item-status',
  PUBLISHING_RECORD_ACTION: 'publishing:record-action',
  HISTORY_LIST: 'history:list',

  // Logger
  LOGGER_REPORT_RENDERER_ERROR: 'logger:report-renderer-error',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export const ALLOWED_IPC_CHANNELS: ReadonlySet<string> = new Set(
  Object.values(IPC_CHANNELS)
);
