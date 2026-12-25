'use strict';

// Test całej aplikacji. Trwa około minuty i otwiera okna na ekranie:
//   npm run test:app
const assert = require('node:assert/strict');
const path = require('node:path');
const { app, screen } = require('electron');
const { sleep, until, windowOf, run, openPage, barOnScreen, select, readPatch, untilState, shoot } = require('./driver');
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
  async 'aplikacja nie łączy się z siecią'() {
    await assert.rejects(run(windowOf('home.html'), `fetch('https://example.com')`));
    const { net } = require('electron');
    await assert.rejects(net.fetch('https://example.com'));
  },
};

app.whenReady().then(async () => {
  await sleep(1500);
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
