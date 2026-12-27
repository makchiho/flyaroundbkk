// From the air down to the player: while the ground there is still on its way the picture stays up in the free air, looking at the place;
// once somebody stands there it comes down behind them on a curve that touches nothing.
//   begin(cam, x, z)   cam: the camera of the page. From where it is, or from HIGH metres over a place far away
//   hang(dt)           -> { x, y, z, rx, ry, fov }, until there is ground
//   shy(box)           what one has just got out of, { x, z, yaw, hl, hw, y0, y1 }: the curve keeps away from it, or its roof fills the picture
//   land(dt, v)        -> the same, on the way to v (the view of camera.js), or null: it is there
//   dt is real time: on a slow machine a step of the game is much shorter than what has passed
import * as solid from './solid.js';
const HIGH = 70,
  NEAR = 400, // further away than this it does not fly there but begins above the place
  p = { x: 0, y: 0, z: 0, rx: 0, ry: 0, fov: 52 },
  to = { x: 0, z: 0 };
let on = false,
  way = null, // the curve: { a, b, c: its first three points (the fourth is the view), t, T }
  known = false,
  box = null,
  tries = 0;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)),
  turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  smooth = (k) => k * k * (3 - 2 * k),
  stuck = (x, y, z, r = 0.6) => solid.inside(x, z, r, y - r, 2 * r).length > 0 || y < solid.bare(x, z) + 1.2;
