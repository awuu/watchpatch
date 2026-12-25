'use strict';

// Szacowanie czasu do końca z listy odczytów { time, percent }.
// Czas jest w milisekundach, wynik w sekundach.

const MIN_CHANGES = 5; // tyle różnych odczytów, zanim cokolwiek powiemy
const MIN_SPAN = 4000; // i tyle czasu między pierwszym a ostatnim
const WINDOW_SHARE = 0.4; // patrzymy na ostatnie 40% obserwacji...
const WINDOW_MIN = 30000; // ...ale nie mniej niż pół minuty
const MAX_POINTS = 60; // więcej punktów nie poprawia wyniku, a kosztuje

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// Zostawia ostatni fragment, bo tempo zadania zmienia się w trakcie.
function recentPart(changes) {
  const last = changes.at(-1).time;
  const span = Math.max(WINDOW_MIN, (last - changes[0].time) * WINDOW_SHARE);
  let part = changes.filter((change) => change.time >= last - span);
  if (part.length < MIN_CHANGES) part = changes.slice(-MIN_CHANGES);
  const step = Math.ceil(part.length / MAX_POINTS);
  return part.filter((_, i) => (part.length - 1 - i) % step === 0);
}

// Procent na milisekundę: mediana nachyleń wszystkich par punktów
// (metoda Theila-Sena). Pojedynczy skok albo przerwa psuje tylko część par,
// więc mediana ich nie zauważa. Średnia by się przesunęła.
function speed(changes) {
  const points = recentPart(changes);
  const slopes = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      slopes.push((points[j].percent - points[i].percent) / (points[j].time - points[i].time));
    }
  }
  return median(slopes);
}

// `changes` to tylko te odczyty, w których procent urósł (pilnuje tego state.js).
function secondsLeft(changes, now) {
  if (changes.length < MIN_CHANGES) return null;
  const last = changes.at(-1);
  if (last.time - changes[0].time < MIN_SPAN) return null;
  const perMs = speed(changes);
  if (!(perMs > 0)) return null;
  // Od ostatniej zmiany czas też płynął, ale najwyżej o jeden typowy krok.
  const step = (last.percent - changes[0].percent) / (changes.length - 1) / perMs;
  const waited = Math.min(Math.max(0, now - last.time), step);
  return Math.max(0, (100 - last.percent) / perMs - waited) / 1000;
}

// Uczciwe zaokrąglenie: im dalej do końca, tym grubszy krok.
function stepFor(seconds) {
  if (seconds < 60) return 10;
  if (seconds < 10 * 60) return 60;
  if (seconds < 60 * 60) return 5 * 60;
  return 30 * 60;
}

function roundSeconds(seconds) {
  const step = stepFor(seconds);
  return Math.max(step, Math.round(seconds / step) * step);
}

// Napis nie może skakać tam i z powrotem na granicy zaokrąglenia, więc zostaje
// stary, dopóki nowy szacunek nie odejdzie od niego wyraźnie.
function settle(shown, seconds) {
  if (seconds === null) return null;
  if (shown !== null && Math.abs(seconds - shown) < stepFor(Math.min(seconds, shown)) * 0.7) return shown;
  return roundSeconds(seconds);
}

module.exports = { secondsLeft, roundSeconds, settle, median };
