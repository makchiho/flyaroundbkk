// Grass, rice, crops and undergrowth round the eye: rings of squares, each a mesh full of hills of blades (js/shade/land-plants.js). Near ones have
// many fine blades, those further out fewer and broader ones. The graphics card decides what grows on every spot.
import * as THREE from 'three';
import { O } from './frame.js';
import { land, cover, KIND } from './index.js';
import { WEST, SOUTH } from './height.js';
import { sight } from './quadtree.js';
import { PLANT_VS, PLANT_FS } from '../shade/land-plants.js';
import { COMMON } from '../shade/common.js';
const v = (value) => ({ value });
// side of a square, metres; hills along it; blades in a hill; pieces of a blade; how much broader; distances [0 there, all there, still there, gone]
const RINGS = [
  { side: 2.5, hills: 10, blades: 11, bits: 3, broad: 1, d: [-2, -1, 7, 11] },
  { side: 5, hills: 12, blades: 10, bits: 2, broad: 1.5, d: [7, 11, 24, 34] },
  { side: 15, hills: 17, blades: 9, bits: 1, broad: 2.4, d: [24, 34, 85, 120] },
  { side: 60, hills: 26, blades: 8, bits: 1, broad: 4, d: [85, 120, 260, 420] },
];
const bare = new Uint8Array(32);
bare[KIND.water] = 1;
export const stat = { squares: 0, tris: 0 };
const rings = [],
  up = v(0);
// one square: hills on a grid, blades as strips that end in a point
function square({ hills, blades, bits }) {
  const n = bits * 2 + 1,
    count = hills * hills * blades,
    h = new Uint16Array(count * n * 4),
    b = new Uint8Array(count * n * 4),
    I = new Uint32Array(count * (bits * 2 - 1) * 3);
  let s = 7,
    q = 0,
    t = 0;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < hills; y++)
    for (let x = 0; x < hills; x++) {
      const r1 = r() * 65535,
        r2 = r() * 65535;
      for (let k = 0; k < blades; k++) {
        const turn = (((k + r() * 0.8) / blades) % 1) * 255,
          rnd = r() * 255,
          o = q;
        for (let i = 0; i < n; i++, q++) {
          h.set([((x + 0.5) / hills) * 65535, ((y + 0.5) / hills) * 65535, r1, r2], q * 4);
          b.set([((i >> 1) / bits) * 255, i === n - 1 ? 127.5 : (i & 1) * 255, turn, rnd], q * 4);
        }
        for (let i = 0; i < bits * 2 - 1; i++)
          I.set(i & 1 ? [o + i, o + i + 2, o + i + 1] : [o + i, o + i + 1, o + i + 2], t++ * 3);
      }
    }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(b, 4, true));
  g.setAttribute('aB', g.attributes.position);
  g.setAttribute('aH', new THREE.BufferAttribute(h, 4, true));
  g.setIndex(new THREE.BufferAttribute(q > 65535 ? I : new Uint16Array(I), 1));
  return g;
}
export function init({ E, own, phone, lite }) {
  for (const [i, ring] of RINGS.entries()) {
    if (phone && i === 3) continue;
    const g = square(phone ? { ...ring, blades: Math.ceil(ring.blades * 0.6) } : ring),
      most = 260,
      a = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage),
      d = ring.d.map((x) => (phone && x > 0 ? x * 0.6 : x));
    g.setAttribute('iP', a);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = E.mat(
        PLANT_VS,
        COMMON + PLANT_FS,
        {
          ...own,
          uRing: v(new THREE.Vector4(...d)),
          uHill: v(new THREE.Vector4(ring.side / ring.hills, ring.blades, ring.broad, 0.001)),
          uLandY: up,
        },
        { side: 2 },
      ),
      o = new THREE.Mesh(g, m);
    o.name = 'plants ' + i;
    o.renderOrder = -4;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    E.scene.add(o);
    rings.push({ ...ring, d, a, g, o, m, most, tris: g.index.count / 3 });
  }
}
// does anything grow in that square? looked up in nine spots
const grows = (E, N, s) => {
  if (!cover.a) return true;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const x = Math.floor((E + (s * (i + 0.5)) / 3 - WEST) / cover.step),
        y = Math.floor((N + (s * (j + 0.5)) / 3 - SOUTH) / cover.step);
      if (x < cover.i0 || x >= cover.i1 || y < cover.j0 || y >= cover.j1) continue;
      if (!bare[cover.a[(y & (cover.n - 1)) * cover.n + (x & (cover.n - 1))]]) return true;
    }
  return false;
};
export function draw({ camera, high, pv, px }) {
  const e = camera.position,
    eE = e.x + O.x,
    eN = -(e.z + O.z),
    sees = sight(pv);
  up.value = e.y - high;
  stat.squares = stat.tris = 0;
  for (const r of rings) {
    const s = r.side,
      out = Math.sqrt(Math.max(0, r.d[3] ** 2 - high * high)),
      list = [];
    if (high < r.d[3])
      for (let j = Math.floor((eN - out) / s); j <= (eN + out) / s; j++)
        for (let i = Math.floor((eE - out) / s); i <= (eE + out) / s; i++) {
          const E = i * s,
            N = j * s,
            dx = Math.max(E - eE, 0, eE - E - s),
            dy = Math.max(N - eN, 0, eN - N - s),
            d = Math.hypot(dx, dy, high),
            f = Math.hypot(Math.max(eE - E, E + s - eE), Math.max(eN - N, N + s - eN), high);
          if (d > r.d[3] || f < r.d[0]) continue;
          const x = E - O.x,
            z = -N - O.z,
            y = land.at(x + s / 2, z - s / 2),
            room = 2.5 + s * 0.3;
          if (!sees(x - 1, y - room, z - s - 1, x + s + 1, y + room + 1, z + 1) || !grows(E, N, s)) continue;
          list.push([d, x, z]);
        }
    list.sort((a, b) => a[0] - b[0]);
    const n = Math.min(list.length, r.most);
    for (let i = 0; i < n; i++) r.a.array.set([list[i][1], list[i][2], s], i * 3);
    r.g.instanceCount = n;
    r.o.visible = n > 0;
    r.m.uniforms.uHill.value.w = px;
    r.a.clearUpdateRanges();
    r.a.addUpdateRange(0, n * 3);
    r.a.needsUpdate = true;
    stat.squares += n;
    stat.tris += n * r.tris;
  }
}
