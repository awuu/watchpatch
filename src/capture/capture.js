'use strict';

// Niewidoczne okno, które trzyma strumień obrazu z monitora i na prośbę
// oddaje piksele małego wycinka. Klatki są tylko w pamięci.

const video = document.getElementById('video');
const canvas = document.createElement('canvas');
const context = canvas.getContext('2d', { willReadFrequently: true });

async function open({ sourceId, width, height, frameRate }) {
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      mandatory: {
        chromeMediaSource: 'desktop', chromeMediaSourceId: sourceId,
        minWidth: width, maxWidth: width, minHeight: height, maxHeight: height, maxFrameRate: frameRate,
      },
    },
  });
  await video.play();
}

// Wymiary wycinka w pikselach obrazu liczy main (geometry.js).
function grab({ x, y, width, height }) {
  const track = video.srcObject?.getVideoTracks()[0];
  if (!track || track.readyState !== 'live' || video.videoWidth === 0) return null;
  canvas.width = width;
  canvas.height = height;
  context.drawImage(video, x, y, width, height, 0, 0, width, height);
  return { width, height, data: context.getImageData(0, 0, width, height).data };
}

window.watchpatch.onData(async (message) => {
  if (message.open) {
    try {
      await open(message.open);
      window.watchpatch.send('opened', { width: video.videoWidth, height: video.videoHeight });
    } catch (error) {
      window.watchpatch.send('failed', String(error.message));
    }
  }
  if (message.grab) window.watchpatch.send('pixels', grab(message.grab));
});
