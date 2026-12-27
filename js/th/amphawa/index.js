// The evening market of Amphawa (Samut Songkhram): wooden houses in two rows along a canal, kitchens in boats, supper on the steps by the water, a
// footbridge with lamps, and boats that take guests to the fireflies. These live in js/th/animals: they look for the trees nearest to the water, so the
// trees planted here at the lower end of the canal are theirs. Line and width of the canal, the bridge and the lanes: the open map (OpenStreetMap,
// Overture). Houses, wares and signs are made up. In truth the market is held from Friday to Sunday; here every evening is one of these.
import { dice } from '../kit/ruins.js';
import { COPY, M } from '../kit/mats.js';
import { clock } from '../../play/online/clock.js';
import { bulb, hanging, spread, stool, table, CLOTHS, PLASTIC } from '../market/stalls.js';
import { COLOUR, THEMES } from '../market/goods.js';
import { BENCHES, cargo, ferry, hull, SEAT, SEAT_Y } from '../market/boats.js';
import { water, wakes } from '../floating-market/water.js';
export { place } from './place.js';
const { floor, min, max, sin, cos, PI, hypot } = Math;
const WATER = -0.7,
  QUAY = 0.16,
  WALK = 3.3, // width of the way between the water and the houses
  A = -86,
  B = 98,
  END = 132,
  DEG = 180 / PI,
  UNIT = 4.3;
export const OPEN = [14.5, 22];
const share = (z, a, b) => min(1, max(0, (z - a) / (b - a)));
/** where the water ends on either side */
export const edge = (side, z) => (side < 0 ? -4.9 - 3.5 * share(z, -50, 80) - 2 * share(z, 84, END) : 11 - 7.5 * share(z, -38, 84) + 5.6 * share(z, 84, END)); // prettier-ignore
// draws in the frame of the quay: z = 0 at the edge of the water, +z over the water, x along it
const quay = (g, side, z, f) => g.at(edge(side, z), 0, z, side < 0 ? 90 : -90, 1, f);
/** the same for a thing: [x, y, z, turn] */
const by = (side, z, lx, y, lz, turn = 0) => [edge(side, z) + side * -lz, y, z - side * -lx, (side < 0 ? 90 : -90) + turn];
const LANES = [[-1, -4, 3.2], [-1, 52, 55.5], [1, -3, 3.2], [1, 58.5, 63], [1, -48, -44], [-1, -45, -41]]; // prettier-ignore
const STEPS = [[-1, -15, 8], [1, -16, 8], [-1, 16, 8], [1, 18, 8], [-1, 42, 6], [1, 44, 6], [-1, -58, 6], [1, -62, 6]]; // where one sits by the water: side, middle, length // prettier-ignore
const HOUSES = [];
for (const side of [-1, 1]) {
  const r = dice(side + 23);
  let n = side < 0 ? 0 : 60;
  for (let z = A; z + UNIT <= B;) {
    const w = UNIT * (0.94 + 0.14 * r()), lane = LANES.find(([s, a, b]) => s === side && z + w > a && z < b); // prettier-ignore
    if (lane) {
      z = lane[2];
      continue;
    }
    HOUSES.push({ side, z: z + w / 2, w: w - 0.02, seed: n++, q: r(), sells: floor(r() * 7), tall: r() < 0.82 });
    z += w;
  }
}
const WARES = [['sweets', 1], ['gifts', 2], ['food', 1], ['snacks', 2], ['cloth', 1], ['fruit', 1], ['dried', 1]]; // prettier-ignore
const tint = (i) => COLOUR(THEMES[WARES[i][0]][0]);
const SIGNS = [
  ['ขนมไทยแม่กลอง', 'SWEETS'],
  ['ของที่ระลึก', 'SOUVENIRS'],
  ['ปลาทูทอด ข้าวสวย', 'FRIED MACKEREL'],
  ['กาแฟโบราณ', 'OLD-STYLE COFFEE'],
  ['เสื้อยืดอัมพวา', 'T-SHIRTS'],
  ['น้ำตาลมะพร้าว', 'PALM SUGAR'],
  ['ของแห้ง', 'DRIED FISH'],
];
const HULLS = [0x7a5236, 0x8a6a48, 0x5a4030, 0x2a708a, 0x9a3c2c];

