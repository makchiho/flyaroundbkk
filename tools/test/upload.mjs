// node tools/test/upload.mjs : js/upload.js leaves the card with the very numbers three.js would have sent, whatever is written into the lists between passes
import assert from 'node:assert';
import * as THREE from '../../lib/three.module.min.js';
import { sparing, stat } from '../../js/upload.js';
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const KIND = {
  5126: [1, null],
  35664: [2, THREE.Vector2],
  35665: [3, THREE.Vector3],
  35666: [4, THREE.Vector4],
  35676: [16, THREE.Matrix4],
};
const card = new Map(); // uniform -> numbers
const flat = (v, n) => (typeof v[0] === 'number' ? Array.from(v) : v.slice(0, n).flatMap((q) => q.toArray()));
const make = (type, size) => ({
  type,
  size,
  setValue(gl, v) {
    const c = card.get(this) ?? new Float32Array(size * KIND[type][0]);
    flat(v, size).forEach((q, i) => i < c.length && (c[i] = q));
    card.set(this, c);
  },
});
const programs = [],
  info = { programs, render: { frame: 0 } },
  uniforms = [];
for (let p = 0; p < 6; p++) {
  const seq = Object.keys(KIND).flatMap((t) => [make(+t, 1 + ((rnd() * 9) | 0)), make(+t, 3)]);
  seq.push({ type: 35678, size: 4, setValue() {} }, { type: 5126, setValue() {} }); // pictures and single numbers are not touched
  programs.push({ getUniforms: () => ({ seq }) });
  uniforms.push(...seq.filter((u) => u.size && KIND[u.type]));
}
sparing({ info });
for (const p of programs) (p.getUniforms(), p.getUniforms());
const fill = (type, n) => {
  const [w, K] = KIND[type];
  if (!K || rnd() < 0.3) return Float32Array.from({ length: n * w - (rnd() < 0.2 && n > 1 ? w : 0) }, rnd);
  return Array.from({ length: n + ((rnd() * 2) | 0) }, () => new K().fromArray(Array.from({ length: 16 }, rnd)));
};
const lists = new Map(uniforms.map((u) => [u, [fill(u.type, u.size), fill(u.type, u.size)]]));
const should = new Map(uniforms.map((u) => [u, new Float32Array(u.size * KIND[u.type][0])]));
for (let pass = 0; pass < 400; pass++) {
  info.render.frame++;
  for (const L of lists.values())
    for (const l of L)
      if (rnd() < 0.2) {
        const i = (rnd() * l.length) | 0;
        if (typeof l[i] === 'number') l[i] = rnd() < 0.2 ? 0 : rnd();
        else l[i].fromArray(Array.from({ length: 16 }, rnd));
      }
  for (let draw = 0; draw < 4; draw++)
    for (const u of uniforms) {
      const l = lists.get(u)[rnd() < 0.7 ? 0 : 1];
      u.setValue(null, l);
      flat(l, u.size).forEach((q, i) => i < should.get(u).length && (should.get(u)[i] = q));
      assert.deepEqual(card.get(u), should.get(u));
    }
}
assert(stat.sent < stat.asked * 0.7);
console.log(`upload ok: ${stat.asked} asked, ${stat.sent} sent`);
