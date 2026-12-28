// The shapes of the market. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Mk } from '../oldtown/mk.js';
import { S } from './surfaces.js';
import { far as roofs, fine } from './sheds.js';
import { ground, lines } from './ground.js';
import { tower } from './tower.js';
import { halls } from './halls.js';
import { depot } from './depot.js';
import { lanes } from './lanes.js';
import { MODELS, Copies } from './models.js';
import { cut } from '../ready.js';
import { all } from '../steps.js';
// the fronts of the stalls are painted by a program of their own
function sorted(m) {
  const o = m.raw(),
    [n, size] = o.a.aN;
  o.cut = cut(o.i, (i) => [S.stall, S.board].includes(Math.round(n[i * size + 3])));
  return o;
}
/** far: always there; fine: the smaller parts of roofs and halls; near: stalls and alleys, in pieces; copies: { kind: { rows, model } } */
export function market() {
  const F = new Mk(),
    N = new Mk(),
    near = [],
    K = new Copies(),
    copies = {};
  ground(F);
  all(roofs(F));
  all(halls(F, N));
  tower(F, N);
  depot(F, N);
  lines(N);
  all(fine(N));
  all(lanes((i) => (near[Math.min(i, 4)] ??= new Mk()), K));
  for (const k in K.k) {
    const m = new Mk();
    MODELS[k][0](m.at(0, 0));
    copies[k] = { rows: new Float32Array(K.k[k]), model: m.raw() };
  }
  return { far: sorted(F), fine: sorted(N), near: near.map(sorted), copies };
}