// water on the boards: darker where it has soaked in, shining under the lamps where it still stands
const WET = `
  if (id == ${M.teak} && vX.x > .01 && up > .7) {
    float w = ns(vL.xz * .061).g * .6 + ns(vL.xz * .23).r * .4 + (vX.x - .75) * .55, soak = smoothstep(.40, .56, w), film = smoothstep(.50, .60, w);
    alb *= mix(1., .48, soak);
    ro = mix(ro, .13, film);
    slope *= 1. - .7 * film;
  }`;

export function build(P) {
  P.skin({ ...water, main: water.main.replace('WATER', M.water) + WET });
  P.still(-11, A - 4, 11.4, END + 2, WATER);
  P.part('water', { near: 400, close: 0, solid: false }, (g) => {
    g.ink('water', 0x4c5538);
    const L = [];
    for (let z = A - 4; z < END + 2; z += 14) L.push(min(z, END + 2));
    L.push(END + 2);
    for (let i = 1; i < L.length; i++) g.flat([[edge(-1, L[i - 1]) - 0.3, L[i - 1]], [edge(1, L[i - 1]) + 0.3, L[i - 1]], [edge(1, L[i]) + 0.3, L[i]], [edge(-1, L[i]) - 0.3, L[i]]], WATER); // prettier-ignore
  });
  // ---- the ways beside the water ----
  P.part('quays', { near: 150, close: 0 }, (g) => {
    const L = 6;
    for (const side of [-1, 1])
      for (let z = A - 2; z < END - 2; z += L)
        quay(g, side, z + L / 2, (g) => {
          const late = z > B; // below the last house only a narrow way of planks
          const wide = late ? 1.7 : WALK + 0.5;
          g.ink('concrete', 0x8e8878, { age: 0.75 }).box(0, -2.7, -wide / 2, L + 0.12, 2.7 + QUAY, wide);
          if (!g.fine) return;
          g.ink('teak', 0x5a4430, { age: 0.9 }).box(0, -0.12, 0.05, L, 0.2, 0.1, { under: true });
          for (const x of [-1.5, 1.5]) g.box(x, -2.6, 0.12, 0.13, 3.0, 0.13);
          if (late) return;
          // p: 1 marks the boards next to the water, wet here and there from boats and feet (see WET)
          for (let i = 0; i < 9; i++) g.ink('teak', 0x8a7052, { q: 1, p: 1 - i / 8, age: 0.7 }).box(0, QUAY, -0.35 - i * 0.37, L, 0.03, 0.34, { no: 'y' }); // prettier-ignore
        });
    // steps into the water, broad enough to sit on them for supper
    for (const [side, z, l] of STEPS)
      quay(g, side, z, (g) => {
        g.ink('concrete', 0xa09a8c, { age: 0.75 });
        for (let i = 0; i < 4; i++) g.box(0, -2.6, 0.24 + i * 0.44, l, 2.6 + QUAY - 0.24 * (i + 1), 0.46);
      });
  });
  // ---- the houses, some twenty metres to a part ----
  for (const side of [-1, 1])
    for (let k = 0; k < 8; k++) {
      const mine = HOUSES.filter((s) => s.side === side && floor((s.z - A) / 23.1) === k);
      if (mine.length) P.part('houses ' + side + ' ' + k, { near: 90, close: 9 }, function* (g) { for (const s of mine) { quay(g, side, s.z, (g) => house(P, g, s)); yield; } }); // prettier-ignore
    }
  WARES.forEach(([theme, seed], i) => {
    const rows = HOUSES.filter((s) => s.sells === i && s.q > 0.12).map((s) => by(s.side, s.z, -0.5, QUAY + 0.82, -WALK - 0.1));
    P.copies('wares ' + theme, { near: 15, far: 15, close: 3.5 }, (g) => g.fine && spread(g, theme, 2.3, 0.9, seed, { tags: P, step: 0.07 }), rows); // prettier-ignore
  });
  bridge(P);
  lights(P);
  boats(P);
  life(P);
}

