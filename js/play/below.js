// Where the flying tuk-tuk comes down when somebody presses E in the air: on whatever one can stand on down there, a street, a square, sand, grass,
// a deck or a roof, and where one gets off beside it.
//   look(p, yaw, v)   p: where it is in the air, yaw: its heading (0 north, clockwise), v: its speed over the ground { x, y, z }
//                     a search in small steps, for slice() or now() below, that ends with
//                     { tuk: { x, y, z, yaw }, x, y, z, yaw: where one can stand then, what, way } or null: nothing there within DEEP metres below
//                     what: street roof beach grass deck water; over water there is no tuk: it hangs over it and one jumps in
//   holds(s, p, v)    the way to that place from where it is now, or null if it is no longer a good one
//   again(s, p, v)    the same, but less particular: who has read the hint gets what it says
//   stand(tuk, yaw)   a search too: the best spot beside it with the best view, while it comes down; each step brings the best so far
//   stays(s)          is that place still free? Something may have come since it was found: a hall, a house with its rooms
//   sea(p)            nothing but water all round, as far as the land's own data say: that needs no search
//   slice(g, ms)      goes on with a search for so long -> { done, value }        now(g)  all of it at once
//   WORDS             what -> [English, Thai] for the hint
//   way               for js/bird/flight.js: { T: seconds, brake: how much of its speed it takes along, lift: metres it hops up on the way }
import * as solid from './solid.js';
import * as camera from './camera.js';
const { sin, cos, hypot, PI, max, min, abs } = Math;
export const DEEP = 50,
  WORDS = {
    street: ['Land here', 'ลงจอดตรงนี้'],
    roof: ['Land on the roof', 'ลงจอดบนดาดฟ้า'],
    beach: ['Get off on the beach', 'ลงที่ชายหาด'],
    grass: ['Land on the grass', 'ลงจอดบนสนามหญ้า'],
    deck: ['Land on the deck', 'ลงจอดบนพื้นไม้'],
    water: ['Jump into the water', 'กระโดดลงน้ำ'],
  };
const LEG = 0.92, // see js/bird/body.js
  HANG = 1.5, // metres over the water
  FAR = 30;
export function slice(g, ms) {
  const t = performance.now();
  for (;;) {
    const n = g.next();
    if (n.done || performance.now() - t > ms) return n;
  }
}
export const now = (g) => slice(g, Infinity).value;
// The streets the cars really drive on, round the place that is looked at: a wide road is one line on the map and two carriageways on the ground,
// and solid.street() knows the line only
let edges = new Map(), // js/traffic/net.js' streets and its on()
  on = null,
  ways = [];
