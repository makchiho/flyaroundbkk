// Writes js/th/erawan-falls/place.js anew from steps.js (pads) and ways.js (where no trees stand): run it when a step, the trail or the brook moves, then prettier.
import { readFileSync, writeFileSync } from 'node:fs';
import { pads } from '../../../js/th/erawan-falls/steps.js';
import { BRIDGES, DOWN, clear as open } from '../../../js/th/erawan-falls/ways.js';
const J = JSON.stringify,
  P = pads();
// the stair down to the seventh level, in pieces of some four metres
for (let i = 0; i + 1 < DOWN.length; i++) {
  const [x, z, h] = DOWN[i], [u, v, m] = DOWN[i + 1], l = Math.hypot(u - x, v - z), n = Math.round(l / 3.5), a = (2.2 * (v - z)) / l, b = (-2.2 * (u - x)) / l; // prettier-ignore
  const at = (t) => [x + (u - x) * t, z + (v - z) * t];
  for (let k = 0; k < n; k++) {
    const [p, q] = at(k / n), [r, s] = at((k + 1) / n); // prettier-ignore
    P.push({ poly: [[p + a, q + b], [r + a, s + b], [r - a, s - b], [p - a, q - b]].map((c) => c.map((w) => +w.toFixed(1))), y: +(h + ((m - h) * (k + 0.5)) / n).toFixed(2), soft: 2.6 }); // prettier-ignore
  }
}
// The trail, nowhere steeper than one can walk (50 degrees; we take 33). trail-erawan.json: x, z, the height of the ground and how much it leans across the way, every metre along each
// line of TRAIL, measured on the stage with P.ground() before these pads were there: measure it anew without them when a line or a step moves
const STEEP = 0.65,
  LANDING = 2.6, // level ground before a bridge: its deck lies 12 cm higher
  // with --bare the trail is left out, for that measuring
  lines = process.argv.includes('--bare') ? [] : JSON.parse(readFileSync(new URL('trail-erawan.json', import.meta.url), 'utf8')),
  near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3,
  fixed = []; // points whose height is settled: both ends of a bridge lie at one height, and where two lines meet they agree
for (const [a, b, y] of lines.length ? BRIDGES : []) fixed.push([...a, y, LANDING], [...b, y, LANDING]);
for (const L of lines) {
  const far = [0];
  for (let i = 1; i < L.length; i++) far[i] = far[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
  let H = L.map((p) => p[2]);
  L.forEach((p, i) => {
    const f = fixed.find((q) => near(p, q));
    if (f)
      H = H.map((h, k) => {
        const d = STEEP * Math.max(0, Math.abs(far[k] - far[i]) - (f[3] || 0));
        return Math.min(f[2] + d, Math.max(f[2] - d, h));
      });
  });
  // halfway between the lowest slope that lies over it all and the highest that lies under it
  const G = H.map((_, i) => (Math.max(...H.map((h, k) => h - STEEP * Math.abs(far[k] - far[i]))) + Math.min(...H.map((h, k) => h + STEEP * Math.abs(far[k] - far[i])))) / 2); // prettier-ignore
  L.forEach((p, i) => fixed.push([p[0], p[1], G[i]]));
  for (let i = 0; i + 1 < L.length; i++) {
    if (
      Math.max(...[i - 1, i, i + 1, i + 2].map((k) => (L[k] ? Math.abs(G[k] - L[k][2]) : 0))) < 0.12 &&
      !(Math.abs(L[i][3]) > 0.5)
    )
      continue;
    const [p, q] = [L[i], L[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, a = (1.5 * (q[1] - p[1])) / l, b = (-1.5 * (q[0] - p[0])) / l; // prettier-ignore
    P.push({ poly: [[p[0] + a, p[1] + b], [q[0] + a, q[1] + b], [q[0] - a, q[1] - b], [p[0] - a, p[1] - b]].map((c) => c.map((w) => +w.toFixed(1))), y: +((G[i] + G[i + 1]) / 2).toFixed(2), soft: 1.6 }); // prettier-ignore
  }
}
for (const [a, b, y] of lines.length ? BRIDGES : [])
  for (const [p, q] of [
    [a, b],
    [b, a],
  ]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / l, v = (q[1] - p[1]) / l; // prettier-ignore
    const c = (d, w) => [p[0] + u * d - v * w, p[1] + v * d + u * w].map((w) => +w.toFixed(1));
    P.push({ poly: [c(-LANDING, -2), c(1.4, -2), c(1.4, 2), c(-LANDING, 2)], y: +y.toFixed(2), soft: 1.2 });
  }
const clear = [
  ...open(),
  [
    [-10, 20.5],
    [4, 20.5],
    [5, 31],
    [-9, 32],
  ],
]; // and nothing grows before the eyes of whoever arrives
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
  arrive: { of: 'erawan-falls', x: -3, z: 23, y: 0.3, yaw: 8 }, // where a visitor stands first, and which way they look: the pool of the third level
  reach: 1600,
  whole: true, // after a jump nobody sees it before it stands on the fine land: else the brook hangs in the air for a moment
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