// one house of a row: the front stands WALK behind the water, its lower roof reaches out over the way
function house(P, g, s) {
  const { w, seed, q, tall } = s, r = dice(seed * 11 + 5), f = -WALK - 0.55, d = 6.4, b = f - d; // prettier-ignore
  const wood = [0x6e4e36, 0x7a5c42, 0x5c4434, 0x80705c, 0x6a5a4c][seed % 5], up = tall ? 5.75 : 3.5, dark = [0x2e5a4c, 0x3a5a78, 0x7a3a2a, 0x5a4a34][seed % 4]; // prettier-ignore
  const tin = (age) => g.ink('iron', q < 0.3 ? 0x9a5a44 : undefined, { age });
  // roof over the way, on posts at the water
  tin(0.55 + 0.35 * r());
  g.push().solid(false).quad([-w / 2, 2.62, -0.28], [w / 2, 2.62, -0.28], [w / 2, 3.28, f], [-w / 2, 3.28, f], { E: false }).pop();
  // walls
  g.ink('teak', wood, { q: 0.4, age: 0.65 });
  g.box(-w / 2 + 0.05, QUAY, (f + b) / 2, 0.09, up - QUAY, d).box(w / 2 - 0.05, QUAY, (f + b) / 2, 0.09, up - QUAY, d).box(0, QUAY, b, w, up, 0.09);
  if (tall) g.box(0, 3.06, f, w, up - 3.06, 0.09);
  // the roof: ridge along the canal
  const y = up + 1.35, m = (f + b) / 2; // prettier-ignore
  tin(0.5 + 0.4 * r()).quad([-w / 2, up - 0.22, f + 0.65], [w / 2, up - 0.22, f + 0.65], [w / 2, y, m], [-w / 2, y, m]).quad([w / 2, up - 0.22, b - 0.6], [-w / 2, up - 0.22, b - 0.6], [-w / 2, y, m], [w / 2, y, m]); // prettier-ignore
  g.ink('teak', wood, { q: 0.4, age: 0.7 });
  for (const e of [-1, 1]) g.tri(...(e < 0 ? [[-w / 2 + 0.02, up - 0.1, b], [-w / 2 + 0.02, up - 0.1, f], [-w / 2 + 0.02, y - 0.05, m]] : [[w / 2 - 0.02, up - 0.1, f], [w / 2 - 0.02, up - 0.1, b], [w / 2 - 0.02, y - 0.05, m]])); // prettier-ignore
  // light within
  const shut = q <= 0.12;
  g.push().solid(false);
  if (!g.fine) {
    if (!shut) g.ink('lamp', 0xffb866, { p: 0.35 }).quad([-w / 2 + 0.3, 0.5, f + 0.02], [w / 2 - 0.3, 0.5, f + 0.02], [w / 2 - 0.3, 2.5, f + 0.02], [-w / 2 + 0.3, 2.5, f + 0.02]); // prettier-ignore
    g.pop();
    return g.ink('plain', tint(s.sells)).box(-0.5, 0.6, -WALK - 0.1, 2.2, 0.5, 0.8);
  }
  // upstairs: windows with shutters, behind some of them somebody is at home
  if (tall)
    for (const x of w > 4.25 ? [-1.35, 0, 1.35] : [-1, 1]) {
      const lit = r() < 0.45, open = lit || r() < 0.4; // prettier-ignore
      g.ink('teak', 0x3a2c22, { q: 1 }).box(x, 3.72, f + 0.055, 0.96, 1.3, 0.03);
      if (open) {
        g.ink(lit ? 'lamp' : 'plain', lit ? 0xffc27a : 0x14100c, lit ? { p: 0.3 } : {}).quad([x - 0.4, 3.8, f + 0.08], [x + 0.4, 3.8, f + 0.08], [x + 0.4, 4.94, f + 0.08], [x - 0.4, 4.94, f + 0.08]); // prettier-ignore
        for (const e of [-1, 1]) g.at(x + e * 0.42, 3.78, f + 0.09, e * -62, 1, (g) => shutter(g, e * 0.2, 0.4, 1.18, dark));
        g.ink('teak', 0x3a2c22, { q: 1 }).box(x, 3.8, f + 0.09, 0.025, 1.14, 0.02);
      } else for (const e of [-1, 1]) g.at(x, 3.78, f + 0.09, 0, 1, (g) => shutter(g, e * 0.205, 0.4, 1.18, dark));
    }
  g.pop();
  // posts at the water and what they carry
  g.ink('teak', wood, { age: 0.75 }).box(-w / 2, QUAY, -0.4, 0.13, 2.5, 0.13, { no: 'Y' });
  g.beam([-w / 2, 2.58, -0.4], [w / 2, 2.58, -0.4], 0.09, 0.13).beam([-w / 2, 2.6, -0.4], [-w / 2, 3.2, f], 0.08, 0.1);
  g.box(0, 2.72, f, w, 0.36, 0.1);
  // boards of the doors, folded to both sides or closed
  if (shut) {
    for (let i = 0; i < 8; i++) g.ink('teak', dark, { q: 1, age: 0.5 }).box(-w / 2 + ((i + 0.5) * w) / 8, QUAY, f, w / 8 - 0.02, 2.56, 0.05 + 0.02 * (i & 1)); // prettier-ignore
    return;
  }
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) g.ink('teak', dark, { q: 1, age: 0.5 }).box(e * (w / 2 - 0.12 - i * 0.07), QUAY, f + 0.2, 0.05, 2.5, 0.46); // prettier-ignore
  // the room: floor, back wall in warm light, shelves
  const back = f - 2.9;
  g.ink('teak', 0x8a6a4a, { q: 1, age: 0.5 }).box(0, QUAY, f - 1.45, w - 0.1, 0.05, 2.9, { no: 'y' });
  g.ink('teak', 0xa8845c, { q: 0.5, age: 0.3 }).box(0, QUAY, back, w - 0.1, 2.85, 0.06);
  g.solid(false).ink('lamp', 0xffe2b0).box(0, 2.78, f - 1.3, 0.9, 0.05, 0.05, { under: true });
  g.solid(true);
  for (let k = 0; k < 3; k++) {
    const h = 0.75 + k * 0.6;
    g.ink('teak', 0x7a5a3c, { age: 0.4 }).box(0, h, back + 0.24, w - 0.5, 0.03, 0.36, { under: true });
    for (let i = 0; i < 10; i++) { const t = 0.12 + 0.26 * r(); g.ink('plain', [0xd84a3a, 0xe8b838, 0x2a7a9a, 0xe8e2d4, 0x7a5a3a, 0x3a8a5a, 0xd8a08a, 0x8a5a30][floor(r() * 8)]).box((i - 4.5) * ((w - 0.8) / 10), h + 0.03, back + 0.23, 0.12 + 0.14 * r(), t, 0.18, { top: 0.6 + 0.4 * r() }); } // prettier-ignore
  }
  g.at(-0.5, QUAY, -WALK - 0.1, 0, 1, (g) => table(g, 2.4, 0.95, 0.8, { colour: wood, skirt: CLOTHS[(seed * 7) % 10] }));
  if (!g.close) g.ink('plain', tint(s.sells)).box(-0.5, 0.965, -WALK - 0.1, 2.2, 0.06, 0.8);
  g.at(1.45, QUAY, -WALK - 0.3, seed * 40, 1, (g) => stool(g, PLASTIC[seed % 6]));
  g.solid(false);
  if (s.sells === 4 || s.sells === 1) g.at(0, 2.5, -WALK + 0.28, 0, 1, (g) => hanging(g, w * 0.8, s.sells === 4 ? 'shirts' : 'bags', seed));
  g.at(-0.9, 2.86, -WALK + 0.1, 0, 1, (g) => bulb(g, 0.5, [0xe8e0d0, 0x2f7a4a, 0xc8281c][seed % 3]));
  if (seed % 3 === 0) g.at(0, 2.72, -0.3, 0, 1, (g) => P.sign(g.tilt(-6), SIGNS[s.sells], 2.1, 0.46, { back: [0xf0e4c4, 0x5a2a1a, 0x1f4a40][floor(seed / 3) % 3], ink: floor(seed / 3) % 3 ? 0xffe8b8 : 0x3a2010, frame: 0x4a3020, night: 0.3 })); // prettier-ignore
  // a pot with a plant at the post
  if (seed % 2) g.at(-w / 2 + 0.36, QUAY, -0.42, 0, 1, (g) => { g.ink('glaze', [0x6a3a22, 0x2a4a6a, 0x7a6a4a][seed % 3]).round([[0.12, 0], [0.2, 0.16], [0.17, 0.3], [0.15, 0.29], [0, 0.27]], 12); for (let i = 0; i < 9; i++) g.at(0, 0.28, 0, i * 137, 1, (g) => g.tilt(18 + (i % 3) * 16).ink('leaf', i % 2 ? 0x4a7a34 : 0x5f8f3c).quad([-0.05, 0, 0], [0.05, 0, 0], [0.02, 0.42, 0.04], [-0.02, 0.42, 0.04], { E: false })); }); // prettier-ignore
}
// a leaf of a shutter, its middle at x; slats
function shutter(g, x, w, h, c) {
  g.ink('teak', c, { q: 1, age: 0.6 }).box(x, 0, 0, w, h, 0.03);
  if (g.close) for (let i = 0; i < 9; i++) g.box(x, 0.12 + i * 0.11, 0.022, w - 0.1, 0.05, 0.02, { top: [1, 0.3] });
}

