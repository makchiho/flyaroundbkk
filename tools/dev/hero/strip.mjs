// strips of a movement: node strip.mjs out name=code ...   code gets t and returns { state, move: [vx, vz], yaw }
import { make } from '../../../js/play/hero/build.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { Soft } from '../../../js/play/hero/soft.js';
import { Frame, skinned } from '../../../js/play/hero/pose.js';
import { unpack } from './whole.mjs';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
import fs from 'fs';
const out = process.argv[2],
  V = [];
const cache = WORK;
let A;
const sex = process.env.SEX || 'm',
  f = cache + 'cache-' + sex + '.bin';
import v8 from 'v8';
if (fs.existsSync(f) && !process.env.NEW) A = v8.deserialize(fs.readFileSync(f));
else {
  A = make({ sex, hair: { kind: sex === 'f' ? 'bun' : 'short' } }, 0.35);
  fs.writeFileSync(f, v8.serialize(A));
}
for (const e of process.argv.slice(3)) {
  const o = eval('(' + e + ')');
  const m = new Mover(A.rest, { tall: 1.72, fem: A.body.fem });
  let x = 0,
    y = 0,
    z = 0,
    yaw = o.yaw || 0,
    t = 0;
  const n = o.n || 8,
    t0 = o.t0 ?? 2,
    dtv = (o.T || 1) / n;
  const F = new Frame(A.rest),
    H = new Soft(A.soft, A.rest);
  let shot = 0;
  for (let i = 0; i < 4000 && shot < n; i++) {
    const dt = 1 / 60;
    t += dt;
    const s = o.f(t - t0, t);
    const v = s.v || [0, 0, 0];
    yaw = s.yaw ?? yaw;
    x += v[0] * dt;
    y = s.y ?? y + v[1] * dt;
    z += v[2] * dt;
    m.step(dt, { x, y, z, yaw }, { vx: v[0], vy: v[1], vz: v[2], ...s }, o.ground);
    F.bend(m.pose);
    H.step(dt, F, { x, y, z, yaw, k: 1 }, s.wind);
    if (t >= t0 + shot * dtv) {
      shot++;
      const M = unpack(A);
      M.P = M.P.slice();
      for (let j = 0; j < M.P.length / 3; j++) {
        const L = M.P[j * 3] > 0 ? 0 : 1;
        for (let k = 0; k < 3; k++)
          M.P[j * 3 + k] += (m.fold[L] * A.foldA[j * 4 + k] + m.fold[2 + L] * A.foldB[j * 4 + k]) * 1e-5;
      }
      const S = skinned(M, F.m);
      const g = (y0) => ({
        P: Float32Array.from([-2, y0, -2, 2, y0, -2, 2, y0, 2, -2, y0, 2]),
        N: Float32Array.from([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
        I: [0, 2, 1, 0, 3, 2],
        C: Float32Array.from(Array(12).fill(0.45)),
        two: true,
      });
      V.push(
        view([S, g(o.floor ?? 0)], {
          yaw: o.cam ?? Math.PI / 2,
          pitch: o.pitch ?? 0.06,
          at: o.at || [0, 0.86, 0],
          size: o.size || 2.05,
          w: o.w || 230,
          h: o.h || 330,
        }),
      );
    }
  }
}
sheet(V, +(process.env.COLS || 8), SHOTS + out + '.png');
