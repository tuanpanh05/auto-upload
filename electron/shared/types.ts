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

export interface GroupPublisherAPI {
  app: {
    getInfo: () => Promise<IpcResult<AppInfo>>;
    healthCheck: () => Promise<IpcResult<SystemHealth>>;
  };
  chrome: {
    check: (customPath?: string) => Promise<IpcResult<ChromeStatus>>;
    openUrl: (url: string, customPath?: string) => Promise<IpcResult<{ opened: boolean; executablePath: string }>>;
  };
  clipboard: {
    copyText: (text: string) => Promise<IpcResult<{ copied: boolean; length: number }>>;
  };
  logger: {
    reportRendererError: (payload: RendererErrorPayload) => Promise<IpcResult<{ logged: boolean }>>;
  };
}
