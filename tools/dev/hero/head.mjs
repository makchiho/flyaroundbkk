// the bare head of a man and a woman: node head.mjs '{"jaw":1.1}'  -> shots/hero-head.png
import { MAN, WOMAN, rest } from '../../../js/play/hero/rig.js';
import { form } from '../../../js/play/hero/form.js';
import { face, FACE, HEAD, BALL, eyelid, mouth, covered } from '../../../js/play/hero/face.js';
import { melt, ball } from '../../../js/play/hero/shapes.js';
import { net, lines, mirror } from '../../../js/play/hero/mesh.js';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
const V = [];
const o = JSON.parse(process.argv[2] || '{}');
const eye = (k) => {
  const P = [],
    N = [],
    I = [],
    C = [];
  const c = [0.0318 * k, 1.612, 0.0696];
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 20; j++) {
      const a = (i / 20) * Math.PI,
        b = (j / 20) * 2 * Math.PI;
      const n = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)];
      N.push(...n);
      P.push(...n.map((q, m) => c[m] + q * BALL));
      const r = Math.sin(a) * BALL;
      C.push(...(i < 5 && r < 0.0021 ? [0.02, 0.02, 0.02] : i < 6 && r < 0.0061 ? [0.09, 0.05, 0.03] : [0.85, 0.82, 0.78]));
    }
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 20; j++) {
      const q = i * 21 + j;
      I.push(q, q + 21, q + 22, q, q + 22, q + 1);
    }
  return { P, N, I, C };
};
for (const [b, f] of [
  [MAN, { ...FACE, ...o }],
  [WOMAN, { ...FACE, fem: 1, ...o }],
]) {
  const at = rest(b),
    F = form(b, at),
    f_ = face(f);
  const all = (x, y, z) => {
    let s = f_.skin(x, y, z);
    if (y < 1.61) s = melt(s, F.neck(Math.abs(x), y, z) + 0.05 * Math.max(0, Math.min(1, (y - 1.56) / 0.05)) ** 2, 0.02);
    return s;
  };
  const t = performance.now(),
    hid = covered(f_);
  const m = net(
    all,
    lines(-0.1, 0.1, (q) => (Math.abs(q) < 0.024 ? 0.0024 : 0.0055)),
    lines(1.44, 1.74, (q) => (q > 1.552 && q < 1.58 ? 0.0024 : q > 1.5 && q < 1.66 ? 0.005 : 0.009)),
    lines(-0.13, 0.13, (q) => (q > 0.074 ? 0.0026 : 0.0065)),
    { keep: (x, y, z) => !hid(x, y, z) },
  );
  console.log(m.P.length / 3, m.I.length / 3, (performance.now() - t).toFixed(0));
  const R = net(f_.ear, lines(-0.012, 0.02, 0.0026), lines(-0.046, 0.034, 0.0028), lines(-0.026, 0.024, 0.0027), {
    frame: { o: [0.0695, 1.602, -0.004], x: [0.936, 0, 0.352], y: [0, 1, 0], z: [-0.352, 0, 0.936] },
    polish: 3,
  });
  console.log('ear', R.I.length / 3);
  const L = eyelid(f_),
    M = mouth(f_, () => 0);
  const col = (m) => {
    m.C = new Float32Array(m.P.length);
    for (let i = 0; i < m.P.length; i += 3) {
      const x = m.P[i],
        y = (m.P[i + 1] - HEAD[1]) / f_.lo,
        z = m.P[i + 2];
      const [p, u, l] = f_.lips(x);
      let k = z > 0.05 && Math.abs(x) < f_.mw && y * f_.lo < p + u && y * f_.lo > p - l ? 1 : 0;
      m.C.set(k ? [0.62, 0.36, 0.32] : [0.74, 0.56, 0.44], i);
    }
    return m;
  };
  const all_ = [R, mirror(R), m, L, mirror(L), M].map(col).concat([eye(1), eye(-1)]);
  for (const y of [0, 0.6, Math.PI / 2]) V.push(view(all_, { yaw: y, at: [0, 1.6, 0], size: 0.29, w: 520, h: 560 }));
  V.push(
    view(
      all_,
      b === MAN
        ? { yaw: 1.2, at: [0.07, 1.6, 0.0], size: 0.12, w: 520, h: 560 }
        : { yaw: 0.2, at: [0, 1.58, 0.07], size: 0.12, w: 520, h: 560 },
    ),
  );
  V.push(
    view(
      all_,
      b === MAN
        ? { yaw: 0.5, pitch: -0.6, at: [0, 1.57, 0.08], size: 0.1, w: 520, h: 560 }
        : { yaw: 1.57, pitch: 0, at: [0, 1.57, 0.07], size: 0.13, w: 520, h: 560 },
    ),
  );
}
sheet(V, 5, SHOTS + 'hero-head.png');
