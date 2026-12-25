'use strict';

const { createImage, fillRect, hex, drawText, drawBar, drawPhoto } = require('./draw');

// Paski, które mają zostać odczytane. Każdy rodzaj to opcje dla drawBar.
// Funkcja zamiast obiektu: opcje zależą od procentu (np. animacja się przesuwa).
const BAR_KINDS = {
  'jasny motyw': {},
  'ciemny motyw': { background: '#1e1e1e', track: '#3a3d41', fill: '#4cc2ff' },
  'zielony na szarym': { background: '#f0f0f0', track: '#e6e6e6', fill: '#06b025' },
  'ciemne wypełnienie': { background: '#ffffff', track: '#ffd9c2', fill: '#5b1a1a' },
  'mały kontrast': { background: '#f5f5f5', track: '#e4e4e4', fill: '#c4c4c4' },
  'cienki 3 px': { thickness: 3 },
  'gruby 30 px': { thickness: 30, height: 80 },
  'krótki 80 px': { length: 80, width: 128 },
  'gradient poziomy': { fill: '#7b2ff7', fillEnd: '#f107a3' },
  'gradient pionowy': { fill: '#9be59b', fillEnd: '#128a12' },
  'połysk': (p) => ({ shine: (p * 0.37) % 1 }),
  'ukośne pasy': (p) => ({ stripes: p * 7 }),
  'zaokrąglony tor': { radius: 7 },
  'zaokrąglone wypełnienie': { radius: 10, thickness: 20, roundFill: true },
  'ramka': { border: '#8a8a8a', track: '#ffffff' },
  'ramka i zaokrąglenie': { border: '#8a8a8a', track: '#ffffff', radius: 7 },
  'cienki tor (Windows 11)': { thickness: 4, trackThickness: 1, track: '#8a8a8a', fill: '#005fb8', radius: 2, roundFill: true },
  'napis na pasku': (p) => ({ thickness: 24, height: 70, label: `${Math.round(p)}%` }),
  'wykres kopiowania Windows': { height: 130, thickness: 80, length: 326, left: 16, border: '#bcbcbc', track: '#ffffff', fill: '#a8e690', grid: '#cdeccd' },
  'szum obrazu': { noise: 3 },
  'skala 125%': { left: 30.25, top: 22.5, length: 290.5, thickness: 17.5, radius: 5 },
};

function makeBar(kind, percent, extra = {}) {
  const options = BAR_KINDS[kind];
  return drawBar({ ...(typeof options === 'function' ? options(percent) : options), percent, ...extra });
}

function button(colorAt, text) {
  const image = createImage(300, 80, '#ffffff');
  fillRect(image, { x: 40, y: 20, width: 220, height: 40, radius: 6 }, colorAt);
  if (text) drawText(image, text, 100, 33, '#ffffff');
  return image;
}

function text() {
  const image = createImage(360, 80, '#ffffff');
  drawText(image, 'DOWNLOADING 62%', 20, 12, '#222222');
  drawText(image, 'LONG LINE OF WINDOW 100', 20, 42, '#222222');
  return image;
}

function underlinedText() {
  const image = text();
  fillRect(image, { x: 20, y: 58, width: 280, height: 1 }, () => hex('#2f7de1'));
  return image;
}

// Obrazy, na których jedyną dobrą odpowiedzią jest „nie wiem”.
const NOT_BARS = {
  'puste tło': () => createImage(360, 60, '#f0f0f0'),
  'tekst': text,
  'tekst podkreślony': underlinedText,
  'zdjęcie': () => drawPhoto({ seed: 1 }),
  'zdjęcie z marginesem': () => drawPhoto({ seed: 2, margin: 15 }),
  'wąskie zdjęcie': () => drawPhoto({ seed: 3, margin: 15, height: 60 }),
  'przycisk z napisem': () => button(() => hex('#2f7de1'), 'DOWNLOAD'),
  'przycisk z gradientem': () => button((x) => [40 + x * 0.7, 80, 220 - x * 0.5]),
  'pasek ucięty z lewej': () => drawBar({ left: -30 }),
  'pasek ucięty z prawej': () => drawBar({ left: 80 }),
  'ucięty pasek z gradientem': () => drawBar({ left: -30, fill: '#7b2ff7', fillEnd: '#f107a3' }),
  'niewidoczny tor': () => drawBar({ track: '#ffffff' }),
};

module.exports = { BAR_KINDS, NOT_BARS, makeBar };
