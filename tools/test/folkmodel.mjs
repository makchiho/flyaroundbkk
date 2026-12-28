// node tools/test/folkmodel.mjs: the painted figures on the poses of the crowd: joints where the poses have them, soles on the floor, who gets which
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: 'data:text/javascript,', shortCircuit: true } : next(s, c)) });
const H = await import('../../js/th/humans/index.js');
const { Bones, CLIPS, MODELS, PACES, Table, colours, modelOf } = await import('../../js/th/folk/model.js');
const { BONE } = await import('../../js/play/hero/rig.js');
const { Stir } = await import('../../js/th/folk/stir.js');
const { dress } = await import('../../js/traffic/wardrobe.js');
const { dressFor } = await import('../../js/th/folk/cast.js');
const load = (n) => {
  const b = readFileSync(new URL(`../../js/th/humans/files/${n}.bin`, import.meta.url));
  return H.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
let n = 0;
for (const m of MODELS) {
  const h = load(m.file + '-far'), B = new Bones(h), c = H.corners(h), k = B.k, t0 = performance.now(), T = new Table(B, m.fem); // prettier-ignore
  for (const q of CLIPS) T.fill(q);
  const ms = performance.now() - t0;
  assert.ok(T.data.every(Number.isFinite), m.name + ': all numbers');
  // every corner of every tenth picture: nothing far off, soles near the floor
  const low = {};
  for (const q of CLIPS) {
    const [first, rows] = T.clips[q];
    let least = 9, most = 0; // prettier-ignore
    for (let r = 0; r < rows; r += 4) {
      let floor = 9;
      for (let i = 0; i < c.position.length / 3; i += 3) {
        const v = [0, 0, 0];
        for (let e = 0; e < 4; e++) {
          const s = c.shares[i * 4 + e] / 255, o = ((first + r) * T.width + c.bones[i * 4 + e] * 3) * 4; // prettier-ignore
          if (s) for (let a = 0; a < 3; a++) v[a] += s * (T.data[o + a * 4] * c.position[i * 3] / k + T.data[o + a * 4 + 1] * c.position[i * 3 + 1] / k + T.data[o + a * 4 + 2] * c.position[i * 3 + 2] / k + T.data[o + a * 4 + 3]); // prettier-ignore
        }
        floor = Math.min(floor, v[1]);
        most = Math.max(most, Math.hypot(v[0], v[2]), v[1]);
      }
      least = Math.min(least, floor);
    }
    low[q] = +least.toFixed(3);
    assert.ok(most < 2.1, `${m.name} ${q}: a corner ${most} m off`);
    if (q !== 'pray') assert.ok(least > -0.07 && least < 0.06, `${m.name} ${q}: soles at ${least}`);
  }
  if (process.argv.includes('--say')) console.log(m.name, T.height, 'rows', Math.round(ms), 'ms', JSON.stringify(low));
  n++;
}
{
  // children, monks and uniforms never get one; everybody else does
  const r = (
      (s) => () =>
        (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
    )(7),
    count = {};
  let vests = 0; // prettier-ignore
  for (let i = 0; i < 400; i++) {
    assert.equal(modelOf(dress(r, 'child'), 0, r()), -1);
    for (const role of ['monk', 'school']) assert.equal(modelOf(dressFor(r, role), 0, r(), role), -1, role);
    // the orange of the vest is on the shirt, not that of the trousers
    const win = dressFor(r, 'win', 'win'),
      k = modelOf(win, 0, r(), 'win');
    if (k >= 0 && !MODELS[k].oneCloth) {
      const [, , top, low] = colours(win, 0, k);
      assert.ok(top !== low && top >> 16 > (top & 255) * 2, `a vest of ${top.toString(16)}`);
      vests++;
    }
    // whoever is barefoot gets a figure that has feet
    for (const role of ['giver', 'guest', 'drummer']) {
      const k = modelOf(dressFor(r, role), 0, r(), role);
      assert.ok(k < 0 || MODELS[k].open, `${role}: ${MODELS[k]?.name}`);
    }
    const m = modelOf(dress(r, 'walk'), 0, r());
    count[m] = (count[m] ?? 0) + 1;
  }
  assert.ok(vests > 100, vests + ' vests');
  assert.ok((count[-1] ?? 0) < 60, 'most of a street are figures: ' + JSON.stringify(count));
  if (process.argv.includes('--say')) console.log(count);
  n++;
}
{
  // a hat somebody of the story talks about is on their head
  const { extras } = await import('../../js/th/folk/model.js'),
    { body } = await import('../../js/play/missions/bodies.js'),
    { CAST, GUESTS, who } = await import('../../js/play/missions/cast.js'),
    on = (id) => extras(body(id, who(id).look).row, 0, 'keeper')[0];
  assert.equal(on('lek'), 'backcap');
  assert.equal(on('bua'), 'sun');
  const bare = Object.entries({ ...CAST, ...GUESTS }).filter(([id, c]) => c.look?.wear?.some((w) => /^(straw hat|.*\bcap\b)/.test(w)) && !on(id)); // prettier-ignore
  assert.deepEqual(bare.map(([id]) => id), [], 'their hat is spoken of and not there'); // prettier-ignore
  n++;
}
console.log(n, 'groups of checks passed');
