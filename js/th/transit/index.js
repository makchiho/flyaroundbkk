// Railways, boats, buses and aircraft that run by themselves, and riding in them. Where everything is follows from the clock alone
// (timetable.js), so all players see the same train at the same place.
import { len, len3 } from '../../play/len.js';
import { helper } from '../../turns.js';
import * as E from '../../engine.js';
import { land } from '../../land/index.js';
import { O, home } from '../../land/frame.js';
import * as solid from '../../play/solid.js';
import { old } from '../../land/height.js';
import { clock, dice } from '../../play/online/clock.js';
import { hooks, later } from '../../hooks.js';
import { readLines } from './lines.js';
import { consist } from './consist.js';
import { CARS } from './cars.js';
import { BOATS } from './boats.js';
import { cuts, long, vaultOf, ground as grounds } from './waiting.js';
import { LIFT, init as elevators } from './elevator.js';
import * as afloat from './afloat.js';
import { AIRCRAFT } from './planes.js';
import * as aloft from './aloft.js';
import { world } from './axes.js';
import { haze } from './haze.js';
import { carried, theirs, slabbed, slabEnd, halted, WALK } from './way.js';
import { bloom } from './bloom.js';
import { LOW, HIGH, behind } from './places.js';
import * as bed from './bed.js';
import * as grade from './grade.js';
import * as crossing from './crossing.js';
import * as signal from './signal.js';
import { posts } from './lights.js';
import * as dawn from './dawn.js';
import * as lamps from './lamps.js';
import { roofsDirty } from '../../shade/rain.js';
import * as city from './city.js';
import { bedOf } from './iron.js';
import { hallOf, busy } from './passengers.js';
import * as noise from './noise.js';
import { guard } from './aside.js';
import { carrier, strips } from './stairs.js';
import { keeper } from './timeboard.js';
import { Still, rest, says } from './still.js';
import { many, emit, begin, flush, tally, says as written } from './many.js';
import { board, table, needed } from './text.js';
import { shared } from './skin.js';
import { DEEP, below } from './under.js';
// the lines of the city that run
const RUNS = ['sukhumvit', 'silom', 'blue', 'purple', 'airlink', 'pink', 'yellow'],
  runs = (l) => !l.city || !!l.rails;
const MODELS = { ...CARS, ...BOATS, ...AIRCRAFT, ...LIFT };
const files = new URL('./data/', import.meta.url);
export const transit = { ready: false, lines: [], time: () => clock.time(), stat: {} };
const small = () => E.Q.near < 2000;

// ---- the worker ----
let worker = null,
  asked = 0;
const waiting = new Map();
export function ask(what, m = {}) {
  if (!worker) {
    worker = helper('transit', 2, () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'transit' }));
    worker.onmessage = ({ data: d }) => {
      const [good, bad] = waiting.get(d.id);
      waiting.delete(d.id);
      d.error ? bad(new Error(d.error)) : good(d.ok);
    };
  }
  const id = ++asked;
  return new Promise((good, bad) => {
    waiting.set(id, [good, bad]);
    worker.postMessage({ id, what, ...m });
  });
}
const tell = (e) => console.error('transit', e.stack || e);

// ---- heights of the rails ----
// The worker reads them from the land (grade.js), a stretch at a time; until they are there the land seen on the page stands in.
const grades = new WeakMap(),
  P = [0, 0, 0, 0, 0];
const table_ = (line) => {
  let g = grades.get(line);
  if (!g) grades.set(line, (g = new Float32Array(Math.ceil(line.len / grade.KNOT) + 2).fill(NaN)));
  return g;
};
// what the page has looked up itself: a train of twelve cars asks for the same places forty times a frame. For a second, for finer land may come
const rough = new Map(); // line -> Map(knot -> height)
let roughAt = 0;
const guess = (line, i) => {
  const t = performance.now();
  if (t - roughAt > 1000) (rough.clear(), (roughAt = t));
  let m = rough.get(line);
  if (!m) rough.set(line, (m = new Map()));
  let y = m.get(i);
  if (y === undefined) m.set(i, (y = landAt(line, Math.min(line.len, i * grade.KNOT))));
  return y;
};
const landAt = (line, s) => (line.course.at(s, P), land.at(P[0] - O.x, -P[1] - O.z));
/** height of the top of the rails above the sea at s metres of a line */
export function railTop(line, s) {
  if (line.city) return line.rails ? line.lie(s, 1)[1] : 0;
  const q = line.same(s);
  if (q && q[0].course) return railTop(q[0], q[1]);
  let y = top_(line, s);
  // where it leaves the rails of another it starts at their height
  if (line.on)
    for (const [a, b, of, d] of line.on) {
      if (!of.course) continue;
      const near = s >= b ? 1 - (s - b) / 200 : 1 - (a - s) / 200,
        x = s >= b ? b : a;
      if (near > 0 && x > 0) y += (railTop(of, x + d) - top_(line, x)) * near * near * (3 - 2 * near);
    }
  return y;
}
const top_ = (line, s) => {
  const g = table_(line),
    h = (i) => (g[i] === g[i] ? g[i] : guess(line, i));
  h.land = landAt;
  return grade.railTop(line, s, h);
};
const graded = (line, a, b) => {
  const g = table_(line);
  for (let i = Math.max(0, Math.floor(a / grade.KNOT)); i <= Math.min(g.length - 1, Math.ceil(b / grade.KNOT)); i++)
    if (g[i] !== g[i]) return false;
  return true;
};
const asking = new Set();
function level(line, a, b) {
  const g = table_(line),
    BIT = 20; // knots in one go
  for (let k = Math.floor(Math.max(0, a) / grade.KNOT / BIT); k * BIT * grade.KNOT <= b && k * BIT < g.length; k++) {
    // up to the last knot of the table, which lies beyond the end of the line: without it the last piece of track was never laid
    const key = line.id + ' ' + k;
    if (g[k * BIT] === g[k * BIT] || asking.has(key)) continue;
    asking.add(key);
    ask('grade', { line: line.id, from: k * BIT, to: Math.min(g.length, (k + 1) * BIT) })
      .then((d) => g.set(d, k * BIT), tell)
      .finally(() => asking.delete(key));
  }
}

