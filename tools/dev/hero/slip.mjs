// where the feet are while climbing stairs, frame by frame: node slip.mjs "[forward, left]" from to turn
import { Mover } from '../../../js/play/hero/motion.js';
import { MAN, rest } from '../../../js/play/hero/rig.js';
const at = rest(MAN),
  m = new Mover(at, { tall: 1.72, fem: 0, seed: 7 }),
  W = { x: 0, y: 0, z: 0, yaw: 0.6 };
const [a, b] = eval(process.argv[2]);
const t0 = +process.argv[3],
  t1 = +process.argv[4];
for (let t = 0; t < t1; t += 1 / 60) {
  W.yaw += (+process.argv[5] || 0) / 60;
  const S = { mode: 'foot', vx: Math.sin(W.yaw) * a - Math.cos(W.yaw) * b, vz: -Math.cos(W.yaw) * a - Math.sin(W.yaw) * b };
  W.x += S.vx / 60;
  W.z += S.vz / 60;
  const G = (x, z) => ({ y: Math.floor((z + 1000) / 0.3) * -0.16 + 533.28, nx: 0, ny: 1, nz: 0 });
  W.y = G(W.x, W.z).y;
  m.step(1 / 60, { ...W }, S, G);
  if (t > t0)
    console.log(
      t.toFixed(2),
      ['L', 'R']
        .map((s) => {
          const f = m.feet[s],
            h = m.c.of(m.pose, 'thigh' + s).p,
            k = m.c.of(m.pose, 'foot' + s).p,
            r = f.reached;
          return `${s} p${f.p?.toFixed(2)} ${f.air ? 'air' : '   '} u${f.u.toFixed(2)} pitch${f.pitch.toFixed(2)}/${r.pitch.toFixed(2)} want ${r.p.map((q) => q.toFixed(2))} got ${k.map((q) => q.toFixed(2))} hip ${h.map((q) => q.toFixed(2))}`;
        })
        .join(' | '),
      m.sunk.toFixed(3),
    );
}
