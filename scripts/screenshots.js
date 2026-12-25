'use strict';

// Robi zdjęcia i klatki GIF-a do README: npx electron scripts/screenshots.js
// Wszystko to prawdziwa aplikacja na prawdziwym ekranie, na tle strony testowej.
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, desktopCapturer, ipcMain, nativeTheme, screen } = require('electron');
process.env.WATCHPATCH_LANGUAGE = 'en';
const { sleep, until, windowOf, run, openPage, barOnScreen, select, readPatch, untilState, shoot } = require('../test/app/driver');
const { TEXTS, LANGUAGES, describe } = require('../src/core/texts');
const { createPatchWindow } = require('../src/main/windows');

const docs = path.join(__dirname, '../docs');
const frames = process.env.FRAMES; // folder na klatki GIF-a
const { qrShape } = require('../src/main/qr');
require('../src/main/main.js');

const PAGE = { width: 640, height: 340, x: 30, y: 160 };
// Bez rogów okna, bo za nimi widać pulpit.
const inside = (page) => { const b = page.getContentBounds(); return { x: b.x + 8, y: b.y + 8, width: b.width - 16, height: b.height - 16 }; };
const openDemo = async (query) => {
  const page = await openPage({ scene: 1, ...query }, PAGE);
  await sleep(300);
  return page;
};
const stop = async () => { await run(windowOf('patch.html'), `document.getElementById('stop').click()`).catch(() => {}); await sleep(300); };

// Nagrywa fragment ekranu ze strony testowej, 10 klatek na sekundę.
async function openRecorder(rect) {
  const display = screen.getPrimaryDisplay();
  const [source] = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
  const window = new BrowserWindow({ show: false, webPreferences: { partition: 'recorder', nodeIntegration: true, contextIsolation: false, backgroundThrottling: false } });
  await window.loadFile(path.join(__dirname, 'states.html'));
  const scale = display.scaleFactor;
  await window.webContents.executeJavaScript(`(async () => {
    const video = document.createElement('video'); video.muted = true;
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: '${source.id}', minWidth: ${display.bounds.width * scale}, maxWidth: ${display.bounds.width * scale}, minHeight: ${display.bounds.height * scale}, maxHeight: ${display.bounds.height * scale}, maxFrameRate: 15 } } });
    await video.play();
    const canvas = document.createElement('canvas'); canvas.width = ${rect.width}; canvas.height = ${rect.height};
    const context = canvas.getContext('2d');
    window.timer = setInterval(() => {
      context.drawImage(video, ${rect.x * scale}, ${rect.y * scale}, ${rect.width * scale}, ${rect.height * scale}, 0, 0, canvas.width, canvas.height);
      require('electron').ipcRenderer.send('frame', canvas.toDataURL('image/png'));
    }, 100);
  })()`, true);
  return window;
}

