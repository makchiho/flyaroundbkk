// The Grand Palace and the temple in its north-east corner. Two versions of everything come out of the same functions: a light one
// that always stands, and a detailed one, made part by part when the eye comes near. They cross over point by point, so nothing pops.
import * as THREE from 'three';
import { stay as add, mat, kill, shadowsDirty, Q } from '../../engine.js';
import { later, spent } from '../../hooks.js';
import { plant } from '../../trees.js';
import { walkway, crowd } from '../../mod/people.js';
import { VS, FS, DFS } from './shade.js';
import { PARTS } from './parts-list.js';
import { uMap, LAMPS } from './lamps.js';
import { ask, shop } from '../yard.js';
import { inStrips } from '../../strips.js';
import { addLamps } from '../../lights.js';
import { TREES, WALKS, GROUPS } from './plan.js';
export const at = [-4200, 620]; // centre of the site, plan metres
export const range = 0; // no hero kit here
export const replaces = ['Wat Phra Kaew', 'Grand Palace'];
export const landmarks = [];
const V = PARTS.map((p) => new THREE.Vector2(0, p[5] ?? 1));
const st = PARTS.map(() => ({ near: null, busy: false, k: 0 }));
let U,
  small,
  still,
  ready = false;
const material = (near) => {
  const u = { ...U, uNear: { value: near } },
    o = { side: THREE.DoubleSide, defines: { PARTS: PARTS.length } };
  return [mat(VS, FS, u, o), mat(VS, DFS, u, { side: THREE.DoubleSide, defines: { PARTS: PARTS.length, DEPTH: 1 } })];
};
// buffers of a finished Make (yard.js) as a mesh
function mesh(o, near) {
  const g = new THREE.BufferGeometry(),
    A = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
  g.setIndex(new THREE.BufferAttribute(o.i, 1));
  A('position', o.p, 3);
  A('aN', o.n, 4, true);
  A('aC', o.c, 4, true);
  A('aU', o.u, 4);
  A('aE', o.e, 4);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...o.ball), o.ball[3]);
  return add(g, ...material(near));
}
// a picture painted in the yard, as the ground's map; ready(t): the card has it
function map(p, ready) {
  const c = Object.assign(document.createElement('canvas'), { width: p.width, height: p.height });
  c.getContext('2d').drawImage(p, 0, 0);
  p.close?.();
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  still ? ready(spent(t, true)) : inStrips(t, ready, true);
}
let yard = null; // ?still: everything is made in the page, at once
const mine = (what, a, [x, y], f) => (yard ? f(yard[what](...a)) : ask('palace', what, a, [x, y], f));
export const stat = { ms: 0, far: 0, near: {}, reach: 1 }; // reach: scale of the switching distances, half on phones
const timed = (f) => () => {
  const t = performance.now();
  f();
  stat.ms += performance.now() - t;
};
export async function init(ctx) {
  still = ctx.still;
  small = Q.near < 2000;
  stat.reach = small ? 0.5 : 1;
  U = { uPart: { value: V }, tMap: { value: null }, tNear: { value: null }, uMap: { value: new THREE.Vector4(...uMap) } };
  if (still) yard = await shop('palace');
  mine('far', [small ? 1024 : 2048], at, (o) =>
    map(o.map, (t) => {
      U.tMap.value = t;
      const go = still ? (f) => f() : later;
      go(timed(() => map(o.near, (t) => (U.tNear.value = t))));
      go(
        timed(() => {
          mesh(o.shape, 0);
          stat.far = o.tris;
          ready = true;
          shadowsDirty();
        }),
      );
    }),
  );
  later(() =>
    addLamps(
      'palace',
      LAMPS.map(([x, y]) => [x, 4, -y, 0.3]),
    ),
  );
  // visitors
  later(() => {
    for (const [w, n, ...Q] of WALKS) walkway('palace', Q, { width: w, perMetre: n });
    for (const [x, y, h, n, r, a] of GROUPS) crowd('palace', x, y, h, n, r, a);
  });
  later(() =>
    plant(
      'palace',
      TREES.map(([x, y, h, kind]) => [x, -y, h, kind]),
    ),
  );
}
export function update(dt, eye) {
  if (!ready) return;
  PARTS.forEach(([f, x, y, r, D], i) => {
    const s = st[i],
      R = D * stat.reach,
      d = Math.hypot(Math.hypot(x - eye.x, y + eye.z), eye.y) - r;
    if (f === 'slab') return;
    if (!s.near && !s.busy && d < R * 1.35) {
      s.busy = true;
      mine('near', [i], [x, y], (o) => {
        s.near = mesh(o.shape, 1);
        stat.near[f] = o.tris;
        s.busy = false;
        s.k = 0;
      });
    }
    if (s.near && d > R * 2.6) {
      kill(s.near);
      s.near = null;
      V[i].x = 0;
      shadowsDirty();
      return;
    }
    if (!s.near) return;
    // across a band of distance, and never faster than in half a second
    const want = Math.min(1, Math.max(0, (R * 1.12 - d) / (R * 0.24)));
    s.k += Math.min(Math.abs(want - s.k), still ? 1 : dt * 2) * Math.sign(want - s.k);
    const was = V[i].x > 0.5;
    V[i].x = s.k;
    s.near.a.visible = s.k > 0;
    s.near.b.visible = s.k > 0.5;
    if (was !== s.k > 0.5) shadowsDirty();
  });
}