// ---- lines and what lies near ----
const near = { E: 1e9, N: 1e9, lines: [] }; // [line, [from, to, from, to ...]]
function survey(E0, N0) {
  near.E = E0;
  near.N = N0;
  near.lines = [];
  for (const l of transit.lines) {
    const [a, b, c, d] = l.box,
      r = 9000;
    if (E0 < a - r || E0 > c + r || N0 < b - r || N0 > d + r) continue;
    if (!l.course) {
      l.asked ??= ask('line', { line: l.id }).then((d) => {
        l.take(d);
        if (RUNS.includes(l.id)) rails(l).catch(tell);
        // what takes some milliseconds once for each line, one after the other
        later(() => (posts(l), (near.E = 1e9)));
      }, tell);
      continue;
    }
    const s = l.course.near(E0, N0, SEEN + 400);
    if (s.length) near.lines.push([l, s]);
    if (!l.city) for (let i = 0; i < s.length; i += 2) level(l, s[i] - 500, s[i + 1] + 500);
  }
}
// where the tracks of the city's lines lie; the plain trains of js/traffic.js keep off them from now on
let decks = null;
const taken = new Set(),
  cell = (x, y) => Math.floor(x / 14) * 65536 + Math.floor(y / 14);
async function rails(l) {
  decks ??= fetch(new URL('decks.json', files)).then((r) => r.json());
  const [d, T, { lend }] = await Promise.all([decks, import('../../traffic.js'), import('../../rail/train.js'), city.known()]);
  for (const q of l.stations) q.island = !!hallOf(q, city.list())?.island;
  l.tracks(d[l.id]);
  const p = [0, 0, 0, 0, 0];
  for (let s = -300; s < l.len + 300; s += 14) {
    l.course.at(s, p);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) taken.add(cell(p[0] + a * 14, p[1] + b * 14));
  }
  T.skipTrains((x, z) => home() && taken.has(cell(x + O.x, -(z + O.z))));
  lend({ line: (id) => transit.lines.find((l) => l.id === id && l.rails), time: () => (clockAt[0] ||= transit.time()), cars: (f) => cars.forEach((c) => f(...c)), rows }); // prettier-ignore
}
// what is heard of the city's trains, for js/sound/metro.js: see list() in js/rail/train.js
function rows() {
  const t = transit.time(),
    p = [0, 0, 0, 0, 0];
  return heard.map(([l, no, w, s, v, half]) => {
    const stands = Math.abs(v) < 0.02 && l.stay(no, w, t),
      to = stands ? l.stations.find((q) => Math.abs(q.s - s) < 2) : l.ahead(no, w, t)[0],
      spot = (s) => (l.course.at(s, p), ([k, h]) => [p[0] - p[3] * k - O.x, p[1] + p[2] * k + O.z, h])(l.lie(s, w)),
      [x, y, h] = spot(s),
      q = { id: `${l.id}:${no}:${w}`, x, y, h, speed: Math.abs(v), half, dwell: 24 };
    q.mine = transit.mine === q.id;
    if (!to) return q;
    q.stop = spot(to.s);
    if (stands) ((q.since = stands[0]), (q.dwell = stands[0] + stands[1]));
    else q.due = to.in;
    return q;
  });
}
let heard = []; // [line, number, way, place, speed, half its length] of those within 700 m
let cars = []; // of the city's trains, as they stand just now: [x, y, z, direction, speed, is it the first]
const SEEN = 3000, // trains
  WAY = 1500, // track
  PIECE = 100; // metres of track in one go
// a stretch that two lines have in common is drawn for the one it belongs to
const owns = (line, s) => !line.same(s);

