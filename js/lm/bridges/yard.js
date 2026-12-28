// The shapes of the bridges and grand axes, plain and detailed. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Mason } from './mason.js';
import { ready } from '../ready.js';
import { rama8 } from './rama8.js';
import { bhumibol } from './bhumibol.js';
import { rama9, kanchana } from './rama9.js';
import { memorial, pokklao, taksin, pinklao, krungthon, rama3, rama7 } from './river.js';
import { ananta } from './ananta.js';
import { bencha } from './bencha.js';
import { victory } from './vm.js';
const MODELS = {
  rama8,
  ananta,
  bencha,
  victory,
  bhumibol,
  rama9,
  kanchana,
  memorial,
  pokklao,
  taksin,
  pinklao,
  krungthon,
  rama3,
  rama7,
};
/** the plain models of all of them in one mesh, s: the number of the site; the cables, lamps and carriageways of all */
export function plain(names) {
  const parts = [],
    stays = [],
    lamps = [],
    tris = [],
    R = { p: [], n: [], a: [], i: [] };
  for (const name of names) {
    const b = new Mason();
    b.fine = false;
    for (const _ of MODELS[name](b));
    parts.push(b.done());
    tris.push(b.tris);
    for (const v of b.stays) stays.push(v);
    for (const v of b.lamps) lamps.push(v);
    const k = R.p.length / 3;
    for (const n of ['p', 'n', 'a']) for (const v of b.road[n]) R[n].push(v);
    for (const v of b.road.i) R.i.push(v + k);
  }
  const nv = parts.reduce((a, o) => a + o.p.length / 3, 0),
    ni = parts.reduce((a, o) => a + o.i.length, 0),
    M = {
      p: new Float32Array(nv * 3),
      n: new Int8Array(nv * 4),
      c: new Uint8Array(nv * 4),
      f: new Uint8Array(nv * 4),
      w: new Float32Array(nv * 2),
      s: new Float32Array(nv),
      i: new Uint32Array(ni),
    };
  let v = 0,
    i = 0;
  parts.forEach((o, id) => {
    M.p.set(o.p, v * 3);
    M.w.set(o.w, v * 2);
    for (const k of ['n', 'c', 'f']) M[k].set(o[k], v * 4);
    M.s.fill(id, v, v + o.p.length / 3);
    for (let j = 0; j < o.i.length; j++) M.i[i++] = o.i[j] + v;
    v += o.p.length / 3;
  });
  const road = { p: Float32Array.from(R.p), n: Float32Array.from(R.n), a: Float32Array.from(R.a), i: Uint32Array.from(R.i) };
  return { far: ready(M), stays, lamps, road, tris };
}
/** one of them in full; little: posts, lamps and lions, seen from close by only */
export function near(name) {
  const b = new Mason(65536);
  b.tiny = new Mason(16384);
  for (const _ of MODELS[name](b));
  return { big: ready(b.done()), little: b.tiny.nv ? ready(b.tiny.done()) : null, tris: [b.tris, b.tiny.tris] };
}
