import { contextBridge, ipcRenderer } from 'electron';
import { ALLOWED_IPC_CHANNELS, IPC_CHANNELS, type IpcChannel } from '@shared/ipc-channels';
import type { GroupPublisherAPI, IpcResult, RendererErrorPayload } from '@shared/types';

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
  },
  chrome: {
    check: (customPath?: string) =>
      invokeChannel(IPC_CHANNELS.CHROME_CHECK, { customPath }),
    openUrl: (url: string, customPath?: string) =>
      invokeChannel(IPC_CHANNELS.CHROME_OPEN_URL, { url, customPath }),
  },
  clipboard: {
    copyText: (text: string) =>
      invokeChannel(IPC_CHANNELS.CLIPBOARD_COPY_TEXT, { text }),
  },
  logger: {
    reportRendererError: (payload: RendererErrorPayload) =>
      invokeChannel(IPC_CHANNELS.LOGGER_REPORT_RENDERER_ERROR, payload),
  },
};

contextBridge.exposeInMainWorld('groupPublisherAPI', groupPublisherAPI);
