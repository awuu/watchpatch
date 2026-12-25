'use strict';

const { BAR_KINDS, makeBar } = require('./cases');

// Czyta każdy rodzaj paska od 1% do 99% i zbiera błędy w punktach procentowych.
// Z tej samej funkcji korzystają test i tabela, więc tabela nie może pokazać
// czegoś innego, niż sprawdzają testy.
function measureKinds(readFrame) {
  return Object.keys(BAR_KINDS).map((kind) => {
    const errors = [];
    const misses = [];
    for (let percent = 1; percent <= 99; percent++) {
      const result = readFrame(makeBar(kind, percent));
      if (result.kind === 'bar') errors.push(Math.abs(result.percent - percent));
      else misses.push(percent);
    }
    return {
      kind, misses, read: errors.length,
      average: errors.reduce((sum, e) => sum + e, 0) / errors.length,
      worst: Math.max(...errors),
    };
  });
}

module.exports = { measureKinds };
