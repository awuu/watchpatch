'use strict';

// Ustawienia w jednym małym pliku JSON. To jedyna rzecz, którą zapisujemy na dysk.

const fs = require('node:fs');
const path = require('node:path');

const DEFAULTS = {
  shortcut: 'Win+Alt+P', sound: true, autostart: false, background: true,
  language: '', // pusty: użytkownik jeszcze nie wybrał, więc pytamy przy pierwszym starcie
  phone: false, phoneKey: '',
};

const VALID = {
  shortcut: (value) => typeof value === 'string' && /^((Win|Ctrl|Alt|Shift)\+){1,4}([A-Z0-9]|F([1-9]|1[0-2]))$/.test(value),
  sound: (value) => typeof value === 'boolean',
  language: (value) => ['system', 'en', 'pl', 'zh', 'ru'].includes(value),
  autostart: (value) => typeof value === 'boolean',
  background: (value) => typeof value === 'boolean',
  phone: (value) => typeof value === 'boolean',
  phoneKey: (value) => typeof value === 'string' && /^[\w-]{22}$/.test(value), // tajny klucz w adresie panelu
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

// Instalator pyta o język i zapisuje jego numer obok programu.
const INSTALLER_LANGUAGES = { 1033: 'en', 1045: 'pl', 2052: 'zh', 1049: 'ru' };

function installerLanguage(folder) {
  try {
    return INSTALLER_LANGUAGES[fs.readFileSync(path.join(folder, 'language.txt'), 'utf8').trim()] || '';
  } catch {
    return ''; // wersja bez instalatora
  }
}

function save(file, settings) {
  fs.writeFileSync(file, JSON.stringify(settings, null, 2));
}

module.exports = { DEFAULTS, clean, load, save, installerLanguage };
