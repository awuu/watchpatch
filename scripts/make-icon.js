'use strict';

// Rysuje ikonę z icon.html. Uruchom: npx electron scripts/make-icon.js
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.whenReady().then(async () => {
  const window = new BrowserWindow({ width: 256, height: 256, useContentSize: true, frame: false, transparent: true, show: false });
  await window.loadFile(path.join(__dirname, 'icon.html'));
  await new Promise((resolve) => setTimeout(resolve, 500));
  const image = await window.webContents.capturePage();
  fs.writeFileSync(path.join(__dirname, '../src/shared/icon.png'), image.toPNG());
  app.quit();
});
