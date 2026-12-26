// one body in its rest, reach and lap poses: node whole.mjs "{hair:{kind:'long'}}" [detail]  -> shots/hero-whole.png, hero-near.png
import { make } from '../../../js/play/hero/build.js';
import { Frame, skinned } from '../../../js/play/hero/pose.js';
import { FALLS } from '../../../js/play/hero/falls.js';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
export const COL = {
  0: [0.72, 0.53, 0.41],
  1: [0.72, 0.53, 0.41],
  2: [0.72, 0.53, 0.41],
  3: [0.72, 0.53, 0.41],
  4: [0.82, 0.82, 0.8],
  5: [0.25, 0.3, 0.42],
  6: [0.85, 0.85, 0.85],
  7: [0.2, 0.2, 0.22],
  8: [0.95, 0.95, 0.93],
  9: [0.9, 0.9, 0.9],
  10: [0.08, 0.06, 0.05],
  11: [0.3, 0.3, 0.3],
  12: [0.5, 0.3, 0.2],
  13: [0.2, 0.2, 0.2],
};
export function unpack(A) {
  const n = A.pos.length / 3,
    C = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    sh = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    let c = COL[A.info[i * 4 + 1]] ?? [1, 0, 1];
    if (A.info[i * 4] === 1) {
      const r = Math.hypot(A.uv[i * 2], A.uv[i * 2 + 1]);
      c = r < 0.3 ? [0.03, 0.03, 0.03] : r < 0.62 ? [0.12, 0.07, 0.04] : [0.88, 0.86, 0.83];
    }
    const a = 0.25 + (0.75 * A.nrm[i * 4 + 3]) / 127;
    for (let k = 0; k < 3; k++) {
      C[i * 3 + k] = c[k] * a;
      N[i * 3 + k] = A.nrm[i * 4 + k] / 127;
    }
    for (let k = 0; k < 4; k++) sh[i * 4 + k] = A.shares[i * 4 + k] / 255;
  }
  return { P: A.pos, N, C, I: A.index, bones: A.bones, shares: sh, two: true };
}
export function posed(A, p, w) {
  const f = new Frame(A.rest).bend(p);
  const m = unpack(A);
  if (w) {
    m.P = m.P.slice();
    for (let i = 0; i < m.P.length / 3; i++)
      for (let k = 0; k < 3; k++) m.P[i * 3 + k] += (w[0] * A.foldA[i * 4 + k] + w[1] * A.foldB[i * 4 + k]) * 1e-5;
  }
  return skinned(m, f.m);
}
if (process.argv[1].endsWith('whole.mjs')) {
  const o = eval('(' + (process.argv[2] || '{}') + ')');
  const look = { top: {}, legs: {}, feet: { kind: 'trainers' }, hair: { kind: 'short' }, ...o };
  const t = performance.now();
  const A = make(look, +(process.argv[3] || 1));
  console.log('make', (performance.now() - t).toFixed(0) + 'ms', A.pos.length / 3, A.index.length / 3, JSON.stringify(A.groups));
  const S = SHOTS;
  const m = posed(A, FALLS.stand());
  const V = [];
  for (const y of [0, 0.7, Math.PI / 2, Math.PI]) V.push(view([m], { yaw: y, at: [0, 0.87, 0], size: 1.8, w: 420, h: 760 }));
  if (A.foldB.some((x) => x)) {
    V.push(view([posed(A, FALLS.reach(), [1, 0])], { yaw: 0.7, at: [0, 0.87, 0], size: 1.8, w: 420, h: 760 }));
    V.push(view([posed(A, FALLS.lap(), [0, 1])], { yaw: 0.7, at: [0, 0.87, 0], size: 1.8, w: 420, h: 760 }));
  }
  sheet(V, V.length > 4 ? 3 : 4, S + 'hero-whole.png');
  sheet(
    [
      view([m], { yaw: 0.35, at: [0, 1.58, 0], size: 0.32, w: 500, h: 500 }),
      view([m], { yaw: 1.2, at: [0.28, 0.78, 0.03], size: 0.26, w: 500, h: 500 }),
      view([m], { yaw: 0.8, pitch: 0.35, at: [0.1, 0.07, 0.05], size: 0.42, w: 500, h: 500 }),
      view([m], { yaw: 0.6, at: [0, 1.25, 0], size: 0.6, w: 500, h: 500 }),
    ],
    4,
    S + 'hero-near.png',
  );
}
