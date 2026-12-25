'use strict';

// Zapisuje podgląd wszystkich obrazów testowych do preview.png,
// żeby dało się ocenić okiem, czy przypominają prawdziwe paski.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { createImage } = require('./draw');
const { BAR_KINDS, NOT_BARS, makeBar } = require('./cases');

function encodePng({ width, height, data }) {
  const chunk = (type, body) => {
    const content = Buffer.concat([Buffer.from(type), body]);
    const size = Buffer.alloc(4), crc = Buffer.alloc(4);
    size.writeUInt32BE(body.length);
    crc.writeUInt32BE(zlib.crc32(content));
    return Buffer.concat([size, content, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8); // 8 bitów na kanał, RGBA
  const rows = [];
  for (let y = 0; y < height; y++) {
    rows.push(Buffer.from([0]), Buffer.from(data.subarray(y * width * 4, (y + 1) * width * 4)));
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const images = [...Object.keys(BAR_KINDS).map((kind) => makeBar(kind, 62)), ...Object.values(NOT_BARS).map((draw) => draw())];
const columns = 4, cellWidth = 370, cellHeight = 130;
const sheet = createImage(columns * cellWidth, Math.ceil(images.length / columns) * cellHeight, '#b0b4ba');
images.forEach((image, index) => {
  const left = (index % columns) * cellWidth + 5, top = Math.floor(index / columns) * cellHeight + 5;
  for (let y = 0; y < image.height; y++) {
    const row = image.data.subarray(y * image.width * 4, (y + 1) * image.width * 4);
    sheet.data.set(row, ((top + y) * sheet.width + left) * 4);
  }
});
const file = path.join(__dirname, 'preview.png');
fs.writeFileSync(file, encodePng(sheet));
console.log(`Zapisano ${file}`);
