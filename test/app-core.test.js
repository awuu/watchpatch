'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { selectionToRegion, regionToPixels, placePatch, overlaps } = require('../src/core/geometry');
const { TEXTS, LANGUAGES, pickLanguage, formatTime, describe, describeEvent } = require('../src/core/texts');
const { clean, load, DEFAULTS } = require('../src/main/settings');

const display = { x: 0, y: 0, width: 1536, height: 960 };
const patch = { width: 290, height: 74 };

test('współrzędne: skala 100%, 125% i 150%', () => {
  const region = { x: 100, y: 200, width: 300, height: 20 };
  for (const scale of [1, 1.25, 1.5]) {
    const image = { width: display.width * scale, height: display.height * scale };
    assert.deepEqual(regionToPixels(region, display, image), { x: 100 * scale, y: 200 * scale, width: 300 * scale, height: 20 * scale });
  }
});

test('współrzędne: drugi monitor po lewej, z inną skalą', () => {
  const second = { x: -1920, y: -100, width: 1920, height: 1080 };
  const region = selectionToRegion({ x: 10, y: 20, width: 200, height: 10 }, second);
  assert.deepEqual(region, { x: -1916, y: -86, width: 212, height: 22 });
  assert.deepEqual(regionToPixels(region, second, { width: 2880, height: 1620 }), { x: 6, y: 21, width: 318, height: 33 });
});

test('zaznaczenie: za małe i za duże odrzucamy, przy krawędzi przycinamy', () => {
  assert.equal(selectionToRegion({ x: 5, y: 5, width: 20, height: 10 }, display), null);
  assert.equal(selectionToRegion({ x: 0, y: 0, width: 1500, height: 900 }, display), null);
  assert.deepEqual(selectionToRegion({ x: 0, y: 0, width: 100, height: 10 }, display), { x: 0, y: 0, width: 106, height: 16 });
});

test('miniaturka nigdy nie zasłania paska i mieści się na ekranie', () => {
  for (let x = 0; x < 1300; x += 90) {
    for (let y = 0; y < 940; y += 40) {
      const region = { x, y, width: 230, height: 20 };
      for (const wanted of [null, { x: x + 20, y: y - 30 }]) {
        const place = placePatch(patch, region, display, wanted);
        assert.ok(!overlaps(place, region), `${x},${y}`);
        assert.ok(place.x >= 0 && place.y >= 0 && place.x + 290 <= 1536 && place.y + 74 <= 960);
      }
    }
  }
});

test('teksty: wszystkie języki mają te same klucze', () => {
  const keys = (object) => Object.entries(object).flatMap(([key, value]) => (typeof value === 'object' && !Array.isArray(value) ? keys(value).map((k) => `${key}.${k}`) : [key]));
  for (const code of Object.keys(LANGUAGES)) assert.deepEqual(keys(TEXTS[code]).sort(), keys(TEXTS.en).sort(), code);
});

test('teksty: czas, stany i język systemu', () => {
  assert.equal(formatTime(240, TEXTS.pl), '4 min');
  assert.equal(formatTime(5400, TEXTS.en), '1 h 30 min');
  assert.equal(pickLanguage('system', 'pl-PL'), 'pl');
  assert.equal(pickLanguage('system', 'de'), 'en');
  assert.equal(pickLanguage('', 'zh-CN'), 'zh');
  assert.equal(pickLanguage('ru', 'pl'), 'ru');
  const view = { state: 'running', event: null, percent: 61.9, secondsLeft: 240, stoodFor: null, watchedFor: 100 };
  assert.equal(describe(view, 'pl').title, 'Około 4 min');
  assert.equal(describe(view, 'pl').percent, '62%');
  assert.equal(describe({ ...view, state: 'vanished', percent: 97.1 }, 'pl').title, 'Pasek zniknął na 97%');
  assert.equal(describe({ ...view, state: 'running', percent: 99.8 }, 'pl').percent, '99%');
  assert.match(describeEvent({ ...view, state: 'stuck', event: 'stuck', stoodFor: 180 }, 'en').body, /at 62% for 3 min/);
});

test('ustawienia: przepuszczamy tylko znane i poprawne pola', () => {
  assert.deepEqual(clean({ shortcut: 'Win+Shift+F9', sound: 'yes', evil: 1, language: 'pl' }), { shortcut: 'Win+Shift+F9', language: 'pl' });
  for (const shortcut of ['P', 'Ctrl+', 'Ctrl+Delete', 'Ctrl+Alt+P; rm', 5]) assert.deepEqual(clean({ shortcut }), {});
  assert.deepEqual(clean(null), {});
  assert.deepEqual(load('nie-ma-takiego-pliku.json'), DEFAULTS);
});

test('src/core nie importuje Electrona ani modułów systemu', () => {
  const folder = path.join(__dirname, '../src/core');
  for (const file of fs.readdirSync(folder)) {
    const imports = [...fs.readFileSync(path.join(folder, file), 'utf8').matchAll(/require\('(.+?)'\)/g)].map((match) => match[1]);
    assert.ok(imports.every((name) => name.startsWith('./')), `${file}: ${imports}`);
  }
});
