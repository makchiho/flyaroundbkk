// The morning at Rawai, from first light until nine: long-tails come in from the night's fishing and run up on the sand; two men carry the catch ashore,
// basket by basket on a pole over their shoulders, to a blue sheet where it is sorted, weighed and sold, while nets are mended beside it.
// Where a boat is follows from the time alone, so all who look on see the same.
import { boat as hull } from '../kit/town.js';
import { country, guests } from '../andaman-life.js';
const { sin, cos, max, min, hypot, atan2, floor, PI } = Math;
const any = (n, k) => { const x = sin(n * 71.3 + k * 39.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
const FROM = 5.7, TO = 9.2, HOURS = [FROM, TO]; // prettier-ignore
/** where the boats land and where their catch lies, metres along the shore (see at() in index.js) */
const LANDINGS = [
  { s: 172, heap: 160.5, colour: 0x2f7fb8, off: 0 },
  { s: 111, heap: 104, colour: 0xd8452f, off: 190 },
];
const UP = -4.4; // the sheet lies so far up the sand
// seconds: on its way in, on the sand, backwards off it, turning, on its way out
const IN = 74, STAY = 170, BACK = 20, TURN = 9, OUT = 80, T1 = IN, T2 = T1 + STAY, T3 = T2 + BACK, T4 = T3 + TURN, ALL = T4 + OUT; // prettier-ignore
const LONG = 10.5, POLE = 2.3, PACE = 0.95, LOADS = 3; // prettier-ignore

// a way on foot: [x, z, turn] so many metres along it
function line(pts) {
  const L = [0];
  pts.forEach((p, i) => i && L.push(L[i - 1] + hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])));
  return {
    long: L[L.length - 1],
    at(s) {
      let i = 1;
      while (i < pts.length - 1 && L[i] < s) i++;
      const a = pts[i - 1], b = pts[i], t = max(0, min(1, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))); // prettier-ignore
      return [mix(a[0], b[0], t), mix(a[1], b[1], t), (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI];
    },
  };
}
/** a fish l long that lies along z on its side */
function fish(g, x, y, z, turn, l, colour) {
  g.at(x, y, z, turn, 1, (g) => {
    g.ink('glaze', colour).ball(0, 0, 0, l * 0.14, l * 0.06, l * 0.4, 7);
    g.tri([0, 0.01, -l * 0.34], [l * 0.15, 0.012, -l * 0.55], [-l * 0.15, 0.012, -l * 0.55]);
  });
}
const SILVER = [0xb4c0c8, 0x8a9cab, 0xc4ccd0, 0xc86a58, 0x9aa8a0];
const REEDS = [[0, 0], [0.2, 0], [0.29, 0.26], [0.3, 0.3], [0.27, 0.3], [0.24, 0.2], [0, 0.2]]; // prettier-ignore
const basket = (g) => g.ink('bamboo', 0xb08a4c, { age: 0.5 }).round(REEDS, g.sides(14, 7));

/** The cat of a landing: [where it sits, what it looks at], in metres of the sheet. It waits by the baskets and goes on to the next one after a while. */
const WAITS = [[[-3.35, 0.95], [-2.6, 0.7], 'sit'], [[-3.3, -0.75], [-2.75, -0.3], 'beg'], [[2.55, -1.75], [2.65, -0.6], 'loaf']]; // prettier-ignore
const cat = (P, on, k) => {
  let c = null, gone = false; // prettier-ignore
  const spot = ([a, b]) => { const { E, N } = country(P, on(a, b)[0], 0, on(a, b)[1], 0); return [E, N]; }; // prettier-ignore
  const place = (i) => { const [at, to, pose] = WAITS[i], p = spot(at), q = spot(to); return { p, q, pose, yaw: Math.atan2(q[1] - p[1], q[0] - p[0]) }; }; // prettier-ignore
  import('../animals/index.js')
    .then(({ animals }) => {
      if (gone) return;
      const w = place(k), [x, z] = on(...WAITS[k][0]); // prettier-ignore
      c = animals.put({
        kind: 'cat',
        id: 'rawai cat ' + k,
        E: w.p[0],
        N: w.p[1],
        y: P.y0 + P.ground(x, z),
        yaw: w.yaw,
        pose: w.pose,
        coat: k ? 4 : 1,
        seed: 7511 + k,
      });
    })
    .catch(() => {});
  let at = k, left = 35; // prettier-ignore
  return {
    step(dt) {
      if (!c || (left -= dt) > 0) return;
      left = 45;
      const w = place((at = (at + 1) % 2)); // along its own end of the sheet: across it people squat
      c.walk([w.p], { v: 0.7, then: w.pose, yaw: w.yaw });
    },
    remove: () => ((gone = true), c?.remove()),
  };
};

