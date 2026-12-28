// The glass lifts of the elevated stations, between the pavement and the concourse. They go up and down by the clock, so everybody sees them in
// the same place, and one rides in them as in a train (ride.js). The shafts are built in halls.js.
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { floorOf } from './halls.js';
const { hypot, floor, min, max } = Math;
export const HALF = 1.1; // half the width of a shaft
const FLOOR = 0.16,
  WAIT = 11, // seconds it stands
  PACE = 1.25, // metres a second
  SOFT = 1.4; // seconds in which it gets there and stops
/** how far up it is, 0 to 1, where it stands (0 below, 1 above, -1 on the way) and how long until it stands at that end again: rise in metres,
 *  k: any number of its own */
export function lift(t, rise, k, end = 0) {
  const go = rise / PACE + SOFT,
    round = 2 * (WAIT + go),
    q = (((t + k * 13.7) % round) + round) % round,
    at = end ? (WAIT + go - q + round) % round : (round - q) % round,
    here = end ? q >= WAIT + go && q < 2 * WAIT + go : q < WAIT;
  const way = (s) => {
    // gently off, evenly on, gently there
    const v = 1 / (go - SOFT);
    return s < SOFT ? (v * s * s) / 2 / SOFT : s > go - SOFT ? 1 - (v * (go - s) ** 2) / 2 / SOFT : v * (s - SOFT / 2);
  };
  const up = q < WAIT ? 0 : q < WAIT + go ? way(q - WAIT) : q < 2 * WAIT + go ? 1 : 1 - way(q - 2 * WAIT - go);
  return { up, stop: q < WAIT ? 0 : q >= WAIT + go && q < 2 * WAIT + go ? 1 : -1, wait: here ? 0 : at };
}
/** the lifts of a station of data/halls.json: middle of the shaft in its axes, height of the concourse, side of the bridge (1: towards smaller z) */
export const shafts = (o) =>
  (o.lf || []).map(([side, x, out]) => ({ x, z: -side * (o.w + out + HALF), rise: o.rise ?? floorOf(o.up), k: -side }));
/** the cabin: x along the station, y from its underside */
export function cabin() {
  const S = new Shape(),
    h = HALF - 0.2;
  S.ink(K.steel, 0xb4babc, { light: 0.5 }).box(-h, 0, -h, h, FLOOR - 0.02, h);
  S.ink(K.floor, 0x5d6670, { light: 0.8 }).box(-h, FLOOR - 0.02, -h, h, FLOOR, h, 'yxXzZ');
  S.ink(K.steel, 0xc6cbcc, { light: 0.6 }).box(-h, 2.42, -h, h, 2.6, h);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) S.box(a * h - 0.04, FLOOR, b * h - 0.04, a * h + 0.04, 2.42, b * h + 0.04, 'yY');
  S.ink(K.lamp, 0xfff6e6, { light: 0.8 }).box(-0.45, 2.38, -0.3, 0.45, 2.41, 0.3, 'Y');
  // a rail to hold on to, and the panel with its buttons
  for (const a of [-1, 1])
    S.ink(K.steel, 0xd5d9da, { light: 0.6 }).rod([a * (h - 0.08), 1.02, -h + 0.1], [a * (h - 0.08), 1.02, h * 0.1], 0.02, {
      n: 6,
    });
  S.ink(K.steel, 0x8c9396, { light: 0.6 }).box(h - 0.09, 1.0, h - 0.34, h - 0.05, 1.5, h - 0.12);
  S.ink(K.lamp, 0xffb347, { light: 0.8 }).box(h - 0.11, 1.32, h - 0.27, h - 0.09, 1.38, h - 0.2);
  return S;
}
export const LIFT = {
  elevator: {
    make: cabin,
    half: HALF - 0.2,
    pitch: 3,
    side: HALF - 0.2,
    floor: FLOOR,
    seats: [],
    walk: [[-0.6, -0.6, 0.6, 0.6]],
  },
};

