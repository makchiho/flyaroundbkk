// Level crossings on the page: puts the posts, boards and huts there, lowers the booms, rings the bell, and makes the cars wait.
// The shapes: gates.js; when they close: barrier.js; where they are: data/cross.json.
import { len, len3 } from '../../play/len.js';
import { O } from '../../land/frame.js';
import { land } from '../../land/index.js';
import { play } from '../../play/index.js';
import { what, shut } from './barrier.js';
import { BOOMS, posts } from './gates.js';
import { emit } from './many.js';
const UP = 1.42, // radians the open boom points up
  HINGE = 1.02; // metres above the road
let M; // what index.js lends: near, owns, railTop, stand, wanted, poolFor, graded, small
const here = new Map(); // key -> a crossing near by
const P = [0, 0, 0, 0, 0];
export const init = (m) => {
  M = m;
  play.movers?.push(solids);
};
// every line whose trains come over it, and where it lies on each
const linesAt = (line, s) => line.kin(s);
/** the crossings about: [[distance, key, how to make it]] for index.js, like the stations */
export function things(E0, N0, r) {
  const out = [];
  for (const [l, S] of M.near.lines) {
    if (l.city || !l.cross.length) continue;
    for (let i = 0; i < l.cross.length; i++) {
      const s = l.cross[i][0];
      let on = false;
      for (let q = 0; q < S.length; q += 2) on ||= s > S[q] && s < S[q + 1];
      if (!on || !M.owns(l, s)) continue;
      l.course.at(s, P);
      const d = len(P[0] - E0, P[1] - N0);
      if (d > r) continue;
      const key = `${l.id} x ${i}`;
      out.push([d, key, M.graded(l, s - 60, s + 60) ? () => make(key, l, i) : null]);
    }
  }
  return out;
}
async function make(key, l, i) {
  const q = what(l, i),
    d = l.apart(q.s),
    h = M.railTop(l, q.s);
  l.course.at(q.s, P);
  const [e, n, ux, uy] = P,
    a = Math.atan2(uy, ux),
    { stands, from } = posts(q.turn, q.w, d),
    side = q.w / 2 + 0.95,
    // u metres along the road, v to its left, in the scene
    c = Math.cos(a + q.turn),
    s = Math.sin(a + q.turn),
    x = e - O.x,
    z = -n - O.z,
    at = (u, v) => [x + u * c - v * s, z - u * s - v * c],
    ground = (u, v) => land.at(...at(u, v)) - h,
    // where they stand on the ground, on average: the road itself comes up to the rails
    foot = Math.max(-0.9, Math.min(-0.02, (ground(stands, side) + ground(-stands, -side)) / 2)),
    X = {
      key,
      line: l,
      lines: linesAt(l, q.s),
      ...q,
      e,
      n,
      h,
      a,
      foot,
      from,
      stands,
      half: from,
      masts: [],
      booms: [],
      down: 0,
      red: false,
      at: -1,
    };
  if (q.guarded) {
    const whole = q.w <= 7.7,
      kind = BOOMS.find((b) => b[1] > (whole ? q.w + 0.5 : q.w / 2 + 0.7)) || BOOMS[2];
    for (const g of [1, -1]) {
      const both = whole ? [1] : [1, -1];
      for (const m of both) {
        const v = g * m * side;
        X.masts.push({ u: -g * stands, v, a: a + q.turn + (g > 0 ? Math.PI : 0) });
        X.booms.push({
          u: -g * (stands + 0.34),
          v,
          a: a + q.turn - (v > 0 ? 1 : -1) * (Math.PI / 2),
          kind: kind[0],
          long: kind[1],
        });
      }
    }
  }
  here.set(key, X);
  await M.stand(
    key,
    'crossing',
    { turn: q.turn, w: q.w, apart: d, rank: q.rank, guarded: q.guarded, hut: q.hut, foot },
    e,
    n,
    h,
    a,
  );
}
export function remove(key) {
  const X = here.get(key);
  if (!X) return;
  here.delete(key);
  for (const w of X.ways || []) w.zebra = w.zebra.filter((z) => z.rail !== X);
  X.bell?.stop();
}
const spot = (X, u, v) => {
  const c = Math.cos(X.a + X.turn),
    s = Math.sin(X.a + X.turn);
  return [X.e + u * c - v * s - O.x, -(X.n + u * s + v * c) - O.z];
};
/** what of them moves, once a frame */
export function draw(eye, t) {
  for (const X of here.values()) {
    if (!X.masts.length) continue;
    const x = X.e - O.x,
      z = -X.n - O.z,
      d = len3(x - eye.x, z - eye.z, X.h - eye.y);
    X.d = d;
    const st = shut(X.lines, X.s, t);
    X.down = st.down;
    X.red = st.red;
    const lod = d < 60 ? 0 : d < 260 ? 1 : 2,
      y = X.h + X.foot,
      flags = 1 | (st.red ? 8 : 0);
    for (const m of X.masts) {
      const p = M.poolFor('mast', lod);
      if (p) emit(p, ...spotAt(X, m, y), m.a, 0, 0, 0, flags, 0, 0, 0);
    }
    for (const b of X.booms) {
      const p = M.poolFor(b.kind, lod);
      // a long thin thing: it trembles a little when it comes to rest
      const shake = st.down > 0.9 && st.down < 1 ? Math.sin(t * 17) * 0.006 : 0;
      if (p) emit(p, ...spotAt(X, b, X.h - 0.04 + HINGE + X.foot * 0.5), b.a, UP * (1 - st.down) + shake, 0, 0, flags, 0, 0, 0);
    }
  }
}
const spotAt = (X, m, y) => {
  const [x, z] = spot(X, m.u, m.v);
  return [x, y, z];
};
// ---- in the way of whoever plays ----
function solids(x, z, r, out) {
  for (const X of here.values()) {
    if (X.down < 0.35 || !X.booms.length) continue;
    for (const b of X.booms) {
      const [bx, bz] = spot(X, b.u, b.v);
      if (Math.abs(bx - x) > r + 9 || Math.abs(bz - z) > r + 9) continue;
      const m = b.long / 2,
        y = X.h + HINGE + X.foot * 0.5;
      out.push({
        x: bx + Math.cos(b.a) * m,
        z: bz - Math.sin(b.a) * m,
        y0: y - 0.35,
        y1: y + 0.12,
        yaw: b.a,
        hl: m,
        hw: 0.08,
        v: 0,
        id: b,
      });
    }
  }
}
// ---- cars and the bell ----
let net = null,
  sound = null,
  turn = 0;
