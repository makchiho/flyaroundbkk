// What moves on the Andaman coast: long-tail boats that run up on the sand, set their passengers down in the shallows, take others aboard and
// leave again; climbers on their ropes, paddlers, children at football on a raft. All of it follows from the time alone: nothing is remembered.
// Everything is asked for in build() (js/th/kit/place.js); people are fetched only when somebody is near enough to see them.
import { kayakIn } from './andaman.js';
import { COPY } from './kit/mats.js';
import { boat as hull } from './kit/town.js';
import { toCountry } from '../land/frame.js';
const { sin, cos, max, min, hypot, atan2, PI, floor } = Math;
const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const from = (a, d) => [sin((a * PI) / 180) * d, cos((a * PI) / 180) * d];

// ---- those who draw people: only in the page, and only once somebody is there ----
const crew = { people: null, cast: null, folk: null, asked: false };
function call() {
  if (crew.asked) return;
  crew.asked = true;
  Promise.all([import('../mod/people.js'), import('./folk/cast.js')])
    .then(([m, c]) => ((crew.cast = c), (crew.people = m)))
    .catch(() => {});
  import('./folk/index.js')
    .then(async (m) => {
      const [a, s] = await Promise.all([import('./folk/acts.js'), import('./folk/scenes.js'), import('./andaman-acts.js')]);
      void [a, s];
      crew.folk = m.folk;
    })
    .catch(() => {});
}
const seeds = new Map();
// shorts and singlets: they are on their way to a beach
const dress = (n) => {
  if (!seeds.has(n)) {
    let s = (n * 2147483646 + 1) | 0;
    seeds.set(n, crew.cast.dressFor(() => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647, 'beach', 'stand'));
  }
  return seeds.get(n);
};
/** somebody at x, h, z of the place who looks along a (degrees, as a turn: 0 = +z, 90 = +x) */
function somebody(P, n, x, h, z, a, { walk = 0, gone = 0, pose = 0, way = 0, pace = 1.15 } = {}) {
  const who = dress(n),
    [X, Z] = P.toScene(x, z),
    d = from(a, 1),
    [X1, Z1] = P.toScene(x + d[0], z + d[1]);
  crew.people.lead(
    X,
    P.y0 + h,
    Z,
    atan2(-(Z1 - Z), X1 - X),
    walk,
    way / crew.people.strideOf(pace, n, who),
    pace,
    0,
    n,
    who,
    pose,
    gone,
  );
}

// a way over the water, with the metres along it
function curve(a, b, c, d) {
  const at = (t) =>
      [0, 1].map((k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]),
    L = [0];
  for (let i = 1; i <= 60; i++) L.push(L[i - 1] + hypot(...[0, 1].map((k) => at(i / 60)[k] - at((i - 1) / 60)[k])));
  const spot = (s) => {
    let i = 1;
    while (i < 60 && L[i] < s) i++;
    return at((i - 1 + (s - L[i - 1]) / (L[i] - L[i - 1])) / 60);
  };
  return {
    long: L[60],
    spot,
    turn: (s) => ((p, q) => (atan2(q[0] - p[0], q[1] - p[1]) * 180) / PI)(spot(max(0, s - 0.5)), spot(min(L[60], s + 0.5))),
  };
}
/** How somebody leaves a long-tail that lies on the sand, in the boat's own metres (x aside, z to the bow): along the middle to where the side is
 *  low, over it into the water, and beside the hull past the bow. aboard: metres up to the side */
