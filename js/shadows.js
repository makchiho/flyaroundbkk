// Sun shadows: three maps round the point looked at, each a good four times as wide as the one before. A map is kept until the view
// has moved on, the sun has turned or more of the city has arrived. The small one is redrawn in one go; the two wide ones are made
// out of sight in a fourth map, a slice of the city a frame, and change places with the old one when they are complete.
//
// A mesh in shadowScene may carry
//   cast(texel, i, map) -> false (leave it out), true, how many instances to draw, or a list of meshes with their houses, of which the visible are drawn; texel is the size of a map point in metres, i the map 0 to 2
//   grain          the size in metres of the things it holds: left out of maps too coarse to show them
import * as THREE from 'three';
import { G, Q, camera, renderer, shadowScene } from './engine.js';
import { hooks } from './hooks.js';
import { land } from './land/index.js';
const { Vector3: V3, Matrix4: M4 } = THREE;
const SLICE = 260e3, // triangles a frame for a wide map in the making
  SOON = 0.3, // seconds between two drawings of the small map for what has arrived
  TURN = [0.0012, 0.004, 0.01]; // how far the sun may turn before a map is out of date, radians
const maps = [], // the three on show
  stage = new THREE.Scene(),
  BIASM = new M4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
export let drew = 0; // triangles that the shadows have cost this picture
let pause = false;
/** Something else that is dear has waited long enough for a picture without shadows: the wide maps rest for the next one */
export const giveWay = () => (pause = true);
let spare = null,
  making = null, // { m, i, list, at }
  held = false, // the slice of the frame before has waited
  ver = 0,
  frames = 0;
export const shadowsDirty = () => ver++,
  shadowsAt = () => ver; // changes when something that throws a shadow has come or gone
function map(name) {
  const d = new THREE.DepthTexture(Q.shadow, Q.shadow, THREE.UnsignedIntType);
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  const t = new THREE.WebGLRenderTarget(Q.shadow, Q.shadow, {
      depthTexture: d,
      format: THREE.RedFormat, // nobody looks at the colour: as little of it as can be
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    }),
    cam = new THREE.OrthographicCamera();
  cam.name = name;
  return { t, d, cam, key: '', sun: new V3(), at: new V3(), r: 0, L: 1, ver: -1, when: 0 };
}
export function initShadows() {
  for (const m of [...maps, spare]) if (m) (m.t.dispose(), m.d.dispose());
  maps.length = 0;
  making = null;
  for (let i = 0; i < 3; i++) {
    maps.push(map('shadow' + i));
    G['tS' + i].value = maps[i].d;
    renderer.setRenderTarget(maps[i].t);
    renderer.clear();
  }
  spare = map('shadow');
}
const f = new V3(),
  dir = new V3(),
  cone = new THREE.Frustum(),
  pv = new M4(),
  ball = new THREE.Sphere();
// where map i ought to be now
const want = { r: 0, st: 0, key: '' };
function aim(i, focus, dist) {
  const base = Math.max(70, Math.min(dist * 0.62, 1500)),
    r = i === 0 ? base : i === 1 ? base * 4.2 : Math.min(base * 17, 15000),
    st = r * (i ? 0.22 : 0.1);
  dir.subVectors(focus, camera.position);
  dir.y = 0;
  if (dir.lengthSq() > 1) dir.normalize();
  f.copy(focus).addScaledVector(dir, i === 0 ? r * 0.15 : r * 0.42);
  f.set(Math.round(f.x / st) * st, 0, Math.round(f.z / st) * st);
  f.y = Math.round(land.at(f.x, f.z) / 20) * 20;
  want.r = r;
  want.key = f.x + ',' + f.y + ',' + f.z + ',' + Math.round(Math.log2(r) * 6);
}
// points map m at f; it holds good for the shaders once show() has been called
function place(m, i) {
  const s = G.uSun.value,
    r = want.r,
    L = r * 1.5 + 460 / Math.max(s.y, 0.08), // nothing in the city is taller than 460 m
    cam = m.cam;
  Object.assign(m, { key: want.key, r, L, ver, when: 0 });
  m.sun.copy(s);
  cam.name = 'shadow' + i;
  cam.left = cam.bottom = -r;
  cam.right = cam.top = r;
  cam.near = 0;
  cam.far = 2 * L;
  cam.position.copy(f).addScaledVector(s, L);
  cam.up.set(0, s.y > 0.99 ? 0 : 1, s.y > 0.99 ? 1 : 0);
  cam.lookAt(f);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}