// ---- what stands ----
let way, houses, halls, farHalls, ties;
const wanted = new Map(); // key -> 'asked' | 'there'
let tieList = new Map(); // key -> places of the sleepers
function heights(line, a, b) {
  const step = 10,
    from = a - 20,
    n = Math.ceil((b - a + 40) / step) + 2,
    top = new Float32Array(n),
    L = [-9, 0, 9, -26, 26].map(() => new Float32Array(n)), // the outer two only for the hill over a tunnel
    Q = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = from + i * step;
    top[i] = railTop(line, s);
    line.course.at(s, Q);
    [-9, 0, 9, -26, 26].forEach((o, k) => (L[k][i] = land.at(Q[0] - Q[3] * o - O.x, -(Q[1] + Q[2] * o) - O.z)));
  }
  return { from, step, top, land: L };
}
// the rails on the viaducts of the city, which the map has as bare slabs
const bare = new Set(); // stretches without any: tunnels
function irons(l, S, E0, N0, high, list, keep) {
  const Q = [0, 0, 0, 0, 0],
    r = small() ? 320 : 640;
  for (let q = 0; q < S.length; q += 2)
    for (let i = Math.max(0, Math.floor(S[q] / PIECE)); i * PIECE < Math.min(S[q + 1], l.len); i++) {
      l.course.at((i + 0.5) * PIECE, Q);
      const d = len3(Q[0] - E0, Q[1] - N0, high * 0.7),
        key = `${l.id} iron ${i}`;
      if (d > r * 1.2) continue;
      keep.add(key);
      if (d > r || wanted.has(key) || bare.has(key)) continue;
      const b = bedOf(l, i * PIECE, Math.min((i + 1) * PIECE, l.len));
      if (b) list.push([d + 200, key, () => stand(key, 'iron', b.how, b.E, b.N, 0, 0, way)]);
      else bare.add(key);
    }
}
let flying = 0;
function lay(E0, N0, high = 0) {
  const r = small() ? WAY / 2 : WAY,
    list = [],
    keep = new Set(),
    Q = [0, 0, 0, 0, 0];
  for (const [l, S] of near.lines) {
    if (l.city) {
      if (l.rails && home()) irons(l, S, E0, N0, high, list, keep);
      continue;
    }
    for (let q = 0; q < S.length; q += 2)
      for (let i = Math.floor(S[q] / PIECE); i * PIECE < S[q + 1]; i++) {
        const s = (i + 0.5) * PIECE;
        if (s > l.len) break;
        l.course.at(s, Q);
        const d = len(Q[0] - E0, Q[1] - N0);
        if (d > r * 1.2) continue;
        const key = l.id + ' ' + i,
          a = i * PIECE,
          b = a + PIECE,
          // on a viaduct of Bangkok only the rails are ours; where it ends a stretch is two pieces, they and the usual way
          slab = old(Q[0], Q[1]) && slabbed(l, a),
          whole = slab && slabbed(l, b),
          bare = !slab && old(Q[0], Q[1]) && carried(l, s) === 'deck';
        if (slab) keep.add(key + ' slab');
        if (!whole) keep.add(key);
        if (d > r || bare || !(owns(l, s) || (slab && owns(l, b))) || !graded(l, s - 80, s + 80)) continue;
        if (slab && !wanted.has(key + ' slab')) {
          const lie = (x, way) => [way * l.apart(x), slabbed(l, x) ? railTop(l, x) : -1],
            // they begin where the line leaves the one it came with
            q = bedOf(l, l.same(a)?.[2][1] ?? a, Math.min(b, slabEnd(l)), 10, lie, (x) => x < l.hand.roof);
          if (q)
            list.push([d, key + ' slab', () => stand(key + ' slab', 'iron', { ...q.how, narrow: true }, q.E, q.N, 0, 0, way)]);
        }
        if (whole || wanted.has(key) || !owns(l, s)) continue;
        list.push([d, key, () => lay1(key, l, i)]);
      }
    for (const q of l.stations) {
      if (q.E === undefined) continue;
      const d = len(q.E - E0, q.N - N0),
        key = `${l.id} st ${q.i}`;
      if (d > r * 1.1 || l.hand.gone?.includes(q.en)) continue;
      keep.add(key);
      if (
        d < r * 0.95 &&
        !wanted.has(key) &&
        owns(l, q.s) &&
        graded(l, q.s - 150, q.s + 150) &&
        !(old(q.E, q.N) && carried(l, q.s) === 'deck' && !l.hand.slab)
      )
        list.push([d - 100, key, () => put(key, l, q)]);
    }
  }
  for (const [d, key, make] of crossing.things(E0, N0, r)) {
    keep.add(key);
    if (make && d < r * 0.95 && !wanted.has(key)) list.push([d, key, make]);
  }
  // airfields are wide and flat, and seen from the air
  const wide = (small() ? 2500 : 4200) + Math.min(4000, high * 5);
  for (const [d, key, make] of aloft.things(E0, N0, wide)) {
    keep.add(key);
    if (!wanted.has(key)) list.push([d, key, make]);
  }
  for (const [d, key, make] of afloat.piers(E0, N0, r * 1.1)) {
    keep.add(key);
    if (d < r && !wanted.has(key)) list.push([d - 100, key, make]);
  }
  if (home())
    for (const [d, key, o, lod] of city.things(E0, N0, high, small(), wanted, (k) => keep.add(k)))
      list.push([
        d,
        key,
        () =>
          stand(key, 'hall', { ...o, lod, uv: lod ? null : board(o.th, o.en, 'city') }, o.E, o.N, 0, o.a, lod ? farHalls : halls),
      ]);
  for (const k of [...wanted.keys()])
    if (!keep.has(k)) {
      wanted.delete(k);
      way.remove(k);
      houses.remove(k);
      halls.remove(k);
      farHalls.remove(k);
      lamps.remove(k);
      solid.remove('transit ' + k);
      aloft.remove(k);
      crossing.remove(k);
      tieList.delete(k);
      bed.remove(k);
    }
  list.sort((a, b) => a[0] - b[0]);
  for (const [, key, make] of list) {
    if (flying >= 3) break;
    flying++;
    wanted.set(key, 'asked');
    make()
      .catch(tell)
      .finally(() => flying--);
  }
}
// A bridge of the map whose stream is too small for the map's own water would lie flat on a field: a hollow is dug under it, with a little water.
// Pure of time and player: only the land as it is made, the line and the roads round it. -> [{ s, half, h }], h: height of the water
const DIG = 4.4, // from the rails to the bottom
  FLAT = 10,
  FAR = 27; // so far to either side it is level, and there it has come up again
