// A dancing lion of the southern Chinese kind: a head of papier-mâché and fur held up by the one in front, a cloth of bands over the one behind.
// All look towards +z. lion(P, x, y, z, room) lets it dance round x, z, by the clock alone, so that everybody sees the same step.
const { sin, cos, PI, atan2, abs, max, min } = Math;
const RED = 0xc8201a, GOLD = 0xe8b020, FUR = 0xf4eedc, GREEN = 0x1f8a5a; // prettier-ignore
/** tufts of fur in a row along the points p, h long, hanging */
function fur(g, p, h, c = FUR) {
  g.ink('cloth', c, { glow: 0.3 });
  const n = g.close ? 4 : 2;
  for (let i = 1; i < p.length; i++)
    for (let k = 0; k < n; k++) {
      const m = (t) => p[i - 1].map((v, j) => v + (p[i][j] - v) * t), a = m(k / n), b = m((k + 1) / n), l = h * (0.8 + 0.4 * abs(sin(i * 5.1 + k * 2.3))), low = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - l, (a[2] + b[2]) / 2]; // prettier-ignore
      g.tri(a, low, b).tri(b, low, a);
    }
}
const arc = (r, y, z, n = 10, from = -PI / 2, to = PI / 2) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [r * sin(a), y + r * 0.9 * cos(a), z]; }); // prettier-ignore
export function head(g) {
  g.solid(false);
  const s = (a, b) => g.sides(a, b);
  g.ink('lacquer', RED).ball(0, 0.1, 0, 0.42, 0.4, 0.4, s(22, 9)).ink('lacquer', 0xe05a1a).ball(0, 0.02, 0.3, 0.3, 0.19, 0.24, s(18, 8)); // prettier-ignore
  // the mouth: a dark throat, a lip of gold, a jaw that hangs, a tongue
  g.ink('plain', 0x3a0a0a).ball(0, -0.12, 0.3, 0.29, 0.09, 0.22, s(14, 7));
  g.ink('gold').tube(Array.from({ length: 9 }, (_, i) => { const a = -PI / 2 + (i * PI) / 8; return [0.31 * sin(a), -0.07, 0.28 + 0.26 * cos(a), 0.022]; }), s(7, 4)); // prettier-ignore
  g.at(0, -0.22, 0.14, 0, 1, (g) => g.tilt(18).ink('lacquer', RED).ball(0, 0, 0.18, 0.26, 0.05, 0.24, s(16, 7)).ink('cloth', 0xe86a7a).ball(0, 0.05, 0.2, 0.12, 0.03, 0.2, s(10, 6))); // prettier-ignore
  g.ink('lacquer', GREEN).ball(0, 0.12, 0.53, 0.1, 0.07, 0.07, s(12, 6)).ink('lacquer', GOLD).ball(-0.09, 0.09, 0.53, 0.05, 0.045, 0.05, s(8, 5)).ball(0.09, 0.09, 0.53, 0.05, 0.045, 0.05, s(8, 5)); // prettier-ignore
  g.ink('steel', 0xd8dce4, { age: 0 }).ball(0, 0.42, 0.24, 0.07, 0.07, 0.03, s(14, 6)); // the mirror that drives ghosts away
  g.ink('lacquer', GOLD).tube([[0, 0.44, 0.06, 0.07], [0, 0.62, 0, 0.045], [0, 0.72, 0.05, 0.015]], s(9, 5)); // prettier-ignore
  for (const e of [-1, 1]) {
    g.ink('lacquer', GOLD).ball(e * 0.2, 0.25, 0.31, 0.135, 0.13, 0.07, s(16, 7)).ink('plain', 0xffffff, { glow: 0.6 }).ball(e * 0.2, 0.25, 0.345, 0.1, 0.1, 0.07, s(16, 7)).ink('glaze', 0x0a0a0c).ball(e * 0.19, 0.24, 0.4, 0.05, 0.05, 0.03, s(12, 6)); // prettier-ignore
    g.at(e * 0.4, 0.3, 0, e * 20, 1, (g) => g.ink('lacquer', GREEN).ball(e * 0.08, 0.02, 0, 0.13, 0.08, 0.05, s(10, 6)));
    if (!g.fine) continue;
    fur(g, [[e * 0.06, 0.38, 0.36], [e * 0.2, 0.42, 0.36], [e * 0.34, 0.36, 0.3]], 0.09); // prettier-ignore
    fur(
      g,
      [
        [e * 0.3, -0.06, 0.42],
        [e * 0.4, 0.02, 0.24],
        [e * 0.44, 0.1, 0.04],
      ],
      0.2,
    );
    for (const [y, z, c] of [[0.06, 0.34, GOLD], [0.5, 0.12, GREEN], [0.44, -0.12, GOLD]]) g.ink('cloth', c, { glow: 0.4 }).ball(e * (y > 0.3 ? 0.2 : 0.34), y, z, 0.045, 0.045, 0.045, s(9, 5)); // prettier-ignore
  }
  if (!g.fine) return;
  fur(g, [[-0.24, -0.24, 0.3], [-0.12, -0.26, 0.42], [0, -0.27, 0.45], [0.12, -0.26, 0.42], [0.24, -0.24, 0.3]], 0.26); // prettier-ignore
  fur(g, arc(0.45, 0.06, -0.14), 0.16);
  fur(g, arc(0.47, 0.04, -0.26), 0.2, GOLD);
}
/** the cloth from the neck to the tail, its bands and fringes; y = 0 is the street */
export function back(g) {
  g.solid(false);
  const n = g.fine ? 14 : 5, m = g.fine ? 10 : 5, S = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return arc(0.4 - 0.07 * t, 1.12 + 0.1 * sin(t * PI) - 0.12 * t, -0.2 - 1.75 * t, m).map(([x, y, z], k) => (k === 0 || k === m ? [x * 1.12, y - 0.3, z] : [x, y, z])); }); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const c = [RED, RED, GOLD, RED, RED, GREEN, GOLD][i % 7];
    g.ink('cloth', c, { glow: 0.3 });
    for (let k = 0; k < m; k++) g.quad(S[i][k], S[i][k + 1], S[i + 1][k + 1], S[i + 1][k]).quad(S[i + 1][k], S[i + 1][k + 1], S[i][k + 1], S[i][k]); // prettier-ignore
    if (g.fine && i % 3 === 1) fur(g, S[i].map(([x, y, z]) => [x * 1.03, y + 0.02, z]), 0.13, i % 2 ? FUR : GOLD); // prettier-ignore
  }
  if (g.fine) for (const k of [0, m]) fur(g, S.map((r) => r[k]), 0.15); // prettier-ignore
  g.ink('cloth', RED).tube(
    [
      [0, 1.2, -1.9, 0.07],
      [0, 1.4, -2.15, 0.06],
      [0, 1.6, -2.15, 0.03],
    ],
    g.sides(8, 5),
  );
  if (g.fine)
    fur(
      g,
      [
        [-0.08, 1.62, -2.15],
        [0, 1.66, -2.2],
        [0.08, 1.62, -2.15],
      ],
      0.24,
    );
}
/** a leg of a dancer, its hip at 0 */
export function leg(g) {
  g.solid(false).ink('cloth', RED, { glow: 0.3 }).tube([[0, 0, 0, 0.12], [0, -0.42, 0.07, 0.1], [0, -0.78, 0, 0.075]], g.sides(10, 5)); // prettier-ignore
  g.ink('plain', 0x1a1a1c).ball(0, -0.84, 0.06, 0.06, 0.055, 0.14, g.sides(10, 5));
  if (g.fine) for (const [y, r] of [[-0.3, 0.125], [-0.62, 0.1]]) fur(g, Array.from({ length: 7 }, (_, i) => [r * sin((i * PI) / 3), y, 0.05 + r * cos((i * PI) / 3)]), 0.12, y < -0.5 ? GOLD : FUR); // prettier-ignore
}
/** the drum on its trestle, as high as a table */
export function drum(g) {
  g.ink('teak', 0x5a2a1a);
  for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) g.beam([x, 0, z], [x * 0.8, 0.5, z * 0.8], 0.05, 0.05);
  g.ink('lacquer', RED).round([[0.3, 0.38], [0.42, 0.58], [0.42, 0.72], [0.36, 0.88]], g.sides(26, 10)).ink('gold').round([[0.37, 0.85], [0.37, 0.9]], g.sides(26, 10)); // prettier-ignore
  g.ink('plain', 0xe8dcc0).round(
    [
      [0.37, 0.895],
      [0.36, 0.905],
      [0, 0.905],
    ],
    g.sides(26, 10),
  );
}
export function lion(P, x0, y0, z0, [rx, rz], on) {
  const T = 0.32, at = (t) => [rx * sin(t * T), rz * sin(2 * t * T)]; // prettier-ignore
  const pose = (t) => {
    const [x, z] = at(t),
      [u, v] = at(t + 0.1),
      k = t % 26,
      up = max(0, min(1, (k - 19) * 1.5, (25 - k) * 1.5)); // it rears for some seconds, prettier-ignore
    return { x: x0 + x, z: z0 + z, yaw: atan2(u - x, v - z), up, hop: 0.07 * abs(sin(t * 5.2)) };
  };
  const place = (o, t, f, l = 0, y = 0, out = 0) => {
    const p = pose(t), s = sin(p.yaw), c = cos(p.yaw); // prettier-ignore
    o.position.set(p.x + s * l + c * out, on() ? y0 + y + p.hop : y0 - 60, p.z + c * l - s * out);
    o.rotation.order = 'YXZ';
    f(o, p, t);
  };
  const O = { at: [x0, y0, z0], far: 130 };
  P.moves('lion head', O, head, (o, t) => place(o, t, (o, p) => {
    const nod = sin(t * 2.6) * 0.22, side = sin(t * 1.7) * 0.3 * (0.4 + 0.6 * abs(sin(t * 0.4)));
    o.position.y += on() ? 0.55 * p.up + 0.06 * sin(t * 5.2) : 0;
    o.rotation.set(nod - 0.35 * p.up, p.yaw + side, 0.12 * sin(t * 2.1));
  }, 0.2, 1.42)); // prettier-ignore
  // when it rears, the one in front is lifted by the one behind: the cloth turns about its tail
  P.moves('lion back', O, back, (o, t) => place(o, t, (o, p) => {
    const a = 0.33 * p.up, d = sin(a) + 1.9 * cos(a) - 1.9; // prettier-ignore
    o.position.x += d * sin(p.yaw);
    o.position.z += d * cos(p.yaw);
    o.position.y += on() ? 1.9 * sin(a) + 1 - cos(a) : 0;
    o.rotation.set(-a, p.yaw, 0.04 * sin(t * 5.2));
  })); // prettier-ignore
  for (const [i, l] of [0, -1.5].entries())
    for (const e of [-1, 1])
      P.moves(`lion leg ${i}${e}`, O, leg, (o, t) => place(o, t, (o, p) => { if (!i && on()) o.position.y += 0.52 * p.up; o.rotation.set((1 - 0.7 * p.up) * 0.5 * sin(t * 5.2 + (e > 0 ? PI : 0) + i) - (i ? 0 : 0.7 * p.up), p.yaw, 0); }, l, 0.92, e * 0.16)); // prettier-ignore
}
