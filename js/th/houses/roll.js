// The shutters of the shops one stands before go up and down, or fold to the sides, by themselves. A square of houses is built anew when shops have opened or
// shut (near.js); where a shutter of it then hangs elsewhere than before, a leaf of its own moves there in front of the old one or the new.
//   moved(was, is, mid, eye) -> [{ from, to, at }]   the nearest few of two lists `rolls` of mason.js, or none
//   roll(list, mid)          sets them going;   update(dt)   every frame;   shift(dx, dz)
import * as THREE from 'three';
import { scene } from '../../engine.js';
import { M, Mason } from './mason.js';
import { leaf as board, leaves } from './parts.js';
export const ROLL = 13; // numbers a shutter: x, z, floor, yaw, half its width, lower end, upper end, red, green, blue, two of its ink, kind (mason.js)
const NEAR = 24, // metres
  MOST = 3,
  TIME = 2, // seconds from top to bottom
  STAY = 0.6; // so long the leaf still hangs there when it has come down, until the house behind it has changed
const going = new Set();
export function moved(was, is, mid, eye) {
  if (!was || was.length !== is.length) return [];
  const list = [];
  for (let i = 0; i < is.length; i += ROLL) {
    if (Math.abs(was[i + 5] - is[i + 5]) < 0.15) continue;
    const d = Math.hypot(mid.x + is[i] - eye.x, mid.z + is[i + 1] - eye.z, is[i + 2] - eye.y);
    if (d < NEAR) list.push({ d, from: was[i + 5], to: is[i + 5], at: is.slice(i, i + ROLL) });
  }
  return list.sort((a, b) => a.d - b.d).slice(0, MOST);
}
/** material: that of the near houses. Returns the seconds until all that close have come down, 0 if none does */
export function roll(list, mid, material) {
  let last = 0;
  list.forEach((r, i) => {
    const m = new Mason(96),
      g = new THREE.BufferGeometry(),
      put = (name, a, n) => g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
    put('position', m.p, 3);
    put('aQ', m.q, 4);
    put('aU', m.u, 2);
    put('aC', m.c, 4);
    put('aD', m.d, 4);
    g.setIndex(new THREE.BufferAttribute(m.ix, 1).setUsage(THREE.DynamicDrawUsage));
    const o = new THREE.Mesh(g, material),
      // nobody lets go of the chain at the same moment as the neighbour
      one = { ...r, m, o, t: -0.9 * i, time: Math.max(0.5, (TIME * Math.abs(r.to - r.from)) / 2.5) };
    o.name = 'near houses';
    o.userData = { kind: r.at[12], yaw: r.at[3] };
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    o.position.set(mid.x, 0, mid.z);
    o.updateMatrix();
    o.matrixWorld.copy(o.matrix);
    draw(one);
    scene.add(o);
    going.add(one);
    if (r.to < r.from) last = Math.max(last, 0.9 * i + one.time);
  });
  return last;
}
function draw(one) {
  const { m, at, from, to } = one,
    [x, z, y, yaw, , , , , , , , , kind] = at,
    k = Math.max(0, Math.min(1, one.t / one.time)),
    // it starts with a jerk and is caught before it touches down
    go = k * (1.5 - 0.5 * k * k);
  m.n = m.i = 0;
  m.at(x, y, z, yaw);
  m.sky = 0.85;
  if (kind) fold(m, at, to < from ? go : 1 - go);
  else curtain(m, at, from + (to - from) * go, to);
  const G = one.o.geometry;
  for (const a of [G.index, ...Object.values(G.attributes)]) a.needsUpdate = true;
  G.setDrawRange(0, m.i);
}
const PIER = 0.17; // metres from the edge of the bay, where the pattern of the wall begins, to the shutter: shops.js
function ink(m, at) {
  const [r, g, b, d0, d1, kind] = at.slice(7);
  m.ink(0xffffff, M.shutter, d0, d1, kind);
  [m.r, m.g, m.b] = [r, g, b];
}
function curtain(m, at, low, to) {
  const half = at[4],
    top = at[6],
    end = Math.min(low, top - 0.02);
  ink(m, at);
  // the ribs travel with it
  m.quad([-half, end, 0], [half, end, 0], [half, top, 0], [-half, top, 0], [PIER, to, PIER + 2 * half, to + top - end]);
  m.ink([0.3, 0.3, 0.3], M.steel).box(-half, half, end - 0.03, end + 0.03, -0.02, 0.03, 'lrb');
}
// leaves from both sides, in zigzag as long as they are not all pulled out. shut: 0 .. 1
function fold(m, at, shut) {
  const half = at[4],
    top = at[6],
    low = 0.05,
    n = leaves(half),
    leaf = half / n,
    w = leaf * Math.max(shut, 0.04),
    deep = Math.min(0.17, 0.5 * Math.sqrt(Math.max(0, leaf * leaf - w * w)));
  ink(m, at);
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const p = [s * (half - i * w), low, i % 2 ? deep : 0],
        q = [s * (half - (i + 1) * w), low, i % 2 ? 0 : deep],
        [a, b] = s < 0 ? [p, q] : [q, p],
        u = PIER + (s < 0 ? i * leaf : 2 * half - (i + 1) * leaf);
      if (at[12] === 2) board(m, [a[0], a[2]], [b[0], b[2]], low, top, at.slice(7, 10), s < 0 ? i : 2 * n - 1 - i, at[10]);
      else m.quad(a, b, [b[0], top, b[2]], [a[0], top, a[2]], [u, low, u + leaf, top]);
    }
}
// ---- the noise of it ----
const LOUD = 25; // metres
let sound = null;
function noise(one) {
  if (one.d > LOUD || [...going].filter((q) => q.heard && q.t < q.time).length > 1) return;
  one.heard = true;
  const down = one.to < one.from,
    kind = one.at[12],
    { position: p } = one.o,
    at = { x: p.x + one.at[0], y: one.at[2] + 1.6, z: p.z + one.at[1] },
    name = kind ? 'shutter.boards' : down ? 'shutter.down' : 'shutter.up';
  sound ??= import('../../mod/sound.js').catch(() => null);
  sound.then((s) => s?.play(name, { ...at, pitch: (kind === 1 ? 1.25 : 1) * Math.max(0.9, Math.min(1.25, 1.9 / one.time)) }));
}
export function update(dt) {
  for (const one of going) {
    if (one.t <= 0 && one.t + dt > 0) noise(one);
    one.t += dt;
    if (one.t < one.time + STAY) {
      if (one.t - dt < one.time) draw(one);
      continue;
    }
    going.delete(one);
    scene.remove(one.o);
    one.o.geometry.dispose();
  }
}
export function shift(dx, dz) {
  for (const { o } of going) {
    o.position.x += dx;
    o.position.z += dz;
    o.updateMatrix();
    o.matrixWorld.copy(o.matrix);
  }
}
export const count = () => going.size;