export const traffic = (net) => ({ edges, on } = net);
function* gather({ x, z }) {
  const L = [],
    r = FAR + 24;
  for (const list of edges.values()) {
    for (const e of list) {
      if (e.over && max(...e.over) > 2.5) continue; // up on a viaduct
      const n = e.X.length - 1;
      for (let i = 0; i < n; i++)
        if (
          max(
            min(e.X[i], e.X[i + 1]) - x,
            x - max(e.X[i], e.X[i + 1]),
            min(e.Y[i], e.Y[i + 1]) + z,
            -z - max(e.Y[i], e.Y[i + 1]),
          ) < r
        ) {
          L.push(e);
          break;
        }
    }
    yield;
  }
  ways = L;
}
// how much of a road it is there: 2 among cars that drive, 1 in the middle of a small lane, where people walk but motorbikes come too, else 0
const road = (x, z, kind) => {
  if (kind !== 'asphalt') return 0;
  for (const e of ways) {
    const q = e.c < 5 && on(e, x, -z);
    if (q && abs(q.o) < e.w / 2 + 0.4) return 2;
  }
  const s = solid.street(x, z, 12);
  // (asphalt beside every street that is known: perhaps a car park, but rather the pavement)
  return !s || s.off > s.half + 0.2 ? 0.4 : s.class < 5 ? 2 : s.off < s.half - 0.5 ? 1 : 0;
};
// nothing of a temple but its courts
const sacred = (x, z, y) => y > solid.bare(x, z) + 1.5 && solid.isHoly(x, z);
const level = (x, z, y, r, slack) => {
  for (let a = 0; a < 6; a++) {
    const g = solid.ground(x + sin((a * PI) / 3) * r, z + cos((a * PI) / 3) * r, y + 0.4 - 1.2 + slack);
    if (abs(g.y - y) > slack || g.water !== null) return false;
  }
  return true;
};
// the curve js/bird/flight.js flies, here only to see whether it is free: from p with the speed v * brake to q, T seconds
export function at(p, v, q, { T, brake, lift }, k) {
  const a = k * k,
    b = a * k,
    [h, i, j] = [2 * b - 3 * a + 1, (b - 2 * a + k) * T * brake, 3 * a - 2 * b];
  return [
    p.x * h + v.x * i + q.x * j,
    p.y * h + v.y * i + q.y * j + (b - a) * T * -1.6 + lift * 16 * a * (1 - k) ** 2,
    p.z * h + v.z * i + q.z * j,
  ];
}
// close: it was in the middle of a tree or under wires already: then only what is really in the way counts, not its own width
function* free(p, v, q, way, close) {
  let was = [p.x, p.y, p.z];
  // brushing against leaves or a girder just now: out of that it may
  const caught = close && solid.inside(p.x, p.z, 0.8, p.y - 0.8, 1.6).length > 0;
  for (let k = 0.1; k < 0.99; k += 0.1) {
    const n = at(p, v, q, way, k);
    if (n[1] < solid.bare(n[0], n[2]) + 0.6 || (!(caught && k < 0.35) && solid.ray(...was, ...n, close ? 0.6 : 0.2, true) < 1))
      return false;
    // (its own width, as long as it is not down between the things beside its place)
    if (!close && k < 0.85 && solid.inside(n[0], n[2], 1, n[1] - 0.6, 1.6).length) return false;
    was = n;
    yield;
  }
  return true;
}
function* way(p, v, q, close) {
  const T = max(1.2, min(2.1, 1 + hypot(q.x - p.x, q.y - p.y, q.z - p.z) / 32));
  // straight there, else slower, else in a hop over whatever is in between (close above a roof with a parapet)
  for (const [brake, lift] of [
    [1, 0],
    [0.7, 0],
    [0.4, 0],
    [0.6, 1.8],
    [0.4, 4],
  ]) {
    // prettier-ignore
    if (yield* free(p, v, q, { T, brake, lift }, close)) return { T, brake, lift };
    yield;
  }
  return null;
}
// how much of the tuk-tuk is in the way of the first picture, about 0 to 1: the eye is a good three metres behind whoever stands at x, z looking along a
const EDGE = [[1.55, 0.78], [1.55, -0.78], [0, 0.78], [0, -0.78], [-1.55, 0.78], [-1.55, -0.78], [0.8, 0], [-0.8, 0]]; // prettier-ignore
function crowds(t, x, z, a) {
  const ex = x - sin(a) * 2.9 + cos(a) * 0.42,
    ez = z + cos(a) * 2.9 + sin(a) * 0.42;
  let n = 0;
  for (const [u, w] of EDGE) {
    const dx = t.x + sin(t.yaw) * u + cos(t.yaw) * w - ex,
      dz = t.z - cos(t.yaw) * u + sin(t.yaw) * w - ez,
      d = hypot(dx, dz),
      ahead = dx * sin(a) - dz * cos(a);
    // (behind the edge of the picture it does no harm, but the lens is not to graze it)
    if (d < 1.1) n += 0.4;
    else if (ahead > d * 0.72) n += min(0.3, 0.9 / (d * d));
  }
  return min(1.5, n);
}
// can one stand there beside it?
function room(t, r, a) {
  const x = t.x + sin((a * PI) / 6) * r,
    z = t.z + cos((a * PI) / 6) * r,
    { y, kind, water, ny } = solid.ground(x, z, t.y - 0.6);
  if (water !== null || ny < 0.9 || abs(y - t.y) > 0.6 || sacred(x, z, y)) return null;
  // clear of the tuk-tuk itself, which is not there yet
  const dx = x - t.x,
    dz = z - t.z;
  if (abs(dx * sin(t.yaw) - dz * cos(t.yaw)) < 1.9 && abs(dx * cos(t.yaw) + dz * sin(t.yaw)) < 1.15) return null;
  if (solid.push(x, z, 0.34, y + 0.5, 1.2)[2] || solid.ray(t.x, t.y + 1.2, t.z, x, y + 1.2, z) < 1) return null;
  const lane = road(x, z, kind);
  // nor right at an edge
  return lane > 1 || !level(x, z, y, 0.6, 0.5) ? null : { x, y, z, kind, r: r + lane * 6 };
}
const ROUND = [1.5, 2.1, 2.9, 3.9, 4.8].flatMap((r) => Array.from({ length: 12 }, (_, a) => [r, a]));
export function* stand(t, yaw) {
  const list = [];
  for (const [r, a] of ROUND) {
    const s = room(t, r, a);
    if (s) list.push(s);
    yield null;
  }
  // on looking the way one flew, unless there is a wall before the nose or behind the back, or the tuk-tuk fills the picture
  let best = null,
    most = -1e9;
  for (const s of list)
    for (const turn of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.5, -2.5, PI]) {
      const a = yaw + turn,
        y = s.y + 1.5,
        rest = -abs(turn) * 1.6 - crowds(t, s.x, s.z, a) * 9 - s.r * 0.5;
      if (rest + 6.8 + 6 <= most) continue;
      const ahead = 12 * solid.ray(s.x, y, s.z, s.x + sin(a) * 12, y, s.z - cos(a) * 12, 0.35, true),
        worth = camera.room(s.x, y, s.z, a, 3.4) * 2 + ahead * 0.5 + rest;
      if (worth > most) ((most = worth), (best = { ...s, yaw: a }));
      yield best;
    }
  return best;
}
const SAND = 'sand',
  name = (s) =>
    s.kind === 'wood'
      ? 'deck'
      : s.y > solid.bare(s.x, s.z) + 2.6
        ? 'roof'
        : s.kind === SAND
          ? 'beach'
          : s.kind === 'grass'
            ? 'grass'
            : 'street';
