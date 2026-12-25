'use strict';

// Steruje prawdziwą aplikacją na prawdziwym ekranie: otwiera stronę testową,
// zaznacza pasek myszką i czyta, co pokazuje miniaturka.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, desktopCapturer, screen } = require('electron');

// Osobny folder ustawień, żeby test nie ruszał ustawień użytkownika.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'watchpatch-test-')));

fs.writeFileSync(path.join(app.getPath('userData'), 'settings.json'), JSON.stringify({ language: process.env.WATCHPATCH_LANGUAGE ?? 'pl' }));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const windowOf = (page) => BrowserWindow.getAllWindows().find((window) => !window.isDestroyed() && window.webContents.getURL().includes(page));
const run = (window, code) => window.webContents.executeJavaScript(code);

async function until(check, timeout, what) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = await check();
    if (value) return value;
    await sleep(100);
  }
  throw new Error(`Nie doczekałem się: ${what}`);
}

async function openPage(query, bounds = {}) {
  const area = screen.getPrimaryDisplay().workArea;
  const window = new BrowserWindow({
    width: 420, height: 112, x: area.x + 40, y: area.y + 120, frame: false, alwaysOnTop: true, useContentSize: true, ...bounds,
  });
  window.setAlwaysOnTop(true, 'screen-saver'); // nad oknami pełnoekranowymi
  window.setMenu(null);
  await window.loadFile(path.join(__dirname, '../page/bars.html'), { query: { clean: 1, ...query } });
  await sleep(400);
  return window;
}

async function barOnScreen(page) {
  const rect = await run(page, `(() => { const r = document.querySelector('.track, progress').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
  const content = page.getContentBounds();
  return { ...rect, x: rect.x + content.x, y: rect.y + content.y };
}

// Zaznacza prostokąt na ekranie tak jak człowiek: naciska, ciągnie, puszcza.
async function select(rect, { margin = 6, beforeRelease = async () => {} } = {}) {
  const home = await until(() => windowOf('home.html'), 5000, 'okno główne');
  await until(() => !home.webContents.isLoading(), 5000, 'wczytanie okna głównego');
  await run(home, `document.getElementById('watch').click()`);
  const target = await until(() => windowOf('select.html'), 5000, 'okno zaznaczania');
  await until(() => target.isVisible(), 5000, 'widoczne okno zaznaczania');
  await sleep(300);
  const all = BrowserWindow.getAllWindows().filter((window) => window.webContents.getURL().includes('select.html'));
  const window = all.find((candidate) => { const b = candidate.getBounds(); return rect.x >= b.x && rect.x < b.x + b.width && rect.y >= b.y && rect.y < b.y + b.height; });
  const bounds = window.getBounds();
  const from = { x: Math.round(rect.x - bounds.x - margin), y: Math.round(rect.y - bounds.y - margin) };
  const to = { x: Math.round(from.x + rect.width + 2 * margin), y: Math.round(from.y + rect.height + 2 * margin) };
  const send = (type, point) => window.webContents.sendInputEvent({ type, ...point, button: 'left', clickCount: 1 });
  send('mouseDown', from);
  for (let i = 1; i <= 10; i++) {
    send('mouseMove', { x: Math.round(from.x + ((to.x - from.x) * i) / 10), y: Math.round(from.y + ((to.y - from.y) * i) / 10) });
    await sleep(20);
  }
  await beforeRelease(window);
  send('mouseUp', to);
}

async function readPatch() {
  const patch = windowOf('patch.html');
  if (!patch || patch.webContents.isLoading()) return null;
  return run(patch, `({ state: document.body.className.split(' ')[0], title: document.getElementById('title').textContent, percent: parseInt(document.getElementById('percent').textContent.replace(/[^0-9]/g, '')) })`);
}

const untilState = (state, timeout) => until(async () => { const view = await readPatch(); return view?.state === state && view; }, timeout, `stan ${state}`);

// Zrzut samego okna testowego i miniaturki, nigdy całego pulpitu.
async function shoot(rect, file) {
  const display = screen.getDisplayMatching(rect);
  const size = { width: Math.round(display.bounds.width * display.scaleFactor), height: Math.round(display.bounds.height * display.scaleFactor) };
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size });
  const image = sources.find((source) => source.display_id === String(display.id)).thumbnail;
  const scale = image.getSize().width / display.bounds.width;
  const part = image.crop({
    x: Math.round((rect.x - display.bounds.x) * scale), y: Math.round((rect.y - display.bounds.y) * scale),
    width: Math.round(rect.width * scale), height: Math.round(rect.height * scale),
  });
  if (file) fs.writeFileSync(file, part.toPNG());
  return part;
}

module.exports = { sleep, until, windowOf, run, openPage, barOnScreen, select, readPatch, untilState, shoot };
