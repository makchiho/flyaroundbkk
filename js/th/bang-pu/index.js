// The Sukta pier: a road of concrete out over the shallow gulf, a white rail on which the gulls sit, a hall at its end.
import { hash } from '../../land/noise.js';
import { stall } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { deck, legs, WHITE } from '../kit/pier.js';
import { TOP, SEA, FLOORS, EDGES, RAIL } from './place.js';
export { place } from './place.js';
const { max, min, PI } = Math;
const BED = -5.2;
const FOOT = -78;
export function build(P) {
  deck(P, { floors: FLOORS, edges: EDGES, top: TOP, rail: RAIL });
  // ---- what it stands on ----
  const piles = [], heads = []; // prettier-ignore
  for (let z = 6; z < 338; z += 9) (heads.push([z, 14]), [-6, 0, 6].forEach((x) => piles.push([x, z])));
  for (let z = 342; z < 451; z += 9) for (const x of [-20, -12, -4, 4, 12, 20]) piles.push([x, z]);
  for (const s of [-1, 1]) for (const z of [408, 418, 428]) for (const x of [30, 40]) piles.push([s * x, z]);
  for (const s of [-1, 1]) for (const m of [81.5, 171.5, 262]) for (const z of [-8, 8]) piles.push([s * 10.4, m + z]);
  legs(P, { piles, heads, top: TOP, bed: BED, sea: SEA });
  // ---- the way up from the land ----
  P.part('ramp', { near: 160, far: 900 }, (g) => {
    const n = 26, Y = (z) => { const k = min(1, max(0, (z - FOOT) / -FOOT)), e = k * k * (3 - 2 * k), u = P.ground(z * -0.03, z); return u + 0.05 + (TOP - u - 0.05) * e; }; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const p = FOOT - (FOOT * i) / n, q = FOOT - (FOOT * (i + 1)) / n, [u, v] = [Y(p), Y(q)]; // prettier-ignore
      g.ink('concrete', i % 2 ? 0xa39d8f : 0xaaa496, { age: 0.45 }).quad([-7.5, v, q], [7.5, v, q], [7.5, u, p], [-7.5, u, p]);
      for (const s of [-1, 1]) {
        const A = [s * 7.5, u, p], B = [s * 7.5, v, q], a = [s * 7.8, -1.5, p], b = [s * 7.8, -1.5, q]; // prettier-ignore
        g.ink('concrete', 0x99938a, { age: 0.7 });
        s > 0 ? g.quad(a, A, B, b) : g.quad(b, B, A, a);
        if (v > 0.8) g.ink('concrete', WHITE, { age: 0.35 }).beam([s * 7.38, u + 0.35, p], [s * 7.38, v + 0.35, q], 0.16, 0.7);
      }
    }
  });
  // the arch over its beginning, with the name
  P.part('gate', { near: 160, close: 30, far: 900 }, (g) => {
    g.at(0, TOP, 1.2, 180, 1, (g) => {
      g.ink('concrete', WHITE, { age: 0.3 });
      for (const s of [-1, 1]) g.box(s * 7.1, 0, 0, 0.9, 5.2, 0.9).box(s * 7.1, 5.2, 0, 1.2, 0.18, 1.2).box(s * 7.1, 0, 0, 1.15, 0.5, 1.15); // prettier-ignore
      g.ink('plain', 0x2f6a8a).box(0, 4.2, 0, 13.4, 1.1, 0.24, { under: true });
      for (const t of [0, 180]) g.at(0, 4.75, 0, t, 1, (g) => { P.sign(g.push().move(0, 0, 0.14), ['สถานตากอากาศบางปู', 'BANG PU · SUKTA PIER'], 9, 0.95, { back: 0x2f6a8a, ink: 0xffffff }); g.pop(); }); // prettier-ignore
      g.ink('plain', 0xf4f2ee);
      // three gulls cut out of white board above it
      for (const [x, y, k] of [[-2.6, 5.75, 0.9], [0.2, 6.15, 1.2], [2.8, 5.8, 0.8]]) for (const s of [-1, 1]) for (const f of [0, 1]) { const V = [[x, y - 0.12 * k, 0], [x + s * 0.55 * k, y + 0.34 * k, 0], [x + s * 1.35 * k, y + 0.1 * k, 0], [x + s * 0.5 * k, y + 0.16 * k, 0]]; (s > 0) === !f ? g.quad(...V) : g.quad(...V.reverse()); } // prettier-ignore
      g.ink('steel', 0xc8ccd0).beam([-2.6, 5.2, 0], [-2.6, 5.7, 0], 0.05, 0.05).beam([0.2, 5.2, 0], [0.2, 6.1, 0], 0.05, 0.05).beam([2.8, 5.2, 0], [2.8, 5.75, 0], 0.05, 0.05); // prettier-ignore
    });
  });
  // ---- lamps ----
  const lights = []; // prettier-ignore
  for (let i = 0; i < 13; i++) lights.push([i % 2 ? 6.9 : -6.9, 14 + i * 26, i % 2 ? -90 : 90]);
  for (const [x, z, a] of [[-21.3, 380, 90], [21.3, 380, -90], [-42.3, 418, 90], [42.3, 418, -90], [-22.3, 446, 90], [22.3, 446, -90]]) lights.push([x, z, a]); // prettier-ignore
  P.copies('lamps', { near: 90, close: 25, far: 1400, solid: true }, (g) => {
    g.ink('steel', 0xdfe3e2, { age: 0.3 });
    g.round([[0.13, 0], [0.13, 0.5], [0.07, 0.6], [0.05, 5]], g.sides(10, 5)).tube([[0, 4.9, 0, 0.045], [0, 5.35, 0.35, 0.04], [0, 5.45, 1.0, 0.04]], g.sides(8, 4)); // prettier-ignore
    g.ink('lamp', 0xffd9a0, { glow: 1 }).ball(0, 5.28, 1.0, 0.2, 0.2, 0.2, g.sides(14, 6));
  }, lights.map(([x, z, a]) => [x, TOP, z, a])); // prettier-ignore
  lights.forEach(([x, z, a], i) => i % 2 && P.lamp(x + Math.sin((a * PI) / 180), TOP + 5, z, 0.7, 0xffd9a0));
  // ---- the hall at the end: open on all sides, two tiers of red tiles, white columns ----
  const X = 16, A = 393, B = 443, H = 5.2; // prettier-ignore
  P.part('hall', { near: 170, close: 45, far: 2600 }, (g) => {
    g.ink('terrazzo', 0xc9b79a).box(0, TOP, (A + B) / 2, 2 * X, 0.16, B - A);
    const y = TOP + 0.16, C = (A + B) / 2; // prettier-ignore
    g.ink('wash', 0xf0ece0, { age: 0.25 });
    for (let i = 0; i <= 8; i++)
      for (const x of [-X + 0.8, -X / 2 + 0.6, X / 2 - 0.6, X - 0.8]) {
        const z = A + 1 + (i * (B - A - 2)) / 8;
        if (g.fine) g.box(x, y, z, 0.62, 0.4, 0.62).at(x, y, z, 0, 1, (g) => g.round([[0.23, 0.4], [0.2, H - 0.5], [0.3, H - 0.3]], 14)); // prettier-ignore
        if (!g.fine) g.box(x, y, z, 0.42, H, 0.42);
        g.box(x, y + H - 0.35, z, 0.62, 0.35, 0.62);
      }
    for (const x of [-X + 0.8, -X / 2 + 0.6, X / 2 - 0.6, X - 0.8]) g.box(x, y + H, C, 0.4, 0.5, B - A - 1, { under: true });
    for (let i = 0; i <= 8; i++) g.box(0, y + H + 0.02, A + 1 + (i * (B - A - 2)) / 8, 2 * X - 1, 0.42, 0.34, { under: true });
    // a hip: its lower edge x0, z half, height; its upper one
    const hip = (x0, l0, y0, x1, l1, y1) => {
      const c = [[-x0, y0, C - l0], [x0, y0, C - l0], [x0, y0, C + l0], [-x0, y0, C + l0]], t = [[-x1, y1, C - l1], [x1, y1, C - l1], [x1, y1, C + l1], [-x1, y1, C + l1]]; // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        g.ink('tile', 0xa8452c, { age: 0.35 }).quad(c[j], c[i], t[i], t[j]);
        g.solid(false).ink('teak', 0x8a6444, { q: 0 }).quad(...[c[i], c[j], t[j], t[i]].map(([a, b, d]) => [a, b - 0.14, d])).solid(true); // prettier-ignore
        g.ink('wash', 0xf0ece0).beam([c[i][0], y0 - 0.1, c[i][2]], [c[j][0], y0 - 0.1, c[j][2]], 0.1, 0.26);
        g.ink('tile', 0xb85a3c).beam(c[i], t[i], 0.26, 0.2);
      }
    };
    hip(X + 2.2, (B - A) / 2 + 2.2, y + H + 0.2, 8.4, (B - A) / 2 - 7, y + H + 3.6);
    g.ink('wash', 0xf0ece0, { age: 0.2 });
    for (const s of [-1, 1]) (g.box(s * 7.6, y + H + 3.1, C, 0.2, 1.5, B - A - 15.6), g.box(0, y + H + 3.1, C + s * ((B - A) / 2 - 7.8), 15.4, 1.5, 0.2)); // prettier-ignore
    hip(9.2, (B - A) / 2 - 6.2, y + H + 4.4, 0.05, (B - A) / 2 - 15, y + H + 8.6);
    g.ink('tile', 0xb85a3c).beam([0, y + H + 8.65, C - (B - A) / 2 + 15], [0, y + H + 8.65, C + (B - A) / 2 - 15], 0.36, 0.34);
    g.at(0, y + H - 0.2, A - 0.2, 180, 1, (g) => { P.sign(g.push().move(0, 0, 0.3), ['ศาลาสุขใจ', 'SALA SUKJAI'], 5, 0.8, { back: 0x7a2c1c, ink: 0xffe8c0, night: true }); g.pop(); }); // prettier-ignore
  });
  // round tables under it, white cloth, four chairs each
  const tables = [];
  for (let i = 0; i < 7; i++) for (const x of [-11, -3.4, 3.4, 11]) if (hash(i, x) > 0.12) tables.push([x + hash(i, x, 1) - 0.5, TOP + 0.16, A + 6 + i * 6.3, 90 * hash(i, x, 2), 1, 0xf2efe6]); // prettier-ignore
  P.copies('tables', { near: 45, close: 12, far: 260, solid: true }, (g) => {
    g.ink('cloth', 0xff00ff).round([[0.66, 0.3], [0.6, 0.74], [0, 0.745]], g.sides(18, 8));
    if (g.fine) g.ink('china', 0xe8f0f4).round([[0.12, 0.75], [0.17, 0.79]], 12);
    for (let a = 0; a < 4; a++)
      g.at(Math.sin((a * PI) / 2) * 1.05, 0, Math.cos((a * PI) / 2) * 1.05, a * 90 + 180, 1, (g) => {
        g.ink('teak', 0x7a5236).box(0, 0.42, 0, 0.42, 0.04, 0.42, { under: true }).box(0, 0.46, -0.2, 0.42, 0.5, 0.03);
        if (g.fine) for (const x of [-1, 1]) for (const z of [-1, 1]) g.beam([x * 0.18, 0, z * 0.18], [x * 0.18, 0.42, z * 0.18], 0.04, 0.04); // prettier-ignore
      });
  }, tables); // prettier-ignore
  const guests = tables.flatMap(([x, y, z, t], i) => [0, 1, 2, 3].filter((k) => hash(i, k, 9) < 0.5).map((k) => { const r = ((t + k * 90) * PI) / 180; return [x + 1.05 * Math.sin(r), y + 0.46, z + 1.05 * Math.cos(r), t + k * 90 + 180]; })); // prettier-ignore
  P.seat(guests, { hours: [10.5, 20.5] });
  // ---- benches in the bays, those who sell crackling for the birds ----
  const SEATS = [81.5, 171.5, 262].flatMap((m) => [-1, 1].flatMap((s) => [-6, 0, 6].map((z) => [s * 9.4, TOP, m + z, s * 90])));
  P.part('benches', { near: 60, close: 14, far: 300 }, (g) => SEATS.forEach(([x, y, z, a]) => g.at(x, y, z, a, 1, (g) => bench(g, 1.8, 'terrazzo')))); // prettier-ignore
  const seats = SEATS.filter(([x, , z]) => hash(x, z) < 0.6 && !(x < 0 && z < 90)).map(([x, y, z, a]) => [x, y + 0.46, z, a]);
  P.seat(seats, { hours: [15.5, 19] });
  P.part('stalls', { near: 70, close: 14, far: 400 }, (g) => {
    g.at(5.7, TOP, 150, -90, 1, (g) => stall(g, 2, { goods: 'food', cover: 'parasol', colour: 0xd84a3a }));
    g.at(-5.7, TOP, 236, 90, 1, (g) => stall(g, 2, { goods: 'food', cover: 'parasol', colour: 0x2f7ab0 }));
    g.at(19, TOP, 362, -90, 1, (g) => stall(g, 2.2, { goods: 'fruit', cover: 'awning', colour: 0x3a8a6a }));
  });
  // people at the rail, looking out
  for (const [x, z, n, r, t] of [[-5.3, 200, 4, 2, -90], [5.3, 214, 5, 2, 90], [9.2, 262, 4, 2.1, 90], [-5.3, 292, 5, 2, -90], [5.2, 318, 5, 2.1, 90], [-18.6, 360, 6, 3, -90], [18.6, 350, 6, 3, 90], [38.5, 418, 7, 4, 90], [8, 447, 7, 3.6, 0]]) P.crowd(x, z, n, r, { y: TOP, turn: t, hours: [15.8, 18.7], snap: { share: 0.35 } }); // prettier-ignore
  P.walk(
    [
      [4, TOP, 6],
      [4, TOP, 330],
      [12, TOP, 380],
    ],
    { width: 2, perMetre: 0.03, hours: [7, 20] },
  );
  P.walk(
    [
      [-4, TOP, 330],
      [-4, TOP, 6],
    ],
    { width: 2, perMetre: 0.03, hours: [7, 20] },
  );
  P.sound('water', 0, 1, 260, { r: 160, gain: 0.5 });
  P.point({ id: 'bay', name: 'A bay of the pier', local: 'ระเบียงสะพานสุขตา', x: -9.9, z: 78.5, y: TOP, r: 4, kind: 'view', about: 'The gulls sit within reach of the hand here, and look the other way.' }); // prettier-ignore
  P.point({ id: 'end', name: 'The end of the pier', local: 'ปลายสะพานสุขตา', x: -40, z: 427, y: TOP, r: 4, kind: 'view', about: 'Nothing but the gulf from here on. In the west the sun goes down behind the mouth of the Chao Phraya.' }); // prettier-ignore
}