// ---- in the page ----
/** what the player can do with them; everything it needs comes from there, for this file runs in Node too */
export function init({ play, solid, transit, list, more, O, emit, poolFor, world, aboard, off, near = 130 }) {
  const W = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0, v: 0 },
    P = [0, 0, 0];
  let L = null,
    by = []; // those near the eye
  let M = null; // those of the main lines' viaducts, once their courses are known
  const each = (list) =>
    list?.flatMap((o, i) =>
      shafts(o).map((s, n) => ({
        ...s,
        o,
        id: `${o.no ?? i} ${n}`,
        no: o.no ?? i * 2 + n,
        at: { E: o.E, N: o.N, h: 0, a: o.a, pitch: 0, roll: 0 },
      })),
    );
  const all = () => {
    L ??= each(list());
    const m = more?.();
    if (m && m.length !== (M?.length ?? 0)) M = (M ?? []).concat(each(m.slice(M?.length ?? 0)));
    return L;
  };
  const place = (s, t, out) => {
    const q = lift(t, s.rise, s.no);
    world(s.at, s.x, 0, s.z, P);
    return Object.assign(out, {
      E: P[0] + O.x,
      N: -P[2] - O.z,
      h: 0.02 + q.up * (s.rise - FLOOR),
      a: s.o.a,
      stop: q.stop,
      v: q.stop < 0 ? PACE : 0,
    });
  };
  // where one steps out: above on to the bridge, below to that side of the shaft where there is room
  const step = (s, end) => {
    const spot = (x, z, y) => {
      world(s.at, x, y, z, P);
      return { x: P[0], z: P[2], y: solid.ground(P[0], P[2], y + 0.6).y };
    };
    if (end) return { ...spot(s.x, s.k * (s.o.w - 0.9), s.rise), yaw: Math.PI / 2 - s.o.a + (s.k > 0 ? -1 : 1) * (Math.PI / 2) };
    const free = [
      [HALF + 1, 0],
      [-HALF - 1, 0],
      [0, s.k * (HALF + 1)],
    ].map(([a, b]) => {
      const q = spot(s.x + a, s.z + b, 0),
        p = solid.push(q.x, q.z, 0.35, q.y + 0.1, 1.6);
      return {
        ...q,
        bad: hypot(p[0], p[1]) + max(0, Math.abs(q.y) - 0.5) * 4,
        yaw: Math.PI / 2 - s.o.a + (a > 0 ? 0 : a < 0 ? Math.PI : -s.k * (Math.PI / 2)),
      };
    });
    return free.reduce((a, b) => (b.bad < a.bad - 0.05 ? b : a));
  };
  function trip(s, from) {
    const w = { ...W },
      ends = [
        { en: 'the street', th: 'ถนน' },
        { en: 'the station', th: 'สถานี' },
      ];
    let last = from,
      stood = 0;
    return {
      kind: 'lift',
      key: `lift ${s.id}`,
      line: { id: 'lift', stations: [], en: 'Lift', th: 'ลิฟต์' },
      no: s.no,
      way: 1,
      label: { en: 'Lift', th: 'ลิฟต์' },
      to: ends[1 - from],
      back: 7,
      parts: [{ name: 'road', model: LIFT.elevator, at: 0, turned: false }], // 'road': nobody made up stands in it
      when(t) {
        place(s, t, w);
        if (w.stop >= 0) last = w.stop;
        return w;
      },
      // at the other end one walks out without being asked
      roll(dt) {
        if (w.stop === 1 - from && (stood += dt) > 0.7)
          ((stood = -1e9), queueMicrotask(() => play.mode === 'aboard' && off(step(s, 1 - from))));
      },
      place: (_, w_, out) => Object.assign(out, w_),
      here: (w_) => ends[w_.stop] ?? null,
      ahead: () => [],
      next: () => [],
      beside: () => step(s, w.stop < 0 ? last : w.stop),
      end: () => off(step(s, last)),
    };
  }
  let called = null; // { s, end }: the one somebody waits for
  play.use('station lift', (m, reach) => {
    if (play.mode !== 'foot') return null;
    let best = null;
    for (const s of by) {
      world(s.at, s.x, 0, s.z, P);
      const low = m.y < s.rise / 2,
        // above one stands at the end of the bridge, inside the station
        d = low
          ? hypot(P[0] - m.x, P[2] - m.z) - HALF
          : (world(s.at, s.x, 0, s.k * (s.o.w - 0.4), P), hypot(P[0] - m.x, P[2] - m.z) - 0.4);
      if (Math.abs(m.y - (low ? 0 : s.rise)) > 1.6 || d > reach - 0.6 || (best && best.d < d)) continue;
      best = { s, d, end: low ? 0 : 1 };
    }
    if (!best) return (called = null);
    const { s, d, end } = best,
      q = lift(transit.time(), s.rise, s.no, end),
      get = () => ((called = null), aboard(trip(s, end), { part: 0, x: 0, z: 0, seat: false }));
    if (called?.s === s && called.end === end) {
      if (!q.wait) queueMicrotask(get);
      return null;
    }
    const to = end ? { en: 'Lift down to the street', th: 'ลิฟต์ลงไปถนน' } : { en: 'Lift up to the station', th: 'ลิฟต์ขึ้นสถานี' };
    return { id: 'ride', d: max(0, d), en: 'Take the lift', th: 'ขึ้นลิฟต์', say: to, go: q.wait ? () => ((called = { s, end }), play.tell('hint', { en: `The lift comes in ${Math.ceil(q.wait)} seconds`, th: `ลิฟต์จะมาใน ${Math.ceil(q.wait)} วินาที` }, min(5, q.wait))) : get }; // prettier-ignore
  });
  let turn = 0;
  return {
    update(dt, eye) {
      if (turn++ % 20 || !all()) return;
      const E = eye.x + O.x,
        N = -eye.z - O.z;
      by = (M ? L.concat(M) : L).filter((s) => hypot(s.o.E - E, s.o.N - N) < near + 80);
    },
    draw(eye, t) {
      if (!by.length) return;
      const p = poolFor('elevator', 0);
      if (p) for (const s of by) (place(s, t, W), emit(p, W.E - O.x, W.h, -W.N - O.z, W.a, 0, 0, 0, 1, floor(s.no) % 7, 0, 0));
    },
    all,
    near: () => by,
    place,
    step,
  };
}
