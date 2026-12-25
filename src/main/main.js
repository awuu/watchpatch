'use strict';

const path = require('node:path');
const { app, globalShortcut, ipcMain, Menu, nativeImage, nativeTheme, Notification, screen, session, Tray } = require('electron');
const { createBarReader } = require('../core/bar');
const { createWatcher } = require('../core/state');
const { expand, placePatch, selectionToRegion } = require('../core/geometry');
const { TEXTS, pickLanguage, describe, describeEvent } = require('../core/texts');
const { openCapture } = require('./capture');
const settingsStore = require('./settings');
const windows = require('./windows');

const READ_EVERY = 1000;
const PATCH_SIZE = { width: 290, height: 74 }; // razem z miejscem na cień
const OUTLINE_MARGIN = 5;

let tray = null;
let homeWindow = null;
let selectWindows = []; // po jednym na monitor
let watch = null; // trwająca obserwacja, najwyżej jedna
let settings = null;
let shortcutWorks = true;

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const language = () => pickLanguage(settings.language, app.getLocale());
const texts = () => TEXTS[language()];

function sendWhenReady(window, data) {
  if (window.isDestroyed()) return;
  if (window.webContents.isLoading()) window.webContents.once('did-finish-load', () => window.webContents.send('data', data));
  else window.webContents.send('data', data);
}

// --- Zaznaczanie ---

function startSelecting() {
  if (selectWindows.length > 0) return;
  stopWatching();
  const cursorDisplay = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  selectWindows = screen.getAllDisplays().map((display) => {
    const window = windows.createSelectWindow(display.bounds);
    window.display = display;
    sendWhenReady(window, { language: language(), texts: texts().select });
    window.once('ready-to-show', () => {
      window.show();
      if (display.id === cursorDisplay.id) window.focus();
    });
    window.on('closed', stopSelecting); // np. Alt+F4
    return window;
  });
}

function stopSelecting() {
  const open = selectWindows;
  selectWindows = [];
  for (const window of open) if (!window.isDestroyed()) window.destroy();
}

function isRect(value) {
  return value !== null && typeof value === 'object'
    && ['x', 'y', 'width', 'height'].every((key) => Number.isFinite(value[key]) && Math.abs(value[key]) < 100000);
}

function finishSelecting(window, selection) {
  if (!isRect(selection)) return;
  const region = selectionToRegion(selection, window.display.bounds);
  if (!region) {
    sendWhenReady(window, { problem: selection.width * selection.height > 10000 ? 'big' : 'small' });
    return;
  }
  const { display } = window;
  stopSelecting();
  startWatching(display, region);
}

// --- Obserwacja ---

function startWatching(display, region) {
  const patchBounds = placePatch(PATCH_SIZE, region, display.workArea);
  const current = {
    region, capture: openCapture(display.id),
    reader: createBarReader(), watcher: createWatcher(), view: null, timer: null,
    outline: windows.createOutlineWindow(expand(region, OUTLINE_MARGIN)),
    patch: windows.createPatchWindow(patchBounds),
  };
  watch = current;
  current.patch.once('ready-to-show', () => current.patch.showInactive());
  current.outline.once('ready-to-show', () => current.outline.showInactive());
  current.patch.on('closed', () => { if (watch === current) stopWatching(); });
  current.patch.on('moved', () => keepPatchOutside(current));
  updateView(current, { state: 'searching', event: null, percent: null, secondsLeft: null });
  current.timer = setTimeout(() => readOnce(current), 300); // okno wyboru musi zdążyć zniknąć
  updateTray();
}

// Miniaturka przeciągnięta na pasek zasłoniłaby go przed nami samymi.
function keepPatchOutside(current) {
  const bounds = current.patch.getBounds();
  const { workArea } = screen.getDisplayMatching(bounds);
  const place = placePatch(PATCH_SIZE, current.region, workArea, { x: bounds.x, y: bounds.y });
  if (place.x !== bounds.x || place.y !== bounds.y) current.patch.setBounds(place);
}

async function readOnce(current) {
  const image = await current.capture.grab(current.region);
  if (watch !== current) return; // zatrzymane w trakcie odczytu

  const reading = image ? current.reader.read(image) : { percent: null, confidence: 0, kind: 'none' };
  const view = current.watcher.update(Date.now(), reading);
  updateView(current, view);
  if (view.event) notify(view);
  if (view.state === 'done') current.capture.close();
  else current.timer = setTimeout(() => readOnce(current), READ_EVERY);
}

function updateView(current, view) {
  if (current.view?.state !== view.state) {
    // Inne okno „zawsze na wierzchu” mogło nas przykryć.
    current.outline.moveTop();
    current.patch.moveTop();
  }
  current.view = view;
  const data = { language: language(), ...describe(view, language()) };
  sendWhenReady(current.patch, data);
  sendWhenReady(current.outline, data);
  tray.setToolTip(`WatchPatch: ${data.title}${data.percent ? ` (${data.percent})` : ''}`);
}

