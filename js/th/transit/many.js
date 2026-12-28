// Things of which many are drawn: one mesh for each model and level of detail, placed anew every frame from an anchor near the eye.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { material, caster, pane } from './skin.js';
import { K } from './kinds.js';
import { wordy } from './still.js';
export const anchor = new THREE.Vector3();
const sets = [];
// the arrays of a Shape as a geometry (from Shape.arrays() or the worker); panes of glass apart, for they are laid over the finished picture
export function cut(a) {
  const solid = [],
    clear = [];
  for (let i = 0; i < a.index.length; i += 3)
    (a.aK[a.index[i] * 4] >= K.pane && a.aK[a.index[i] * 4] < K.gone ? clear : solid).push(
      a.index[i],
      a.index[i + 1],
      a.index[i + 2],
    );
  const geo = (index) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', attr(a.position, 3));
    g.setAttribute('normal', attr(a.normal, 4, true));
    g.setAttribute('aC', attr(a.aC, 4, true));
    g.setAttribute('aK', attr(a.aK, 4));
    g.setAttribute('aS', attr(a.aS, 2));
    g.setIndex(new THREE.BufferAttribute(a.index instanceof Uint32Array ? new Uint32Array(index) : new Uint16Array(index), 1));
    return g;
  };
  const kept = new Map(),
    attr = (x, n, norm) => kept.get(x) || kept.set(x, new THREE.BufferAttribute(x, n, norm)).get(x);
  return { solid: geo(solid), clear: clear.length ? geo(clear) : null, tris: a.index.length / 3 };
}
// a pool for up to `max` copies; shade: false casts no shadow
export function many(arrays, max, { shade = true, name = 'transit' } = {}) {
  const { solid, clear, tris } = cut(arrays),
    data = [4, 4, 4].map((n) =>
      new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage),
    );
  const S = { n: 0, max, tris, data, meshes: [], sent: 0, words: wordy(arrays), used: performance.now() };
  const mesh = (g, m, scene, order) => {
    ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, data[i]));
    const o = new THREE.Mesh(g, m);
    g.instanceCount = 0;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    o.visible = false;
    o.name = name;
    o.renderOrder = order;
    scene.add(o);
    S.meshes.push(o);
    return o;
  };
  mesh(solid, material(true), E.scene, 0);
  if (clear) mesh(clear, pane(true), E.scene, 6);
  if (shade) S.shadow = mesh(solid.clone(), caster(true), E.shadowScene, 0);
  S.drop = () => {
    for (const o of S.meshes) (o.removeFromParent(), o.geometry.dispose());
    sets.splice(sets.indexOf(S), 1);
  };
  sets.push(S);
  return S;
}
// x, y, z in the scene, a: direction, radians to the left from east
export function emit(S, x, y, z, a, pitch, roll, livery, flags, seed, way, fan, words = 0) {
  const n = S.n;
  if (n >= S.max) return -1;
  S.n++;
  const [A, B, C] = S.data,
    i = n * 4;
  A.array[i] = x - anchor.x;
  A.array[i + 1] = y - anchor.y;
  A.array[i + 2] = z - anchor.z;
  A.array[i + 3] = a;
  B.array[i] = pitch;
  B.array[i + 1] = roll;
  B.array[i + 2] = livery;
  B.array[i + 3] = flags;
  C.array[i] = seed;
  C.array[i + 1] = way;
  C.array[i + 2] = fan;
  C.array[i + 3] = words;
  return n;
}
export const begin = (eye) => {
  anchor.set(Math.round(eye.x / 64) * 64, 0, Math.round(eye.z / 64) * 64);
  for (const S of sets) S.n = 0;
};
export function flush() {
  for (const S of sets) {
    for (const o of S.meshes) {
      o.visible = S.n > 0;
      o.geometry.instanceCount = S.n;
      if (S.n) ((o.matrix.makeTranslation(anchor.x, anchor.y, anchor.z)), (o.matrixWorldNeedsUpdate = true)); // prettier-ignore
    }
    if (!S.n) continue;
    for (const d of S.data) {
      d.clearUpdateRanges();
      d.addUpdateRange(0, S.n * 4);
      d.needsUpdate = true;
    }
  }
}
/** is one with writing on it drawn just now? far: also those far away */
export const says = (far) => sets.some((S) => S.n && S.words && (far || !S.far));
export const tally = () => sets.reduce((t, S) => [t[0] + S.n * S.tris, t[1] + (S.n ? S.meshes.length : 0)], [0, 0]);
