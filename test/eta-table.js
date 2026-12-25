'use strict';

// Pokazuje, jak szacunek zmienia się w czasie w każdym scenariuszu.
const { play, SCENARIOS } = require('./fixtures/scenarios');

const show = (seconds) => (seconds === null ? '-' : seconds < 60 ? `${Math.round(seconds)} s` : `${(seconds / 60).toFixed(1)} min`);

for (const [name, { at, seconds }] of Object.entries(SCENARIOS)) {
  console.log(`\n${name}`);
  console.table(play(at, seconds, { noise: 0.1 }).filter((view) => view.second % 30 === 0).map((view) => ({
    sekunda: view.second, stan: view.state, procent: view.percent?.toFixed(0),
    'WatchPatch mówi': show(view.secondsLeft), 'naprawdę zostało': show(seconds - view.second),
  })));
}