const spans = (l, a, b) =>
  l.bridge.filter(([p, q, up]) => {
    const s = (p + q) / 2;
    if (!(up > 0) || q - p < 16 || q < a || p > b || theirs(l, s) || carried(l, s) !== 'bridge' || !owns(l, s)) return false;
    return !l.cross.some(([c]) => c > p - 15 && c < q + 15); // over a road
  });
const halfOf = (p, q) => Math.min(11, (q - p) / 2 - 6.5);
// Where a road runs beside the bridge or under it nothing is dug, or it would dip. Asked once a bridge, before streams()
const beset = new Map(); // line and bridge -> is there a road
async function roads(l, a, b) {
  const open = spans(l, a, b).filter(([p]) => !beset.has(l.id + ' ' + p)),
    Q = [0, 0, 0, 0, 0];
  if (!open.length) return;
  const at = open.map(([p, q]) => (l.course.at((p + q) / 2, Q), [Q[0], Q[1], Q[2], Q[3], halfOf(p, q), FAR]));
  (await ask('roads', { at })).forEach((v, i) => beset.set(l.id + ' ' + open[i][0], v));
}
function streams(l, a, b) {
  const out = [],
    Q = [0, 0, 0, 0, 0];
  for (const [p, q] of spans(l, a, b)) {
    if (beset.get(l.id + ' ' + p) !== false) continue;
    const s = (p + q) / 2,
      top = railTop(l, s);
    let dry = true;
    for (const k of [-0.35, 0, 0.35])
      for (const o of [-12, 0, 12]) {
        l.course.at(s + k * (q - p), Q);
        if (old(Q[0], Q[1])) dry = false;
        const x = Q[0] - Q[3] * o - O.x,
          z = -(Q[1] + Q[2] * o) - O.z;
        dry &&= land.water(x, z) === null && land.at(x, z) > top - 3.4;
      }
    if (dry) out.push({ s, half: halfOf(p, q), h: top - DIG + 0.5 });
  }
  return out;
}
function hollow(l, { s, half, h }, P, K) {
  const Q = [0, 0, 0, 0, 0];
  l.course.at(s, Q);
  const to = (o, y) => {
      const E = Q[0] - Q[3] * o,
        N = Q[1] + Q[2] * o;
      return [E, N, y ?? land.at(E - O.x, -N - O.z) - 0.1];
    },
    low = h - 0.5;
  for (const [u, v] of [[-FLAT, FLAT], [-FAR, -FLAT], [FAR, FLAT]]) (P.push(...to(u, Math.abs(u) === FAR ? null : low), ...to(v, low), half), K.push(bed.YARD)); // prettier-ignore
}
// what the ground gives way to, and what one walks on: every ten metres of the stretch from a to b
function ground(key, l, a, b) {
  const P = [],
    K = [],
    Q = [0, 0, 0, 0, 0];
  for (let s = a; s < b - 0.5; s += 10) {
    const e = Math.min(b, s + 10),
      how = theirs(l, (s + e) / 2) ? 'theirs' : carried(l, (s + e) / 2);
    if (how === 'theirs') continue;
    // the first metres of a tunnel lie open behind its mouth, or the hill would hang into it
    if (how === 'tunnel' && !grade.bored(l).some(([p, q]) => (s + e) / 2 - p < 10 || q - (s + e) / 2 < 10)) continue;
    const bank = how === 'bank' || how === 'tunnel',
      down = bank ? bed.BELOW : 0.15,
      d = Math.max(l.apart(s), l.apart(e));
    l.course.at(s, Q);
    P.push(Q[0], Q[1], railTop(l, s) - down);
    l.course.at(e, Q);
    P.push(Q[0], Q[1], railTop(l, e) - down, d + (bank ? 1.45 + bed.SHOULDER : halted(l, (s + e) / 2) ? WALK : 1.8));
    K.push(bank ? bed.BANK : bed.DECK);
  }
  for (const w of streams(l, a, b)) if (w.s >= a && w.s < b) hollow(l, w, P, K);
  if (K.length) bed.put(key, P, K);
}
// level ground beside the platforms, for the house and what stands round it
function yard(key, l, q, how) {
  const P = [],
    K = [],
    Q = [0, 0, 0, 0, 0],
    m = how.side > 0 ? 1 : -1, // 1: the house stands to the right
    long = how.rank <= 1 ? 135 : how.rank <= 2 ? 120 : how.rank <= 4 ? 85 : 34,
    side = (k, wide) => {
      for (let x = -long; x < long; x += 10) {
        for (const s of [q.s + x, q.s + x + 10]) {
          l.course.at(s, Q);
          const off = k * (l.apart(s) + 1.5 + wide / 2);
          P.push(Q[0] + Q[3] * off, Q[1] - Q[2] * off, railTop(l, s) - bed.BELOW);
        }
        P.push(wide / 2);
        K.push(bed.YARD);
      }
    };
  side(m, how.rank <= 2 ? 24 : how.rank <= 4 ? 17 : 6);
  if (how.apart > 1 && how.rank <= 4) side(-m, 7);
  bed.put(key, P, K);
}
async function lay1(key, l, i) {
  const a = i * PIECE,
    b = Math.min(l.len, a + PIECE),
    d = (await roads(l, a, b), await ask('way', { line: l.id, a, b, heights: heights(l, a, b), streams: streams(l, a, b) }));
  if (wanted.get(key) !== 'asked') return;
  later(() => {
    if (wanted.get(key) !== 'asked') return;
    if (!way.add(key, d, d.E - O.x, d.h, -d.N - O.z)) console.warn('transit: no room for more track');
    if (d.solid) solid.add('transit ' + key, { x: d.E - O.x, y: d.h, z: -d.N - O.z, yaw: 0, ...d.solid });
    wanted.set(key, 'there');
    tieList.set(key, d.ties);
    E.shadowsDirty();
    later(() => wanted.get(key) === 'there' && ground(key, l, a, b));
  });
}
async function put(key, l, q) {
  const Q = [0, 0, 0, 0, 0],
    c = l.course;
  c.at(q.s, Q);
  const [e0, n0, ux, uy] = Q,
    h0 = railTop(l, q.s),
    bends = {};
  // the line as the station sees it: x up the line, z to its right
  const reach = Math.max(140, Math.ceil(long(q) / 10) * 10 + 10);
  for (let x = -reach; x <= reach; x += 10) {
    c.at(q.s + x, Q);
    const e = Q[0] - e0,
      n = Q[1] - n0;
    bends[x] = [
      e * ux + n * uy,
      e * uy - n * ux,
      Math.atan2(ux * Q[3] - uy * Q[2], ux * Q[2] + uy * Q[3]),
      railTop(l, q.s + x) - h0,
    ];
  }
  const how = {
      rank: q.rank,
      side: -q.side,
      uv: board(q.th, q.en, 'old'),
      apart: l.apart(l.hand.hall?.to && l.hand.hall.at === q.en ? l.hand.hall.to + 60 : q.s),
      cuts: carried(l, q.s) === 'deck' ? [] : cuts(q),
      high: carried(l, q.s) === 'deck',
      lifts: l.hand.lifts?.[q.en],
      tall: h0,
      half: long(q),
      plain: l.hand.plain?.includes(q.en),
      seed: q.i + l.id.length,
      bends,
    },
    d = await stand(key, 'station', how, e0, n0, h0, Math.atan2(uy, ux));
  return d;
}
/** the lifts up to the stations on the viaducts of the main lines, as those of data/halls.json have them (elevator.js) */
const ups = []; // as they become known, line by line
function shaftsUp() {
  const Q = [0, 0, 0, 0, 0];
  for (const [i, l] of transit.lines.entries()) {
    if (!l.hand?.lifts || !l.course || l.ups) continue;
    l.ups = true;
    let no = 1000 + i * 40; // the same for every player, for it says where the cabin is just now
    for (const [en, list] of Object.entries(l.hand.lifts)) {
      const q = l.stations.find((a) => a.en === en);
      if (!q || q.E === undefined || !owns(l, q.s)) continue;
      for (const [k, x, back] of list) {
        const w = behind(q.rank, l.apart(q.s), k === (-q.side > 0 ? 1 : -1)),
          s = q.s + x;
        l.course.at(s, Q);
        // one inside the platform: the way out begins at its own front
        ups.push({
          no: no++,
          E: Q[0],
          N: Q[1],
          a: Math.atan2(Q[3], Q[2]),
          w: w + Math.min(0, back),
          rise: grade.usual(l, s, () => 0) + HIGH,
          lf: [[-k, 0, Math.max(0, back)]],
        });
      }
    }
  }
  return ups;
}
/** builds a model of the worker's PLACES at country metres E, N and height h, its x axis in direction a (radians, east to north) */
export async function stand(key, name, how, e, n, h, a, into = houses) {
  const d = await ask('place', { name, how, table: await table() });
  if (wanted.get(key) !== 'asked') return;
  if (d.solid) solid.add('transit ' + key, { x: e - O.x, y: h, z: -n - O.z, yaw: a, ...d.solid });
  // turned here once, for the mesh they all share knows no turns
  turn(d, a);
  later(() => {
    if (wanted.get(key) !== 'asked') return;
    if (!into.add(key, d, e - O.x, h, -n - O.z)) console.warn('transit: no room for more stations');
    if (d.lamps) lamps.add(key, d.lamps, e, n, h);
    wanted.set(key, 'there');
    E.shadowsDirty();
    roofsDirty();
  });
}
function turn(d, a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  for (const [k, n] of [
    ['position', 3],
    ['normal', 4],
    ['lamps', 4],
  ])
    for (let i = 0, A = d[k] || []; i < A.length; i += n) {
      const x = A[i],
        z = A[i + 2];
      A[i] = x * c + z * s;
      A[i + 2] = -x * s + z * c;
    }
}

