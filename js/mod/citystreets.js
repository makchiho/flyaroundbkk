// Streets outside the hero district: pavements beside the asphalt, made from the road ribbons of each cell as the eye comes near. What
// stands on them is laid out by js/th/roadside/.
import * as THREE from 'three';
import { alt, cells, mat, scene, slide, PULL, S } from '../engine.js';
import { hooks, later } from '../hooks.js';
import { COMMON } from '../shade/common.js';
import { ROAD_VS, WALK_FS } from '../shade/road.js';
import { inArea, built, small } from '../hero/ground.js';
import { TOWN } from '../th/roadside/catalog.js';
import { home } from '../land/frame.js';

const PAVE = [0, 3.4, 3.2, 2.8, 1.9, 1.1]; // pavement width by class of road
const walks = new Map(),
  waiting = new Map();
const ROADO = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquation: THREE.AddEquation,
  depthTest: false,
  depthWrite: false,
  side: 2,
};
function pavement(cell, D) {
  const { p, a, i } = D.g,
    n = a.length / 4,
    P = new Float32Array(p),
    A = new Float32Array(a),
    ok = new Uint8Array(n),
    village = cell.wild && (D.b?.length ?? 0) / 4 < TOWN; // its lanes have grass at their edge
  for (let v = 0; v + 1 < n; v += 2) {
    const e = PAVE[a[v * 4 + 3] % 16] || 0;
    // in the country a road beyond the last houses has none
    if (!e || (village && a[v * 4 + 3] % 16 > 3) || (cell.wild ? (a[v * 4 + 3] / 16) & (4 | 8 | 64 | 128) : p[v * 3 + 1] > 0.4))
      continue;
    ok[v] = ok[v + 1] = 1;
    const k = e / a[v * 4 + 2],
      dx = (p[v * 3 + 3] - p[v * 3]) * k,
      dz = (p[v * 3 + 5] - p[v * 3 + 2]) * k;
    P[v * 3] -= dx;
    P[v * 3 + 2] -= dz;
    P[v * 3 + 3] += dx;
    P[v * 3 + 5] += dz;
    A[v * 4] -= e;
    A[v * 4 + 4] += e;
    A[v * 4 + 2] = A[v * 4 + 6] = a[v * 4 + 2] + 2 * e;
  }
  const I = i.filter((q, k) => ok[q] && ok[i[k - (k % 3)]] && ok[i[k - (k % 3) + 1]] && ok[i[k - (k % 3) + 2]]);
  if (!I.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aR', new THREE.BufferAttribute(A, 4));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.boundingSphere = cell.ball.clone(); // the cell's own moves with it, this one with the matrix of the shape
  const m = new THREE.Mesh(
    g,
    mat(
      ROAD_VS,
      COMMON + WALK_FS,
      { uCell: cell.u.uCell, uPull: { value: cell.wild ? PULL : 0 } },
      { ...ROADO, depthTest: cell.wild },
    ),
  );
  m.matrixAutoUpdate = false;
  m.renderOrder = -5.5;
  scene.add(m);
  walks.set(cell.key, m);
}

export function init() {
  hooks.shift.push((dx, dz) => walks.forEach((m) => slide(m, dx, dz)));
  hooks.cell.push((cell, D) => {
    if (!D.g) return;
    waiting.set(cell.key, { cell, D });
  });
  hooks.drop.push((cell) => {
    waiting.delete(cell.key);
    const m = walks.get(cell.key);
    if (m) {
      scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      walks.delete(cell.key);
    }
  });
}
// the generated lamps of the district give way to the ones that really stand there; a set that has been added to is gone through again
function hushLamps() {
  for (const o of scene.children) {
    const c = o.isPoints && o.geometry.attributes.aL;
    if (!c || o.userData.own || o.userData.hushed === c.version) continue;
    const p = o.geometry.attributes.position.array,
      n = Math.min(c.count, o.geometry.drawRange.count);
    let any = false;
    for (let i = 0; i < n; i++) {
      const x = p[i * 3],
        z = p[i * 3 + 2];
      if (x < -270 || x > 1900 || z < -600 || z > 500 || p[i * 3 + 1] > 30 || !inArea(x, -z)) continue;
      c.setXYZ(i, 0, 0, 0);
      any = true;
    }
    if (any) c.needsUpdate = true;
    o.userData.hushed = c.version;
  }
}
export function update(eye) {
  if (built && home()) hushLamps();
  let best = null,
    bd = small() ? 350 : 650;
  if (alt() < 900)
    for (const [k, { cell }] of waiting) {
      if (!cell.full) continue;
      const d = Math.hypot(Math.max(Math.abs(cell.mid.x - eye.x) - S / 2, 0), Math.max(Math.abs(cell.mid.z - eye.z) - S / 2, 0));
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
  if (best) {
    const { cell, D } = waiting.get(best);
    waiting.delete(best);
    later(() => cells.get(best) === cell && pavement(cell, D));
  }
  for (const [k, m] of walks) m.visible = alt() < 620 && (cells.get(k)?.d ?? 0) < 620;
}