function stopWatching() {
  if (!watch) return;
  const { timer, patch, outline, capture } = watch;
  watch = null;
  clearTimeout(timer);
  capture.close();
  for (const window of [patch, outline]) if (!window.isDestroyed()) window.destroy();
  tray.setToolTip('WatchPatch');
  updateTray();
}

function notify(view) {
  const { title, body } = describeEvent(view, language());
  const notification = new Notification({ title, body, silent: !settings.sound, icon: windows.ICON });
  // Gdy Windows odmówi zwykłego powiadomienia, zostaje dymek przy ikonie.
  notification.on('failed', () => tray.displayBalloon({ title, content: body, noSound: !settings.sound }));
  notification.on('click', () => watch?.patch.show());
  notification.show();
}

// --- Okno główne, zasobnik, ustawienia ---

function showHome() {
  if (!homeWindow) {
    homeWindow = windows.createHomeWindow();
    homeWindow.once('ready-to-show', () => homeWindow?.show());
    homeWindow.on('closed', () => { homeWindow = null; });
  } else {
    homeWindow.show();
    homeWindow.focus();
  }
  refreshHome();
}

function refreshHome(problem = null) {
  if (!homeWindow) return;
  const { taken, invalid, ...home } = texts().home;
  const error = problem === 'invalid' ? invalid : shortcutWorks ? '' : taken(settings.shortcut);
  sendWhenReady(homeWindow, { language: language(), texts: { ...home, watch: texts().watch }, settings, error });
}

function updateTray() {
  const t = texts();
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t.watch, accelerator: shortcutWorks ? settings.shortcut : undefined, click: startSelecting },
    { label: t.stop, enabled: watch !== null, click: stopWatching },
    { type: 'separator' },
    { label: t.settings, click: showHome },
    { label: t.quit, click: () => app.quit() },
  ]));
}

function registerShortcut() {
  globalShortcut.unregisterAll();
  shortcutWorks = globalShortcut.register(settings.shortcut, startSelecting);
}

function changeSettings(input) {
  const changes = settingsStore.clean(input);
  if (Object.keys(changes).length === 0) return refreshHome('invalid');
  settings = { ...settings, ...changes };
  settingsStore.save(settingsFile(), settings);
  if ('shortcut' in changes) registerShortcut();
  if ('autostart' in changes) setAutostart();
  if (watch) updateView(watch, watch.view);
  updateTray();
  refreshHome();
}

// Wersja portable rozpakowuje się do folderu tymczasowego, więc Windows musi
// uruchamiać oryginalny plik, a nie rozpakowaną kopię.
function setAutostart() {
  app.setLoginItemSettings({
    openAtLogin: settings.autostart, args: ['--hidden'],
    path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath,
  });
}

// Każda wiadomość z okna: sprawdzamy, kto ją wysłał i czy wolno mu o to prosić.
function handleAction(event, action, value) {
  const { sender } = event;
  const selecting = selectWindows.find((window) => window.webContents === sender);
  if (selecting) {
    if (action === 'select') finishSelecting(selecting, value);
    if (action === 'cancel') stopSelecting();
  } else if (watch && sender === watch.capture.webContents) {
    watch.capture.handle(action, value);
  } else if (watch && sender === watch.patch.webContents) {
    if (action === 'stop') stopWatching();
    if (action === 'again') startSelecting();
  } else if (homeWindow && sender === homeWindow.webContents) {
    if (action === 'watch') { homeWindow.hide(); startSelecting(); }
    if (action === 'settings') changeSettings(value);
    if (action === 'pause-shortcut') globalShortcut.unregisterAll();
    if (action === 'resume-shortcut') { registerShortcut(); refreshHome(); }
  }
}

function start() {
  app.setAppUserModelId(app.isPackaged ? 'com.awuu.watchpatch' : process.execPath);
  // Aplikacja nie ma prawa łączyć się z siecią: przepuszczamy tylko własne pliki.
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !details.url.startsWith('file://') }));
  // Jedyne pozwolenie: strumień ekranu dla naszego ukrytego okna.
  session.defaultSession.setPermissionRequestHandler((contents, permission, callback) => {
    callback(permission === 'display-capture' && contents === watch?.capture.webContents);
  });

  settings = settingsStore.load(settingsFile());
  tray = new Tray(nativeImage.createFromPath(windows.ICON).resize({ width: 32, height: 32, quality: 'best' }));
  tray.setToolTip('WatchPatch');
  tray.on('click', () => (watch ? watch.patch.show() : showHome()));
  registerShortcut();
  updateTray();
  ipcMain.on('action', handleAction);
  nativeTheme.on('updated', () => { if (homeWindow) windows.matchTitleBar(homeWindow); });
  if (!process.argv.includes('--hidden') || !shortcutWorks) showHome();
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', showHome);
  app.on('window-all-closed', () => {}); // zostajemy w zasobniku
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.whenReady().then(start);
} else {
  app.quit();
}
