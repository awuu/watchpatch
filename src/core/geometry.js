'use strict';

// Jedyne miejsce, w którym przeliczamy współrzędne.
//
// Wszędzie używamy pikseli logicznych całego pulpitu (tak podaje je Electron).
// Na piksele obrazu zamieniamy dopiero tutaj, tuż przed wycięciem fragmentu.

const PADDING = 6; // zapas wokół zaznaczenia, bo ludzie zaznaczają pasek „na styk”
const MIN_WIDTH = 40;
const MIN_HEIGHT = 3;
const MAX_AREA = 600000; // większy obszar to na pewno nie sam pasek

function intersect(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const width = Math.min(a.x + a.width, b.x + b.width) - x;
  const height = Math.min(a.y + a.height, b.y + b.height) - y;
  return { x, y, width: Math.max(0, width), height: Math.max(0, height) };
}

const overlaps = (a, b) => { const common = intersect(a, b); return common.width > 0 && common.height > 0; };

function expand(rect, by) {
  return { x: rect.x - by, y: rect.y - by, width: rect.width + 2 * by, height: rect.height + 2 * by };
}

// Zaznaczenie z okna wyboru (liczone od rogu ekranu) na obszar pulpitu.
// Zwraca null, gdy zaznaczenie jest za małe albo za duże na pasek.
function selectionToRegion(selection, display) {
  if (selection.width < MIN_WIDTH || selection.height < MIN_HEIGHT) return null;
  if (selection.width * selection.height > MAX_AREA) return null;
  const global = { ...selection, x: selection.x + display.x, y: selection.y + display.y };
  return intersect(expand(global, PADDING), display);
}

// Obszar pulpitu na piksele zrzutu. Skalę liczymy z prawdziwego rozmiaru
// zrzutu, więc 125%, 150% i różne monitory działają tak samo.
function regionToPixels(region, display, image) {
  const scaleX = image.width / display.width;
  const scaleY = image.height / display.height;
  const left = Math.round((region.x - display.x) * scaleX);
  const top = Math.round((region.y - display.y) * scaleY);
  const right = Math.round((region.x + region.width - display.x) * scaleX);
  const bottom = Math.round((region.y + region.height - display.y) * scaleY);
  return intersect({ x: left, y: top, width: right - left, height: bottom - top }, { x: 0, y: 0, ...image });
}

// Szuka miejsca dla miniaturki: pod paskiem, nad nim, a potem z boków.
// `wanted` to miejsce, w które przeciągnął ją użytkownik.
function placePatch(size, region, workArea, wanted = null) {
  const gap = 16;
  const keep = expand(region, 10); // razem ze ściegiem
  const fit = ({ x, y }) => ({
    ...size,
    x: Math.round(Math.min(Math.max(x, workArea.x), workArea.x + workArea.width - size.width)),
    y: Math.round(Math.min(Math.max(y, workArea.y), workArea.y + workArea.height - size.height)),
  });
  const places = [
    { x: region.x, y: region.y + region.height + gap },
    { x: region.x, y: region.y - size.height - gap },
    { x: region.x + region.width + gap, y: region.y },
    { x: region.x - size.width - gap, y: region.y },
    { x: workArea.x + workArea.width, y: workArea.y + workArea.height },
    { x: workArea.x, y: workArea.y },
  ].map(fit);
  if (wanted) {
    if (!overlaps({ ...size, ...wanted }, keep)) return { ...size, ...wanted };
    const distance = (place) => Math.hypot(place.x - wanted.x, place.y - wanted.y);
    places.sort((a, b) => distance(a) - distance(b));
  }
  return places.find((place) => !overlaps(place, keep)) || places[0];
}

module.exports = { overlaps, expand, selectionToRegion, regionToPixels, placePatch };
