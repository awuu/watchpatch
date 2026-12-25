'use strict';

// Mierzy procesor i pamięć w czasie obserwacji: npm run test:cpu
// Strona testowa działa w osobnym procesie i nie jest wliczana.
const os = require('node:os');
const { spawn } = require('node:child_process');
const { app } = require('electron');
const { sleep, until, windowOf, openPage, barOnScreen, select, untilState } = require('./driver');

const SECONDS = Number(process.env.SECONDS) || 20;

// Drugie uruchomienie tego pliku pokazuje tylko stronę z paskiem.
if (process.argv.includes('--page')) {
  app.whenReady().then(async () => {
    const page = await openPage({ style: 'flat', seconds: 300, start: 20 });
    console.log(JSON.stringify(await barOnScreen(page)));
  });
} else {
  require('../../src/main/main.js');
  app.whenReady().then(async () => {
    await sleep(1000);
    const page = spawn(process.execPath, [__filename, '--page']);
    const bar = await new Promise((resolve) => page.stdout.on('data', (data) => { if (String(data).includes('{')) resolve(JSON.parse(data)); }));
    await sleep(500);

    const usage = () => new Map(app.getAppMetrics().map((process) => [process.pid, process]));
    const measure = async (label) => {
      const before = usage();
      await sleep(SECONDS * 1000);
      const rows = [...usage().values()].map((process) => ({
        proces: process.name || process.type,
        'procesor %': (100 * (process.cpu.cumulativeCPUUsage - (before.get(process.pid)?.cpu.cumulativeCPUUsage || 0))) / SECONDS / os.cpus().length,
        'pamięć MB': process.memory.privateBytes / 1024,
      }));
      const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
      console.log(`${label}: procesor ${sum('procesor %').toFixed(2)}%, pamięć ${sum('pamięć MB').toFixed(0)} MB (${os.cpus().length} wątków)`);
      console.table(rows.map((row) => ({ ...row, 'procesor %': row['procesor %'].toFixed(2), 'pamięć MB': row['pamięć MB'].toFixed(0) })));
    };

    await select(bar);
    await until(() => windowOf('patch.html'), 5000, 'miniaturka');
    await untilState('running', 10000);
    await sleep(3000);
    windowOf('home.html')?.destroy();
    await measure('Obserwacja jednego paska');
    page.kill();
    app.exit();
  }).catch((error) => { console.error(error); app.exit(1); });
}
