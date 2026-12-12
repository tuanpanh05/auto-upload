import { contextBridge, ipcRenderer } from 'electron';
import { ALLOWED_IPC_CHANNELS, IPC_CHANNELS, type IpcChannel } from '@shared/ipc-channels';
import type { GroupPublisherAPI, IpcResult } from '@shared/types';

function invokeChannel<T>(channel: IpcChannel, payload?: unknown): Promise<IpcResult<T>> {
  if (!ALLOWED_IPC_CHANNELS.has(channel)) {
    return Promise.resolve({
      ok: false,
      error: {
        code: 'CHANNEL_NOT_ALLOWED',
        message: `IPC channel không được phép: ${channel}`,
      },
    });
  }
  return ipcRenderer.invoke(channel, payload) as Promise<IpcResult<T>>;
}

const groupPublisherAPI: GroupPublisherAPI = {
  app: {
    getInfo: () => invokeChannel(IPC_CHANNELS.APP_GET_INFO),
    healthCheck: () => invokeChannel(IPC_CHANNELS.APP_HEALTH_CHECK),
    getDashboardSummary: () => invokeChannel(IPC_CHANNELS.DASHBOARD_GET_SUMMARY),
  },
  settings: {
    getAll: () => invokeChannel(IPC_CHANNELS.SETTINGS_GET_ALL),
    set: (key, value) => invokeChannel(IPC_CHANNELS.SETTINGS_SET, { key, value }),
    pickChromePath: () => invokeChannel(IPC_CHANNELS.SETTINGS_PICK_CHROME_PATH),
  },
  chrome: {
    check: (customPath) => invokeChannel(IPC_CHANNELS.CHROME_CHECK, { customPath }),
    openUrl: (url, customPath) =>
      invokeChannel(IPC_CHANNELS.CHROME_OPEN_URL, { url, customPath }),
  },
  clipboard: {
    copyText: (text) => invokeChannel(IPC_CHANNELS.CLIPBOARD_COPY_TEXT, { text }),
    copyImage: (relativePath) =>
      invokeChannel(IPC_CHANNELS.CLIPBOARD_COPY_IMAGE, { relativePath }),
  },
  media: {
    revealInFolder: (relativePath) =>
      invokeChannel(IPC_CHANNELS.MEDIA_REVEAL_IN_FOLDER, { relativePath }),
  },
  content: {
    list: (filter) => invokeChannel(IPC_CHANNELS.CONTENT_LIST, filter),
    get: (id) => invokeChannel(IPC_CHANNELS.CONTENT_GET, { id }),
    create: (input) => invokeChannel(IPC_CHANNELS.CONTENT_CREATE, input),
    update: (input) => invokeChannel(IPC_CHANNELS.CONTENT_UPDATE, input),
    delete: (id) => invokeChannel(IPC_CHANNELS.CONTENT_DELETE, { id }),
    duplicate: (id) => invokeChannel(IPC_CHANNELS.CONTENT_DUPLICATE, { id }),
    attachImages: (contentId) =>
      invokeChannel(IPC_CHANNELS.CONTENT_ATTACH_IMAGES, { contentId }),
    removeImage: (contentId, imageId) =>
      invokeChannel(IPC_CHANNELS.CONTENT_REMOVE_IMAGE, { contentId, imageId }),
    reorderImages: (contentId, orderedImageIds) =>
      invokeChannel(IPC_CHANNELS.CONTENT_REORDER_IMAGES, { contentId, orderedImageIds }),
  },
  groups: {
    list: (filter) => invokeChannel(IPC_CHANNELS.GROUPS_LIST, filter),
    create: (input) => invokeChannel(IPC_CHANNELS.GROUPS_CREATE, input),
    update: (input) => invokeChannel(IPC_CHANNELS.GROUPS_UPDATE, input),
    delete: (id) => invokeChannel(IPC_CHANNELS.GROUPS_DELETE, { id }),
    pickAndPreviewCsv: () => invokeChannel(IPC_CHANNELS.GROUPS_PICK_AND_PREVIEW_CSV),
    commitCsvImport: (previewId, skipDuplicates = true) =>
      invokeChannel(IPC_CHANNELS.GROUPS_COMMIT_CSV_IMPORT, { previewId, skipDuplicates }),
    exportCsvTemplate: () => invokeChannel(IPC_CHANNELS.GROUPS_EXPORT_CSV_TEMPLATE),
  },
  campaigns: {
    list: () => invokeChannel(IPC_CHANNELS.CAMPAIGNS_LIST),
    get: (id) => invokeChannel(IPC_CHANNELS.CAMPAIGNS_GET, { id }),
    create: (input) => invokeChannel(IPC_CHANNELS.CAMPAIGNS_CREATE, input),
    update: (input) => invokeChannel(IPC_CHANNELS.CAMPAIGNS_UPDATE, input),
    delete: (id) => invokeChannel(IPC_CHANNELS.CAMPAIGNS_DELETE, { id }),
    setGroups: (campaignId, groupIds) =>
      invokeChannel(IPC_CHANNELS.CAMPAIGNS_SET_GROUPS, { campaignId, groupIds }),
  },
  publishing: {
    updateItemStatus: (itemId, status, note) =>
      invokeChannel(IPC_CHANNELS.PUBLISHING_UPDATE_ITEM_STATUS, { itemId, status, note }),
    recordAction: (itemId, action, note) =>
      invokeChannel(IPC_CHANNELS.PUBLISHING_RECORD_ACTION, { itemId, action, note }),
  },
  history: {
    list: (filter) => invokeChannel(IPC_CHANNELS.HISTORY_LIST, filter),
  },
  logger: {
    reportRendererError: (payload) =>
      invokeChannel(IPC_CHANNELS.LOGGER_REPORT_RENDERER_ERROR, payload),
  },
};

contextBridge.exposeInMainWorld('groupPublisherAPI', groupPublisherAPI);
