// The rocket feast of Yasothon in the park of Phaya Thaen. From the open map: the oval field, the road round it, the ponds. From descriptions: rockets of
// honour on wagons, rockets that fly from tall ramps with a tail of bamboo, dancers and long drums, mud for whoever built one that stays. Guessed: where
// the ramps, the ropes, the stalls and the mud are, how many come. In truth the wagons go through the town a day earlier; here all of it is one afternoon.
// The clock says where everybody is (way.js, times.js). Near the eye they are people (js/th/folk), further off doubles of the kit take their places.
import { country, guests } from '../andaman-life.js';
import { shed, stall } from '../kit/houses.js';
import { double, rope } from '../ubon-candles/figures.js';
import { between, GO, head, L, lane, PACE } from './way.js';
import { crew, DIR, fire, HIGH, now, OUT, RAMP, rocket, TENT, losers, TOP, climb } from './times.js';
import { flier, NAMES, WAGONS } from './wagons.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, abs, atan2, asin, max, min } = Math;
const HOURS = [9, 17.6], GONE = [0, -60, 0, 0, 0.001], deg = 180 / PI; // prettier-ignore
const N = WAGONS.length,
  GAP = 37,
  ROPE = [4.9, 12.1]; // metres from wagon to wagon; the ropes before one // prettier-ignore
/** the mud: its middle, how long, how wide */
export const MUD = { x: 25, z: 57, a: 6.2, b: 4.1 };
const SCREEN = [41, 66]; // behind it is the hose
const SHIRTS = [0x44567c, 0x8a3a3a, 0xc8b890, 0x3f6a5a, 0xb07a3a, 0x5a4a6a],
  SKIRTS = [0x7a1f4a, 0x9a4a1c, 0x1f5f4a, 0x4a2060]; // as in ubon-candles/dance.js // prettier-ignore
