// @ts-nocheck
import { app, BrowserWindow, shell } from 'electron';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let httpServerRef = null;
let mainWindow = null;

function configureEmbeddedFfmpeg() {
  try {
    const require = createRequire(import.meta.url);
    const ffmpegBin = require('ffmpeg-static');
    if (typeof ffmpegBin === 'string' && ffmpegBin.length > 0) {
      process.env.FFMPEG_PATH = ffmpegBin.replace('app.asar', 'app.asar.unpacked');
    }
  } catch {
    // Optional: falls back to system ffmpeg if available
  }
}

async function bootApp() {
  configureEmbeddedFfmpeg();

  process.env.NODE_ENV = 'production';
  process.env.VOZLOCAL_NO_AUTOSTART = '1';
  process.env.VOZLOCAL_HOST = '127.0.0.1';
  process.env.PORT = '0';
  process.env.VOZLOCAL_DIST_DIR = path.join(app.getAppPath(), 'dist');

  const { startServer } = await import('../electron-build/server.mjs');
  const { httpServer, port } = await startServer();
  httpServerRef = httpServer;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 620,
    title: 'VozLocal — Estudio de Voz MP3',
    backgroundColor: '#0B0D10',
    autoHideMenuBar: true,
    icon: path.join(app.getAppPath(), 'public', 'pwa-512x512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  bootApp().catch((err) => {
    console.error('VozLocal startup error:', err);
    app.quit();
  });
});

app.on('window-all-closed', () => {
  if (httpServerRef) {
    try {
      httpServerRef.close();
    } catch {
      // Ignore close error
    }
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
