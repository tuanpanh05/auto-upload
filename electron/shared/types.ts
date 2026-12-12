export interface IpcError {
  code: string;
  message: string;
  details?: string;
}

export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: IpcError };

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  arch: string;
  isDev: boolean;
  electronVersion: string;
  nodeVersion: string;
  chromeVersion: string;
  userDataPath: string;
  databasePath: string;
  logFilePath: string;
}

export interface DatabaseHealth {
  status: 'ready' | 'error';
  path: string;
  schemaVersion: number;
  appliedMigrations: string[];
  tableCount: number;
  inUserData: boolean;
  errorMessage?: string;
}

export interface ChromeStatus {
  available: boolean;
  executablePath: string | null;
  source: 'custom' | 'system' | 'none';
  message: string;
}

export interface SystemHealth {
  checkedAt: string;
  ipcConnected: boolean;
  database: DatabaseHealth;
  chrome: ChromeStatus;
}

export interface RendererErrorPayload {
  message: string;
  source?: string;
  stack?: string;
}

// ============================================================================
// Sprint 2: Content, Images & Facebook Groups
// ============================================================================

export type ContentStatus = 'draft' | 'ready' | 'archived';

export interface ContentImage {
  id: string;
  contentId: string;
  filePath: string; // relative path under <userData>/media/images/
  mediaUrl: string; // gp-media://<relativePath>
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sortOrder: number;
  createdAt: string;
}

export interface ContentItem {
  id: string;
  title: string;
  body: string;
  tags: string[];
  status: ContentStatus;
  images: ContentImage[];
  createdAt: string;
  updatedAt: string;
}

export interface ContentListFilter {
  search?: string;
  status?: ContentStatus | 'all';
  tag?: string;
}

export interface CreateContentInput {
  title: string;
  body: string;
  tags?: string[];
  status?: ContentStatus;
}

export interface UpdateContentInput {
  id: string;
  title: string;
  body: string;
  tags?: string[];
  status?: ContentStatus;
}

export type GroupStatus = 'active' | 'inactive' | 'archived';

export interface FacebookGroup {
  id: string;
  name: string;
  url: string;
  normalizedUrl: string;
  category: string;
  notes: string;
  status: GroupStatus;
  createdAt: string;
  updatedAt: string;
}

export interface GroupListFilter {
  search?: string;
  status?: GroupStatus | 'all';
  category?: string;
}

export interface GroupListResponse {
  items: FacebookGroup[];
  categories: string[];
}

export interface CreateGroupInput {
  name: string;
  url: string;
  category?: string;
  notes?: string;
  status?: GroupStatus;
}

export interface UpdateGroupInput {
  id: string;
  name: string;
  url: string;
  category?: string;
  notes?: string;
  status?: GroupStatus;
}

export type CsvRowClassification =
  | 'valid'
  | 'duplicate_in_db'
  | 'duplicate_in_file'
  | 'invalid';

export interface CsvPreviewRow {
  rowNumber: number;
  name: string;
  url: string;
  normalizedUrl: string;
  category: string;
  notes: string;
  status: GroupStatus;
  classification: CsvRowClassification;
  reason?: string;
}

export interface CsvImportPreview {
  cancelled?: boolean;
  previewId: string;
  fileName: string;
  totalRows: number;
  validCount: number;
  duplicateInDbCount: number;
  duplicateInFileCount: number;
  invalidCount: number;
  rows: CsvPreviewRow[];
}

export interface CsvImportCommitResult {
  insertedCount: number;
  skippedDuplicateCount: number;
  invalidCount: number;
}

// ============================================================================
// Sprint 3: Campaigns, Publishing Assistant, History & Settings
// ============================================================================

export type CampaignStatus = 'draft' | 'active' | 'completed' | 'archived';
export type CampaignItemStatus = 'pending' | 'published_user_confirmed' | 'skipped';

