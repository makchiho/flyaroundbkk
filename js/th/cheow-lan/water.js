// What stands and moves in the lake: drowned trees, and the long-tail that goes round the rocks
import { boat as hull } from "../kit/town.js";
const { sin, cos, max, min, hypot, atan2, PI, floor } = Math;
// a tree that has stood in the water for forty years: grey, without bark, its thin branches long gone. Eight metres of it above the lake
export const snag = (k) => (g) => {
  g.ink("teak", [0x8f8878, 0x7d766a, 0x9a9282][k], { age: 0.9 }).base(-3);
  const h = (i, j) =>
      (((sin(i * 12.9 + j * 78.2 + k * 31.7) * 43758.5) % 1) + 1) % 1,
    n = g.level ? 9 : 4,
    lean = [0.5, -0.9, 0.2][k];
  const spine = (t) => [
    lean * t * t + 0.16 * sin(t * 7 + k * 2),
    -3 + 11 * t,
    0.2 * sin(t * 5 + k),
  ];
  g.tube(
    Array.from({ length: n + 1 }, (_, i) => [
      ...spine(i / n),
      0.23 * (1 - i / n) ** 0.7 + 0.025,
    ]),
    g.level > 1 ? 9 : 5,
  );
  for (let i = 0; i < [4, 7, 5][k]; i++) {
    const t = 0.5 + 0.46 * ((i + h(i, 1)) / 7), [x, y, z] = spine(min(1, t)), a = i * 2.3 + k, l = (1.9 - 1.2 * t) * (0.7 + h(i, 2)) * [1, 1.5, 0.8][k], u = 0.5 + 0.5 * h(i, 3); // prettier-ignore
    const limb = (s, r) => [
      x + cos(a + 0.4 * s) * l * s,
      y + l * u * s ** 1.4,
      z + sin(a + 0.4 * s) * l * s,
      r,
    ];
    g.tube(
      [limb(0, 0.09), limb(0.35, 0.06), limb(0.7, 0.04), limb(1, 0.012)],
      g.level > 1 ? 6 : 4,
    );
    if (g.fine) {
      const [X, Y, Z] = limb(0.55, 0);
      g.tube([[X, Y, Z, 0.035], [X + cos(a + 1.3) * l * 0.4, Y + l * 0.35, Z + sin(a + 1.3) * l * 0.4, 0.01]], 4); // prettier-ignore
    }
  }
};
// ---- a boat full of visitors: in from the open lake, slowly past the rocks, and out again. A function of the time alone ----
const WAY = [[-1500, -1250], [-900, -700], [-420, -300], [-190, -130], [-92, -66], [-46, -48], [2, -50], [44, -44], [58, -14], [48, 22], [22, 46], [-14, 44], [-44, 34], [-66, 2], [-104, -58], [-210, -190], [-430, -420], [-900, -860], [-1500, -1250]]; // prettier-ignore
const spline = (() => {
  const at = (t) => {
    const n = WAY.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i, P = (j) => WAY[max(0, min(n, j))], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; // prettier-ignore
    return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); // prettier-ignore
  };
  // the seconds it takes: seven metres a second far out, two before the rocks
  const T = [0], N = 900; // prettier-ignore
  const pace = ([x, z]) => 1.9 + 6.6 * min(1, max(0, (hypot(x, z) - 60) / 220));
  for (let i = 1; i <= N; i++) {
    const a = at((i - 1) / N), b = at(i / N); // prettier-ignore
    T.push(T[i - 1] + hypot(b[0] - a[0], b[1] - a[1]) / pace(a));
  }
  return {
    all: T[N],
    pace,
    where(s) {
      let a = 0, b = N; // prettier-ignore
      while (b - a > 1) {
        const m = (a + b) >> 1;
        T[m] <= s ? (a = m) : (b = m);
      }
      return at((a + (s - T[a]) / (T[b] - T[a] || 1)) / N);
    },
  };
})();
const ROUND = spline.all + 90;
/** where the boats of the tour are, for their engines (js/sound/lake.js): [{ x, z, speed }, ...] in metres of the place */
export function touring(time, hour) {
  if (!(hour > 6.4 && hour < 18.2)) return [];
  return [0, ROUND / 2].map((off) => (((time + off) % ROUND) + ROUND) % ROUND).filter((t) => t < spline.all).map((t) => {
    const p = spline.where(t);
    return { x: p[0], z: p[1], speed: spline.pace(p) };
  }); // prettier-ignore
}
export function tour(P) {
  const now = (time, off) => (((time + off) % ROUND) + ROUND) % ROUND;
  const pose = (t) => {
    const p = spline.where(min(spline.all, t)), q = spline.where(min(spline.all, t + 0.6)), b = spline.where(max(0, t - 0.6)); // prettier-ignore
    return {
      x: p[0],
      z: p[1],
      a: atan2(q[0] - b[0], q[1] - b[1]),
      v: spline.pace(p),
    };
  };
  const by = (hour) => hour > 6.4 && hour < 18.2;
  for (const [k, colour, off] of [
    [0, 0x9a3a22, 0],
    [1, 0x2a6a8a, ROUND / 2],
  ]) {
    // prettier-ignore
    let hour = 12;
    P.tick((dt, eye, time, h) => void (hour = h ?? hour));
    P.moves(`tour ${k}`, { at: [0, 0, 0], far: 2400 }, (g) => {
      hull(g, 12, { kind: 'longtail', colour, wood: 0x7a4a2c });
      // the awning over the benches, and those who sit under it in orange jackets
      g.ink('iron', 0x9aa0a0).solid(false);
      for (const s of [-1, 1]) for (const z of [-2.6, 0, 2.4]) g.box(s * 0.68, 0.45, z, 0.04, 1.35, 0.04);
      g.ink('cloth', 0x2c5a9a, { p: 0 }).both((g) => g.quad([0.86, 1.78, 2.9], [0.86, 1.78, -3.1], [0, 1.98, -3.1], [0, 1.98, 2.9]));
      if (g.level) for (let i = 0; i < 8; i++) {
        const x = i % 2 ? 0.34 : -0.34, z = 2.2 - (i >> 1) * 1.15; // prettier-ignore
        g.ink('cloth', 0xe8641e, { p: 0 }).ball(x, 0.78, z, 0.2, 0.27, 0.15, 8);
        g.ink('plain', [0xb07850, 0xd8a888, 0x8a5a3c][i % 3]).ball(x, 1.16, z, 0.095, 0.12, 0.105, 8);
        g.ink('plain', [0x1c1613, 0x6a4a2a, 0x241c18][(i * 2) % 3]).ball(x, 1.2, z - 0.02, 0.105, 0.105, 0.11, 8);
      }
    }, (o, time) => { // prettier-ignore
      const t = now(time, off), q = pose(t), fast = min(1, max(0, (q.v - 3) / 5)); // prettier-ignore
      // by night it lies at home, and at the end of its way it is out of sight
      const on = t < spline.all && by(hour);
      o.position.set(q.x, on ? 0.04 * sin(time * 1.2 + k) + 0.1 * fast : -30, q.z);
      o.rotation.set(-0.05 * fast + 0.012 * sin(time * 0.9), q.a, 0.025 * sin(time * 1.1 + k * 2), 'YXZ');
    }); // prettier-ignore
    P.moves(`tour wake ${k}`, { at: [0, 0, 0], far: 1200, cast: false }, (g) => {
      g.ink('sand', 0xffffff, { p: 1, age: 0 }).solid(false).base(0);
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
        const u = (i) => [s * (0.55 + 0.19 * i * 1.6), 3.4 - i * 1.6], [a, b] = u(i), [c, d] = u(i + 1), w = 0.34 * (1 - i / 9.5); // prettier-ignore
        g.quad(...(s > 0 ? [[a, 0, b], [c, 0, d], [c + w, 0, d], [a + w, 0, b]].reverse() : [[a, 0, b], [c, 0, d], [c - w, 0, d], [a - w, 0, b]])); // prettier-ignore
      }
    }, (o, time) => { // prettier-ignore
      const t = now(time, off), q = pose(t), s = min(1, q.v / 8); // prettier-ignore
      o.position.set(q.x, t < spline.all && by(hour) ? 0.07 : -30, q.z);
      o.rotation.set(0, q.a, 0);
      o.scale.set(0.7 + 0.5 * s, 1, 0.3 + s);
    }); // prettier-ignore
  }
  void PI;
}