export function overboard([x, z], side) {
  const pts = [[x, z], [0.1 * side, 2.1], [1.3 * side, 2.6], [1.25 * side, 6]], // prettier-ignore
    aboard = hypot(pts[1][0] - x, pts[1][1] - z),
    down = (s) => smooth(aboard + 0.95, aboard + 1.35, s);
  return { pts, aboard, step: (s) => smooth(aboard + 0.05, aboard + 0.4, s) * (1 - down(s)), down };
}
// a way on foot
export function line(pts) {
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
/** A long-tail boat that goes to and fro. at: [x, z] on the water before the landing, turn: where its bow points when it lands, sea: [x, z] far
 *  out, up: the way of the passengers from the sand on, land(x, z): height of the ground, off: seconds it is ahead of the others.
 *  model: another boat than a long-tail (its bow to +z), at: then where its middle lies at the pier, and land the height of the planks;
 *  hours: [from, to] it comes only then, and is gone at night */
export function taxi(P, name, { at, turn, sea, up, land, colour, off = 0, seed = 1, stay = 84, back = 34, model, hours }) {
  const u = from(turn, 1),
    o = [u[1], -u[0]]; // to its left
  let L = [at[0] - u[0] * 40, at[1] - u[1] * 40];
  if (model) L = at;
  else for (let d = -40; d < 40 && land(L[0] + u[0] * 5, L[1] + u[1] * 5) < -0.42; d += 0.5) L = [at[0] + u[0] * d, at[1] + u[1] * d];
  const B = [L[0] - u[0] * back, L[1] - u[1] * back],
    way = [sea[0] - B[0], sea[1] - B[1]],
    l = hypot(...way),
    come = curve(
      sea,
      [sea[0] - way[0] * 0.4 + o[0] * 60, sea[1] - way[1] * 0.4 + o[1] * 60],
      [L[0] - u[0] * l * 0.3, L[1] - u[1] * l * 0.3],
      L,
    ),
    leave = curve(
      B,
      [B[0] - u[0] * l * 0.3, B[1] - u[1] * l * 0.3],
      [sea[0] - way[0] * 0.3 - o[0] * 60, sea[1] - way[1] * 0.3 - o[1] * 60],
      sea,
    ),
    IN = (1.6 * come.long) / 8.5,
    OUT = (1.6 * leave.long) / 8.5,
    t1 = IN,
    t2 = t1 + stay,
    t3 = t2 + back / 1.7,
    t4 = t3 + 9,
    T = t4 + OUT,
    now = (time) => (((time + off) % T) + T) % T;
  // after dark it comes in once more and stays on the sand; whoever arrives at night finds it there
  let home = null;
  const REST = hours ? 0 : t1 + stay * 0.75, clock = (time) => (home ? REST : now(time)); // prettier-ignore
  const dusk = (time, hour) => {
    const dark = hours ? hour < hours[0] || hour >= hours[1] : hour > 19.3 || hour < 5.9, t = now(time); // prettier-ignore
    if (home === null || (dark !== home && (hours ? t < 4 : t > t1 + stay * 0.6 && t < t2))) home = dark;
  };
  // where the boat is: x, z, turn, speed (backwards: minus)
  const boat = (t) => {
    if (t < t1) {
      const k = 1 - t / IN, s = come.long * (1 - k ** 1.6); // prettier-ignore
      return [...come.spot(s), k < 0.004 ? turn : come.turn(s), 8.5 * k ** 0.6];
    }
    if (t < t2) return [...L, turn, 0];
    if (t < t3) {
      const k = smooth(0, 1, (t - t2) / (t3 - t2));
      return [L[0] - u[0] * back * k, L[1] - u[1] * back * k, turn, -1.6 * sin(((t - t2) / (t3 - t2)) * PI)];
    }
    if (t < t4) return [...B, turn + 180 * smooth(t3, t4, t), 0.3];
    const k = (t - t4) / OUT, s = leave.long * k ** 1.6; // prettier-ignore
    return [...leave.spot(s), k < 0.004 ? turn + 180 : leave.turn(s), 8.5 * k ** 0.6];
  };
  const pose = (t, time) => {
    const [x, z, a, v] = boat(t),
      free = t < t1 - 2 || t > t2 + 3 ? 1 : 0.15; // run up on the sand it hardly rocks
    return { x, z, a, v, y: (hours && home ? -30 : 0) + 0.05 * free * sin(time * 1.1 + seed) + 0.1 * smooth(3, 8, v), nose: -0.055 * smooth(3, 8, v) + 0.018 * free * sin(time * 0.9 + seed * 2), roll: 0.03 * free * sin(time * 1.4 + seed * 3) };
  }; // prettier-ignore
  const far = { at: [L[0], 0, L[1]], far: 1100 };
  P.moves(name, far, model ?? ((g) => hull(g, 11, { kind: 'longtail', colour, wood: 0x8a5a34 })), (o, time) => {
    const q = pose(clock(time), time);
    o.position.set(q.x, q.y, q.z);
    o.rotation.set(q.nose, (q.a * PI) / 180, q.roll, 'YXZ');
  }); // prettier-ignore
  // white water: two arms from the bow and the churned lane behind the screw; it grows with the speed
  P.moves(name + ' wake', { ...far, cast: false }, wake, (o, time) => {
    const q = pose(clock(time), time),
      k = smooth(0.6, 7, q.v);
    o.position.set(q.x, k > 0.02 ? 0.1 + min(0, q.y + 1) : -3, q.z);
    o.rotation.set(0, (q.a * PI) / 180, 0);
    o.scale.set(0.5 + 0.5 * k, 1, max(0.05, k));
  });
  // ---- the people: five go ashore, four are waiting to leave ----
  const HIGH = model ? 0.72 : 0, // the floor of the boat
    bow = [L[0] + u[0] * 4.4, L[1] + u[1] * 4.4],
    seat = [[-0.3, 1.5], [0.3, 1.45], [-0.3, 0.2], [0.32, 0.15], [0, -1.1]], // prettier-ignore
    here = ([x, z], [X, Z], a) => {
      const f = from(a, 1);
      return [X + f[0] * z + f[1] * x, Z + f[1] * z - f[0] * x];
    };
  const plan = seat.map((s, i) => {
    const on = up.map(([x, z]) => (model ? [x + 0.2 * (i - 2), z + 0.3 * (i % 3)] : [x + 0.5 * (i - 2), z + 0.4 * (i % 3)])),
      at = here(s, L, turn);
    if (model) return { s, w: line([at, bow, ...on]), aboard: hypot(bow[0] - at[0], bow[1] - at[1]) };
    const off = overboard(s, i % 2 ? 1 : -1),
      sand = [bow[0] + u[0] * (9 + i) + o[0] * (i - 2) * 1.2, bow[1] + u[1] * (9 + i) + o[1] * (i - 2) * 1.2];
    return { s, off, aboard: off.aboard, w: line([...off.pts.map((p) => here(p, L, turn)), sand, ...on]) };
  });
  const PACE = 1.15;
  // over the bow onto the pier, or over the low side into the water and on over the sand
  const foot = (q, s) => {
    const [x, z, a] = q.w.at(s);
    if (q.off) return [x, mix(0.1 + 0.42 * q.off.step(s), max(land(x, z), -1), q.off.down(s)), z, a];
    const deck = mix(HIGH || 0.1, HIGH ? 1.05 : 0.55, smooth(q.aboard - 1.6, q.aboard - 0.2, s));
    return [x, mix(deck, max(land(x, z), -1), smooth(q.aboard, q.aboard + 0.9, s)), z, a];
  };
  P.tick?.((dt, eye, time, hour) => {
    dusk(time, hour);
    const t = clock(time),
      q = pose(t, time);
    if (home || min(hypot(eye.x - q.x, eye.z - q.z), hypot(eye.x - L[0], eye.z - L[1])) > 240) return;
    call();
    if (!crew.people) return;
    const riding = (i, n) => {
      const [x, z] = here(plan[i].s, [q.x, q.z], q.a);
      somebody(P, n, x, q.y + HIGH - 0.12 - plan[i].s[1] * sin(q.nose), z, q.a, { pose: 7 });
    };
    // the boatman, at the long arm of the engine
    const [bx, bz] = here(model ? [-0.5, 0.7] : [0.12, -3.6], [q.x, q.z], q.a);
    somebody(P, seed * 0.0371 + 0.013, bx, q.y + (HIGH || 0.12), bz, q.a + 8 * sin(time * 0.3));
    plan.forEach((p, i) => {
      const n = (seed * 0.137 + i * 0.0713) % 1,
        s = (t - t1 - 4 - 6.5 * i) * PACE; // metres since they got up
      if (t < t1 + 4 + 6.5 * i) riding(i, n);
      else if (s < p.w.long) {
        const [x, h, z, a] = foot(p, s);
        somebody(P, n, x, h, z, a, { walk: 1, way: s, pace: PACE, gone: smooth(p.w.long - 1.5, p.w.long, s) });
      }
    });
    plan.slice(0, 4).forEach((p, i) => {
      const n = (seed * 0.211 + i * 0.0917 + 0.4) % 1,
        rest = p.aboard + (model ? 12 : 14.5) + i, // they wait so far along the way
        go = t1 + 40 + 6 * i,
        come = go - 60 - 9 * i - (p.w.long - rest) / PACE,
        out = p.w.long - (t - come) * PACE;
      if (t < come) return;
      if (out > rest) {
        const [x, h, z, a] = foot(p, out);
        somebody(P, n, x, h, z, a + 180, { walk: 1, way: p.w.long - out, pace: PACE, gone: 1 - smooth(0, 1.5, p.w.long - out) });
      } else if (t < go) {
        const [x, h, z] = foot(p, rest);
        somebody(P, n, x, h, z, turn + 180 + 25 * sin(i * 2));
      } else {
        const s = rest - (t - go) * PACE;
        if (s <= 0) return riding(i, n);
        const [x, h, z, a] = foot(p, s);
        somebody(P, n, x, h, z, a + 180, { walk: 1, way: rest - s, pace: PACE });
      }
    });
  });
}
function wake(g) {
  g.ink('sand', 0xffffff, { p: 1, age: 0 }).solid(false).base(0);
  const q = (a, b, c, d) => g.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [c[0], 0, c[1]], [d[0], 0, d[1]], { U: [a, b, c, d], N: [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]] }); // prettier-ignore
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = 4.6 - i * 3.2, w = (k) => 0.35 + k * 0.75, b = (k) => 0.5 * (1 - 0.13 * k); // prettier-ignore
      const a = [s * w(i), z], c = [s * w(i + 1), z - 3.2]; // prettier-ignore
      const l = [a, [a[0] + s * b(i), a[1] - 0.3], [c[0] + s * b(i + 1), c[1] - 0.3], c];
      q(...(s > 0 ? l : l.reverse()));
    }
  for (let i = 0; i < 6; i++)
    q(
      [-0.5 - i * 0.13, -8.4 - i * 3],
      [0.5 + i * 0.13, -8.4 - i * 3],
      [0.63 + i * 0.13, -11.4 - i * 3],
      [-0.63 - i * 0.13, -11.4 - i * 3],
    );
}

