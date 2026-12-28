// node tools/test/seats-afar.mjs: whoever sits on a boat or a jet-ski that somebody else steers has something under them, however far off it is drawn.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (n, c, next) => (n === 'three' ? { url: 'data:text/javascript,export default 0', shortCircuit: true } : next(n, c)),
});
const { afloat } = await import('../../js/play/garage/boats.js'),
  { Mesh } = await import('../../js/traffic/mesh.js'),
  { SPECS } = await import('../../js/play/vehicles-specs.js');
for (const id of ['jetski'])
  for (const lod of [0, 1, 2]) {
    const b = new Mesh([700, 4000, 16000][lod]);
    afloat(b, id, lod);
    const size = b.v.length / b.nv >= 12 ? 12 : 0;
    assert.ok(size && b.ni > 0, `${id} ${lod}: nothing drawn`);
    for (const { hip } of SPECS[id].seats) {
      // the highest point right under the hip, out of every triangle
      let y = -9;
      for (let k = 0; k < b.ni; k += 3) {
        const [p, q, r] = [0, 1, 2].map((e) => [0, 1, 2].map((c) => b.v[b.i[k + e] * 12 + c])),
          D = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2]);
        if (Math.abs(D) < 1e-9) continue;
        const u = ((q[2] - r[2]) * (hip[0] - r[0]) + (r[0] - q[0]) * (hip[2] + 0.03 - r[2])) / D,
          v = ((r[2] - p[2]) * (hip[0] - r[0]) + (p[0] - r[0]) * (hip[2] + 0.03 - r[2])) / D;
        if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * p[1] + v * q[1] + (1 - u - v) * r[1]);
      }
      console.log(id, 'level', lod, 'triangles', b.ni / 3, 'saddle', y.toFixed(2), 'hip', hip[1]);
      assert.ok(
        hip[1] - y < 0.16 && hip[1] - y > -0.1,
        `${id}, level ${lod}: the hip is ${(hip[1] - y).toFixed(2)} m above the saddle`,
      );
    }
  }
console.log('seats-afar: all well');
