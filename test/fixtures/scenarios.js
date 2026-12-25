'use strict';

const { createWatcher } = require('../../src/core/state');

// Odtwarza zadanie sekunda po sekundzie. `percentAt(second)` zwraca procent,
// null (paska nie widać) albo 'endless'.
function play(percentAt, seconds, { from = 0, watcher = createWatcher(), noise = 0 } = {}) {
  const views = [];
  for (let second = from; second <= seconds; second++) {
    const value = percentAt(second);
    const wobble = noise * Math.sin(second * 12.9898);
    const reading = typeof value === 'number'
      ? { kind: 'bar', confidence: 1, percent: value === 100 ? 100 : Math.min(99.8, value + wobble) }
      : { kind: value || 'none', confidence: 0, percent: null };
    views.push({ second, ...watcher.update(second * 1000, reading) });
  }
  return views;
}

// Pięć minut pracy i coś, co się po drodze dzieje.
const SCENARIOS = {
  'równe tempo': { seconds: 300, at: (s) => Math.min(100, s / 3) },
  'zwalnianie': { seconds: 300, at: (s) => 100 * (1 - (1 - Math.min(1, s / 300)) ** 2) },
  'skoki co 10%': { seconds: 300, at: (s) => Math.min(100, Math.floor(s / 30) * 10) },
  'przerwa 12 s': { seconds: 312, at: (s) => Math.min(100, (s < 100 ? s : s < 112 ? 100 : s - 12) / 3) },
  'cofnięcie': { seconds: 400, at: (s) => (s < 100 ? s * 0.8 : Math.min(100, (s - 100) / 3)) },
  'zniknięcie na 97%': { seconds: 300, at: (s) => (s / 3 <= 97 ? s / 3 : null) },
};

module.exports = { play, SCENARIOS };