// ---- what runs ----
const pools = new Map();
const MOST = [8, 26, 90]; // copies by level of detail
export function pool(name, lod) {
  const k = name + lod;
  let p = pools.get(k);
  if (p === undefined) {
    pools.set(k, null);
    p = null;
    table()
      .then((t) => ask('car', { name, lod, table: t }))
      .then((d) =>
        later(() =>
          pools.set(
            k,
            Object.assign(many(d, name === 'rope' ? 60 : MOST[lod], { name: 'transit ' + k }), {
              seats: d.seats,
              beds: d.beds,
              far: lod === 2,
            }),
          ),
        ),
      )
      .catch(tell);
  }
  if (p) p.used = performance.now();
  return p;
}
// models nobody has asked for in a while go, and the empty buffers of what stands; told every few seconds
function tidy() {
  const ms = E.Q.slim ? 12000 : 60000,
    now = performance.now();
  for (const [k, p] of pools) if (p && now - p.used > ms) (p.drop(), pools.delete(k));
  rest(ms);
}
/** how high the platforms of a station are above the rails */
/** metres up the line from the station to the middle of its house, or to where its platform is, if a road runs across it */
export const houseAt = (q) => (q.line.city ? 0 : grounds(q).mid);
/** is it up on a viaduct? */
export const raised = (q) => carried(q.line, q.s) === 'deck';
export const rise = (q) => vaultOf(q)?.rise ?? (q.rank <= 1 || carried(q.line, q.s) === 'deck' ? HIGH : LOW);
/** the pool for a model at that level of detail, or a coarser one while it is being built */
export const poolFor = (name, lod) => pool(name, lod) || pools.get(name + 2) || pools.get(name + 1);
const A = [0, 0, 0, 0, 0],
  B = [0, 0, 0, 0, 0];
