'use strict';

// Strona dla telefonu. Raz na sekundę pyta komputer o stan i podmienia obraz paska.

const get = (id) => document.getElementById(id);
let offline = 'No connection'; // komputer przyśle tekst w swoim języku

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function show(data) {
  offline = data.offline;
  document.documentElement.lang = data.language;
  document.body.className = `${data.state}${data.progress === 0 ? ' empty' : ''}`;
  setText(get('number'), data.number);
  setText(get('status'), data.status);
  setText(get('title'), data.title);
  setText(get('caption'), data.caption);
  document.querySelector('.value').style.strokeDasharray = `${data.progress * 100} 100`;
  document.title = data.number ? `${data.number} · ${data.title}` : 'WatchPatch';
  get('card').hidden = !data.image;
  if (data.image) get('bar').src = `bar.png?${data.image}`; // numer klatki omija pamięć podręczną
}

async function refresh() {
  try {
    const response = await fetch('state', { signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error(String(response.status));
    show(await response.json());
  } catch {
    document.body.classList.add('offline');
    setText(get('status'), offline);
  }
  setTimeout(refresh, document.hidden ? 5000 : 1000);
}

refresh();
