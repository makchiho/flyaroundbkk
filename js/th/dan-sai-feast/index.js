// The procession of the masked ghosts round Wat Phon Chai: two giants of bamboo, thirty-two ghosts in two files, a rocket on its cart. The lane is
// that of the open map, and they go with the hall on their right. From general knowledge: giants, masks, bells, the rocket for rain. Guessed: the order,
// the way (the real one leads through the town), the number of ghosts, stalls and strings of flags.
// Where everybody is follows from the clock. Near the eye the dancers are people (js/th/folk), further off doubles of the kit take their places.
import { country, guests } from '../andaman-life.js';
import { bring } from '../folk/more.js';
import { stall } from '../kit/houses.js';
import { CLOTH, GHOSTS, mask, rags, THINGS } from '../dan-sai/mask.js';
import { dummy, pen, soft } from '../dan-sai/figure.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, floor, atan2, abs, max, min } = Math;
const SHOW = [[9.5, 11], [15.4, 17.6]], HOURS = [9, 18]; // prettier-ignore
const N = 32,
  ROUND = 46,
  GO = 29,
  PACE = 0.42; // as in js/th/dan-sai/dance.js: so long they go, then they stand and whirl // prettier-ignore
// the middle of the lane, clockwise seen from above
const LANE = [[-17.8, 1.4], [-14.8, -15.5], [-10.8, -23.5], [-2.3, -34.6], [4.1, -41.5], [9.8, -46.1], [16, -49.7], [20.1, -51.1], [37.6, -54.5], [48.6, -55.6], [62.6, -56], [61.3, 18.1], [53.3, 28.2], [49.2, 31.1], [42.4, 34.2], [36.9, 35.4], [15, 37], [7, 36.3], [-0.6, 34.1], [-7, 30.8], [-9.7, 28.2], [-12.3, 24.4], [-14.7, 18.5]]; // prettier-ignore
const LONG = LANE.map((p, i) => hypot(LANE[(i + 1) % LANE.length][0] - p[0], LANE[(i + 1) % LANE.length][1] - p[1]));
const L = LONG.reduce((a, b) => a + b, 0);
function on(s) {
  s = ((s % L) + L) % L;
  let i = 0;
  while (s > LONG[i] && i < LANE.length - 1) s -= LONG[i++];
  const a = LANE[i], b = LANE[(i + 1) % LANE.length], k = s / LONG[i]; // prettier-ignore
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
/** s metres along the lane, d metres to the left of its middle; the corners are cut -> x, z, the turn of whoever goes there */
export function lane(s, d = 0) {
  let x = 0, z = 0; // prettier-ignore
  for (let k = -3; k <= 3; k++) {
    const p = on(s + k * 1.2);
    ((x += p[0] / 7), (z += p[1] / 7));
  }
  const a = on(s - 3), b = on(s + 3), l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
  return [x + v * d, z - u * d, (atan2(u, v) * 180) / PI];
}
// how far the head of the procession has come; k: how far into the round, in seconds
const head = (time) => {
  const c = floor(time / ROUND), f = time - c * ROUND; // prettier-ignore
  return [((c * GO + min(f, GO)) * PACE) % L, f];
};
const GONE = [0, -60, 0, 0, 0.001];
export function build(P) {
  // ---- doubles, giants, the cart: they move, so they are asked for first ----
  const doubles = CLOTH.map((c, k) => P.copies('doubles ' + k, { near: 24, far: 260, solid: false }, (g) => dummy(g, k, false, c), Array(N / 8).fill(GONE))); // prettier-ignore
  const giants = [0, 1].map((k) => P.copies('giant ' + k, { near: 40, close: 10, far: 400, solid: false }, (g) => giant(g, k), [GONE])); // prettier-ignore
  const cart = P.copies('rocket', { near: 50, close: 10, far: 400, solid: false }, rocket, [GONE]);
  let D = null, shown = false; // prettier-ignore
  P.here(() => D || Promise.all([import('../dan-sai/dance.js'), bring(THINGS)]).then(([m]) => (D = m)).catch((e) => console.error('dan-sai-feast', e.message))); // prettier-ignore
  const near = new Map(); // ghost -> [who, act]
  let folk = null;
  P.tick((dt, eye, time, hour) => {
    const now = SHOW.some(([a, b]) => hour >= a && hour < b);
    if (!now) {
      if (shown) {
        doubles.forEach((c) => c.rows.forEach((_, i) => c.set(i, GONE)));
        for (const c of [...giants, cart]) c.set(0, GONE);
        shown = false;
      }
      return;
    }
    shown = true;
    const [S, f] = head(time), still = f >= GO; // prettier-ignore
    const put = (c, s, d, sway, y = 0) => {
      const [x, z, t] = lane(s, d);
      c.set(0, [x, P.ground(x, z) + y, z, t + sway, 1]);
    };
    giants.forEach((c, k) => put(c, S - k * 4.5, k ? -0.5 : 0.5, 9 * sin(time * 0.9 + k * 2), 0.05 * abs(sin(time * 2.53 + k))));
    put(cart, S - 66, 0, 0);
    for (let i = 0; i < N; i++) {
      const row = i >> 1, w = sin(i * 2.4 + 1), s = S - 11 - row * 3.1 - (i % 2) * 1.2 + 0.5 * w, d = (i % 2 ? 1 : -1) * (0.95 + 0.25 * sin(i * 1.7)) + 0.2 * sin(time * 0.31 + i); // prettier-ignore
      const [x, z, t] = lane(s, d), turn = t + (still ? (i % 2 ? 1 : -1) * 360 * (1 + (i % 3)) * ease((f - GO - 1 - (i % 4) * 0.4) / 13) : 0), y = P.ground(x, z), far = hypot(x - eye.x, z - eye.z); // prettier-ignore
      let q = near.get(i);
      const act = (still ? 'ghost hop ' : 'ghost go ') + (i % 8);
      if (folk && D && far < (q ? 30 : 25)) {
        const c = country(P, x, y, z, turn);
        if (!q) near.set(i, (q = { id: 'feast ghost ' + i, act, api: folk.put({ ...c, id: 'feast ghost ' + i, role: 'dancer', same: true, mute: true, star: 13, act, row: D.dress(i) }) })); // prettier-ignore
        q.api.move(c.E, c.N, c.y, c.yaw);
        if (q.act !== act) q.api.act((q.act = act));
      } else if (q) {
        q.api.remove();
        near.delete(i);
        q = null;
      }
      const there = q && (folk.minds?.get(q.id)?.shown ?? 0) > 0.5;
      const b = ((time + i * 0.17) / 1.24) * PI * 2; // the double hops and swings with the beat
      doubles[i % 8].set(i >> 3, there ? GONE : [x, y + 0.09 * abs(sin(b)), z, turn + 16 * sin(b), 1]);
    }
  });
  for (const [no, hours] of SHOW.entries()) {
    let men = [];
    guests(P, [20, -9], hours, (f, say, own) => {
      folk = f;
      own({ remove: () => { for (const q of near.values()) q.api.remove(); near.clear(); folk = null; } }); // prettier-ignore
      // four who draw the cart, two who push
      men = [[-61.2, -0.6], [-61.2, 0.6], [-62.4, -0.6], [-62.4, 0.6], [-70.6, -0.5], [-70.6, 0.5]].map(([s, d], i) => ({ s, d, q: say({ ...country(P, 0, 0, 0, 0), id: `feast ${no} rocket ${i}`, role: i % 2 ? 'farmer' : 'elder', same: true, mute: true, star: 3 }) })); // prettier-ignore
    }, (time) => {
      const [S] = head(time);
      for (const m of men) {
        const [x, z, t] = lane(S + m.s, m.d), c = country(P, x, P.ground(x, z), z, t); // prettier-ignore
        m.q.move(c.E, c.N, c.y, c.yaw);
      }
    }); // prettier-ignore
  }
  // ---- along the lane ----
  const poles = [];
  for (let s = 9; s < L - 6; s += 23) poles.push([lane(s, 3.1), lane(s + 2, -3.1)]);
  P.part('strings of flags', { near: 150, solid: false, cast: false }, (g) => {
    const C = [0xd8342a, 0xf0b828, 0x2f6fc0, 0x2f9a5a, 0xf2ede0, 0xe07aa0];
    poles.forEach(([a, b], j) => {
      const A = P.ground(a[0], a[1]), B = P.ground(b[0], b[1]); // prettier-ignore
      for (const [[x, z], y] of [[a, A], [b, B]]) g.ink('bamboo', undefined, { age: 0.4 }).tube([[x, y - 0.3, z, 0.05], [x + 0.03, y + 2.6, z, 0.045], [x, y + 5.3, z, 0.03]], g.sides(7, 4)); // prettier-ignore
      const at = (k) => [a[0] + (b[0] - a[0]) * k, A + (B - A) * k + 5.1 - 2.4 * k * (1 - k), a[1] + (b[1] - a[1]) * k], n = 13; // prettier-ignore
      g.ink('cloth', 0xd8d0c0).tube(Array.from({ length: 7 }, (_, i) => [...at(i / 6), 0.008]), 3); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const p = at((i + 0.15) / n), q = at((i + 0.85) / n), m = at((i + 0.5) / n), s = 0.1 * sin(i * 1.7 + j); // prettier-ignore
        g.ink('cloth', C[(i + j) % 6], { age: 0.15 }).tri(p, [m[0] + s, m[1] - 0.36, m[2] + s], q).tri(q, [m[0] + s, m[1] - 0.36, m[2] + s], p); // prettier-ignore
      }
    });
  });
  P.part('stalls of the feast', { near: 70, close: 12 }, (g) => {
    for (const [s, goods, i] of [
      [20, 'fruit', 0],
      [27, 'cloth', 1],
      [255, 'food', 2],
    ]) {
      const [x, z, t] = lane(s, 4.6);
      g.at(x, P.ground(x, z), z, t - 90, 1, (g) =>
        stall(g, 2.4, { goods, seed: i + 5, colour: [0x2f8a5a, 0xc0341f, 0x2f6fc0][i] }),
      );
    }
  });
  // people on both sides, looking at the lane
  for (const [s, d, n] of [
    [6, 4.4, 6],
    [13, -4, 5],
    [34, -4.2, 6],
    [47, 4.4, 5],
    [66, -4.4, 7],
    [82, 4.2, 4],
    [104, -4.4, 5],
    [132, -4.4, 5],
    [160, 4.4, 4],
    [186, -4.2, 6],
    [204, 4.4, 5],
    [222, -4.2, 6],
    [240, 4.2, 5],
    [262, -4, 6],
  ]) {
    // prettier-ignore
    const [x, z, t] = lane(s, d);
    P.crowd(x, z, n, 1.5, { turn: t + (d > 0 ? -90 : 90), hours: HOURS, snap: { share: 0.4, hours: HOURS } });
  }
}
const ease = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x));
// a giant of split bamboo with cloth over it, carried by somebody inside: 3.3 m to the crown
function giant(g, k) {
  const p = pen(g), q = soft(g), f = g.close ? 1 : 0, T = k ? 0xb8285a : 0x23407e; // prettier-ignore
  for (const m of [-1, 1]) {
    p.tube(0x4a3424, [[m * 0.13, 0.04, 0.1, 0.05], [m * 0.13, 0.1, -0.02, 0.06], [m * 0.13, 0.7, 0, 0.09]], 8); // prettier-ignore
    // long thin arms that swing from the shoulders, hands of wood
    q.tube(T, [[m * 0.4, 2.12, 0, 0.13], [m * 0.72, 1.95, 0.05, 0.12], [m * 0.92, 1.5, 0.16, 0.1], [m * 0.98, 1.15, 0.24, 0.12]], 10); // prettier-ignore
    p.tube(0xc89a6a, [[m * 0.98, 1.16, 0.24, 0.05], [m * 1.0, 1.02, 0.28, 0.075], [m * 1.0, 0.9, 0.31, 0.03]], 8); // prettier-ignore
  }
  q.sheet(T, (u, v) => { const a = -u * 2 * PI, r = 0.6 - 0.14 * v + 0.03 * sin(a * 9) * (1 - v); return [r * cos(a), 0.42 + 1.75 * v, 0.82 * r * sin(a)]; }, g.level ? 36 : 12, 5); // prettier-ignore
  q.tube(T, [[0, 2.1, 0, 0.45], [0, 2.26, 0, 0.36], [0, 2.36, 0, 0.16], [0, 2.6, 0, 0.12]], 14); // prettier-ignore
  g.push().move(0, -0.42, 0).size(2.85, 1.75, 2.85);
  rags(q, k * 4 + 1, f);
  g.pop();
  g.push().move(0, 2.86, 0).size(1.8);
  mask(p, GHOSTS[k ? 3 : 0], f);
  g.pop();
}
// a rocket of bamboo, seven metres with its tail, on a cart with two wheels; +z is ahead
function rocket(g) {
  const p = pen(g), n = g.sides(18, 8); // prettier-ignore
  g.ink('teak', 0x7a4a2a, { q: 1, age: 0.4 }).box(0, 0.62, 0, 1.2, 0.1, 3.4, { under: true });
  for (const m of [-1, 1]) {
    g.box(m * 0.62, 0.7, 0, 0.07, 0.22, 3.4).tube([[m * 0.34, 0.68, 1.6, 0.045], [m * 0.32, 0.86, 4.6, 0.035]], 6); // prettier-ignore
    const x = m * 0.78, spoke = (a, r, R) => [x, 0.5 + r * cos(a), r * sin(a), R]; // prettier-ignore
    g.tube(Array.from({ length: n + 1 }, (_, i) => spoke((i / n) * 2 * PI, 0.45, 0.05)), 6).tube([[x - 0.1, 0.5, 0, 0.09], [x + 0.1, 0.5, 0, 0.09]], 8); // prettier-ignore
    if (g.level) for (let i = 0; i < 4; i++) g.tube([spoke((i * PI) / 4, -0.44, 0.022), spoke((i * PI) / 4, 0.44, 0.022)], 5); // prettier-ignore
  }
  for (const z of [-1.1, 1.1]) g.ink('teak', 0x5a3420, { q: 1 }).box(0, 0.72, z, 0.9, 0.42, 0.12);
  // the rocket: paper in bands, a head like a serpent's, a tail of bamboo
  const B = [0xd8a21e, 0xb8201a, 0xd8a21e, 0x1f7a4a, 0xd8a21e, 0xb8201a, 0xd8a21e, 0x23407e];
  B.forEach((c, i) => p.tube(c, [[0, 1.3, -1.9 + i * 0.5, 0.19], [0, 1.3, -1.4 + i * 0.5, 0.19]], n)); // prettier-ignore
  p.tube(0x2f8a4a, [[0, 1.3, 2.1, 0.2], [0, 1.42, 2.5, 0.2], [0, 1.72, 2.8, 0.16], [0, 2.0, 2.95, 0.2], [0, 2.02, 3.2, 0.17], [0, 1.94, 3.5, 0.08]], n); // prettier-ignore
  p.tube(0xe8b830, [[0, 2.14, 2.9, 0.07], [0, 2.45, 2.72, 0.05], [0, 2.75, 2.75, 0.01]], 8); // prettier-ignore
  for (const m of [-1, 1]) p.tube(0xf6f0e0, [[m * 0.14, 2.1, 3.1, 0.05], [m * 0.17, 2.12, 3.14, 0.045]], 8), p.tube(0x181410, [[m * 0.165, 2.12, 3.13, 0.026], [m * 0.185, 2.12, 3.15, 0.02]], 8); // prettier-ignore
  g.ink('bamboo', undefined, { age: 0.3 }).tube(
    [
      [0, 1.18, -1.2, 0.05],
      [0, 1.12, -4.3, 0.035],
    ],
    7,
  );
  for (const m of [-1, 1])
    for (const z of [-1.55, 1.55]) {
      g.ink('bamboo').tube(
        [
          [m * 0.55, 0.7, z, 0.025],
          [m * 0.62, 2.6, z, 0.018],
        ],
        5,
      );
      g.ink('cloth', z > 0 ? 0xf0b828 : 0xe07aa0, { age: 0.1 }).quad([m * 0.62, 2.55, z], [m * 0.62, 1.75, z + 0.02], [m * 0.62 + m * 0.42, 1.8, z - 0.1], [m * 0.62 + m * 0.42, 2.45, z - 0.06]).quad([m * 0.62 + m * 0.42, 2.45, z - 0.06], [m * 0.62 + m * 0.42, 1.8, z - 0.1], [m * 0.62, 1.75, z + 0.02], [m * 0.62, 2.55, z]); // prettier-ignore
    }
}
