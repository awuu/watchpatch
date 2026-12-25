'use strict';

const path = require('node:path');
const { BrowserWindow, nativeTheme, screen } = require('electron');

const ICON = path.join(__dirname, '../shared/icon.png');

// Wspólne ustawienia bezpieczeństwa dla każdego okna.
function createWindow(page, options) {
  const window = new BrowserWindow({
    show: false, icon: ICON, ...options,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false, devTools: false, backgroundThrottling: false,
    },
  });
  window.setMenu(null);
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.loaded = window.loadFile(path.join(__dirname, '..', page));
  window.loaded.catch(() => {}); // okno zamknięte, zanim się wczytało
  return window;
}

const OVERLAY = {
  frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false,
  fullscreenable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true,
};

function createSelectWindow(bounds) {
  const window = createWindow('select/select.html', { ...OVERLAY, ...bounds, movable: false, enableLargerThanScreen: true });
  window.setAlwaysOnTop(true, 'screen-saver');
  window.setBounds(bounds); // drugi raz, bo przy innej skali monitora pierwszy bywa zły
  return window;
}

function createPatchWindow(bounds) {
  const window = createWindow('patch/patch.html', { ...OVERLAY, ...bounds, title: 'WatchPatch' });
  window.setAlwaysOnTop(true, 'screen-saver');
  window.setBounds(bounds);
  return window;
}

// Ramka wokół obserwowanego obszaru. Kliknięcia przechodzą przez niego na wylot.
function createOutlineWindow(bounds) {
  const window = createWindow('patch/outline.html', { ...OVERLAY, ...bounds, focusable: false, movable: false });
  window.setAlwaysOnTop(true, 'screen-saver');
  window.setIgnoreMouseEvents(true);
  window.setBounds(bounds);
  return window;
}

// Nigdy nie jest pokazywane. Trzyma tylko strumień obrazu.
function createCaptureWindow() {
  return createWindow('capture/capture.html', { width: 100, height: 100, skipTaskbar: true });
}

// Pasek tytułu jest częścią okna, więc przyciski Windows muszą mieć jego kolory.
const titleBar = () => (nativeTheme.shouldUseDarkColors
  ? { color: '#000000', symbolColor: '#ffffff', height: 40 }
  : { color: '#f2f2f7', symbolColor: '#000000', height: 40 });

function matchTitleBar(window) {
  window.setTitleBarOverlay(titleBar());
  window.setBackgroundColor(titleBar().color);
}

function createHomeWindow() {
  return createWindow('home/home.html', {
    width: 400, height: 600, useContentSize: true, resizable: false, maximizable: false, title: 'WatchPatch',
    titleBarStyle: 'hidden', titleBarOverlay: titleBar(), backgroundColor: titleBar().color,
  });
}

// Okno ma wysokość swojej treści, ale nigdy większą niż ekran (wtedy się przewija).
function fitHeight(window, wanted) {
  const [width, height] = window.getContentSize();
  const { workArea } = screen.getDisplayMatching(window.getBounds());
  const fitted = Math.round(Math.min(Math.max(wanted, 300), workArea.height - 16));
  if (fitted === height) return;
  window.setContentSize(width, fitted);
  const bounds = window.getBounds();
  const lowest = workArea.y + workArea.height - bounds.height;
  if (bounds.y > lowest) window.setPosition(bounds.x, Math.max(workArea.y, lowest));
}

module.exports = {
  ICON, createSelectWindow, createPatchWindow, createOutlineWindow, createCaptureWindow, createHomeWindow, matchTitleBar, fitHeight,
};