/** a crowd on sand that is not level: in twos, each pair at its own height. f(x, z): the sand */
export function bathers(P, f, x, z, n, r) {
  for (let i = 0; i < n; i += 2) {
    const a = i * 2.4 + x, d = r * Math.sqrt((i + 1) / n), X = x + cos(a) * d, Z = z + sin(a) * d, y = f(X, Z); // prettier-ignore
    if (y > 0.2) P.crowd(X, Z, min(2, n - i), 0.9, { y, who: 'beach' });
  }
}
/** Paddlers: pts a closed way over the water */
export function paddlers(P, name, pts, { n = 2, pace = 1.1, colours = [0xe8a020, 0xd8452f, 0x2f9a62] } = {}) {
  const round = line([...pts, pts[0]]),
    at = (time, i) => {
      const s = (time * pace + (i * round.long) / n) % round.long,
        [x, z] = round.at(s),
        a = round.at((s + 5) % round.long),
        b = round.at((s - 3 + round.long) % round.long);
      return [x, z, (atan2(a[0] - b[0], a[1] - b[1]) * 180) / PI];
    },
    beat = (time, i) => sin(time * 2.6 + i * 2);
  const [mx, mz] = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  for (let i = 0; i < n; i++) {
    P.moves(`${name} ${i}`, { at: [mx, 0, mz], far: 320 }, (g) => kayakIn(g, colours[i % 3]), (o, time) => {
      const [x, z, a] = at(time, i);
      o.position.set(x, 0.02, z);
      o.rotation.set(0.01 * sin(time * 1.3 + i), (a * PI) / 180 + 0.05 * beat(time, i), 0.05 * beat(time, i), 'YXZ');
    }); // prettier-ignore
    P.moves(`${name} paddle ${i}`, { at: [mx, 0, mz], far: 200, cast: false }, (g) => {
      g.ink('plain', 0x23262a).tube([[-1.05, 0, 0, 0.016], [1.05, 0, 0, 0.016]], 6);
      for (const s of [-1, 1]) g.ink('plain', 0xf0b020).ball(s * 1.12, 0, 0, 0.2, 0.09, 0.025, 8);
    }, (o, time) => {
      const [x, z, a] = at(time, i),
        f = from(a, 0.42),
        b = beat(time, i);
      o.position.set(x + f[0], 0.68, z + f[1]);
      o.rotation.set(0, (a * PI) / 180 + 0.45 * cos(time * 2.6 + i * 2), 0.55 * b, 'YXZ');
    }); // prettier-ignore
  }
  P.tick?.((dt, eye, time) => {
    for (let i = 0; i < n; i++) {
      const [x, z, a] = at(time, i);
      if (hypot(eye.x - x, eye.z - z) > 170) continue;
      call();
      if (crew.people) somebody(P, (0.31 + i * 0.173) % 1, x, 0.12, z, a, { pose: 3 });
    }
  });
}

