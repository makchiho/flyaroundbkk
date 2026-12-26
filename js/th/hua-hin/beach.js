// The beach below the town: casuarinas along the sand, ponies that are led to and fro at the edge of the water, their prints.
import { along } from '../pattaya/line.js';
import { deckChair } from '../pattaya/beach.js';
import { stall } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { parasol } from '../market/stalls.js';
import { clock } from '../../play/online/clock.js';
const { sin, cos, atan2, PI, floor } = Math;
const DEG = 180 / PI;
const any = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
// the path at the top of the sand, from north to south, after the open map; the sea lies to the left of the way
const shore = along([[252, 828], [14, 914], [-47, 941], [-86, 935], [-122, 927], [-160, 913]]); // prettier-ignore
/** u metres along the sand, v metres towards the water, which begins at about 28 */
export const beach = (u, v = 0) => { const p = shore.at(u); return [p.x + p.dz * v, p.z - p.dx * v]; }; // prettier-ignore
const seaward = (u) => { const p = shore.at(u); return atan2(p.dz, -p.dx) * DEG; }; // prettier-ignore
const END = 430,
  GATE = 252; // where the street from the station comes down to the sand // prettier-ignore
// the round the ponies go: out near the water, back a little higher
const LOOP = (() => {
  const L = [], turn = (u, a) => { for (let i = 1; i < 6; i++) { const t = a + (i / 6) * PI; L.push(beach(u + sin(t) * 2.4 , 17.6 + cos(t) * 2.4)); } }; // prettier-ignore
  for (let u = 60; u <= 410; u += 10) L.push(beach(u, 20));
  turn(410, 0);
  for (let u = 410; u >= 60; u -= 10) L.push(beach(u, 15.2));
  turn(60, PI);
  L.push(beach(60, 20));
  return along(L);
})();
export function theBeach(P) {
  const y = (x, z) => (P.flat ? 0 : P.ground(x, z)),
    on = (u, v, up = 0) => { const [x, z] = beach(u, v); return [x, y(x, z) + up, z]; }; // prettier-ignore
  for (let a = 0; a < END; a += 110)
    P.part('sand ' + a, { near: 160, close: 0, solid: false }, (g) => {
      const L = [];
      for (let u = a; u <= Math.min(END, a + 110) + 0.1; u += 10) L.push(beach(u, 10));
      P.path(g, L, 32, { mat: 'sand', colour: 0xd4c098, ink: { age: 0.2 }, lift: 0.03, step: 3, edge: 0 });
    });
  // casuarinas in a loose row
  const trees = [];
  for (let u = 6, i = 0; u < END; u += 5.4, i++) {
    if (Math.abs(u - GATE) < 9 || any(i, 9) < 0.12) continue;
    const [x, h, z] = on(u + any(i) * 3, -5 + any(i, 2) * 6.5), s = 0.75 + any(i, 3) * 0.55; // prettier-ignore
    trees.push([x, h - 0.1, z, any(i, 4) * 360, [s, s * (0.95 + any(i, 5) * 0.3), s], [0x5c7048, 0x66794e, 0x546a44][i % 3]]);
  }
  P.copies('casuarina', { near: 34, close: 12, far: 700, solid: false }, casuarina, trees);
  // prints of hoofs along the way of the ponies
  const prints = [];
  for (let s = 0, i = 0; s < LOOP.length; s += 0.29, i++) {
    const p = LOOP.at(s), e = (i % 2 ? 0.17 : -0.17) + (any(i, 7) - 0.5) * 0.12, x = p.x - p.dz * e, z = p.z + p.dx * e; // prettier-ignore
    prints.push([x, y(x, z) + 0.045, z, atan2(p.dx, p.dz) * DEG + (any(i, 8) - 0.5) * 16, 0.92 + any(i) * 0.2]);
  }
  P.copies('hoof prints', { near: 12, far: 30, solid: false }, print, prints);
  // umbrellas and low chairs of canvas
  const shades = [], chairs = []; // prettier-ignore
  for (let u = 26, i = 0; u < END; u += 4.2, i++) {
    if (floor(u / 21) % 3 === 0 || Math.abs(u - GATE) < 14) continue;
    const c = floor(u / 63) % 3, p = on(u, 7.4 + any(i, 11)), t = seaward(u); // prettier-ignore
    shades.push([p[0], p[1], p[2], any(i, 6) * 90, 1.05, [0x2f6a8a, 0xc8502e, 0xe0d2a8][c]]);
    for (const e of [-0.6, 0.6]) { const q = on(u + e, 8.4 + any(i, 11)); chairs.push([q[0], q[1], q[2], t, 1, [0xe8dcc0, 0xf0e0b0, 0x3a7a6a][c]]); } // prettier-ignore
  }
  P.copies('parasol', { near: 40, far: 300 }, parasol, shades);
  P.copies('beach chair', { near: 34, close: 10, far: 160 }, deckChair, chairs);
  P.part('foot of the street', { near: 110, close: 14 }, (g) => {
    const at = (u, v, t, f) => { const p = on(u, v); g.at(p[0], p[1], p[2], seaward(u) + t, 1, f); }; // prettier-ignore
    at(GATE - 8, 1.5, 180, (g) => stall(g, 2.4, { goods: 'food', cover: 'parasol', colour: 0xc8502e, seed: 3 }));
    at(GATE + 8, 1.5, 180, (g) => stall(g, 2.4, { goods: 'fruit', cover: 'parasol', colour: 0x2f6a8a, seed: 5 }));
    at(GATE + 13, 2, 180, (g) => stall(g, 2.2, { goods: 'cloth', cover: 'parasol', colour: 0xe0b040, seed: 8 }));
    at(GATE - 14, 4, 0, (g) => {
      g.ink('teak', 0x7a5236, { age: 0.5 }).both((g) => g.box(0.95, 0, 0, 0.1, 2.1, 0.1));
      P.sign(g.move(0, 1.1, 0.06), ['ขี่ม้าชมหาด', 'PONY RIDES'], 2, 0.8, { back: 0xf0e4c0, ink: 0x6a2a1a });
    });
    // a rail to tie the ponies to, a trough of water
    at(GATE - 19, 5.4, 0, (g) => { g.ink('teak', 0x7a5236, { age: 0.6 }).each([[-3.2, 0, 0], [0, 0, 0], [3.2, 0, 0]], (g) => g.box(0, 0, 0, 0.12, 1.15, 0.12)).box(0, 1.0, 0, 7, 0.1, 0.1, { under: true }); g.ink('concrete', 0x9a948a).box(4.6, 0, 0.4, 1.5, 0.45, 0.6); g.ink('water', 0x5a7a78).flat([[3.95, 0.15], [5.25, 0.15], [5.25, 0.65], [3.95, 0.65]], 0.46); }); // prettier-ignore
    for (const u of [60, 130, 205, 300, 370]) at(u, -1.5, 0, (g) => bench(g, 2, 'concrete', 0xb8b0a0));
  });
  P.seat([60, 130, 300].map((u) => [...on(u, -1.5, 0.46), seaward(u)]));
  // three ponies stand at the rail, three are led along the water
  const COATS = [0x6e4426, 0x9a6a3c, 0xe4dccc, 0x3e2a1e, 0x84522c, 0xb8ac98]; // prettier-ignore
  P.copies('pony', { near: 36, close: 12, far: 240 }, (g) => (pony(g), legs(g)), [-21.5, -19.4, -17].map((d, i) => { const p = on(GATE + d, 6.6); return [p[0], p[1], p[2], seaward(GATE) + 180 + (i - 1) * 14, 1, COATS[i + 3]]; })); // prettier-ignore
  const led = [0, 0.37, 0.71],
    walkers = P.copies('pony led', { near: 36, close: 12, far: 240 }, pony, led.map((_, i) => [...beach(80 + i * 60, 20).flatMap((v, k) => (k ? [0, v] : [v])), 0, 1, COATS[i]])); // prettier-ignore
  const PACE = 1.05,
    CYCLE = 1.02; // metres in a second, metres in one round of the four legs // prettier-ignore
  const where = (i) => { const s = (((clock.time() * PACE) / LOOP.length + led[i]) % 1) * LOOP.length, p = LOOP.at(s); return { s, x: p.x, z: p.z, dx: p.dx, dz: p.dz, a: atan2(p.dx, p.dz) }; }; // prettier-ignore
  led.forEach((_, i) =>
    LEGS.forEach(
      ([lx, lz, h, phase], k) =>
      P.moves(`leg ${i} ${k}`, { at: [...on(80 + i * 60, 20)], far: 90 }, (g) => leg(g.ink('paint', COATS[i], { age: 0.2 }), h, k > 1), (o) => {
        const w = where(i), t = ((w.s / CYCLE + phase) % 1) * 2 * PI, c = cos(w.a), s = sin(w.a); // prettier-ignore
        const x = w.x + c * lx + s * lz, z = w.z - s * lx + c * lz; // prettier-ignore
        o.position.set(x, y(w.x, w.z) + h + 0.05 * Math.max(0, cos(t)), z);
        o.rotation.set(-0.36 * sin(t), w.a, 0, 'YXZ');
      }), // prettier-ignore
    ),
  );
  let people = null;
  if (typeof document !== 'undefined') import('../../mod/people.js').then((m) => (people = m)).catch(() => {});
  const guides = [];
  P.tick(() =>
    led.forEach((_, i) => {
      const w = where(i), h = y(w.x, w.z), c = cos(w.a), s = sin(w.a); // prettier-ignore
      walkers.set(i, [w.x, h + 0.015 * sin((w.s / CYCLE) * 4 * PI), w.z, w.a * DEG, 1, COATS[i]]);
      if (!people) return;
      const seed = 0.137 + i * 0.211, who = (guides[i] ??= people.outfitOf(seed)), x = w.x - c * 0.75 + s * 0.75, z = w.z + s * 0.75 + c * 0.75, [X, Z] = P.toScene(x, z), a = w.a + P.site.turn; // prettier-ignore
      people.lead(X, h + P.y0, Z, atan2(-cos(a), sin(a)), 1, w.s / people.strideOf(PACE, seed, who), PACE, 0, seed, who);
    }),
  );
  // people by the water and the sound of it
  const line = (a, b, v) => { const L = []; for (let u = a; u <= b; u += 30) L.push(beach(u, v)); return L; }; // prettier-ignore
  P.walk(line(20, 410, 23.5), { width: 4, perMetre: 0.05 });
  P.walk(line(30, 400, 11), { width: 3, perMetre: 0.05 });
  for (const u of [90, 180, 246, 262, 330]) { const [x, z] = beach(u, u > 240 && u < 270 ? 4 : 12); P.crowd(x, z, 4, 4); } // prettier-ignore
  for (const u of [40, 160, 280, 400]) P.sound('water', beach(u, 30)[0], -9, beach(u, 30)[1], { r: 60, gain: 0.7 });
  const [x, z] = beach(GATE - 8, 12);
  P.point({ id: 'beach', name: 'Hua Hin Beach', local: 'หาดหัวหิน', x, z, r: 9, kind: 'view', about: 'Hua Hin means head of stone, after the rocks at the northern end of the sand. Ponies have carried visitors along the water for generations.' }); // prettier-ignore
}