/** every now and then: ties the crossings to the streets, which come and go on their own */
export function mind(eye) {
  if (!net) {
    if (net === null) ((net = 0), Promise.all([import('../../traffic/net.js'), import('../../mod/sound.js')]).then((m) => ([net, sound] = m), console.warn)); // prettier-ignore
    return;
  }
  const L = [...here.values()];
  for (const X of L) {
    if (!X.masts.length) continue;
    // the bell is on the nearest mast
    if (X.red && X.d < 330) {
      if (!X.bell) {
        const [x, z] = spot(X, X.masts[0].u, X.masts[0].v);
        X.bell = sound.loop('crossing.bell', { x, y: X.h + 3.6, z, gain: 1 });
      }
    } else if (X.bell) (X.bell.stop(0.1), (X.bell = null));
  }
  const X = L.length ? L[turn++ % L.length] : null;
  if (!X || X.rank < 1) return;
  const x = X.e - O.x,
    y = X.n + O.z, // the streets count north upwards
    seen = new Set();
  X.ways = [];
  for (const list of net.edges.values())
    for (const e of list) {
      if (seen.has(e) || len(e.X[0] - x, e.Y[0] - y) > e.len + 6) continue;
      seen.add(e);
      const q = net.on(e, x, y);
      if (!q || Math.abs(q.o) > Math.max(5, X.w)) continue;
      const c = Math.abs(Math.sin(q.a - X.a));
      if (c < 0.35) continue; // beside the line, not across it
      if (e.over && net.at(e.ways[0], q.s, 0, [0, 0, 0, 0])[2] > X.h + 3) continue; // on a bridge over the line
      for (const w of e.ways) {
        X.ways.push(w);
        if (w.zebra.some((z) => z.rail === X)) continue;
        w.zebra.push({
          rail: X,
          s: w.dir > 0 ? q.s : e.len - q.s,
          half: X.guarded ? X.stands + 1.1 : X.from + 0.8,
          shut: () => X.down > 0.02 || X.red,
        });
        w.zebra.sort((a, b) => a.s - b.s);
      }
    }
}
export const list = here;
