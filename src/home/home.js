'use strict';

const get = (id) => document.getElementById(id);
const save = (changes) => window.watchpatch.send('settings', changes);

window.watchpatch.onData(({ language, texts, settings, error }) => {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-text]').forEach((element) => { element.textContent = texts[element.dataset.text]; });
  get('keys').textContent = settings.shortcut;
  get('shortcut').value = settings.shortcut;
  get('language').value = settings.language;
  get('sound').checked = settings.sound;
  get('autostart').checked = settings.autostart;
  get('error').textContent = error;
});

get('watch').addEventListener('click', () => window.watchpatch.send('watch'));
get('language').addEventListener('change', (event) => save({ language: event.target.value }));
get('sound').addEventListener('change', (event) => save({ sound: event.target.checked }));
get('autostart').addEventListener('change', (event) => save({ autostart: event.target.checked }));

// Na czas wybierania stary skrót nie działa, żeby dało się go wpisać ponownie.
get('shortcut').addEventListener('focus', () => window.watchpatch.send('pause-shortcut'));
get('shortcut').addEventListener('blur', () => window.watchpatch.send('resume-shortcut'));
get('shortcut').addEventListener('keydown', (event) => {
  if (event.key === 'Tab') return;
  event.preventDefault();
  if (event.key === 'Escape') return event.target.blur();
  if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(event.key)) return;
  const modifiers = [event.ctrlKey && 'Ctrl', event.altKey && 'Alt', event.shiftKey && 'Shift'].filter(Boolean);
  // `code` nie zależy od układu klawiatury: Ctrl+Alt+A na polskiej to nie „ą”.
  save({ shortcut: [...modifiers, event.code.replace(/^(Key|Digit)/, '')].join('+') });
});
