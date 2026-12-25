'use strict';

// Ramka wokół obserwowanego fragmentu, która wypełnia się razem z postępem.
// Leży w marginesie okna, czyli poza obszarem, który czytamy, więc nie psuje
// odczytu. Zaczyna się na środku górnej krawędzi, jak wskazówka zegara.

const INSET = 1.5;
const right = innerWidth - INSET;
const bottom = innerHeight - INSET;
const radius = Math.min(9, (bottom - INSET) / 2);
const arc = (x, y) => `A${radius} ${radius} 0 0 1 ${x} ${y}`;

const shape = [
  `M${innerWidth / 2} ${INSET}`, `H${right - radius}`, arc(right, INSET + radius),
  `V${bottom - radius}`, arc(right - radius, bottom),
  `H${INSET + radius}`, arc(INSET, bottom - radius),
  `V${INSET + radius}`, arc(INSET + radius, INSET), 'Z',
].join('');
document.querySelectorAll('path').forEach((path) => path.setAttribute('d', shape));

window.watchpatch.onData((data) => {
  document.body.className = `${data.state}${data.progress === 0 ? ' empty' : ''}`;
  document.querySelector('.value').style.strokeDasharray = `${data.progress * 100} 100`;
});
