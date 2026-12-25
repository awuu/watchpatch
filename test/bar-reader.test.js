'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createBarReader } = require('../src/core/bar');
const { drawBar, drawSpinner, createImage, drawText } = require('./fixtures/draw');
const { makeBar } = require('./fixtures/cases');

const readAll = (reader, images) => images.map((image) => reader.read(image));
const bars = (percents, options) => percents.map((percent) => drawBar({ percent, ...options }));
const segment = (start, end, options) => drawBar({ segment: [start, end], ...options });

test('procent pojawia się dopiero po trzech zgodnych klatkach', () => {
  const kinds = readAll(createBarReader(), bars([10, 11, 12])).map((r) => r.kind);
  assert.deepEqual(kinds, ['none', 'none', 'bar']);
});

for (const kind of ['jasny motyw', 'gradient poziomy', 'połysk', 'ukośne pasy', 'zaokrąglone wypełnienie',
  'ramka', 'cienki tor (Windows 11)', 'napis na pasku', 'szum obrazu', 'skala 125%']) {
  test(`po obejrzeniu paska rozpoznaje 100% i 0%: ${kind}`, () => {
    const reader = createBarReader();
    readAll(reader, [60, 70, 80, 90].map((percent) => makeBar(kind, percent)));
    assert.equal(reader.read(makeBar(kind, 100)).percent, 100);
    readAll(reader, [0, 0].map((percent) => makeBar(kind, percent)));
    assert.equal(reader.read(makeBar(kind, 0)).percent, 0);
  });
}

test('powolna końcówka: pasek nie ginie między 94% a 100%', () => {
  for (const kind of ['jasny motyw', 'zaokrąglony tor', 'ramka i zaokrąglenie', 'cienki tor (Windows 11)', 'skala 125%']) {
    const percents = Array.from({ length: 61 }, (_, i) => 94 + i / 10);
    const results = readAll(createBarReader(), percents.map((percent) => makeBar(kind, percent)));
    results.slice(2).forEach((result, i) => {
      assert.equal(result.kind, 'bar', `${kind}: ${percents[i + 2].toFixed(1)}%`);
      assert.ok(Math.abs(result.percent - percents[i + 2]) <= 1.5, `${kind}: ${result.percent} zamiast ${percents[i + 2]}`);
    });
  }
});

test('połysk jadący po stojącym pasku nie zmienia procentu', () => {
  const images = Array.from({ length: 21 }, (_, i) => drawBar({ percent: 40, shine: i / 20 }));
  for (const result of readAll(createBarReader(), images).slice(2)) {
    assert.equal(result.kind, 'bar');
    assert.ok(Math.abs(result.percent - 40) <= 2);
  }
});

test('połysk na pełnym pasku to nadal 100%, a nie pasek bez końca', () => {
  const reader = createBarReader();
  readAll(reader, bars([80, 90, 95]));
  const images = Array.from({ length: 10 }, (_, i) => drawBar({ percent: 100, shine: i / 9 }));
  for (const result of readAll(reader, images).slice(2)) assert.equal(result.percent, 100);
});

// Pierwszy piksel, który różni się od tła, idąc od góry.
function findTop(image) {
  for (let p = 0; p < image.width * image.height; p++) {
    if (Math.abs(image.data[p * 4] - image.data[0]) > 8) return { x: p % image.width, y: Math.floor(p / image.width) };
  }
  throw new Error('pusty obraz');
}

test('jeżdżący segment to pasek bez końca', () => {
  const reader = createBarReader();
  const images = [0.1, 0.25, 0.4, 0.55].map((start) => segment(start, start + 0.3));
  assert.equal(readAll(reader, images).at(-1).kind, 'endless');
});

test('segment wjeżdżający z lewej nigdy nie dostaje procentu', () => {
  for (const step of [0.13, 0.27, 0.41]) {
    const reader = createBarReader();
    const results = readAll(reader, Array.from({ length: 40 }, (_, i) => {
      const position = ((i * step) % 1.3) - 0.3;
      return segment(Math.max(0, position), Math.min(1, position + 0.3), { radius: 7, roundFill: true });
    }));
    assert.ok(results.every((r) => r.percent === null), `krok ${step}`);
    assert.equal(results.at(-1).kind, 'endless');
  }
});

test('wygładzony wiersz na skraju nie ukrywa jeżdżącego segmentu', () => {
  const images = [0.15, 0.3, 0.45, 0.6].map((start) => {
    const image = segment(start, start + 0.3);
    // Zawsze ten sam ciemniejszy piksel w górnym wierszu, jak na prawdziwym ekranie.
    const top = findTop(image);
    image.data.set([120, 120, 120, 255], (top.y * image.width + top.x + 9) * 4);
    return image;
  });
  assert.equal(readAll(createBarReader(), images).at(-1).kind, 'endless');
});

test('kręcące się kółko to pasek bez końca', () => {
  for (const ring of [null, '#e0e0e0']) {
    const images = Array.from({ length: 10 }, (_, i) => drawSpinner({ turn: (i * 0.17) % 1, ring }));
    assert.equal(readAll(createBarReader(), images).at(-1).kind, 'endless');
  }
});

test('zmieniający się tekst nie jest ani paskiem, ani kółkiem', () => {
  const images = Array.from({ length: 20 }, (_, i) => {
    const image = createImage(120, 40, '#ffffff');
    drawText(image, `${i * 5}%`, 20, 12, '#222222');
    return image;
  });
  assert.ok(readAll(createBarReader(), images).every((r) => r.kind === 'none'));
});

test('po pasku bez końca prawdziwy pasek zostaje odczytany', () => {
  const reader = createBarReader();
  readAll(reader, [0.1, 0.3, 0.5].map((start) => segment(start, start + 0.3)));
  const last = readAll(reader, bars(Array.from({ length: 15 }, (_, i) => 5 + i))).at(-1);
  assert.equal(last.kind, 'bar');
  assert.ok(Math.abs(last.percent - 19) <= 2);
});

test('cofnięcie paska wymaga ponownego potwierdzenia', () => {
  const reader = createBarReader();
  readAll(reader, bars([70, 75, 80]));
  const results = readAll(reader, bars([10, 11, 12]));
  assert.deepEqual(results.map((r) => r.kind), ['none', 'none', 'bar']);
});

test('gdy pasek zniknie, wynik to „nie wiem”, a nie 100%', () => {
  const reader = createBarReader();
  readAll(reader, bars([90, 95, 97]));
  assert.equal(reader.read(createImage(360, 60, '#ffffff')).kind, 'none');
});

test('czytanie nie zmienia pikseli wejściowych', () => {
  const image = drawBar();
  const copy = Uint8ClampedArray.from(image.data);
  createBarReader().read(image);
  assert.deepEqual(image.data, copy);
});
