'use strict';

// Obszywa obserwowany fragment. Szwy leżą w marginesie okna, czyli poza
// obszarem, który czytamy, więc nie psują odczytu.

const seam = document.getElementById('seam');
const INSET = 4;
const STITCH = 9;
const SPACE = 8;

function side(from, to) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.max(1, Math.round(length / (STITCH + SPACE)));
  const at = (distance) => ({ x: from.x + ((to.x - from.x) * distance) / length, y: from.y + ((to.y - from.y) * distance) / length });
  return Array.from({ length: count }, (_, i) => {
    const middle = ((i + 0.5) * length) / count;
    return [at(middle - STITCH / 2), at(middle + STITCH / 2)];
  });
}

function line([a, b], className) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: className }).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

const right = innerWidth - INSET;
const bottom = innerHeight - INSET;
const corners = [{ x: INSET, y: INSET }, { x: right, y: INSET }, { x: right, y: bottom }, { x: INSET, y: bottom }];
const stitches = corners.flatMap((corner, i) => side(corner, corners[(i + 1) % 4]));
seam.append(...stitches.map((stitch) => line(stitch, 'under')));
const threads = stitches.map((stitch) => line(stitch, 'thread'));
seam.append(...threads);

window.watchpatch.onData((data) => {
  document.body.className = data.state;
  threads.forEach((thread, i) => thread.classList.toggle('sewn', i < Math.floor(data.progress * threads.length + 0.01)));
});
