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
  { LENGTH, VIEW, line, spot } = await import(new URL('js/th/phu-kradueng/rim.js', R)),
  { PATH } = await import(new URL('js/th/phu-kradueng/low.js', R)),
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
  strip = (a, b) => [...all.map((s) => round(spot(s, a))), ...[...all].reverse().map((s) => round(spot(s, b)))],
  // trodden bare: the three huts and the stalls
  yards = [[89, -84, 9.5], [121, -71, 9.5], [157, -84, 8], [79, -71, 4.5], [106, -60, 6]].map(([x, z, r]) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, d = r * (0.88 + 0.2 * Math.abs(Math.sin(i * 5.1 + x))); return round([x + Math.cos(a) * d, z + Math.sin(a) * d]); })), // prettier-ignore
  open = [[-46, -50], [30, -46], [66, -50], [84, -112], [178, -112], [178, -56], [126, 20], [40, 4], [-20, -16]]; // prettier-ignore
// no blade on the bare edge; behind it the trees go and the grass stays
console.log(
  '  clear: ' +
    JSON.stringify([strip(9, -4), ...yards, { poly: strip(21, 9), grass: true }, { poly: open, grass: true }]) +
    ', // prettier-ignore',
);
// bare earth where everybody stands, short trodden grass along the edge, dry grass of the uplands behind it
const spots = [[30, -13, 9], [58, -37, 7], [92, -62, 11], [122, -52, 7], [-22, -34, 6], [-70, -72, 7]].map(([x, z, r]) => Array.from({ length: 9 }, (_, i) => { const a = (i * 2 * Math.PI) / 9, d = r * (0.75 + 0.5 * Math.abs(Math.sin(i * 7.3 + x))); return round([x + Math.cos(a) * d * 1.5, z + Math.sin(a) * d]); })); // prettier-ignore
// the path along the rim, a little less than two metres wide
const steps = Array.from({ length: Math.ceil(LENGTH / 6) + 1 }, (_, i) => Math.min(LENGTH, i * 6)),
  path = [...steps.map((s) => spot(s, PATH(s) + 0.9)), ...[...steps].reverse().map((s) => spot(s, PATH(s) - 0.9))].map((p) =>
    p.map((v) => +v.toFixed(1)),
  );
console.log('  ground: ' + JSON.stringify([...yards.map((poly) => ({ poly, kind: 7 })), ...spots.map((poly) => ({ poly, kind: 7 })), { poly: path, kind: 7 }, { poly: strip(30, 5), kind: 6 }, { poly: strip(70, 30), kind: 2 }, { poly: open, kind: 2 }]) + ', // prettier-ignore'); // prettier-ignore
// who has fallen off stands on top again, 9 m from the edge and looking out over it: [x, z, degrees from north, clockwise]
const back = [],
  PART = LENGTH / 6;
for (let i = 0; i < 6; i++) {
  const ends = [0, 0.25, 0.5, 0.75, 1].map((f) => (i + f) * PART),
    pine = VIEW >= ends[0] && VIEW < ends[4],
    s = pine ? VIEW : ends[2],
    [, , ox, oz] = line(s),
    p = pine ? [14, -3, -116] : round(spot(s, 9));
  back.push({ poly: [...ends.map((v) => round(spot(v, 0))), ...[...ends].reverse().map((v) => round(spot(v, -140)))], below: Math.round(Math.min(...ends.map((v) => y(...spot(v, 12)))) - 8), to: pine ? p : [...p, Math.round((Math.atan2(ox, -oz) * 180) / Math.PI)] }); // prettier-ignore
}
console.log('  back: ' + JSON.stringify(back) + ', // prettier-ignore');
