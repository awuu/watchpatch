'use strict';

// Wszystkie teksty aplikacji. Okna dostają gotowe napisy.

const TEXTS = {
  en: {
    watch: 'Watch a bar', stop: 'Stop', close: 'Close', again: 'Select again',
    settings: 'Settings…', quit: 'Quit',
    status: {
      searching: 'Looking', unseen: 'Not found', endless: 'Endless bar', running: 'In progress',
      stuck: 'Stuck', done: 'Finished', vanished: 'Lost',
    },
    reading: 'Reading the bar…', measuring: 'Measuring speed…',
    unseen: 'I can’t see a bar here. Select it again.',
    endless: 'This bar doesn’t show progress.',
    about: (time) => `about ${time}`,
    stuck: (percent, time) => `At ${percent}% for ${time}`,
    done: (time) => `Done, watched for ${time}`,
    vanished: (percent) => `Bar vanished at ${percent}%`,
    notify: {
      done: ['Your task is finished', (v) => `The bar reached the end. Watched for ${v.time}.`],
      stuck: ['Your task looks stuck', (v) => `It has been at ${v.percent}% for ${v.time}.`],
      vanished: ['The bar vanished', (v) => `Last seen at ${v.percent}%. The task may have finished, or its window was closed or covered.`],
    },
    units: { s: 's', min: 'min', h: 'h' },
    select: {
      hint: 'Drag a box around the whole progress bar', keys: 'Esc cancels. Arrow keys move the box, Shift + arrows resize it, Enter confirms.',
      small: 'Too small. Select the whole bar, including its end.', big: 'Too big. Select just the bar.',
    },
    home: {
      title: 'WatchPatch', lead: 'Select a progress bar in any program. WatchPatch shows how long is left and tells you when it finishes or gets stuck.',
      press: 'or press', tray: 'Closing this window keeps WatchPatch in the tray, next to the clock.',
      settings: 'Settings', shortcut: 'Shortcut', shortcutHelp: 'Click the field and press the keys you want.',
      sound: 'Sound with notifications', autostart: 'Start with Windows', language: 'Language', system: 'Same as Windows',
      privacy: 'The image stays in memory. Nothing is saved or sent.',
      taken: (keys) => `${keys} is used by another program. Choose a different shortcut.`,
      invalid: 'Use Ctrl, Alt or Shift together with a letter, digit or F key.',
    },
  },
  pl: {
    watch: 'Obserwuj pasek', stop: 'Stop', close: 'Zamknij', again: 'Zaznacz ponownie',
    settings: 'Ustawienia…', quit: 'Wyjście',
    status: {
      searching: 'Szukam', unseen: 'Nie widzę', endless: 'Bez końca', running: 'W toku',
      stuck: 'Utknęło', done: 'Skończone', vanished: 'Zgubione',
    },
    reading: 'Czytam pasek…', measuring: 'Liczę tempo…',
    unseen: 'Nie widzę tu paska. Zaznacz ponownie.',
    endless: 'Ten pasek nie pokazuje postępu.',
    about: (time) => `około ${time}`,
    stuck: (percent, time) => `Stoi na ${percent}% od ${time}`,
    done: (time) => `Skończone po ${time}`,
    vanished: (percent) => `Pasek zniknął na ${percent}%`,
    notify: {
      done: ['Zadanie skończone', (v) => `Pasek doszedł do końca. Obserwowany przez ${v.time}.`],
      stuck: ['Zadanie chyba utknęło', (v) => `Stoi na ${v.percent}% od ${v.time}.`],
      vanished: ['Pasek zniknął', (v) => `Ostatnio był na ${v.percent}%. Zadanie mogło się skończyć albo okno zostało zamknięte lub zasłonięte.`],
    },
    units: { s: 's', min: 'min', h: 'godz.' },
    select: {
      hint: 'Zaznacz myszką cały pasek postępu', keys: 'Esc anuluje. Strzałki przesuwają ramkę, Shift i strzałki zmieniają jej rozmiar, Enter zatwierdza.',
      small: 'Za mało. Zaznacz cały pasek, razem z końcem.', big: 'Za dużo. Zaznacz tylko pasek.',
    },
    home: {
      title: 'WatchPatch', lead: 'Zaznacz pasek postępu w dowolnym programie. WatchPatch pokaże, ile zostało, i da znać, gdy zadanie się skończy albo utknie.',
      press: 'albo naciśnij', tray: 'Po zamknięciu tego okna WatchPatch zostaje obok zegara.',
      settings: 'Ustawienia', shortcut: 'Skrót', shortcutHelp: 'Kliknij pole i naciśnij wybrane klawisze.',
      sound: 'Dźwięk przy powiadomieniach', autostart: 'Uruchamiaj razem z Windows', language: 'Język', system: 'Taki jak w Windows',
      privacy: 'Obraz jest tylko w pamięci. Nic nie jest zapisywane ani wysyłane.',
      taken: (keys) => `${keys} jest zajęty przez inny program. Wybierz inny skrót.`,
      invalid: 'Użyj Ctrl, Alt lub Shift razem z literą, cyfrą albo klawiszem F.',
    },
  },
};

const pickLanguage = (setting, system) => (TEXTS[setting] ? setting : system.toLowerCase().startsWith('pl') ? 'pl' : 'en');

function formatTime(seconds, texts) {
  const { s, min, h } = texts.units;
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} ${s}`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} ${min}`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} ${h}${rest ? ` ${rest} ${min}` : ''}`;
}

// 99,7% to jeszcze nie 100%, więc procent zaokrąglamy w dół.
const wholePercent = (view) => (view.percent === null ? null : view.state === 'done' ? 100 : Math.min(99, Math.floor(view.percent + 0.3)));

// Zamienia opis ze state.js na to, co pokazuje miniaturka.
function describe(view, language) {
  const texts = TEXTS[language];
  const percent = wholePercent(view);
  const titles = {
    searching: () => texts.reading,
    unseen: () => texts.unseen,
    endless: () => texts.endless,
    running: () => (view.secondsLeft === null ? texts.measuring : texts.about(formatTime(view.secondsLeft, texts))),
    stuck: () => texts.stuck(percent, formatTime(view.stoodFor, texts)),
    done: () => texts.done(formatTime(view.watchedFor, texts)),
    vanished: () => texts.vanished(percent),
  };
  const showsPercent = view.state === 'running' || view.state === 'stuck' || view.state === 'done';
  return {
    state: view.state, title: titles[view.state](), status: texts.status[view.state],
    percent: showsPercent ? `${percent}%` : '',
    progress: ['searching', 'unseen', 'endless'].includes(view.state) || percent === null ? 0 : percent / 100,
    big: view.state === 'running' && view.secondsLeft !== null,
    again: ['unseen', 'endless', 'vanished'].includes(view.state) ? texts.again : '',
    stop: view.state === 'done' ? texts.close : texts.stop,
  };
}

function describeEvent(view, language) {
  const texts = TEXTS[language];
  const [title, body] = texts.notify[view.event];
  const seconds = view.event === 'stuck' ? view.stoodFor : view.watchedFor;
  return { title, body: body({ percent: wholePercent(view), time: formatTime(seconds, texts) }) };
}

module.exports = { TEXTS, pickLanguage, formatTime, describe, describeEvent };
