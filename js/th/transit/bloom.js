// Draws the sunflowers by the Pa Sak lake (sunflower.js). They turn their faces to the sun, as young ones do, and look east at night.
// Three meshes for all of them; who is drawn how finely is worked out anew only after some steps.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { O } from '../../land/frame.js';
import { land } from '../../land/index.js';
import { material, caster } from './skin.js';
import { cut } from './many.js';
import { sunflower, rows, FIELDS } from './sunflower.js';
const REACH = [16, 70, 1300],
  MOST = [1600, 16000, 60000];
/** line(): the line to Bua Yai, once its curve is known; slim: a phone */
export function bloom({ line, slim }) {
  let sets = null,
    plants = null, // [E, N, height, seed] of each, as far as the land is known
    known = [], // of each field: { p: its plants, close: with the fine land }
    asked = -1e9,
    last = [1e9, 0, 0, 9],
    near = 0, // metres to the nearest one
    anchor = null;
  const Q = [0, 0, 0, 0, 0];
  // one field: null as long as the land there is not known
  function sow(l, F) {
    const L = [];
    l.course.at((F[0] + F[1]) / 2, Q);
    if (!land.ready(Q[0] - O.x, -Q[1] - O.z)) return null;
    const plant = (s, right, seed) => {
      l.course.at(s, Q);
      const e = Q[0] + Q[3] * right,
        n = Q[1] - Q[2] * right,
        [x, z] = [e - O.x, -n - O.z];
      if (land.water(x, z) === null) L.push(e, n, land.at(x, z), seed);
    };
    rows(F, plant, slim ? 0.5 : 1);
    return L;
  }
  const make = () =>
    [0, 1, 2].map((lod) => {
      const max = Math.round(MOST[lod] * (slim ? 0.5 : 1)),
        { solid: g } = cut(sunflower(lod).arrays()),
        data = [4, 4, 4].map((n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n)),
        put = (geo, m, scene) => {
          ['iA', 'iB', 'iC'].forEach((k, i) => geo.setAttribute(k, data[i]));
          const o = new THREE.Mesh(geo, m);
          Object.assign(o, { frustumCulled: false, matrixAutoUpdate: false, name: 'transit sunflowers' });
          scene.add(o);
          return o;
        },
        meshes = [put(g, material(true), E.scene)];
      meshes[0].layers.set(2); // the lake is too far for them to be seen in it: no mirror draws them
      if (!lod) meshes.push(put(g.clone(), caster(true), E.shadowScene));
      return { data, meshes, max, n: 0 };
    });
  function drop() {
    for (const S of sets ?? []) for (const o of S.meshes) (o.removeFromParent(), o.geometry.dispose());
    sets = plants = null;
    known = [];
    last = [1e9, 0, 0, 9];
  }
  return (dt, eye) => {
    const l = line();
    if (!l?.course) return;
    l.course.at(57400, Q);
    const far = Math.hypot(Q[0] - O.x - eye.x, -Q[1] - O.z - eye.z);
    if (far > 3600) return void (sets && drop());
    // the heights come with the land, the coarse ones first: looked up again until one has been near
    const now = performance.now();
    if (now - asked > 4000) {
      asked = now;
      let anew = false;
      FIELDS.forEach((F, i) => {
        l.course.at((F[0] + F[1]) / 2, Q);
        const close = Math.hypot(Q[0] - O.x - eye.x, -Q[1] - O.z - eye.z) < 700;
        if (known[i] && (known[i].close || !close)) return;
        const p = sow(l, F);
        if (p) ((known[i] = { p, close }), (anew = true));
      });
      if (anew) ((plants = Float64Array.from(known.flatMap((k) => k?.p ?? []))), (last[0] = 1e9));
    }
    if (!plants) return;
    sets ??= make();
    const sun = E.G.uSun.value,
      face = sun.y > 0.02 ? Math.atan2(-sun.z, sun.x) : 0,
      e = eye.x + O.x,
      n = -(eye.z + O.z);
    if (Math.hypot(e - last[0], n - last[1], eye.y - last[2]) < Math.max(3, near / 9) && Math.abs(face - last[3]) < 0.08) {
      for (const S of sets) for (const o of S.meshes) place(o);
      return;
    }
    last = [e, n, eye.y, face];
    anchor = [Math.round(e / 64) * 64, Math.round(n / 64) * 64];
    for (const S of sets) S.n = 0;
    const p = plants;
    near = 1e9;
    for (let i = 0; i < p.length; i += 4) {
      const d = Math.hypot(p[i] - e, p[i + 1] - n, p[i + 2] - eye.y);
      if (d < near) near = d;
      let k = d < REACH[0] ? 0 : d < REACH[1] ? 1 : 2;
      // from afar every other one, half as big again
      if (d > REACH[2] || (d > 190 && i & 4)) continue;
      while (k < 2 && sets[k].n >= sets[k].max) k++;
      const S = sets[k];
      if (S.n >= S.max) continue;
      const j = S.n++ * 4,
        r = p[i + 3] / 1e4,
        [A, B, C] = S.data.map((q) => q.array);
      A[j] = p[i] - anchor[0];
      A[j + 1] = p[i + 2] - 0.28 * r * 1.6;
      A[j + 2] = anchor[1] - p[i + 1];
      A[j + 3] = face + (((r * 7.7) % 1) - 0.5) * 0.7;
      B[j] = -0.1 - 0.16 * ((r * 31) % 1);
      B[j + 1] = 0.16 * ((r * 57) % 1) - 0.08;
      B[j + 2] = B[j + 3] = 0;
      C[j] = r * 97;
      C[j + 1] = C[j + 2] = C[j + 3] = 0;
    }
    for (const S of sets) {
      for (const q of S.data) (q.clearUpdateRanges(), q.addUpdateRange(0, S.n * 4), (q.needsUpdate = true));
      for (const o of S.meshes) ((o.geometry.instanceCount = S.n), (o.visible = S.n > 0), place(o));
    }
  };
  function place(o) {
    o.matrix.makeTranslation(anchor[0] - O.x, 0, -anchor[1] - O.z);
    o.matrixWorldNeedsUpdate = true;
  }
}
