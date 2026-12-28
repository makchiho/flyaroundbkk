// The glass lifts of the elevated stations (js/th/transit/elevator.js): no jumps, both ends reached, a way out at either end.
//   node tools/test/transit-lifts.mjs
import { readFile } from 'node:fs/promises';
import { lift, shafts, cabin, HALF } from '../../js/th/transit/elevator.js';
import { hall } from '../../js/th/transit/halls.js';
const L = JSON.parse(await readFile(new URL('../../js/th/transit/data/halls.json', import.meta.url)));
let bad = 0,
  n = 0;
const fail = (...a) => (bad++, console.log('FAIL', ...a));
for (const [i, o] of L.entries()) {
  const S = shafts(o).length ? hall({ ...o, lod: 0, uv: [0, 0, 1, 1, 3.3] }) : null;
  for (const [j, s] of shafts(o).entries()) {
    n++;
    let was = null,
      ends = new Set();
    for (let t = 1e6; t < 1e6 + 120; t += 0.05) {
      const q = lift(t, s.rise, i * 2 + j);
      if (q.up < 0 || q.up > 1) fail(o.en, 'out of its shaft', q.up);
      if (q.stop >= 0 && Math.abs(q.up - q.stop) > 1e-6) fail(o.en, 'stands elsewhere');
      if (was !== null && Math.abs(q.up - was) * s.rise > 0.05 * 1.8) fail(o.en, 'jumps', (q.up - was) * s.rise);
      was = q.up;
      ends.add(q.stop);
      for (const e of [0, 1]) {
        const w = lift(t, s.rise, i * 2 + j, e).wait;
        if (w && lift(t + w + 0.02, s.rise, i * 2 + j).stop !== e) fail(o.en, 'does not come when it says', e, w);
      }
    }
    if (ends.size !== 3) fail(o.en, 'does not reach both ends');
    // from the bridge into the concourse nothing solid stands in the way at the height of a body
    const B = S.hard.boxes;
    for (let r = o.w - 1.05; r < o.w + 0.95; r += 0.1)
      for (let i = 0; i < B.length; i += 7) {
        const [x, z, yaw, hl, hw, y0, y1] = B.slice(i, i + 7),
          dx = s.x - x,
          dz = s.k * r - z,
          u = dx * Math.cos(yaw) - dz * Math.sin(yaw),
          v = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        if (Math.abs(u) < hl && Math.abs(v) < hw && y1 > s.rise + 0.3 && y0 < s.rise + 1.6)
          fail(o.en, 'the bridge is closed', (r - o.w).toFixed(1));
      }
  }
}
// every platform on a viaduct of the main lines has one: else whoever gets off there never comes down
{
  const { readLines } = await import('../../js/th/transit/lines.js'),
    { slabbed } = await import('../../js/th/transit/way.js'),
    read = async (f) => {
      const b = await readFile(new URL('../../js/th/transit/data/' + f, import.meta.url));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    };
  let some = 0;
  for (const l of (await readLines(read)).filter((l) => ['north', 'south'].includes(l.id))) {
    await l.load(read);
    for (const q of l.stations) {
      if (!slabbed(l, q.s) || l.hand.gone?.includes(q.en)) continue;
      some++;
      const sides = (l.hand.lifts[q.en] || []).map((a) => a[0]).sort().join(); // prettier-ignore
      if (sides !== '-1,1') fail(l.id, q.en, 'no lift to both platforms', sides);
    }
  }
  if (some !== 8) fail('stations on the viaducts:', some);
}
const C = cabin();
if (!C.at || HALF < 1) fail('no cabin');
console.log(bad ? bad + ' faults' : `all well: ${n} lifts`);
process.exit(bad ? 1 : 0);
