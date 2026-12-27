// Flowers: buckets of them, tables, strings of jasmine and marigold on poles, sacks. Tarpaulins above, bulbs under them.
import { COPY } from '../kit/mats.js';
import { crates, spread, stool } from '../market/stalls.js';
export { place } from './place.js';
const { sin, cos, PI, floor, atan2, hypot } = Math;
const A = [4, -31], // the lane from its north end to the street
  B = [-4.4, 31];
const TURN = (atan2(B[0] - A[0], B[1] - A[1]) * 180) / PI,
  LONG = hypot(B[0] - A[0], B[1] - A[1]);
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
/** s metres down the lane, off metres to the left of whoever walks down it (east) */
const on = (s, off) => {
  const [u, v] = [(B[0] - A[0]) / LONG, (B[1] - A[1]) / LONG];
  return [A[0] + u * s + v * off, A[1] + v * s - u * off];
};
const EACH = 2.75,
  OFF = 2.75,
  MINE = 31; // where Malai has hers
/** a string of flowers from 0, 0, 0 down: white with orange, a red tassel or a rose at its end */
const string = (g, l, c, r = 0.022) => {
  // from a few metres on a string is a thin band in its colours
  if (!g.close) {
    c.slice(0, 2).forEach((k, i, all) => g.ink('plain', k).tube([[0, (-l * i) / all.length, 0, r], [0, (-l * (i + 1)) / all.length, 0, r]], 4)); // prettier-ignore
    return void g.ink('plain', 0xb8203a).tube([[0, -l, 0, r * 1.3], [0, -l - 0.1, 0, 0.008]], 4); // prettier-ignore
  }
  const n = g.close ? floor(l / 0.036) : floor(l / 0.1);
  for (let k = 0; k < n; k++) g.ink('plain', c[floor(k / (g.close ? 4 : 1.4)) % c.length]).ball(0, (-l * (k + 0.5)) / n, 0, r, (l / n) * 0.62, r, g.close ? 7 : 5); // prettier-ignore
  g.ink('plain', 0xb8203a).ball(0, -l - 0.02, 0, r * 1.35, 0.034, r * 1.35, 6);
  for (const a of [0, 120, 240]) g.ink('plain', 0xf2efe4).tube([[0, -l - 0.04, 0, 0.007], [0.02 * sin(a), -l - 0.13, 0.02 * cos(a), 0.008]], 4); // prettier-ignore
};
const WHITE = 0xf4f1e6,
  GOLD = 0xf0a01c,
  DEEP = 0xe4700e;
