// node tools/test/transit-coach.mjs : the towns of the coaches: does each have a road to arrive on, a kerb to stop at, and can one get everywhere?
// The roads are those of the route finder (th/net), so that this needs no browser.
import './dummy/files.mjs';
import { geo } from '../../js/land/frame.js';
import { CITIES, lay, townAt, bound, ways, kerb } from '../../js/th/transit/cities.js';
let bad = 0;
const say = (ok, w) => ok || (bad++, console.log('BAD', w));
lay(geo);
for (const c of CITIES) {
  const d = Math.hypot(c.E - c.E1, c.N - c.N1);
  say(d > 1500 && d < 12000, `${c.en}: ${(d / 1000).toFixed(1)} km from the main road to the stop`);
  say(townAt(c.E, c.N) === c, `${c.en} is not in itself`);
  const to = new Set(Array.from({ length: 400 }, (_, i) => bound(c, i / 400).id));
  say(!to.has(c.id) && to.size === CITIES.length - 1, `${c.en}: coaches to ${to.size} towns`);
}
say(townAt(...geo(101.4, 14.45)) === null, 'a town in the middle of Khao Yai');
// a wide road that leads there wins over a nearer lane, and over the same road the other way
const road = (y, c, a0) => ({ on: true, c, len: 200, X: [0, 100, 200], Y: [y, y, y], ways: [{ a0, cars: 1, y }, { a0: a0 + Math.PI, cars: 1, y }] }); // prettier-ignore
const [w] = ways(new Map([['a', [road(0, 4, 0), road(150, 1, 0)]]]), 100, 0, 9000, 0);
say(w.y === 150 && w.a0 === 0, 'the wrong road');
// one gets off beside the smaller street, not on it and not at the trunk road
const kb = kerb(
  new Map([
    [
      'a',
      [
        { ...road(0, 1, 0), w: 14 },
        { ...road(30, 3, 0), w: 8 },
      ],
    ],
  ]),
  130,
  5,
);
say(kb && Math.abs(kb[1] - 25.1) < 0.01 && Math.abs(kb[0] - 130) < 0.01, 'not at the kerb: ' + kb);
console.log(bad ? bad + ' faults' : `${CITIES.length} towns, all well`);
process.exit(bad ? 1 : 0);