/** Climbers on a wall: each [x, z] stands `out` of the rock, whose shape f(x, y, z) > 0 says; turn: the way they look at it. Say `yield* climbers(...)` */
export function* climbers(P, name, f, feet, { turn, ground, top = 15 }) {
  const u = from(turn, 1),
    // the nearest rock a body meets there: beside it, over it and under it too. All nine ways at once, so that the first to meet it ends the search
    near = (x, z, y) => {
      for (let d = 0; d < 16; d += 0.1)
        for (let i = -1; i < 2; i++)
          for (let k = -1; k < 2; k++) if (f(x + u[1] * i * 0.4 + u[0] * d, y + k * 0.8, z - u[0] * i * 0.4 + u[1] * d) > 0) return d; // prettier-ignore
      return 16;
    },
    all = [];
  for (const [i, [x, z, h = top]] of feet.entries()) {
    const y0 = ground(x, z), D = []; // prettier-ignore
    for (let k = 0; k < Math.ceil(h) + 2; k++) {
      D.push(near(x, z, y0 + k + 0.9));
      if (k % 4 === 3) yield;
    }
    const d = (y) => ((k, t) => mix(D[k], D[min(D.length - 1, k + 1)], t))(floor(max(0, y)), max(0, y) - floor(max(0, y)));
    all.push({ x, z, y0, h, d, turn, T: 170 + 13 * i, put: null });
  }
  const spot = (c, y, off) => ((d) => [c.x + u[0] * d, c.y0 + y, c.z + u[1] * d])(c.d(y) - off);
  const high = (c, time) => {
    const t = (time + c.T * 0.37) % c.T;
    if (t < 118) return [0.25 + (c.h - 1.6) * smooth(0, 1, t / 118) * 0.985 + 0.12 * sin(t * 1.9), 'climb'];
    if (t < 128) return [c.h - 1.35, 'hang'];
    return t < 146 ? [mix(c.h - 1.35, 0.25, smooth(128, 146, t)), 'hang'] : [0.25, 'climb'];
  };
  // slings, the anchor and the strand down to whoever holds the rope
  P.part(name + ' ropes', { near: 130, solid: false }, (g) => {
    if (!g.fine) return;
    for (const [i, c] of all.entries()) {
      const a = spot(c, c.h, 0.12), b = spot(c, 1.05, 1.9); // prettier-ignore
      g.ink('metal', 0xc8ccd0).ball(a[0], a[1], a[2], 0.05, 0.07, 0.05, 6);
      g.ink('rope', [0xe0457a, 0x2a9ad0, 0xf0a020][i % 3]).tube([[...a, 0.011], [mix(a[0], b[0], 0.5) - u[0] * 0.1, mix(a[1], b[1], 0.5), mix(a[2], b[2], 0.5) - u[1] * 0.1, 0.011], [...b, 0.011]], 4); // prettier-ignore
      // coils and a bag at the foot
      const c0 = spot(c, 0, 2.6);
      g.push().move(c0[0], c.y0 + 0.04, c0[2]);
      for (let k = 0; k < 3; k++) g.tube(Array.from({ length: 13 }, (_, j) => [(0.2 + k * 0.03) * cos(j * 0.5236), k * 0.025, (0.2 + k * 0.03) * sin(j * 0.5236), 0.012]), 4); // prettier-ignore
      g.ink('cloth', [0x34506a, 0x6a3a30, 0x46553a][i % 3]).ball(0.62, 0.13, 0.2, 0.27, 0.15, 0.16, 8);
      g.pop();
    }
  });
  all.forEach((c, i) =>
    P.moves(`${name} rope ${i}`, { at: [c.x, c.y0 + 5, c.z], far: 130, cast: false }, (g) => g.ink('rope', [0xe0457a, 0x2a9ad0, 0xf0a020][i % 3]).solid(false).tube([[0, 0, 0, 0.011], [0, 1, 0, 0.011]], 4), (o, time) => {
      const y = high(c, time)[0] + 1.02, a = spot(c, c.h, 0.12), b = spot(c, y, 0.3), v = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = max(0.1, hypot(...v)); // prettier-ignore
      o.position.set(...b);
      o.quaternion.setFromUnitVectors(o.up, { x: v[0] / l, y: v[1] / l, z: v[2] / l });
      o.scale.set(1, l, 1);
    }),
  ); // prettier-ignore
  guests(P, [all[0].x, all[0].z], [6.5, 18.4], (folk, say) => {
    for (const [i, c] of all.entries()) {
      const id = `${P.id ?? ''} ${name} ${i}`,
        wear = { foot: 'trainer', hat: 0, gear: 0 };
      c.put = say({ id, ...country(P, ...spot(c, 0.25, 0.42), turn), role: 'football', wear: { ...wear, top: [0x2a9ad0, 0xe0702a, 0x7a3f9a][i % 3], low: 0x3a3d44, trim: 0x2a9ad0 }, act: 'climb', mute: true, reach: 1 });
      say({ id: id + ' b', ...country(P, ...spot(c, 0, 2), turn), role: 'football', wear: { ...wear, top: [0xe8e4d8, 0x3a9a5a, 0xd8452f][i % 3], low: 0x6a6455, trim: 0xffffff }, act: 'belay' });
    }
  }, (time) => {
    for (const c of all) {
      const [y, act] = high(c, time),
        q = country(P, ...spot(c, y, act === 'climb' ? 0.42 : 0.55), turn);
      c.put.move(q.E, q.N, q.y, q.yaw);
      if (c.act !== act) c.put.act((c.act = act));
    }
  }); // prettier-ignore
}
/** what js/th/folk wants to know of a spot of the place: country metres, height, the way it looks in radians from north */
function country(P, x, y, z, turn) {
  const d = from(turn, 1),
    [X, Z] = P.toScene(x, z),
    [X1, Z1] = P.toScene(x + d[0], z + d[1]),
    [E, N] = toCountry(X, Z);
  return { E, N, y: P.y0 + y, yaw: atan2(X1 - X, -(Z1 - Z)) };
}
/** Low tables with a lantern on the sand, three cushions round each, and guests on most of them in the evening. rows: [x, z] of the tables; look: the
 *  point everybody looks at */
