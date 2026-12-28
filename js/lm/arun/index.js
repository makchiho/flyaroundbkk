// Wat Arun, the Temple of Dawn: the great prang on its terraces, four satellites and four mondops, the ordination hall in its cloister,
// the halls, gates and pavilions round them, and the river front. One light mesh of the whole site is always there; the full
// models and the figures take over near the eye, dithered into each other over some 90 metres so that nothing jumps.
import * as THREE from 'three';
import { stay as add, mat, Q, shadowsDirty } from '../../engine.js';
import { later } from '../../hooks.js';
import { addLamps } from '../../lights.js';
import { plant } from '../../trees.js';
import { split } from '../split.js';
import { geo } from '../shape.js';
import { all } from '../steps.js';
import { ask, shop } from '../yard.js';
import { steps } from '../../lightmap.js';
import { SKIN_VS, SKIN_FS, china } from './skin.js';
import { at, TURN, world } from './site.js';
import { LAMPS, TREES } from './grounds.js';
import { SATROW } from './prang.js';
import { seats } from './halls.js';
import { company } from './company.js';
export { at };
export const range = 1300;
export const replaces = ['Wat Arun'];
export const landmarks = [];
const NEAR = 700, // the full models stand within this distance
  BLEND = 90,
  DEPTH = 'void main(){gl_FragColor=vec4(1.);}',
  v = (value) => ({ value }),
  fig = v(0), // reach of the figures; 0 until they are there
  far = [],
  near = [];
let crowds = [];
// a model from the yard becomes a mesh
function put(q, list, o = {}) {
  const g = geo(q),
    U = { uBand: v(new THREE.Vector4(0, 0, 0, 0)), uFig: fig, ...o.uniforms },
    S = g.attributes.aS,
    m = split(
      add(g, mat(SKIN_VS, SKIN_FS, U, { side: 2, ...o.opts }), mat(SKIN_VS, DEPTH, {}, { side: 2 }), o.order ?? 0),
      (i) => china(Math.round(S.getZ(i))),
      () => mat(SKIN_VS, SKIN_FS, U, { side: 2, ...o.opts, defines: { ...o.opts?.defines, CHINA: 1 } }),
    );
  m.tris = q.tris;
  list.push(m);
  shadowsDirty();
  return m;
}
let yard = null; // ?still: everything is made in the page, at once
const mine = (what, f) => (yard ? f(yard[what]()) : ask('arun', what, [], at, f));
export async function init(ctx) {
  if (ctx?.still) yard = await shop('arun');
  const go = yard ? (f) => f() : later;
  mine('far', (o) => {
    put(o.site, far);
    go(() => {
      const posts = LAMPS.map(([x, z]) => new THREE.Vector2(...world(x, z)));
      put(o.ground, [], {
        uniforms: { uPost: v(posts) },
        opts: {
          defines: { GROUND: 1, POSTS: posts.length },
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -4,
        },
        order: -5,
      });
    });
  });
  go(() => {
    plant(
      'arun',
      TREES.map(([x, z, h, k]) => [...world(x, z), h, k]),
    );
    // what glows from afar: lamp posts, and the floodlights at the feet of the prangs
    const L = LAMPS.map(([x, z]) => {
      const [X, Z] = world(x, z);
      return [X, 3.6, Z, 0.3];
    });
    addLamps('arun', L);
  });
}
// The full models stand in parts, so that what lies outside the picture costs nothing.
export default function () {
  mine('near', ({ parts, row, seats: places }) => {
    Object.assign(SATROW, row);
    if (!yard) seats.splice(0, seats.length, ...places);
    if (yard) {
      for (const q of parts) put(q, near);
      crowds = all(company(fig));
      return;
    }
    for (const q of parts) later(() => put(q, near));
    steps(company(fig), (c) => (crowds = c));
  });
}
export function update(dt, eye) {
  if (!far.length) return;
  const d = Math.hypot(eye.x - at[0], eye.y - 20, eye.z + at[1]),
    small = Q.near < 2000,
    n = small ? NEAR * 0.5 : NEAR,
    ready = crowds.length > 0,
    full = ready && d < n + BLEND + 90;
  fig.value = ready ? (small ? 87 : 175) : 0;
  // both sets are drawn while they dissolve into each other; only one of them casts shadows
  const set = (list, on, shade, ...band) => {
    for (const o of list) {
      o.a.visible = on;
      o.a.material.uniforms.uBand.value.set(...band);
      if (o.b.visible !== shade) ((o.b.visible = shade), shadowsDirty());
    }
  };
  set(near, full, full, 0, 0, n, BLEND);
  set(far, !ready || d > n - 130, !full, ...(ready ? [n, BLEND] : [0, 0]), 0, 0);
  for (const c of crowds) c.update(eye);
}
// for measuring: triangles of every part
export const count = () => ({
  far: far.map((o) => o.tris),
  near: near.map((o) => o.tris),
  crowds: crowds.map((c) => c.tris + ' x ' + c.g.instanceCount),
});
