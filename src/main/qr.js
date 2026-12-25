'use strict';

// Jedyna zależność w aplikacji. Kod QR to dużo tablic i korekcja błędów,
// a własna wersja nic by nie wniosła do tego projektu.
const qrcode = require('qrcode-generator');

// Kod QR jako kształt SVG. Okno samo go rysuje, więc nie potrzebuje obrazka.
function qrShape(text) {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  let shape = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x)) shape += `M${x} ${y}h1v1h-1z`;
  return { size, shape };
}

module.exports = { qrShape };
