/**
 * Verselio Flat-File CMS — Native Desktop Application Main Process (Electron).
 *
 * Embeds the Express + Post-Quantum Flat-File backend directly in-process on a
 * dedicated local loopback port (127.0.0.1:0) and presents a native desktop
 * BrowserWindow with zero .bat/.sh launchers, zero terminal windows, and zero
 * external runtime dependencies.
 */
process.env.VERSELIO_EMBEDDED_DESKTOP = '1';
process.env.NODE_ENV = 'production';

import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, dialog, Menu, shell, type MenuItemConstructorOptions } from 'electron';
import { startVerselioServer, type RunningVerselioServer } from '../server';

let mainWindow: BrowserWindow | null = null;
let embeddedServer: RunningVerselioServer | null = null;
let isShuttingDown = false;

function resolvePackagedPaths(): {
  assetsRoot: string;
  distDir: string;
  iconPath: string | undefined;
} {
  const packagedAssetsRoot = path.join(process.resourcesPath, 'app-assets');
  const devRoot = path.resolve(__dirname, '..');
  const assetsRoot = app.isPackaged && fs.existsSync(packagedAssetsRoot) ? packagedAssetsRoot : devRoot;
  const distDir = path.join(assetsRoot, 'dist');

  const iconCandidates = [
    path.join(assetsRoot, 'icon.png'),
    path.join(distDir, 'pwa-512x512.png'),
    path.join(devRoot, 'public', 'pwa-512x512.png'),
  ];
  const iconPath = iconCandidates.find((p) => fs.existsSync(p));
  return { assetsRoot, distDir, iconPath };
}

function buildNativeMenu(serverUrl: string, vaultDir: string, iconPath?: string): Menu {
  const isMac = process.platform === 'darwin';
  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Static Site Preview Window',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => {
            const preview = new BrowserWindow({
              width: 1280,
              height: 840,
              title: 'Verselio — Live Site Preview',
              backgroundColor: '#0f172a',
              icon: iconPath,
              autoHideMenuBar: true,
              webPreferences: {
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
              },
            });
            void preview.loadURL(`${serverUrl}/site-preview/`);
          },
        },
        {
          label: 'Open Post-Quantum Vault Folder',
          click: () => {
            void shell.openPath(vaultDir);
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, ...(isMac ? [{ role: 'front' as const }] : [{ role: 'close' as const }])],
    },
  ];
  return Menu.buildFromTemplate(template);
}

async function createDesktopWindow(): Promise<void> {
  const { assetsRoot, distDir, iconPath } = resolvePackagedPaths();
  const dataDir =
    process.env.VERSELIO_DATA_DIR || path.join(app.getPath('userData'), 'verselio-store');

  if (!embeddedServer) {
    embeddedServer = await startVerselioServer({
      port: 0,
      host: '127.0.0.1',
      dataDir,
      assetsRoot,
      distDir,
      isDesktopApp: true,
    });
  }

  const serverUrl = embeddedServer.url;
  Menu.setApplicationMenu(buildNativeMenu(serverUrl, embeddedServer.vaultRootDir, iconPath));

  const preloadPath = path.join(__dirname, 'preload.cjs');
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Verselio — Flat-File CMS',
    backgroundColor: '#0f172a',
    icon: iconPath,
    show: false,
    webPreferences: {
      preload: fs.existsSync(preloadPath) ? preloadPath : undefined,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Open local preview popups inside native windows; route external URLs to default OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(serverUrl)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1280,
          height: 840,
          backgroundColor: '#0f172a',
          icon: iconPath,
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    }
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(serverUrl);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      await createDesktopWindow();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Verselio Desktop startup error:', err);
      dialog.showErrorBox('Verselio Startup Error', `Failed to start embedded CMS engine:\n${message}`);
      app.quit();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createDesktopWindow();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', (event) => {
    if (embeddedServer && !isShuttingDown) {
      isShuttingDown = true;
      event.preventDefault();
      const srv = embeddedServer;
      embeddedServer = null;
      void srv.close().finally(() => {
        app.quit();
      });
    }
  });
}
