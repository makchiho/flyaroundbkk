// seated in made-up vehicles
import { Mover } from '../../../js/play/hero/motion.js';
import { Frame, skinned } from '../../../js/play/hero/pose.js';
import { unpack } from './whole.mjs';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
import fs from 'fs';
import v8 from 'v8';
const c = WORK;
const A = v8.deserialize(fs.readFileSync(c + 'cache-m.bin'));
const box = (p, r = 0.012) => {
  const P = [],
    N = [],
    I = [];
  for (const [a, s] of [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [2, 1],
    [2, -1],
  ]) {
    const k = P.length / 3;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const q = [0, 0, 0];
      q[a] = s * r;
      q[(a + 1) % 3] = u * r * s;
      q[(a + 2) % 3] = v * r;
      P.push(p[0] + q[0], p[1] + q[1], p[2] + q[2]);
      const n = [0, 0, 0];
      n[a] = s;
      N.push(...n);
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return {
    P: Float32Array.from(P),
    N: Float32Array.from(N),
    I,
    C: Float32Array.from(P.flatMap((_, i) => (i % 3 ? [] : [0.9, 0.2, 0.1]))),
    two: true,
  };
};
const R = {
  tuk: {
    speed: 8,
    seat: { style: 'tuk', hip: [0.22, 0.83, 0], lean: 0.04 },
    grips: [
      [0.72, 1.12, -0.33],
      [0.72, 1.12, 0.33],
    ],
    gripDir: [
      [0, 0, 1],
      [0, 0, -1],
    ],
    pedals: [
      [0.62, 0.42, -0.14],
      [0.62, 0.42, 0.14],
    ],
  },
  car: {
    speed: 8,
    g: [0, 0, 0],
    seat: { style: 'car', hip: [0, 0.5, 0.37], lean: 0.38 },
    S: { well: 0.3 },
    grips: [
      [0.47, 0.86, 0.2],
      [0.47, 0.86, 0.54],
    ],
    gripDir: [
      [-0.35, 0.93, 0.1],
      [-0.35, 0.93, -0.1],
    ],
    pedals: [
      [0.74, 0.29, 0.17],
      [0.78, 0.32, 0.49],
    ],
  },
  rev: {
    speed: -2,
    g: [0, 0, 0],
    seat: { style: 'car', hip: [0, 0.5, 0.37], lean: 0.38 },
    S: { well: 0.3 },
    grips: [
      [0.47, 0.86, 0.2],
      [0.47, 0.86, 0.54],
    ],
    gripDir: [
      [-0.35, 0.93, 0.1],
      [-0.35, 0.93, -0.1],
    ],
    pedals: [
      [0.74, 0.29, 0.17],
      [0.78, 0.32, 0.49],
    ],
  },
  bike: {
    speed: 8,
    seat: { style: 'bike', hip: [-0.25, 0.86, 0], lean: -0.05 },
    grips: [
      [0.33, 1.03, -0.34],
      [0.33, 1.03, 0.34],
    ],
    gripDir: [
      [-0.2, 0, 0.95],
      [-0.2, 0, -0.95],
    ],
    pedals: [
      [0.18, 0.36, -0.17],
      [0.18, 0.36, 0.17],
    ],
  },
  cycle: {
    speed: 4,
    seat: { style: 'cycle', hip: [-0.22, 0.98, 0], lean: -0.25 },
    grips: [
      [0.4, 1.05, -0.27],
      [0.4, 1.05, 0.27],
    ],
    gripDir: [
      [0, 0, 1],
      [0, 0, -1],
    ],
    pedals: [
      [-0.17, 0.3, -0.13],
      [0.17, 0.3, 0.13],
    ],
  },
};
const V = [];
const run = (r, driver, yaws, mode) => {
  const m = new Mover(A.rest, { seed: 3 });
  for (let i = 0; i < 90; i++)
    mode
      ? m.step(1 / 60, { x: 0, y: 0, z: 0, yaw: 0 }, mode, undefined)
      : m.step(1 / 60, { x: 0, y: 0, z: 0, yaw: 0 }, { mode: 'ride', ride: r, seat: r.seat, driver, k: 1 });
  const F = new Frame(A.rest).bend(m.pose);
  const M = unpack(A);
  M.P = M.P.slice();
  for (let j = 0; j < M.P.length / 3; j++) {
    const L = M.P[j * 3] > 0 ? 0 : 1;
    for (let k = 0; k < 3; k++) M.P[j * 3 + k] += (m.fold[L] * A.foldA[j * 4 + k] + m.fold[2 + L] * A.foldB[j * 4 + k]) * 1e-5;
  }
  F.hang(A.soft);
  const S = skinned(M, F.m);
  const G =
    mode || !driver
      ? []
      : [...r.grips, ...r.pedals].map((q) =>
          box([-(q[2] - r.seat.hip[2]), q[1] - r.seat.hip[1] + A.rest[0][1], q[0] - r.seat.hip[0]]),
        );
  const lo = S.P.reduce((a, b, i) => (i % 3 === 1 ? Math.min(a, b) : a), 9);
  for (const y of yaws) V.push(view([S, ...G], { yaw: y, pitch: 0.12, at: [0, lo + 0.72, 0.2], size: 1.75, w: 300, h: 340 }));
};
run(R.tuk, 1, [1.2, -0.5]);
run(R.car, 1, [1.2, -0.5]);
run(R.rev, 1, [1.2, -0.5]);
run(R.bike, 1, [1.2, -0.5]);
run(R.cycle, 1, [1.2, -0.5]);
run(R.car, 0, [1.2]);
run(R.bike, 0, [1.2]);
run(0, 0, [1.2, -0.5], { mode: 'sit' });
run(0, 0, [1.2, -0.5], { act: 'sitfloor' });
sheet(V, 8, SHOTS + 'hero-ride.png');
