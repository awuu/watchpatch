'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createWatcher } = require('../src/core/state');
const { secondsLeft, roundSeconds, settle } = require('../src/core/eta');
const { play, SCENARIOS } = require('./fixtures/scenarios');

const events = (views) => views.map((view) => view.event).filter(Boolean);
const scenario = (name) => play(SCENARIOS[name].at, SCENARIOS[name].seconds, { noise: 0.1 });

test('równe tempo: po 20% postępu błąd czasu nie przekracza 10%', () => {
  for (const total of [30, 60, 300, 3600, 4 * 3600]) {
    const changes = [];
    for (let s = 0; s < total; s++) {
      const percent = Math.round((s / total) * 300) / 3; // pasek o długości 300 px
      if (!changes.length || percent > changes.at(-1).percent) changes.push({ time: s * 1000, percent });
      if (s / total < 0.2) continue;
      // Pod koniec liczy się różnica, którą widać: 2 s albo jeden piksel paska.
      const allowed = Math.max((total - s) * 0.1, 2, total / 300);
      const estimate = secondsLeft(changes, s * 1000);
      assert.ok(Math.abs(estimate - (total - s)) <= allowed, `${total} s, sekunda ${s}: ${estimate}`);
    }
  }
});

test('równe tempo kończy się jednym powiadomieniem', () => {
  const views = scenario('równe tempo');
  assert.deepEqual(events([...views, ...views.slice(-1).map((v) => ({ ...v, event: null }))]).length <= 1, true);
  const longer = play((s) => Math.min(100, s / 3), 320);
  assert.deepEqual(events(longer), ['done']);
  assert.ok(Math.abs(longer.at(-1).watchedFor - 301) <= 2);
});

test('czas nie pojawia się przed zebraniem kilku różnych odczytów', () => {
  const views = play((s) => s / 3, 10);
  assert.ok(views.slice(0, 4).every((view) => view.secondsLeft === null));
  assert.ok(play(() => 40, 60).every((view) => view.secondsLeft === null));
});

test('krótka przerwa nie wywołuje „utknęło”', () => {
  assert.ok(scenario('przerwa 12 s').every((view) => view.state !== 'stuck'));
});

test('skoki co 10% to zwykłe tempo, a nie „utknęło”', () => {
  assert.ok(scenario('skoki co 10%').every((view) => view.state !== 'stuck'));
});

test('długi postój wywołuje „utknęło” raz, a po ruszeniu wraca „w toku”', () => {
  const views = play((s) => (s < 100 ? s / 2 : s < 200 ? 50 : 50 + (s - 200) / 2), 240);
  assert.deepEqual(events(views), ['stuck']);
  assert.equal(views[190].state, 'stuck');
  assert.ok(Math.abs(views[190].stoodFor - 90) <= 2);
  assert.equal(views.at(-1).state, 'running');
});

test('próg „utknęło” zależy od tempa zadania', () => {
  const stuckAt = (pace) => play((s) => Math.min(20, Math.floor(s / pace)), 2000).find((v) => v.state === 'stuck').second - 20 * pace;
  assert.ok(stuckAt(20) > stuckAt(2) * 4);
});

test('pasek, który stoi od początku, też utknął', () => {
  assert.deepEqual(events(play(() => 62, 200)), ['stuck']);
});

test('cofnięcie zaczyna liczenie od nowa', () => {
  const views = scenario('cofnięcie');
  assert.ok(views.slice(100, 104).every((view) => view.secondsLeft === null));
  const at200 = views[200];
  assert.ok(Math.abs(at200.secondsLeft - 200) <= 40, String(at200.secondsLeft));
});

test('zniknięcie na 97% nie jest zgłaszane jako koniec', () => {
  const views = scenario('zniknięcie na 97%');
  assert.deepEqual(events(views), ['vanished']);
  assert.equal(Math.round(views.at(-1).percent), 97);
});

test('chwilowe zasłonięcie nie jest zniknięciem', () => {
  const views = play((s) => (s === 50 || s === 51 ? null : s / 3), 100);
  assert.deepEqual(events(views), []);
});

test('jeden odczyt 100% nie wystarcza, żeby ogłosić koniec', () => {
  const views = play((s) => (s === 40 ? 100 : s / 3), 60);
  assert.ok(!events(views).includes('done'));
});

test('bez paska: najpierw szukam, potem nie widzę', () => {
  const views = play(() => null, 20);
  assert.equal(views[3].state, 'searching');
  assert.equal(views.at(-1).state, 'unseen');
  assert.deepEqual(events(views), []);
});

test('pasek bez końca ma własny stan i nie ma czasu', () => {
  const last = play(() => 'endless', 5).at(-1);
  assert.equal(last.state, 'endless');
  assert.equal(last.secondsLeft, null);
});

test('uśpienie komputera nie wygląda jak postój', () => {
  const watcher = createWatcher();
  play((s) => s / 3, 100, { watcher });
  const hour = 3600;
  const views = play((s) => (s - hour) / 3, hour + 130, { from: hour + 101, watcher });
  assert.deepEqual(events(views), []);
  assert.equal(views.at(-1).state, 'running');
});

test('zaokrąglanie: im dalej do końca, tym grubiej', () => {
  assert.equal(roundSeconds(232), 240);
  assert.equal(roundSeconds(44), 40);
  assert.equal(roundSeconds(1500), 1500);
  assert.equal(roundSeconds(1600), 1500);
  assert.equal(roundSeconds(3), 10);
});

test('napis nie skacze na granicy zaokrąglenia', () => {
  let shown = settle(null, 268);
  assert.equal(shown, 240);
  for (const seconds of [271, 269, 272, 268]) shown = settle(shown, seconds);
  assert.equal(shown, 240);
  assert.equal(settle(shown, 300), 300);
});
