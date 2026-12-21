/**
 * Verselio Flat-File CMS — Native Desktop Application Main Process (Electron).
 *
 * Embeds the built-in Express + Post-Quantum Flat-File webserver directly
 * in-process (binding 127.0.0.1:3000 with automatic fallback to a free port
 * if 3000 is busy) and renders Verselio in a native OS BrowserWindow.
 * Zero Node.js/npm/npx installation, zero .bat/.sh launchers, zero terminal windows.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { app, BrowserWindow, dialog, Menu, shell, type MenuItemConstructorOptions } from 'electron';
import { startVerselioServer, type RunningVerselioServer } from '../server/verselioServer';

process.env.NODE_ENV = 'production';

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

function httpGetText(url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 0,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => {
      req.destroy(new Error(`HTTP timeout requesting ${url}`));
    });
  });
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
          label: `Open Built-in Webserver in Browser (${serverUrl})`,
          click: () => {
            void shell.openExternal(serverUrl);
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
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [{ role: 'front' as const }] : [{ role: 'close' as const }]),
      ],
    },
  ];
  return Menu.buildFromTemplate(template);
}

async function ensureEmbeddedServer(): Promise<{
  server: RunningVerselioServer;
  iconPath: string | undefined;
}> {
  const { assetsRoot, distDir, iconPath } = resolvePackagedPaths();
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`Bundled web assets not found at ${distDir}`);
  }

  const dataDir =
    process.env.VERSELIO_DATA_DIR || path.join(app.getPath('userData'), 'verselio-store');
  const preferredPort =
    process.env.VERSELIO_DESKTOP_SMOKE_TEST === '1'
      ? 0
      : Number(process.env.PORT) || 3000;

  if (!embeddedServer) {
    embeddedServer = await startVerselioServer({
      port: preferredPort,
      fallbackToRandomPort: true,
      host: '127.0.0.1',
      dataDir,
      assetsRoot,
      distDir,
      isDesktopApp: true,
    });
  }

  return { server: embeddedServer, iconPath };
}

async function runPackagedSmokeTest(): Promise<void> {
  const { server } = await ensureEmbeddedServer();
  const health = await httpGetText(`${server.url}/api/system/health`);
  if (health.status !== 200) {
    throw new Error(`Built-in webserver /api/system/health returned HTTP ${health.status}`);
  }
  const parsed = JSON.parse(health.body) as { ok?: boolean };
  if (!parsed || parsed.ok !== true) {
    throw new Error(`Unexpected health payload: ${health.body}`);
  }

  const ui = await httpGetText(`${server.url}/`);
  if (ui.status !== 200 || !ui.body.toLowerCase().includes('<html')) {
    throw new Error(`Built-in webserver did not serve CMS UI (status=${ui.status})`);
  }

  const preview = await httpGetText(`${server.url}/site-preview/`);
  if (preview.status !== 200 || !preview.body.toLowerCase().includes('<html')) {
    throw new Error(`Built-in webserver did not serve static /site-preview/ (status=${preview.status})`);
  }

  console.log(
    `PACKAGED ELECTRON SMOKE TEST PASSED: ${server.url} (health=200, ui=200, preview=200)`
  );
  await server.close();
  embeddedServer = null;
  app.exit(0);
}

async function createDesktopWindow(): Promise<void> {
  const { server, iconPath } = await ensureEmbeddedServer();
  const serverUrl = server.url;
  Menu.setApplicationMenu(buildNativeMenu(serverUrl, server.vaultRootDir, iconPath));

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

const isSmokeMode =
  process.env.VERSELIO_DESKTOP_SMOKE_TEST === '1' || process.argv.includes('--smoke-test');

if (isSmokeMode) {
  app.disableHardwareAcceleration();
  if (process.platform === 'darwin') {
    app.dock?.hide();
  }
  const watchdog = setTimeout(() => {
    console.error('Packaged Electron smoke test timed out after 25s.');
    app.exit(1);
  }, 25_000);
  watchdog.unref();

  app.whenReady().then(async () => {
    try {
      await runPackagedSmokeTest();
    } catch (err) {
      console.error('Packaged Electron smoke test FAILED:', err);
      if (embeddedServer) {
        await embeddedServer.close().catch(() => {});
      }
      app.exit(1);
    }
  });
} else {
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
        dialog.showErrorBox(
          'Verselio Startup Error',
          `Failed to start built-in CMS webserver:\n${message}`
        );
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
}