// where a car stands: middle on the rails, heading, pitch. ahead: metres in front of the middle of the train
export function placeCar(line, way_, s, ahead, half, out) {
  const c = line.course,
    x = s + way_ * ahead,
    a = x + way_ * half,
    b = x - way_ * half,
    ta = line.rails && line.track(a, way_),
    tb = line.rails && line.track(b, way_),
    pa = ta ? ta[0] : line.apart(a) * way_,
    pb = tb ? tb[0] : line.apart(b) * way_;
  c.at(a, A);
  c.at(b, B);
  // keep to the left: the first track lies to the left of the line
  const ex = A[0] - A[3] * pa * 1,
    ny = A[1] + A[2] * pa * 1,
    ex2 = B[0] - B[3] * pb * 1,
    ny2 = B[1] + B[2] * pb * 1,
    down = line.city && below(line, s, way_), // the whole train at once, see ride.js
    ha = down ? DEEP : ta ? ta[1] : railTop(line, a),
    hb = down ? DEEP : tb ? tb[1] : railTop(line, b);
  out.E = (ex + ex2) / 2;
  out.N = (ny + ny2) / 2;
  out.h = (ha + hb) / 2;
  out.a = Math.atan2(ny - ny2, ex - ex2);
  out.pitch = Math.atan2(ha - hb, 2 * half);
  // no track is quite even: a little to this side and that
  out.roll =
    (line.city ? 0.3 : 1) * way_ * (0.0055 * Math.sin(x / 13.1) + 0.0035 * Math.sin(x / 5.3 + 1) + 0.002 * Math.sin(x / 2.1));
  return out;
}
const at = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
/** flights with somebody on board (ride.js) tell passing() of themselves */
export const flights = [];
/** what is about within r metres of a point of the country: f('train' | 'boat' | 'plane', line, no, way, { s, v, E, N, h }, or what placeBoat
    gives, or where the aeroplane is); city = false: without the electric trains of the city, which are many */
export function passing(E0, N0, r, t, f, city = true) {
  for (const [l, S] of near.lines) {
    if (!runs(l) || (l.city && !city)) continue;
    for (let q = 0; q < S.length; q += 2)
      l.each(t, S[q] - (l.city ? 400 : 150), S[q + 1] + 150, (no, way_, kind, s, v) => {
        if (l.city && below(l, s, way_)) return; // it is in nobody's way and nobody sees it
        l.course.at(s, A);
        if (len(A[0] - E0, A[1] - N0) < r)
          f('train', l, no, way_, {
            s,
            v,
            E: A[0],
            N: A[1],
            h: railTop(l, s),
            long: consist(l, l.kindOf(no), no, way_).len,
          });
      });
  }
  afloat.passing(E0, N0, r, t, (v, no, w) => f('boat', v, no, w.way, w));
  aloft.passing(E0, N0, r, t, (a, no, w) => f('plane', a, no, 1, w));
  for (const g of flights) g(E0, N0, r, t, f);
}
// open 0..1, by the seconds a train has stood and still will: as the doors on the platform (js/rail/train.js)
const ajar = (since, still) => Math.max(0, Math.min(1, (since - 1) / 1.5, (still - 2) / 1.5));
// how many of the places are taken, 0..1: by the hour, and fewer towards the ends of the line
const crowded = (l, no, way_, s) =>
  busy(E.hour) * (0.35 + 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, s / l.len))) + 0.15 * dice(no, way_, 3));
