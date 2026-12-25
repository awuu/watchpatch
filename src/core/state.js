'use strict';

// Z odczytów paska robi stan zadania. Czas dostaje z zewnątrz, więc testy
// nie muszą naprawdę czekać.
//
//   searching – jeszcze czytam       unseen  – nie ma tu paska
//   endless   – pasek bez końca      running – w toku
//   stuck     – stoi dłużej niż zwykle
//   done      – doszedł do końca     vanished – zniknął przed końcem

const { secondsLeft, settle, median } = require('./eta');

const UNSEEN_AFTER = 8000; // tyle szukamy, zanim powiemy, że paska nie ma
const VANISHED_AFTER = 3000; // krótkie zasłonięcie to jeszcze nie zniknięcie
const DONE_READINGS = 2; // jeden odczyt 100% może być pomyłką
const MIN_CHANGE = 0.15; // mniejsze drgania odczytu to nie postęp
const RESET_DROP = 2; // cofnięcie o więcej punktów to nowe zadanie albo etap
const SLEEP_GAP = 15000; // taka dziura w odczytach to uśpiony komputer

const STUCK_FACTOR = 5; // ile razy dłużej niż zwykła przerwa
const STUCK_MIN = 15000; // przy szybkich zadaniach nie alarmujemy od razu
const STUCK_UNKNOWN = 120000; // gdy pasek nie drgnął, odkąd patrzymy

function createWatcher() {
  let state = 'searching';
  let percent = null;
  let changes = []; // odczyty, w których procent urósł
  let gaps = []; // przerwy między nimi
  let shown = null; // czas do końca, który widzi użytkownik
  let searchStart = null; // od kiedy szukamy paska
  let started = null; // od kiedy go widzimy
  let lastSeen = null;
  let lastMove = null;
  let finished = null;
  let doneReadings = 0;
  let lastUpdate = null;
  let slept = 0;

  // Przerwa dużo dłuższa niż typowa dla tego zadania. Bierzemy też najdłuższe
  // zwykłe przerwy, bo wiele zadań posuwa się nierówno.
  function stuckAfter() {
    if (gaps.length < 3) return STUCK_UNKNOWN;
    const sorted = [...gaps].sort((a, b) => a - b);
    const long = sorted[Math.floor((sorted.length - 1) * 0.9)];
    return Math.max(STUCK_MIN, long * STUCK_FACTOR, median(gaps) * STUCK_FACTOR * 2);
  }

  function restart(time) {
    changes = [{ time, percent }];
    gaps = [];
    shown = null;
    lastMove = time;
  }

  function handleBar(time, reading) {
    lastSeen = time;
    const previous = changes.at(-1);
    percent = reading.percent;
    if (started === null) started = time;

    if (!previous || percent < previous.percent - RESET_DROP) {
      restart(time);
    } else if (percent > previous.percent + MIN_CHANGE) {
      // Czas zasłonięcia paska nie jest zwykłą przerwą, ale nic lepszego nie wiemy.
      gaps = [...gaps, time - lastMove].slice(-200);
      changes = [...changes, { time, percent }].slice(-2000);
      lastMove = time;
    }

    doneReadings = percent >= 99.9 ? doneReadings + 1 : 0;
    if (doneReadings >= DONE_READINGS) {
      finished = time;
      shown = null;
      return 'done';
    }
    if (time - lastMove > stuckAfter()) {
      shown = null;
      return 'stuck';
    }
    shown = settle(shown, secondsLeft(changes, time));
    return 'running';
  }

  function handleNothing(time) {
    doneReadings = 0;
    if (lastSeen === null) return time - searchStart > UNSEEN_AFTER ? 'unseen' : 'searching';
    if (time - lastSeen >= VANISHED_AFTER) {
      shown = null;
      return 'vanished';
    }
    return state;
  }

  // Zwraca opis dla interfejsu. `event` jest ustawione tylko w chwili wejścia
  // w stan, o którym warto powiadomić, więc powiadomienie jest jedno.
  function update(now, reading) {
    if (lastUpdate !== null && now - lastUpdate > SLEEP_GAP) slept += now - lastUpdate;
    lastUpdate = now;
    const time = now - slept;
    if (searchStart === null) searchStart = time;

    const before = state;
    if (state !== 'done') {
      if (reading.kind === 'bar') state = handleBar(time, reading);
      else if (reading.kind === 'endless') state = 'endless';
      else state = handleNothing(time);
    }
    const event = state !== before && ['done', 'stuck', 'vanished'].includes(state) ? state : null;
    return {
      state, event, percent,
      secondsLeft: state === 'running' ? shown : null,
      stoodFor: state === 'stuck' ? (time - lastMove) / 1000 : null,
      watchedFor: started === null ? null : ((finished ?? time) - started) / 1000,
    };
  }

  return { update };
}

module.exports = { createWatcher };