function show(m, i) {
  const a = 'xyz'[i],
    tx = (2 * m.r) / Q.shadow;
  G['tS' + i].value = m.d;
  G['uSM' + i].value.copy(BIASM).multiply(m.cam.projectionMatrix).multiply(m.cam.matrixWorldInverse);
  G.uTx.value[a] = tx;
  G.uBias.value[a] = (tx * 1.2) / (2 * m.L);
  G.uPx3.value[a] = (i === 0 ? 2.4 : 1.6) / Q.shadow;
}
// The scene is measured from another point: the maps hold good from there too, and are drawn again as after any move
hooks.shift.push((dx, dz) => {
  for (const m of [...maps, spare]) {
    if (!m?.key) continue;
    m.cam.position.x += dx;
    m.cam.position.z += dz;
    m.cam.updateMatrixWorld();
    m.key = 'elsewhere';
  }
  maps.forEach((m, i) => m.key && show(m, i));
});
// everything that can throw a shadow into map m and is large enough to show there: [mesh, instances or -1, triangles]
function casters(m, i) {
  const out = [],
    tx = (2 * m.r) / Q.shadow;
  cone.setFromProjectionMatrix(pv.multiplyMatrices(m.cam.projectionMatrix, m.cam.matrixWorldInverse));
  for (const o of shadowScene.children) {
    if (!o.visible || o.grain < tx * 1.2) continue;
    const g = o.geometry;
    let n = -1;
    if (o.cast) {
      const q = o.cast(tx, i, m, cone);
      if (!q) continue;
      if (Array.isArray(q)) {
        for (const p of q) if (p.visible) out.push([p, p.houses, (p.geometry.index.count / 3) * p.houses]);
        continue;
      }
      if (q !== true) n = q;
    }
    if (g && o.frustumCulled) {
      if (o.box) {
        if (!cone.intersectsBox(o.box)) continue;
      } else {
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (!cone.intersectsSphere(ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld))) continue;
      }
    }
    const t = g ? Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count) / 3 : 0;
    out.push([o, n, t * (g?.isInstancedBufferGeometry ? (n < 0 ? g.instanceCount : n) : 1)]);
  }
  return out;
}
function draw(m, list) {
  for (const [o, n, t] of list) {
    if (n >= 0) o.geometry.instanceCount = n;
    drew += t;
  }
  stage.children = list.map((q) => q[0]);
  G.uFace.value.copy(m.sun);
  renderer.setRenderTarget(m.t);
  renderer.render(stage, m.cam);
  G.uFace.value.set(0, 0, 0);
  stage.children = [];
}
function whole(m, i) {
  place(m, i);
  renderer.setRenderTarget(m.t);
  renderer.clear();
  draw(m, casters(m, i));
  show(m, i);
}
function slice(most) {
  const { m, i, list } = making,
    a = making.at;
  let b = a,
    n = 0;
  while (b < list.length && (b === a || n + list[b][2] < most)) n += list[b++][2];
  // cells may have left since the list was made
  draw(m, list.slice(a, b).filter((q) => q[0].parent === shadowScene)); // prettier-ignore
  making.at = b;
  if (b < list.length) return;
  spare = maps[i];
  maps[i] = m;
  show(m, i);
  making = null;
}
// Once a frame. all: the view has jumped, or this is a still: everything at once.
export function shadows(focus, dist, dt, all) {
  const c = G.uSunCol.value,
    s = G.uSun.value;
  const wide = !pause || all;
  frames++;
  drew = 0;
  pause = false;
  if (Math.max(c.x, c.y, c.z) < 1e-4) {
    // no sun and no moon: lit() does not look at the maps, and they catch up when there is light again
    making = null;
    return 0;
  }
  let did = 0,
    next = -1,
    worst = 0;
  for (let i = 0; i < 3; i++) {
    const m = maps[i];
    m.when += dt;
    aim(i, focus, dist);
    const moved = m.key !== want.key,
      turned = m.sun.distanceTo(s) / (all ? 1e-6 : TURN[i]);
    if (!moved && turned < 1 && m.ver === ver) continue;
    // only something has come or gone: at the wheel that happens many times a second, and nobody misses its shadow that soon
    if (!all && m.key && !i && !moved && turned < 1 && m.when < SOON) continue;
    if (all || !m.key) {
      whole(m, i);
      did++;
    } else if (i === 0) {
      if (m.when > 0.02 || !making) {
        whole(m, 0);
        did++;
      }
    } else if (making?.i !== i) {
      // of the two wide ones the one that is furthest behind; new arrivals alone can wait a little
      const late = (moved ? 2 : 0) + turned + (m.ver !== ver && m.when > 0.6 ? 1 : 0);
      if (late > Math.max(worst, 0.999)) {
        worst = late;
        next = i;
      }
    }
  }
  if (all) making = null;
  else if (making) {
    // not in the frame that has drawn the small map, unless that is so in every frame
    if (!wide) held = false;
    else if (did && !held) held = true;
    else {
      slice(did ? SLICE / 3 : SLICE);
      held = false;
    }
  } else if (next > 0 && !did && wide) {
    aim(next, focus, dist);
    place(spare, next);
    renderer.setRenderTarget(spare.t);
    renderer.clear();
    making = { m: spare, i: next, list: casters(spare, next), at: 0 };
    slice(SLICE);
    did++;
  }
  return did;
}
