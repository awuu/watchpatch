'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createKey, createPhoneServer, findAddress } = require('../src/main/phone');
const { describeForPhone } = require('../src/core/texts');

const wifi = (address) => [{ family: 'IPv4', internal: false, address }];

async function withServer(options, check) {
  const key = createKey();
  const server = createPhoneServer({ key, address: '127.0.0.1', port: 0, getState: () => ({ state: 'idle' }), getImage: () => null, ...options });
  const url = await server.listen();
  try { await check(url, key); } finally { server.close(); }
}

test('telefon: wybieramy sieć domową, a nie VPN ani maszynę wirtualną', () => {
  assert.equal(findAddress({
    'Ethernet 2': wifi('10.0.0.5'), Tailscale: wifi('100.64.0.1'), 'Wi-Fi': wifi('192.168.1.12'),
    'vEthernet (WSL)': wifi('172.16.0.1'), Loopback: [{ family: 'IPv4', internal: true, address: '127.0.0.1' }],
  }), '192.168.1.12');
  assert.equal(findAddress({ Ethernet: wifi('192.168.1.4') }), '192.168.1.4');
  assert.equal(findAddress({ Ethernet: wifi('203.0.113.9') }), null, 'publicznego adresu nie używamy');
  assert.equal(findAddress({}), null);
});

test('telefon: klucz jest losowy i długi', () => {
  assert.notEqual(createKey(), createKey());
  assert.match(createKey(), /^[\w-]{22}$/);
});

test('telefon: z kluczem widać stronę, stan i obraz', () => withServer({
  getState: () => describeForPhone({ state: 'running', percent: 62, secondsLeft: 240 }, 'pl', 7), getImage: () => Buffer.from('png'),
}, async (url) => {
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<title>WatchPatch/);
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  for (const file of ['phone.css', 'phone.js', 'icon.png', 'inter.woff2', 'inter-ext.woff2', 'inter-cyrillic.woff2']) assert.equal((await fetch(url + file)).status, 200, file);
  const state = await (await fetch(`${url}state`)).json();
  assert.equal(state.number, '62%');
  assert.equal(state.title, 'Około 4 min');
  assert.equal(await (await fetch(`${url}bar.png?7`)).text(), 'png');
}));

test('telefon: bez dobrego klucza nie widać niczego', () => withServer({ getImage: () => Buffer.from('png') }, async (url, key) => {
  const { origin } = new URL(url);
  for (const bad of ['/', '/state', '/bar.png', `/${createKey()}/state`, `/${key.slice(1)}/bar.png`, `/${key}`, '/favicon.ico']) {
    assert.equal((await fetch(origin + bad)).status, 404, bad);
  }
}));

test('telefon: nie da się wyjść poza listę plików ani niczym sterować', () => withServer({}, async (url, key) => {
  // fetch sam prostuje „..”, więc wysyłamy surowe żądanie.
  const raw = (path) => new Promise((resolve) => http.get({ host: '127.0.0.1', port: new URL(url).port, path }, (response) => { response.resume(); resolve(response.statusCode); }));
  for (const path of [`/${key}/../main/main.js`, `/${key}/..%2fmain%2fmain.js`, `/${key}/constructor`, `/${key}/__proto__`, `/${key}//state`]) {
    assert.equal(await raw(path), 404, path);
  }
  for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await fetch(`${url}state`, { method })).status, 405);
}));

test('telefon: zajęty port nie przeszkadza', () => withServer({ port: 48900 }, async (first) => {
  await withServer({ port: 48900 }, async (second) => assert.notEqual(new URL(first).port, new URL(second).port));
}));

test('telefon: gdy nic nie obserwujemy, nie ma obrazu', () => {
  const state = describeForPhone(null, 'en', 5);
  assert.equal(state.state, 'idle');
  assert.equal(state.image, null);
});
