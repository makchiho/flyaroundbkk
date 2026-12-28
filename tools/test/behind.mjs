// js/behind.js leaves out what stands wholly behind the houses. Streets are made up at random, somebody stands in them and looks about: from no point
// of a box that is said to be hidden may the eye be seen past the walls. And it has to say so often enough to be worth its while.
//   node tools/test/behind.mjs
import { behind, fronts, look, hides, done } from '../../js/behind.js';
let s = 7;
const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
  among = (a, b) => a + (b - a) * rnd();
let hidden = 0,
  asked = 0,
  behindIt = 0,
  time = 0;
for (let town = 0; town < 60; town++) {
  const P = [],
    I = [],
    walls = [];
  // houses along streets, some turned, some standing on posts
  for (let k = 0; k < 40; k++) {
    const x = among(-300, 300),
      z = among(-300, 300),
      a = among(5, 40),
      b = among(5, 40),
      t = among(0, 6.3),
      h = among(3, 40),
      foot = rnd() < 0.15 ? 4 : 0,
      c = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * Math.cos(t) - v * Math.sin(t), z + u * Math.sin(t) + v * Math.cos(t)]); // prettier-ignore
    if (Math.hypot(x, z) < 45) continue;
    const back = rnd() < 0.1; // drawn from inside alone: what a hall looks like from without
    for (let i = 0; i < 4; i++) {
      const [p, q] = back ? [c[i], c[(i + 1) % 4]] : [c[(i + 1) % 4], c[i]],
        n = P.length / 3;
      P.push(p[0], foot, p[1], q[0], foot, q[1], q[0], h, q[1], p[0], h, p[1]);
      I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      walls.push([...p, ...q, foot, h]);
    }
  }
  const mesh = {
    visible: true,
    matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
    addEventListener: (_, f) => (mesh.gone = f),
  };
  fronts({ attributes: { position: { array: Float32Array.from(P) } }, index: { array: Uint32Array.from(I) } }, mesh);
  for (let turn = 0; turn < 12; turn++) {
    const yaw = among(-3.14, 3.14),
      up = among(-0.5, 0.5),
      wide = turn % 3 ? among(0.25, 0.5) : 1.1, // half as wide as the picture, as a slope: phones held upright, computers
      eye = [among(-8, 8), among(1.5, 12), among(-8, 8)],
      // a camera looks along its own -z
      f = [Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)],
      r = [-Math.cos(yaw), 0, Math.sin(yaw)],
      u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]],
      camera = {
        matrixWorld: { elements: [...r, 0, ...u, 0, ...f.map((v) => -v), 0, ...eye, 1] },
        projectionMatrixInverse: { elements: [wide, 0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0] },
      },
      inside = (p) => {
        const d = p.map((v, i) => v - eye[i]),
          dot = (q) => d[0] * q[0] + d[1] * q[1] + d[2] * q[2],
          w = dot(f);
        return w > 0 && Math.abs(dot(r)) < w * wide && Math.abs(dot(u)) < w * 0.9;
      },
      // is there a wall between, one that is drawn from this side?
      blocked = (p) =>
        walls.some(([ax, az, bx, bz, lo, hi]) => {
          const ex = bx - ax,
            ez = bz - az,
            x = ax - eye[0],
            z = az - eye[2],
            dx = p[0] - eye[0],
            dz = p[2] - eye[2],
            D = x * ez - z * ex;
          if (D <= 0) return false;
          const den = dx * ez - dz * ex,
            t = D / den,
            w = (x * dz - z * dx) / den;
          if (!(t > 0 && t < 1 && w >= -1e-6 && w <= 1 + 1e-6)) return false;
          const y = eye[1] + (p[1] - eye[1]) * t;
          return y >= lo && y <= hi;
        });
    const t0 = performance.now();
    look(camera);
    time += performance.now() - t0;
    for (let k = 0; k < 400; k++) {
      const m = [among(-420, 420), among(0, 25), among(-420, 420)],
        h = [among(0.2, 12), among(0.2, 6), among(0.2, 12)];
      let shown = 0,
        points = 0,
        at = null;
      for (let i = 0; i < 40; i++) {
        const p = m.map((v, j) => v + h[j] * (i < 8 ? ((i >> j) & 1 ? 1 : -1) : among(-1, 1)));
        // (what is lower than the ground does not count: walls end there)
        if (p[1] < 0 || !inside(p)) continue;
        points++;
        if (!blocked(p)) ((shown = 1), (at = p));
      }
      if (!points) continue;
      asked++;
      if (!shown) behindIt++;
      if (!hides(...m, ...h)) continue;
      hidden++;
      if (shown) throw Error(`town ${town}, look ${turn}: the box at ${m.map((v) => v.toFixed(1))}, half ${h.map((v) => v.toFixed(1))}, is said to be hidden, and ${at.map((v) => v.toFixed(1))} is seen from ${eye.map((v) => v.toFixed(1))}`); // prettier-ignore
    }
    done();
  }
  mesh.gone();
}
if (hidden < behindIt * 0.7) throw Error(`only ${hidden} of ${behindIt} hidden boxes are found`);
console.log(
  `behind ok: ${asked} boxes, ${hidden} left out of ${behindIt} that are hidden, none of them seen; a skyline ${(time / 720).toFixed(2)} ms`,
);