/** a casuarina 12 m high: a straight trunk, thin boughs, and long needles that hang like rain */
function casuarina(g) {
  const r = (i, k) => any(i + 3, k);
  g.ink('bark', 0x6a5a4a, { age: 0.5 }).tube([[0, 0, 0, 0.2], [0.05, 3, 0.04, 0.15], [-0.04, 7, 0.02, 0.09], [0.08, 11.6, 0, 0.02]], g.fine ? 7 : 3); // prettier-ignore
  if (!g.fine) {
    // from afar three ragged bells of green
    g.ink('leaf', COPY);
    for (const [a, y, h, t] of [[2.5, 2.4, 4.6, 0], [2.0, 5.0, 4.4, 30], [1.2, 8.2, 4.2, 15]]) // prettier-ignore
      for (let i = 0; i < 6; i++) { const p = (i / 6) * 2 * PI + t, q = p + PI / 3, k = 0.8 + 0.4 * r(i, a); g.tri([cos(q) * a, y + r(i, 1), -sin(q) * a].map((v) => v), [0, y + h, 0], [cos(p) * a * k, y + r(i + 1, 2), -sin(p) * a * k], { E: false }); g.tri([cos(p) * a * k, y + r(i + 1, 2), -sin(p) * a * k], [0, y + h, 0], [cos(q) * a, y + r(i, 1), -sin(q) * a], { E: false }); } // prettier-ignore
    return;
  }
  const n = g.close ? 74 : 46;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, y = 2.2 + u * 9.3, l = (1 - u * 0.78) * (1.7 + r(i, 1) * 1.3), a = i * 2.39996, c = cos(a), s = -sin(a), up = 0.5 + r(i, 2) * 0.5; // prettier-ignore
    const tip = [c * l, y + l * up * 0.55, s * l];
    if (g.close) g.ink('bark', 0x6a5a4a).tube([[0, y, 0, 0.035], [c * l * 0.55, y + l * up * 0.45, s * l * 0.55, 0.02], [...tip, 0.004]], 3); // prettier-ignore
    g.ink('leaf', COPY);
    const m = g.close ? 7 : 5;
    for (let k = 0; k < m; k++) {
      const f = 0.35 + (0.7 * k) / m, x = tip[0] * f + (r(i, k) - 0.5) * 0.7, z = tip[2] * f + (r(i, k + 9) - 0.5) * 0.7, h = y + (tip[1] - y) * f, d = 0.8 + r(i, k + 20) * 1.0, w = g.close ? 0.13 : 0.2, b = r(i, k + 30) * PI, e = cos(b) * w, o = sin(b) * w; // prettier-ignore
      const p = [x + c * 0.25, h - d, z + s * 0.25];
      g.tri([x - e, h + 0.1, z - o], p, [x + e, h + 0.1, z + o], { E: false }).tri([x + e, h + 0.1, z + o], p, [x - e, h + 0.1, z - o], { E: false }); // prettier-ignore
    }
  }
}
/** the mark of one hoof, open behind */
function print(g) {
  g.solid(false).ink('sand', 0x8e7a56, { age: 0.6 });
  for (let i = 0; i < 6; i++) {
    const a = -2.3 + (i / 6) * 4.6, b = a + 4.6 / 6, p = (t, r) => [sin(t) * r * 0.9, 0, cos(t) * r]; // prettier-ignore
    g.quad(p(a, 0.066), p(b, 0.066), p(b, 0.036), p(a, 0.036), { E: false });
  }
}
// where a leg hangs: across, along, height of the hip, share of the round. Fore legs first
const LEGS = [[-0.13, 0.42, 0.72, 0.25], [0.13, 0.42, 0.72, 0.75], [-0.14, -0.46, 0.78, 0], [0.14, -0.46, 0.78, 0.5]]; // prettier-ignore
/** one leg that hangs from 0, h long */
function leg(g, h, hind) {
  const n = g.sides(8, 4), k = hind ? -0.07 : 0.015; // prettier-ignore
  g.tube([[0, 0.12, 0, hind ? 0.13 : 0.1], [0, -h * 0.25, -k * 0.5, 0.075], [0, -h * 0.5, k, 0.046], [0, -h * 0.8, k * 0.5, 0.034], [0, -h + 0.09, 0.01, 0.045]], n, { smooth: g.fine ? 2 : 0 }); // prettier-ignore
  return g.ink('plain', 0x2a221c).at(0, -h, 0.02, 0, 1, (g) => g.round([[0, 0], [0.065, 0], [0.048, 0.1], [0, 0.1]], n)); // prettier-ignore
}
const legs = (g) => { for (const [i, [x, z, h]] of LEGS.entries()) g.at(x, h, z, 0, 1, (g) => leg(g.ink('paint', COPY, { age: 0.2 }), h, i > 1)); }; // prettier-ignore
/** a pony without its legs, 1.25 m at the withers, that looks to +z; saddled */
function pony(g) {
  const n = g.sides(12, 6), smooth = g.fine ? 3 : 0; // prettier-ignore
  g.ink('paint', COPY, { age: 0.2 });
  g.tube([[0, 0.92, -0.72, 0.05], [0, 0.96, -0.62, 0.2], [0, 0.93, -0.35, 0.27], [0, 0.88, 0, 0.28], [0, 0.92, 0.32, 0.26], [0, 0.98, 0.52, 0.2], [0, 1.0, 0.62, 0.06]], n, { smooth }); // prettier-ignore
  // neck and head
  g.tube(
    [
      [0, 0.95, 0.4, 0.2],
      [0, 1.15, 0.6, 0.15],
      [0, 1.36, 0.76, 0.11],
      [0, 1.47, 0.84, 0.09],
    ],
    n,
    { smooth },
  );
  g.tube([[0, 1.5, 0.78, 0.07], [0, 1.46, 0.88, 0.105], [0, 1.36, 1.0, 0.085], [0, 1.24, 1.12, 0.06], [0, 1.19, 1.17, 0.055], [0, 1.17, 1.2, 0.02]], g.sides(10, 5), { smooth }); // prettier-ignore
  g.both((g) => g.tri([0.03, 1.53, 0.8], [0.09, 1.53, 0.82], [0.065, 1.66, 0.83]).tri([0.09, 1.53, 0.82], [0.03, 1.53, 0.8], [0.065, 1.66, 0.83])); // prettier-ignore
  if (g.fine) g.ink('glaze', 0x14100c).both((g) => g.ball(0.082, 1.43, 0.93, 0.018, 0.02, 0.022, 6));
  // mane and tail
  g.ink('cloth', 0x2a1e16, { age: 0.3 });
  g.tube(
    [
      [0, 1.6, 0.86, 0.02],
      [0, 1.52, 0.7, 0.05],
      [0, 1.32, 0.55, 0.06],
      [0, 1.16, 0.38, 0.03],
    ],
    5,
    { flat: 0.4 },
  );
  g.tube([[0, 1.04, -0.7, 0.04], [0, 0.95, -0.83, 0.06], [0, 0.6, -0.9, 0.07], [0, 0.32, -0.88, 0.01]], 6, { smooth: g.fine ? 2 : 0 }); // prettier-ignore
  // blanket, saddle, girth, halter
  g.ink('cloth', 0xa8342a, { age: 0.2 }).tube(
    [
      [0, 0.9, -0.28, 0.292],
      [0, 0.89, 0.24, 0.292],
    ],
    g.sides(14, 6),
  );
  g.ink('teak', 0x5a3420).at(0, 1.17, -0.04, 0, 1, (g) => g.box(0, 0, 0, 0.3, 0.06, 0.42, { top: 0.8 }).box(0, 0.04, 0.2, 0.09, 0.12, 0.05).box(0, 0.04, -0.2, 0.26, 0.07, 0.05)); // prettier-ignore
  if (g.fine) g.ink('cloth', 0x2a4a7a).tube([[0, 1.36, 0.995, 0.09], [0, 1.34, 1.02, 0.088]], 10).ink('rope', 0xd8c8a0).beam([0, 1.25, 1.1], [-0.6, 0.95, 0.85], 0.015, 0.015); // prettier-ignore
}
