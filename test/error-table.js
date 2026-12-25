'use strict';

const { readFrame } = require('../src/core/bar');
const { NOT_BARS } = require('./fixtures/cases');
const { measureKinds } = require('./fixtures/measure');

console.log('Paski (99 odczytów na rodzaj, błąd w punktach procentowych)');
console.table(Object.fromEntries(measureKinds(readFrame).map((row) => [row.kind, {
  'średni błąd': row.average.toFixed(2), 'największy błąd': row.worst.toFixed(2),
  'odczytane': `${row.read}/99`, '„nie wiem” przy': row.misses.join(', '),
}])));

console.log('Obrazy, które nie są paskiem');
console.table(Object.fromEntries(Object.entries(NOT_BARS).map(([name, draw]) => {
  const result = readFrame(draw());
  return [name, { odpowiedź: result.kind === 'none' ? 'nie wiem' : `BŁĄD: ${result.percent}%` }];
})));
