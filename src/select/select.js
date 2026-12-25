'use strict';

const box = document.getElementById('box');
const size = document.getElementById('size');
const hint = document.getElementById('hint');
const message = document.getElementById('message');

let texts = null;
let start = null; // punkt, w którym wciśnięto myszkę
let rect = null;

function draw() {
  box.hidden = rect === null;
  document.body.classList.toggle('selecting', rect !== null);
  if (!rect) return;
  box.style.left = `${rect.x}px`;
  box.style.top = `${rect.y}px`;
  box.style.width = `${rect.width}px`;
  box.style.height = `${rect.height}px`;
  size.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
}

function setProblem(problem) {
  message.textContent = problem ? texts[problem] : texts.hint;
  hint.classList.toggle('problem', Boolean(problem));
}

window.watchpatch.onData((data) => {
  if (data.texts) {
    document.documentElement.lang = data.language;
    texts = data.texts;
    document.getElementById('keys').textContent = texts.keys;
    setProblem(null);
  }
  if (data.problem) setProblem(data.problem);
});

addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return window.watchpatch.send('cancel');
  document.body.setPointerCapture(event.pointerId);
  start = { x: event.clientX, y: event.clientY };
  setProblem(null);
});

addEventListener('pointermove', (event) => {
  if (!start) return;
  rect = {
    x: Math.min(start.x, event.clientX), y: Math.min(start.y, event.clientY),
    width: Math.abs(event.clientX - start.x), height: Math.abs(event.clientY - start.y),
  };
  draw();
});

addEventListener('pointerup', () => {
  if (!start) return;
  start = null;
  window.watchpatch.send('select', rect || { x: 0, y: 0, width: 0, height: 0 });
});

// To samo z klawiatury: pierwsza strzałka stawia ramkę na środku ekranu.
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.watchpatch.send('cancel');
  if (event.key === 'Enter' && rect) window.watchpatch.send('select', rect);
  const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (!moves[event.key]) return;
  event.preventDefault();
  const step = event.ctrlKey ? 1 : 10; // Ctrl: dokładnie, po jednym pikselu
  const [dx, dy] = moves[event.key].map((direction) => direction * step);
  if (!rect) rect = { x: innerWidth / 2 - 160, y: innerHeight / 2 - 20, width: 320, height: 40 };
  else if (event.shiftKey) rect = { ...rect, width: Math.max(10, rect.width + dx), height: Math.max(4, rect.height + dy) };
  else rect = { ...rect, x: rect.x + dx, y: rect.y + dy };
  setProblem(null);
  draw();
});
