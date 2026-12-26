// Writes js/th/erawan-falls/place.js anew from steps.js (pads) and ways.js (where no trees stand): run it when a step, the trail or the brook moves, then prettier.
import { writeFileSync } from 'node:fs';
import { pads } from '../../../js/th/erawan-falls/steps.js';
import { DOWN, clear as open } from '../../../js/th/erawan-falls/ways.js';
const J = JSON.stringify,
  P = pads();
// the stair down to the seventh level, in pieces of some four metres
for (let i = 0; i + 1 < DOWN.length; i++) {
  const [x, z, h] = DOWN[i], [u, v, m] = DOWN[i + 1], l = Math.hypot(u - x, v - z), n = Math.round(l / 3.5), a = (2.2 * (v - z)) / l, b = (-2.2 * (u - x)) / l; // prettier-ignore
  const at = (t) => [x + (u - x) * t, z + (v - z) * t];
  for (let k = 0; k < n; k++) {
    const [p, q] = at(k / n), [r, s] = at((k + 1) / n); // prettier-ignore
    P.push({ poly: [[p + a, q + b], [r + a, s + b], [r - a, s - b], [p - a, q - b]].map((c) => c.map((w) => +w.toFixed(1))), y: +(h + ((m - h) * (k + 0.5)) / n).toFixed(2), soft: 3.5 }); // prettier-ignore
  }
}
const clear = open();
const f = new URL('../../../js/th/erawan-falls/place.js', import.meta.url);
writeFileSync(
  f,
  `export const place = {
  id: 'erawan-falls',
  name: 'Erawan Falls',
  local: 'น้ำตกเอราวัณ',
  lon: 99.143212,
  lat: 14.367397,
  yaw: 180,
  level: 116.5, // the land at the foot of the third fall; it must be said, for the terrace over that fall reaches to the origin
  reach: 1600,
  // worked out by pads() of steps.js and clear() of ways.js: when something moves there, print them anew
  // prettier-ignore
  pads: [
${P.map((p) => '    ' + J(p).replace(/"/g, '') + ',').join('\n')}
  ],
  // prettier-ignore
  clear: [
${clear.map((p) => '    ' + J(p) + ',').join('\n')}
  ],
  replaces: ['Erawan Falls', 'น้ำตกเอราวัณ', 'Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6'],
  about:
    'Seven steps of a stream in the forest of Kanchanaburi. Its water carries so much lime that it builds its own basins, rim by rim, and is as blue as milk with a drop of ink. The highest fall is said to look like the three heads of Erawan, the white elephant of Indra.',
};
`,
);