export function* look({ x, y, z }, yaw, { x: vx, y: vy, z: vz } = { x: 0, y: 0, z: 0 }) {
  const p = { x, y, z }, // (it flies on in the meantime)
    v = { x: vx, y: vy, z: vz };
  // a little ahead: nobody who flies stops on the spot
  const x0 = p.x + max(-12, min(12, v.x * 0.45)),
    z0 = p.z + max(-12, min(12, v.z * 0.45)),
    list = [];
  let sea = null;
  yield* gather(p);
  for (let r = 0; r <= FAR; r += r < 12 ? 3 : 4.5) {
    const n = r ? (r < 7 ? 8 : 14) : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + r,
        x = x0 + sin(a) * r,
        z = z0 - cos(a) * r,
        g = solid.ground(x, z, p.y - 2.6);
      yield;
      if (p.y - (g.water ?? g.y) > DEEP) continue;
      const cost = r + max(0, -((x - p.x) * sin(yaw) - (z - p.z) * cos(yaw))) * 0.4;
      if (g.water !== null) {
        const deep = g.water - g.y > 1.3;
        if (deep && p.y > g.water + 1 && (!sea || cost < sea.cost)) sea = { x, z, y: g.water, cost };
        continue;
      }
      if (g.ny < 0.95 || g.on || sacred(x, z, g.y)) continue;
      list.push({ x, z, y: g.y, cost: cost + road(x, z, g.kind) * 3.5 + (g.y > solid.bare(x, z) + 2.6 ? 3 : 0) });
    }
  }
  list.sort((a, b) => a.cost - b.cost);
  for (const close of [false, true]) {
    let left = 24;
    for (const c of list) {
      yield;
      if (!level(c.x, c.z, c.y, 1.3, 0.35) || solid.push(c.x, c.z, 1.25, c.y + 0.45, 1.5)[2]) continue;
      if (!left--) break;
      // along the street, the way it comes from; elsewhere just as it comes
      let turn = Math.atan2(c.x - p.x, -(c.z - p.z));
      if (hypot(c.x - p.x, c.z - p.z) < 4) turn = yaw;
      const s = solid.street(c.x, c.z, 12);
      if (s && s.off < s.half + 4) {
        const along = Math.atan2(s.dx, -s.dz);
        turn = cos(along - turn) < 0 ? along + PI : along;
      }
      const t = { x: c.x, y: c.y, z: c.z, yaw: turn },
        w = yield* way(p, v, { x: c.x, y: c.y + LEG, z: c.z }, close);
      if (!w) continue;
      for (const [r, a] of ROUND) {
        const b = room(t, r, a);
        if (b) return { ...b, yaw, tuk: t, what: name(b), way: w, close };
        yield;
      }
    }
  }
  if (!sea) return null;
  const over = max(sea.y + HANG, solid.bare(sea.x, sea.z) + 1), // (Bangkok's river lies below the level of its map)
    w = yield* way(p, v, { x: sea.x, y: over, z: sea.z }, true);
  return w && { x: sea.x, y: sea.y, z: sea.z, yaw, tuk: null, over: over - LEG, what: 'water', way: w, close: true };
}
const to = (s) => (s.tuk ? { ...s.tuk, y: s.tuk.y + LEG } : { x: s.x, y: s.over + LEG, z: s.z });
// for the hint, which asks all the time: looking for it anew takes ten times as long
export const holds = (s, p, v) =>
  hypot(s.x - p.x - v.x * 0.45, s.z - p.z - v.z * 0.45) < 12 && p.y - s.y < DEEP && p.y > s.y + 2.6
    ? now(way(p, v, to(s), s.close))
    : null;
export const again = (s, p, v) => (hypot(s.x - p.x, s.z - p.z) < FAR + 12 ? now(way(p, v, to(s), true)) : null);
export const stays = (s) =>
  !s.tuk ||
  (abs(solid.ground(s.tuk.x, s.tuk.z, s.tuk.y - 0.6).y - s.tuk.y) < 0.3 &&
    !solid.push(s.tuk.x, s.tuk.z, 1, s.tuk.y + 0.5, 1.4)[2] &&
    !solid.push(s.x, s.z, 0.3, s.y + 0.5, 1.2)[2]);
export const sea = (p) => {
  for (let a = 0; a < 9; a++)
    if (solid.wet(p.x + (a && sin((a * PI) / 4) * FAR), p.z + (a && cos((a * PI) / 4) * FAR)) === null) return false;
  return p.y - solid.wet(p.x, p.z) < DEEP;
};
