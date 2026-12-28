// Makes the detailed bodies of passers-by out of sight of the main thread (js/play/hero/build.js), one after the other, the most wanted
// first. In: { id, look, detail, most } or { drop: id }; out: { id, mesh, ms } or { id, fault }. most: nothing, or [triangles aimed at, metres
// a surface may move for that]. Every figure is a dressed grown person: fit.js sees to who is asked for, build.js to what they wear.
import { make } from '../../play/hero/build.js';
import { thin } from '../../play/hero/thin.js';
import { wear } from './worn.js';
import { CUTS } from './robes.js';
import { mane } from './mane.js';
const OWN = { ...CUTS, hair: mane };
const queue = [];
let busy = false;
function next() {
  const job = queue.shift();
  if (!job) return void (busy = false);
  busy = true;
  const t0 = performance.now();
  try {
    const whole = wear(make(job.look, job.detail, OWN), job.look.on, job.detail),
      { pos, nrm, uv, bones, shares, info, foldA, foldB, turnA, turnB, index, groups, soft } = job.most
        ? thin(whole, ...job.most)
        : whole,
      mesh = { pos, nrm, uv, bones, shares, info, foldA, foldB, turnA, turnB, index, groups, soft };
    postMessage({ id: job.id, mesh, ms: performance.now() - t0 }, [...new Set(Object.values(mesh).filter((a) => a?.buffer).map((a) => a.buffer))]); // prettier-ignore
  } catch (e) {
    postMessage({ id: job.id, fault: String(e?.stack || e).slice(0, 400) });
  }
  setTimeout(next); // lets newer wishes in
}
onmessage = ({ data }) => {
  if (data.drop !== undefined) {
    const i = queue.findIndex((q) => q.id === data.drop);
    if (i >= 0) queue.splice(i, 1);
    return;
  }
  queue.push(data);
  queue.sort((a, b) => a.d - b.d);
  if (!busy) next();
};