function trains(eye, t) {
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z),
    far = small() ? SEEN / 2 : SEEN,
    [d0, d1] = small() ? [25, 120] : [48, 260];
  transit.stat.trains = 0;
  cars = [];
  heard = [];
  for (const [l, S] of near.lines) {
    if (!runs(l)) continue;
    for (let q = 0; q < S.length; q += 2)
      l.each(t, S[q] - (l.city ? 400 : 150), S[q + 1] + 150, (no, way_, kind, s, v) => {
        const con = consist(l, l.kindOf(no), no, way_),
          stop = Math.abs(v) < 0.02,
          // the doors of the city's trains: how far, and on which side
          still = l.city && stop ? l.stay(no, way_, t) : null,
          q = still && l.stations.find((q) => Math.abs(q.s - s) < 2),
          open = q ? ajar(...still) : 0,
          side = q ? l.doors(q, way_) : 0,
          full = l.city ? crowded(l, no, way_, s) : 0;
        transit.stat.trains++;
        // (its name is only made when somebody is on board of one)
        const mine = !!transit.mine && transit.mine === `${l.id}:${no}:${way_}`;
        if (l.city) {
          l.course.at(s, A);
          if (len(A[0] - E0, A[1] - N0) < 700 && (mine || l.lie(s, way_)[1] > 1))
            heard.push([l, no, way_, s, v, Math.abs(con.cars[0].at) + 11]);
        }
        for (let i = 0; i < con.cars.length; i++) {
          const c = con.cars[i],
            M = MODELS[c.name],
            x = s + way_ * c.at;
          l.course.at(x, A);
          const d = len(A[0] - E0, A[1] - N0);
          if (d > far) continue;
          placeCar(l, way_, s, c.at, M.bogies, at);
          if (l.city && at.h < 1 && !mine) continue; // in the tunnel
          const lod = d < d0 ? 0 : d < d1 ? 1 : 2;
          const p = poolFor(c.name, lod);
          if (!p) continue;
          const first = i === 0,
            last = i === con.cars.length - 1,
            a = c.turned ? at.a + Math.PI : at.a;
          let flags = mine ? 5 : 1; // 4: it carries the player
          // lamps are on by day as well, the red ones at the end
          if (first || (last && c.turned)) flags |= c.turned ? 8 : 2;
          if (l.city ? open > 0 : stop) flags |= 16;
          if (l.city) {
            flags |= (c.turned ? -side : side) > 0 ? 128 : 256;
            if (d < 500 && at.h > 0) cars.push([at.E - O.x, at.h, -at.N - O.z, at.a, v, first]);
          }
          emit(p, at.E - O.x, at.h, -at.N - O.z, a, c.turned ? -at.pitch : at.pitch, c.turned ? -at.roll : at.roll, c.livery, flags, c.seed, (x * (c.turned ? -way_ : way_)) % 500, l.city ? open - 1 : 0, full); // prettier-ignore
        }
      });
  }
}
let tiePool = null;
function sleepers(eye) {
  if (!tiePool) return;
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z),
    r = small() ? 35 : 80;
  for (const [, T] of tieList) {
    if (Math.abs(T[0] - E0) > r + 130 || Math.abs(T[1] - N0) > r + 130) continue;
    for (let i = 0; i < T.length; i += 5) {
      const dx = T[i] - E0,
        dy = T[i + 1] - N0;
      if (dx * dx + dy * dy < r * r)
        emit(tiePool, T[i] - O.x, T[i + 2], -T[i + 1] - O.z, T[i + 3], 0, 0, 0, 0, (i * 0.137) % 1, 0, 0);
    }
  }
}

// ---- life cycle ----
/** more to do once a frame: f(dt, eye, t) */
export const parts = [];
/** and what they draw with emit(): f(eye, t) */
export const actors = [];
export async function init() {
  const read = (n) => fetch(new URL(n, files)).then((r) => r.arrayBuffer());
  transit.lines = await readLines(read);
  transit.stations = transit.lines.flatMap((l) => l.stations);
  way = new Still(150000, 110000, { name: 'transit way' });
  houses = new Still(110000, 60000, { name: 'transit places' });
  halls = new Still(150000, 80000, { name: 'transit halls' });
  farHalls = new Still(270000, 135000, { shade: false, name: 'transit far halls' });
  noise.init({ near, railTop });
  crossing.init({ near, owns, graded, railTop, stand, poolFor, lines: () => transit.lines });
  signal.init({ near, owns, graded, railTop, poolFor, small });
  afloat.init({ mine: () => transit.mine, ask, stand, poolFor, share: small() ? 0.5 : 1 }).then((L) => (transit.boats = L), tell);
  // the sheet of letters is there only while something with writing on it can be read
  needed((eye) => written(!E.Q.slim) || says(eye.x, eye.z, E.Q.slim ? 260 : 900));
  const json = (name) => fetch(new URL('./data/' + name, import.meta.url)).then((r) => r.json());
  aloft.init({ ask, json, poolFor, wanted, tell, share: small() ? 0.5 : 1 }).then((F) => (transit.fields = F), tell);
  ask('tie').then((d) => (tiePool = many(d, 700, { name: 'transit tie', shade: false }))).catch(tell); // prettier-ignore
  hooks.shift.push((dx, dz) => {
    way.shift(dx, dz);
    houses.shift(dx, dz);
    halls.shift(dx, dz);
    farHalls.shift(dx, dz);
    aloft.shift(dx, dz);
  });
  parts.push(bloom({ line: () => transit.lines.find((l) => l.id === 'buayai'), slim: small() }));
  transit.ready = true;
  table().catch(tell); // its words are laid out now, before the first signal or train wants them
  // for whoever plays: getting on, and flying oneself
  if (transit.play !== false)
    Promise.all([import('./ride.js'), import('./wings.js'), import('../../play/index.js')]).then(([r, a, { play, walk }]) => {
      transit.club = a.club;
      parts.push(r.update);
      const far = haze(E.Q);
      parts.push((dt) => far(dt, home() && play.mode === 'aboard' && ['train', 'road'].includes(transit.riding()?.trip.kind)));
      const aside = guard({ play, walk, solid, O, near, passing, placeCar, put: (l, s) => r.put(l.stations.reduce((a, b) => (Math.abs(a.s - s) < Math.abs(b.s - s) ? a : b))) }); // prettier-ignore
      parts.push((dt, eye, t) => aside(t));
      let stairs = [],
        from = [1e9, 0];
      parts.push(carrier({ play, walk, O, list: () => {
        if (len(near.E - from[0], near.N - from[1]) > 1 || !stairs.length) ((from = [near.E, near.N]), (stairs = home() ? strips(near.E, near.N, city.list()) : []));
        return stairs;
      } })); // prettier-ignore
      import('../../lm/aphiwat/mat.js').then((m) => {
        const boards = keeper(() => transit.lines, m.departures);
        parts.push((dt, eye, t) => home() && boards(dt, eye, t, O));
      }, tell);
      import('./hoist.js').catch(tell); // the lifts of the places
      // and those of the city's stations
      const cabins = elevators({
        play,
        solid,
        transit,
        more: () => (home() ? shaftsUp() : null),
        list: () => (home() ? city.list() : null), // away from Bangkok there are none: null, for false?.flatMap is an error
        O,
        emit,
        poolFor,
        world,
        aboard: r.aboard,
        off: r.off,
      });
      transit.lifts = cabins;
      parts.push(cabins.update);
      actors.push(cabins.draw);
      return Promise.all([import('./riders.js'), import('./platform.js'), import('./street.js'), import('./together.js')]).then(
        ([q, w, v, o]) => {
          o.init();
          v.init().catch(tell);
          parts.push(v.update);
          actors.push(v.draw, r.draw, o.draw);
          transit.street = v;
          q.init();
          w.init();
          actors.push(q.draw);
          parts.push(w.update);
          transit.crowd = () => ({ ...q.crowd(), platform: w.count() });
        },
      );
    }, tell);
}
/** the part of the page, see js/mods.js: the page need not wait for it */
export const life = {
  init: (c) => void setTimeout(() => init().catch(tell), c?.still ? 0 : 1500),
  update: (dt, eye) => update(dt, eye),
};
// the time of the frame: everybody on a platform asks for it. (In a list of numbers: a new one leaves no garbage)
const clockAt = new Float64Array(1);
let turnOf = 0,
  held = null;
