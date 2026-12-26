// How large the dressed bodies get, to set PLACE in js/th/folk/close.js: node tools/dev/people/sizes.mjs DETAIL COUNT, e.g. .35 60
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (name, c, next) =>
    name === 'three'
      ? { url: 'data:text/javascript,export class DataTexture{};export const RGBAFormat=0,FloatType=0;', shortCircuit: true }
      : next(name, c),
});
const R = '../../../js/';
const { make } = await import(R + 'play/hero/build.js'),
  { wear } = await import(R + 'th/folk/worn.js'),
  { CUTS } = await import(R + 'th/folk/robes.js'),
  { fit } = await import(R + 'th/folk/fit.js'),
  { dressFor, whoIs } = await import(R + 'th/folk/cast.js'),
  { dice } = await import(R + 'play/online/clock.js');
const roles = ['office', 'market', 'monk', 'win', 'tourist', 'walker', 'hill', 'farmer', 'keeper', 'walker', 'dancer', 'walker'];
const [d, n] = [+process.argv[2], +process.argv[3]];
let mv = 0,
  mi = 0,
  ti = 0,
  done = 0,
  bad = 0,
  ms = 0;
for (let i = 0; i < n; i++) {
  const role = roles[i % roles.length];
  let k = 0;
  const row = dressFor(() => dice(i, 77, k++), role, role === 'win' ? 'win' : 'walk'),
    who = whoIs(row, 0, dice(i, 3), role, 'central'),
    f = fit(row, 0, who);
  if (!f) {
    console.log('no fit', role, who.age);
    continue;
  }
  const t = Date.now();
  try {
    const A = wear(make(f.look, d, CUTS), f.look.on, d),
      v = A.pos.length / 3;
    ms += Date.now() - t;
    done++;
    ti += A.index.length / 3;
    for (const q of [A.pos])
      for (const x of q)
        if (!(Math.abs(x) < 2.2)) {
          bad++;
          console.log('bad', role, JSON.stringify(f.look.on), x);
          break;
        }
    if (v > mv) console.log(role, JSON.stringify(f.look.on), f.look.hair.kind, 'corners', (mv = v));
    if (A.index.length > mi) console.log(role, JSON.stringify(f.look.on), f.look.hair.kind, 'index', (mi = A.index.length));
  } catch (e) {
    console.log('FAULT', role, e.stack.slice(0, 300));
  }
}
console.log(d, 'corners', mv, 'index', mi, 'mean triangles', Math.round(ti / done), 'ms', Math.round(ms / done), 'bad', bad);
