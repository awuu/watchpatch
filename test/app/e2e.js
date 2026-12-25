'use strict';

// Test całej aplikacji. Trwa około minuty i otwiera okna na ekranie:
//   npm run test:app
const assert = require('node:assert/strict');
const path = require('node:path');
const { app, globalShortcut, nativeImage, screen } = require('electron');
const { sleep, until, windowOf, run, openPage, barOnScreen, select, readPatch, untilState, shoot } = require('./driver');
const { TEXTS, LANGUAGES, describe } = require('../../src/core/texts');
const { createPatchWindow } = require('../../src/main/windows');
require('../../src/main/main.js');

const shots = process.env.WATCHPATCH_SHOTS; // folder na zrzuty, opcjonalnie
const save = (name) => (shots ? path.join(shots, name) : null);
const stop = async () => { const patch = windowOf('patch.html'); if (patch) await run(patch, `document.getElementById('stop').click()`).catch(() => {}); await sleep(200); };

const tests = {
  async 'każdy styl paska: odczyt zgadza się ze stroną'() {
    for (const style of ['flat', 'native', 'stripes', 'shine', 'gradient', 'thin']) {
      for (const dark of [false, true]) {
        const page = await openPage({ style, seconds: 300, start: 37, ...(dark ? { dark: 1 } : {}) });
        await select(await barOnScreen(page));
        const started = Date.now();
        const view = await until(async () => { const v = await readPatch(); return v?.percent >= 0 && v; }, 8000, `procent (${style})`);
        const real = await run(page, 'demo.percent()');
        console.log(`    ${style}${dark ? ' ciemny' : ''}: ${view.percent}% (naprawdę ${real.toFixed(1)}%), po ${((Date.now() - started) / 1000).toFixed(1)} s`);
        assert.ok(Math.abs(view.percent - real) <= 2);
        if (style === 'flat') await shoot(page.getContentBounds(), save(`flat-${dark}.png`));
        await stop();
        page.destroy();
      }
    }
  },
  async 'czas do końca, potem koniec'() {
    const page = await openPage({ style: 'flat', seconds: 24 });
    await select(await barOnScreen(page), { beforeRelease: () => shoot(page.getContentBounds(), save('select.png')) });
    const view = await until(async () => { const v = await readPatch(); return /\d/.test(v?.title || '') && v; }, 12000, 'czas do końca');
    const left = 24 * (1 - (await run(page, 'demo.percent()')) / 100);
    console.log(`    miniaturka: „${view.title}”, naprawdę ${left.toFixed(0)} s`);
    assert.ok(Math.abs(parseInt(view.title.match(/\d+/)[0]) - left) <= 8);
    await shoot(page.getContentBounds(), save('running.png'));
    await untilState('done', 30000);
    await shoot(page.getContentBounds(), save('done.png'));
    await stop();
    page.destroy();
  },
  async 'zniknięcie paska'() {
    const page = await openPage({ style: 'flat', seconds: 60, start: 50 });
    await select(await barOnScreen(page));
    await untilState('running', 8000);
    await sleep(1500);
    await run(page, 'demo.hide()');
    console.log(`    „${(await untilState('vanished', 8000)).title}”`);
    await run(page, 'demo.hide()');
    await untilState('running', 8000);
    await stop();
    page.destroy();
  },
  async 'pasek bez końca'() {
    const page = await openPage({ style: 'endless' });
    await select(await barOnScreen(page));
    await untilState('endless', 15000);
    await stop();
    page.destroy();
  },
  async 'miniaturka nie wchodzi na obserwowany obszar'() {
    const page = await openPage({ style: 'flat', seconds: 100, start: 20 });
    const bar = await barOnScreen(page);
    await select(bar);
    await untilState('running', 8000);
    const patch = windowOf('patch.html');
    patch.setPosition(Math.round(bar.x + 50), Math.round(bar.y - 40));
    patch.emit('moved');
    const b = patch.getBounds();
    assert.ok(b.y >= bar.y + bar.height || b.y + b.height <= bar.y || b.x >= bar.x + bar.width || b.x + b.width <= bar.x);
    await stop();
    assert.equal(windowOf('patch.html'), undefined);
    assert.equal(windowOf('outline.html'), undefined);
    page.destroy();
  },
  async 'Esc anuluje zaznaczanie'() {
    await run(windowOf('home.html'), `document.getElementById('watch').click()`);
    const window = await until(() => windowOf('select.html'), 5000, 'okno zaznaczania');
    await until(() => window.isVisible(), 5000, 'widoczne okno');
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    await until(() => !windowOf('select.html'), 3000, 'zamknięcie okna');
  },
  async 'panel na telefon pokazuje pasek i gaśnie po wyłączeniu'() {
    const home = windowOf('home.html');
    const link = () => run(home, `document.getElementById('phone-link').hidden ? '' : document.getElementById('url').textContent`);
    assert.equal(await link(), '', 'panel ma być domyślnie wyłączony');
    await run(home, `document.getElementById('phone').click()`);
    const url = await until(link, 5000, 'adres panelu');
    const page = await openPage({ style: 'gradient', seconds: 300, start: 62 });
    await select(await barOnScreen(page));
    await untilState('running', 8000);
    const state = await (await fetch(`${url}state`)).json();
    assert.ok(Math.abs(parseInt(state.number) - (await run(page, 'demo.percent()'))) <= 2);
    const image = nativeImage.createFromBuffer(Buffer.from(await (await fetch(`${url}bar.png`)).arrayBuffer()));
    console.log(`    telefon widzi ${state.number} i obraz ${image.getSize().width}×${image.getSize().height}`);
    const [b, , r] = image.toBitmap().subarray(((image.getSize().height >> 1) * image.getSize().width + 60) * 4);
    assert.ok(b > r, 'początek paska jest fioletowy, więc kolory nie są zamienione');
    await stop();
    assert.equal((await (await fetch(`${url}state`)).json()).state, 'idle');
    assert.equal((await fetch(`${url}bar.png`)).status, 404);
    await run(home, `document.getElementById('phone').click()`);
    await until(async () => (await link()) === '', 3000, 'wyłączenie panelu');
    await assert.rejects(fetch(`${url}state`));
    page.destroy();
  },
  async 'napisy mieszczą się w pigułce w każdym języku'() {
    const window = createPatchWindow({ x: 60, y: 300, width: 320, height: 74 });
    await window.loaded;
    window.showInactive();
    const base = { percent: 88, secondsLeft: 37800, stoodFor: 3240, watchedFor: 37800 };
    const tooWide = [];
    for (const language of Object.keys(LANGUAGES)) {
      for (const state of ['searching', 'unseen', 'endless', 'running', 'stuck', 'done', 'vanished']) {
        window.webContents.send('data', { language, ...describe({ ...base, state }, language) });
        await sleep(60);
        const width = await run(window, `document.getElementById('patch').getBoundingClientRect().right`);
        if (width > 314) tooWide.push(`${language}, ${state}: ${Math.round(width)} px`);
      }
    }
    assert.deepEqual(tooWide, []);
    window.destroy();
  },
  async 'bez pracy w tle po zatrzymaniu wraca okno główne'() {
    const home = windowOf('home.html');
    await run(home, `document.getElementById('background').click()`);
    const page = await openPage({ style: 'flat', seconds: 100, start: 20 });
    await select(await barOnScreen(page));
    await untilState('running', 8000);
    assert.equal(home.isVisible(), false);
    await stop();
    await until(() => home.isVisible(), 3000, 'okno główne');
    await run(home, `document.getElementById('background').click()`);
    page.destroy();
  },
  async 'język i skrót z klawiszem Windows zmieniają się od razu'() {
    const home = windowOf('home.html');
    const pickLanguage = (code) => run(home, `(() => { const list = document.getElementById('language'); list.value = '${code}'; list.dispatchEvent(new Event('change')); })()`);
    const label = () => run(home, `document.querySelector('#watch span').textContent`);
    for (const code of Object.keys(LANGUAGES)) {
      await pickLanguage(code);
      await until(async () => (await label()) === TEXTS[code].watch, 3000, `język ${code}`);
    }
    await pickLanguage('pl');
    const press = (init) => run(home, `(() => { const field = document.getElementById('shortcut'); field.focus(); field.dispatchEvent(new KeyboardEvent('keydown', ${JSON.stringify(init)})); field.blur(); })()`);
    const shortcut = () => run(home, `document.getElementById('shortcut').value`);
    const before = await shortcut();
    await press({ code: 'F9', key: 'F9', metaKey: true, altKey: true, shiftKey: true });
    await until(async () => (await shortcut()) === 'Win+Alt+Shift+F9', 3000, 'nowy skrót');
    assert.ok(globalShortcut.isRegistered('Super+Alt+Shift+F9'));
    await press({ code: 'KeyP', key: 'p', metaKey: true, altKey: true });
    await until(async () => (await shortcut()) === before, 3000, 'poprzedni skrót');
  },
  async 'podpis autora otwiera stały adres w przeglądarce'() {
    const { shell } = require('electron');
    const original = shell.openExternal;
    const opened = [];
    shell.openExternal = async (url) => { opened.push(url); };
    try {
      await run(windowOf('home.html'), `document.getElementById('author').click()`);
      await until(() => opened.length > 0, 3000, 'otwarcie strony');
      await run(windowOf('home.html'), `window.watchpatch.send('author', 'https://example.com')`);
      await sleep(200);
    } finally {
      shell.openExternal = original;
    }
    assert.deepEqual(opened, ['https://github.com/awuu', 'https://github.com/awuu']);
  },
  async 'okna aplikacji nie łączą się z siecią'() {
    await assert.rejects(run(windowOf('home.html'), `fetch('https://example.com')`));
    const { net } = require('electron');
    await assert.rejects(net.fetch('https://example.com'));
  },
};

app.whenReady().then(async () => {
  await until(() => windowOf('home.html')?.isVisible(), 15000, 'okno główne');
  await sleep(500);
  const { scaleFactor, size } = screen.getPrimaryDisplay();
  console.log(`Ekran ${size.width}x${size.height}, skala ${scaleFactor * 100}%, monitorów: ${screen.getAllDisplays().length}`);
  let failed = 0;
  for (const [name, test] of Object.entries(tests)) {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
    // Druga próba, bo okna są na prawdziwym ekranie i mysz człowieka może przeszkodzić.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await test();
        console.log(`✔ ${name}${attempt > 1 ? ' (za drugim razem)' : ''}`);
        break;
      } catch (error) {
        console.log(`${attempt > 1 ? '✖' : '…'} ${name}\n  ${error.stack}`);
        if (attempt > 1) failed++;
        await stop();
        for (const page of ['bars.html', 'select.html']) windowOf(page)?.destroy();
      }
    }
  }
  app.exit(failed ? 1 : 0);
}).catch((error) => { console.error(error); app.exit(1); });