export interface CampaignGroupItem {
  id: string;
  campaignId: string;
  groupId: string;
  groupName: string;
  groupUrl: string;
  groupCategory: string;
  groupNotes: string;
  status: CampaignItemStatus;
  userConfirmedAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignSummary {
  id: string;
  name: string;
  contentId: string | null;
  contentTitle: string | null;
  status: CampaignStatus;
  notes: string;
  totalGroups: number;
  confirmedCount: number;
  skippedCount: number;
  pendingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignDetail extends CampaignSummary {
  content: ContentItem | null;
  items: CampaignGroupItem[];
}

export interface CreateCampaignInput {
  name: string;
  contentId: string | null;
  groupIds: string[];
  status?: CampaignStatus;
  notes?: string;
}

export interface UpdateCampaignInput {
  id: string;
  name: string;
  contentId: string | null;
  status?: CampaignStatus;
  notes?: string;
}

export interface PublishingLogEntry {
  id: string;
  campaignItemId: string | null;
  campaignId: string | null;
  campaignName: string | null;
  groupId: string | null;
  groupName: string | null;
  groupUrl: string | null;
  action: string;
  status: string;
  note: string;
  createdAt: string;
}

export interface HistoryListFilter {
  search?: string;
  status?: string;
  limit?: number;
}

export interface DashboardSummary {
  totalContents: number;
  totalGroups: number;
  totalCampaigns: number;
  userConfirmedPosts: number;
  recentLogs: PublishingLogEntry[];
}

export interface AppSettingsMap {
  chromePath: string;
}

// ============================================================================
// Preload Bridge API
// ============================================================================

export interface GroupPublisherAPI {
  app: {
    getInfo: () => Promise<IpcResult<AppInfo>>;
    healthCheck: () => Promise<IpcResult<SystemHealth>>;
    getDashboardSummary: () => Promise<IpcResult<DashboardSummary>>;
  };
  settings: {
    getAll: () => Promise<IpcResult<AppSettingsMap>>;
    set: (key: keyof AppSettingsMap, value: string) => Promise<IpcResult<AppSettingsMap>>;
    pickChromePath: () => Promise<IpcResult<{ cancelled: boolean; path?: string }>>;
  };
  chrome: {
    check: (customPath?: string) => Promise<IpcResult<ChromeStatus>>;
    openUrl: (
      url: string,
      customPath?: string
    ) => Promise<IpcResult<{ opened: boolean; executablePath: string }>>;
  };
  clipboard: {
    copyText: (text: string) => Promise<IpcResult<{ copied: boolean; length: number }>>;
    copyImage: (relativePath: string) => Promise<IpcResult<{ copied: boolean }>>;
  };
  media: {
    revealInFolder: (relativePath: string) => Promise<IpcResult<{ revealed: boolean }>>;
  };
  content: {
    list: (filter?: ContentListFilter) => Promise<IpcResult<ContentItem[]>>;
    get: (id: string) => Promise<IpcResult<ContentItem>>;
    create: (input: CreateContentInput) => Promise<IpcResult<ContentItem>>;
    update: (input: UpdateContentInput) => Promise<IpcResult<ContentItem>>;
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>;
    duplicate: (id: string) => Promise<IpcResult<ContentItem>>;
    attachImages: (contentId: string) => Promise<IpcResult<ContentImage[]>>;
    removeImage: (contentId: string, imageId: string) => Promise<IpcResult<{ deleted: boolean }>>;
    reorderImages: (
      contentId: string,
      orderedImageIds: string[]
    ) => Promise<IpcResult<ContentImage[]>>;
  };
  groups: {
    list: (filter?: GroupListFilter) => Promise<IpcResult<GroupListResponse>>;
    create: (input: CreateGroupInput) => Promise<IpcResult<FacebookGroup>>;
    update: (input: UpdateGroupInput) => Promise<IpcResult<FacebookGroup>>;
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>;
    pickAndPreviewCsv: () => Promise<IpcResult<CsvImportPreview>>;
    commitCsvImport: (
      previewId: string,
      skipDuplicates?: boolean
    ) => Promise<IpcResult<CsvImportCommitResult>>;
    exportCsvTemplate: () => Promise<IpcResult<{ saved: boolean; filePath?: string }>>;
  };
  campaigns: {
    list: () => Promise<IpcResult<CampaignSummary[]>>;
    get: (id: string) => Promise<IpcResult<CampaignDetail>>;
    create: (input: CreateCampaignInput) => Promise<IpcResult<CampaignDetail>>;
    update: (input: UpdateCampaignInput) => Promise<IpcResult<CampaignDetail>>;
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>;
    setGroups: (campaignId: string, groupIds: string[]) => Promise<IpcResult<CampaignDetail>>;
  };
  publishing: {
    updateItemStatus: (
      itemId: string,
      status: CampaignItemStatus,
      note?: string
    ) => Promise<IpcResult<CampaignGroupItem>>;
    recordAction: (
      itemId: string,
      action: 'opened_chrome' | 'copied_content' | 'copied_image',
      note?: string
    ) => Promise<IpcResult<PublishingLogEntry>>;
  };
  history: {
    list: (filter?: HistoryListFilter) => Promise<IpcResult<PublishingLogEntry[]>>;
  };
  logger: {
    reportRendererError: (payload: RendererErrorPayload) => Promise<IpcResult<{ logged: boolean }>>;
  };
}
