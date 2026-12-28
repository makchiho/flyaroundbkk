// The kilns of Sangkhalok at Ban Ko Noi. From the open map: the outline of the shelter over kilns 42 and 123, a hall at each end and a passage
// between them, and its place on the bank. From what is published: kiln upon kiln (six of brick over one of clay; of nineteen in all), their form, the older
// kiln dug into the bank (8 by 4 m, its walls 10 cm of clay, no pit for the fire), stands like tubes, sand, sherds, what was painted on the dishes.
// Guessed: walls and roof of the shelter, which kiln lies in which hall and how, every other measure, the pieces on the tables, and the kiln that is fired outside at dusk.
import { country, guests } from '../andaman-life.js';
import { dice, rubble } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
import * as K from './kiln.js';
import * as W from './pots.js';
import { light } from './light.js';
import { low } from '../../play/low.js';
import { bank as river } from './bank.js';
export { place } from './place.js';
const { sin, cos, PI, max, min, abs, hypot, exp } = Math;
const F = 1.5; // the floor of the shelter over the bank
const mix = (a, b, t) => a + (b - a) * t,
  ease = (a, b, x) => ((t) => t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a)))),
  wave = (x, z) => sin(x * 1.9 + z * 0.7) * cos(z * 2.3 - x * 0.6) + 0.5 * sin(x * 4.7 - z * 3.1);
// the pits in the floor: x0, x1, z0, z1
const EAST = [12.2, 27.9, -10.9, 1.9], WEST = [-27.6, -18.4, 4.2, 11]; // prettier-ignore
// the kiln one looks into, the one that is fired: x, y, z of its mouth
const OLD = [15.7, 0.12, -2.2], NEW = [-9, 0.06, 23]; // prettier-ignore
// where its vault has fallen in, and the glass in the roof that lights it: [x0, x1, how far up the roof, to]
const HOLE = [3.4, 6.8, 0.62], PANE = [21.4, 26.9, 0.5, 0.9]; // prettier-ignore
const CLAY = [-27, 0.35, 7.6]; // the kiln of clay: its low end
const clay = (s) => 1.72 * max(0, 1 - ((s - 3.9) / 4.15) ** 2 * (s < 3.9 ? 0.72 : 0.94)) ** 0.62; // half its breadth
const FEET = [{ at: [14.4, 0.32, -7.6], turn: 3, seed: 3 }, { at: [27.2, 0.5, -9.1], turn: 171, seed: 5 }, { at: [13.6, 0.12, -5.6], turn: 13, seed: 8 }]; // prettier-ignore
const into = ({ at: [x, , z], turn }, X, Z) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), a = X - x, b = Z - z; return [a * c - b * s, a * s + b * c]; }; // prettier-ignore
const from = ({ at: [x, , z], turn }, s, d) => { const c = cos((turn * PI) / 180), k = sin((turn * PI) / 180); return [x + s * c + d * k, z - s * k + d * c]; }; // prettier-ignore
const inPit = ([x0, x1, z0, z1], x, z, m = 0.1) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m;

/** the earth in the eastern pit, as the diggers left it */
function dug(x, z) {
  const s = x - OLD[0], d = z - OLD[2]; // prettier-ignore
  if (K.within(s, d, 0.13)) return OLD[1] + K.bed(max(0, s)) - 0.35;
  const near = K.away(s, d), back = ease(15.7, 18.2, x), side = min(x - EAST[0], EAST[1] - x, z - EAST[2], EAST[3] - z); // prettier-ignore
  const low = 0.1 + 0.42 * ease(15.2, 17.5, x) + 0.25 * ease(-4.6, -7.5, z) * back, high = 0.25 + 0.95 * K.bed(max(0, s)); // prettier-ignore
  const y = mix(low, max(low, high), back * exp(-((near / 1.1) ** 2))) + 0.035 * wave(x, z) * back;
  return min(y, 1.32 + max(0, side - 0.4) * 0.8);
}
/** the earth round the kiln outside: heaped against it, so that it holds the heat */
function heap(x, z) {
  const s = x - NEW[0], d = z - NEW[2]; // prettier-ignore
  if (K.within(s, d, 0.13)) return NEW[1] + K.bed(max(0, s)) - 0.35;
  const near = K.away(s, d), tall = 0.95 * ease(0.1, 3, s) + 0.62 * K.bed(max(0, s)); // prettier-ignore
  return tall * exp(-((near / 1.75) ** 2)) * (1 + 0.05 * wave(x, z)) - 0.06 - 0.16 * ease(2.6, 4.2, near);
}
/** round the kiln of clay the floor is the bank itself; inside it falls to the bed of the kiln */
function bank(x, z) {
  const s = x - CLAY[0], w = clay(min(7.9, max(0.1, s))), d = abs(z - CLAY[2]); // prettier-ignore
  return s > -0.3 && s < 8.3 && d < w + 0.3 ? CLAY[1] + 0.1 * s : 1.3 + 0.03 * wave(x, z);
}
const field = (g, [x0, x1, z0, z1], f, step) =>
  g.sheet((u, v) => { const x = mix(x0, x1, u), z = mix(z1, z0, v); return [x, f(x, z), z]; }, (x1 - x0) / step, (z1 - z0) / step, { E: false }); // prettier-ignore