export const active = () => on;
export const landing = () => !!way;
/** the picture has to be shut: it is about to jump under a deck, or has just done so */
export const dark = () => !!way && way.wait !== undefined && way.seen < 2;
export function end() {
  on = false;
  way = null;
}
export function shift(dx, dz) {
  for (const o of [p, to, box, way?.a, way?.b, way?.c]) if (o) ((o.x += dx), (o.z += dz));
}
export function begin(cam, x, z) {
  on = true;
  known = false;
  tries = 0;
  way = box = null;
  to.x = x;
  to.z = z;
  const c = cam.position,
    e = cam.rotation,
    q = cam.quaternion;
  Object.assign(p, { x: c.x, y: c.y, z: c.z, rx: e.x, ry: -e.y, fov: cam.fov });
  if (q) {
    // whoever moved it before may turn it in another order
    p.rx = Math.asin(cl(2 * (q.w * q.x - q.y * q.z), -1, 1));
    p.ry = Math.atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
  }
  const bare = solid.bare(x, z);
  if (Math.hypot(c.x - x, c.z - z) > NEAR || c.y > bare + NEAR || c.y < solid.bare(c.x, c.z) + 1) {
    Object.assign(p, { x: x - Math.sin(p.ry) * 34, z: z + Math.cos(p.ry) * 34 });
    p.y = Math.max(bare, solid.bare(p.x, p.z)) + HIGH;
    aim(1);
  }
}
/** the place turns out to lie a little further on: the picture stays where it is */
export const over = (x, z) => ((to.x = x), (to.z = z), (known = false));
// turns to the place, k: how much of the way
function aim(k, x = to.x, y = solid.bare(to.x, to.z) + 1.5, z = to.z) {
  const flat = Math.hypot(x - p.x, z - p.z);
  // from straight above there is no direction to turn to
  if (flat > 2) p.ry = turn(p.ry + turn(Math.atan2(x - p.x, p.z - z) - p.ry) * k);
  p.rx += (cl(Math.atan2(y - p.y, flat), -1.45, 0.6) - p.rx) * k;
}
export function hang(dt) {
  // what has only now arrived may stand where it hangs: up out of it
  for (let k = 0; k < 80 && stuck(p.x, p.y, p.z); k++) p.y += 3;
  known ||= solid.ready(p.x, p.z, 20) && solid.ready(to.x, to.z, 30);
  if (known) {
    // slowly nearer, to 24 m behind the place and 26 m over it, as long as nothing is in the way
    const dx = p.x - to.x,
      dz = p.z - to.z,
      d = Math.hypot(dx, dz) || 1,
      gx = to.x + (dx / d) * 24 - p.x,
      gz = to.z + (dz / d) * 24 - p.z,
      gy = Math.min(0, solid.bare(to.x, to.z) + 26 - p.y),
      l = Math.hypot(gx, gy, gz);
    if (l > 0.5) {
      const s = Math.min(l, 3 * dt) / l,
        q = Math.min(1, 5 / l);
      if (free(p, { x: p.x + gx * q, y: p.y + gy * q, z: p.z + gz * q }, 0.8))
        ((p.x += gx * s), (p.y += gy * s), (p.z += gz * s));
    }
  }
  aim(1 - Math.exp(-1.6 * dt));
  return p;
}
// nothing between two points, for something so wide
function free(a, b, wide) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = Math.hypot(dx, dz) || 1,
    [sx, sz] = [(-dz / l) * wide, (dx / l) * wide];
  for (const [x, y, z] of [
    [0, 0, 0],
    [sx, 0, sz],
    [-sx, 0, -sz],
    [0, wide, 0],
    [0, -wide, 0],
  ])
    // prettier-ignore
    if (solid.ray(a.x + x, a.y + y, a.z + z, b.x + x, b.y + y, b.z + z, 0) < 1) return false;
  return true;
}
const at = (w, v, k) => {
  const i = 1 - k,
    [a, b, c, d] = [i * i * i, 3 * i * i * k, 3 * i * k * k, k * k * k],
    f = (n) => w.a[n] * a + w.b[n] * b + w.c[n] * c + v[n] * d;
  return { x: f('x'), y: f('y'), z: f('z') };
};
const PARTS = 10;
function clears(w, v) {
  let was = w.a;
  for (let k = 1; k <= PARTS; k++) {
    const q = at(w, v, k / PARTS);
    // the last bit is the view's own, which has its walls close by
    if (!solid.ready(q.x, q.z, 3) || !free(was, q, k === PARTS ? 0.05 : k === PARTS - 1 ? 0.15 : 0.4)) return false;
    was = q;
  }
  return true;
}
export const shy = (b) => (box = b && { ...b });
const off = ({ x, y, z }) => {
  const c = Math.cos(box.yaw),
    s = Math.sin(box.yaw),
    dx = x - box.x,
    dz = z - box.z;
  return Math.hypot(
    Math.max(0, Math.abs(dx * c - dz * s) - box.hl),
    Math.max(0, y - box.y1, box.y0 - y),
    Math.max(0, Math.abs(dx * s + dz * c) - box.hw),
  );
};
// how near the curve comes to it, more than it has to for its two ends
function skims(w, v) {
  const ends = Math.min(off(w.a), off(v));
  let least = 9;
  for (let k = 0.1; k < 0.96; k += 0.05) least = Math.min(least, off(at(w, v, k)));
  return Math.max(0, Math.min(2.4, ends) - least);
}
// round it: a bow to either side, or higher
function round(v) {
  const a = { x: p.x, y: p.y, z: p.z },
    dx = v.x - a.x,
    dz = v.z - a.z,
    l = Math.hypot(dx, dz) || 1,
    L = [];
  for (const side of [0, 2, -2, 4, -4, 6, -6, 9, -9])
    for (const up of [0, 1.5, 3]) {
      const put = (k) => ({
          x: a.x + dx * k - (dz / l) * side,
          y: a.y + (v.y - a.y) * k + up,
          z: a.z + dz * k + (dx / l) * side,
        }),
        w = { a, b: put(0.33), c: put(0.67) };
      L.push([skims(w, v) * 6 + Math.abs(side) * 0.35 + up * 0.6, w]);
    }
  L.sort((x, y) => x[0] - y[0]);
  return L.find(([, w]) => clears(w, v))?.[1];
}
const mid = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
function find(v) {
  const a = { x: p.x, y: p.y, z: p.z };
  if (box && Math.hypot(a.x - v.x, a.z - v.z) < 30) {
    const w = round(v);
    if (w) return w;
  }
  // the last bit from behind and not steeply, so that one sees where one will be going
  if (Math.hypot(a.x - v.x, a.z - v.z) > 5 || a.y > v.y + 8)
    for (const r of [8, 6, 4])
      for (const h of [0.35, 0.6])
        for (const s of [0, 0.3, -0.3, 0.6, -0.6]) {
          const c = { x: v.x - Math.sin(v.ry + s) * r, y: v.y + r * h, z: v.z + Math.cos(v.ry + s) * r };
          for (const far of [2.4, 1.2]) {
            const b = { x: v.x + (c.x - v.x) * far, y: Math.max(c.y, v.y + (a.y - v.y) * 0.55), z: v.z + (c.z - v.z) * far },
              w = { a, b, c };
            if (clears(w, v)) return w;
          }
        }
  const line = { a, b: mid(a, v, 0.33), c: mid(a, v, 0.67) };
  if (clears(line, v)) return line;
  // round what is in the way: down over a point beside the player, the nearest first, best from behind
  const L = [];
  for (const r of [3, 8, 16, 28, 42])
    for (const h of [1, 5, 13, 26])
      for (let k = 0; k < 16; k++) {
        const s = v.ry + Math.PI + (k * Math.PI) / 8,
          c = { x: v.x + Math.sin(s) * r, y: v.y + h, z: v.z - Math.cos(s) * r },
          b = { x: (a.x + c.x) / 2, y: Math.max(a.y, c.y), z: (a.z + c.z) / 2 };
        L.push([Math.hypot(c.x - a.x, c.z - a.z) + r + Math.min(k, 16 - k) * 1.5, { a, b, c }]);
      }
  L.sort((x, y) => x[0] - y[0]);
  for (const [, w] of L) if (clears(w, v)) return w;
  // no way from up there (a deck lies over the street): it begins again as far up as one can see from the player
  for (const [, { c }] of L.sort((x, y) => y[1].c.y - x[1].c.y || x[0] - y[0])) {
    const w = { a: c, b: mid(c, v, 0.33), c: mid(c, v, 0.67) };
    // (that is a jump: it happens in the dark, see dark())
    if (!stuck(c.x, c.y, c.z) && clears(w, v)) return Object.assign(w, { wait: 0.35, seen: 0 });
  }
  return null;
}
export function land(dt, v) {
  if (!on) return null;
  if (!way) {
    way = find(v);
    if (!way) return (end(), null);
    way.T = cl(Math.hypot(way.a.x - v.x, way.a.y - v.y, way.a.z - v.z) / 20, 1, 3);
    way.t = 0;
    if (!way.wait) Object.assign(p, way.a);
  }
  if (way.wait > 0) {
    way.wait -= Math.min(dt, 0.2); // two pictures at least, or it would jump before the eye is shut
    if (way.wait <= 0) {
      Object.assign(p, way.a);
      aim(1, ...v.at);
    }
    return { ...p };
  }
  // one picture from the new place is drawn before the eye opens
  if (way.seen < 2 && way.seen++ < 1) return { ...p };
  const from = smooth(way.t);
  way.t += Math.min(dt / way.T, 0.16); // seven pictures at least, however slow
  if (way.t >= 1) return (end(), null);
  const k = smooth(way.t),
    q = at(way, v, k);
  // the player has walked on, and the curve with them, into something, or a house has only now arrived: another one from here
  for (let j = 1, a = p; j <= 4; j++) {
    const b = j < 4 ? at(way, v, from + ((k - from) * j) / 4) : q;
    if (solid.ray(a.x, a.y, a.z, b.x, b.y, b.z, 0) < 1) {
      way = null;
      return ++tries < 5 ? land(0, v) : (end(), null);
    }
    a = b;
  }
  Object.assign(p, q);
  aim(1 - Math.exp(-5 * dt), ...v.at);
  const s = k * k * k,
    // near the ground it no longer looks down on to the paving
    low = -0.61 - Math.max(0, Math.hypot(p.x - v.x, p.y - v.y, p.z - v.z) - 6) * 0.1;
  return {
    x: p.x,
    y: p.y,
    z: p.z,
    rx: Math.max(low, p.rx + (v.rx - p.rx) * s),
    ry: p.ry + turn(v.ry - p.ry) * s,
    fov: p.fov + (v.fov - p.fov) * k,
  };
}
