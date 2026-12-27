// node tools/dev/transit/heads.mjs [how many] : sews many passengers in Node, at both levels, and says whose body comes without a head
import { registerHooks } from 'node:module';
const root = new URL('../../../', import.meta.url).href,
  three = root + 'lib/three.module.min.js',
  ENGINE = `import * as THREE from '${three}';
export const G={},Q={near:3000},scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),mat=(vs,fs)=>({vertexShader:vs,fragmentShader:fs});`;
registerHooks({
  resolve: (name, c, next) =>
    name === 'three'
      ? { url: three, shortCircuit: true }
      : name.endsWith('/engine.js')
        ? { url: 'data:text/javascript,' + encodeURIComponent(ENGINE), shortCircuit: true }
        : next(name, c),
});
const J = root + 'js/',
  { make } = await import(J + 'play/hero/build.js'),
  { wear } = await import(J + 'th/folk/worn.js'),
  { CUTS } = await import(J + 'th/folk/robes.js'),
  { mane } = await import(J + 'th/folk/mane.js'),
  { dressFor, whoIs } = await import(J + 'th/folk/cast.js'),
  { fit } = await import(J + 'th/folk/fit.js'),
  { BONE } = await import(J + 'play/hero/rig.js'),
  { dice } = await import(J + 'play/online/clock.js'),
  { readFileSync } = await import('node:fs'),
  detail = [...readFileSync(new URL('js/th/folk/close.js', root), 'utf8').matchAll(/detail: ([\d.]+)/g)].map((q) => +q[1]),
  OWN = { ...CUTS, hair: mane },
  ROLES = ['walker', 'market', 'keeper', 'campus', 'farmer', 'tourist', 'office', 'giver'],
  N = +process.argv[2] || 300;
let sewn = 0,
  none = 0,
  bad = 0;
for (let i = 0; i < N; i++) {
  let k = 0;
  const role = ROLES[i % ROLES.length],
    look = dressFor(() => dice(i * 7919 + 13, 4, k++), role, 'stand'),
    who = whoIs(look, 0, dice(i, 5), role, 'central'),
    f = who.close ? fit(look, 0, who) : null;
  if (!f) {
    none++;
    continue;
  }
  for (const d of detail) {
    const m = wear(make(f.look, d, OWN), f.look.on, d);
    sewn++;
    // triangles that hang on the head, among those that are really drawn
    let n = 0,
      nan = 0;
    for (const g of m.groups)
      for (let q = g.start; q < g.start + g.count; q += 3) {
        const v = m.index[q];
        if (!(m.pos[v * 3 + 1] === m.pos[v * 3 + 1])) nan++;
        for (let b = 0; b < 4; b++)
          if (m.bones[v * 4 + b] === BONE.head && m.shares[v * 4 + b] > (m.shares instanceof Uint8Array ? 127 : 0.5)) n++;
      }
    if (n < 300 || nan)
      (bad++, console.log('no head', i, role, d, n, nan, JSON.stringify(f.look.hair), JSON.stringify(f.look.on)));
  }
}
console.log(`${sewn} bodies sewn, ${none} without a close body, ${bad} without a head`);
process.exit(bad ? 1 : 0);
