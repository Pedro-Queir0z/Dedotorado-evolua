'use strict';

/**
 * Processo principal do Evolua para desktop (Electron).
 *
 * A exportação web (`dist/`) usa caminhos absolutos e roteamento SPA, então
 * ela é servida por um pequeno servidor HTTP local em uma porta fixa. A porta
 * fixa garante que o `localStorage` (usado pelo AsyncStorage na web) continue
 * associado à mesma origem entre execuções — ou seja, os dados do usuário
 * persistem entre sessões.
 */

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');

const APP_NAME = 'Evolua';
const APP_TITLE = 'Evolua — Treinos e evolução';
const HOST = '127.0.0.1';
const PORT = 47823;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

// Em desenvolvimento: desktop/../dist. Empacotado: resources/app/dist (ou app.asar/dist).
const DIST_DIR = fs.existsSync(path.join(__dirname, 'dist'))
  ? path.join(__dirname, 'dist')
  : path.join(__dirname, '..', 'dist');

const ICON_PATH = [
  path.join(__dirname, 'icon.png'),
  path.join(__dirname, '..', 'assets', 'images', 'icon.png'),
].find((candidate) => fs.existsSync(candidate));

app.setName(APP_NAME);

/** @type {import('node:http').Server | null} */
let server = null;
/** @type {BrowserWindow | null} */
let mainWindow = null;

function resolveAssetPath(rawPathname) {
  let pathname;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }

  const relative = pathname.replace(/^\/+/, '');
  const candidate = path.resolve(DIST_DIR, relative);
  const root = path.resolve(DIST_DIR);
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    return null;
  }
  return candidate;
}

function handleRequest(req, res) {
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const candidate = resolveAssetPath(url.pathname);
  if (!candidate) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso negado');
    return;
  }

  // Qualquer rota sem arquivo correspondente cai no index.html (roteamento SPA).
  let filePath = candidate;
  try {
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) filePath = path.join(DIST_DIR, 'index.html');
  } catch {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  let data;
  try {
    data = fs.readFileSync(filePath);
  } catch (error) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': data.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : data);
}

function startServer() {
  return new Promise((resolve, reject) => {
    const localServer = http.createServer(handleRequest);

    localServer.once('error', (error) => {
      if (error && error.code === 'EADDRINUSE') {
        reject(
          new Error(
            `A porta local ${PORT} já está em uso por outro programa. Feche-o e abra o Evolua novamente.`,
          ),
        );
      } else {
        reject(error);
      }
    });

    localServer.listen(PORT, HOST, () => resolve(localServer));
  });
}

function isAppUrl(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    return parsed.protocol === 'http:' && parsed.hostname === HOST && parsed.port === String(PORT);
  } catch {
    return false;
  }
}

function openExternalSafely(targetUrl) {
  if (/^https?:\/\//i.test(targetUrl)) {
    shell.openExternal(targetUrl).catch(() => {});
  }
}

function createWindow() {
  const { screen } = require('electron');
  const { width: workWidth, height: workHeight } = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(500, Math.max(390, workWidth - 24));
  const height = Math.min(920, Math.max(620, workHeight - 48));

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 390,
    minHeight: 620,
    useContentSize: true,
    center: true,
    show: false,
    title: APP_TITLE,
    backgroundColor: '#090D0B',
    autoHideMenuBar: true,
    icon: ICON_PATH,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) mainWindow.show();
  });

  // Links externos abrem no navegador padrão, nunca dentro do app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalSafely(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
      openExternalSafely(url);
    }
  });

  // Atalhos úteis para desktop (recarregar, zoom e tela cheia).
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = input.key.toLowerCase();
    const ctrl = input.control || input.meta;
    if (input.key === 'F5' || (ctrl && key === 'r')) {
      event.preventDefault();
      mainWindow?.webContents.reload();
    } else if (input.key === 'F11') {
      event.preventDefault();
      mainWindow?.setFullScreen(!mainWindow.isFullScreen());
    } else if (ctrl && (input.key === '=' || input.key === '+')) {
      event.preventDefault();
      const zoom = mainWindow?.webContents.getZoomLevel() ?? 0;
      mainWindow?.webContents.setZoomLevel(Math.min(zoom + 0.5, 3));
    } else if (ctrl && input.key === '-') {
      event.preventDefault();
      const zoom = mainWindow?.webContents.getZoomLevel() ?? 0;
      mainWindow?.webContents.setZoomLevel(Math.max(zoom - 0.5, -2));
    } else if (ctrl && input.key === '0') {
      event.preventDefault();
      mainWindow?.webContents.setZoomLevel(0);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(`http://${HOST}:${PORT}/`);
}

// Uma única instância evita disputa pela porta fixa e pela gravação dos dados.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);

    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      dialog.showErrorBox(
        'Evolua',
        'Os arquivos do aplicativo não foram encontrados. Execute "npm run export:web" (ou "npm run desktop:package") antes de abrir a versão desktop.',
      );
      app.quit();
      return;
    }

    try {
      server = await startServer();
    } catch (error) {
      dialog.showErrorBox('Evolua', error instanceof Error ? error.message : String(error));
      app.quit();
      return;
    }

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('before-quit', () => {
    if (server) {
      server.close();
      server = null;
    }
  });
}
