// Where a place works out its own ground (js/th/pads.js, `relief`), a finer sheet of it goes along with whoever walks there: the mesh of the land
// has 1.2 m between its points, too coarse for a hole one can put a foot in. It has the land's own shader, so there is no seam to be seen, and
// the land leaves the square out (uRock). It is worked out anew some metres before one reaches the edge, a little in each frame.
import * as THREE from 'three';
import { O } from './frame.js';
import { land } from './index.js';
import { relief, reliefs, shaper } from '../th/pads.js';
import { list } from '../th/list.js';
import { site } from '../th/site.js';
import { layers } from '../play/solid.js';
import { water } from './sea.js';
import { LAND_FS } from '../shade/land.js';
import { COMMON } from '../shade/common.js';
import { clamp, mix } from './noise.js';
export const uRock = { value: new THREE.Vector4(0, 0, 0, 0) }; // (without numbers the last one is 1, and it counts everywhere)
export const stat = { ms: 0 };
const VS = `
precision highp float;
attribute vec4 aN;  // normal, and how open to the sky
uniform vec2 uCorner;
uniform vec3 uNear;
varying vec3 vP, vR;
varying vec2 vQ;
varying vec4 vN;
void main() {
  vP = (modelMatrix * vec4(position, 1.)).xyz;
  vQ = vP.xz - uCorner;
  vR = (modelMatrix[3].xyz - uNear) + position;  // small numbers, see js/shade/land.js
  vN = aN;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const swap = (s, a, b) => {
  if (!s.includes(a)) throw new Error('js/shade/land.js has changed: ' + a);
  return s.replace(a, b);
};
let FS = swap(LAND_FS, 'varying vec2 vQ;\n', 'varying vec2 vQ;\nvarying vec4 vN;\n');
FS = swap(FS, 'if (uRock.w > 0. &&', 'if (false &&');
FS = swap(FS, 'vec3 N = landN(vP.xz, px * .7),', 'vec3 N = normalize(vN.xyz),');
FS = swap(FS, '  // small bumps, from the height', '  ao *= vN.w;\n  // small bumps, from the height');
let n = 257, step = 0.24, half, meshes = [], job = null, now = null, waiting = 0; // prettier-ignore
// Its program is a big one, and few places need it: it is asked for when the first of them is some kilometres away, not at every start
const AHEAD = 9000;
let make = null, homes = null; // prettier-ignore
const wanted = (E, N) => (homes ??= list.filter((p) => p.relief).map(site)).some((s) => Math.hypot(s.E - E, s.N - N) < AHEAD);
export function init(ctx) {
  make = () => build(ctx);
  // the feet find the same ground
  layers.push((x, z) => {
    const r = relief(x + O.x, -(z + O.z), true);
    if (!r || r.part < 0.99) return null;
    foot.y = r.y + r.crust; // (bua-tong: its lime is a mesh of its own over the land, and water runs down it)
    foot.water = r.film > 0.01 ? foot.y + r.film : r.water > foot.y + 0.01 ? r.water : null;
    foot.kind = r.sand > 0.5 ? 'sand' : r.kind === 1 ? 'earth' : 'rock';
    return foot;
  });
}
/** at once, wherever the eye is: for tests */
export const atOnce = () => make?.();
function build({ E, own, phone, mirror }) {
  make = null;
  if (phone) ((n = 161), (step = 0.36));
  half = ((n - 1) / 2) * step;
  const I = new Uint32Array((n - 1) ** 2 * 6);
  for (let j = 0, q = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], q); q += 6; } // prettier-ignore
  const m = E.mat(VS, COMMON + FS, { ...own, ...mirror });
  // two of them: one is seen while the other is worked out
  for (let k = 0; k < 2; k++) {
    const g = new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(I.slice(), 1));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
    g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(n * n * 4), 4, true));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const o = new THREE.Mesh(g, m);
    o.name = 'rock';
    o.renderOrder = -9;
    o.visible = false;
    o.matrixAutoUpdate = false;
    E.scene.add(o);
    meshes.push(o);
  }
}
const foot = { y: 0, kind: 'rock', cut: true, water: null };
// heights of one sheet, row by row, then its normals. E, N: its middle in country metres
function* work(o, E, N) {
  const P = o.geometry.attributes.position, A = o.geometry.attributes.aN, h = new Float32Array(n * n), p = P.array, a = A.array, y0 = land.at(E - O.x, -N - O.z); // prettier-ignore
  let any = false;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const dx = i * step - half, dz = j * step - half, r = relief(E + dx, N - dz, true), flat = land.at(E + dx - O.x, -N + dz - O.z); // prettier-ignore
      // at its edge, and where the banks begin, it lies on the mesh of the land
      const k = r ? clamp((half - 0.6 - Math.max(Math.abs(dx), Math.abs(dz))) / 4) * clamp((r.part - 0.9) * 10) : 0;
      if (k) any = true;
      h[j * n + i] = (k ? mix(flat, r.y, k) : flat) - y0;
    }
    yield;
  }
  if (!any) return false;
  for (let j = 0, q = 0; j < n; j++) {
    for (let i = 0; i < n; i++, q++) {
      const w = h[j * n + Math.max(0, i - 1)], e = h[j * n + Math.min(n - 1, i + 1)], u = h[Math.max(0, j - 1) * n + i], d = h[Math.min(n - 1, j + 1) * n + i], X = w - e, Z = u - d, l = Math.hypot(X, 2 * step, Z); // prettier-ignore
      // light in a hole: what stands higher a step and three steps off
      let shut = 0;
      for (const s of [2, 5]) for (const [b, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) shut += Math.max(0, Math.min(1.5, (h[clamp(j + c * s, 0, n - 1) * n + clamp(i + b * s, 0, n - 1)] - h[q]) / (s * step))); // prettier-ignore
      a[q * 4] = (X / l) * 127;
      a[q * 4 + 1] = ((2 * step) / l) * 127;
      a[q * 4 + 2] = (Z / l) * 127;
      a[q * 4 + 3] = Math.max(0.3, 1 - shut * 0.11) * 127;
      p[q * 3] = i * step - half;
      p[q * 3 + 1] = h[q];
      p[q * 3 + 2] = j * step - half;
    }
    if (j % 2) yield;
  }
  // every square is folded along the wall that crosses it, or walls would have teeth
  const F = o.geometry.index, I = F.array; // prettier-ignore
  for (let j = 0, q = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++, q += 6) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1, f = Math.abs(h[a] - h[d]) < Math.abs(h[b] - h[c]); // prettier-ignore
      ((I[q] = a), (I[q + 1] = c), (I[q + 2] = f ? d : b));
      ((I[q + 3] = f ? a : b), (I[q + 4] = f ? d : c), (I[q + 5] = f ? b : d));
    }
    if (j % 16 === 0) yield;
  }
  P.needsUpdate = A.needsUpdate = F.needsUpdate = true;
  o.at = [E, y0, N];
  return true;
}
// the water of such a place has a colour of its own, and that of all rivers comes back as one leaves
let usual = null, count = 0; // prettier-ignore
function dye(E, N) {
  if (count++ % 60 === 0) reliefs(E - 2000, N - 2000, E + 2000, N + 2000);
  const w = water.uMurk.value[1], b = water.uBody.value[1]; // prettier-ignore
  usual ??= [w.toArray(), b.toArray()];
  const h = shaper(E, N)?.rock.hue?.(), to = h ? [h.murk, h.body] : usual; // prettier-ignore
  for (const [i, v] of [w, b].entries()) v.lerp(aim.fromArray(to[i]), 0.04);
}
const aim = new THREE.Vector3();
const hide = () => {
  now = job = null;
  uRock.value.w = 0;
  for (const o of meshes) o.visible = false;
};
export function follow(eye, up) {
  dye(eye.x + O.x, -(eye.z + O.z));
  if (make && wanted(eye.x + O.x, -(eye.z + O.z))) make();
  if (make) return;
  if (up > 45) return now || job ? hide() : undefined;
  const E = eye.x + O.x, N = -(eye.z + O.z), off = now ? Math.max(Math.abs(E - now.at[0]), Math.abs(N - now.at[2])) : 1e9; // prettier-ignore
  if (off > half * 1.5 && now) hide();
  if (!job && off > half * 0.22 && waiting-- <= 0) {
    if (
      !relief(E, N) &&
      ![1, 2, 3, 4, 5, 6, 7, 8].some((i) => relief(E + half * 0.9 * Math.cos(i * 0.785), N + half * 0.9 * Math.sin(i * 0.785)))
    )
      ((waiting = 20), now && hide());
    else if (land.ready(eye.x, eye.z)) {
      const o = meshes[now === meshes[0] ? 1 : 0];
      job = { o, f: work(o, E, N) };
    }
  }
  if (job) {
    const t = performance.now(),
      most = now ? 2.5 : 12; // the first one is waited for
    let s;
    do s = job.f.next();
    while (!s.done && performance.now() - t < most);
    stat.ms = performance.now() - t;
    if (s.done) {
      if (s.value) {
        for (const o of meshes) o.visible = o === job.o;
        now = job.o;
      } else ((waiting = 20), hide());
      job = null;
    }
  }
  if (now) {
    now.matrix.makeTranslation(now.at[0] - O.x, now.at[1], -now.at[2] - O.z);
    now.matrixWorld.copy(now.matrix);
    // (as long as its program is worked on the sheet stays out of the picture, see warm() in js/engine.js: no hole in the land for it then)
    uRock.value.set(now.at[0] - O.x, -now.at[2] - O.z, half - 0.3, now.layers.mask ? 1 : 0);
  }
}
/** the sheet will not be the last word yet: for whoever waits before a picture is taken */
export const busy = () => !!job;