// who goes with a wagon: what they do, metres before its middle, metres to the left
const WITH = [
  ...[6.4, 8, 9.6, 11.2].flatMap((s, i) => [['rope', s, 0.78 + 0.04 * i], ['rope', s + 0.3, -0.78 - 0.03 * i]]),
  ...[0, 1, 2, 3].flatMap((i) => [['fon', 14.6 + i * 1.9, 0.95], ['fon', 14.6 + i * 1.9, -0.95]]),
  ['drum', 23, 0.95], ['drum', 23.5, 0], ['drum', 23, -0.95],
]; // prettier-ignore
const KINDS = ['rope', 'fon', 'drum'];
const CREW = [-5.4, -2.4, 0.6].flatMap((s) => [
  [s, 0.42],
  [s, -0.42],
]); // along the rocket on their shoulders, beside it // prettier-ignore
// from the tent to the ramp
const [ux, uz, far] = ((x, z) => ((l) => [x / l, z / l, l])(hypot(x, z)))(RAMP[0] - TENT[0], RAMP[1] - TENT[1]);
const ease = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x));
export function build(P) {
  const wagons = WAGONS.map((f, i) => P.copies(NAMES[i], { near: 52, close: 12, far: 500, solid: false }, f, [GONE]));
  const ropes = P.copies('ropes', { near: 40, close: 10, far: 90, solid: false, cast: false }, (g) => rope(g, ROPE[1] - ROPE[0]), Array(N).fill(GONE)); // prettier-ignore
  const people = [...KINDS, 'push'].map((k, i) => P.copies('doubles, ' + k, { near: 26, far: 240, solid: false }, (g) => double(g, k), Array(i < 3 ? N * WITH.filter((w) => w[0] === k).length : CREW.length).fill(GONE))); // prettier-ignore
  const drops = P.copies('mud that flies', { near: 30, far: 90, solid: false, cast: false }, (g) => g.ink('mud', 0x543720).ball(0, 0, 0, 0.024, 0.03, 0.024, 5), Array(28).fill(GONE)); // prettier-ignore
  const index = KINDS.map(() => 0);
  const all = WAGONS.flatMap((_, i) => WITH.map(([kind, s, d], j) => ({ i, j, kind, s, d, k: KINDS.indexOf(kind), row: index[KINDS.indexOf(kind)]++ }))); // prettier-ignore
  CREW.forEach(([s, d], j) => all.push({ i: 0, j, kind: 'crew', s, d, k: 3, row: j }));
  const ground = P.ground(RAMP[0], RAMP[1]);
  // ---- the rocket itself ----
  P.moves('the rocket', { at: [RAMP[0], ground, RAMP[1]], far: 3000 }, flier, (o, time) => {
    const r = rocket(now(time)), y0 = ground; // prettier-ignore
    if (r.fly >= 0) {
      const h = climb(r.fly), s = ease((TOP - r.fly) / 3); // prettier-ignore
      o.position.set(RAMP[0] + DIR[0] * (HIGH + h), y0 + DIR[1] * (HIGH + h), RAMP[1] + DIR[2] * (HIGH + h));
      return void (aim(o, DIR), o.scale.setScalar(max(0.001, s)));
    }
    o.scale.setScalar(1);
    // lying on their shoulders it points to the ramp, its tail behind; then they walk its nose up
    const k = r.up, d = [ux * (1 - k) + DIR[0] * k, k * DIR[1], uz * (1 - k) + DIR[2] * k], l = hypot(...d); // prettier-ignore
    for (let i = 0; i < 3; i++) d[i] /= l;
    const q = -(1 - r.way) * far, low = 1.52 * (1 - ease(k * 3)) + 0.15, up = 10 + r.high * (HIGH - 10); // prettier-ignore
    o.position.set(RAMP[0] + ux * q + d[0] * up, y0 + low + d[1] * up, RAMP[1] + uz * q + d[2] * up);
    aim(o, d);
  });
  // ---- who moves ----
  let D = null, folk = null, shown = false, smoke = null, V = null; // prettier-ignore
  const near = new Map();
  P.here(() => {
    if (D || typeof document === 'undefined') return;
    D = {};
    import('./people.js').then((m) => (D = m)).catch((e) => console.error('yasothon', e.message));
    import('./visit.js').then((m) => (V = m)).catch((e) => console.warn('yasothon', e.message));
    import('./trail.js').then((m) => (smoke = m.trail(P, [RAMP[0] + DIR[0] * HIGH, ground + DIR[1] * HIGH, RAMP[1] + DIR[2] * HIGH]))).catch((e) => console.error('yasothon', e.message)); // prettier-ignore
  }); // prettier-ignore
  P.tick((dt, eye, time, hour) => {
    const T = now(time), { since, dud } = fire(T); // prettier-ignore
    smoke?.set(since, !dud);
    V?.hear(P, since, dud, [
      [RAMP[0], ground + HIGH, RAMP[1]],
      [4, 1.5, 49],
      [MUD.x, 0.5, MUD.z],
    ]);
    const day = hour >= HOURS[0] && hour < HOURS[1];
    if (!day) {
      if (shown) for (const c of [...wagons, ropes, ...people, drops]) for (let i = 0; i < c.n; i++) c.set(i, GONE);
      for (const p of near.values()) p.api.remove();
      near.clear();
      shown = false;
      return;
    }
    shown = true;
    const [S, f] = head(time), go = f < GO, at = (i) => S - i * GAP, C = crew(T); // prettier-ignore
    for (let i = 0; i < N; i++) {
      const [x, z, t] = between(at(i) - 2.4, at(i) + 2.4), [u, v, w] = between(at(i) + ROPE[0], at(i) + ROPE[1]); // prettier-ignore
      wagons[i].set(0, [x, P.ground(x, z), z, t, 1]);
      ropes.set(i, [u, P.ground(u, v), v, w, 1]);
    }
    V?.aside(P, dt, at, N);
    const most = P.small ? 6 : 14, reach = P.small ? 14 : 20; // prettier-ignore
    for (const [n, q] of all.entries()) {
      const own = sin(n * 2.4 + 1); // prettier-ignore
      if (q.kind === 'crew') {
        const s = -(1 - C.at) * far + 8 + q.s,
          side = q.d * (C.back ? 1.8 + 0.8 * own : 1);
        [q.x, q.z, q.t] = [RAMP[0] + ux * s + uz * side, RAMP[1] + uz * s - ux * side, atan2(ux, uz) * deg + (C.back ? 180 : 0)];
      } else [q.x, q.z, q.t] = lane(at(q.i) + q.s + (q.kind === 'fon' ? 0.12 : 0.06) * own, q.d + 0.05 * own);
      q.far = hypot(q.x - eye.x, q.z - eye.z) - (near.has(n) ? 2.5 : 0);
    }
    // the nearest are people; who is one already stays it a little longer
    const real = new Set(folk && D?.look ? all.map((q, n) => n).filter((n) => all[n].far < reach).sort((a, b) => all[a].far - all[b].far).slice(0, most) : []); // prettier-ignore
    for (const [n, q] of all.entries()) {
      const { x, z, t } = q, y = P.ground(x, z), team = q.kind === 'crew'; // prettier-ignore
      const turn = t + (q.kind === 'fon' && !go ? (q.d > 0 ? 1 : -1) * 50 * ease((f - GO) / 3) * ease((54 - f) / 2) : 0);
      const act = team ? (C.back ? undefined : 'rocket carry') : `candle ${q.kind}${q.kind !== 'rope' ? '' : q.d > 0 ? 'R' : 'L'} ${go ? 'go' : 'stand'}`; // prettier-ignore
      let p = near.get(n);
      if (real.has(n)) {
        const c = country(P, x, y, z, turn);
        if (!p) near.set(n, (p = { id: 'yasothon ' + n, act, api: folk.put({ ...c, id: 'yasothon ' + n, same: true, mute: true, star: 16, act, ...(team ? D.look('push', 2, q.j) : D.look(q.kind, q.i, q.j)) }) })); // prettier-ignore
        p.api.move(c.E, c.N, c.y, c.yaw);
        if (p.act !== act) p.api.act((p.act = act));
      } else if (p) {
        p.api.remove();
        near.delete(n);
        p = null;
      }
      const there = p && (folk.minds?.get(p.id)?.shown ?? 0) > 0.5, b = (time / 1.24 + n * 0.01) * PI * 2, step = team ? C.walk : 1; // prettier-ignore
      const colour = q.kind === 'fon' ? SKIRTS[q.i] : q.kind === 'drum' ? 0x27365a : SHIRTS[(q.i * 3 + q.j) % 6];
      people[q.k].set(q.row, there ? GONE : [x, y + 0.02 * step * abs(sin(b)), z, turn + (q.kind === 'fon' ? 9 : 4) * step * sin(b), 0.95 + 0.04 * sin(n), colour]); // prettier-ignore
    }
    // a handful of mud now and then, for as long as somebody sits in it; a great splash when they jump in
    const m = losers(T);
    for (let i = 0; i < drops.n; i++) {
      const first = m >= 9 && m < 10.6, k = first ? (m - 9) / 1.6 : (((time * 0.31 + i * 0.618) % 1) * 3.2 - 1.1) / 1.1, a = i * 2.4 + (first ? 0 : 5 * sin(i)); // prettier-ignore
      if (m < 9 || m > OUT - 24 || k <= 0 || k >= 1) { drops.set(i, GONE); continue; } // prettier-ignore
      const o = first ? 0.6 : 2, v = (first ? 2.6 : 1.7) * (0.5 + 0.5 * abs(sin(i * 5.1))), w = first ? 4.6 : 3.1; // prettier-ignore
      drops.set(i, [MUD.x + o * cos(i * 1.6) + v * k * cos(a), 0.1 + (first ? 0.1 : 0.7) + w * k * (1 - k) * (0.6 + 0.5 * abs(cos(i))), MUD.z + 0.7 * o * sin(i * 1.6) + v * k * sin(a), i * 50, 1 + 0.8 * abs(sin(i * 3.3))]); // prettier-ignore
    }
  });
  guests(P, [16, 62], HOURS, (f, say, own) => {
    folk = f;
    own({ remove: () => { for (const p of near.values()) p.api.remove(); near.clear(); folk = null; } }); // prettier-ignore
    // at the rope before the arrival: they follow the rocket with their eyes
    const roles = ['farmer', 'weaver', 'elder', 'visitor', 'farmer', 'weaver'];
    WATCH.slice(0, P.small ? 5 : 10).forEach(([x, z], i) => say({ ...country(P, x, P.ground(x, z), z, 180 + 6 * sin(i * 3)), id: 'yasothon watch ' + i, role: roles[i % 6], seed: (i * 0.618 + 0.1) % 1, star: 6, act: 'rocket watch' })); // prettier-ignore
  });
  mud(P);
  field(P);
  fair(P);
  P.moving = [
    { kind: 'rocket drums', r: 40, at: (time) => { const S = head(time)[0]; return WAGONS.map((_, i) => lane(S - i * GAP + 23).slice(0, 2)); } },
  ]; // prettier-ignore
}
/** +y of the model towards d */
function aim(o, [x, y, z]) {
  o.rotation.set(atan2(z, y), 0, -asin(max(-1, min(1, x))));
}
const WATCH = [[5.6, 49.2], [7.2, 48.6], [9.4, 47.4], [2.2, 47.6], [0.4, 48.4], [12.6, 47.7], [14.4, 46.6], [-3.4, 47.2], [-5.0, 48.4], [16.4, 48.6]]; // prettier-ignore

