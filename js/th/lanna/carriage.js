// The horse carriages of Lampang, which have waited for guests there since the railway came: a pony in harness, four wheels, a folded hood,
// paper flowers and two lamps. Measures from the size of such ponies (1.3 m at the shoulder); no particular one is copied.
const { cos, sin, PI } = Math;
/** a pony standing in harness, looking along +z; h: height of its shoulders. rest: one hind hoof on its tip, the head low */
export function pony(g, h = 1.3, { coat = 0x6b3f22, mane = 0x1c1410, rest = false } = {}) {
  g.push().size(h);
  const skin = () => g.ink('cloth', coat, { age: 0.25 }), dark = () => g.ink('cloth', mane), n = g.fine ? 10 : 6; // prettier-ignore
  skin();
  // the barrel, and the neck up to the poll
  g.tube([[0, 0.8, -0.62, 0.1], [0, 0.82, -0.52, 0.2], [0, 0.8, -0.3, 0.225], [0, 0.755, 0, 0.22], [0, 0.78, 0.26, 0.215], [0, 0.8, 0.42, 0.15]], n, { smooth: 2 }); // prettier-ignore
  const k = rest ? -0.1 : 0;
  const poll = [0, 1.31 + k, 0.7 - k * 0.7];
  g.tube([[0, 0.8, 0.24, 0.2], [0, 0.95, 0.42, 0.185], [0, 1.13 + k * 0.5, 0.56 - k * 0.3, 0.14], [0, poll[1] - 0.02, poll[2] - 0.05, 0.1]], n, { smooth: 2 }); // prettier-ignore
  // the head: broad between the eyes, narrow at the nose
  g.tube([[0, poll[1] + 0.02, poll[2] - 0.06, 0.075], [0, poll[1] - 0.05, poll[2] + 0.05, 0.105], [0, poll[1] - 0.18, poll[2] + 0.15, 0.078], [0, poll[1] - 0.29, poll[2] + 0.22, 0.062], [0, poll[1] - 0.33, poll[2] + 0.24, 0.045]], n, { smooth: 2 }); // prettier-ignore
  g.both((g) => {
    g.tube([[0.045, poll[1] + 0.06, poll[2] - 0.02, 0.028], [0.055, poll[1] + 0.12, poll[2] + 0.005, 0.02], [0.05, poll[1] + 0.165, poll[2] + 0.02, 0]], 5); // prettier-ignore
    // fore and hind legs
    g.tube([[0.1, 0.76, 0.3, 0.1], [0.11, 0.56, 0.32, 0.066], [0.11, 0.4, 0.32, 0.047], [0.11, 0.35, 0.325, 0.048], [0.11, 0.14, 0.31, 0.03], [0.11, 0.09, 0.325, 0.036]], g.fine ? 7 : 4, { smooth: 2 }); // prettier-ignore
  });
  for (const s of [-1, 1]) {
    const up = rest && s > 0 ? 0.03 : 0;
    g.tube([[s * 0.1, 0.8, -0.44, 0.15], [s * 0.115, 0.6, -0.4 + up, 0.095], [s * 0.115, 0.44, -0.53 + up, 0.052], [s * 0.115, 0.4, -0.55 + up, 0.046], [s * 0.115, 0.15 + up, -0.5 + up * 2, 0.031], [s * 0.115, 0.09 + up, -0.48 + up * 2, 0.037]], g.fine ? 7 : 4, { smooth: 2 }); // prettier-ignore
  }
  dark();
  for (const [z, s, y] of [[0.335, 1, 0], [0.335, -1, 0], [-0.47, -1, 0], [rest ? -0.41 : -0.47, 1, rest ? 0.03 : 0]]) g.at(s * 0.112, y, z, 0, 1, (g) => g.round([[0.055, 0], [0.04, 0.085], [0, 0.09]], 7)); // prettier-ignore
  // mane and tail
  // the mane falls to the right of the crest, a lock over the forehead
  const crest = (t) => [0, 0.99 + t * (poll[1] - 0.93), 0.2 + t * (poll[2] - 0.29)], locks = g.fine ? 13 : 5; // prettier-ignore
  for (let i = 0; i <= locks; i++) { const [, y, z] = crest(i / locks), d = 0.15 + 0.03 * sin(i * 2.4); g.tube([[0, y + 0.03, z, 0.03], [0.07, y - 0.01, z + 0.02, 0.034], [0.15, y - d, z + 0.03, 0.012]], 5, { smooth: 2 }); } // prettier-ignore
  g.tube([[0, poll[1] + 0.09, poll[2] - 0.02, 0.03], [0.01, poll[1] + 0.05, poll[2] + 0.12, 0.028], [0.02, poll[1] - 0.06, poll[2] + 0.17, 0.008]], 5, { smooth: 2 }); // prettier-ignore
  g.tube([[0, 0.86, -0.64, 0.03], [0, 0.78, -0.73, 0.05], [0, 0.55, -0.76, 0.06], [0, 0.3, -0.74, 0.035], [0, 0.22, -0.73, 0]], 6, { smooth: 2 }); // prettier-ignore
  if (g.fine) {
    g.both((g) => g.ink('glaze', 0x120c08).ball(0.088, poll[1] - 0.06, poll[2] + 0.09, 0.018));
    // harness of black leather with brass, blinkers, a plume of paper flowers
    g.ink('plain', 0x14100e);
    const ring = (y, z, r, tilt) => g.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * PI; return [cos(a) * r, y + sin(a) * r, z + sin(a) * r * tilt, 0.016]; }), 4); // prettier-ignore
    ring(0.79, 0.12, 0.232, 0);
    ring(0.92, 0.36, 0.215, -0.75);
    g.both((g) => (g.beam([0.225, 0.8, 0.36], [0.235, 0.74, -0.7], 0.02, 0.045), g.box(0.1, poll[1] - 0.09, poll[2] + 0.03, 0.012, 0.08, 0.08))); // prettier-ignore
    [0xe83a6a, 0xf4c030, 0xffffff, 0xe83a6a, 0xf08020].forEach((c, i) => g.ink('plain', c).ball((i - 2) * 0.03, poll[1] + 0.12 + (i % 2) * 0.035, poll[2] - 0.02, 0.032)); // prettier-ignore
  }
  return g.pop();
}
const wheel = (g, x, z, r, colour) =>
  g.at(x, r, z, 0, 1, (g) => {
    const n = g.fine ? 20 : 8, rim = (q, w) => g.tube(Array.from({ length: n + 1 }, (_, i) => [0, cos((i / n) * 2 * PI) * q, sin((i / n) * 2 * PI) * q, w]), 4); // prettier-ignore
    g.ink('plain', 0x181818);
    rim(r - 0.02, 0.026);
    g.ink('paint', colour);
    if (g.fine) rim(r - 0.055, 0.02);
    for (let i = 0; i < (g.fine ? 10 : 4); i++) { const a = (i / (g.fine ? 10 : 4)) * 2 * PI; g.beam([0, 0, 0], [0, cos(a) * (r - 0.05), sin(a) * (r - 0.05)], 0.028, 0.028); } // prettier-ignore
    g.ball(0, 0, 0, 0.07, 0.055, 0.055, 7);
  });
