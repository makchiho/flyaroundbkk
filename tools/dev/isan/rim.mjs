// Works out the pads and the clearing of js/th/phu-kradueng/place.js from its rim and the heights of the land:
//   node tools/dev/isan/rim.mjs   prints both; copy them into place.js
import { readFile } from 'node:fs/promises';
const R = new URL('../../../', import.meta.url);
globalThis.fetch = async (n) => {
  try {
    return new Response(await readFile(String(n).replace('file://', '')));
  } catch {
    return Object.defineProperty(new Response(null, { status: 404 }), 'url', { value: String(n) });
  }
};
const files = await import(new URL('js/land/files.js', R));
files.setRoot(new URL('th/land/', R).pathname);
const { use } = await import(new URL('js/th/pads.js', R));
use([]); // the land as it was
const H = await import(new URL('js/land/height.js', R)),
  { geo } = await import(new URL('js/land/frame.js', R)),
  { LENGTH, spot } = await import(new URL('js/th/phu-kradueng/rim.js', R)),
  { place } = await import(new URL('js/th/phu-kradueng/place.js', R));
const [E, N] = geo(place.lon, place.lat);
await H.need(E - 900, N - 900, E + 900, N + 900);
const y = (x, z) => H.at(E + x, N - z) - H.at(E, N),
  round = (p) => p.map(Math.round),
  STEP = 30,
  FACE = 40; // metres the rock stands high
const pads = [];
for (let s = 0; s < LENGTH; s += STEP) {
  const ends = [-6, 0, 5, 10, 15, 20, 25, 30, 36].map((d) => s + d).map((v) => Math.max(0, Math.min(LENGTH, v))),
    top = Math.min(...ends.map((v) => y(...spot(v, 12)))),
    // less towards both ends, where the rock runs out into the slope
    face = 12 + (FACE - 12) * Math.min(1, Math.min(s, LENGTH - s) / 160);
  // out to where the slope is as low as the cut, or a dam would be left standing there
  const level = Math.round(top - face),
    far = (v) => {
      let d = 16;
      while (d < 130 && y(...spot(v, -d)) > level + 0.5) d += 2;
      return round(spot(v, -d - 4));
    };
  pads.push({ poly: [...ends.map((v) => round(spot(v, 5.5))), ...[...ends].reverse().map(far)], y: level, soft: 2.5, cap: true });
}
console.log('  level: ' + H.at(E, N).toFixed(2) + ',');
console.log('  pads: ' + JSON.stringify(pads) + ', // prettier-ignore');
const all = Array.from({ length: Math.ceil(LENGTH / 24) + 1 }, (_, i) => Math.min(LENGTH, i * 24)),
  clear = [...all.map((s) => round(spot(s, 21))), ...all.reverse().map((s) => round(spot(s, -4)))];
console.log('  clear: ' + JSON.stringify([clear, [[-46, -50], [30, -46], [66, -50], [84, -112], [178, -112], [178, -56], [126, 20], [40, 4], [-20, -16]]]) + ', // prettier-ignore'); // prettier-ignore