// the footbridge: wood, arched, stairs along the banks, lamps on its rail
const RISE = 2.35;
function bridge(P) {
  const a = edge(-1, 0) - 0.6, b = edge(1, 0) + 0.6, l = b - a, N = 11, T = 0.3, run = N * T; // prettier-ignore
  P.part('bridge', { near: 200, close: 0 }, (g) =>
    g.at((a + b) / 2, 0, 0, 0, 1, (g) => {
      const Y = (x) => QUAY + RISE + 0.4 * (1 - (x / (l / 2)) ** 2), n = g.fine ? 36 : 6; // prettier-ignore
      for (let i = 0; i < n; i++) {
        const x = -l / 2 + ((i + 0.5) * l) / n;
        g.ink('teak', 0x8a6c4c, { q: 1, age: 0.65 }).box(x, Y(x) - 0.06, 0, l / n - 0.012, 0.06, 2.2, { under: true });
      }
      for (const s of [-1, 1]) {
        const at = (k) => -l / 2 + (k * l) / 8;
        for (let k = 0; k < 8; k++) {
          const p = at(k), q = at(k + 1); // prettier-ignore
          g.ink('teak', 0x6a4c36, { age: 0.6 }).beam([p, Y(p) - 0.2, s * 0.95], [q, Y(q) - 0.2, s * 0.95], 0.12, 0.24);
          for (const h of [0.45, 0.98]) g.beam([p, Y(p) + h, s * 1.06], [q, Y(q) + h, s * 1.06], 0.07, 0.07);
          if (g.fine) g.beam([p, Y(p) + 0.03, s * 1.06], [q, Y(q) + 0.95, s * 1.06], 0.04, 0.04).beam([p, Y(p) + 0.95, s * 1.06], [q, Y(q) + 0.03, s * 1.06], 0.04, 0.04); // prettier-ignore
        }
        for (let k = 0; k <= 8; k++) g.box(at(k), Y(at(k)) - 0.25, s * 1.06, 0.1, 1.3, 0.1);
        for (const x of [-l / 6, l / 6]) g.box(x, -2.6, s * 0.95, 0.24, Y(x) + 2.4, 0.24);
      }
      g.ink('teak', 0x6a4c36, { age: 0.6 });
      // stairs come down in line with the bridge, over the way and into the lanes behind
      for (const s of [-1, 1])
        g.at((s * l) / 2, 0, 0, s * 90, 1, (g) => {
          for (let i = 0; i < N; i++) g.box(0, max(QUAY, QUAY + RISE - ((i + 1) * RISE) / N - 0.16), (i + 0.5) * T, 2.0, 0.16 + (i === N - 1 ? 0 : 0.05), T, { under: true }); // prettier-ignore
          for (const e of [-1, 1]) {
            g.beam([e * 1.02, QUAY + RISE - 0.1, 0], [e * 1.02, QUAY, run], 0.08, 0.26);
            for (const h of [0.5, 0.95]) g.beam([e * 1.06, QUAY + RISE + h, 0], [e * 1.06, QUAY + h, run], 0.07, 0.07);
            for (let i = 0; i <= N; i += 4) g.box(e * 1.06, QUAY + RISE - (i * RISE) / N - 0.1, i * T, 0.09, 1.08, 0.09);
          }
        });
      // globes of light on the posts
      g.solid(false).ink('lamp', 0xffd9a0);
      for (const s of [-1, 1]) for (let k = 0; k <= 8; k += 2) g.ball(at8(k, l), Y(at8(k, l)) + 1.2, s * 1.06, 0.11, 0.13, 0.11, g.fine ? 12 : 5);
    }),
  );
  for (const x of [a + 2, (a + b) / 2, b - 2]) P.lamp(x, 3.9, 0, 0.3, 0xffd9a0, { spark: false });
}
const at8 = (k, l) => -l / 2 + (k * l) / 8;

