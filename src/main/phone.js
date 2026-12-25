'use strict';

// Panel na telefon: mały serwer HTTP w sieci domowej. Domyślnie wyłączony.
//
// Zasady bezpieczeństwa:
//  - adres zawiera losowy klucz, bez niego odpowiedzią jest zawsze 404,
//  - serwer tylko pokazuje: przyjmuje wyłącznie GET, niczym nie da się sterować,
//  - słucha na jednym adresie sieci domowej, a nie na wszystkich,
//  - wysyła wycinek z paskiem, nigdy cały ekran, i niczego nie zapisuje.

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const FIRST_PORT = 47620; // stały, żeby zakładka w telefonie działała też jutro
const PORT_TRIES = 5;

// Jedyne pliki, które serwer może oddać. Ścieżka z adresu nigdy nie trafia do dysku.
const FILES = {
  '': ['phone/phone.html', 'text/html; charset=utf-8'],
  'phone.css': ['phone/phone.css', 'text/css; charset=utf-8'],
  'phone.js': ['phone/phone.js', 'text/javascript; charset=utf-8'],
  'icon.png': ['shared/icon.png', 'image/png'],
  'inter.woff2': ['shared/fonts/inter-latin-opsz-normal.woff2', 'font/woff2'],
  'inter-cyrillic.woff2': ['shared/fonts/inter-cyrillic-opsz-normal.woff2', 'font/woff2'],
  'inter-ext.woff2': ['shared/fonts/inter-latin-ext-opsz-normal.woff2', 'font/woff2'],
};

const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; script-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer', // tajny adres nie wycieka do innych stron
  'Cache-Control': 'no-store',
};

const createKey = () => crypto.randomBytes(16).toString('base64url');

// Wybiera adres prawdziwej sieci domowej. Komputer ma zwykle też adresy VPN
// i maszyn wirtualnych, z którymi telefon się nie połączy.
function findAddress(interfaces = os.networkInterfaces()) {
  const score = (name, address) => {
    if (/vEthernet|WSL|Docker|VirtualBox|VMware|Tailscale|ZeroTier|VPN|TAP|Bluetooth/i.test(name)) return 0;
    if (!/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)) return 0; // tylko adresy prywatne
    return (/wi-?fi|wlan/i.test(name) ? 4 : 1) + (address.startsWith('192.168.') ? 2 : 0);
  };
  const candidates = Object.entries(interfaces)
    .flatMap(([name, list]) => list.filter((item) => item.family === 'IPv4' && !item.internal)
      .map(({ address }) => ({ address, score: score(name, address) })))
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score);
  return candidates[0]?.address ?? null;
}

function sameKey(a, b) {
  const [x, y] = [a, b].map((text) => crypto.createHash('sha256').update(String(text)).digest());
  return crypto.timingSafeEqual(x, y); // czas odpowiedzi nie zdradza, ile znaków pasuje
}

// `getState()` zwraca dane do pokazania, a `getImage()` PNG z paskiem albo null.
function createPhoneServer({ key, getState, getImage, address = findAddress(), port = FIRST_PORT }) {
  const server = http.createServer((request, response) => {
    const reply = (status, type, body) => {
      response.writeHead(status, { ...HEADERS, 'Content-Type': type });
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') return reply(405, 'text/plain', 'Method not allowed');
    const [, given, name = null, ...rest] = request.url.split('?')[0].split('/');
    if (!sameKey(given, key) || name === null || rest.length > 0) return reply(404, 'text/plain', 'Not found');

    if (name === 'state') return reply(200, 'application/json', JSON.stringify(getState()));
    if (name === 'bar.png') {
      const image = getImage();
      return image ? reply(200, 'image/png', image) : reply(404, 'text/plain', 'Not found');
    }
    if (!Object.hasOwn(FILES, name)) return reply(404, 'text/plain', 'Not found');
    const [file, type] = FILES[name];
    return reply(200, type, fs.readFileSync(path.join(__dirname, '..', file)));
  });
  server.requestTimeout = 10000;
  server.maxConnections = 20;

  function listen(tries = PORT_TRIES, current = port) {
    return new Promise((resolve, reject) => {
      const onError = (error) => {
        if (error.code === 'EADDRINUSE' && tries > 1) resolve(listen(tries - 1, current + 1));
        else reject(error);
      };
      server.once('error', onError);
      server.listen(current, address, () => {
        server.off('error', onError);
        server.on('error', () => {});
        resolve(`http://${address}:${server.address().port}/${key}/`);
      });
    });
  }

  function close() {
    server.close();
    server.closeAllConnections();
  }

  return { address, listen, close };
}

module.exports = { createKey, createPhoneServer, findAddress };
