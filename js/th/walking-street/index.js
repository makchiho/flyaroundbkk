// A street of Chiang Mai on the evening that belongs to those who walk: two rows of stalls back to back along its middle, a way on either side,
// chairs for tired feet and musicians in the gaps, cooks in the yards of the temples beside it. market(P, o) builds it for a place whose x runs
// along the street. The place as a whole stands only while the street is closed (`street` in its place.js, asked by js/th/index.js): nothing here knows the hour.
//   o: line   [[x, z], ...] the middle of the street, x growing
//      half   half the width of its asphalt
//      cross  [[x, half width], ...] streets that meet it: no stall stands there
//      sorts  what is sold, in the order in which it comes again and again: names of KINDS in goods.js
//      rests  [[x, 'massage' | 'music'], ...] gaps in the rows
//      yards  [{ x, z, w, d, name }] where the cooks are, x and z the middle
import { lantern } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { spread } from '../market/stalls.js';
import { barbecue, stand, supper, wire } from '../hua-hin-night/index.js';
import { canopy, instrument, KINDS, recliner, stall, wares } from './goods.js';
const { floor, hypot, atan2, sin, cos, PI, abs } = Math;
const EACH = 2.3, // metres from stall to stall
  ROW = 0.98, // the middle of a table from the middle of the street
  STREET = 0.04; // the asphalt lies so high above the land