// bulbs along the eaves on both sides, red lanterns between them: they stand twice in the canal
function lights(P) {
  const bulbs = [], lanterns = []; // prettier-ignore
  for (const s of HOUSES) {
    if (s.q <= 0.12) continue;
    for (let i = 0; i < 4; i++) bulbs.push(by(s.side, s.z, ((i + 0.5) / 4 - 0.5) * s.w, 2.5 - 0.09 * sin(((i + 0.5) / 4) * PI), -0.16));
    if (s.seed % 2 === 0) lanterns.push([...by(s.side, s.z, s.w / 2 - 0.2, 2.2, -0.95), 1, [0xd8281c, 0xe8922a, 0xd8281c][s.seed % 3]]);
    // a warm pool under every second bulb and a small one on the wares of each house: dark between them, dark towards the water
    if (s.seed % 2) P.lamp(...by(s.side, s.z, 0, 2.3, -2.3).slice(0, 3), 0.3, 0xffb468, { spark: false, r: 2.5 });
    P.lamp(...by(s.side, s.z, -0.5, 2.3, -WALK - 0.25).slice(0, 3), 0.1, 0xffc88a, { spark: false, r: 1.5 });
  }
  P.copies('bulbs', { near: 30, far: 420 }, (g) => { g.ink('lamp', 0xffd48a).ball(0, 0, 0, 0.05, 0.065, 0.05, g.fine ? 8 : 4); if (g.fine) g.ink('plain', 0x181818).box(0, 0.06, 0, 0.03, 0.06, 0.03); }, bulbs); // prettier-ignore
  P.copies('lanterns', { near: 30, far: 300 }, (g) => { g.ink('lamp', COPY, { p: 0.4 }).round([[0.06, -0.17], [0.17, -0.08], [0.19, 0], [0.17, 0.08], [0.06, 0.17]], g.fine ? 14 : 6); if (g.fine) g.ink('plain', 0x2a1c10).round([[0.065, 0.16], [0.065, 0.19], [0, 0.19]], 10).box(0, 0.18, 0, 0.008, 0.26, 0.008).ink('cloth', 0xd8a030).box(0, -0.4, 0, 0.03, 0.23, 0.03); }, lanterns); // prettier-ignore
}

