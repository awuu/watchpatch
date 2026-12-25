'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFrame } = require('../src/core/bar');
const { drawBar, drawPhoto } = require('./fixtures/draw');
const { NOT_BARS } = require('./fixtures/cases');
const { measureKinds } = require('./fixtures/measure');

for (const row of measureKinds(readFrame)) {
  test(`odczyt: ${row.kind}`, () => {
    // Przy 99% pusta część ma 1-3 piksele. Wtedy wolno odpowiedzieć „nie wiem”.
    assert.deepEqual(row.misses.filter((percent) => percent !== 99), [], 'te procenty nie zostały odczytane');
    assert.ok(row.worst <= 2, `największy błąd to ${row.worst.toFixed(2)} pkt proc.`);
  });
}

for (const [name, draw] of Object.entries(NOT_BARS)) {
  test(`nie wiem: ${name}`, () => {
    assert.deepEqual(readFrame(draw()), { percent: null, confidence: 0, kind: 'none' });
  });
}

test('nie wiem: 300 różnych sztucznych zdjęć', () => {
  for (let seed = 10; seed < 310; seed++) {
    const photo = drawPhoto({ seed, margin: seed % 2 ? 12 : 0, height: seed % 3 ? 50 : 120 });
    assert.equal(readFrame(photo).kind, 'none', `ziarno ${seed}`);
  }
});

test('jedna klatka nie wystarcza, żeby odróżnić 0% od 100%', () => {
  assert.equal(readFrame(drawBar({ percent: 0 })).kind, 'none');
  assert.equal(readFrame(drawBar({ percent: 100 })).kind, 'none');
});
