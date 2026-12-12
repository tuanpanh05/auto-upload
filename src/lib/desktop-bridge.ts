import type {
  AppInfo,
  AppSettingsMap,
  CampaignDetail,
  CampaignGroupItem,
  CampaignItemStatus,
  CampaignSummary,
  ChromeStatus,
  ContentImage,
  ContentItem,
  ContentListFilter,
  CreateCampaignInput,
  CreateContentInput,
  CreateGroupInput,
  CsvImportCommitResult,
  CsvImportPreview,
  DashboardSummary,
  FacebookGroup,
  GroupListFilter,
  GroupListResponse,
  HistoryListFilter,
  IpcResult,
  PublishingLogEntry,
  RendererErrorPayload,
  SystemHealth,
  UpdateCampaignInput,
  UpdateContentInput,
  UpdateGroupInput,
} from '@shared/types';

function unavailable<T>(): Promise<IpcResult<T>> {
  return Promise.resolve({
    ok: false,
    error: {
      code: 'PRELOAD_UNAVAILABLE',
      message:
        'Preload API không khả dụng. Ứng dụng cần được chạy trong môi trường Electron desktop.',
    },
  });
}

export const desktopBridge = {
  isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.groupPublisherAPI);
  },

  // App & Settings
  getAppInfo: (): Promise<IpcResult<AppInfo>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.app.getInfo() : unavailable(),

  checkSystemHealth: (): Promise<IpcResult<SystemHealth>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.app.healthCheck() : unavailable(),

  getDashboardSummary: (): Promise<IpcResult<DashboardSummary>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.app.getDashboardSummary()
      : unavailable(),

  getSettings: (): Promise<IpcResult<AppSettingsMap>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.settings.getAll() : unavailable(),

  setSetting: (key: keyof AppSettingsMap, value: string): Promise<IpcResult<AppSettingsMap>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.settings.set(key, value) : unavailable(),

  pickChromePath: (): Promise<IpcResult<{ cancelled: boolean; path?: string }>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.settings.pickChromePath()
      : unavailable(),

  // Chrome, Clipboard & Media
  checkChrome: (customPath?: string): Promise<IpcResult<ChromeStatus>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.chrome.check(customPath) : unavailable(),

  openUrlInChrome: (
    url: string,
    customPath?: string
  ): Promise<IpcResult<{ opened: boolean; executablePath: string }>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.chrome.openUrl(url, customPath)
      : unavailable(),

  copyText: (text: string): Promise<IpcResult<{ copied: boolean; length: number }>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.clipboard.copyText(text) : unavailable(),

  copyImage: (relativePath: string): Promise<IpcResult<{ copied: boolean }>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.clipboard.copyImage(relativePath)
      : unavailable(),

  revealMediaInFolder: (relativePath: string): Promise<IpcResult<{ revealed: boolean }>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.media.revealInFolder(relativePath)
      : unavailable(),

  // Content & Images
  listContents: (filter?: ContentListFilter): Promise<IpcResult<ContentItem[]>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.content.list(filter) : unavailable(),

  getContent: (id: string): Promise<IpcResult<ContentItem>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.content.get(id) : unavailable(),

  createContent: (input: CreateContentInput): Promise<IpcResult<ContentItem>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.content.create(input) : unavailable(),

  updateContent: (input: UpdateContentInput): Promise<IpcResult<ContentItem>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.content.update(input) : unavailable(),

  deleteContent: (id: string): Promise<IpcResult<{ deleted: boolean }>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.content.delete(id) : unavailable(),

  duplicateContent: (id: string): Promise<IpcResult<ContentItem>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.content.duplicate(id) : unavailable(),

  attachImages: (contentId: string): Promise<IpcResult<ContentImage[]>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.content.attachImages(contentId)
      : unavailable(),

  removeImage: (contentId: string, imageId: string): Promise<IpcResult<{ deleted: boolean }>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.content.removeImage(contentId, imageId)
      : unavailable(),

  reorderImages: (
    contentId: string,
    orderedImageIds: string[]
  ): Promise<IpcResult<ContentImage[]>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.content.reorderImages(contentId, orderedImageIds)
      : unavailable(),

  // Facebook Groups & CSV
  listGroups: (filter?: GroupListFilter): Promise<IpcResult<GroupListResponse>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.groups.list(filter) : unavailable(),

  createGroup: (input: CreateGroupInput): Promise<IpcResult<FacebookGroup>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.groups.create(input) : unavailable(),

  updateGroup: (input: UpdateGroupInput): Promise<IpcResult<FacebookGroup>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.groups.update(input) : unavailable(),

  deleteGroup: (id: string): Promise<IpcResult<{ deleted: boolean }>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.groups.delete(id) : unavailable(),

  pickAndPreviewCsv: (): Promise<IpcResult<CsvImportPreview>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.groups.pickAndPreviewCsv()
      : unavailable(),

  commitCsvImport: (
    previewId: string,
    skipDuplicates = true
  ): Promise<IpcResult<CsvImportCommitResult>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.groups.commitCsvImport(previewId, skipDuplicates)
      : unavailable(),

  exportCsvTemplate: (): Promise<IpcResult<{ saved: boolean; filePath?: string }>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.groups.exportCsvTemplate()
      : unavailable(),

  // Campaigns, Publishing Assistant & History
  listCampaigns: (): Promise<IpcResult<CampaignSummary[]>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.campaigns.list() : unavailable(),

  getCampaign: (id: string): Promise<IpcResult<CampaignDetail>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.campaigns.get(id) : unavailable(),

  createCampaign: (input: CreateCampaignInput): Promise<IpcResult<CampaignDetail>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.campaigns.create(input) : unavailable(),

  updateCampaign: (input: UpdateCampaignInput): Promise<IpcResult<CampaignDetail>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.campaigns.update(input) : unavailable(),

  deleteCampaign: (id: string): Promise<IpcResult<{ deleted: boolean }>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.campaigns.delete(id) : unavailable(),

  setCampaignGroups: (campaignId: string, groupIds: string[]): Promise<IpcResult<CampaignDetail>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.campaigns.setGroups(campaignId, groupIds)
      : unavailable(),

  updatePublishingItemStatus: (
    itemId: string,
    status: CampaignItemStatus,
    note?: string
  ): Promise<IpcResult<CampaignGroupItem>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.publishing.updateItemStatus(itemId, status, note)
      : unavailable(),

  recordPublishingAction: (
    itemId: string,
    action: 'opened_chrome' | 'copied_content' | 'copied_image',
    note?: string
  ): Promise<IpcResult<PublishingLogEntry>> =>
    window.groupPublisherAPI
      ? window.groupPublisherAPI.publishing.recordAction(itemId, action, note)
      : unavailable(),

  listHistory: (filter?: HistoryListFilter): Promise<IpcResult<PublishingLogEntry[]>> =>
    window.groupPublisherAPI ? window.groupPublisherAPI.history.list(filter) : unavailable(),

  // Logger
  reportRendererError: async (payload: RendererErrorPayload): Promise<void> => {
    if (!window.groupPublisherAPI) return;
    try {
      await window.groupPublisherAPI.logger.reportRendererError(payload);
    } catch {
      // Avoid recursive errors
    }
  },
};
