// node tools/test/boxes.mjs : the painted houses of a cell in stretches (js/boxes.js): every house is in its new place once, whatever is in view is drawn, for
// any way of looking, the sizes keep apart, and a street needs few calls and few of the houses
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { tile } from './city.mjs';
const three = new URL('../../lib/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: three, shortCircuit: true } : next(s, c)) });
const THREE = await import('three'),
  { Boxes, stretches } = await import('../../js/boxes.js');
const S = 1250;
let views = 0,
  drawn = 0,
  whole = 0,
  calls = 0;
for (const [, D] of (await tile('5_6')).filter(([, D]) => D.a).slice(0, 8)) {
  const mesh = () => ({ visible: true, removeFromParent() {} }),
    q = new Boxes(D, S, () => new THREE.InstancedBufferGeometry(), mesh),
    all = D.n[2],
    key = (a, i) => Array.from(a.subarray(i, i + 4)).join();
  assert.equal(q.at.at(-1), all);
  // the same houses, each of its size
  for (let g = 0, from = 0; g < 3; from = D.n[g++]) {
    const was = [],
      is = [];
    for (let i = from; i < D.n[g]; i++) {
      was.push(key(D.a, i * 4) + '/' + key(D.b, i * 4) + '/' + (D.ag ? [D.ag[i * 2], D.ag[i * 2 + 1]] : ''));
      is.push(
        key(q.data.array, i * 10) +
          '/' +
          key(q.data.array, i * 10 + 4) +
          '/' +
          (D.ag ? [q.lie.array[i * 2], q.lie.array[i * 2 + 1]] : ''),
      );
      assert.equal(q.data.array[i * 10 + 9], g * 4);
    }
    assert.deepEqual(is.sort(), was.sort());
  }
  const mid = new THREE.Vector3(3000, 0, -2000),
    cam = new THREE.PerspectiveCamera(50, 0.6, 0.5, 20000),
    cone = new THREE.Frustum(),
    p = new THREE.Vector3(),
    far = [90000, 3200, 700];
  for (let k = 0; k < 120; k++) {
    cam.position.set(mid.x + Math.sin(k * 7) * 900, 2 + ((k * 37) % 5) ** 3 * 4, mid.z + Math.cos(k * 3) * 900);
    cam.rotation.set(-0.1 * (k % 4), k * 1.3, 0, 'YXZ');
    cam.updateMatrixWorld();
    cone.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const r = k % 3;
    q.lay(r, cone, mid, -6, 300, cam.position, (g) => far[g]);
    const on = new Uint8Array(all);
    for (const o of q.sets[0]) {
      if (!o.visible) continue;
      const a = o.geometry.attributes.aA.offset / 10;
      assert(!on.subarray(a, a + o.houses).some((v) => v), 'a house twice');
      on.fill(1, a, a + o.houses);
      calls++;
      drawn += o.houses;
    }
    assert(!on.subarray(D.n[r]).some((v) => v), 'a size too small');
    views++;
    whole += D.n[r];
    const A = q.data.array;
    for (let i = 0; i < D.n[r]; i++) {
      p.set(mid.x + (A[i * 10] / 65535 - 0.5) * S, 3, mid.z + (0.5 - A[i * 10 + 1] / 65535) * S);
      const size = i < D.n[0] ? 0 : i < D.n[1] ? 1 : 2;
      if (cone.containsPoint(p) && p.distanceTo(cam.position) < far[size]) assert(on[i], 'a house in view is missing');
    }
  }
}
assert.deepEqual(
  stretches(
    Uint32Array.from({ length: 193 }, (_, i) => i * 1000),
    (t) => t % 2,
    0,
    [],
    3,
  ).length,
  3,
);
console.log(
  `boxes ok: ${views} views, ${(drawn / views).toFixed(0)} of ${(whole / views).toFixed(0)} houses drawn, ${(calls / views).toFixed(1)} calls a cell`,
);
process.exit();