// ---- the mud, and those who go into it ----
function mud(P) {
  const { x, z, a, b } = MUD;
  P.part('the mud', { near: 70, close: 16, solid: false }, (g) => {
    const n = g.close ? 44 : g.level ? 26 : 12, y = P.ground(x, z + b + 3), rim = (t) => 1 + 0.07 * sin(t * 3 + 1) + 0.05 * sin(t * 5); // prettier-ignore
    g.ink('mud', 0x543720, { age: 0.1 }).sheet((u, v) => { const t = (u - 0.5) * 2 * PI, r = rim(t) * (1 - v); return [x + (a * r + 0.35) * sin(t), y - 0.04 + 0.03 * sin(r * 23 + 2 * t) * (g.close ? 1 : 0), z + (b * r + 0.35) * cos(t)]; }, n, g.level ? 8 : 3); // prettier-ignore
    // the bank they threw up when they dug it, wet inside, dry on top
    g.ink('mud', 0x7a5a3a, { age: 0.5 }).sheet((u, v) => { const t = (u - 0.5) * 2 * PI, r = rim(t), o = 0.97 * r + 0.22 * v * (1.2 + 0.3 * sin(t * 7)); return [x + (a * r + (o - r) * 4.2) * sin(t), y - 0.16 + 0.36 * sin(PI * min(1, v * 1.02)) * (0.8 + 0.25 * sin(t * 4)) - 0.06 * v, z + (b * r + (o - r) * 4.2) * cos(t)]; }, n, g.level ? 8 : 3); // prettier-ignore
  });
  // four men in the shirts of their village; clean until they jump
  const FROM = [[-1.5, 50.6], [-0.3, 51.4], [-2.6, 51.6], [0.6, 50.4]], IN = [[-2.6, -0.9], [0.1, 1.0], [2.4, -0.6], [0.4, -1.6]]; // prettier-ignore
  let D = null, folk = null, men = [], wet = null; // prettier-ignore
  const clear = () => { for (const m of men) m.remove(); men = []; }; // prettier-ignore
  P.here(() => typeof document !== 'undefined' && import('./people.js').then((m) => (D = m)).catch(() => {}));
  guests(P, [x, z], HOURS, (f, say, own) => {
    folk = f;
    own({ remove: () => { clear(); folk = null; wet = null; } }); // prettier-ignore
  }, (time) => {
    if (!D || !folk) return;
    const s = losers(now(time)), muddy = s >= 9; // prettier-ignore
    if (wet !== muddy || !men.length) {
      clear();
      men = FROM.map((_, i) => folk.put({ ...country(P, 0, 0, 0, 0), id: `yasothon builder ${muddy ? 'wet' : 'dry'} ${i}`, star: 14, mute: true, act: 'rocket watch', ...D.builder(i, muddy) })); // prettier-ignore
      men.forEach((m) => (m.did = 'rocket watch'));
      wet = muddy;
    }
    men.forEach((m, i) => {
      const [fx, fz] = FROM[i], ix = x + IN[i][0], iz = z + IN[i][1]; // prettier-ignore
      let px = fx, pz = fz, y = P.ground(fx, fz), t = 180, act = 'rocket watch'; // prettier-ignore
      if (s >= 0 && s < 9) {
        const k = max(0, min(1, (s - 0.3 * i) / (8.7 - 0.3 * i))), j = ease((k - 0.88) / 0.12); // they run, and the last two metres they jump // prettier-ignore
        [px, pz, t, act] = [fx + (ix - fx) * k, fz + (iz - fz) * k, atan2(ix - fx, iz - fz) * deg, 'rocket run'];
        y = P.ground(px, pz) + 0.55 * sin(PI * j);
      } else if (muddy) {
        const k = max(0, min(1, (s - (OUT - 22) - i) / 17)); // prettier-ignore
        [px, pz, t, act, y] = [ix, iz, 180 + 40 * sin(i * 2.1), 'rocket mud', P.ground(ix, iz)];
        if (k > 0) ([px, pz, t, act] = [ix + (SCREEN[0] - ix) * k, iz + (SCREEN[1] - 0.8 * i - iz) * k, atan2(SCREEN[0] - ix, SCREEN[1] - iz) * deg, 'rocket run']), (y = P.ground(px, pz)); // prettier-ignore
      }
      const c = country(P, px, y, pz, t);
      m.move(c.E, c.N, c.y, c.yaw);
      if (m.did !== act) m.act((m.did = act));
    });
  }); // prettier-ignore
}
// ---- the ramps, the tent, the rope that keeps everybody away ----
function ramp(g, h, lean) {
  // two bundles of long poles with rungs, held from behind and from the sides, all of bamboo and tied; a rag on top shows the wind
  const n = g.level ? 7 : 4, at = (x, y, z = 0) => [x + lean[0] * y, y, z + lean[2] * y]; // prettier-ignore
  const pole = (a, b, r) => g.tube([[...a, r], [...b, r * 0.62]], n); // prettier-ignore
  for (const s of [-1, 1]) {
    g.ink('plain', 0xb8a060, { age: 0.5 });
    for (const [x, z] of g.level ? [[0, 0], [0.17, -0.06], [0.06, -0.18]] : [[0.06, 0]]) pole(at(s * (0.72 + x), -0.4, z), at(s * (0.5 + x), h - x * 5, z), g.level ? 0.1 : 0.17); // prettier-ignore
    g.ink('plain', 0xa08a4c, { age: 0.6 });
    pole([s * 3.2, -0.3, -h * 0.36], at(s * 0.55, h * 0.86), 0.12);
    pole([s * 4.6, -0.3, 1.8], at(s * 0.6, h * 0.62), 0.1);
    pole([s * 2.0, -0.3, -h * 0.2], at(s * 0.62, h * 0.45), 0.09);
  }
  const m = Math.round(h / (g.level ? 0.7 : 2.1));
  g.ink('plain', 0xc4ae70, { age: 0.4 });
  for (let i = 1; i < m; i++) { const y = (i / m) * h, w = 0.95 - 0.2 * (y / h); g.tube([[...at(-w, y, 0.1), 0.055], [...at(w, y, 0.1), 0.055]], g.level ? 5 : 3); } // prettier-ignore
  // crosses between the poles, every fourth rung
  for (let y = 1; y + 2.8 < h; y += 2.8) for (const s of [-1, 1]) g.tube([[...at(-0.72 * s, y, -0.08), 0.04], [...at(0.68 * s, y + 2.8, -0.08), 0.04]], g.level ? 5 : 3); // prettier-ignore
  if (g.fine) for (let i = 2; i < m; i += 3) for (const s of [-1, 1]) g.ink('rope', 0xc8b48a).ball(...at(s * (0.76 - 0.2 * (i / m)), (i / m) * h, -0.04), 0.2, 0.09, 0.19, 7); // prettier-ignore
  g.ink('cloth', 0xd8342a, { age: 0.2 }).sheet((u, v) => at(0.5 + 1.7 * u, h + 0.1 - 0.7 * v - 0.25 * u * u, 0.18 * sin(u * 6 + v)), g.level ? 7 : 2, 2); // prettier-ignore
}
const RING = 50;
function field(P) {
  [
    [0, 21, 'ramp'],
    [-15, 17, 'second ramp'],
    [14, 14, 'small ramp'],
  ].forEach(([x, h, name], i) => {
    const X = RAMP[0] + x, Z = RAMP[1] - (i ? 4 : 0); // prettier-ignore
    P.part(name, { near: 130, close: 20 }, (g) => g.at(X + (i ? 0 : 0.0), P.ground(X, Z), Z - (i ? 0 : 0.35), 0, 1, (g) => ramp(g, h, [DIR[0] / DIR[1], 1, DIR[2] / DIR[1]]))); // prettier-ignore
  });
  // scorched earth under it
  P.part('burnt ground', { near: 60, close: 0, solid: false, cast: false }, (g) => {
    g.ink('mud', 0x4a4038, { age: 0.6 }).sheet((u, v) => { const t = (u - 0.5) * 2 * PI, r = (3.4 + 0.7 * sin(t * 3) + 0.4 * sin(t * 7)) * (1 - v), x = RAMP[0] + r * sin(t), z = RAMP[1] + 0.8 + r * cos(t); return [x, P.ground(x, z) + 0.03 * Math.min(1, v * 6), z]; }, g.level ? 26 : 10, 4); // prettier-ignore
  });
  const Tx = TENT[0] + ux * 7, Tz = TENT[1] + uz * 7, turn = atan2(ux, uz) * deg; // prettier-ignore
  P.part('tent of the crew', { near: 90, close: 18 }, (g) => g.at(Tx, P.ground(Tx, Tz), Tz, turn, 1, (g) => {
    shed(g, 7, 16, { h: 3, colour: 0x3a6a9a, posts: 5, age: 0.35 });
    // what waits for its turn lies on trestles
    for (const x of [-2.3, 2.3]) {
      g.ink('teak', 0x8a6a44, { age: 0.6 });
      for (const z of [-5, 0.5, 5]) g.box(x, 0, z, 1.1, 0.75, 0.12);
      for (const d of [-0.3, 0.3]) g.push().move(x + d, 0.92, 2.6).tilt(90), flier(g), g.pop(); // prettier-ignore
    }
  })); // prettier-ignore
  // the rope: posts with rags of cloth all round, open only towards the tent
  const posts = [], n = 44, west = atan2(TENT[0] - RAMP[0], TENT[1] - RAMP[1]); // prettier-ignore
  for (let i = 0; i <= n; i++) { const t = west + 0.05 + (i / n) * (2 * PI - 0.1), x = RAMP[0] + RING * sin(t), z = RAMP[1] + RING * 1.52 * cos(t) * (cos(t) > 0 ? 1.04 : 0.98); posts.push([x, z]); } // prettier-ignore
  // prettier-ignore
  posts.length && [0, 1, 2, 3].forEach((q) => P.part('rope round the field ' + (q + 1), { near: 60, close: 10 }, (g) => {
    const run = posts.slice((q * n) / 4, ((q + 1) * n) / 4 + 1);
    run.forEach(([x, z], i) => {
      const y = P.ground(x, z);
      g.ink('plain', 0xb09a58, { age: 0.4 }).tube([[x, y - 0.3, z, 0.035], [x, y + 1.12, z, 0.03]], g.level ? 6 : 3);
      const e = run[i + 1];
      if (!e) return;
      const Y = P.ground(...e), at = (k) => [x + (e[0] - x) * k, y + (Y - y) * k + 1.02 - 0.5 * k * (1 - k), z + (e[1] - z) * k];
      g.ink('rope', 0xd8cdb0).tube(Array.from({ length: g.level ? 6 : 2 }, (_, k) => [...at(k / (g.level ? 5 : 1)), 0.012]), 4);
      if (g.level) for (let k = 0; k < 5; k++) { const a = at((k + 0.4) / 5), b = at((k + 0.62) / 5), m = [(a[0] + b[0]) / 2, a[1] - 0.24, (a[2] + b[2]) / 2], c = [0xd8342a, 0xf0b828, 0xf2ede0][(i + k) % 3]; g.ink('cloth', c, { age: 0.2 }).tri(a, m, b).tri(b, m, a); }
    });
  }));
  // those who look on, all along the southern side
  for (const [x, z, c] of [[-29, 38, 7], [-19, 47, 7], [-11, 50.5, 6], [23, 45.5, 7], [33, 36, 7], [42, 22, 6], [-39, 25, 6]]) P.crowd(x, z + 2.6, c, 1.7, { turn: atan2(RAMP[0] - x, RAMP[1] - z) * deg, hours: HOURS, snap: { share: 0.45, hours: HOURS } }); // prettier-ignore
}
// ---- stalls, flags, a pavilion for the judges ----
function fair(P) {
  for (const [x, z, t, goods, i] of [[-14, 66, 180, 'fruit', 0], [-19, 65, 180, 'veg', 1], [-24, 63.6, 180, 'food', 2], [-29, 61.6, 180, 'fruit', 3]]) // prettier-ignore
    P.part('stall ' + (i + 1), { near: 60, close: 12 }, (g) => g.at(x, P.ground(x, z), z, t, 1, (g) => stall(g, 2.2, { goods, colour: [0xd84a3a, 0x2f7ac0, 0xe0a020, 0x3a9a5a][i], seed: i }))); // prettier-ignore
  P.crowd(-21, 60.6, 6, 3, { hours: HOURS });
  // the judges sit in the shade and look through their glasses how high it goes
  P.part('pavilion of the judges', { near: 80, close: 16 }, (g) => g.at(-44, P.ground(-44, 51), 51, 140, 1, (g) => {
    shed(g, 6, 9, { h: 3, colour: 0xd8a020, posts: 3, age: 0.2 });
    g.ink('cloth', 0xf2ede0).box(0, 0, -1.4, 0.9, 0.76, 6.4).ink('cloth', 0xb0281e).box(0, 0.76, -1.4, 0.96, 0.02, 6.5); // prettier-ignore
  })); // prettier-ignore
  // whole villages have come: shades with mats under them, families in groups on the grass, and rows along the road for the wagons
  const SHADES = [
    [-52, 66, -25],
    [8, 82, 3],
    [52, 44, 38],
    [66, 12, 58],
    [-66, 30, -48],
  ]; // x, z, which way: towards the ramp, more or less // prettier-ignore
  P.part('shades', { near: 110, close: 24 }, (g) => SHADES.forEach(([x, z, t], i) => g.at(x, P.ground(x, z), z, t, 1, (g) => {
    shed(g, 8, 5, { h: 2.7, colour: [0x3a78b0, 0xd8d4c4, 0xc8503a, 0x3a8a60, 0xd0a030][i], posts: 3, age: 0.3 });
    if (g.level) for (const [u, c] of [[-2.4, 0xb04a3a], [0.1, 0x4a7a9a], [2.5, 0xc09a3a]]) g.ink('carpet', c, { age: 0.3 }).box(u, 0.01, -0.2, 2.2, 0.025, 3); // prettier-ignore
  }))); // prettier-ignore
  for (const [x, z, t] of SHADES) {
    const a = (t * PI) / 180;
    P.crowd(x - 0.8 * sin(a), z - 0.8 * cos(a), 7, 2.2, { turn: t + 180, hours: HOURS });
  }
  for (const [x, z, c] of [[-34, 52, 5], [-9, 58, 5], [14, 66, 5], [38, 50, 4], [52, 26, 5], [-54, 44, 5], [-4, 76, 5]]) P.crowd(x, z, c, 2.2, { turn: atan2(RAMP[0] - x, RAMP[1] - z) * deg, hours: HOURS, snap: { share: 0.2, hours: HOURS } }); // prettier-ignore
  // on the inner side of the road, their backs to the field: s from where the wagons come to where they leave the southern bend
  for (let i = 0; i < 12; i++) { const [x, z, t] = lane(270 + i * 27, -6.8); P.crowd(x, z, 5, 1.9, { turn: t + 90, hours: HOURS, snap: { share: 0.4, hours: HOURS } }); } // prettier-ignore
  P.crowd(-44.5, 50.4, 4, 1.1, { turn: atan2(RAMP[0] + 44, RAMP[1] - 51) * deg, hours: HOURS });
  // where the hose is
  P.part('screen of bamboo', { near: 60, close: 12 }, (g) => g.at(SCREEN[0], P.ground(...SCREEN), SCREEN[1], 0, 1, (g) => {
    g.ink('bamboo', undefined, { age: 0.4 }).box(-0.8, 0, -1.9, 0.05, 1.9, 4.2).box(1.2, 0, -4, 4, 1.9, 0.05).box(1.2, 0, 0.2, 4, 1.9, 0.05); // prettier-ignore
    g.ink('plain', 0xb09a58); // prettier-ignore
    for (const [x, z] of [[-0.8, 0.2], [-0.8, -4], [3.2, 0.2], [3.2, -4]]) g.tube([[x, -0.3, z, 0.05], [x, 2.15, z, 0.045]], 6);
  })); // prettier-ignore
  // flags on tall bamboo along the road, bending under their own weight
  const poles = Array.from({ length: 24 }, (_, i) => lane((i * L) / 24 + 8, i % 2 ? 4.4 : -4.4));
  P.part('flags along the road', { near: 150, close: 0, solid: false }, (g) => {
    poles.forEach(([x, z, t], i) => g.at(x, P.ground(x, z), z, t, 1, (g) => {
      g.ink('plain', 0xb09a58, { age: 0.4 }).tube([[0, -0.3, 0, 0.05], [0.02, 3, 0, 0.042], [0.1, 5.4, 0, 0.03], [0.5, 6.7, 0, 0.018]], g.level ? 6 : 3); // prettier-ignore
      const c = [0xd8342a, 0xf0b828, 0x2f6fc0, 0x2f9a5a, 0xe07aa0][i % 5];
      for (const e of [0, 1]) g.ink('cloth', c, { age: 0.15 }).sheet((u, v) => { const w = e ? 1 - u : u, y = 5.6 - 3.4 * (1 - v); return [0.1 + 0.62 * w * (0.55 + 0.45 * v) + 0.05 * sin(v * 9 + i) * w, y, 0.09 * sin(v * 7 + w * 3 + i) * w]; }, g.level ? 4 : 1, g.level ? 9 : 3); // prettier-ignore
    })); // prettier-ignore
  });
  P.point({ id: 'rockets', name: 'The rockets of Yasothon', local: 'บั้งไฟยโสธร', x: 10, z: 50, r: 6, kind: 'view', about: { en: 'Powder in a tube, a tail of bamboo, and a wish for rain. Every few minutes one goes up; the crew is back behind the rope long before the fuse burns. If one stays on its ramp, look out for the men in blue shirts.', th: 'ดินปืนในกระบอก หางไม้ไผ่ กับคำขอฝน ไม่กี่นาทีก็ขึ้นหนึ่งลูก ช่างถอยกลับหลังเชือกนานก่อนชนวนติด ถ้าลูกไหนไม่ขึ้น ให้มองหาคนเสื้อสีน้ำเงิน' } }); // prettier-ignore
  P.sound('crowd', 4, 1.5, 54, { r: 60 });
}
