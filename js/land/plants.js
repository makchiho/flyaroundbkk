// Grass, rice, crops and undergrowth round the eye: rings of squares, each a mesh full of hills of blades (js/shade/land-plants.js). Near ones have
// many fine blades, those further out fewer and broader ones. The graphics card decides what grows on every spot.
import * as THREE from 'three';
import { O } from './frame.js';
import { land, cover, KIND } from './index.js';
import { WEST, SOUTH, old } from './height.js';
import { ring } from './ring.js';
import { kept } from '../th/pads.js';
import * as floors from './floors.js';
import { PLANT_VS, PLANT_FS } from '../shade/land-plants.js';
import { COMMON } from '../shade/common.js';
const v = (value) => ({ value });
// side of a square, metres; hills along it; blades in a hill; pieces of a blade; how much broader; distances [0 there, all there, still there, gone]
// (the squares are small, for all of one is drawn when a corner of it is in the picture; 9600 m must be a whole number of them, see uCorner)
const RINGS = [
  { side: 12.5 / 11, hills: 5, blades: 12, bits: 4, broad: 1, d: [-2, -1, 5, 8] },
  { side: 2.5, hills: 6, blades: 8, bits: 2, broad: 1.85, d: [5, 8, 16, 24] },
  { side: 12, hills: 15, blades: 9, bits: 1, broad: 2.5, d: [16, 24, 60, 85] },
  { side: 30, hills: 14, blades: 7, bits: 1, broad: 4.9, d: [60, 85, 170, 260] },
];
const bare = new Uint8Array(32);
bare[KIND.water] = bare[25] = bare[26] = 1;
export const stat = { squares: 0, tris: 0, rings: [] };
const rings = [],
  up = v(0),
  south = v(0); // 1 in the south, where it rains all year and the woods are never dry (as js/land/woods.js has it)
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
      most = 500,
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
          uSouth: south,
          ...floors.uniforms,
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
// Does anything grow in that square? Looked up in nine spots. 2: something that may reach two metres sideways, 1: no more than 1.2, 0: nothing
const grows = (E, N, s) => {
  if (!cover.a) return 2;
  let is = 0;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const x = Math.floor((E + (s * (i + 0.5)) / 3 - WEST) / cover.step),
        y = Math.floor((N + (s * (j + 0.5)) / 3 - SOUTH) / cover.step);
      if (x < cover.i0 || x >= cover.i1 || y < cover.j0 || y >= cover.j1) continue;
      const k = cover.a[(y & (cover.n - 1)) * cover.n + (x & (cover.n - 1))];
      if (!bare[k]) is = Math.max(is, k === KIND.forest ? 1 : 2);
    }
  return is;
};
const span = [0, 0, 2];
export function draw({ camera, high, sees, px }) {
  up.value = camera.position.y - high;
  south.value = Math.max(0, Math.min(1, (-160000 + camera.position.z + O.z) / 120000));
  stat.squares = stat.tris = 0;
  floors.step(camera.position);
  for (const r of rings) {
    const s = r.side,
      list = ring(camera.position, high, s, r.d[0], r.d[3], sees, (i, j, E, N) => {
        // the old city has its own gardens, and what is street there the cover does not know
        if (old(E + s / 2, N + s / 2)) {
          if (s > 20 || !floors.lush(E, N, s)) return null; // (the furthest ring is left out: the city has enough to draw)
          span[0] = -2;
          span[1] = 4;
          span[2] = 2;
          return span;
        }
        const is = grows(E, N, s);
        if (!is || (s < 20 && !kept(E + s / 2, N + s / 2, 'blade'))) return null;
        const y = land.at(E + s / 2 - O.x, -(N + s / 2) - O.z);
        span[0] = y - 2.5 - s * 0.3;
        span[1] = y + 3.5 + s * 0.3;
        span[2] = is > 1 ? 2 : 1.2;
        return span;
      }),
      n = Math.min(list.length, r.most);
    for (let i = 0; i < n; i++) r.a.array.set([list[i][1], list[i][2], s], i * 3);
    r.g.instanceCount = n;
    r.o.visible = n > 0;
    r.m.uniforms.uHill.value.w = px;
    r.a.clearUpdateRanges();
    r.a.addUpdateRange(0, n * 3);
    r.a.needsUpdate = true;
    stat.squares += n;
    stat.tris += n * r.tris;
    stat.rings[rings.indexOf(r)] = n * r.tris;
  }
}