// The clock is asked whenever its turn comes in a picture, some thousandths of a second sooner or later, and at 80 km/h that is a shake of centimetres
// from picture to picture. So the time goes on by the length of the picture, and is led gently back to the clock.
let before = 0;
export function even(real, dt) {
  const next = before + dt,
    off = real - next;
  return (before = dt > 0 && Math.abs(off) < 0.12 ? next + off * 0.04 : real);
}
/** the time of this frame, for who moves before the picture does (and says how long it is); anew: a frame begins, where nothing is drawn (tests) */
export function hold(anew, dt = 0) {
  if (held !== null && !anew) return held;
  const real = transit.time();
  if (!anew && !dt && Math.abs(real - before) < 0.15) return before; // asked between two pictures
  return (held = even(real, dt));
}
// One part that fails must not stop the trains, buses and boats of the whole country with it: it is told once, and left out when it goes on failing
const faults = new Map(); // part -> how often
function safely(f, ...a) {
  const n = faults.get(f) ?? 0;
  if (n > 20) return;
  try {
    f(...a);
  } catch (e) {
    faults.set(f, n + 1);
    if (!n) tell(e);
  }
}
let lap = null; // f(name) after each part of a frame, for tools/dev/transit/pace.mjs
export const timed = (f) => (lap = f);
export function update(dt, eye) {
  if (!transit.ready) return;
  const t = (clockAt[0] = hold(false, dt)),
    E0 = eye.x + O.x,
    N0 = -(eye.z + O.z);
  lap?.('');
  if (len(E0 - near.E, N0 - near.N) > 120) survey(E0, N0);
  if (turnOf % 200 === 0) tidy();
  if (turnOf++ % 6 === 0) {
    lay(E0, N0, eye.y);
    bed.update(!flying);
    crossing.mind(eye);
  }
  lap?.('lay');
  held = null;
  for (const f of parts) (safely(f, dt, eye, t), lap?.(f.name || 'part'));
  begin(eye);
  trains(eye, t);
  lap?.('trains');
  crossing.draw(eye, t);
  signal.draw(eye, t);
  dawn.draw(eye, t, poolFor);
  lamps.update(eye);
  noise.update(eye, t);
  lap?.('crossings, signals, lamps, sound');
  for (const f of actors) (safely(f, eye, t), lap?.(f.name || 'actor'));
  transit.stat.boats = afloat.update(eye, t);
  lap?.('boats');
  transit.stat.planes = aloft.update(eye, t);
  lap?.('planes');
  shared.uDot.value = (2.6 * Math.tan((E.camera.fov * Math.PI) / 360)) / (E.renderer?.domElement.height || 1080);
  sleepers(eye);
  lap?.('sleepers');
  flush();
  lap?.('flush');
}
/** for whoever works on the models: shapes made anew from the files as they are now, without loading the page again */
export function renew() {
  worker?.terminate();
  worker = null;
  waiting.clear();
  asking.clear();
  flying = 0;
  for (const p of pools.values()) p?.drop();
  pools.clear();
  for (const k of wanted.keys())
    (way.remove(k),
      houses.remove(k),
      halls.remove(k),
      farHalls.remove(k),
      lamps.remove(k),
      aloft.remove(k),
      crossing.remove(k),
      solid.remove('transit ' + k),
      tieList.delete(k),
      bed.remove(k));
  wanted.clear();
}
/** everything asked for has arrived: for pictures */
export const settled = () => transit.ready && !waiting.size && !flying && !asking.size;
export const count = () => ({
  many: tally(),
  way: way.tris,
  houses: houses.tris,
  halls: [halls.tris, farHalls.tris],
  ...transit.stat,
  room: way.free[0].reduce((a, f) => a + f[1], 0),
});
