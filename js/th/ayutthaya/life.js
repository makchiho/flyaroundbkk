// What moves about the old temples: swifts that race round the towers when the sun is low, long-tail boats on the river. All of it hangs on the clock
// that everybody shares, so two people side by side see the same bird. Of the light it only needs how high the sun stands.
import { boat } from '../kit/town.js';
const { sin, cos, PI, hypot, atan2, max, min, floor } = Math;
const ease = (a, b, x) => ((t) => t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))));
/** height of the sun as the materials have it: -1 .. 1 */
function sun(P) {
  for (const m of P.meshes) if (m.material.uniforms.uSun) return m.material.uniforms.uSun.value.y;
  return 1;
}
// a swift, 0.45 m across: a dark sickle, its wings bent up so that a change of height is a beat of them
function swift(g) {
  g.ink('plain', 0x1c1916, { age: 0.1 });
  g.tube([[0, 0, 0.1, 0.004], [0, 0, 0.07, 0.017], [0, 0, 0, 0.022], [0, 0, -0.07, 0.012], [0, 0, -0.13, 0.003]], 5); // prettier-ignore
  g.both((g) => {
    g.quad([0.012, 0.004, -0.03], [0.012, 0.004, 0.045], [0.1, 0.05, 0.055], [0.1, 0.05, 0.005]);
    g.quad([0.1, 0.05, 0.005], [0.1, 0.05, 0.055], [0.235, 0.115, -0.055], [0.235, 0.115, -0.058]);
    g.tri?.([0.004, 0, -0.1], [0.012, 0, -0.1], [0.03, 0, -0.17]);
  });
}
/** swifts round a tower. towers: [[x, z, radius, low, high], ...]; they fly in troops of seven, most of them morning and evening, a few all day, none by night */
export function swifts(P, towers, n = 42, size = 1.25) {
  const row = (x, y, z, turn, flap) => [x, y, z, turn, [size, size * flap, size]],
    away = row(0, -60, 0, 0, 0.1),
    set = P.copies('swifts', { near: 60, close: 0, far: 420 }, swift, Array.from({ length: n }, () => away)); // prettier-ignore
  const way = (i, t) => {
    const k = floor(i / 7), j = i % 7, [X, Z, R, y0, y1] = towers[k % towers.length], dir = k % 2 ? -1 : 1, w = 0.5 + 0.07 * (k % 3), s = t - j * 0.19 - 0.1 * sin(j * 5.1), a = dir * w * s + k * 2.1; // prettier-ignore
    const r = R * (1.15 + 0.42 * sin(a * 0.37 + k) + 0.16 * sin(a * 1.7 + k * 3)) + 0.9 * sin(j * 2.4 + s * 0.7), h = 0.5 + 0.34 * sin(a * 0.61 + k * 1.3) + 0.16 * sin(a * 1.31 + k); // prettier-ignore
    return [X + r * sin(a), y0 + (y1 - y0) * h + 0.7 * sin(j * 4.1 + s * 0.9), Z + r * cos(a)];
  };
  let was = -1;
  P.tick((dt, eye, time) => {
    const t = time % 86400, y = sun(P), many = Math.round(n * (y > 0.5 ? 0.17 : ease(-0.14, -0.05, y) * (0.17 + 0.83 * ease(0.5, 0.25, y)))); // prettier-ignore
    if (hypot(eye.x - towers[0][0], eye.z - towers[0][1]) > 430) return;
    for (let i = 0; i < max(many, was); i++) {
      if (i >= many) { set.set(i, away); continue; } // prettier-ignore
      const p = way(i, t), q = way(i, t + 0.05), beat = sin(t * 0.9 + i * 1.9) > -0.1 ? sin(t * 47 + i * 2) : 0.35; // prettier-ignore
      set.set(i, row(...p, (atan2(q[0] - p[0], q[2] - p[2]) * 180) / PI, 0.15 + 0.95 * beat || 0.1));
    }
    was = many;
  });
}
// ---- the river ----
const spline = (L, f) => {
  const i = min(L.length - 2, floor(f)), t = f - i, a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(L.length - 1, i + 2)]; // prettier-ignore
  return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); // prettier-ignore
};
function sitter(g, x, y, z, shirt, hat) {
  g.push().move(x, y, z);
  g.ink('cloth', shirt).tube([[0, 0, 0, 0.17], [0, 0.22, 0, 0.18], [0, 0.44, -0.01, 0.16], [0, 0.54, 0, 0.06]], 7, { flat: 0.7 }); // prettier-ignore
  g.ink('plain', 0x9a6a48).ball(0, 0.68, 0.01, 0.095, 0.12, 0.105, 8);
  if (hat) g.ink('thatch', 0xc8ae74).round([[0.25, 0.7], [0.12, 0.8], [0, 0.88]], 9); // prettier-ignore
  else g.ink('plain', 0x17120f).ball(0, 0.72, -0.015, 0.1, 0.1, 0.105, 8);
  g.pop();
}
/** long-tail boats under way. line: [[x, z], ...] the middle of the river from one end to the other, y: height of the water; boats: [side in metres, metres a second, seconds till it comes again, seconds later, colour] */
export function longtails(P, line, y, boats) {
  const L = [[0, 0]], N = (line.length - 1) * 12; // metres along the line -> where on it
  let was = line[0], run = 0; // prettier-ignore
  for (let i = 1; i <= N; i++) {
    const p = spline(line, i / 12);
    run += hypot(p[0] - was[0], p[1] - was[1]);
    L.push([run, i / 12]);
    was = p;
  }
  const at = (d) => {
    let a = 0, b = L.length - 1; // prettier-ignore
    while (b - a > 1) ((m) => (L[m][0] > d ? (b = m) : (a = m)))((a + b) >> 1);
    return spline(line, L[a][1] + ((L[b][1] - L[a][1]) * (d - L[a][0])) / (L[b][0] - L[a][0] || 1));
  };
  boats.forEach(([side, speed, every, later, colour], i) => {
    const pose = (o, time, up) => {
      const s = ((time + later) % every) * speed, d = side > 0 ? s : run - s; // prettier-ignore
      if (s > run - 2 || s < 1) return void o.position.set(0, y - 40, 0);
      const p = at(d), q = at(max(0, min(run, d + (side > 0 ? 1 : -1)))), l = hypot(q[0] - p[0], q[1] - p[1]) || 1, f = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = Math.abs(side); // prettier-ignore
      o.position.set(p[0] - f[1] * k, y + (up ? 0.12 + 0.035 * sin(time * 2.3 + i) : 0.05), p[1] + f[0] * k);
      o.rotation.set(up ? -0.045 + 0.012 * sin(time * 1.9 + i) : 0, atan2(f[0], f[1]), up ? 0.02 * sin(time * 1.3 + i * 2) : 0, 'YXZ');
    };
    P.moves(`long-tail ${i}`, { at: [0, y, 0], far: 900 }, (g) => {
      g.lit(0); // the floodlights of the temple do not reach out here
      boat(g, 11.5, { colour });
      g.push().move(0, 0.35, -4.55);
      g.ink('cloth', 0x3a4a5a).both((g) => g.tube([[0.1, 0, 0, 0.075], [0.09, 0.8, 0, 0.09]], 6)); // he stands at the engine
      sitter(g, 0, 0.78, 0, 0x4a6a8a, true);
      g.ink('plain', 0x9a6a48).tube([[0.17, 1.24, 0, 0.05], [0.24, 0.98, -0.12, 0.045], [0.1, 0.72, -0.34, 0.035]], 5); // prettier-ignore
      g.pop();
      for (const [x, z, c, h] of [[-0.28, -1.9, 0xc84a3a, 0], [0.28, -1.8, 0xe8e2d2, 1], [0.26, -0.4, 0xe0a030, 0], [-0.25, 0.9, 0x5a7a4a, 1]]) sitter(g, x, 0.42, z, c, h); // prettier-ignore
      g.ink('lamp', 0xfff0d0).ball(0, 1.45, 1.9, 0.07);
    }, (o, t) => pose(o, t, true)); // prettier-ignore
    // what it leaves behind on the water: the skin of the place draws it, see `sand` in skin.js
    const wake = P.moves(`wake ${i}`, { at: [0, y, 0], far: 700 }, (g) => g.ink('sand', 0xffffff).quad([-24, 0, -3], [24, 0, -3], [24, 0, -72], [-24, 0, -72]), (o, t) => {
      wake.mesh?.[1].removeFromParent(); // foam throws no shadow
      pose(o, t, false);
    }); // prettier-ignore
  });
}