const CANVAS = [0xb8b4a4, 0x9a3a30, 0x2a5f8a, 0xd8cdb0, 0x2f6a4a];
const REST = { massage: 7.6, music: 4 }; // half the length of a gap
export function market(P, { line, half, cross, sorts, rests, yards, seed = 1 }) {
  // ---- the street as a ruler: x along it, off metres to the side (+ towards +z) ----
  const on = (x, off = 0) => {
    let i = 1;
    while (i < line.length - 1 && line[i][0] < x) i++;
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), t = (x - a[0]) / dx; // prettier-ignore
    return [a[0] + dx * t - (dz / l) * off, a[1] + dz * t + (dx / l) * off, (atan2(-dz, dx) * 180) / PI];
  };
  const put = (x, off, face = 0) => { const [X, Z, a] = on(x, off); return [X, P.ground(X, Z) + STREET, Z, a + face]; }; // prettier-ignore
  const A = line[0][0] + 9, B = line.at(-1)[0] - 9; // prettier-ignore
  const free = (x, r) => cross.every(([c, w]) => abs(x - c) > w + r) && rests.every(([c, k]) => abs(x - c) > REST[k] + r);
  // ---- which stall stands where ----
  const STALLS = [];
  for (const side of [-1, 1]) {
    const r = dice(seed * 97 + side);
    let n = side < 0 ? 0 : floor(sorts.length / 2);
    for (let x = A; x < B; x += EACH) {
      if (!free(x, EACH / 2)) continue;
      n++;
      if (n % 11 === 7) continue; // a way through to the other side
      STALLS.push({ x: x + (r() - 0.5) * 0.12, side, is: sorts[n % sorts.length], n: STALLS.length, q: r() });
    }
  }
  const at = (s, more = 0) => put(s.x, s.side * (ROW + more), s.side > 0 ? 0 : 180);
  // ---- the ground: the light of the lamps lies on it ----
  // the asphalt once more, a finger's breadth over that of the map, which does not take the light of a place
  for (let x = A - 7; x < B + 7; x += 60)
    P.part('street ' + floor((x - A + 7) / 60), { near: 90, close: 0, solid: false, cast: false }, (g) => {
      const e = Math.min(x + 60, B + 7), n = 10; // prettier-ignore
      g.ink('plain', 0x4b4b4e, { age: 0.12 });
      for (let i = 0; i < n; i++) {
        const [a, b] = [x + ((e - x) * i) / n, x + ((e - x) * (i + 1)) / n], c = (x, s) => { const [X, y, Z] = put(x, s * (half - 0.05)); return [X, y + 0.025, Z]; }; // prettier-ignore
        g.quad(c(a, 1), c(b, 1), c(b, -1), c(a, -1));
      }
    });
  // ---- stalls ----
  P.copies('stalls', { near: 30, close: 7, far: 420, solid: true }, stall, STALLS.map((s) => [...at(s), 1, KINDS[s.is].cloth, 0.15 + 0.3 * s.q])); // prettier-ignore
  const covered = STALLS.filter((s) => (s.n * 7 + floor(s.x / 31)) % 5 < 2);
  P.copies('canopies', { near: 34, close: 0, far: 500 }, canopy, covered.map((s) => [...at(s), 1, CANVAS[floor(s.q * CANVAS.length)], 0.2])); // prettier-ignore
  Object.keys(KINDS).forEach((is, i) => {
    const mine = STALLS.filter((s) => s.is === is);
    if (mine.length) P.copies('wares ' + is, { near: 13, close: 3.2, far: 150 }, (g) => wares(P, g, is, i), mine.map((s) => { const [x, y, z, a] = at(s); return [x, y + 0.78, z, a]; })); // prettier-ignore
  });
  // one lamp for two stalls that stand back to back, warm over lanterns, whiter over silver
  for (const s of STALLS) if (s.side > 0 && s.n % 2) { const [x, y, z] = put(s.x, 0); P.lamp(x, y + 2, z, 0.5, KINDS[s.is].lit ?? 0xffcc90, { spark: false, r: 7 }); } // prettier-ignore
  // ---- strings of bulbs from side to side ----
  const wires = [];
  for (let x = A + 6; x < B; x += 28) if (cross.every(([c, w]) => abs(x - c) > w + 1.5)) wires.push(put(x, 0));
  P.copies('wires', { near: 50, far: 300 }, wire, wires.map(([x, y, z, a]) => [x, y + 4.3, z, a])); // prettier-ignore
  // ---- rests ----
  const chairs = [], bands = []; // prettier-ignore
  for (const [x, k] of rests) {
    if (k === 'music') bands.push(x);
    else for (const s of [-1, 1]) for (let i = 0; i < 9; i++) chairs.push([x - 6.4 + i * 1.6, s]);
  }
  const chairAt = ([x, s]) => put(x, s * 1.02, s > 0 ? 0 : 180);
  P.copies('chairs', { near: 26, close: 6, far: 200, solid: true }, recliner, chairs.map((c, i) => [...chairAt(c), 1, [0x2f6a5a, 0x8a2a3a, 0xc88a3a][floor(i / 18) % 3]])); // prettier-ignore
  const seats = [];
  for (const c of chairs) {
    const q = Math.abs(sin(c[0] * 12.9 + c[1] * 4)); // two of three are taken
    if (q < 0.34) continue;
    const [x, y, z, a] = chairAt(c), t = (a * PI) / 180, to = (d, h, turn) => seats.push([x + sin(t) * d, y + h, z + cos(t) * d, a + turn]); // prettier-ignore
    to(-0.12, 0.42, 0);
    to(1.28, 0.26, 180);
  }
  bands.forEach((x, i) => {
    // a mat across the middle, four who play sitting on it, a bowl for what one gives
    const [X, Y, Z, a] = put(x, 0);
    P.part('musicians ' + (i + 1), { near: 40, close: 9, solid: false }, (g) =>
      g.at(X, Y, Z, a, 1, (g) => {
        g.ink('cloth', 0x8a2a30).box(0, 0.03, 0, 6, 0.025, 2.3);
        if (!g.fine) return;
        g.ink('cloth', 0xd8a840).box(0, 0.05, 1.02, 6, 0.008, 0.08).box(0, 0.05, -1.02, 6, 0.008, 0.08);
        for (let k = 0; k < 4; k++) g.at(-2.1 + k * 1.4, 0.055, -0.5, 0, 1, (g) => instrument(g, (k + i) % 4));
        g.ink('gold').at(0, 0.055, 0.82, 0, 1, (g) => g.round([[0.09, 0], [0.12, 0.02], [0.17, 0.13], [0.16, 0.13], [0.1, 0.03], [0, 0.03]], g.sides(20, 10))); // prettier-ignore
        for (const s of [-1, 1]) g.at(s * 2.85, 0, -0.9, 0, 1, (g) => (g.ink('bamboo', 0x9a8448).tube([[0, 0, 0, 0.025], [0, 2.1, 0, 0.018], [-s * 0.3, 2.2, 0.1, 0.012]], 5), g.at(-s * 0.3, 2.2, 0.1, 0, 1, (g) => lantern(g, 0.4, 0xf6e2b4)))); // prettier-ignore
      }),
    );
    for (const s of [-1, 1]) { const [lx, y, lz] = put(x + s * 2.5, -0.6); P.lamp(lx, y + 1.9, lz, 0.36, 0xffc684, { spark: false, r: 6 }); } // prettier-ignore
    const t = (a * PI) / 180, on2 = (u, v) => [X + cos(t) * u + sin(t) * v, Z - sin(t) * u + cos(t) * v]; // prettier-ignore
    for (let k = 0; k < 4; k++) { const [x, z] = on2(-2.1 + k * 1.4, -0.62); seats.push([x, Y + 0.24, z, a]); } // prettier-ignore
    const [hx, hz] = on2(0, 3);
    P.crowd(hx, hz, 7, 1.5, { turn: a + 180 });
  });
  for (const [x, k] of rests) if (k === 'massage') for (const d of [-5, 0, 5]) { const [X, y, Z] = put(x + d, 0); P.lamp(X, y + 2, Z, 0.26, 0xffc080, { spark: false, r: 6 }); } // prettier-ignore
  // ---- the cooks in the yards of the temples ----
  const cooks = [], tables = [], over = [], fires = []; // prettier-ignore
  yards.forEach(({ x, z, w, d }, k) => {
    const r = dice(seed * 31 + k), G = (x, z) => P.ground(x, z) + 0.02; // prettier-ignore
    // along the back and one side, all looking into the yard
    for (let i = 0; i < floor(w / 2.9); i++) { const X = x - w / 2 + 1.5 + i * 2.9, Z = z - d / 2 + 1; cooks.push([X, G(X, Z), Z, 0, cooks.length]); } // prettier-ignore
    for (let i = 0; i < floor((d - 5) / 2.9); i++) { const X = x - w / 2 + 1, Z = z - d / 2 + 5 + i * 2.9; cooks.push([X, G(X, Z), Z, 90, cooks.length]); } // prettier-ignore
    for (let X = x - w / 2 + 5; X < x + w / 2 - 1; X += 2.7) for (let Z = z - d / 2 + 4.6; Z < z + d / 2 - 1; Z += 2.6) if (r() < 0.86) tables.push([X + r() * 0.5, Z + r() * 0.4, r() * 90]); // prettier-ignore
    for (let X = x - w / 2 + 6; X < x + w / 2; X += 8) over.push([X, G(X, z) + 4.3, z, 0]);
    for (let X = x - w / 2 + 3; X < x + w / 2; X += 5) for (let Z = z - d / 2 + 2; Z < z + d / 2; Z += 5) P.lamp(X, G(X, Z) + 3.4, Z, 0.45, 0xffc888, { spark: false, r: 7 }); // prettier-ignore
    // two old trees give the yard its roof
    P.tree('rain2', x - w / 5, z + 0.4, 9, { lamp: 4, wide: 5 });
    P.tree('mango', x + w / 3.2, z - 1.5, 7, { lamp: 4, wide: 4 });
    P.sound('night market', x, 1.6, z, { r: 40 });
  });
  const LARDER = ['food', 'sweets', 'fruit', 'food', 'snacks'];
  P.copies('stands of the cooks', { near: 40, close: 8, far: 260, solid: true }, stand, cooks.map(([x, y, z, a, n]) => [x, y, z, a, 1, CANVAS[n % 5], 0.3])); // prettier-ignore
  [...new Set(LARDER)].forEach((is, i) => {
    P.copies('dishes ' + is, { near: 14, close: 3, far: 90 }, (g) => (g.fine ? spread(g.solid(false), is, 2.25, 1.1, i + 5, { R: 0.2, step: 0.05, tags: P }) : g.ink('plain', KINDS[is].dab).box(0, 0, 0, 2.2, 0.12, 1, { no: 'y' })), cooks.filter((c) => LARDER[c[4] % 5] === is).map(([x, y, z, a]) => [x, y + 0.8, z, a])); // prettier-ignore
  });
  const hearth = ([x, y, z, a]) => { const t = (a * PI) / 180; return [x + cos(t) * 0.95 + sin(t) * 1.05, y, z - sin(t) * 0.95 + cos(t) * 1.05, a]; }; // prettier-ignore
  const hot = cooks.filter((c) => LARDER[c[4] % 5] === 'food').map(hearth);
  P.copies('grills', { near: 26, close: 5, far: 60 }, (g) => g.fine && barbecue(g), hot);
  hot.forEach(([x, y, z]) => fires.push([x, y + 0.95, z, 0.8, 1]));
  if (fires.length)
    P.here(() => {
      import('../market/smoke.js').then((m) => P.state !== 'gone' && m.smoke(P, fires, { bulbs: [0.62, 0.42, 0.24] })).catch((e) => console.error('smoke', e.message)); // prettier-ignore
    });
  P.copies('tables', { near: 28, close: 7, far: 130, solid: true }, supper, tables.map(([x, z, t], i) => [x, P.ground(x, z) + 0.02, z, t, 1, [0xc8382c, 0x2a62a8, 0x2f8a4a][i % 3]])); // prettier-ignore
  P.copies('wires of the yards', { near: 50, far: 260 }, wire, over);
  // ---- people ----
  for (const s of STALLS) {
    const face = s.side > 0 ? 0 : 180;
    if (s.q < 0.8) { const [x, y, z, a] = put(s.x + 0.45 * s.side, s.side * 0.2, face); seats.push([x, y + 0.44, z, a]); } // prettier-ignore
    if (s.q > 0.62) { const [x, , z, a] = put(s.x - 0.2, s.side * (ROW + 1.0), face + 180); P.crowd(x, z, s.q > 0.86 ? 2 : 1, 0.35, { turn: a }); } // prettier-ignore
  }
  for (const [x, y, z, a, n] of cooks) { const t = (a * PI) / 180; P.crowd(x - sin(t) * 1.05, z - cos(t) * 1.05, 1, 0.1, { turn: a }); if (n % 2) P.crowd(x + sin(t) * 1.8, z + cos(t) * 1.8, 2, 0.4, { turn: a + 180 }); } // prettier-ignore
  tables.forEach(([x, z, t], i) => {
    for (let k = 0; k < 4; k++) {
      if (sin(i * 7.3 + k * 3.1) < -0.1) continue;
      const b = (t * PI) / 180 + (k * PI) / 2;
      seats.push([x + 0.66 * sin(b), P.ground(x, z) + 0.5, z + 0.66 * cos(b), (b * 180) / PI + 180]);
    }
  });
  P.seat(seats);
  const lane = (off) => { const L = []; for (let x = A - 6; x <= B + 6; x += 24) { const [X, Z] = on(x, off); L.push([X, Z]); } return L; }; // prettier-ignore
  for (const s of [-1, 1]) {
    P.walk(lane(s * (half - 0.95)), { width: 1.5, perMetre: 0.42 });
    P.walk(lane(s * (half + 1.6)), { width: 1.4, perMetre: 0.1 });
  }
  for (let x = A + 30; x < B; x += 90) { const [X, , Z] = put(x, 0); P.sound('night market', X, 1.6, Z, { r: 52, gain: 0.8 }); } // prettier-ignore
  return { on, put, stalls: STALLS };
}
