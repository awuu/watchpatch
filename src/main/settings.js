'use strict';

// Ustawienia w jednym małym pliku JSON. To jedyna rzecz, którą zapisujemy na dysk.

const fs = require('node:fs');

const DEFAULTS = { shortcut: 'Ctrl+Alt+P', sound: true, language: 'system', autostart: false };

const VALID = {
  shortcut: (value) => typeof value === 'string' && /^((Ctrl|Alt|Shift)\+){1,3}([A-Z0-9]|F([1-9]|1[0-2]))$/.test(value),
  sound: (value) => typeof value === 'boolean',
  language: (value) => ['system', 'en', 'pl'].includes(value),
  autostart: (value) => typeof value === 'boolean',
};

// Przepuszcza tylko znane pola z poprawną wartością. Tak samo sprawdzamy
// plik z dysku i dane przychodzące z okna.
function clean(input) {
  const source = input !== null && typeof input === 'object' ? input : {};
  return Object.fromEntries(Object.keys(DEFAULTS).filter((key) => VALID[key](source[key])).map((key) => [key, source[key]]));
}

function load(file) {
  try {
    return { ...DEFAULTS, ...clean(JSON.parse(fs.readFileSync(file, 'utf8'))) };
  } catch {
    return { ...DEFAULTS }; // brak pliku albo uszkodzony plik: ustawienia domyślne
  }
}

function save(file, settings) {
  fs.writeFileSync(file, JSON.stringify(settings, null, 2));
}

module.exports = { DEFAULTS, clean, load, save };