async function recordDemo() {
  let count = 0;
  ipcMain.on('frame', (_event, url) => fs.writeFileSync(path.join(frames, `${String(count++).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64')));
  const page = await openDemo({ style: 'flat', seconds: 16 });
  const recorder = await openRecorder(inside(page));
  await sleep(500);
  await select(await barOnScreen(page), { beforeRelease: () => sleep(500) });
  await untilState('done', 30000);
  await sleep(2000);
  recorder.destroy();
  await stop();
  page.destroy();
}

async function photos() {
  if (process.env.ONLY_WINDOWS) { if (process.env.ONLY_WINDOWS !== 'home') await photoPhone(); return photoHome(); }
  const light = await openDemo({ style: 'stripes', seconds: 60, start: 30 });
  await select(await barOnScreen(light), { beforeRelease: () => shoot(inside(light), path.join(docs, 'select.png')) });
  await until(async () => /about/i.test((await readPatch())?.title), 15000, 'czas');
  await shoot(inside(light), path.join(docs, 'watching-light.png'));
  await stop();
  light.destroy();

  const dark = await openDemo({ style: 'shine', seconds: 400, start: 55, dark: 1 });
  await select(await barOnScreen(dark));
  await until(async () => /about/i.test((await readPatch())?.title), 25000, 'czas');
  await shoot(inside(dark), path.join(docs, 'watching-dark.png'));

  // Każdy stan miniaturki: prawdziwe okno, podstawione dane.
  await stop();
  const patch = createPatchWindow({ x: 60, y: 200, width: 320, height: 74 });
  await patch.loaded;
  patch.showInactive();
  const base = { event: null, secondsLeft: null, stoodFor: null, watchedFor: 660, percent: 62 };
  const views = [
    { ...base, state: 'searching', percent: null }, { ...base, state: 'running', secondsLeft: 240 },
    { ...base, state: 'done', percent: 100 }, { ...base, state: 'stuck', stoodFor: 180 },
    { ...base, state: 'vanished', percent: 97 }, { ...base, state: 'endless', percent: null },
    { ...base, state: 'unseen', percent: null }, { ...base, state: 'running', percent: 8, secondsLeft: 5400 },
  ];
  const sheets = { en: views, pl: views, zh: views, ru: views };
  for (const [language, list] of Object.entries(sheets)) {
    const images = [];
    for (const view of list) {
      patch.webContents.send('data', { language, ...describe(view, language) });
      await sleep(1100); // pierścień wypełnia się płynnie
      images.push((await patch.webContents.capturePage()).toDataURL());
    }
    await sheet('states.html', `states-${language}.png`, `document.body.innerHTML = ${JSON.stringify(images.map((url) => `<img src="${url}">`).join(''))}`);
  }
  patch.destroy();
  dark.destroy();
  await sheet('how.html', 'how-it-reads.png', 'document.fonts.ready');

  await photoPhone();
  await photoHome();
}

// Telefon: prawdziwa strona panelu w oknie o wymiarach telefonu.
async function photoPhone() {
  const home = windowOf('home.html');
  await run(home, `document.getElementById('phone').click()`);
  const url = await until(() => run(home, `document.getElementById('phone-link').hidden ? '' : document.getElementById('url').textContent`), 5000, 'adres panelu');
  const page = await openDemo({ style: 'stripes', seconds: 50, start: 45 });
  await select(await barOnScreen(page));
  const window = new BrowserWindow({ width: 320, height: 656, useContentSize: true, frame: false, show: false, enableLargerThanScreen: true, webPreferences: { partition: 'phone', offscreen: true } });
  await window.loadURL(url);
  const take = async () => { await sleep(1800); return (await window.webContents.capturePage()).toDataURL(); };
  await until(async () => /about/i.test((await readPatch())?.title), 15000, 'czas');
  const images = [await take()];
  await untilState('done', 40000);
  images.push(await take());
  window.destroy();
  await stop();
  page.destroy();
  await run(home, `document.getElementById('phone').click()`);
  await sheet('phones.html', 'phone.png', `document.querySelectorAll('img').forEach((img, i) => { img.src = ${JSON.stringify(images)}[i]; })`);
}

async function photoHome() {
  const home = windowOf('home.html');
  home.show();
  const example = 'http://192.168.1.20:47620/your-private-link/';
  for (const theme of ['light', 'dark']) {
    nativeTheme.themeSource = theme;
    await sleep(2000);
    fs.writeFileSync(path.join(docs, `home-${theme}.png`), (await home.webContents.capturePage()).toPNG());
  }
  // Przykładowy adres, żeby w README nie było prawdziwego.
  nativeTheme.themeSource = 'light';
  const { invalid, taken, ...homeTexts } = TEXTS.en.home;
  home.webContents.send('data', {
    language: 'en', languages: LANGUAGES, askLanguage: false, error: '', texts: { ...homeTexts, watch: TEXTS.en.watch },
    settings: { shortcut: 'Win+Alt+P', sound: true, language: 'en', autostart: false, background: true, phone: true },
    phone: { url: example, qr: qrShape(example) },
  });
  await sleep(1500);
  fs.writeFileSync(path.join(docs, 'home-phone.png'), (await home.webContents.capturePage()).toPNG());
  await photoWelcome();
}

// Pierwszy start: pytanie o język.
async function photoWelcome() {
  const home = windowOf('home.html');
  home.webContents.send('data', {
    language: 'en', languages: LANGUAGES, askLanguage: true, error: '', phone: null, texts: { ...TEXTS.en.home, watch: '', taken: '', invalid: '' },
    settings: { shortcut: 'Win+Alt+P', sound: true, language: '', autostart: false, background: true, phone: false },
  });
  await sleep(1200);
  fs.writeFileSync(path.join(docs, 'welcome.png'), (await home.webContents.capturePage()).toPNG());
}

async function sheet(page, file, code) {
  const window = new BrowserWindow({ width: 912, height: 600, useContentSize: true, show: false, frame: false, x: 0, y: 0 });
  await window.loadFile(path.join(__dirname, page));
  await window.webContents.executeJavaScript(`Promise.resolve(${code}).then(() => null)`);
  const { width, height } = await window.webContents.executeJavaScript(`({ width: document.body.offsetWidth, height: document.body.offsetHeight })`);
  window.setContentSize(width, height);
  window.showInactive();
  await sleep(500);
  fs.writeFileSync(path.join(docs, file), (await window.webContents.capturePage()).toPNG());
  window.destroy();
}

app.whenReady().then(async () => {
  await until(() => windowOf('home.html')?.isVisible(), 15000, 'okno główne');
  await sleep(1000);
  if (frames) await recordDemo();
  if (!process.env.ONLY_GIF) await photos();
  console.log('gotowe');
  app.exit();
}).catch((error) => { console.error(error); app.exit(1); });
