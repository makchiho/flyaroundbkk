// The roller doors of the shops one stands before go up and down by themselves. A square of houses is built anew when shops have opened or
// shut (near.js); where a shutter of it then hangs elsewhere than before, a leaf of its own rolls there in front of the old one or the new.
//   moved(was, is, mid, eye) -> [{ from, to, at }]   the nearest few of two lists `rolls` of mason.js, or none
//   roll(list, mid)          sets them going;   update(dt)   every frame;   shift(dx, dz)
import * as THREE from 'three';
import { scene } from '../../engine.js';
import { M, Mason } from './mason.js';
export const ROLL = 12; // numbers a shutter: x, z, floor, yaw, half its width, lower end, upper end, red, green, blue, seed, rust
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
    const m = new Mason(32),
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
    [x, z, y, yaw, half, , top, r, g, b, seed, rust] = at,
    k = Math.max(0, Math.min(1, one.t / one.time)),
    // it starts with a jerk and is caught before it touches down
    low = from + (to - from) * k * (1.5 - 0.5 * k * k),
    end = Math.min(low, top - 0.02);
  m.n = m.i = 0;
  m.at(x, y, z, yaw);
  m.sky = 0.85;
  m.ink(0xffffff, M.shutter, seed, rust);
  [m.r, m.g, m.b] = [r, g, b];
  // the ribs travel with it
  m.quad([-half, end, 0], [half, end, 0], [half, top, 0], [-half, top, 0], [-half, to, half, to + top - end]);
  m.ink([0.3, 0.3, 0.3], M.steel).box(-half, half, end - 0.03, end + 0.03, -0.02, 0.03, 'lrb');
  const G = one.o.geometry;
  for (const a of [G.index, ...Object.values(G.attributes)]) a.needsUpdate = true;
  G.setDrawRange(0, m.i);
}
export function update(dt) {
  for (const one of going) {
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
