'use strict';

// Tabela błędów w formacie Markdown, do wklejenia w README.
const { readFrame } = require('../src/core/bar');
const { measureKinds } = require('./fixtures/measure');

const NAMES = {
  'jasny motyw': 'Light theme', 'ciemny motyw': 'Dark theme', 'zielony na szarym': 'Green on grey',
  'ciemne wypełnienie': 'Dark fill', 'mały kontrast': 'Low contrast', 'cienki 3 px': 'Thin, 3 px',
  'gruby 30 px': 'Thick, 30 px', 'krótki 80 px': 'Short, 80 px', 'gradient poziomy': 'Horizontal gradient',
  'gradient pionowy': 'Vertical gradient', 'połysk': 'Moving shine', 'ukośne pasy': 'Moving stripes',
  'zaokrąglony tor': 'Rounded track', 'zaokrąglone wypełnienie': 'Rounded fill', 'ramka': 'Border',
  'ramka i zaokrąglenie': 'Border, rounded', 'cienki tor (Windows 11)': 'Windows 11 style, thin track',
  'napis na pasku': 'Label on the bar', 'wykres kopiowania Windows': 'Windows copy chart, with grid',
  'szum obrazu': 'Image noise', 'skala 125%': '125% scaling, blurred edges',
};

const rows = measureKinds(readFrame).map((row) => `| ${NAMES[row.kind]} | ${row.average.toFixed(2)} | ${row.worst.toFixed(2)} | ${row.read}/99 |`);
console.log(['| Kind of bar | Average error (points) | Worst error | Read |', '|---|---:|---:|---:|', ...rows].join('\n'));