/** at(s, o) -> { x, z, turn }: the shore of Rawai; o: metres out to sea */
export function morning(P, at) {
  const y = P.ground;
  let hour = -1; // unknown until somebody is there
  P.tick?.((dt, eye, time, h) => (hour = h));
  // ---- the people's own files, only in the page ----
  let crew = null, dressed = null, asked = false; // prettier-ignore
  const call = () => {
    if (asked) return;
    asked = true;
    Promise.all([import('../../mod/people.js'), import('../folk/cast.js'), import('../../traffic/wardrobe-acts.js')])
      .then(([m, cast, { ACT }]) => ((dressed = (r) => cast.dressFor(r, 'fisher', 'stand', ACT.free)), (crew = m)))
      .catch(() => {});
    import('./sorting.js').catch(() => {});
  };
  const seeds = new Map();
  function somebody(n, x, h, z, turn, { walk = 0, way = 0, pose = 0 } = {}) {
    if (!seeds.has(n)) { let i = 0; seeds.set(n, dressed(() => any(++i, n * 97))); } // prettier-ignore
    const who = seeds.get(n), a = (turn * PI) / 180, [X, Z] = P.toScene(x, z), [X1, Z1] = P.toScene(x + sin(a), z + cos(a)); // prettier-ignore
    crew.lead(X, P.y0 + h, Z, atan2(-(Z1 - Z), X1 - X), walk, way / crew.strideOf(PACE, n, who), PACE, 0, n, who, pose, 0);
  }

  LANDINGS.forEach(({ s, heap, colour, off }, k) => {
    // ---- the boat ----
    const q0 = at(s, 0), bow = q0.turn + 180, u = [sin((bow * PI) / 180), cos((bow * PI) / 180)], o = [u[1], -u[0]]; // prettier-ignore
    let d = -30; // it comes in until its keel touches
    while (d < 6 && y(q0.x + u[0] * (d + 4.6), q0.z + u[1] * (d + 4.6)) < -0.36) d += 0.25;
    const L = [q0.x + u[0] * d, q0.z + u[1] * d], FAR = 620, side = k ? 1 : -1, AWAY = 26; // prettier-ignore
    // so far off the sand, and how far to the side it bends out there
    const spot = (r) => { const b = side * 170 * smooth(40, FAR, r) ** 1.4; return [L[0] - u[0] * r + o[0] * b, L[1] - u[1] * r + o[1] * b]; }; // prettier-ignore
    const heading = (r) => { const a = spot(r + 0.5), b = spot(max(0, r - 0.5)); return (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI; }; // prettier-ignore
    /** t seconds after it came in sight: x, z, turn, speed */
    const sail = (t) => {
      if (t < T1) { const v = 1 - t / IN, r = FAR * v ** 1.6; return [...spot(r), heading(r), ((1.6 * FAR) / IN) * v ** 0.6]; } // prettier-ignore
      if (t < T2) return [...L, bow, 0];
      if (t < T3) return [...spot(AWAY * smooth(T2, T3, t)), bow, -1.4 * sin(((t - T2) / BACK) * PI)];
      if (t < T4) return [...spot(AWAY), mix(bow, heading(AWAY), smooth(T3, T4, t)) + 180 * smooth(T3, T4, t), 0.3];
      const v = (t - T4) / OUT, r = AWAY + (FAR - AWAY) * v ** 1.6; // prettier-ignore
      return [...spot(r), heading(r) + 180, ((1.6 * FAR) / OUT) * v ** 0.6];
    };
    const now = (time) => (((time + off) % ALL) + ALL) % ALL;
    const out = () => hour < FROM || hour >= TO;
    const pose = (time) => {
      const t = now(time), [x, z, a, v] = sail(t), free = t < T1 - 2 || t > T2 + 3 ? 1 : 0.15; // prettier-ignore
      return { t, x, z, a, v, y: 0.05 * free * sin(time * 1.1 + k) + 0.1 * smooth(3, 8, v), nose: -0.05 * smooth(3, 8, v) + 0.018 * free * sin(time * 0.9 + k * 2), roll: 0.03 * free * sin(time * 1.4 + k * 3) }; // prettier-ignore
    };
    const away = (m) => m.position.set(L[0], -40, L[1]); // under the ground, when there is nothing to show
    const reach = { at: [L[0], 0, L[1]], far: 900 };
    P.moves('fishing boat ' + (k + 1), reach, (g) => {
      hull(g, LONG, { colour, wood: 0x6f4a2e });
      if (!g.fine) return;
      // what a night at sea leaves aboard: a heap of net, floats, a lamp on its pole
      g.solid(false).ink('cloth', 0x2f6a5c, { p: 0.5, age: 0.6 }).ball(0, 0.52, -1.5, 0.5, 0.24, 0.8, 12).ball(0.12, 0.56, -2.1, 0.42, 0.2, 0.5, 12); // prettier-ignore
      for (let i = 0; i < 7; i++) g.ink('plain', i % 2 ? 0xe8e0d0 : 0xd8702a).ball(0.3 * sin(i * 2.1), 0.72, -1.7 + 0.4 * cos(i * 2.4), 0.05, 0.04, 0.05, 7);
      g.ink('teak', 0x4a3a2a).box(0.5, 0.4, 2.2, 0.05, 1.7, 0.05).ink('lamp', 0xd8ffe0, { glow: 0.6 }).box(0.5, 2.1, 2.2, 0.1, 0.16, 0.1); // prettier-ignore
    }, (m, time) => {
      if (out()) return away(m);
      const q = pose(time);
      m.position.set(q.x, q.y, q.z);
      m.rotation.set(q.nose, (q.a * PI) / 180, q.roll, 'YXZ');
    }); // prettier-ignore
    P.moves('its white water ' + (k + 1), { ...reach, cast: false }, foam, (m, time) => {
      const q = pose(time), w = smooth(0.6, 7, q.v); // prettier-ignore
      if (out() || w < 0.02) return away(m);
      m.position.set(q.x, 0.1, q.z);
      m.rotation.set(0, (q.a * PI) / 180, 0);
      m.scale.set(0.5 + 0.5 * w, 1, max(0.05, w));
    });

    // ---- two men, a pole, a basket ----
    const c = at(heap, UP + 1.9), foot = [L[0] + u[0] * 4.4, L[1] + u[1] * 4.4], by = at(s, 0), dir = (c.x - by.x) * o[0] + (c.z - by.z) * o[1] > 0 ? 1 : -1; // prettier-ignore
    const down = [foot[0] + o[0] * dir * 1.15 + u[0] * 0.4, foot[1] + o[1] * dir * 1.15 + u[1] * 0.4];
    const mid = [mix(down[0], c.x, 0.4) + u[0] * 1.6, mix(down[1], c.z, 0.4) + u[1] * 1.6];
    const seat = [L[0] + u[0] * 1.2, L[1] + u[1] * 1.2];
    const w = line([seat, foot, down, mid, [c.x, c.z]]), aboard = hypot(foot[0] - seat[0], foot[1] - seat[1]); // prettier-ignore
    const place = (s) => {
      const [x, z, a] = w.at(s), deck = mix(0.12, 0.6, smooth(aboard - 1.8, aboard - 0.2, s)); // prettier-ignore
      return [x, mix(deck, max(y(x, z), -1), smooth(aboard, aboard + 0.9, s)), z, a];
    };
    const near = POLE + 0.3, trip = w.long - near, go = trip / PACE, wait = 7, round = 2 * (go + wait); // prettier-ignore
    /** metres along the way of the man in front, whether they walk (-1: back to the boat), whether the basket is full; null: they sit aboard */
    const carry = (t) => {
      const e = t - T1 - 3;
      if (e < 0 || e >= min(LOADS, floor((STAY - 6) / round)) * round) return null;
      const f = e % round;
      if (f < wait) return [near, 0, f > wait * 0.6];
      if (f < wait + go) return [near + (f - wait) * PACE, 1, true];
      if (f < 2 * wait + go) return [w.long, 0, f < wait * 1.5 + go];
      return [w.long - (f - 2 * wait - go) * PACE, -1, false];
    };
    // the pole lies on both shoulders: its middle, turn and tilt
    const bar = (m, time) => {
      const n = out() ? null : carry(now(time));
      if (!n) return (away(m), null);
      const a = place(n[0]), b = place(n[0] - POLE), step = n[1] ? 0.018 * sin(time * 9.4) : 0; // prettier-ignore
      const r = atan2(a[0] - b[0], a[2] - b[2]), l = hypot(a[0] - b[0], a[2] - b[2]); // prettier-ignore
      m.position.set((a[0] + b[0]) / 2 + 0.16 * cos(r), (a[1] + b[1]) / 2 + 1.38 + step, (a[2] + b[2]) / 2 - 0.16 * sin(r));
      m.rotation.set(-atan2(a[1] - b[1], l), r, 0, 'YXZ');
      return n;
    };
    const small = { at: [foot[0], 0, foot[1]], far: 130 };
    P.moves('pole ' + (k + 1), small, (g) => {
      g.ink('bamboo', 0xc0a058).tube([[0, 0.02, -POLE / 2 - 0.35, 0.025], [0, -0.03, 0, 0.025], [0, 0.02, POLE / 2 + 0.35, 0.025]], g.sides(7, 4)); // prettier-ignore
      g.ink('plain', 0x8a7a50);
      for (let i = 0; i < 3; i++) g.beam([0, -0.03, 0], [0.27 * sin(i * 2.1), -0.6, 0.27 * cos(i * 2.1)], 0.012);
      g.at(0, -0.9, 0, 0, 1, basket);
      // a checked cloth folded on the shoulder under each end of it
      [-1, 1].forEach((e) => {
        g.ink('cloth', e < 0 ? 0xb8483a : 0x3f6f86, { p: 0.35, age: 0.5 });
        g.sheet((u, v) => { const x = (u - 0.5) * 0.44, r = Math.abs(x) / 0.22; return [x, -0.012 - 0.2 * r ** 2.2 + 0.012 * sin(u * 19 + v * 5), e * (POLE / 2) + (v - 0.5) * 0.27 * (1 - 0.18 * r) + 0.02 * x]; }, g.fine ? 12 : 4, g.fine ? 5 : 2, { E: false }); // prettier-ignore
      });
    }, bar); // prettier-ignore
    P.moves('catch on the pole ' + (k + 1), { ...small, cast: false }, (g) => {
      for (let i = 0; i < (g.fine ? 9 : 4); i++) fish(g, 0.1 * sin(i * 2.4), -0.68 + 0.012 * i, 0.1 * cos(i * 2.4), i * 67, 0.34, SILVER[i % 5]);
    }, (m, time) => { const n = bar(m, time); if (n && !n[2]) away(m); }); // prettier-ignore
    P.tick?.((dt, eye, time) => {
      if (out() || hypot(eye.x - L[0], eye.z - L[1]) > 260) return;
      call();
      if (!crew) return;
      const q = pose(time), r = (q.a * PI) / 180, f = [sin(r), cos(r)], here = (x, z) => [q.x + f[0] * z + f[1] * x, q.z + f[1] * z - f[0] * x]; // prettier-ignore
      // who steers stands at the long arm of the engine
      const [bx, bz] = here(0.12, -3.4), n = carry(q.t); // prettier-ignore
      somebody(0.137 + 0.31 * k, bx, q.y + 0.12, bz, q.a + 8 * sin(time * 0.3));
      [0, 1].forEach((i) => {
        const id = 0.271 + 0.31 * k + 0.0937 * i;
        if (!n) {
          const [x, z] = here(i ? 0.26 : -0.26, i ? 0.2 : 1.4);
          return somebody(id, x, q.y - 0.12, z, q.a, { pose: 7 });
        }
        const s = n[0] - i * POLE, [x, h, z, a] = place(s); // prettier-ignore
        somebody(id, x, h, z, a + (n[1] < 0 ? 180 : 0), { walk: n[1] ? 1 : 0, way: n[1] < 0 ? w.long - s : s });
      });
    });

    // ---- the catch on its sheet ----
    const C = at(heap, UP), t = (C.turn * PI) / 180, on = (a, b) => [C.x + a * cos(t) + b * sin(t), C.z - a * sin(t) + b * cos(t)]; // prettier-ignore
    const base = y(C.x, C.z),
      lie = (a, b) => y(...on(a, b)) - base; // the sand under it is not level
    P.moves('morning catch ' + (k + 1), { at: [C.x, 0, C.z], far: 160 }, (g) => {
      g.solid(false).ink('cloth', 0x2f6fb0, { p: 0.15, age: 0.4 }).sheet((a, b) => { const x = (a - 0.5) * 4.6, z = (0.5 - b) * 2.4; return [x, lie(x, z) + 0.03 + 0.012 * sin(x * 7 + z * 5), z]; }, g.fine ? 12 : 3, g.fine ? 8 : 2); // prettier-ignore
      // three heaps: small silver ones, red snappers, larger ones side by side
      const n = g.fine ? 62 : 16;
      for (let i = 0; i < n; i++) {
        const e = i % 3, r = 0.5 * any(i, 1) ** 0.6, a = any(i, 2) * 2 * PI, x = [-1.3, 0.1, 1.45][e] + r * cos(a), z = r * sin(a) * 0.9; // prettier-ignore
        fish(g, x, lie(x, z) + 0.06 + 0.2 * (1 - r / 0.5), z, any(i, 3) * 360, [0.24, 0.34, 0.5][e], [SILVER[i % 3], 0xc8604c, 0x7f8f9c][e]);
      }
      // baskets and white boxes with ice round it
      for (const [a, b] of [[-2.6, 0.7], [-2.75, -0.3], [2.65, -0.6], [2.8, 0.5]]) g.at(a, lie(a, b), b, 0, 1, (g) => { basket(g); for (let i = 0; i < (g.fine ? 6 : 2); i++) fish(g, 0.09 * sin(i * 2.4), 0.24 + 0.012 * i, 0.09 * cos(i * 2.4), i * 71, 0.32, SILVER[(i + floor(a)) & 3]); }); // prettier-ignore
      for (const [a, b, r] of [[-1.7, -1.75, 4], [-0.7, -1.8, -6], [1.2, -1.75, 3]]) g.at(a, lie(a, b), b, r, 1, (g) => { g.ink('plain', 0xf0f2f0).box(0, 0, 0, 0.8, 0.36, 0.5); g.ink('plain', 0xdcecf4, { glow: 0.7 }).box(0, 0.36, 0, 0.68, 0.03, 0.38); if (g.fine) for (let i = 0; i < 4; i++) fish(g, -0.22 + i * 0.15, 0.42, 0, 8 * i, 0.36, SILVER[i]); }); // prettier-ignore
      // the balance on three poles
      g.at(3.7, lie(3.7, -0.9), -0.9, 0, 1, (g) => {
        g.ink('bamboo', 0xb09a60);
        for (let i = 0; i < 3; i++) g.beam([0.75 * sin(i * 2.1), 0, 0.75 * cos(i * 2.1)], [0.06 * sin(i * 2.1 + 3), 2.05, 0.06 * cos(i * 2.1 + 3)], 0.04);
        g.ink('steel', 0xc8ccd0).box(0, 1.5, 0, 0.24, 0.3, 0.08, { under: true }).box(0, 0.98, 0, 0.012, 0.98, 0.012).ink('plain', 0xf6f4ec).box(0, 1.53, 0.045, 0.2, 0.22, 0.01).ink('plain', 0xc02a20).beam([0, 1.64, 0.056], [0.06, 1.71, 0.056], 0.012); // prettier-ignore
        g.at(0, 0.66, 0, 0, 0.9, basket);
      });
    }, (m) => (out() ? away(m) : m.position.set(C.x, base, C.z), m.rotation.set(0, t, 0))); // prettier-ignore
    P.here?.(() => call());
    let puss = null;
    guests(
      P,
      [C.x, C.z],
      HOURS,
      (folk, say, keep) => {
        call();
        const put = (id, a, b, turn, more) => { const [x, z] = on(a, b); say({ id: `rawai catch ${k} ${id}`, ...country(P, x, y(x, z), z, C.turn + turn), ...more }); }; // prettier-ignore
        put('sorter 1', -1.5, -1.05, 0, { role: 'market', act: 'sort the catch', star: 26 });
        put('sorter 2', 0.2, -1.05, 8, { role: 'fisher', act: 'sort the catch', star: 26 });
        put('sorter 3', 1.6, -1.05, -10, { role: 'market', act: 'sort the catch', star: 26 });
        put('sorter 4', -2.3, 1.35, 145, { role: 'fisher', act: 'sort the catch', star: 26 });
        put('weigher', 3.7, -1.75, 0, { role: 'fisher', act: 'write', star: 25 });
        put('buyer', 3.5, 0.5, 190, { role: 'casual', act: 'bag' });
        put('buyer 2', -1.1, 1.9, 165, { role: 'walker', act: k ? 'photo' : 'point' });
        put('elder', -3.9, 0.2, 80, { role: 'elder', act: 'drink' });
        // who has come to buy: a cook from the restaurants behind haggles with the man who sells, two neighbours look the fish over
        put('cook', 0.5, 2.0, 200, { role: 'cook', act: 'talk' });
        put('seller', -0.1, 1.45, 60, { role: 'fisher', act: 'listen' });
        put('neighbour 1', 2.1, 1.85, 172, { role: 'elder', act: 'bag' });
        put('neighbour 2', 2.75, 1.7, 205, { role: 'market', act: 'talk' });
        keep((puss = cat(P, on, k)));
      },
      (t, dt) => puss?.step(dt),
    );
  });

  // ---- nets, mended beside the boats until noon ----
  const N = at(136, -4.2), h = y(N.x, N.z), t = (N.turn * PI) / 180, spot = (a, b) => [N.x + a * cos(t) + b * sin(t), N.z - a * sin(t) + b * cos(t)]; // prettier-ignore
  P.part('nets', { near: 60, close: 9 }, (g) => {
    g.at(N.x, h, N.z, N.turn, 1, (g) => {
      const low = (a, b) => y(...spot(a, b)) - h;
      g.solid(false);
      for (const [a, b, r, c, i] of [
        [0, -0.5, 1, 0x2f5f54, 1],
        [1.7, 0.1, 0.75, 0x3a5468, 2],
        [-2, 0.2, 0.85, 0x4a6a50, 3],
      ]) {
        // a heap of net: a flat mound, and over it the net itself in thick ropes of folds, laid down round after round as it came out of the boat
        const top = (q) => low(a, b) - 0.03 + 0.34 * r * (1 - q ** 2.2);
        g.ink('cloth', c, { p: 0.3, age: 0.7 }).sheet((u, v) => { const A = u * 2 * PI, q = 1 - v; return [a + r * q * cos(A), top(q), b - r * q * sin(A)]; }, g.fine ? 18 : 9, g.fine ? 5 : 3); // prettier-ignore
        const rounds = g.fine ? 10 : 3, steps = g.fine ? 26 : 9; // prettier-ignore
        for (let n = 0; n < rounds; n++) {
          g.ink('cloth', [c, c + 0x0c140c, c - 0x0a1610][n % 3], { p: 0.35, age: 0.5 });
          g.tube(Array.from({ length: steps + 1 }, (_, m) => { const A = (m / steps) * 2 * PI * 1.08 + n * 1.9, q = (0.98 - (n * 0.9) / rounds) * (1 + 0.09 * sin(A * 4 + n * 2) + 0.05 * sin(A * 9 + i)), w = r * q; return [a + w * cos(A), top(min(1, q)) + 0.035 + 0.03 * sin(A * 6 + n), b - w * sin(A), 0.05 + 0.018 * sin(A * 5 + n * 3)]; }), g.sides(6, 4)); // prettier-ignore
        }
        for (let n = 0; n < (g.fine ? 13 : 4); n++) { const A = n * 0.7 + i, q = 0.9 - n * (g.fine ? 0.05 : 0.15), w = r * q; g.ink('plain', n % 3 ? 0xc8642a : 0xe0d8c8).ball(a + w * cos(A), top(q) + 0.12, b - w * sin(A), 0.055, 0.042, 0.055, 8); } // prettier-ignore
      }
      g.ink('cloth', 0xa8583a, { p: 0.4 })
        .box(-0.95, low(-0.95, 1.1) + 0.0, 1.1, 1.1, 0.025, 0.9)
        .box(0.95, low(0.95, 1.1) + 0.0, 1.1, 1.1, 0.025, 0.9);
    });
  });
  guests(P, [N.x, N.z], [6.2, 12], (folk, say) => {
    for (const [i, a, turn] of [[0, -0.95, 24], [1, 0.95, -28]]) { const [x, z] = spot(a, 1.1); say({ id: 'rawai net ' + i, ...country(P, x, y(x, z) + 0.03, z, N.turn + turn), role: i ? 'elder' : 'fisher', act: 'mend', star: 30 }); } // prettier-ignore
  });
  const [px, pz] = [at(150, -7).x, at(150, -7).z];
  P.point({ id: 'rawai-catch', name: 'The morning catch', local: 'ปลาเช้าหาดราไวย์', x: px, z: pz, r: 6, kind: 'view', about: 'Between first light and nine the boats come in from the night. The catch goes over the bow on a pole, is sorted on a blue sheet and sold on the sand before the ice of the market has begun to melt.' }); // prettier-ignore
}
/** white water: two arms from the bow and the churned lane behind the screw */
function foam(g) {
  g.ink('sand', 0xffffff, { p: 1, age: 0 }).solid(false).base(0);
  const q = (...K) => g.quad(...K.map(([x, z]) => [x, 0, z]), { U: K, N: K.map(() => [0, 1, 0]) });
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = 4.4 - i * 3.2, w = (j) => s * (0.35 + j * 0.75), b = (j) => s * 0.5 * (1 - 0.13 * j); // prettier-ignore
      const l = [[w(i), z], [w(i) + b(i), z - 0.3], [w(i + 1) + b(i + 1), z - 3.5], [w(i + 1), z - 3.2]]; // prettier-ignore
      q(...(s > 0 ? l : l.reverse()));
    }
  for (let i = 0; i < 6; i++) { const a = 0.5 + i * 0.13, z = -8 - i * 3; q([-a, z], [a, z], [a + 0.13, z - 3], [-a - 0.13, z - 3]); } // prettier-ignore
}
