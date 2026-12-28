// node tools/test/castbody.mjs : the people of the stories have a body of their own age, and the same one wherever they are put
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (name, c, next) =>
    name === 'three'
      ? { url: 'data:text/javascript,export class DataTexture{};export const RGBAFormat=0,FloatType=0;', shortCircuit: true }
      : next(name, c),
});
const { CAST, GUESTS } = await import('../../js/play/missions/cast.js'),
  { body } = await import('../../js/play/missions/bodies.js'),
  { modelOf, MODELS, barefoot } = await import('../../js/th/folk/model.js');
let n = 0;
for (const [id, { look }] of Object.entries({ ...CAST, ...GUESTS })) {
  if (!look?.body) continue;
  const b = body(id, look),
    m = MODELS[modelOf(b.row, 0, b.seed, b.role)]?.name,
    age = look.age ?? 40;
  assert.equal(b.seed, body(id, look).seed);
  if (!m || barefoot(b.row, 0, b.role)) continue; // only two of the figures can take their shoes off
  const old = m === 'granny' || m === 'uncle';
  assert.ok(old ? age >= 50 : age < 55, `${id}, ${age}: ${m}`);
  n++;
}
// whoever puts them gives the seed along with the row
for (const f of ['world', 'pupils', 'fleet'])
  for (const l of readFileSync(new URL(`../../js/play/missions/${f}.js`, import.meta.url), 'utf8').split('\n'))
    if (/row: (b|q)\./.test(l)) assert.match(l, /seed: (b|q)\./, f + ': ' + l.trim().slice(0, 90));
console.log(`castbody ok: ${n} people`);
