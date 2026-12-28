// Grass, rice, crops and undergrowth round the eye: rings of squares, each a mesh full of hills of blades (js/shade/land-plants.js). Near ones have
// many fine blades, those further out fewer and broader ones. The graphics card decides what grows on every spot.
import * as THREE from 'three';
import { O } from './frame.js';
import { land, cover, changes, KIND } from './index.js';
import { WEST, SOUTH, old } from './height.js';
import { ring } from './ring.js';
import { kept } from '../th/pads.js';
import * as floors from './floors.js';
import { Survey } from './survey.js';
import { stat as roads } from '../cut.js';
import { PLANT_VS, PLANT_FS } from '../shade/land-plants.js';
import { COMMON } from '../shade/common.js';
const v = (value) => ({ value });
// side of a square, metres; hills along it; blades in a hill; pieces of a blade; how much broader; distances [0 there, all there, still there, gone]
// plain: [metres, pieces]: from there on the same blades have fewer pieces. With two of them at arm's length a broad leaf has an elbow
// (the squares are small, for all of one is drawn when a corner of it is in the picture; 9600 m must be a whole number of them, see uCorner)
const RINGS = [
  {
    side: 12.5 / 11,
    hills: 5,
    blades: 12,
    bits: 4,
    broad: 1,
    d: [-2, -1, 5, 8],
    plain: [
      [2.6, 3],
      [5, 2],
    ],
  },
  { side: 2.5, hills: 6, blades: 8, bits: 2, broad: 1.85, d: [5, 8, 16, 24] },
  { side: 12, hills: 15, blades: 9, bits: 1, broad: 2.5, d: [16, 24, 60, 85] },
  { side: 30, hills: 14, blades: 7, bits: 1, broad: 4.9, d: [60, 85, 170, 260] },
];
const bare = new Uint8Array(32);
bare[KIND.water] = bare[25] = bare[26] = 1;
export const stat = { squares: 0, tris: 0, rings: [], survey: null };
const MOST = 500, // squares of a ring
  rings = [],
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
// the hills alone: of all the corners of one the first
function tufts(g, each) {
  const { array } = g.attributes.aH,
    out = new Uint16Array((array.length / each) | 0);
  for (let i = 0; i < out.length; i += 4) for (let k = 0; k < 4; k++) out[i + k] = array[i * each + k];
  return out;
}
let survey = null;
export function init({ E, own, phone, lite }) {
  survey = new Survey(E.renderer);
  stat.survey = survey.stat;
  floors.changed(() => changes.cover++);
  for (const [i, ring] of RINGS.entries()) {
    if (phone && i === 3) continue;
    const d = ring.d.map((x) => (phone && x > 0 ? x * 0.6 : x)),
      blades = phone ? Math.ceil(ring.blades * 0.6) : ring.blades;
    const part = (bits, name) => {
      const g = square({ ...ring, blades, bits }),
        a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iP', a);
      g.instanceCount = 0;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
      const m = E.mat(
          PLANT_VS,
          COMMON + PLANT_FS,
          {
            ...own,
            uRing: v(new THREE.Vector4(...d)),
            uHill: v(new THREE.Vector4(ring.side / ring.hills, bits, ring.broad, 0.001)),
            uLandY: up,
            uSouth: south,
            ...floors.uniforms,
          },
          { side: 2 },
        ),
        o = new THREE.Mesh(g, m);
      o.name = name;
      o.renderOrder = -4;
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      E.scene.add(o);
      return { a, g, o, m, tris: g.index.count / 3 };
    };
    const parts = [part(ring.bits, 'plants ' + i), ...(ring.plain ?? []).map(([, n]) => part(n, `plants ${i} of ${n}`))];
    rings.push({ ...ring, d, parts });
    const ask = E.mat('#define SURVEY\n' + PLANT_VS, 'void main() { gl_FragColor = vec4(1.); }', parts[0].m.uniforms);
    survey.add(ask, ring.hills ** 2, { hills: tufts(parts[0].g, blades * (ring.bits * 2 + 1)) });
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
  survey.begin(performance.now());
  const now = changes.ground + changes.cover + roads.draws;
  for (const [k, r] of rings.entries()) {
    const s = r.side,
      list = ring(camera.position, high, s, r.d[0], r.d[3], sees, (i, j, E, N) => {
        // the old city has its own gardens, and what is street there the cover does not know
        if (old(E + s / 2, N + s / 2)) {
          if (s > 20 || !floors.lush(E, N, s) || survey.bare(k, i, j, now, E - O.x, -N - O.z, s)) return null; // (the furthest ring is left out: the city has enough to draw)
          span[0] = -2;
          span[1] = 4;
          span[2] = 2;
          return span;
        }
        const is = grows(E, N, s);
        if (!is || (s < 20 && !kept(E + s / 2, N + s / 2, 'blade')) || survey.bare(k, i, j, now, E - O.x, -N - O.z, s))
          return null;
        const y = land.at(E + s / 2 - O.x, -(N + s / 2) - O.z);
        span[0] = y - 2.5 - s * 0.3;
        span[1] = y + 3.5 + s * 0.3;
        span[2] = is > 1 ? 2 : 1.2;
        return span;
      }),
      n = Math.min(list.length, MOST);
    let from = 0,
      all = 0;
    // the list begins with the nearest
    r.parts.forEach((p, part) => {
      const end = r.plain?.[part]?.[0] ?? 1e9;
      let to = from;
      while (to < n && list[to][0] < end) to++;
      const m = to - from;
      for (let i = 0; i < m; i++) p.a.array.set([list[from + i][1], list[from + i][2], s], i * 3);
      from = to;
      p.g.instanceCount = m;
      p.o.visible = m > 0;
      p.m.uniforms.uHill.value.w = px;
      p.a.clearUpdateRanges();
      p.a.addUpdateRange(0, m * 3);
      p.a.needsUpdate = true;
      all += m * p.tris;
    });
    stat.squares += n;
    stat.tris += all;
    stat.rings[rings.indexOf(r)] = all;
  }
  survey.end();
}