/** a bunch in newspaper, its flowers at 0.5 */
const bunch = (g, c) => {
  g.ink('plain', 0xe2dcc8).round([[0.03, 0], [0.12, 0.42], [0.125, 0.42]], g.close ? 9 : 5); // prettier-ignore
  const n = g.close ? 13 : 5;
  for (let i = 0; i < n; i++) {
    const r = 0.105 * Math.sqrt(i / n),
      a = i * 2.4;
    g.ink('plain', c).ball(r * sin(a), 0.47 - r * 0.4, r * cos(a), g.close ? 0.036 : 0.055, 0.032, g.close ? 0.036 : 0.055, 6);
    if (g.close && i % 3 === 0)
      g.ink('plain', 0x4a7a34).ball(r * 1.15 * sin(a + 1), 0.42, r * 1.15 * cos(a + 1), 0.022, 0.05, 0.022, 5);
  }
};
export function build(P) {
  const stalls = []; // [x, z, turn, n, side]
  for (const k of [1, -1])
    for (let s = 3, i = 0; s < LONG - 2; s += EACH, i++) {
      if (k > 0 && Math.abs(s - MINE) < 2.6) continue; // hers
      if (noise(i * 3 + k) < 0.1) continue;
      stalls.push([...on(s, k * OFF), TURN + (k > 0 ? -90 : 90), i + (k > 0 ? 0 : 40), k]);
    }
  const local = ([x, z, t], u, y, v, ...more) => { const a = (t * PI) / 180; return [x + u * cos(a) + v * sin(a), y, z - u * sin(a) + v * cos(a), ...more]; }; // prettier-ignore
  // tables with baskets of flowers in three steps; four of them, taken in turn
  for (let q = 0; q < 4; q++)
    P.copies(`tables ${q}`, { near: 26, close: 5.5, far: 170, solid: true }, (g) => {
      g.ink('teak', 0x7a5a3c, { age: 0.6 }).box(0, 0.4, 0, 2.3, 0.05, 1.15, { under: true });
      for (const x of [-1, 1]) for (const z of [-0.45, 0.45]) g.box(x * 1.05, 0, z, 0.07, 0.4, 0.07); // prettier-ignore
      g.ink('plain', [0x2f7a4a, 0x2a5f9a, 0xb8384a, 0xd8a030][q], { age: 0.3 }).quad([-1.16, 0.06, 0.6], [1.16, 0.06, 0.6], [1.16, 0.45, 0.59], [-1.16, 0.45, 0.59]);
      g.push().move(0, 0.46, 0);
      spread(g, 'flowers', 2.25, 1.1, q * 7 + 3, { R: 0.2, step: 0.14, skip: 0.02 });
      g.pop();
    }, stalls.filter((s) => s[3] % 4 === q).map((s) => local(s, 0, 0, 0, s[2]))); // prettier-ignore
  // buckets before them, each with bunches of one colour
  const tones = [0xf0b428, 0xf4efe0, 0xd84a78, 0xb82440, 0xe8782a, 0x8a4aa0, 0xf0c8d0];
  const buckets = [];
  for (const s of stalls) for (let i = 0; i < 5; i++) if (noise(s[3] * 9 + i) > 0.12) buckets.push(local(s, -0.98 + i * 0.49, 0, 0.92, noise(s[3] + i) * 360, 0.95 + 0.25 * noise(s[3] * 5 + i), tones[floor(noise(s[3] * 7 + (i >> 1)) * 6.99)])); // prettier-ignore
  P.copies('buckets', { near: 32, close: 4, far: 110 }, (g) => {
    if (!g.close) {
      g.ink('plain', 0x2a5a8a, { age: 0.4 }).round([[0.13, 0], [0.18, 0.3]], 7); // prettier-ignore
      for (let i = 0; i < 4; i++) { const a = i * 1.57, x = 0.15 * sin(a), z = 0.15 * cos(a); g.ink('plain', COPY).ball(x, 0.55, z, 0.12, 0.07, 0.12, 5); } // prettier-ignore
      return;
    }
    g.ink('plain', 0x2a5a8a, { age: 0.4 }).round([[0.13, 0], [0.17, 0.3], [0.18, 0.3], [0.165, 0.26]], g.close ? 14 : 8); // prettier-ignore
    for (let i = 0; i < 4; i++) g.at(0.075 * sin(i * 1.57), 0.12, 0.075 * cos(i * 1.57), i * 90, 1, (g) => bunch(g.tilt(13), COPY));
  }, buckets); // prettier-ignore
  // a pole over each table with strings for sale, the tarpaulin and what holds it
  P.copies('strings', { near: 45, close: 4, far: 130 }, (g) => {
    for (const x of [-1.2, 1.2]) g.ink('metal', 0x8a8e90, { age: 0.5 }).box(x, 0, 0.42, 0.04, 2.02, 0.04);
    g.tube([[-1.25, 2, 0.42, 0.018], [1.25, 2, 0.42, 0.018]], 6); // prettier-ignore
    const n = 15;
    for (let i = 0; i < n; i++) g.at(-1.08 + (2.16 * i) / (n - 1), 1.98, 0.42, 0, 1, (g) => string(g, 0.42 + 0.2 * noise(i + 4), i % 5 === 0 ? [GOLD, DEEP] : i % 3 ? [WHITE] : [WHITE, WHITE, GOLD])); // prettier-ignore
  }, stalls.filter((s) => s[3] % 3 !== 1).map((s) => local(s, 0, 0, 0, s[2]))); // prettier-ignore
  const roofs = [0x2f6aa0, 0x2f7a4a, 0xc84a3a, 0xd8a83a, 0x2f6aa0];
  P.copies('tarpaulins', { near: 90, far: 260, solid: true }, (g) => {
    g.ink('cloth', COPY, { age: 0.45 });
    g.sheet((u, v) => [(u - 0.5) * 2.85, 2.5 + 0.32 * v - 0.11 * sin(u * PI) * sin(v * PI), 1.35 - 2.4 * v], g.fine ? 8 : 2, g.fine ? 6 : 2, { thick: 0.012 }); // prettier-ignore
    g.ink('metal', 0x8a8e90, { age: 0.6 });
    for (const x of [-1.38, 1.38]) g.box(x, 0, -1, 0.045, 2.8, 0.045);
  }, stalls.map((s) => [...local(s, 0, 0, 0), s[2], 1, roofs[s[3] % 5]])); // prettier-ignore
  // sacks of marigolds behind, some before
  const sacks = [];
  for (const s of stalls) for (let i = 0; i < 3; i++) if (noise(s[3] * 4 + i) > 0.35) sacks.push(local(s, -0.8 + i * 0.8, 0, -1.15 - 0.2 * noise(i + s[3]), noise(i + s[3]) * 360, 0.85 + 0.35 * noise(s[3] + 3 * i), [0xf0a01c, 0xe4700e, 0xf4c838][floor(noise(s[3] * 3 + i) * 2.99)])); // prettier-ignore
  P.copies('sacks', { near: 35, close: 4.5, far: 120 }, (g) => {
    if (!g.close) {
      g.ink('plain', COPY).ball(0, 0.32, 0, 0.33, 0.35, 0.33, 7);
      return void g.ink('plain', 0xd8d4c4, { age: 0.3 }).round([[0.27, 0], [0.33, 0.12], [0.34, 0.3]], 7); // prettier-ignore
    }
    const n = 60;
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n, a = i * 2.4, r = Math.sqrt(1 - y * y); g.ink('plain', COPY).ball(0.3 * r * sin(a), 0.1 + 0.56 * y, 0.3 * r * cos(a), g.close ? 0.052 : 0.09, g.close ? 0.045 : 0.08, g.close ? 0.052 : 0.09, 6); } // prettier-ignore
    g.ink('plain', 0xd8d4c4, { age: 0.3 }).round([[0.27, 0], [0.33, 0.12], [0.33, 0.3], [0.345, 0.31], [0.31, 0.3]], 12); // prettier-ignore
  }, sacks); // prettier-ignore
  P.copies('crates', { near: 35, far: 110, solid: true }, (g) => crates(g, 3, 5), [on(1, 3.8), on(LONG - 1, -4), on(24, -4.6)].map(([x, z], i) => [x, 0, z, 20 * i])); // prettier-ignore

  // ---- hers: a low table, a needle's worth of light, a stand with the best of the night on it ----
  const [mx, mz] = on(MINE, OFF + 0.35),
    turn = TURN - 90;
  P.part('hers', { near: 60, close: 12, far: 200 }, (g) =>
    g.at(mx, 0, mz, turn, 1, (g) => {
      g.ink('teak', 0x6e4c30, { age: 0.5 }).box(0.55, 0.5, 0, 1.5, 0.05, 0.9, { under: true });
      for (const x of [-0.12, 1.22]) for (const z of [-0.36, 0.36]) g.box(x, 0, z, 0.06, 0.5, 0.06); // prettier-ignore
      // trays: jasmine buds, roses, finished strings
      for (const [x, z, c, n] of [
        [0.15, 0.1, WHITE, 60],
        [0.62, -0.14, 0xb8203a, 24],
        [0.66, 0.24, GOLD, 30],
      ]) {
        // prettier-ignore
        g.ink('bamboo').push().move(...[x, 0.55, z]).round([[0.2, 0], [0.23, 0.05], [0.215, 0.05], [0.19, 0.012], [0, 0.012]], 18).pop(); // prettier-ignore
        if (g.fine) for (let i = 0; i < n; i++) { const r = 0.18 * Math.sqrt(i / n), a = i * 2.4; g.ink('plain', c).ball(x + r * sin(a), 0.585 + 0.02 * (1 - r / 0.18), z + r * cos(a), n > 40 ? 0.014 : 0.026, n > 40 ? 0.012 : 0.022, n > 40 ? 0.02 : 0.026, 5); } // prettier-ignore
      }
      // the stand
      g.ink('teak', 0x5a3a24, { age: 0.4 })
        .box(-0.85, 0, -0.1, 0.42, 0.04, 0.42)
        .box(-0.85, 0, -0.1, 0.06, 1.72, 0.06)
        .box(-0.85, 1.66, -0.1, 0.95, 0.05, 0.05);
      for (let i = 0; i < 7; i++) g.at(-1.27 + i * 0.14, 1.66, -0.07, 0, 1, (g) => string(g, 0.5 + 0.12 * (i % 3), i === 3 ? [WHITE, WHITE, 0xf0c8d0] : [WHITE], i === 3 ? 0.035 : 0.024)); // prettier-ignore
      stool(g.push().move(0.55, 0, -0.85), 0x3a7a5a);
      g.pop();
    }),
  );
  P.part('her roof', { near: 90, far: 260, solid: false }, (g) => g.at(mx, 0, mz, turn, 1, (g) => { g.ink('cloth', 0x3a7a5a, { age: 0.4 }).sheet((u, v) => [(u - 0.5) * 4, 2.75 + 0.3 * v - 0.12 * sin(u * PI) * sin(v * PI), 1.2 - 2.6 * v], 10, 7, { thick: 0.012 }); g.ink('metal', 0x8a8e90).box(-1.95, 0, -1.3, 0.045, 3, 0.045).box(1.95, 0, -1.3, 0.045, 3, 0.045); })); // prettier-ignore

  // ---- light: bulbs under every roof, a line of them down the middle ----
  const bulbs = [];
  for (const s of stalls) bulbs.push(local(s, 0.5, 2.36, 0.75));
  for (let s = 2; s < LONG; s += 3.4) bulbs.push([...((p) => [p[0], 3.25 - 0.12 * noise(s), p[1]])(on(s, 0))]);
  bulbs.push([mx + 0.1, 2.35, mz]);
  P.copies('bulbs', { near: 60, far: 260 }, (g) => { g.ink('plain', 0x1a1a1a).tube([[0, 0.05, 0, 0.012], [0, 0.4, 0, 0.004]], 4); g.ink('lamp', 0xffe2b0).ball(0, 0, 0, 0.05, 0.065, 0.05, 9); }, bulbs); // prettier-ignore
  stalls.forEach(
    (s, i) => i % 2 === 0 && P.lamp(...((p) => [p[0], 2.2, p[2]])(local(s, 0.5, 0, 0.75)), 0.75, 0xffd8a0, { spark: false }),
  );
  P.lamp(mx, 2.2, mz, 1, 0xffd8a0, { spark: false });

  // ---- who sells, who buys ----
  P.seat(stalls.filter((s) => s[3] % 5 !== 2).map((s) => local(s, 0.2 - 0.6 * noise(s[3]), 0.46, -0.92, s[2])));
  for (let s = 6, i = 0; s < LONG; s += 8.5, i++) if (Math.abs(s - MINE) > 4) P.crowd(...on(s, 0.5 - noise(i + 3)), 2, 0.7);
  P.part('name', { near: 90, far: 300 }, (g) => {
    const [x, z] = on(LONG + 0.5, 0);
    g.at(x, 0, z, TURN, 1, (g) => {
      g.ink('metal', 0x5a6266, { age: 0.5 }).both((g) => g.box(3.9, 0, 0, 0.14, 4.5, 0.14));
      for (const k of [0, 180]) g.at(0, 3.75, 0, k, 1, (g) => P.sign(g.move(0, 0, 0.06), ['ปากคลองตลาด ตลาดดอกไม้', 'PAK KHLONG FLOWER MARKET · NEVER CLOSED'], 7.6, 1, { back: 0x1f5a3a, ink: 0xf6efd8, night: 0.6, thick: 0.06 })); // prettier-ignore
    });
  });
  P.sound('flower market', 0, 1.5, 0, { r: 45, gain: 0.8 });
  const [px, pz] = on(MINE, 0.4);
  P.point({ id: 'malai', name: 'The garland stringer', local: 'ร้านป้ามาลัย', x: px, z: pz, r: 4, kind: 'food', about: 'A garland takes an hour to string, a day to wilt.' }); // prettier-ignore
}
