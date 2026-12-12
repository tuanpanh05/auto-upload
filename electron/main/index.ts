import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, net, protocol, session } from 'electron';
import { closeDatabase, initializeDatabase } from './database/connection';
import { registerIpcHandlers } from './ipc/register-handlers';
import { logger } from './services/logger';
import { resolveSafeMediaAbsolutePath } from './services/image-service';

const isDev = process.env.NODE_ENV === 'development' && !app.isPackaged;
const DEV_SERVER_URL = 'http://127.0.0.1:5173';

let mainWindow: BrowserWindow | null = null;

// Register gp-media as a secure custom scheme before app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'gp-media',
    privileges: {
      standard: false,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function setupGlobalErrorHandlers(): void {
  process.on('uncaughtException', (error) => {
    logger.error('MainProcess', 'Uncaught exception', { error });
  });

  process.on('unhandledRejection', (reason) => {
    logger.error('MainProcess', 'Unhandled promise rejection', { reason });
  });
}

function registerMediaProtocol(userDataPath: string): void {
  protocol.handle('gp-media', (request) => {
    try {
      const rawRelative = decodeURIComponent(request.url.replace(/^gp-media:\/\//i, ''));
      const safeAbsPath = resolveSafeMediaAbsolutePath(userDataPath, rawRelative);
      return net.fetch(pathToFileURL(safeAbsPath).toString());
    } catch (error) {
      logger.warn('MediaProtocol', 'Blocked invalid gp-media request', {
        url: request.url,
        error,
      });
      return new Response('Forbidden', { status: 403 });
    }
  });
}

function configureContentSecurityPolicy(): void {
  if (isDev) {
    return;
  }

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: gp-media:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';",
        ],
      },
    });
  });
}

function createMainWindow(): BrowserWindow {
  const preloadPath = path.resolve(__dirname, '../preload/index.js');

  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    title: 'GROUP PUBLISHER',
    backgroundColor: '#f8fafc',
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
    },
  });

  // Block any attempt to open external websites inside Electron windows
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    const isAllowedDevNav = isDev && targetUrl.startsWith(DEV_SERVER_URL);
    const isAllowedFileNav = !isDev && targetUrl.startsWith('file://');
    if (!isAllowedDevNav && !isAllowedFileNav) {
      event.preventDefault();
      logger.warn('Security', 'Blocked navigation to external URL inside Electron window', {
        targetUrl,
      });
    }
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) {
    win.loadURL(DEV_SERVER_URL).catch((error) => {
      logger.error('MainProcess', 'Failed to load Vite dev server URL', { error });
    });
  } else {
    const indexHtmlPath = path.resolve(__dirname, '../../dist/index.html');
    win.loadFile(indexHtmlPath).catch((error) => {
      logger.error('MainProcess', 'Failed to load production index.html', { error });
    });
  }

  return win;
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    setupGlobalErrorHandlers();

    const userDataPath = app.getPath('userData');
    logger.initialize(userDataPath);
    logger.info('MainProcess', 'Starting GROUP PUBLISHER', {
      version: app.getVersion(),
      isDev,
      userDataPath,
    });

    registerMediaProtocol(userDataPath);
    configureContentSecurityPolicy();
    initializeDatabase(userDataPath);
    registerIpcHandlers();

    mainWindow = createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', () => {
    closeDatabase();
  });
}
