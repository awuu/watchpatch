'use strict';

const { desktopCapturer, screen } = require('electron');
const { regionToPixels } = require('../core/geometry');
const { createCaptureWindow } = require('./windows');

const FRAME_RATE = 1; // odczytujemy raz na sekundę, więc więcej klatek to strata
const ANSWER_TIMEOUT = 4000;

// Strumień z jednego monitora. Zwykły zrzut całego ekranu co sekundę kosztował
// około 330 ms pracy, a strumień otwieramy raz i potem tylko z niego czytamy.
function openCapture(displayId) {
  const window = createCaptureWindow();
  let imageSize = null; // znany, gdy strumień działa
  let waiting = null; // funkcja czekająca na piksele
  let closed = false;

  const ready = window.loaded.then(async () => {
    const display = screen.getAllDisplays().find((candidate) => candidate.id === displayId);
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
    const source = sources.find((candidate) => candidate.display_id === String(displayId));
    if (!display || !source || closed) return;
    window.webContents.send('data', {
      open: {
        sourceId: source.id, frameRate: FRAME_RATE,
        width: Math.round(display.bounds.width * display.scaleFactor),
        height: Math.round(display.bounds.height * display.scaleFactor),
      },
    });
  });
  ready.catch((error) => console.error('Nie udało się otworzyć strumienia:', error.message));

  function answer(image) {
    const resolve = waiting;
    waiting = null;
    if (resolve) resolve(image);
  }

  // Wiadomości z okna przechwytywania. Wymiary muszą zgadzać się z danymi.
  function handle(action, value) {
    if (action === 'opened' && value?.width > 0 && value?.height > 0) imageSize = { width: value.width, height: value.height };
    if (action === 'failed') console.error('Strumień ekranu nie działa:', String(value));
    if (action === 'pixels') {
      const valid = value?.data instanceof Uint8ClampedArray && value.data.length === value.width * value.height * 4;
      answer(valid ? value : null);
    }
  }

  // Zwraca piksele obszaru albo null, gdy nic nie widać.
  function grab(region) {
    const display = screen.getAllDisplays().find((candidate) => candidate.id === displayId);
    if (!imageSize || !display || closed || waiting) return Promise.resolve(null);
    const pixels = regionToPixels(region, display.bounds, imageSize);
    if (pixels.width === 0 || pixels.height === 0) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => answer(null), ANSWER_TIMEOUT);
      waiting = (image) => { clearTimeout(timer); resolve(image); };
      window.webContents.send('data', { grab: pixels });
    });
  }

  function close() {
    closed = true;
    answer(null);
    if (!window.isDestroyed()) window.destroy();
  }

  return { grab, close, handle, webContents: window.webContents };
}

module.exports = { openCapture };
