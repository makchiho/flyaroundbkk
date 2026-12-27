// Where the flying tuk-tuk comes down when somebody presses E in the air: on whatever one can stand on down there, a street, a square, sand, grass,
// a deck or a roof, and where one gets off beside it.
//   find(p, yaw, v, quick)   quick: only what there is, for the hint. p: where it is in the air, yaw: its heading (0 north, clockwise), v: its speed over the ground { x, y, z }
//                     -> { tuk: { x, y, z, yaw }, x, y, z, yaw: where one stands then, what, way } or null: nothing there within DEEP metres below
//                     what: street roof beach grass deck water; over water there is no tuk: it hangs over it and one jumps in
//   again(s, p, yaw, v)    the same place from where it is now, or null
//   holds(s, p, v)    is that place still a good one from where it is now?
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
// how much of a road it is there: 2 among cars that drive, 1 in the middle of a small lane, where people walk but motorbikes come too, else 0
const road = (x, z, kind) => {
  if (kind !== 'asphalt') return 0;
  const s = solid.street(x, z, 12);
  return !s || s.off > s.half + 0.2 ? 0 : s.class < 5 ? 2 : s.off < s.half - 0.5 ? 1 : 0;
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
function free(p, v, q, way, close) {
  let was = [p.x, p.y, p.z];
  for (let k = 0.1; k < 0.99; k += 0.1) {
    const n = at(p, v, q, way, k);
    if (n[1] < solid.bare(n[0], n[2]) + 0.6 || solid.ray(...was, ...n, close ? 0.6 : 0.2, true) < 1) return false;
    // (its own width, as long as it is not down between the things beside its place)
    if (!close && k < 0.85 && solid.inside(n[0], n[2], 1, n[1] - 0.6, 1.6).length) return false;
    was = n;
  }
  return true;
}
function way(p, v, q, close) {
  const T = max(1.2, min(2.1, 1 + hypot(q.x - p.x, q.y - p.y, q.z - p.z) / 32));
  // straight there, else slower, else in a hop over whatever is in between (close above a roof with a parapet)
  for (const [brake, lift] of [[1, 0], [0.7, 0], [0.4, 0], [0.6, 1.8], [0.4, 4]]) if (free(p, v, q, { T, brake, lift }, close)) return { T, brake, lift }; // prettier-ignore
  return null;
}
// how much of the tuk-tuk is in the way of the first picture, 0 to 1: the eye is a good three metres behind whoever stands at x, z looking along a
function crowds(t, x, z, a) {
  const ex = x - sin(a) * 3.2 + cos(a) * 0.4,
    ez = z + cos(a) * 3.2 + sin(a) * 0.4;
  let n = 0;
  for (const u of [-1.5, -0.5, 0.5, 1.5]) {
    const dx = t.x + sin(t.yaw) * u - ex,
      dz = t.z - cos(t.yaw) * u - ez,
      d = hypot(dx, dz),
      ahead = dx * sin(a) - dz * cos(a);
    if (d < 1.5 || (d < 7 && ahead > d * 0.66)) n += d < 4.5 ? 0.25 : 0.12;
  }
  return n;
}
// quick: only whether there is room for somebody at all
function beside(t, yaw, quick) {
  const list = [];
  for (const r of [1.5, 2.1, 2.9, 3.9, 4.8])
    for (let a = 0; a < 12; a++) {
      const x = t.x + sin((a * PI) / 6) * r,
        z = t.z + cos((a * PI) / 6) * r,
        g = solid.ground(x, z, t.y - 0.6);
      if (g.water !== null || g.ny < 0.9 || abs(g.y - t.y) > 0.6 || sacred(x, z, g.y)) continue;
      // clear of the tuk-tuk itself, which is not there yet
      const dx = x - t.x,
        dz = z - t.z,
        { y, kind } = g;
      if (abs(dx * sin(t.yaw) - dz * cos(t.yaw)) < 1.9 && abs(dx * cos(t.yaw) + dz * sin(t.yaw)) < 1.15) continue;
      if (solid.push(x, z, 0.34, y + 0.5, 1.2)[2] || solid.ray(t.x, t.y + 1.2, t.z, x, y + 1.2, z) < 1) continue;
      const lane = road(x, z, kind);
      if (lane > 1 || !level(x, z, y, 0.6, 0.5)) continue; // nor right at an edge
      if (quick) return { x, y, z, kind };
      list.push({ x, y, z, kind, r: r + lane * 6 });
    }
  // on looking the way one flew, unless there is a wall before the nose or behind the back, or the tuk-tuk fills the picture
  let best = null,
    most = -1e9;
  const t0 = performance.now();
  for (const s of list) {
    for (const turn of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.5, -2.5, PI]) {
      const a = yaw + turn,
        y = s.y + 1.5,
        rest = -abs(turn) * 1.6 - crowds(t, s.x, s.z, a) * 9 - s.r * 0.5;
      if (rest + 6.8 + 6 <= most) continue;
      const ahead = 12 * solid.ray(s.x, y, s.z, s.x + sin(a) * 12, y, s.z - cos(a) * 12, 0.35, true),
        worth = camera.room(s.x, y, s.z, a, 3.4) * 2 + ahead * 0.5 + rest;
      if (worth > most) ((most = worth), (best = { ...s, yaw: a }));
    }
    if (best && performance.now() - t0 > 25) break;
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
export function find(p, yaw, v = { x: 0, y: 0, z: 0 }, quick = false) {
  // a little ahead: nobody who flies stops on the spot
  const x0 = p.x + max(-12, min(12, v.x * 0.45)),
    z0 = p.z + max(-12, min(12, v.z * 0.45)),
    list = [];
  let sea = null;
  for (let r = 0; r <= FAR; r += r < 12 ? 3 : 4.5) {
    const n = r ? (r < 7 ? 8 : 14) : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + r,
        x = x0 + sin(a) * r,
        z = z0 - cos(a) * r,
        g = solid.ground(x, z, p.y - 2.6);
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
    let left = quick ? 10 : 24;
    for (const c of list) {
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
        w = way(p, v, { x: c.x, y: c.y + LEG, z: c.z }, close);
      if (!w) continue;
      const b = beside(t, yaw, quick);
      if (b) return { ...b, tuk: t, what: name(b), way: w };
    }
  }
  if (!sea) return null;
  const over = max(sea.y + HANG, solid.bare(sea.x, sea.z) + 1), // (Bangkok's river lies below the level of its map)
    w = way(p, v, { x: sea.x, y: over, z: sea.z }, true);
  return w && { x: sea.x, y: sea.y, z: sea.z, yaw, tuk: null, over: over - LEG, what: 'water', way: w };
}
/** does what find() has said still hold? For the hint, which asks all the time: looking for it anew takes ten times as long */
export const holds = (s, p, v) =>
  hypot(s.x - p.x - v.x * 0.45, s.z - p.z - v.z * 0.45) < 12 &&
  p.y - s.y < DEEP &&
  !!way(p, v, s.tuk ? { ...s.tuk, y: s.tuk.y + LEG } : { x: s.x, y: s.over + LEG, z: s.z });
/** what find() has said a moment ago, if one still gets there from p: who has read the hint gets what it says */
export function again(s, p, yaw, v) {
  const w = way(p, v, s.tuk ? { ...s.tuk, y: s.tuk.y + LEG } : { x: s.x, y: s.over + LEG, z: s.z }, true);
  if (!w) return null;
  return { ...s, ...(s.tuk && beside(s.tuk, yaw)), way: w };
}
