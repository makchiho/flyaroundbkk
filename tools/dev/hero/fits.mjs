// all outfits: node fits.mjs out detail part ids...
import { make } from '../../../js/play/hero/build.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { Soft } from '../../../js/play/hero/soft.js';
import { Frame, skinned } from '../../../js/play/hero/pose.js';
import * as W from '../../../js/play/hero/wardrobe.js';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
const [, , out, detail, part, ...ids] = process.argv;
const V = [];
const lin = (c) => [16, 8, 0].map((e) => ((c >> e) & 255) / 255);
for (const id of ids) {
  const [name, ...st] = id.split('@');
  const o = /^\d+$/.test(name)
    ? W.random(+name)
    : name[0] === '{'
      ? W.whole(eval('(' + name + ')'))
      : W.OUTFITS.find((q) => q.id === name).look;
  const t = performance.now();
  const A = make(W.cut(o), +detail);
  const T = performance.now() - t;
  const p = W.paint(o);
  console.log(id, T.toFixed(0) + 'ms', A.index.length / 3, JSON.stringify(A.groups.map((g) => g.count / 3)));
  const n = A.pos.length / 3,
    C = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    sh = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    let c = lin(p.col[A.info[i * 4 + 1]] ?? 0xff00ff);
    if (A.info[i * 4] === 1) {
      const r = Math.hypot(A.uv[i * 2], A.uv[i * 2 + 1]);
      c = r < 0.3 ? [0.03, 0.03, 0.03] : r < 0.62 ? [0.2, 0.12, 0.07] : [0.88, 0.86, 0.83];
    }
    const a = 0.4 + (0.6 * A.nrm[i * 4 + 3]) / 127;
    for (let k = 0; k < 3; k++) {
      C[i * 3 + k] = c[k] * a;
      N[i * 3 + k] = A.nrm[i * 4 + k] / 127;
    }
    for (let k = 0; k < 4; k++) sh[i * 4 + k] = A.shares[i * 4 + k] / 255;
  }
  const M = { P: A.pos.slice(), N, C, I: A.index, bones: A.bones, shares: sh, two: true };
  const m = new Mover(A.rest, { tall: 1.72, fem: A.body.fem });
  const F = new Frame(A.rest),
    H = new Soft(A.soft, A.rest);
  const S = st[0] ? eval('(' + st[0] + ')') : {};
  for (let i = 0; i < 40; i++) {
    m.step(1 / 30, { x: 0, y: 0, z: 0, yaw: 0 }, S, undefined);
    F.bend(m.pose);
    H.step(1 / 30, F, { x: 0, y: 0, z: 0, yaw: 0, k: 1 });
  }
  for (let j = 0; j < n; j++) {
    const L = M.P[j * 3] > 0 ? 0 : 1;
    for (let k = 0; k < 3; k++) M.P[j * 3 + k] += (m.fold[L] * A.foldA[j * 4 + k] + m.fold[2 + L] * A.foldB[j * 4 + k]) * 1e-5;
  }
  const Q = skinned(M, F.m);
  if (part[0] === '[') {
    for (const v of eval(part)) V.push(view([Q], v));
  } else
    for (const y of part === 'head' ? [0.45, 1.5, 2.7] : [0.45, 2.7])
      V.push(
        view(
          [Q],
          part === 'head'
            ? { yaw: y, at: [0, 1.6, 0], size: 0.5, w: 330, h: 330 }
            : { yaw: y, at: [0, 0.87, 0], size: 1.85, w: 250, h: 430 },
        ),
      );
}
sheet(V, part[0] === '[' ? +(process.env.N || 4) : part === 'head' ? 6 : 8, SHOTS + out + '.png');
