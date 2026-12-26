// one shirt with several settings of the fall: node drape.mjs "{full:1.05,stiff:.05}" ...  -> shots/hero-drape.png
import { make } from '../../../js/play/hero/build.js';
import * as W from '../../../js/play/hero/wardrobe.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { Frame, skinned } from '../../../js/play/hero/pose.js';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
const V = [];
const lin = (c) => [16, 8, 0].map((e) => ((c >> e) & 255) / 255);
for (const d of process.argv.slice(2)) {
  const o = W.OUTFITS[0].look,
    q = W.cut(o);
  const D = eval('(' + d + ')');
  q.top.cut = { ...q.top.cut, drape: D, ...D.cut };
  q.legs.cut = { ...q.legs.cut, drape: D };
  const A = make(q, 1),
    p = W.paint(o);
  const n = A.pos.length / 3,
    C = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    sh = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    let c = lin(p.col[A.info[i * 4 + 1]] ?? 0xff00ff);
    const a = 0.4 + (0.6 * A.nrm[i * 4 + 3]) / 127;
    for (let k = 0; k < 3; k++) {
      C[i * 3 + k] = c[k] * a;
      N[i * 3 + k] = A.nrm[i * 4 + k] / 127;
    }
    for (let k = 0; k < 4; k++) sh[i * 4 + k] = A.shares[i * 4 + k] / 255;
  }
  const M = { P: A.pos.slice(), N, C, I: A.index, bones: A.bones, shares: sh, two: true };
  const m = new Mover(A.rest, {});
  const F = new Frame(A.rest);
  for (let i = 0; i < 40; i++) m.step(1 / 30, { x: 0, y: 0, z: 0, yaw: 0 }, {});
  F.bend(m.pose);
  const Q = skinned(M, F.m);
  for (const y of [0.45, 2.6]) V.push(view([Q], { yaw: y, at: [0, 1.05, 0], size: 1.1, w: 400, h: 560 }));
}
sheet(V, Math.min(V.length, 6), SHOTS + 'hero-drape.png');