/** a wall from a to b ([x, z]), its outer face on the right of the way, from y0 to y1, with openings [from, to, y0, y1] in metres along it */
function wall(g, a, b, y0, y1, holes = [], t = 0.3) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), turn = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; // prettier-ignore
  g.at(a[0], 0, a[1], turn, 1, (g) => {
    const box = (p, q, lo, hi) =>
      q - p > 0.01 && hi - lo > 0.01 && g.box((p + q) / 2, lo, t / 2, q - p, hi - lo, t, { under: true });
    let x = 0;
    for (const [p, q, lo, hi, slats] of holes) {
      box(x, p, y0, y1);
      box(p, q, y0, lo);
      box(p, q, hi, y1);
      x = q;
      if (slats && g.fine) {
        const c = g.c;
        g.ink('teak', 0x5a3d28, { age: 0.6 });
        for (let y = lo + 0.07; y < hi; y += 0.13) g.at((p + q) / 2, y, t / 2, 0, 1, (g) => (g.tilt(38), g.box(0, 0, 0, q - p, 0.025, 0.15, { under: true }))); // prettier-ignore
        g.c = c;
      }
    }
    box(x, l, y0, y1);
  });
}
const slits = (l, y, n, w = 1.3) => Array.from({ length: n }, (_, i) => { const m = (l * (i + 0.5)) / n; return [m - w / 2, m + w / 2, y, y + 0.62, true]; }); // prettier-ignore
/** a roof with its ridge along x. open: [x0, x1, u0, u1] where light falls in, u 0 at the eaves .. 1 at the ridge on the side of +z */
function lid(g, x0, x1, z0, z1, y, high, open = null) {
  const m = (z0 + z1) / 2, e = 0.75, X0 = x0 - 0.6, X1 = x1 + 0.6, half = (z1 - z0) / 2, k = high / half; // prettier-ignore
  const at = (x, u, s, up = 0) => [x, y - e * k + u * (high + e * k) + up, m + s * (half + e) * (1 - u)];
  const pane = (a, b, u, v, s) => {
    g.ink('tile', 0x9a5234, { age: 0.55 });
    const P = [at(a, u, s, 0.12), at(b, u, s, 0.12), at(b, v, s, 0.12), at(a, v, s, 0.12)];
    s > 0 ? g.quad(...P) : g.quad(P[1], P[0], P[3], P[2]);
    g.ink('teak', 0x4c3423, { age: 0.4 });
    const Q = [at(a, u, s), at(b, u, s), at(b, v, s), at(a, v, s)];
    s > 0 ? g.quad(Q[1], Q[0], Q[3], Q[2]) : g.quad(...Q);
  };
  for (const s of [1, -1]) {
    if (!open || s < 0) pane(X0, X1, 0, 1, s);
    else {
      const [a, b, u, v] = open;
      pane(X0, a, 0, 1, s);
      pane(b, X1, 0, 1, s);
      pane(a, b, 0, u, s);
      pane(a, b, v, 1, s);
      // its glass (js/th/sangkhalok/light.js lets the day through), frame, and bars across
      g.ink('plain', 0x9fb0b4, { p: 0.97 }).quad(at(a, u, s, 0.1), at(b, u, s, 0.1), at(b, v, s, 0.1), at(a, v, s, 0.1));
      g.ink('teak', 0x4c3423, { age: 0.4 });
      for (const w of [u, v]) g.beam(at(a, w, s, 0.1), at(b, w, s, 0.1), 0.12, 0.26);
      for (let i = 0; i <= 4; i++)
        g.beam(at(mix(a, b, i / 4), u, s, 0.1), at(mix(a, b, i / 4), v, s, 0.1), i % 4 ? 0.05 : 0.12, i % 4 ? 0.08 : 0.26);
    }
    g.ink('teak', 0x4c3423, { age: 0.5 });
    g.beam(at(X0, 0, s, 0.02), at(X1, 0, s, 0.02), 0.06, 0.24);
    for (const x of [X0, X1]) g.beam(at(x, 0, s, 0.03), at(x, 1, s, 0.03), 0.07, 0.28);
  }
  g.ink('tile', 0x8a4a30, { age: 0.6 }).tube([[X0 - 0.05, y + high + 0.14, m, 0.13], [X1 + 0.05, y + high + 0.14, m, 0.13]], 8); // prettier-ignore
  // trusses
  g.ink('teak', 0x5d4029, { age: 0.4 });
  if (g.fine)
    for (let i = 1, n = Math.round((x1 - x0) / 3.2); i < n; i++) {
      const x = mix(x0, x1, i / n);
      g.beam([x, y - 0.1, z0], [x, y - 0.1, z1], 0.14, 0.24);
      g.beam([x, y, m], [x, y + high - 0.1, m], 0.13);
      for (const s of [1, -1]) (g.beam([x, y - 0.05, m + s * half], [x, y + high - 0.12, m], 0.12, 0.18), g.beam([x, y + 0.05, m], [x, y + high * 0.5, m + (s * half) / 2], 0.1)); // prettier-ignore
    }
}
function gable(g, x, z0, z1, y, high, s, slat = true) {
  g.at(x, y, (z0 + z1) / 2, s * 90, 1, (g) => {
    const h = (z1 - z0) / 2;
    g.plate([[-h, -0.02], [h, -0.02], [0, high]], 0, 0.3, slat ? { holes: [[[-1, high * 0.3], [1, high * 0.3], [0.5, high * 0.62], [-0.5, high * 0.62]]] } : {}); // prettier-ignore
    if (slat && g.fine) { const c = g.c; g.ink('teak', 0x5a3d28, { age: 0.6 }); for (let v = 0.32; v < 0.62; v += 0.065) g.box(0, high * v, -0.15, 2.1 - (v - 0.3) * 3, 0.03, 0.16, { under: true }); g.c = c; } // prettier-ignore
  });
}
/** a rail along points [x, z] at the height y */
function rail(g, P, y) {
  g.ink('teak', 0x6a472c, { age: 0.35 });
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 1.7)); // prettier-ignore
    for (const h of g.fine ? [0.45, 0.92] : [0.92]) g.beam([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.09, h > 0.5 ? 0.07 : 0.05);
    for (let k = i ? 1 : 0; k <= n; k++) g.box(mix(a[0], b[0], k / n), y, mix(a[1], b[1], k / n), 0.08, 0.92, 0.08);
  }
}
const GONE = [0, -60, 0, 0, 0.001];
const BURNS = (h) => h >= 17.3 || h < 6.3;

