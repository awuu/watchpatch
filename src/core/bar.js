'use strict';

// Odczyt paska postępu z pikseli.
//
// readFrame(image)   – ogląda jedną klatkę, bez pamięci.
// createBarReader()  – ogląda kolejne klatki: potwierdza wynik, rozpoznaje
//                      0%, 100% i paski bez końca.
//
// Obraz to { width, height, data } z pikselami RGBA, jak ImageData.
// Wynik to { percent, confidence, kind }, a kind to 'bar', 'endless' albo 'none'.

const SAME = 8; // tyle może różnić się kanał koloru, żeby uznać kolory za takie same
const SHARP = 20; // od takiej różnicy przejście jest wyraźną granicą
const MAX_BORDER = 4; // najgrubsza ramka paska w pikselach
const MAX_LINE = 3; // najgrubsza kreska siatki, którą pomijamy
const MIN_LENGTH = 40; // krótszych obiektów nie czytamy, bo 1 px to ponad 2%
const MIN_RATIO = 4; // pasek jest co najmniej 4 razy dłuższy niż wyższy
const MIN_VOTES = 0.35; // tyle wierszy paska musi wskazać tę samą granicę

const SHORT_END = 8; // pusta część krótsza niż tyle pikseli wymaga dodatkowej kontroli

const CONFIRM_FRAMES = 3; // tyle zgodnych klatek przed podaniem procentu
const ENDLESS_MEMORY = 10; // tyle klatek pamiętamy, że coś jeździło po pasku

const NOTHING = Object.freeze({ percent: null, confidence: 0, kind: 'none' });

// Różnica kolorów: największa różnica spośród kanałów R, G i B.
function difference(data, i, color) {
  return Math.max(Math.abs(data[i] - color[0]), Math.abs(data[i + 1] - color[1]), Math.abs(data[i + 2] - color[2]));
}

function colorAt(image, x, y) {
  const i = (y * image.width + x) * 4;
  return [image.data[i], image.data[i + 1], image.data[i + 2]];
}

function differenceAt(image, x, y, color) {
  return difference(image.data, (y * image.width + x) * 4, color);
}

const isSame = (a, b) => difference(a, 0, b) <= SAME;

