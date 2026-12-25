'use strict';

const get = (id) => document.getElementById(id);
const save = (changes) => window.watchpatch.send('settings', changes);

// Lista języków przychodzi z texts.js, więc nowy język dopisuje się w jednym miejscu.
function buildLanguages(languages, current) {
  if (get('choices').childElementCount > 0) return;
  for (const [code, name] of Object.entries(languages)) {
    get('language').append(new Option(name, code));
    const button = document.createElement('button');
    button.type = 'button';
    button.lang = code;
    button.textContent = name;
    button.addEventListener('click', () => save({ language: code }));
    get('choices').append(button);
    if (code === current) button.autofocus = true;
  }
}

window.watchpatch.onData(({ language, languages, askLanguage, texts, settings, error, phone }) => {
  document.documentElement.lang = language;
  buildLanguages(languages, language);
  document.body.classList.toggle('asking', askLanguage);
  get('welcome').hidden = !askLanguage;
  document.querySelectorAll('[data-text]').forEach((element) => { element.textContent = texts[element.dataset.text]; });
  get('keys').textContent = settings.shortcut;
  get('shortcut').value = settings.shortcut;
  get('language').value = settings.language || 'system';
  get('sound').checked = settings.sound;
  get('autostart').checked = settings.autostart;
  get('background').checked = settings.background;
  get('phone').checked = settings.phone;
  get('closing').textContent = settings.background ? texts.tray : texts.noTray;
  get('error').textContent = error;
  get('privacy').textContent = settings.phone ? texts.privacyPhone : texts.privacy;

  get('scene').hidden = phone !== null;
  get('phone-link').hidden = phone === null;
  if (phone) {
    get('url').textContent = phone.url;
    get('qr').setAttribute('viewBox', `0 0 ${phone.qr.size} ${phone.qr.size}`);
    get('qr').firstElementChild.setAttribute('d', phone.qr.shape);
  }
  document.fonts.ready.then(() => window.watchpatch.send('height', document.body.scrollHeight));
});

get('author').addEventListener('click', () => window.watchpatch.send('author'));
get('watch').addEventListener('click', () => window.watchpatch.send('watch'));
get('language').addEventListener('change', (event) => save({ language: event.target.value }));
get('sound').addEventListener('change', (event) => save({ sound: event.target.checked }));
get('background').addEventListener('change', (event) => save({ background: event.target.checked }));
get('phone').addEventListener('change', (event) => save({ phone: event.target.checked }));
get('autostart').addEventListener('change', (event) => save({ autostart: event.target.checked }));

// Na czas wybierania stary skrót nie działa, żeby dało się go wpisać ponownie.
get('shortcut').addEventListener('focus', () => window.watchpatch.send('pause-shortcut'));
get('shortcut').addEventListener('blur', () => window.watchpatch.send('resume-shortcut'));
get('shortcut').addEventListener('keydown', (event) => {
  if (event.key === 'Tab') return;
  event.preventDefault();
  if (event.key === 'Escape') return event.target.blur();
  if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(event.key)) return;
  const modifiers = [event.metaKey && 'Win', event.ctrlKey && 'Ctrl', event.altKey && 'Alt', event.shiftKey && 'Shift'].filter(Boolean);
  // `code` nie zależy od układu klawiatury: Ctrl+Alt+A na polskiej to nie „ą”.
  save({ shortcut: [...modifiers, event.code.replace(/^(Key|Digit)/, '')].join('+') });
});
