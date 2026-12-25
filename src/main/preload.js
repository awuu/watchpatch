'use strict';

// Wąski most: okno może odebrać dane do pokazania i wysłać jedną z nazwanych
// akcji. Nie widzi Node ani reszty Electrona.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('watchpatch', {
  onData: (callback) => ipcRenderer.on('data', (_event, data) => callback(data)),
  send: (action, value) => ipcRenderer.send('action', action, value),
});
