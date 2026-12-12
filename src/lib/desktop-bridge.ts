import type {
  AppInfo,
  ChromeStatus,
  IpcResult,
  RendererErrorPayload,
  SystemHealth,
} from '@shared/types';

function createBridgeUnavailableResult<T>(): IpcResult<T> {
  return {
    ok: false,
    error: {
      code: 'PRELOAD_UNAVAILABLE',
      message:
        'Preload API không khả dụng. Ứng dụng cần được chạy trong môi trường Electron desktop.',
    },
  };
}

export const desktopBridge = {
  isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.groupPublisherAPI);
  },

  async getAppInfo(): Promise<IpcResult<AppInfo>> {
    if (!window.groupPublisherAPI) {
      return createBridgeUnavailableResult<AppInfo>();
    }
    return window.groupPublisherAPI.app.getInfo();
  },

  async checkSystemHealth(): Promise<IpcResult<SystemHealth>> {
    if (!window.groupPublisherAPI) {
      return createBridgeUnavailableResult<SystemHealth>();
    }
    return window.groupPublisherAPI.app.healthCheck();
  },

  async checkChrome(customPath?: string): Promise<IpcResult<ChromeStatus>> {
    if (!window.groupPublisherAPI) {
      return createBridgeUnavailableResult<ChromeStatus>();
    }
    return window.groupPublisherAPI.chrome.check(customPath);
  },

  async copyText(text: string): Promise<IpcResult<{ copied: boolean; length: number }>> {
    if (!window.groupPublisherAPI) {
      return createBridgeUnavailableResult();
    }
    return window.groupPublisherAPI.clipboard.copyText(text);
  },

  async reportRendererError(payload: RendererErrorPayload): Promise<void> {
    if (!window.groupPublisherAPI) {
      return;
    }
    try {
      await window.groupPublisherAPI.logger.reportRendererError(payload);
    } catch {
      // Avoid recursive logging errors
    }
  },
};
