// The evening market in Soi Romanee: stands along the walls from half past four until ten, sellers behind them, people who stroll and look.
// On Sundays, while Thalang Road is closed to cars, the sellers have moved out there (js/th/thalang-market) and the lane is left to those who walk.
import * as closed from '../../traffic/closed.js';
const { sin, cos, PI, floor } = Math;
const any = (n, k) => { const x = sin(n * 71.3 + k * 39.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
export const HOURS = [16.5, 22];
// the walls of the lane, x for a given z
const WEST = [[-106, -4.2], [-94, -4.2], [-73, -4.9], [-52, -5.9], [-34.5, -6.6], [-18, -7.4], [-14, -7.2]], EAST = [[-106, 4.2], [-91, 3.7], [-77, 3.4], [-62, 3.5], [-59, 1.6], [-29, -0.6], [-26, -0.9]]; // prettier-ignore
const wall = (L, z) => { let i = 1; while (i < L.length - 1 && L[i][0] < z) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); }; // prettier-ignore
export const west = (z) => wall(WEST, z), east = (z) => wall(EAST, z); // prettier-ignore
const KINDS = ['grill', 'sweets', 'shirts', 'fruit', 'lamps', 'beads', 'ice', 'toys'];
const CLOTH = [0xb8322a, 0x2a6a8a, 0xe0a030, 0x3a8a5a, 0x8a3a7a, 0xe8dcc0, 0xd86a3a, 0x3a4a8a];
/** [z, side] of every stand; the lane is broad enough for two rows only north of the bend */
const STANDS = [
  ...[-19, -22.2, -25.4, -36.5, -39.7, -42.9, -46.1, -49.3, -55, -58.2, -61.4, -67.5, -70.7, -76.5, -79.7, -87, -90.2, -93.4, -96.6].map((z) => [z, 1]),
  ...[-78.6, -88.4, -91.6, -94.8, -98].map((z) => [z, -1]),
]; // prettier-ignore
export const stands = (y) =>
  STANDS.map(([z, side], i) => {
    const x = side > 0 ? wall(WEST, z) + 1.3 : wall(EAST, z) - 1.3;
    return { x, z, y: y(x, z) + 0.06, turn: side * 90, side, i, kind: KINDS[(i * 5 + (side < 0 ? 3 : 0)) % KINDS.length] };
  });
// what lies on the table, w wide, its top at 0
const GOODS = {
  grill(g, w, s) {
    // skewers over a long tray of coals
    g.ink('steel', 0x6a6a6a, { age: 0.5 }).box(0.25, 0, 0, w * 0.62, 0.14, 0.34).ink('lamp', 0xff5a1a, { glow: 0.3 }).flat([[0.25 - w * 0.29, -0.13], [0.25 + w * 0.29, -0.13], [0.25 + w * 0.29, 0.13], [0.25 - w * 0.29, 0.13]], 0.145); // prettier-ignore
    for (let i = 0; i < 9; i++) g.ink('plain', [0xa85a2a, 0xc87a3a, 0x8a4a22][(i + s) % 3]).box(0.25 + (i / 8 - 0.5) * w * 0.54, 0.17, 0.02, 0.045, 0.035, 0.3); // prettier-ignore
    g.ink('leaf', 0x4a7a30)
      .box(-w * 0.34, 0, 0, 0.4, 0.03, 0.5)
      .ink('plain', 0xb8642a)
      .box(-w * 0.34, 0.03, 0, 0.3, 0.07, 0.38);
  },
  sweets(g, w, s) {
    for (let i = 0; i < 4; i++) for (const z of [-0.2, 0.2]) { const x = ((i + 0.5) / 4 - 0.5) * (w - 0.1), c = [0xf0a0b0, 0x8ac06a, 0xf4e8c8, 0xe8b030, 0x9a5a8a, 0xf0d0a0, 0x5aa0a0][(i * 2 + (z > 0) + s) % 7]; g.ink('leaf', 0x3a6a2a).box(x, 0, z, 0.4, 0.02, 0.34).ink('plain', c, { glow: 0.6 }).box(x, 0.02, z, 0.32, 0.07, 0.26); } // prettier-ignore
  },
  shirts(g, w, s) {
    g.ink('steel', 0x8a8a8a).box(0, 1.02, -0.36, w, 0.03, 0.03, { under: true });
    for (let i = 0; i < 6; i++) { const x = ((i + 0.5) / 6 - 0.5) * w; g.ink('cloth', CLOTH[(i * 3 + s) % 8], { p: 0.1 }).quad([x - 0.14, 0.32, -0.34], [x + 0.14, 0.32, -0.34], [x + 0.15, 0.98, -0.35], [x - 0.15, 0.98, -0.35]); } // prettier-ignore
    for (let i = 0; i < 5; i++) g.ink('cloth', CLOTH[(i * 5 + s) % 8]).box(((i + 0.5) / 5 - 0.5) * w, 0, 0.12, w / 5.6, 0.06 + 0.05 * ((i + s) % 3), 0.44); // prettier-ignore
  },
  fruit(g, w, s) {
    for (let i = 0; i < 4; i++) { const x = ((i + 0.5) / 4 - 0.5) * w; g.ink('bamboo').box(x, 0, 0.02, 0.42, 0.07, 0.62); for (const [a, b, c] of [[-0.1, 0, -0.16], [0.1, 0, -0.14], [-0.09, 0, 0.12], [0.1, 0, 0.14], [0, 0.1, 0]]) g.ink('plain', [0xe8a020, 0xd84a2a, 0x8ab040, 0xe8d050, 0xa03a5a][(i + s) % 5]).ball(x + a, 0.13 + b, c, 0.1, 0.085, 0.1, 6); } // prettier-ignore
  },
  lamps(g, w, s) {
    // paper lanterns for sale, all of them lit
    for (let i = 0; i < 5; i++) { const x = ((i + 0.5) / 5 - 0.5) * w; g.at(x, 0, 0.1 * (i % 2), 0, 1, (g) => g.ink('lamp', [0xf0503a, 0xf0b040, 0xf090a0, 0x70c0b0, 0xf0e0b0][(i + s) % 5], { glow: 0.3 }).round([[0.06, 0], [0.15, 0.09], [0.15, 0.2], [0.06, 0.29]], 8)); g.ink('lamp', [0xf0b040, 0xf0503a, 0xf0e0b0][(i + s) % 3], { glow: 0.3 }).ball(x, 0.75 + 0.12 * (i % 2), -0.1, 0.13, 0.16, 0.13, 8); } // prettier-ignore
  },
  beads(g, w, s) {
    g.ink('cloth', 0x2a2030).box(0, 0, 0, w - 0.1, 0.03, 0.8);
    for (let i = 0; i < 9; i++) g.ink('glaze', CLOTH[(i + s) % 8], { glow: 0.5 }).ball(((i + 0.5) / 9 - 0.5) * (w - 0.2), 0.06, 0.2 - 0.18 * (i % 3), 0.05, 0.04, 0.05, 5); // prettier-ignore
    for (const x of [-0.5, 0, 0.5])
      g.ink('teak', 0x4a3020).box(x, 0.03, -0.3, 0.2, 0.34, 0.05).ink('gold').box(x, 0.12, -0.27, 0.12, 0.2, 0.01);
  },
  ice(g, w, s) {
    g.ink('steel', 0xb8bcc0).box(-0.4, 0, 0, 0.7, 0.34, 0.6).ink('plain', 0xeef6fa, { glow: 0.8 }).ball(-0.4, 0.36, 0, 0.26, 0.14, 0.22, 8); // prettier-ignore
    for (let i = 0; i < 5; i++) g.at(0.15 + i * 0.17, 0, 0.1 * (i % 2), 0, 1, (g) => g.ink('glaze', [0xe03040, 0x40b050, 0xf0c030, 0x5060d0, 0xf080b0][(i + s) % 5], { glow: 0.7 }).round([[0.05, 0], [0.05, 0.2], [0.02, 0.27], [0.02, 0.32]], 6)); // prettier-ignore
  },
  toys(g, w, s) {
    for (let i = 0; i < 6; i++) { const x = ((i + 0.5) / 6 - 0.5) * w, c = CLOTH[(i * 3 + s) % 8]; g.ink('paint', c, { age: 0.1 }).box(x, 0.05, 0.05 - 0.2 * (i % 2), 0.2, 0.09, 0.11).box(x + 0.02, 0.14, 0.05 - 0.2 * (i % 2), 0.1, 0.07, 0.1).ink('plain', 0x2a2420).box(x, 0, 0.05 - 0.2 * (i % 2), 0.17, 0.06, 0.13); } // prettier-ignore
    // windmills of paper on sticks
    for (let i = 0; i < 4; i++) { const x = ((i + 0.5) / 4 - 0.5) * w, h = 0.5 + 0.14 * (i % 2); g.ink('bamboo').box(x, 0, -0.38, 0.015, h, 0.015); for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + i, b = a + 0.7; g.ink('paint', CLOTH[(i + k + s) % 8], { glow: 0.6 }).tri([x, h, -0.36], [x + 0.15 * cos(a), h + 0.15 * sin(a), -0.36], [x + 0.13 * cos(b), h + 0.13 * sin(b), -0.34]); } } // prettier-ignore
  },
};
/** a stand, its table 1.9 m wide, the buyers at +z */
function stand(g, { kind, i }) {
  const w = 1.9, c = CLOTH[(i * 3) % 8], d = CLOTH[(i * 3 + 5) % 8], h = 2.25 + 0.12 * any(i, 1); // prettier-ignore
  // a cloth down to the ground round the table
  g.ink('cloth', d, { age: 0.25, p: 0.05 }).box(0, 0.04, 0, w, 0.74, 0.86, { no: 'Y' }).ink('teak', 0x7a5a3c).box(0, 0.78, 0, w + 0.06, 0.03, 0.92, { under: true }); // prettier-ignore
  g.at(0, 0.81, 0, 0, 1, (g) => GOODS[kind](g, w, i));
  // four poles, a roof of cloth with a fringe, bulbs along its edge
  g.ink('steel', 0xa8a8a4);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(a * (w / 2 + 0.1), 0, b * 0.72, 0.035, h, 0.035, { no: 'yY' }); // prettier-ignore
  const x = w / 2 + 0.2, z = 0.86, Q = [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]], top = [0, h + 0.42, 0]; // prettier-ignore
  g.ink('cloth', c, { glow: 0.5 });
  for (let k = 0; k < 4; k++) {
    const a = Q[k], b = Q[(k + 1) % 4], low = (p) => [p[0], p[1] - 0.2, p[2]]; // prettier-ignore
    g.tri(a, b, top).tri(b, a, top).ink('cloth', k % 2 ? c : 0xf0e8d8, { glow: 0.5 }).quad(low(a), low(b), b, a).quad(low(b), low(a), a, b).ink('cloth', c, { glow: 0.5 }); // prettier-ignore
  }
  g.ink('lamp', 0xffd490, { glow: 0.5 });
  for (let k = 0; k < 5; k++)
    g.ball((k / 4 - 0.5) * (w + 0.1), h - 0.28 - 0.05 * sin((k / 4) * PI), 0.78, 0.045, 0.055, 0.045, 5);
  g.ball(0, h - 0.4, 0, 0.07, 0.08, 0.07, 10);
}
export function market(P) {
  const S = stands(P.ground);
  const mine = [...HOURS]; // of the sellers: the kit looks at it in every picture
  let hour = 0;
  P.tick((dt, eye, time, h) => {
    hour = h;
    mine[1] = closed.open('thalang') ? HOURS[1] : HOURS[0]; // from half past four to half past four: nobody
  });
  const open = () => hour >= mine[0] && hour < mine[1];
  // the stands lie under the ground until the evening comes
  [S.filter((s) => s.z > -60), S.filter((s) => s.z <= -60)].forEach((some, k) => {
    const z = k ? -80 : -38, y = P.ground(-2, z); // prettier-ignore
    P.moves('market ' + (k + 1), { at: [-2, y, z], far: 120, cast: false }, (g) => some.forEach((s) => g.at(s.x + 2, s.y - y, s.z - z, s.turn, 1, (g) => stand(g, s))), (o) => {
      o.position.set(-2, open() ? y : y - 60, z);
    }); // prettier-ignore
  });
  // a seller behind every stand, to and fro behind the table
  for (const s of S) {
    const x = s.x - s.side * 0.8, p = (e) => [x, P.ground(x, s.z + e) + 0.06, s.z + e]; // prettier-ignore
    P.file(p(-0.6), p(0.6), 1, { hours: mine, pace: 0.07 + 0.05 * any(s.i, 4), at: any(s.i, 5) });
  }
  // light on the wares, soft enough not to be missed when the stands are gone
  for (const s of S) if (s.i % 2 === 0) P.lamp(s.x, s.y + 1.85, s.z, 0.3, 0xffd8a0, { spark: false, r: 5 });
  // guests, alone or two side by side, each with a stretch of the lane, a line and a pace of their own
  const mid = (z) =>
    z < -60 ? (wall(WEST, z) + wall(EAST, z)) / 2 + (z > -86 ? 0.1 : 0) : (wall(WEST, z) + 2 + wall(EAST, z)) / 2;
  for (let i = 0; i < 22; i++) {
    const from = -16 - 78 * any(i, 11), long = 16 + 24 * any(i, 12), to = from - long < -103 ? from + long : from - long, off = (any(i, 13) - 0.5) * 1.7; // prettier-ignore
    const o = { hours: HOURS, pace: 0.42 + 0.3 * any(i, 14), at: any(i, 15) };
    for (const e of i % 3 ? [-0.3, 0.3] : [0]) {
      const p = (z) => { const x = mid(z) + off * (z > -58 ? 0.6 : 1) + e; return [x, P.ground(x, z) + 0.06, z]; }; // prettier-ignore
      P.file(p(from), p(Math.min(-15, to)), 1, o);
    }
  }
}
