'use strict';

const get = (id) => document.getElementById(id);
const ring = document.querySelector('.value');

// Zmieniamy napis tylko wtedy, gdy jest inny. Inaczej czytnik ekranu
// powtarzałby go co sekundę.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

window.watchpatch.onData((data) => {
  document.documentElement.lang = data.language;
  document.body.className = `${data.state}${data.progress === 0 ? ' empty' : ''}`;
  setText(get('title'), data.title);
  setText(get('percent'), data.percent && ` · ${data.percent}`);
  setText(get('status'), data.status);
  setText(get('again'), data.again);
  get('again').hidden = !data.again;
  get('details').hidden = Boolean(data.again); // w tych stanach ważniejsze jest, co zrobić
  get('stop').title = data.stop;
  get('stop').setAttribute('aria-label', data.stop);
  // Podczas szukania pierścień się kręci i długość ustala CSS.
  ring.style.strokeDasharray = data.state === 'searching' ? '' : `${data.progress * 100} 100`;
});

get('stop').addEventListener('click', () => window.watchpatch.send('stop'));
get('again').addEventListener('click', () => window.watchpatch.send('again'));
addEventListener('keydown', (event) => { if (event.key === 'Escape') window.watchpatch.send('stop'); });
