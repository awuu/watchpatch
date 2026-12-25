'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { drawBar } = require('./fixtures/draw');

const pixel = (image, x, y) => [...image.data.subarray((y * image.width + x) * 4, (y * image.width + x) * 4 + 3)];

test('generator: wypełnienie kończy się dokładnie tam, gdzie każe procent', () => {
  const image = drawBar({ left: 20, length: 200, percent: 25, fill: '#ff0000', track: '#00ff00', background: '#0000ff' });
  assert.deepEqual(pixel(image, 19, 29), [0, 0, 255]);
  assert.deepEqual(pixel(image, 20, 29), [255, 0, 0]);
  assert.deepEqual(pixel(image, 69, 29), [255, 0, 0]);
  assert.deepEqual(pixel(image, 70, 29), [0, 255, 0]);
  assert.deepEqual(pixel(image, 219, 29), [0, 255, 0]);
  assert.deepEqual(pixel(image, 220, 29), [0, 0, 255]);
});

test('generator: ten sam opis daje ten sam obraz', () => {
  assert.deepEqual(drawBar({ noise: 3 }), drawBar({ noise: 3 }));
});