export function build(P) {
  P.skin(light({ old: OLD, hole: HOLE, pane: PANE, eave: F + 4.1, high: 4.6, hall: [9.9, 30, -12.5, 4.5] }));
  // ---- the fire at dusk: said first, for the page has to run it ----
  const embers = P.copies('embers', { near: 40, close: 12, far: 200, solid: false, cast: false }, glut, [GONE]);
  const q = dice(3), TONGUES = []; // prettier-ignore
  for (let i = 0; i < 34; i++) { const x = 0.3 + 1.85 * q(); TONGUES.push([NEW[0] + x, NEW[1] + 0.06, NEW[2] + (q() * 2 - 1) * K.wide(x) * 0.62, 0.42 + 0.75 * q() * min(1, 0.4 + x), 0.6 + 0.7 * q()]); } // prettier-ignore
  for (const [z, h, w] of [[0, 0.8, 1.5], [0.2, 0.5, 1.1], [-0.2, 0.6, 1.2], [0.05, 0.45, 1]]) TONGUES.push([NEW[0] + 9.9, NEW[1] + 4.25, NEW[2] + z, h, w]); // prettier-ignore
  const fire = P.copies(
    'flames',
    { near: 30, close: 12, far: 260, solid: false, cast: false },
    flame,
    TONGUES.map(() => GONE),
  );
  let lit = null;
  P.tick((dt, eye, time, hour) => {
    const now = BURNS(hour);
    if (now !== lit) embers.set(0, now ? [...NEW, 0, 1] : GONE);
    // every tongue has a breath of its own
    if (now && hypot(eye.x - NEW[0], eye.z - NEW[2]) < 60)
      TONGUES.forEach(([x, y, z, h, w], i) => { const f = 1 + 0.2 * sin(time * (5.1 + (i % 5)) + i * 2.4) + 0.12 * sin(time * 13.3 + i * 5); fire.set(i, [x, y, z, i * 77 + 14 * sin(time * 3 + i), [w * (1.5 - 0.5 * f), h * f, w * (1.5 - 0.5 * f)]]); }); // prettier-ignore
    else if (now !== lit) TONGUES.forEach(([x, y, z, h, w], i) => fire.set(i, now ? [x, y, z, i * 77, [w, h, w]] : GONE));
    lit = now;
  });
  P.here((P) => {
    import('../market/smoke.js')
      .then((m) => {
        if (P.state === 'gone' || P.rough) return;
        const at = [[NEW[0] + 9.9, NEW[1] + 4.7, NEW[2], 1, 1], [NEW[0] + 9.9, NEW[1] + 5.4, NEW[2], 0.9, 1], [NEW[0] - 0.1, NEW[1] + 1.35, NEW[2], 0.3, 1]], s = m.smoke(P, at); // prettier-ignore
        let on = null;
        P.tick((dt, eye, time, hour) => {
          if (BURNS(hour) === on) return;
          on = BURNS(hour);
          at.forEach(([x, y, z], i) => s.set(i, x, on ? y : -900, z));
        });
      })
      .catch((e) => console.error('sangkhalok', e.message));
  });
  // two potters: one feeds the fire, one rakes the embers
  guests(P, [NEW[0] - 1.6, NEW[2]], [17.3, 23.6], (folk, say) => {
    say({
      id: 'sangkhalok fire',
      ...country(P, NEW[0] - 1.05, 0.06, NEW[2] + 0.62, 118),
      role: 'farmer',
      act: 'squat',
      star: 25,
    });
    say({
      id: 'sangkhalok rake',
      ...country(P, NEW[0] - 1.75, 0.06, NEW[2] - 0.75, 72),
      role: 'farmer',
      act: 'shovel',
      star: 25,
    });
  });
  river(P);
  P.flood(0xffd2a0, 0.5, 8, 2);
  // ---- the shelter ----
  P.part('floor', { near: 260 }, (g) => {
    const strip = (x0, x1, z0, z1) => g.box((x0 + x1) / 2, -0.8, (z0 + z1) / 2, x1 - x0, F + 0.8, z1 - z0);
    g.ink('tiles', 0x9c6a50, { age: 0.45 });
    const ring = ([X0, X1, Z0, Z1], [x0, x1, z0, z1]) => (strip(X0, x0, Z0, Z1), strip(x1, X1, Z0, Z1), strip(x0, x1, Z0, z0), strip(x0, x1, z1, Z1)); // prettier-ignore
    ring([9.9, 30, -12.5, 4.5], EAST);
    ring([-31.2, -15.5, -1.7, 12.4], WEST);
    strip(-15.5, 9.9, -1.7, 4.5);
    // steps up to both doors, and down into the pit to the mouth of the kiln
    g.ink('laterite', undefined, { age: 0.4 });
    for (let i = 0; i < 9; i++) {
      const y = F - ((i + 1) * F) / 10;
      g.box(-31.2 - 0.16 - i * 0.32, -0.3, 1.4, 0.33, y + 0.3, 3.6);
      g.box(30 + 0.16 + i * 0.32, -0.3, 1.6, 0.33, y + 0.3, 3);
    }
    g.ink('teak', 0x6a472c, { age: 0.5 });
    for (let i = 0; i < 7; i++) g.box(12.95, 0, EAST[3] - 0.15 - i * 0.29, 1.3, F - ((i + 1) * (F - 0.1)) / 8, 0.3);
  });
  P.part('walls', { near: 260, close: 30 }, (g) => {
    const skin = () => g.ink('wash', 0xdcc6a2, { age: 0.22 });
    const E = F + 4.1,
      L = F + 3; // the eaves of the halls and of the passage
    skin();
    // the passage; its walls end at those of the halls
    wall(g, [-15.5, 4.5], [9.9, 4.5], -0.6, L, slits(25.4, F + 2.15, 7));
    wall(g, [9.9, -1.7], [-15.5, -1.7], -0.6, L, slits(25.4, F + 2.15, 7));
    // the hall in the east
    wall(g, [9.9, 4.5], [30, 4.5], -0.6, E, slits(20.1, F + 2.9, 5));
    wall(g, [30, 4.5], [30, -12.5], -0.6, E, [[1.6, 4.2, F, F + 2.5], ...slits(17, F + 2.9, 4).slice(1)]);
    wall(g, [30, -12.5], [9.9, -12.5], -0.6, E, slits(20.1, F + 2.9, 5));
    wall(g, [9.9, -12.5], [9.9, 4.5], -0.6, E, [[10.8 + 0.3, 17 - 0.3, F, F + 2.75]]);
    // the hall in the west
    wall(g, [-31.2, -1.7], [-31.2, 12.4], -0.6, E, [[1.7, 4.5, F, F + 2.6], ...slits(14.1, F + 2.9, 3).slice(1)]);
    wall(g, [-31.2, 12.4], [-15.5, 12.4], -0.6, E, slits(15.7, F + 2.9, 4));
    wall(g, [-15.5, 12.4], [-15.5, -1.7], -0.6, E, [[7.9 + 0.3, 14.1 - 0.3, F, F + 2.75]]);
    wall(g, [-15.5, -1.7], [-31.2, -1.7], -0.6, E, slits(15.7, F + 2.9, 4));
    for (const [x, z0, z1, h, s] of [[30, -12.5, 4.5, 4.6, 1], [9.9, -12.5, 4.5, 4.6, -1], [-15.5, -1.7, 12.4, 3.8, 1], [-31.2, -1.7, 12.4, 3.8, -1]]) gable(g, x, z0, z1, E, h, s); // prettier-ignore
    // the lamp over the door
    if (g.fine) g.ink('iron', 0x3b3a36, { age: 0.4 }).beam([-31.2, F + 3.2, 1.4], [-31.8, F + 3.2, 1.4], 0.03).round([[0.17, F + 3.06], [0.05, F + 3.17], [0, F + 3.19]], 12, { at: [-31.75, 1.4] }); // prettier-ignore
    // a foot of laterite against the damp
    g.ink('laterite', undefined, { age: 0.5 });
    for (const [a, b] of [[[-15.5, 4.5], [9.9, 4.5]], [[9.9, -1.7], [-15.5, -1.7]], [[9.9, 4.5], [30, 4.5]], [[30, -12.5], [9.9, -12.5]], [[-31.2, 12.4], [-15.5, 12.4]], [[-15.5, -1.7], [-31.2, -1.7]]]) { const l = hypot(b[0] - a[0], b[1] - a[1]), k = b[0] > a[0] ? 1 : -1; g.box((a[0] + b[0]) / 2, -0.7, a[1] + k * 0.05, l + 0.2, 1.5, 0.22); } // prettier-ignore
  });
  P.part('roofs', { near: 300 }, (g) => {
    lid(g, 9.9, 30, -12.5, 4.5, F + 4.1, 4.6, PANE);
    lid(g, -31.2, -15.5, -1.7, 12.4, F + 4.1, 3.8);
    lid(g, -14.8, 9.2, -1.7, 4.5, F + 3, 1.6);
  });
  // ---- the kiln one looks into ----
  P.part('earth', { near: 120, close: 18 }, (g) => {
    g.ink('mud', K.EARTH, { age: 0.5, q: 0.3 });
    field(g, EAST, dug, 0.3);
    field(g, WEST, bank, 0.24);
  });
  low(P, [[14, -2.35, 1.6, 0.15, { en: 'Kneel and look in', th: 'ย่อตัวลงดูข้างใน' }]]);
  P.part('kiln 42', { near: 160, close: 20 }, (g) => g.at(...OLD, 0, 1, (g) => K.kiln(g, { hole: HOLE, high: 4.5, seed: 4 })));
  P.part('kilns below it', { near: 120, close: 16 }, (g) => {
    FEET.forEach((f, i) =>
      g.at(...f.at, f.turn, 1, (g) =>
        K.foot(g, { seed: f.seed, keep: (s, d) => {
          const [x, z] = from(f, s, d);
          if (!inPit(EAST, x, z, 0.3) || K.away(x - OLD[0], z - OLD[2]) < 0.2) return false;
          return FEET.slice(0, i).every((q) => !K.within(...into(q, x, z), 0.3)); // the later one was built through the older
        } }),
      ),
    ); // prettier-ignore
    g.at(OLD[0] + 5, OLD[1] + K.bed(5) + 0.05, OLD[2] + 0.35, 0, 1, (g) =>
      rubble(g, 1.1, 34, { seed: 5, size: 0.17, colour: K.BURNT, grass: 0 }),
    );
    g.at(17.4, 0.62, 0.7, 0, 1, (g) => rubble(g, 1, 16, { seed: 9, size: 0.18, colour: K.BRICK, grass: 0 }));
  });
  // ---- the older one: dug into the bank and plastered with clay, its roof fallen in ----
  P.part('kiln of clay', { near: 120, close: 16 }, (g) => {
    const N = 46, [X, Y, Z] = CLAY; // prettier-ignore
    const round = (u) => { const a = u * 2 * PI, s = 4 - 4 * cos(a); return [s, (a < PI ? 1 : -1) * max(0.28, clay(s))]; }; // prettier-ignore
    const lean = (v) => 1 - 0.07 * v * v, high = (u) => 1.22 + 0.13 * sin(u * 31) * sin(u * 17); // prettier-ignore
    const at = (u, v, out) => { const [s, d] = round(u), k = lean(v), y0 = 0.1 * s - 0.02; return [X + 4 + (s - 4) * k + (out * (s - 4)) / 4, Y + mix(y0, high(u) - 0.25, v), Z + d * k + out * Math.sign(d) * min(1, abs(d))]; }; // prettier-ignore
    g.ink('mud', 0x8a4a30, { age: 0.6 });
    g.sheet((u, v) => at(u, v, 0), N, 7, { ao: (u, v) => 0.55 + 0.45 * v, E: false });
    g.ink('mud', 0xa8694a, { age: 0.4 });
    g.sheet((u, v) => { const p = at(u, 1, 0), q = at(u, 1, 0.12 + 0.62 * v); return [mix(p[0], q[0], v), v > 0.4 ? mix(p[1], 1.28, (v - 0.4) / 0.6) : p[1], mix(p[2], q[2], v)]; }, N, 3, { E: false }); // prettier-ignore
    // the bed: sand, and black where the fire lay on the same floor as the pots
    const lay = (a, b, up) => g.sheet((u, v) => { const s = mix(a, b, u); return [X + s, Y + 0.1 * s + up + 0.02 * wave(s * 2, v * 5), Z + (clay(s) + 0.05) * (1 - 2 * v)]; }, (b - a) * 3, 8, { E: false }); // prettier-ignore
    g.ink('sand', 0x9a7d62, { age: 0.5 });
    lay(1.9, 7.95, 0.05);
    g.ink('mud', 0x6b594c, { age: 0.6 });
    lay(0.05, 1.95, 0.06);
  });
  const r = dice(21), stands = [], broken = [], bowls = []; // prettier-ignore
  for (const [s, y, d, q] of K.places(7)) {
    if (s > 3.7 && s < 6.6 && d > -0.7 && q < 0.8) continue; // under what fell in
    const at = [OLD[0] + s, OLD[1] + y - 0.03, OLD[2] + d];
    q < 0.62 ? stands.push([...at, q * 700, [1, 0.8 + 0.6 * r(), 1]]) : q < 0.8 && broken.push([...at, q * 900, 1]);
  }
  for (let s = 2.2; s < 7.3; s += 0.38)
    for (let d = -clay(s) + 0.3; d < clay(s) - 0.25; d += 0.38) {
      const q = r(), at = [CLAY[0] + s + 0.05 * r(), CLAY[1] + 0.1 * s + 0.02, CLAY[2] + d]; // prettier-ignore
      if (q < 0.14) continue;
      const k = 0.7 + 0.5 * r();
      stands.push([...at, q * 700, [1, k, 1]]);
      if (q > 0.62) bowls.push([at[0], at[1] + 0.26 * k, at[2], q * 500, 1]);
    }
  P.copies('stand', { near: 11, close: 3, far: 45, solid: false }, (g) => W.stand(g), stands);
  P.copies(
    'broken stand',
    { near: 9, close: 3, far: 40, solid: false },
    (g) => (g.move(0, 0.05, 0).tilt(82), W.stand(g, 0.17)),
    broken,
  );
  P.copies('bowl', { near: 10, close: 3, far: 45, solid: false }, (g) => W.bowl(g, 0.1), bowls);
  // ---- sherds everywhere, and what was spoilt ----
  const sherds = [[], [], [], []]; // prettier-ignore
  for (let i = 0; i < 1500 && sherds.flat().length < 620; i++) {
    const out = i % 4 === 3, x = out ? mix(-50, 66, r()) : i % 4 === 2 ? mix(WEST[0], WEST[1], r()) : mix(EAST[0], EAST[1], r()), z = out ? mix(6, 34, r()) : i % 4 === 2 ? mix(WEST[2], WEST[3], r()) : mix(EAST[2], EAST[3], r()); // prettier-ignore
    let y;
    if (out) {
      const s = x - NEW[0], d = z - NEW[2]; // prettier-ignore
      if (x < 32 && x > -33 && z < 13.4) continue;
      if (hypot(s, d) > 14 && r() < 0.55) continue;
      y = null;
      if (K.away(s, d) < 4.5) continue;
    } else if (x < 0) {
      const s = x - CLAY[0]; // prettier-ignore
      if (s > -0.2 && s < 8.3 && abs(z - CLAY[2]) < clay(s) + 0.4) continue;
      y = bank(x, z);
    } else {
      if (K.away(x - OLD[0], z - OLD[2]) < 0.15 || (x < 14.4 && z > -0.6)) continue;
      y = dug(x, z);
    }
    sherds[(r() * 4) | 0].push([x, (y ?? P.ground(x, z)) + 0.004, z, r() * 360, 0.7 + 0.9 * r()]);
  }
  [W.CELADON, W.PALE, W.BROWN, 0xa08468].forEach((c, i) => P.copies('sherd ' + i, { near: 12, close: 4, far: 42, solid: false, cast: false }, (g) => W.sherd(g, c, i % 3), sherds[i])); // prettier-ignore
  const spoilt = [[14.9, -4.4], [15.1, -5], [16.2, -5.5], [18.3, -10.2], [21.5, -5.2], [24, -10.3], [26.9, 0.9], [22.5, 1], [19.6, 1.1], [16.9, 0.4]].map(([x, z], i) => [x, dug(x, z) - 0.01, z, i * 77, 1 + 0.3 * r()]); // prettier-ignore
  for (const s of [0, 1]) P.copies('waster ' + s, { near: 12, close: 4, far: 50, solid: false }, (g) => (g.tilt(s ? 74 : 12), W.waster(g, s + 2, s ? 7 : 5)), spoilt.filter((_, i) => i % 2 === s)); // prettier-ignore
  // ---- rails, tables, benches ----
  P.part('rails', { near: 70, close: 14, solid: true }, (g) => {
    const [a, b, c, d] = EAST, [p, q, u, v] = WEST; // prettier-ignore
    rail(g, [[13.75, d + 0.12], [b + 0.12, d + 0.12], [b + 0.12, c - 0.12], [a - 0.12, c - 0.12], [a - 0.12, d + 0.12]], F); // prettier-ignore
    rail(g, [[p - 0.12, u - 0.12], [q + 0.12, u - 0.12], [q + 0.12, v + 0.12], [p - 0.12, v + 0.12], [p - 0.12, u - 0.12]], F); // prettier-ignore
  });
  P.part('tables', { near: 60, close: 9 }, (g) => {
    const table = (x0, x1) => {
      g.ink('teak', 0x5b3a22, { age: 0.25 }).box((x0 + x1) / 2, F + 0.74, 3.55, x1 - x0, 0.06, 0.9, { under: true });
      for (const x of [x0 + 0.2, x1 - 0.2]) for (const z of [3.2, 3.9]) g.box(x, F, z, 0.09, 0.74, 0.09);
      g.ink('cloth', 0x6b2f22, { p: 0 }).box((x0 + x1) / 2, F + 0.8, 3.55, x1 - x0 - 0.3, 0.012, 0.7);
    };
    table(-12.4, -5.6);
    table(2.2, 6.6);
    // the bowl with the two fish stands by itself
    g.ink('teak', 0x4a2e1b, { age: 0.2 }).box(-0.6, F, 3.5, 0.62, 0.84, 0.62, { top: 0.92 });
    for (const [x, y, z, r, kind] of W.DISHES) {
      g.push().move(x, y, z).tilt(-W.LEAN).move(0, -0.2 * r, 0); // prettier-ignore
      W.dish(g, r, kind === 4 ? W.CELADON : W.PALE, true);
      g.pop();
      if (g.fine) (g.ink('teak', 0x3a2415, { age: 0.2 }), g.both((h) => h.beam([x + 0.06, y - 0.16, z - 0.12], [x + 0.06, y - 0.02, z + 0.1], 0.015), x), g.beam([x - 0.07, y - 0.155, z - 0.1], [x + 0.07, y - 0.155, z - 0.1], 0.02)); // prettier-ignore
    }
    const on = (x, z, f) => g.at(x, F + 0.812, z, 0, 1, f);
    on(-10.1, 3.6, (g) => W.bottle(g, 0.27));
    on(-9.75, 3.75, (g) => W.bottle(g, 0.2, W.CELADON));
    on(-7.8, 3.65, (g) => W.box(g, 0.13));
    on(-7.5, 3.45, (g) => W.box(g, 0.1));
    on(-5.95, 3.7, (g) => W.stand(g, 0.34));
    on(-5.8, 3.5, (g) => W.stand(g, 0.2));
    on(2.5, 3.65, (g) => W.waster(g, 4, 8));
    on(4.2, 3.7, (g) => W.bottle(g, 0.3, W.CELADON));
    on(4.5, 3.5, (g) => W.bowl(g, 0.09, W.BROWN));
    on(6.3, 3.6, (g) => W.stand(g, 0.4));
  });
  P.part('boards', { near: 60 }, (g) => {
    const board = (x, y, z, turn, lines, w, h) => g.at(x, y, z, turn, 1, (g) => (g.ink('teak', 0x4a2e1b, { age: 0.3 }).box(0, -0.06, -0.045, w + 0.12, h + 0.12, 0.06, { under: true }), P.sign(g, lines, w, h, { back: 0xe9dfc6, ink: 0x4a2c18 }))); // prettier-ignore
    board(9, F + 1.05, -1.36, 0, ['เตาหมายเลข 42', 'KILN 42', 'kiln built upon kiln'], 1.7, 0.9);
    board(-24, F + 1.05, -1.36, 0, ['เตาดินขุด', 'KILN OF CLAY', 'the older kind, dug into the bank'], 1.9, 0.9);
    board(-3.4, F + 1.05, -1.36, 0, ['เครื่องสังคโลก', 'SANGKHALOK WARE', 'Sukhothai to Ayutthaya'], 2.2, 0.9);
    // by the way outside
    for (const [x, z, t, l, w] of [
      [-38, 5.6, -70, ['เตาสังคโลก บ้านเกาะน้อย', 'KILNS OF SANGKHALOK'], 2.6],
      [-15.4, 18.4, -80, ['อย่างที่เคยเป็น', 'AS IT WAS ONCE', 'a kiln fired at dusk'], 1.5],
    ]) {
      // prettier-ignore
      board(x, 0.95, z, t, l, w, 0.7);
      g.at(x, 0, z, t, 1, (g) => g.ink('teak', 0x4a2e1b, { age: 0.5 }).both((g) => g.box(w * 0.42, -0.2, -0.05, 0.1, 1.2, 0.09)));
    }
  });
  P.part('benches', { near: 60 }, (g) => {
    for (const [x, z, t] of [
      [-3.4, -0.95, 0],
      [3.4, -0.95, 0],
      [20, 3.7, 0],
    ])
      g.at(x, F, z, t, 1, (g) => bench(g, 1.8, 'teak'));
    for (const [x, z, t] of [
      [70, 2.2, 90],
      [70, 5, 90],
    ])
      g.at(x, P.ground(x, z), z, t, 1, (g) => bench(g, 1.8, 'teak'));
  });
  // ---- the kiln that is fired ----
  P.part('heap', { near: 170, close: 20 }, (g) => {
    g.ink('lawn', 0x6a6a3c, { p: 0.7, age: 0.4 });
    field(g, [NEW[0] - 1.6, NEW[0] + 14.6, NEW[2] - 6, NEW[2] + 6], heap, 0.42);
  });
  P.part('kiln at work', { near: 220, close: 20 }, (g) =>
    g.at(...NEW, 0, 1, (g) => K.kiln(g, { high: 4.7, seed: 9, grass: 0.3 })),
  );
  P.part('shelter of the potters', { near: 170, close: 16 }, (g) => {
    const [X, , Z] = NEW, x0 = X - 4.6, x1 = X - 0.5; // prettier-ignore
    g.ink('teak', 0x5f4730, { age: 0.7 });
    for (const x of [x0 + 0.3, x1 - 0.2]) for (const z of [Z - 2.5, Z + 2.5]) g.round([[0.08, -0.2], [0.07, 2.4]], 7, { at: [x, z] }); // prettier-ignore
    for (const z of [Z - 2.5, Z + 2.5]) g.beam([x0, 2.36, z], [x1, 2.36, z], 0.1);
    for (const x of [x0 + 0.3, x1 - 0.2]) (g.beam([x, 2.36, Z - 2.55], [x, 2.36, Z + 2.55], 0.1), g.beam([x, 2.36, Z], [x, 3.9, Z], 0.09)); // prettier-ignore
    g.ink('thatch', 0x8d7850, { age: 0.6 });
    for (const s of [1, -1]) g.at((x0 + x1) / 2, 0, Z, s > 0 ? 0 : 180, 1, (g) => { const l = (x1 - x0) / 2 + 0.3; g.quad([-l, 2.15, 3.3], [l, 2.15, 3.3], [l, 4.05, 0], [-l, 4.05, 0]).quad([l, 2.02, 3.3], [-l, 2.02, 3.3], [-l, 3.92, 0], [l, 3.92, 0]).quad([-l, 2.02, 3.3], [l, 2.02, 3.3], [l, 2.15, 3.3], [-l, 2.15, 3.3]); g.both((g) => g.quad([l, 2.02, 3.3], [l, 3.92, 0], [l, 4.05, 0], [l, 2.15, 3.3], { E: false })); }); // prettier-ignore
    // boards on which raw bowls dry
    for (const y of [0.5, 0.95]) { g.ink('teak', 0x7a5c3c, { age: 0.6 }).box(X - 3.2, y, Z - 2.1, 2.2, 0.035, 0.42, { under: true }); if (g.fine) for (let i = 0; i < 9; i++) g.at(X - 4.15 + i * 0.235, y + 0.035, Z - 2.1, 0, 1, (g) => W.bowl(g, 0.095, 0xb39a7c)); } // prettier-ignore
    for (const x of [X - 4.1, X - 2.3]) g.ink('teak', 0x5f4730, { age: 0.7 }).box(x, 0, Z - 2.1, 0.08, 0.95, 0.36);
  });
  const logs = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 13 - j; i++) logs.push([NEW[0] - 4.4 + (i + j * 0.5) * 0.17 + 0.02 * r(), 0.08 + j * 0.145, NEW[2] + 1.85 + 0.12 * r(), 0, [1, 1, 0.9 + 0.25 * r()]]); // prettier-ignore
  P.copies('firewood', { near: 26, far: 120, solid: true }, (g) => { g.ink('bark', 0x6b543c, { age: 0.5 }).tube([[0, 0, -0.6, 0.075], [0.02, 0.01, 0, 0.082], [0, 0, 0.6, 0.07]], 7, { cap: true }); g.ink('plain', 0xb08a5c, { age: 0.4 }); for (const s of [1, -1]) g.push().move(0, 0, s * 0.602).turn(s > 0 ? 0 : 180).tilt(90).round([[0.07, 0], [0, 0.001]], 7).pop(); }, logs); // prettier-ignore
  // ---- ways, trees, light, people ----
  P.part('ways', { solid: false, near: 180 }, (g) => {
    const way = (l, w, colour = 0x9a7a5c) => P.path(g, l, w, { mat: 'laterite', colour, ink: { age: 0.45, q: 0.3 }, lift: 0.05, step: 3, smooth: 4 }); // prettier-ignore
    way([[-164, 3], [-120, 2], [-80, 4], [-52, 3], [-34.2, 1.4]], 3); // prettier-ignore
    way([[-44, 3], [-36, 14], [-24, 21], [-13.8, 23]], 1.8); // prettier-ignore
    way([[33.2, 1.6], [46, 3], [60, 4], [74, 3.4], [86, 3.6], [91.2, 3.3]], 2.2); // prettier-ignore
    way([[36, 2], [30, 12], [22, 17], [10, 16.2], [-6, 16], [-13, 21]], 1.6); // prettier-ignore
  });
  // prettier-ignore
  for (const [k, x, z, h, w] of [['rain', -47, -19, 17], ['rain', 16, 34, 18], ['tamarind', -44, 25, 12], ['tamarind', 44, -14, 13], ['mango', -28, 30, 9], ['mango', 6, -24, 10], ['bamboo', 70, -12, 11], ['bamboo', 73, 14, 12], ['bamboo', 68, 30, 11], ['bamboo', 72, -34, 12], ['fig', 46, 38, 15], ['rain', -78, 20, 16], ['mango', -80, -14, 9], ['tamarind', -108, 14, 12], ['rain', -112, -16, 16], ['mango', -140, 16, 9], ['banana', -27, 34, 3.4], ['banana', -24.6, 35.5, 3], ['bamboo', -8, -22, 10], ['tamarind', 24, -28, 12]]) P.tree(k, x, z, h, w ? { wide: w } : {});
  P.lamp(17.2, F + 3.6, 0.8, 0.5, 0xffc98a, { spark: false });
  P.lamp(23.5, F + 3.6, -8.6, 0.35, 0xffc98a, { spark: false });
  P.lamp(-23, F + 3.4, 7.6, 0.45, 0xffc98a, { spark: false });
  P.lamp(-0.6, F + 2.6, 2.3, 0.4, 0xffdcae, { spark: false });
  P.lamp(-9, F + 2.6, 2.3, 0.3, 0xffdcae, { spark: false });
  P.lamp(OLD[0] + 9.9, OLD[1] + 3.4, OLD[2], 0.25, 0xffe2c0, { spark: false });
  P.lamp(NEW[0] - 0.9, 0.7, NEW[2], 0.42, 0xff8a3a, { spark: false });
  P.lamp(NEW[0] + 1.2, 1, NEW[2], 0.6, 0xff7a2a, { spark: false });
  P.lamp(-31.75, F + 3.02, 1.4, 0.4);
  P.crowd(8.5, 1.2, 3, 1, { y: F, turn: 90, hours: [9.3, 16.4] });
  P.crowd(-3, 1.4, 2, 0.9, { y: F, turn: 0, hours: [9, 16] });
  P.crowd(-23, 2.4, 2, 0.8, { y: F, turn: 0, hours: [9.5, 15.5] });
  P.sound('birds', 60, 4, 0, { r: 70 });
  P.sound('fire', NEW[0] - 0.4, 0.8, NEW[2], { r: 16 });
  const say = (id, name, local, x, z, y, r, kind, en, th) => P.point({ id, name, local, x, z, y, r, kind, about: { en, th } });
  say('mouth', 'The mouth of kiln 42', 'ช่องไฟเตาหมายเลข 42', 14.4, -2.2, 0.1, 1.6, 'view', 'Bend down: wood was pushed in here for days and nights. The flame leapt over the step, drew through the pots on their clay stands and went out by the chimney, where the light comes in now. When a kiln fell in, the next was built on top of it.', 'ลองก้มมองเข้าไป ช่างปั้นสุมฟืนตรงนี้ทั้งวันทั้งคืน เปลวไฟพุ่งข้ามธรณีเตา ผ่านภาชนะที่ตั้งบนกี๋ แล้วออกทางปล่องที่แสงส่องลงมา เมื่อเตาพังก็ก่อเตาใหม่ทับลงไป'); // prettier-ignore
  say('two-fish', 'The bowl with the two fish', 'ชามลายปลาคู่', -0.6, 2.4, F, 1.5, 'view', 'Two fish after each other’s tail, drawn with iron under the glaze in a few strokes. Dishes like this went by ship to Java, the Philippines and Japan.', 'ปลาสองตัวว่ายไล่หางกัน เขียนลายสีดำใต้เคลือบด้วยพู่กันไม่กี่เส้น เครื่องสังคโลกเช่นนี้ลงเรือไปไกลถึงชวา ฟิลิปปินส์ และญี่ปุ่น'); // prettier-ignore
  say('clay', 'The kiln of clay', 'เตาดินขุด', -23, 3.4, F, 2.4, 'view', 'Before they built with brick the potters dug their kilns into the bank and plastered them with clay a hand thick. Fire and pots shared one floor. The tubes in the sand carried one pot each.', 'ก่อนรู้จักก่อเตาอิฐ ช่างขุดเตาเข้าไปในตลิ่งแล้วฉาบผนังด้วยดินเหนียว ไฟกับภาชนะอยู่บนพื้นเดียวกัน กี๋ท่อที่ปักในทรายรองภาชนะได้อันละใบ'); // prettier-ignore
  say('fire', 'As it was once', 'อย่างที่เคยเป็น', -13.2, 23, 0, 3.4, 'view', 'At dusk this kiln burns as those of Ban Ko Noi burned five hundred years ago. It is how it was, not how it is: the last fires of Sangkhalok went out long ago.', 'ยามพลบค่ำเตานี้ลุกโชนดังที่เตาบ้านเกาะน้อยเคยลุกเมื่อห้าร้อยปีก่อน นี่คือภาพในอดีต ไม่ใช่ปัจจุบัน ไฟเตาสังคโลกดับไปนานแล้ว'); // prettier-ignore
  say('yom', 'The Yom', 'แม่น้ำยม', 88, 3.6, 0, 4, 'view', 'Clay, water and wood lay at the door, and the river carried the ware away. More than two hundred kilns stood along this bank; most are grassy mounds under the trees.', 'ดิน น้ำ และฟืนอยู่ใกล้มือ แม่น้ำพาเครื่องปั้นออกไปขาย ริมฝั่งนี้มีเตากว่าสองร้อยเตา ส่วนใหญ่ยังเป็นเนินดินใต้ร่มไม้'); // prettier-ignore
}
/** what glows under the flames */
function glut(g) {
  const r = dice(3);
  g.solid(false).ink('plain', 0xff5a14, { p: 0.7 });
  for (let i = 0; i < (g.fine ? 60 : 6); i++) g.at(0.1 + 1.95 * r(), 0.04, (r() - 0.5) * 1.3, r() * 360, 1, (g) => g.box(0, 0, 0, 0.08 + 0.12 * r(), 0.04 + 0.05 * r(), 0.07)); // prettier-ignore
}
/** a tongue of fire 1 m high; js/th/sangkhalok/light.js makes it lick */
function flame(g) {
  g.solid(false).ink('plain', 0xff9a3c, { p: 0.8 });
  g.sheet((u, v) => { const a = u * 2 * PI, w = 0.115 * sin(PI * v ** 0.62) ** 0.8 + 0.02 * (1 - v), b = 0.09 * sin(v * 3.6) * v; return [b + w * cos(a), v, -w * sin(a)]; }, g.fine ? 12 : 6, g.fine ? 10 : 4, { E: false }); // prettier-ignore
}
