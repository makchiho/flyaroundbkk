// Evening round the great chedi: people with candles walk round it, the right shoulder towards it, monks before them; candles stand on trays of sand
// on the four sides, and lines of bulbs hang from the spire. As on holy days and at the fair in the twelfth month; here on every evening.
import { country, guests } from '../andaman-life.js';
import { glassCandle } from './candle.js';
const { sin, cos, PI, floor } = Math;
const FROM = 17.8, TO = 21.2, R = 43.2, PACE = 0.55; // prettier-ignore
const at = (r, a) => [r * sin((a * PI) / 180), r * cos((a * PI) / 180)];
let few = () => false;
const SHIRTS = [0xf4f1e8, 0xe9e4d6, 0xf2ead2, 0xdfe6ea, 0xf0dfe0];
/** who walks: [metres behind the first, metres outwards, monk] */
const LINE = [
  ...[0, 1.5, 3].map((s) => [s, 0, true]),
  ...Array.from({ length: 11 }, (_, i) => [
    5.4 + floor(i / 2) * 1.55 + 0.4 * sin(i * 2.7),
    (i % 2 ? 0.55 : -0.55) + 0.14 * sin(i * 1.9),
    false,
  ]),
];
export function round(P, HIGH) {
  P.here?.(() => {
    import('./hands.js').then((m) => m.teach(ROUND));
    import('../../engine.js').then(({ Q }) => (few = () => Q.slim)); // a phone gets one small company
  });
  strings(P, HIGH);
  trays(P, HIGH);
  // two companies, half the way round from one another; where they are follows from the clock alone
  for (const half of [0, 1]) {
    const who = [];
    let lost = true;
    guests(P, [0, 40], [FROM, TO], (folk, say) => {
      who.length = 0;
      LINE.forEach(([s, out, monk], i) => {
        if (few() && (half || i > 7)) return;
        const role = monk ? 'monk' : 'elder', top = SHIRTS[(i + half * 2) % 5]; // prettier-ignore
        who.push([say({ id: `pathom round ${half} ${i}`, ...country(P, ...spot(0, s, out, half, HIGH)), role, act: ROUND, ...(monk ? {} : { indoors: true, wear: { top } }) }), s, out]); // prettier-ignore
      });
      lost = false;
    }, (time) => {
      if (lost) return;
      for (const [q, s, out] of who) {
        const p = q?.person;
        if (!q?.goes || p?.with || p?.held > 0) continue; // whoever talks stands still
        const c = country(P, ...spot(time, s, out, half, HIGH));
        q.goes(c.E, c.N, c.y, c.yaw);
        if (p) p.home = c.yaw;
      }
    }); // prettier-ignore
  }
}
/** x, y, z and the way they look, `behind` metres after the first of their company */
export function spot(time, behind, out, half, y) {
  const a = half * 180 - ((((time * PACE) % (2 * PI * R)) - behind) / R) * (180 / PI), [x, z] = at(R + out, a); // prettier-ignore
  return [x, y, z, a - 90];
}
// the hands before the breast, a candle between them, the eyes on the way
const ROUND = 'round a chedi';
function trays(P, HIGH) {
  const candles = [];
  P.part('trays of sand', { near: 60, close: 14 }, (g) => {
    for (const a of [32, 122, 212, 302]) {
      const [x, z] = at(40.4, a);
      g.at(x, HIGH, z, a, 1, (g) => {
        g.ink('granite', 0x9a9284, { age: 0.35 }).box(0, 0, 0, 3.2, 0.72, 0.8);
        g.ink('bronze', undefined, { age: 0.4 }).box(0, 0.72, 0, 3, 0.12, 0.66);
        g.ink('plain', 0xcdbb94, { age: 0.2 }).box(0, 0.84, 0, 2.86, 0.012, 0.54);
      });
    }
  });
  for (const a of [32, 122, 212, 302]) {
    const [x, z] = at(40.4, a), c = cos((a * PI) / 180), s = sin((a * PI) / 180); // prettier-ignore
    for (let i = 0; i < 34; i++) {
      const u = -1.35 + (2.7 * (i % 17)) / 16 + 0.05 * sin(i * 4.1), v = (i < 17 ? -0.13 : 0.14) + 0.05 * sin(i * 2.3); // prettier-ignore
      candles.push([x + u * c + v * s, HIGH + 0.85, z - u * s + v * c, i * 50, [1, 0.7 + 0.5 * ((i * 0.618) % 1), 1]]);
    }
    P.lamp(x, HIGH + 1.25, z, 0.34, 0xffa24c, { r: 6, spark: false });
  }
  P.copies('candles', { near: 26, close: 7, far: 130, cast: false, solid: false }, glassCandle, candles);
}
/** lines of bulbs from the ring under the spire down to the edge of the upper terrace */
function strings(P, HIGH) {
  const N = 12, bulbs = [], lines = []; // prettier-ignore
  for (let k = 0; k < N; k++) {
    const a = 15 + (k * 360) / N, p = (t) => { const r = 7.8 + (67.6 - 7.8) * t, [x, z] = at(r, a); return [x, HIGH + 65 + (4.6 - 65) * t - 15 * t * (1 - t), z]; }; // prettier-ignore
    lines.push(Array.from({ length: 15 }, (_, i) => p(i / 14)));
    for (let i = 1; i < 40; i++) bulbs.push([...p(i / 40), 0]);
  }
  P.part('lines of bulbs', { near: 200, solid: false, cast: false, close: 0 }, (g) => {
    g.ink('rope', 0x2a2622);
    for (const l of lines) for (let i = 1; i < l.length; i++) g.beam(l[i - 1], l[i], 0.025, 0.025);
    // each ends at a pole on the edge of the terrace
    for (const l of lines) { const [x, y, z] = l.at(-1); g.ink('steel', 0x6a6a66).beam([x, HIGH, z], [x, y + 0.1, z], 0.07, 0.07); } // prettier-ignore
  });
  P.copies('bulbs', { near: 40, far: 160, cast: false, solid: false }, (g) => g.ink('lamp', 0xffd08a).ball(0, -0.12, 0, 0.12, 0.15, 0.12, g.fine ? 8 : 4), bulbs); // prettier-ignore
  P.here?.((P) => {
    import('./bulbs.js').then((m) => P.state !== 'gone' && !P.rough && m.bulbs(P, bulbs)).catch((e) => console.error('bulbs', e.message)); // prettier-ignore
  });
}
