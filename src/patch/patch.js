'use strict';

const STITCHES = 24;
const get = (id) => document.getElementById(id);

get('stitches').append(...Array.from({ length: STITCHES }, () => document.createElement('i')));

// Zmieniamy napis tylko wtedy, gdy jest inny. Inaczej czytnik ekranu
// powtarzałby go co sekundę.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

window.watchpatch.onData((data) => {
  document.documentElement.lang = data.language;
  document.body.className = `${data.state}${data.big ? ' big' : ''}`;
  setText(get('title'), data.title);
  setText(get('percent'), data.percent);
  setText(get('status'), data.status);
  setText(get('stop'), data.stop);
  setText(get('again'), data.again);
  get('again').hidden = !data.again;
  [...get('stitches').children].forEach((stitch, i) => stitch.classList.toggle('sewn', i < Math.floor(data.progress * STITCHES + 0.01)));
});

get('stop').addEventListener('click', () => window.watchpatch.send('stop'));
get('again').addEventListener('click', () => window.watchpatch.send('again'));
addEventListener('keydown', (event) => { if (event.key === 'Escape') window.watchpatch.send('stop'); });
