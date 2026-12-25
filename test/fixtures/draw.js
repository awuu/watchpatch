'use strict';

// Generator obrazów testowych. Rysuje w pamięci i oddaje piksele w tym samym
// formacie co ImageData w przeglądarce: { width, height, data } (RGBA).
// Nie importuje niczego z src/, żeby test nie sprawdzał kodu nim samym.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);

function hex(text) {
  return [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16));
}

// Losowość z ziarnem: ten sam test zawsze dostaje ten sam obraz.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function createImage(width, height, background) {
  const image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  // Cały piksel naraz jako jedna liczba 32-bitowa: dużo szybciej niż po kanale.
  const [r, g, b] = hex(background);
  new Uint32Array(image.data.buffer).fill(((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
  return image;
}

function blend(image, x, y, color, alpha) {
  if (alpha <= 0 || x < 0 || y < 0 || x >= image.width || y >= image.height) return;
  const i = (y * image.width + x) * 4;
  for (let c = 0; c < 3; c++) image.data[i + c] += (color[c] - image.data[i + c]) * alpha;
}

// Jaka część piksela leży w zaokrąglonym prostokącie (0..1).
// Wartości ułamkowe dają wygładzone brzegi, takie jak na prawdziwym ekranie.
function coverage(x, y, rect) {
  const radius = Math.min(rect.radius || 0, rect.width / 2, rect.height / 2);
  if (radius === 0) {
    const overlap = (p, start, size) => clamp(Math.min(p + 1, start + size) - Math.max(p, start), 0, 1);
    return overlap(x, rect.x, rect.width) * overlap(y, rect.y, rect.height);
  }
  const dx = Math.abs(x + 0.5 - rect.x - rect.width / 2) - rect.width / 2 + radius;
  const dy = Math.abs(y + 0.5 - rect.y - rect.height / 2) - rect.height / 2 + radius;
  const distance = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
  return clamp(0.5 - distance, 0, 1);
}

function fillRect(image, rect, colorAt, clip) {
  if (rect.width <= 0) return;
  for (let y = Math.floor(rect.y); y < rect.y + rect.height; y++) {
    for (let x = Math.floor(rect.x); x < rect.x + rect.width; x++) {
      const alpha = coverage(x, y, rect) * (clip ? coverage(x, y, clip) : 1);
      blend(image, x, y, colorAt(x, y), alpha);
    }
  }
}

const GLYPHS = {
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110',
  2: '01110100010000100010001000100011111', 3: '11110000010000101110000010000111110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
  '%': '11000110010001000100010001001100011', D: '11110100011000110001100011000111110',
  O: '01110100011000110001100011000101110', W: '10001100011000110101101011010101010',
  N: '10001110011010110011100011000110001', L: '10000100001000010000100001000011111',
  A: '01110100011000111111100011000110001', I: '01110001000010000100001000010001110',
  G: '01110100011000010111100011000101110', E: '11111100001000011110100001000011111',
};

function drawText(image, text, left, top, color, scale = 2) {
  const ink = hex(color);
  [...text].forEach((char, index) => {
    const glyph = GLYPHS[char];
    if (!glyph) return; // spacja
    [...glyph].forEach((bit, i) => {
      if (bit === '0') return;
      const x = left + (index * 6 + (i % 5)) * scale;
      const y = top + Math.floor(i / 5) * scale;
      fillRect(image, { x, y, width: scale, height: scale }, () => ink);
    });
  });
}

function addNoise(image, amount, seed = 1) {
  const random = createRandom(seed);
  for (let i = 0; i < image.data.length; i++) {
    if (i % 4 !== 3) image.data[i] += Math.round((random() * 2 - 1) * amount);
  }
}

const BAR_DEFAULTS = {
  width: 360, height: 60, // cały obraz, czyli zaznaczenie użytkownika
  left: 24, top: 22, length: 312, thickness: 14, radius: 0,
  background: '#ffffff', track: '#d8dce2', fill: '#2f7de1',
  fillEnd: null, // drugi kolor gradientu
  gradient: 'horizontal',
  shine: null, // położenie połysku na wypełnieniu, 0..1
  stripes: null, // przesunięcie ukośnych pasów w pikselach
  roundFill: false, // czy koniec wypełnienia jest zaokrąglony
  border: null, // kolor ramki
  trackThickness: null, // cieńszy tor, jak w Windows 11
  label: null, // napis na środku paska
  grid: null, // kolor siatki, jak na wykresie w oknie kopiowania Windows
  noise: 0,
  percent: 50,
  segment: null, // [początek, koniec] 0..1: pasek bez końca zamiast postępu
};

function drawBar(options = {}) {
  const o = { ...BAR_DEFAULTS, ...options };
  const image = createImage(o.width, o.height, o.background);
  const outer = { x: o.left, y: o.top, width: o.length, height: o.thickness, radius: o.radius };
  const inset = o.border ? 1 : 0;
  const inner = {
    x: outer.x + inset, y: outer.y + inset, width: outer.width - 2 * inset,
    height: outer.height - 2 * inset, radius: Math.max(0, o.radius - inset),
  };
  const track = o.trackThickness
    ? { ...inner, y: inner.y + Math.floor((inner.height - o.trackThickness) / 2), height: o.trackThickness, radius: 0 }
    : inner;

  const borderColor = o.border && hex(o.border);
  const trackColor = hex(o.track);
  if (o.border) fillRect(image, outer, () => borderColor);
  fillRect(image, track, () => trackColor);

  const [from, to] = o.segment || [0, o.percent / 100];
  const fill = {
    ...inner, x: inner.x + inner.width * from, width: inner.width * (to - from),
    radius: o.roundFill ? inner.radius : 0,
  };
  const start = hex(o.fill);
  const end = o.fillEnd ? hex(o.fillEnd) : start;
  const colorAt = (x, y) => {
    const t = o.gradient === 'vertical' ? (y - fill.y) / fill.height : (x - fill.x) / fill.width;
    let color = mix(start, end, clamp(t, 0, 1));
    if (o.stripes !== null && (((x + y + o.stripes) % 24) + 24) % 24 < 12) color = mix(color, [255, 255, 255], 0.2);
    if (o.shine !== null) {
      const distance = Math.abs(x - (fill.x + fill.width * o.shine)) / 25;
      color = mix(color, [255, 255, 255], 0.55 * Math.max(0, 1 - distance));
    }
    return color;
  };
  fillRect(image, fill, colorAt, inner);

  if (o.grid) {
    const lineColor = hex(o.grid);
    for (let x = inner.x + 58; x < inner.x + inner.width; x += 59) fillRect(image, { ...inner, x, width: 2 }, () => lineColor);
    for (let y = inner.y + 19; y < inner.y + inner.height; y += 20) fillRect(image, { ...inner, y, height: 1 }, () => lineColor);
    fillRect(image, { ...inner, y: inner.y + inner.height * 0.65, height: 2 }, () => [0, 0, 0]);
  }

  if (o.label) {
    const x = Math.round(o.left + o.length / 2 - o.label.length * 6);
    drawText(image, o.label, x, Math.round(o.top + o.thickness / 2 - 7), '#222222');
  }
  if (o.noise) addNoise(image, o.noise, Math.round(o.percent * 10) + 1);
  return image;
}

// Sztuczne zdjęcie: gładki szum w kilku skalach, bez żadnych prostych krawędzi.
function drawPhoto({ width = 360, height = 120, margin = 0, seed = 1 } = {}) {
  const image = createImage(width, height, '#ffffff');
  const random = createRandom(seed);
  const layers = [64, 24, 8, 3].map((size) => ({
    size, columns: Math.ceil(width / size) + 2,
    grid: Array.from({ length: (Math.ceil(width / size) + 2) * (Math.ceil(height / size) + 2) },
      () => [random(), random(), random()]),
  }));
  const weights = [0.5, 0.25, 0.15, 0.1];
  for (let y = margin; y < height - margin; y++) {
    for (let x = margin; x < width - margin; x++) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        let value = 0;
        for (let level = 0; level < layers.length; level++) {
          const { size, columns, grid } = layers[level];
          const gx = Math.floor(x / size), gy = Math.floor(y / size);
          const tx = x / size - gx, ty = y / size - gy;
          const p = gy * columns + gx;
          const top = grid[p][c] * (1 - tx) + grid[p + 1][c] * tx;
          const bottom = grid[p + columns][c] * (1 - tx) + grid[p + columns + 1][c] * tx;
          value += (top * (1 - ty) + bottom * ty) * weights[level];
        }
        image.data[i + c] = value * 255;
      }
    }
  }
  return image;
}

// Kręcące się kółko. `turn` to obrót 0..1.
function drawSpinner({ size = 60, radius = 18, turn = 0, ring = null } = {}) {
  const image = createImage(size, size, '#ffffff');
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - size / 2, dy = y + 0.5 - size / 2;
      const alpha = clamp(2.5 - Math.abs(Math.hypot(dx, dy) - radius), 0, 1);
      if (ring) blend(image, x, y, hex(ring), alpha);
      const angle = (Math.atan2(dy, dx) / (2 * Math.PI) - turn + 2) % 1;
      if (angle < 0.3) blend(image, x, y, hex('#2f7de1'), alpha);
    }
  }
  return image;
}

module.exports = { createImage, fillRect, hex, drawText, drawBar, drawPhoto, drawSpinner };