// Zalewa tło od brzegów zaznaczenia, jak wiadro w Paincie. Każdy piksel brzegu
// zalewa sąsiadów w swoim kolorze. To, co zostanie suche, to obiekty.
function findBackground(image) {
  const { width, height, data } = image;
  const background = new Uint8Array(width * height);
  const stack = [];

  const flood = (start) => {
    if (background[start]) return;
    const color = [data[start * 4], data[start * 4 + 1], data[start * 4 + 2]];
    background[start] = 1;
    stack.push(start);
    const visit = (next) => {
      if (background[next] || difference(data, next * 4, color) > SAME) return;
      background[next] = 1;
      stack.push(next);
    };
    while (stack.length > 0) {
      const p = stack.pop();
      const x = p % width;
      if (x > 0) visit(p - 1);
      if (x < width - 1) visit(p + 1);
      if (p >= width) visit(p - width);
      if (p < width * (height - 1)) visit(p + width);
    }
  };

  for (let x = 0; x < width; x++) { flood(x); flood((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { flood(y * width); flood(y * width + width - 1); }
  return background;
}

// Zbiera suche piksele w spójne obiekty i zwraca ich prostokąty (right i bottom włącznie).
function findObjects(image, background) {
  const { width, height } = image;
  const seen = Uint8Array.from(background);
  const boxes = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    const box = { left: width, right: 0, top: height, bottom: 0 };
    const stack = [start];
    seen[start] = 1;
    while (stack.length > 0) {
      const p = stack.pop();
      const x = p % width;
      const y = (p - x) / width;
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
      const visit = (next) => { if (!seen[next]) { seen[next] = 1; stack.push(next); } };
      if (x > 0) visit(p - 1);
      if (x < width - 1) visit(p + 1);
      if (y > 0) visit(p - width);
      if (y < height - 1) visit(p + width);
    }
    boxes.push(box);
  }
  return boxes;
}

const lengthOf = (box) => box.right - box.left + 1;
const heightOf = (box) => box.bottom - box.top + 1;

// Czy obiekt ma kształt paska i z obu końców to samo tło co nad albo pod nim?
// Drugi warunek odrzuca pasek ucięty przez zaznaczenie: nie znamy jego długości.
function looksLikeBar(image, box) {
  const length = lengthOf(box);
  const height = heightOf(box);
  if (length < MIN_LENGTH || height < 2 || length < height * MIN_RATIO) return false;
  if (box.left < 2 || box.right > image.width - 3 || box.top < 2 || box.bottom > image.height - 3) return false;

  const x = Math.round((box.left + box.right) / 2);
  const y = Math.round((box.top + box.bottom) / 2);
  const outside = [colorAt(image, x, box.top - 2), colorAt(image, x, box.bottom + 2)];
  return [box.left - 2, box.right + 2].every((side) => outside.some((color) => differenceAt(image, side, y, color) <= SHARP));
}

// Ile pikseli od brzegu zaczyna się jednolity kolor? Wcześniej jest ramka
// albo wygładzona krawędź.
function borderWidth(image, y, edge, step) {
  for (let border = 0; border <= MAX_BORDER; border++) {
    const color = colorAt(image, edge + border * step, y);
    let flat = true;
    for (let i = 1; i <= 3 && flat; i++) flat = differenceAt(image, edge + (border + i) * step, y, color) <= SAME;
    if (flat) return border;
  }
  return Infinity;
}

// Idzie w lewo, dopóki trwa kolor pustej części. Przeskakuje cienkie kreski,
// za którymi ten kolor wraca, np. siatkę wykresu w oknie kopiowania Windows.
function findBoundary(image, y, left, right, trail) {
  const isEmpty = (x) => x >= left && differenceAt(image, x, y, trail) <= SAME;
  let boundary = right;
  while (boundary > left) {
    if (isEmpty(boundary - 1)) { boundary--; continue; }
    let line = 1;
    while (line <= MAX_LINE && !isEmpty(boundary - 1 - line)) line++;
    const returns = line <= MAX_LINE && [1, 2, 3].every((i) => isEmpty(boundary - 1 - line - i));
    if (!returns) return boundary;
    boundary -= line;
  }
  return boundary;
}

// Czyta jeden wiersz pikseli. Idzie od prawej, dopóki kolor jest taki jak na
// końcu paska. Miejsce, w którym kolor się zmienia, to granica wypełnienia.
//   split  – po lewej inny kolor niż po prawej: zwykły pasek
//   island – oba końce takie same, a w środku coś innego: segment albo napis
//   plain  – brak granicy
function readRow(image, background, box, y) {
  const row = y * image.width;
  let left = box.left;
  let right = box.right;
  while (left < right && background[row + left]) left++;
  while (right > left && background[row + right]) right--;
  const roundness = heightOf(box) / 2 + 1; // zaokrąglone rogi skracają skrajne wiersze
  if (left - box.left > roundness || box.right - right > roundness) return null;
  for (let x = left; x <= right; x++) if (background[row + x]) return null;

  // Ramka jest taka sama z obu stron. Gdy z jednej wychodzi grubsza, to jej
  // nadmiar jest resztką wypełnienia (1%) albo pustej części (99%).
  const border = Math.min(borderWidth(image, y, left, 1), borderWidth(image, y, right, -1));
  if (border === Infinity) return null;
  left += border;
  right -= border;

  const trail = colorAt(image, right, y);
  const boundary = findBoundary(image, y, left, right, trail);
  const lead = colorAt(image, Math.min(left + 1, Math.max(left, boundary - 1)), y);
  const found = { y, left, right, lead, trail, boundary };

  if (boundary === left) return { ...found, type: 'plain' };
  if (differenceAt(image, left, y, trail) <= SAME) {
    let start = left;
    while (differenceAt(image, start, y, trail) <= SAME) start++;
    return { ...found, type: 'island', start };
  }
  // Łagodne przejście to gradient, a nie granica. Patrzymy kilka pikseli w głąb,
  // bo tuż przy granicy może akurat stać kreska siatki.
  const sharp = [1, 3, 6].some((step) => differenceAt(image, Math.max(left, boundary - step), y, trail) >= SHARP);
  return { ...found, type: sharp ? 'split' : 'plain' };
}

// Wybiera granicę, na którą głosuje najwięcej wierszy (z dokładnością do 2 px).
function vote(rows) {
  let best = [];
  for (const candidate of rows) {
    const group = rows.filter((row) => row.boundary <= candidate.boundary && row.boundary >= candidate.boundary - 2);
    if (group.length > best.length || (group.length === best.length && candidate.boundary > best[0]?.boundary)) best = group;
  }
  return best;
}

// Czy część wypełniona jest pełna? Odrzuca podkreślony tekst, w którym
// tylko linia biegnie bez przerw.
function isSolid(image, background, box, boundary) {
  const from = box.left + Math.ceil(heightOf(box) / 2);
  let filled = 0;
  let total = 0;
  for (let y = box.top; y <= box.bottom; y++) {
    for (let x = from; x < boundary - heightOf(box) / 2; x++) {
      total++;
      if (!background[y * image.width + x]) filled++;
    }
  }
  return total === 0 || filled / total >= 0.85;
}

// Kilka podobnych pikseli przy końcu trafia się też na zdjęciu. Tak krótką
// pustą część uznajemy tylko wtedy, gdy ma jeden kolor na prawie całej wysokości
// (rogi mogą być zaokrąglone).
function hasRealEnd(winners, emptyLength) {
  if (emptyLength >= SHORT_END) return true;
  const middle = winners[Math.floor(winners.length / 2)].trail;
  return winners.filter((row) => isSame(row.trail, middle)).length >= winners.length * 0.9;
}

// Opisuje jeden obiekt: 'bar' z procentem, 'island' z położeniem albo 'plain'.
function readObject(image, background, box) {
  const rows = [];
  for (let y = box.top; y <= box.bottom; y++) {
    const row = readRow(image, background, box, y);
    if (row) rows.push(row);
  }
  if (rows.length === 0) return null;

  const winners = vote(rows.filter((row) => row.type === 'split'));
  const confidence = winners.length / rows.length;
  if (confidence >= MIN_VOTES) {
    const left = Math.min(...winners.map((row) => row.left));
    const right = Math.max(...winners.map((row) => row.right)) + 1;
    const boundary = Math.max(...winners.map((row) => row.boundary));
    if (isSolid(image, background, box, boundary) && hasRealEnd(winners, right - boundary)) {
      return { type: 'bar', box, rows, winners, confidence, percent: ((boundary - left) / (right - left)) * 100 };
    }
  }
  const islands = rows.filter((row) => row.type === 'island');
  if (islands.length / rows.length >= 0.6) {
    // Mediana, bo wygładzony wiersz na skraju paska potrafi wskazać stale to samo miejsce.
    const starts = islands.map((row) => row.start).sort((a, b) => a - b);
    return { type: 'island', box, rows, start: starts[starts.length >> 1] };
  }
  return { type: 'plain', box, rows };
}

// Ogląda obiekty od najdłuższego i zwraca pierwszy, który da się opisać.
// Pasek ma pierwszeństwo przed innymi obiektami.
function observe(image, background) {
  const objects = findObjects(image, background)
    .filter((box) => looksLikeBar(image, box))
    .sort((a, b) => lengthOf(b) - lengthOf(a))
    .map((box) => readObject(image, background, box))
    .filter(Boolean);
  return objects.find((object) => object.type === 'bar') || objects[0] || null;
}

function readFrame(image) {
  const seen = observe(image, findBackground(image));
  if (seen?.type !== 'bar') return NOTHING;
  return { percent: seen.percent, confidence: seen.confidence, kind: 'bar' };
}

function sameBox(a, b) {
  return ['left', 'right', 'top', 'bottom'].every((side) => Math.abs(a[side] - b[side]) <= 2);
}

// Patrzy w miejsce, w którym ostatnio był pasek, i porównuje kolory z pamięcią.
// Bez tego 0% i 100% wyglądają tak samo: jako prostokąt w jednym kolorze.
//   100      – pustej części już nie ma, a kolor wypełnienia jest
//   0        – jest tylko kolor pustej części
//   'moved'  – pusto na początku, pełno na końcu: to segment dojechał do prawej
//   null     – żadne z powyższych
function compareWithMemory(image, background, memory) {
  if (!memory || memory.imageWidth !== image.width || memory.imageHeight !== image.height) return null;
  const votes = new Map();
  for (const row of memory.winners) {
    const answer = compareRow(image, background, memory.box, row);
    votes.set(answer, (votes.get(answer) || 0) + 1);
  }
  votes.delete(null);
  const [best] = [...votes].sort((a, b) => b[1] - a[1]);
  return best && best[1] / memory.winners.length >= MIN_VOTES ? best[0] : null;
}

function compareRow(image, background, box, row) {
  const { y, left, right, lead: fill, trail: empty } = row;
  // Pasek musi stać tam, gdzie stał: tło tuż za nim i brak tła w środku.
  if (!background[y * image.width + box.left - 2] || !background[y * image.width + box.right + 2]) return null;
  let filled = 0;
  let vacant = 0;
  for (let x = left; x <= right; x++) {
    if (background[y * image.width + x]) return null;
    if (differenceAt(image, x, y, fill) <= SAME) filled++;
    if (differenceAt(image, x, y, empty) <= SAME) vacant++;
  }
  const length = right - left + 1;
  const startsEmpty = differenceAt(image, left + 1, y, empty) <= SAME;
  const endsEmpty = differenceAt(image, right - 1, y, empty) <= SAME;
  const startsFilled = differenceAt(image, left + 1, y, fill) <= SAME;
  if (vacant >= length - 2) return 0;
  if (startsEmpty && !endsEmpty) return 'moved';
  // Początek może zasłaniać połysk, a gradient ma kolor początku tylko na początku.
  if (!startsEmpty && !endsEmpty && (startsFilled || filled >= length * 0.3)) return 100;
  return null;
}

// Tuż przed końcem pusta część ma kilka pikseli i sama w sobie wygląda jak
// zaokrąglona krawędź. Znamy już jednak kolor pustej części i położenie paska,
// więc mierzymy ją wprost. Bez tego wolny pasek „znikałby” na 98%.
function readEnding(image, background, memory) {
  if (!memory || memory.imageWidth !== image.width || memory.imageHeight !== image.height) return null;
  const { box, winners } = memory;
  const percents = [];
  for (const { y, left, right, lead: fill, trail: empty } of winners) {
    if (!background[y * image.width + box.left - 2] || !background[y * image.width + box.right + 2]) continue;
    if (differenceAt(image, left + 1, y, fill) > SAME || differenceAt(image, right - 1, y, empty) > SAME) continue;
    const boundary = findBoundary(image, y, left, right - 1, empty);
    let whole = true;
    for (let x = left; x <= right && whole; x++) whole = !background[y * image.width + x];
    if (whole && right - boundary < Math.max(SHORT_END, heightOf(box))) percents.push(((boundary - left) / (right - left + 1)) * 100);
  }
  if (percents.length / winners.length < MIN_VOTES) return null;
  return percents.sort((a, b) => a - b)[percents.length >> 1];
}

// Kręcące się kółko: zmieniają się piksele ułożone w pierścień. Środek stoi,
// a zmiany są w każdym z ośmiu kierunków.
function isRing(changed, width) {
  const box = { left: Infinity, right: -1, top: Infinity, bottom: -1 };
  changed.forEach((value, p) => {
    if (!value) return;
    const x = p % width;
    const y = (p - x) / width;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  });
  const size = lengthOf(box);
  if (size < 12 || Math.abs(size - heightOf(box)) > size * 0.15) return false;

  const centerX = (box.left + box.right) / 2;
  const centerY = (box.top + box.bottom) / 2;
  const directions = new Set();
  for (let y = box.top; y <= box.bottom; y++) {
    for (let x = box.left; x <= box.right; x++) {
      if (!changed[y * width + x]) continue;
      if (Math.hypot(x - centerX, y - centerY) < size * 0.2) return false;
      directions.add(Math.floor((Math.atan2(y - centerY, x - centerX) / Math.PI + 1) * 4) % 8);
    }
  }
  return directions.size === 8;
}

function createBarReader() {
  let memory; // ostatni pewny wygląd paska
  let recent; // ostatnie procenty, czekające na potwierdzenie
  let lastStart; // gdzie ostatnio zaczynał się segment
  let motion; // ile razy widzieliśmy jeżdżący segment
  let sinceMotion;
  let previous; // poprzednia klatka, tylko do szukania kółka
  let changed;
  let changes;

  function reset() {
    memory = null;
    recent = [];
    lastStart = null;
    motion = 0;
    sinceMotion = Infinity;
    forgetChanges();
  }

  function forgetChanges() {
    previous = null;
    changed = null;
    changes = 0;
  }

  function isSpinner(image) {
    if (previous?.width !== image.width || previous?.height !== image.height) {
      changed = new Uint8Array(image.width * image.height);
      changes = 0;
    } else {
      let any = false;
      for (let p = 0; p < changed.length; p++) {
        const i = p * 4;
        const before = [previous.data[i], previous.data[i + 1], previous.data[i + 2]];
        if (difference(image.data, i, before) > SAME) { changed[p] = 1; any = true; }
      }
      changes = any ? changes + 1 : 0;
    }
    previous = { width: image.width, height: image.height, data: Uint8ClampedArray.from(image.data) };
    return changes >= CONFIRM_FRAMES && isRing(changed, image.width);
  }

  // Czy w tej klatce widać, że coś jeździ po pasku, zamiast go wypełniać?
  function sawMotion(seen, compared) {
    if (compared === 'moved') return true;
    if (seen?.type !== 'island' || compared !== null) return false;
    const moved = lastStart !== null && Math.abs(seen.start - lastStart) > 2;
    // Segment, który przed chwilą dotykał początku, właśnie się od niego oderwał.
    const detached = memory !== null && sameBox(seen.box, memory.box);
    lastStart = seen.start;
    return moved || detached;
  }

  function read(image) {
    const background = findBackground(image);
    const seen = observe(image, background);
    const compared = compareWithMemory(image, background, memory);

    if (sawMotion(seen, compared)) {
      motion++;
      sinceMotion = 0;
      memory = null;
      recent = [];
    } else if (++sinceMotion > ENDLESS_MEMORY) {
      motion = 0;
    }
    if (motion > 0) return motion >= 2 ? { percent: null, confidence: 1, kind: 'endless' } : NOTHING;

    let percent = null;
    let confidence = 0;
    if (typeof compared === 'number') {
      percent = compared;
      confidence = memory.confidence;
    } else if (seen?.type === 'bar') {
      ({ percent, confidence } = seen);
      memory = { ...seen, imageWidth: image.width, imageHeight: image.height };
    } else {
      percent = readEnding(image, background, memory);
      if (percent !== null) ({ confidence } = memory);
    }

    if (percent === null) {
      recent = [];
      return isSpinner(image) ? { percent: null, confidence: 1, kind: 'endless' } : NOTHING;
    }
    forgetChanges();

    // Pasek, który się cofnął, to nowe zadanie: potwierdzamy go od początku.
    if (recent.length > 0 && percent < recent.at(-1) - 2) recent = [];
    recent = [...recent, percent].slice(-CONFIRM_FRAMES);
    return recent.length < CONFIRM_FRAMES ? NOTHING : { percent, confidence, kind: 'bar' };
  }

  reset();
  return { read, reset };
}

module.exports = { readFrame, createBarReader };