/** one axle with its two wheels round its own middle, to be turned: k 0 the high ones behind, 1 the low ones before */
export function wheels(g, k, colour = 0xd8a020) {
  const [x, r] = k ? [0.6, 0.38] : [0.66, 0.52];
  g.push().move(0, -r, 0);
  for (const s of [1, -1]) wheel(g, s * x, 0, r, colour);
  g.pop().ink('steel', 0x3a3a3c).beam([-x, 0, 0], [x, 0, 0], 0.05, 0.05);
  return g;
}
/** the carriage with its pony, looking along +z, its middle under the seat of the guests; about 4.7 m long */
export function carriage(g, { pony: o, ...k } = {}) {
  for (const [i, y, z] of [[0, 0.52, -0.55], [1, 0.38, 0.95]]) g.at(0, y, z, 0, 1, (g) => wheels(g, i, k.trim)); // prettier-ignore
  body(g, k);
  g.at(0, 0, 2.72, 0, 1, (g) => pony(g, 1.3, o));
  return g;
}
/** what stands on the wheels. team: with harness and reins for a living pony between the shafts */
export function body(g, { body = 0x1a1a1c, trim = 0xd8a020, seat = 0x8a1a1c, team = false } = {}) {
  const B = () => g.ink('paint', body, { age: 0.1 }), T = () => g.ink('paint', trim); // prettier-ignore
  // the tub: a low floor between the wheels, the guests' seat behind, the box of the driver before
  B().box(0, 0.5, 0.2, 0.86, 0.07, 1.5).box(0, 0.57, -0.52, 1.0, 0.36, 0.62).box(0, 0.57, 0.98, 0.9, 0.55, 0.4); // prettier-ignore
  g.both((g) => (B().quad([0.5, 0.57, -0.86], [0.5, 0.57, 0.2], [0.5, 0.78, 0.1], [0.52, 1.18, -0.86]).quad([0.5, 0.57, 0.2], [0.5, 0.57, -0.86], [0.52, 1.18, -0.86], [0.5, 0.78, 0.1]), T().beam([0.51, 1.19, -0.86], [0.505, 0.79, 0.1], 0.03, 0.03))); // prettier-ignore
  g.ink('cloth', seat).box(0, 0.93, -0.52, 0.96, 0.12, 0.6).box(0, 1.05, -0.86, 0.98, 0.42, 0.12).box(0, 1.12, 0.98, 0.86, 0.08, 0.38); // prettier-ignore
  // the hood, folded open over the seat
  const n = g.fine ? 7 : 4, arch = (v) => { const a = -0.15 + v * 1.55, r = 0.98; return [r * sin(a), r * cos(a)]; }; // prettier-ignore
  g.ink('cloth', 0x202022).sheet((u, v) => { const [b, c] = arch(v), e = (u - 0.5) * 2, q = Math.sqrt(Math.max(0, 1 - Math.abs(e) ** 5)); return [e * 0.56, 1.1 + c * (0.72 + 0.28 * q), -0.62 - b * 0.42 + 0.1]; }, n + 2, n, { thick: 0.02 }); // prettier-ignore
  // shafts, dashboard, step
  T().both(
    (g) => (
      g.beam([0.42, 0.62, 1.1], [0.36, 0.98, 1.9], 0.045, 0.055),
      g.beam([0.36, 0.98, 1.9], [0.33, 0.98, 3.3], 0.045, 0.05)
    ),
  );
  B().quad([-0.42, 0.62, 1.42], [0.42, 0.62, 1.42], [0.42, 1.1, 1.52], [-0.42, 1.1, 1.52]).quad([0.42, 0.62, 1.42], [-0.42, 0.62, 1.42], [-0.42, 1.1, 1.52], [0.42, 1.1, 1.52]).box(0, 0.55, 1.28, 0.84, 0.06, 0.34); // prettier-ignore
  g.both((g) => g.ink('lamp', 0xffd8a0).box(0.52, 1.03, 1.0, 0.115, 0.17, 0.115));
  // and a small red one on either side behind
  g.both((g) => g.ink('lamp', 0xff3a20).box(0.4, 0.68, -0.89, 0.09, 0.12, 0.08).ink('gold').box(0.4, 0.8, -0.89, 0.12, 0.03, 0.11).box(0.4, 0.65, -0.88, 0.12, 0.03, 0.11)); // prettier-ignore
  if (g.fine) {
    g.both((g) => {
      g.ink('steel', 0x4a4a4c).box(0.6, 0.34, 0.28, 0.2, 0.03, 0.26);
      // brass lamps, and bunches of paper flowers along the sides
      g.ink('gold').box(0.52, 1.0, 1.0, 0.14, 0.03, 0.14).box(0.52, 1.2, 1.0, 0.15, 0.03, 0.15).box(0.52, 1.23, 1.0, 0.07, 0.05, 0.07); // prettier-ignore
      [0xe83a6a, 0xf4c030, 0xf2f2f2, 0x8a3ac0, 0xe83a6a, 0xf08020, 0xf2f2f2].forEach((c, i) => g.ink('plain', c).ball(0.55, 1.13 - i * 0.05 + (i % 2) * 0.05, -0.76 + i * 0.13, 0.055)); // prettier-ignore
    });
  }
  if (team) {
    // girth and breast strap round the pony, a pad on its back, the reins up to the driver's hands
    const loop = (p) => g.tube([...p, p[0]].map(([x, y, z]) => [x, y, z, 0.018]), 4, { smooth: 2 }); // prettier-ignore
    g.ink('plain', 0x14100e);
    loop(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; return [cos(a) * 0.29, 1.0 + sin(a) * 0.33, 2.86]; })); // prettier-ignore
    g.box(0, 1.3, 2.86, 0.24, 0.05, 0.16);
    g.both((g) => {
      g.beam([0.29, 1.0, 2.86], [0.25, 1.02, 3.3], 0.02, 0.05).beam([0.25, 1.02, 3.3], [0, 1.0, 3.38], 0.02, 0.05).beam([0.29, 1.0, 2.86], [0.34, 0.97, 1.95], 0.015, 0.04); // prettier-ignore
      g.tube([[0.09, 1.52, 1.34, 0.007], [0.12, 1.4, 2.2, 0.007], [0.13, 1.42, 2.86, 0.007], [0.13, 1.5, 3.45, 0.007]], 3, { smooth: 2 }); // prettier-ignore
    });
  }
  return g;
}