// kitchens that lie at the steps, and the boats to the fireflies
const KINDS = [['grill', 1], ['noodles', 1], ['grill', 4], ['coconuts', 1], ['sweets', 2]]; // prettier-ignore
const FIRES = { noodles: [[-0.9, 0.68, 1, 0]], grill: [[-0.85, 0.42, 1, 1]] };
const LINE = { A: -80, B: 126, R: 2.1, T: 330 };
const mid = (z) => (edge(-1, z) + edge(1, z)) / 2;
/** where a boat is that has gone a share u of its round: [x, z, turn] */
function round(u) {
  const { A, B, R } = LINE, long = B - A, all = 2 * long + 2 * PI * R; // prettier-ignore
  const slope = (z) => ((mid(z + 2) - mid(z - 2)) / 4) * DEG;
  let d = (((u % 1) + 1) % 1) * all;
  if (d < long) return [mid(A + d) + R, A + d, slope(A + d)];
  if ((d -= long) < PI * R) return [mid(B) + R * cos(d / R), B + R * sin(d / R), -(d / R) * DEG];
  if ((d -= PI * R) < long) return [mid(B - d) - R, B - d, 180 + slope(B - d)];
  d -= long;
  return [mid(A) - R * cos(d / R), A - R * sin(d / R), 180 - (d / R) * DEG];
}
function boats(P) {
  const rows = KINDS.map(() => []), hulls = [], fires = [], cooks = [], r = dice(12); // prettier-ignore
  for (const [side, z0] of STEPS)
    for (let i = 0; i < 2; i++) {
      const z = z0 + (i - 0.5) * 6.9, k = floor(r() * KINDS.length), t = (i ? 180 : 0) + (r() - 0.5) * 5, x = edge(side, z) - side * (2.72 + 0.1 * r()); // prettier-ignore
      rows[k].push([x, WATER, z, t]);
      hulls.push([x, WATER, z, t, 1, HULLS[floor(r() * 5)]]);
      const s = sin(t / DEG), c = cos(t / DEG); // prettier-ignore
      cooks.push([x + s * SEAT, WATER + SEAT_Y, z + c * SEAT, t]);
      for (const [d, y, how, kind] of FIRES[KINDS[k][0]] || []) fires.push([x + s * d, WATER + y, z + c * d, how, kind]);
      P.lamp(x, 0.9, z, 0.08, 0xffd49a, { spark: false });
    }
  P.copies('hulls', { near: 26, far: 300 }, hull, hulls);
  KINDS.forEach(([kind, seed], i) => P.copies('cargo ' + kind + seed, { near: 24, close: 5, far: 24 }, (g) => cargo(g, kind, seed, { tags: P }), rows[i])); // prettier-ignore
  // a lamp on a bent stick over every kitchen
  P.copies('boat lamps', { near: 30, far: 200 }, (g) => { if (g.fine) g.ink('bamboo', 0x9a8a68).tube([[0, 0.1, 0, 0.014], [0, 1.45, 0, 0.012], [0.12, 1.72, 0, 0.01], [0.32, 1.78, 0, 0.008]], 5); g.ink('lamp', 0xffe0a8).ball(0.32, 1.66, 0, 0.055, 0.07, 0.055, g.fine ? 9 : 4); }, hulls.map(([x, y, z, t]) => [x, y, z, t])); // prettier-ignore
  const tours = [0.04, 0.27, 0.5, 0.76].map((at, i) => ({ at, i, colour: HULLS[(i * 2 + 1) % 5] })),
    F = P.copies('boats to the fireflies', { near: 60, far: 400 }, (g) => { ferry(g); g.solid(false).ink('lamp', 0xffc070).ball(0, 0.75, 3.3, 0.06, 0.08, 0.06, 8); }, tours.map((v) => { const [x, z, t] = round(clock.time() / LINE.T + v.at); return [x, WATER, z, t, 1, v.colour]; })); // prettier-ignore
  let folk = null;
  P.here(() => {
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('cooks', e.message));
    import('../market/smoke.js').then((m) => P.state !== 'gone' && !P.rough && m.smoke(P, fires, { bulbs: [0.5, 0.34, 0.2] })).catch((e) => console.error('smoke', e.message)); // prettier-ignore
  });
  P.tick((dt, eye, time, hour) => {
    const T = clock.time(), near = hypot(eye.x, eye.z - 20) < 260, open = hour >= OPEN[0] && hour < OPEN[1]; // prettier-ignore
    tours.forEach((v, i) => {
      const [x, z, turn] = round(T / LINE.T + v.at), s = sin(turn / DEG), c = cos(turn / DEG); // prettier-ignore
      wakes.set([x, z, s, c], i * 4);
      F.set(i, [x, WATER + 0.012 * sin(T * 1.6 + i * 2), z, turn, 1, v.colour]);
      if (!folk || !near) return;
      folk.sit(P, x + s * -3.1, WATER + 0.42 - folk.LAP, z + c * -3.1, turn, 340 + i, folk.seller(340 + i));
      if (open) BENCHES.forEach((b, k) => { for (const e of [-0.21, 0.21]) { const n = 360 + i * 10 + k * 2 + (e > 0 ? 1 : 0); if (n % 6) folk.sit(P, x + s * b + c * e, WATER + 0.28 - folk.LAP, z + c * b - s * e, turn, n, folk.guest(n)); } }); // prettier-ignore
    });
    if (folk && near && open) cooks.forEach(([x, y, z, t], i) => hypot(x - eye.x, z - eye.z) < 150 && folk.sit(P, x, y - folk.LAP, z, t, 300 + i, folk.seller(300 + i)));
  });
}