export function lounge(P, name, rows, { look: [X, Z], y = P.ground, hours = [17, 23.5], seed = 1 }) {
  const sacks = [], seats = [], turns = []; // prettier-ignore
  for (const [i, [x, z]] of rows.entries()) {
    const d = hypot(X - x, Z - z), u = [(X - x) / d, (Z - z) / d]; // prettier-ignore
    turns.push((atan2(u[0], u[1]) * 180) / PI);
    for (const [k, [a, b]] of [[-1.05, 0.1], [0, -1.05], [1.05, 0.1]].entries()) {
      const px = x + u[1] * a + u[0] * b, pz = z - u[0] * a + u[1] * b, h = y(px, pz), face = (atan2(X - px, Z - pz) * 180) / PI; // prettier-ignore
      sacks.push([px, h, pz, face, 1, [0x9a4634, 0x3a6a70, 0xb08a4a, 0x6a4a62, 0x55694a][(i * 2 + k + seed) % 5]]);
      if ((i + k * 2 + seed) % 5) seats.push([px, h + 0.3, pz, face]);
    }
  }
  P.copies(name + ' cushions', { near: 30, far: 160, solid: 'floor' }, (g) => g.ink('cloth', COPY, { age: 0.6 }).ball(0, 0.15, 0.02, 0.37, 0.19, 0.38, g.fine ? 14 : 8).ball(0, 0.3, -0.27, 0.31, 0.24, 0.16, g.fine ? 12 : 7), sacks); // prettier-ignore
  P.copies(name + ' tables', { near: 30, far: 160, solid: true }, (g) => {
    g.ink('teak', 0x7a5638, { age: 0.5 }).box(0, -0.1, 0, 0.62, 0.4, 0.62);
    if (!g.fine) return;
    g.ink('lamp', 0xe89a48, { glow: 0.6 }).round([[0.06, 0.3], [0.1, 0.38], [0.1, 0.48], [0.06, 0.55]], 10);
    for (const [x, z, c] of [[-0.2, 0.14, 0x3a6a3a], [0.2, 0.16, 0x7a4a20], [0.16, -0.2, 0x3a6a3a]]) g.ink('glaze', c).round([[0.03, 0.3], [0.03, 0.44], [0.012, 0.49], [0.012, 0.53], [0, 0.53]], 8); // prettier-ignore
  }, rows.map(([x, z], i) => [x, y(x, z), z, turns[i]])); // prettier-ignore
  rows.forEach(([x, z], i) => i % 2 || P.lamp(x, y(x, z) + 0.6, z, 0.1, 0xffb060, { r: 5, spark: false }));
  P.seat(seats, { who: 'beach', hours });
}
/** A fire show on the sand after dark: dancers who whirl burning balls on chains, torches behind them, and before them low tables with lanterns and
 *  cushions full of guests. turn: which way the dancers look, y(x, z): the sand */
