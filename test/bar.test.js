'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFrame, createBarReader } = require('../src/core/bar');
const { drawBar, drawPhoto, drawSpinner, createImage, drawText } = require('./fixtures/draw');
const { NOT_BARS, makeBar } = require('./fixtures/cases');
const { measureKinds } = require('./fixtures/measure');

const readAll = (reader, images) => images.map((image) => reader.read(image));
const bars = (percents, options) => percents.map((percent) => drawBar({ percent, ...options }));
const segment = (start, end, options) => drawBar({ segment: [start, end], ...options });

// --- Jedna klatka ---

for (const row of measureKinds(readFrame)) {
  test(`odczyt: ${row.kind}`, () => {
    assert.deepEqual(row.misses, [], 'te procenty nie zostały odczytane');
    assert.ok(row.worst <= 2, `największy błąd to ${row.worst.toFixed(2)} pkt proc.`);
  });
}

for (const [name, draw] of Object.entries(NOT_BARS)) {
  test(`nie wiem: ${name}`, () => {
    assert.deepEqual(readFrame(draw()), { percent: null, confidence: 0, kind: 'none' });
  });
}

test('nie wiem: 60 różnych sztucznych zdjęć', () => {
  for (let seed = 10; seed < 70; seed++) {
    const photo = drawPhoto({ seed, margin: seed % 2 ? 12 : 0, height: seed % 3 ? 120 : 50 });
    assert.equal(readFrame(photo).kind, 'none', `ziarno ${seed}`);
  }
});

test('jedna klatka nie wystarcza, żeby odróżnić 0% od 100%', () => {
  assert.equal(readFrame(drawBar({ percent: 0 })).kind, 'none');
  assert.equal(readFrame(drawBar({ percent: 100 })).kind, 'none');
});

// --- Kilka klatek ---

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
