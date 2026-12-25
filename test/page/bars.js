'use strict';

// Pasek o znanym tempie. Ustawienia można podać w adresie, np.
// bars.html?style=shine&seconds=60&dark=1&start=40
const get = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const controls = { style: get('style'), dark: get('dark'), seconds: get('seconds') };
let percent = Number(query.get('start')) || 0;
let paused = false;
let last = performance.now();

function build() {
  const style = controls.style.value;
  document.body.classList.toggle('dark', controls.dark.checked);
  get('holder').innerHTML = style === 'native'
    ? '<progress max="100"></progress>'
    : `<div class="track ${style}"><div class="fill"></div></div>`;
}

function tick(now) {
  if (!paused) percent = Math.min(100, percent + ((now - last) / 1000 / controls.seconds.value) * 100);
  last = now;
  const bar = get('holder').querySelector('progress');
  if (bar) bar.value = percent;
  else get('holder').querySelector('.fill').style.width = `${percent}%`;
  requestAnimationFrame(tick);
}

// Te same funkcje wywołują przyciski i test automatyczny.
window.demo = {
  pause: () => { paused = !paused; get('pause').textContent = paused ? 'Resume' : 'Pause'; },
  back: () => { percent = Math.max(0, percent - 30); },
  hide: () => { get('holder').style.visibility = get('holder').style.visibility ? '' : 'hidden'; },
  restart: () => { percent = 0; },
  percent: () => percent,
};

for (const id of ['style', 'seconds']) if (query.has(id)) get(id).value = query.get(id);
get('dark').checked = query.has('dark');
for (const id of ['pause', 'back', 'hide', 'restart']) get(id).addEventListener('click', window.demo[id]);
for (const id of ['style', 'dark']) get(id).addEventListener('change', build);
document.body.classList.toggle('clean', query.has('clean')); // sam pasek, bez przycisków
document.body.classList.toggle('scene', query.has('scene'));
build();
requestAnimationFrame(tick);