export function fireshow(P, name, { at: [X, Z], turn, y = P.ground, hours: [h0, h1] = [19.5, 23.5], seed = 1 }) {
  const u = from(turn, 1),
    spot = (a, b, h = 0) => ((x, z) => [x, y(x, z) + h, z])(X + u[1] * a + u[0] * b, Z - u[0] * a + u[1] * b),
    dancers = [[-3.6, 0], [0, -1.3], [3.6, 0]], // prettier-ignore
    torches = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((a) => spot(a, -3.4 - 0.05 * a * a * 0.4));
  P.copies(name + ' torches', { near: 40, far: 260 }, (g) => {
    g.ink('bamboo', 0x9a7c4a).tube([[0, -0.4, 0, 0.03], [0, 1.75, 0, 0.026]], 7).ink('metal', 0x2a2420).round([[0.05, 1.7], [0.075, 1.86], [0.05, 1.88], [0, 1.88]], 9); // prettier-ignore
    g.solid(false).ink('lamp', 0xffa040, { glow: 1 }).ball(0, 1.99, 0, 0.055, 0.14, 0.055, 7);
  }, torches); // prettier-ignore
  for (const [x, h, z] of torches) P.lamp(x, h + 2, z, 0.2, 0xff9040, { r: 9 });
  // two rows of guests in a half circle round low tables
  const tables = [[-6.4, 5.6], [-2.1, 6.8], [2.1, 6.8], [6.4, 5.6], [-4.3, 9.6], [0, 10.4], [4.3, 9.6]].map(([a, b]) => { const p = spot(a, b); return [p[0], p[2]]; }); // prettier-ignore
  lounge(P, name, tables, { look: [X, Z], y, hours: [h0 - 0.6, h1], seed });
  P.crowd(...((p) => [p[0], p[2]])(spot(0, 14.5)), 7, 3, { turn: turn + 180, who: 'beach', hours: [h0, h1], snap: { share: 0.6, hours: [h0, h1] } });
  // the balls themselves are too fast for the eye: what one sees is the trace of the flame
  let on = false;
  P.tick?.((dt, eye, time, hour) => void (on = hour >= h0 && hour < h1));
  const trace = (g) => {
    const n = g.level ? 26 : 12, arc = (r0, w, c, long) => g.ink('lamp', c, { glow: 1 }).tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [r0 * cos(-t * long), r0 * sin(-t * long), 0, w * (1 - t) ** 0.8 + 0.004]; }), 6); // prettier-ignore
    g.solid(false);
    arc(0.86, 0.06, 0xff6a18, 4.3);
    arc(0.86, 0.066, 0xffd890, 0.9);
    g.ball(0.86, 0, 0, 0.09, 0.09, 0.09, 8);
  };
  dancers.forEach(([a, b], i) => {
    for (const s of [-1, 1]) {
      const p = spot(a + s * 0.45, b + 0.42, 1.28);
      P.moves(`${name} fire ${i} ${s}`, { at: p, far: 220, cast: false }, trace, (o, time) => {
        const t = time + i * 0.7, slow = sin(t * 0.21 + i); // prettier-ignore
        // the one in the middle throws one of the two, high over the heads, and catches it
        const f = i === 1 && s > 0 ? (time % 7.5) / 1.9 : 2, air = f < 1 ? 4 * f * (1 - f) : 0; // prettier-ignore
        o.position.set(p[0], on ? p[1] + 0.12 * sin(t * 0.9) + 4.4 * air : -60, p[2]);
        o.scale.setScalar(1 - 0.5 * min(1, air * 2));
        // the two circles turn together, against each other, or lie over the head
        o.rotation.set(slow > 0.75 ? -1.3 * smooth(0.75, 0.95, slow) : 0, (turn * PI) / 180 + 0.35 * sin(t * 0.5 + s), s * (sin(t * 0.13 + i * 2) > 0 ? 1 : s) * t * 7.4 + (s > 0 ? PI : 0), 'YXZ'); // prettier-ignore
      });
    }
  });
  guests(P, [X, Z], [h0, h1], (folk, say) =>
    dancers.forEach(([a, b], i) => {
      const [x, h, z] = spot(a, b);
      // (the letter chooses the seed, and that the moment of the figure: each a third later than the one beside)
      say({ id: `${name} dancer ${i}${({ show: 'ngi', 'dalum show': 'zkd' }[name] ?? '')[i] ?? ''}`, ...country(P, x, h, z, turn), role: 'beach', act: 'dance' });
    }),
  );
}
/** people of js/th/folk who are there while somebody is near and the hour is right. come(folk, say), each(time, dt) */
export function guests(P, [x, z], [a, b], come, each = null) {
  let on = null;
  P.tick?.((dt, eye, time, hour) => {
    const d = hypot(eye.x - x, eye.z - z),
      want = d < (on ? 150 : 110) && hour >= a && hour < b;
    if (want) call();
    if (want && !on && crew.folk?.put) {
      on = [];
      const say = (o) => (on.push(crew.folk.put(o)), on[on.length - 1]);
      come(crew.folk, say, (o) => on.push(o));
    } else if (!want && on) {
      for (const q of on) q?.remove();
      on = null;
    }
    if (on) each?.(time, dt);
  });
}
/** children at football on the raft: x, z its middle, y its deck, turn of its length */
export const raft = (P, x, y, z, turn) =>
  guests(P, [x, z], [6.6, 18.6], (folk, say, keep) =>
    keep(folk.scene('raft', { ...country(P, x, y, z, turn), seed: 4, key: 'raft football' })),
  );
export { country };