function life(P) {
  // trees that lean over the water below the last houses: there the fireflies are
  const r = dice(5);
  for (const side of [-1, 1])
    for (let z = B + 5; z < END + 26; z += 6.6 + 2 * r()) P.tree(['mango', 'tamarind'][floor(r() * 2)], edge(side, z) + side * ((side < 0 ? 4.2 : 2.6) + r()), z, 7.5 + 3.5 * r(), { wide: 5, lamp: 0 }); // prettier-ignore
  for (const [x, z] of [[-19, 1.5], [18, 60], [20, -46], [-18, -43]]) P.tree('mango', x, z, 8);
  const way = (side, a, b) => [[edge(side, a) + side * 1.75, QUAY + 0.03, a], [edge(side, (a + b) / 2) + side * 1.75, QUAY + 0.03, (a + b) / 2], [edge(side, b) + side * 1.75, QUAY + 0.03, b]]; // prettier-ignore
  // first the few who are there at any hour, then those who come for the market
  for (const s of [-1, 1]) P.walk(way(s, A, B), { width: 1.2, perMetre: 0.05 });
  for (const s of [-1, 1]) for (const [a, b] of [[A, -48], [-40, -4], [4, 50], [64, B]]) P.walk(way(s, a, b), { width: 1.7, perMetre: 0.42 }); // prettier-ignore
  P.crowd((edge(-1, 0) + edge(1, 0)) / 2, 0, 5, 2.2, { y: QUAY + RISE + 0.38 });
  for (const s of HOUSES) {
    if (s.q <= 0.12) continue;
    const [x, , z, t] = by(s.side, s.z, 0.3, 0, -WALK - 1.3);
    P.crowd(x, z, 1, 0.2, { y: QUAY + 0.05, turn: t });
    if (s.q < 0.42) { const [a, , c, u] = by(s.side, s.z, -0.6, 0, -WALK + 0.9, 180); P.crowd(a, c, 1, 0.3, { y: QUAY + 0.03, turn: u }); } // prettier-ignore
  }
  // supper on the steps, looking at the boats
  const seats = [];
  for (const [side, z, l] of STEPS) for (let i = 0; i < l / 0.85; i++) for (const k of [0, 1]) if (r() < 0.62) { const [x, y, c, t] = by(side, z, (i + 0.5) * 0.85 - l / 2, QUAY - 0.24 * k + 0.02, 0.0 + k * 0.44, (r() - 0.5) * 30); seats.push([x, y, c, t]); } // prettier-ignore
  P.seat(seats);
  P.sound('night market', -9, 1.6, -30, { r: 46 });
  P.sound('night market', 8, 1.6, 34, { r: 46 });
  P.sound('canal', 0, 0, 90, { r: 50 });
  P.point({ id: 'steps', name: 'Supper on the steps', local: 'กินข้าวริมน้ำ', x: edge(-1, 16) - 1, z: 16, r: 5, kind: 'food', about: 'One sits on the steps and orders across the water. Prawns, squid and shells come off the charcoal straight out of the boat.' }); // prettier-ignore
  P.point({ id: 'fireflies', name: 'Fireflies', local: 'หิ่งห้อย', x: edge(-1, 118) - 1, z: 118, r: 10, kind: 'view', about: 'After dark, in the trees by the water. Hundreds of them flash in time. No torch, please, and no loud voices.' }); // prettier-ignore
  let was = null, all = null; // prettier-ignore
  P.tick((dt, eye, time, hour) => {
    const open = hour >= OPEN[0] && hour < OPEN[1];
    if (open === was || !P.rows) return;
    const first = was === null;
    was = open;
    all ??= P.rows.people.slice();
    P.rows.people.splice(0, 1e4, ...(open ? all : all.slice(0, 2)));
    if (!(first && open)) P.people();
  });
}
