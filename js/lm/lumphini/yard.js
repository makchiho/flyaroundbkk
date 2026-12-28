// The shapes of the park. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Mason } from '../bridges/mason.js';
import { ready } from '../ready.js';
import * as land from './land.js';
import * as halls from './halls.js';
import * as P from './pavilions.js';
import * as W from './works.js';
import { layShores, shoreline, MOUND_TOP } from './lay.js';
// the parts of the park, each a list of things to build
const southWest = (x, y) => x < 1075 && y < -1560,
  northWest = (x, y) => x < 1190 && y > -1560,
  south = (x, y) => x >= 1075 && y < -1560;
const PARTS = [
  [halls.sports, (b) => P.huts(b, southWest)],
  [halls.hall, halls.library, halls.food],
  [halls.bandstand, P.clock, P.chinese, P.friendship, W.gym, W.crossing, (b) => P.huts(b, south)],
  [halls.north, halls.nursery],
  [halls.offices, W.mile],
  [halls.greenhouse, P.lanna, W.landing, (b) => P.huts(b, northWest)],
  [
    halls.centres,
    P.sculptures,
    (b) => P.octagon(b, 1187.7, -1476, 16, 7.8, 3.9, MOUND_TOP - 0.1),
    (b) => P.octagon(b, 1231, -1438, 22, 6.3, 3.6, MOUND_TOP - 0.1, 0xb5442b, false),
    (b) => P.octagon(b, 975.3, -1297.4, 10, 6, 3.6, 0),
    (b) => W.playground(b, 1238, -1322, 8, true),
    (b) => W.playground(b, 1270, -1801, 90, false),
    (b) => P.huts(b, (x, y) => !southWest(x, y) && !northWest(x, y) && !south(x, y)),
  ],
  [W.bridges, W.hedges, W.circle],
  [W.gates, (b) => W.mile(b, 1)],
];
const build = (L, room, fine) => {
  const b = new Mason(room);
  b.fine = fine;
  for (const f of L) f(b);
  return b;
};
// the plain models of all parts in one mesh, s: the number of the part
function together(list) {
  const nv = list.reduce((n, b) => n + b.nv, 0),
    ni = list.reduce((n, b) => n + b.ni, 0),
    M = {
      p: new Float32Array(nv * 3),
      n: new Int8Array(nv * 4),
      c: new Uint8Array(nv * 4),
      f: new Uint8Array(nv * 4),
      w: new Float32Array(nv * 2),
      s: new Float32Array(nv),
      i: new Uint32Array(ni),
    };
  let v = 0,
    i = 0;
  list.forEach((b, id) => {
    const o = b.done();
    M.p.set(o.p, v * 3);
    M.w.set(o.w, v * 2);
    for (const k of ['n', 'c', 'f']) M[k].set(o[k], v * 4);
    M.s.fill(id, v, v + b.nv);
    for (const q of o.i) M.i[i++] = q + v;
    v += b.nv;
  });
  return ready(M);
}
/** the whole park. In one go: every window has a room of its own, and they are counted from the first house to the last (make.js) */
export function park() {
  layShores();
  const { Q, low, raised } = land.lane(),
    far = together(PARTS.map((L) => build(L, 2048, false))),
    quarters = PARTS.map((L) => {
      const b = build(L, 16384, true);
      return { shape: ready(b.done()), tris: b.tris };
    });
  return {
    trees: land.trees(),
    shores: shoreline(),
    flat: land.flat(),
    lane: low,
    solid: land.solid([land.hills(), land.banks(), land.decks(), raised]),
    Q,
    far,
    quarters,
  };
}
