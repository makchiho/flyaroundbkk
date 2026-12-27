// The seafood market of Rawai: between the walk and the road a long roof over tanks, ice and grills; on the other side of the walk, by the sand,
// tables under bulbs. One picks a fish on the ice, has it weighed and grilled, and eats it with a view of the boats.
const { sin, cos, PI, floor } = Math;
const any = (n, k) => { const x = sin(n * 71.3 + k * 39.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
/** where it stands, metres along the shore (see at() in index.js) */
export const FROM = 194, TO = 254; // prettier-ignore
const BAY = 5, N = floor((TO - FROM) / BAY); // prettier-ignore
const ROW = -14.3,
  TABLES = -4.6; // metres from the water's edge: less than 0 is land
const KINDS = ['tanks', 'ice', 'grill', 'ice', 'tanks', 'ice'];
const kind = (i) => KINDS[i % KINDS.length];
const CLOTH = [0x2a7ab0, 0xc8402c, 0x3a9a5a, 0xe0a030];

/** three glass tanks over two, lit from above, with what swims in them; the buyers at +z */
function tanks(g, s) {
  g.ink('steel', 0x9aa0a4, { age: 0.4 });
  g.both((g) => { for (const z of [-0.42, 0.42]) g.box(2.05, 0, z, 0.06, 1.95, 0.06, { no: 'y' }); }); // prettier-ignore
  g.box(0, 0.3, 0, 4.1, 0.06, 0.94, { under: true }).box(0, 1.12, 0, 4.1, 0.06, 0.94, { under: true });
  for (const [y, n] of [
    [0.36, 2],
    [1.18, 3],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const w = 4 / n - 0.1, x = ((i + 0.5) / n - 0.5) * 4, k = s * 5 + i + n; // prettier-ignore
      const wet = [0x9fd8d4, 0xa8dccc, 0x94ccd6][k % 3], z = 0.402, a = x - w / 2 + 0.02, b = x + w / 2 - 0.02;
      g.ink('glaze', 0x35707a, { glow: 0.8 }).box(x, y, 0, w, 0.58, 0.8);
      // the lit water behind the glass, darker towards the gravel; it shines after dark
      g.ink('lamp', wet, { glow: 0.62 }).quad([a, y + 0.3, z], [b, y + 0.3, z], [b, y + 0.55, z], [a, y + 0.55, z]).ink('lamp', 0x5fa6aa, { glow: 0.75 }).quad([a, y + 0.08, z], [b, y + 0.08, z], [b, y + 0.3, z], [a, y + 0.3, z]); // prettier-ignore
      g.ink('plain', 0x8a7a60).quad([a, y + 0.02, z], [b, y + 0.02, z], [b, y + 0.08, z], [a, y + 0.08, z]);
      g.ink('lamp', 0xd8f4ff, { glow: 0.5 }).box(x, y + 0.6, 0.1, w * 0.8, 0.03, 0.06, { under: true });
      if (!g.fine) continue;
      g.solid(false);
      // the bubbles of the pump, and fish, crayfish or crabs behind the glass
      for (let b = 0; b < 5; b++) g.ink('plain', 0xd8f0f0, { glow: 0.9 }).ball(x + w * 0.4 + 0.02 * sin(b * 2), y + 0.12 + b * 0.09, 0.405, 0.012, 0.012, 0.006, 5); // prettier-ignore
      for (let f = 0; f < 5; f++) {
        const u = x + (any(k, f) - 0.55) * w * 0.7, v = y + 0.1 + 0.4 * any(k, f + 9), d = any(k, f + 20) < 0.5 ? 1 : -1; // prettier-ignore
        if (n === 3) {
          g.ink('glaze', [0x5a6a70, 0xc05a3c, 0x33424a][k % 3], { glow: 0.7 }).ball(u, v, 0.404, 0.1, 0.045, 0.012, 7);
          g.tri([u - d * 0.08, v, 0.412], [u - d * 0.16, v + 0.05, 0.412], [u - d * 0.16, v - 0.05, 0.412]).tri([u - d * 0.08, v, 0.412], [u - d * 0.16, v - 0.05, 0.412], [u - d * 0.16, v + 0.05, 0.412]); // prettier-ignore
        } else {
          g.ink('glaze', [0x3a5a8a, 0x8a4a2a][k % 2], { glow: 0.7 }).ball(u, y + 0.1, 0.404, 0.09, 0.035, 0.014, 7);
          for (const e of [-1, 1]) g.beam([u + d * 0.07, y + 0.11, 0.41], [u + d * 0.27, y + 0.19 + 0.05 * e, 0.41], 0.008);
        }
      }
      g.solid(true);
    }
}
/** crushed ice in a long tray that leans towards the buyers, and the catch in rows */
function ice(g, s) {
  const w = 4.1, up = (z) => 0.92 - 0.24 * z; // prettier-ignore
  g.ink('glaze', 0xdfe6e4, { age: 0.35 }).box(0, 0, 0, w, 0.6, 1.2, { no: 'Y' });
  g.ink('steel', 0xb8bcc0, { age: 0.2 }).box(0, 0.6, 0.62, w + 0.06, 0.16, 0.05, { under: true }).box(0, 0.6, -0.62, w + 0.06, 0.46, 0.05, { under: true }); // prettier-ignore
  g.solid(false).ink('plain', 0xe6f1f5, { glow: 0.75 });
  g.quad([-w / 2, up(0.6), 0.6], [w / 2, up(0.6), 0.6], [w / 2, up(-0.6), -0.6], [-w / 2, up(-0.6), -0.6]);
  g.both((g) => g.tri([w / 2, 0.55, 0.6], [w / 2, up(-0.6), -0.6], [w / 2, up(0.6), 0.6]).tri([w / 2, 0.55, 0.6], [w / 2, 0.55, -0.6], [w / 2, up(-0.6), -0.6])); // prettier-ignore
  const n = g.fine ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * (w - 0.2), what = (i + s) % 4, step = (w - 0.2) / n; // prettier-ignore
    if (what < 2) {
      // whole fish side by side, heads up the slope
      const c = what ? [0xc8604e, 0xd87a5a] : [0x93a4ae, 0x6f8894];
      for (let k = 0; k < (g.fine ? 4 : 2); k++) {
        const q = x + (k / (g.fine ? 3 : 1) - 0.5) * step * 0.72, z = 0.12 * (k % 2) - 0.05, y = up(z) + 0.035; // prettier-ignore
        g.ink('glaze', c[k % 2]).ball(q, y, z, 0.065, 0.05, 0.27, 7);
        g.quad([q - 0.015, up(z + 0.25) + 0.04, z + 0.25], [q - 0.075, up(z + 0.42) + 0.03, z + 0.42], [q + 0.075, up(z + 0.42) + 0.03, z + 0.42], [q + 0.015, up(z + 0.25) + 0.04, z + 0.25]); // prettier-ignore
      }
    } else
      for (let r = 0; r < 4; r++) for (let k = 0; k < (g.fine ? 3 : 1); k++) { const z = -0.4 + r * 0.27, q = x + (g.fine ? k - 1 : 0) * step * 0.28; g.ink('glaze', what === 2 ? 0xe8946c : r % 2 ? 0xe6dcdc : 0x54483e).ball(q, up(z) + 0.02, z, g.fine ? 0.075 : 0.2, 0.035, 0.1, 6); } // prettier-ignore
  }
  // the scale that hangs over it, slips of paper with the price of a hundred grams
  g.ink('steel', 0xa8acb0).beam([1.5, 2.2, 0], [1.5, 1.72, 0], 0.012).ink('china', 0xf0ece0).push().move(1.5, 1.6, 0).roll(90).round([[0, -0.03], [0.13, -0.03], [0.13, 0.03], [0, 0.03]], g.sides(14, 8)).pop(); // prettier-ignore
  g.ink('steel', 0xa8acb0).beam([1.5, 1.48, 0], [1.5, 1.3, 0], 0.01).round([[0, 0], [0.16, 0.05], [0.17, 0.07]].map(([r, h]) => [r, h + 1.24]), 10); // prettier-ignore
  g.solid(true);
}
/** half a drum full of coals on legs, twice, with fish and prawns on the grate */
function grill(g, s) {
  for (const x of [-1.05, 1.05])
    g.at(x, 0, 0, 0, 1, (g) => {
      g.ink('iron', 0x3a3634, { age: 0.8 }).box(0, 0.5, 0, 1.7, 0.34, 0.66, { under: true }).each([[-0.75, 0, -0.26], [0.75, 0, -0.26], [-0.75, 0, 0.26], [0.75, 0, 0.26]], (g) => g.box(0, 0, 0, 0.05, 0.5, 0.05, { no: 'yY' })); // prettier-ignore
      g.solid(false).ink('lamp', 0xff5a1c, { glow: 0.25 }).flat([[-0.8, -0.28], [0.8, -0.28], [0.8, 0.28], [-0.8, 0.28]], 0.846); // prettier-ignore
      g.ink('steel', 0x5a5a5a);
      for (let i = 0; i < (g.fine ? 9 : 3); i++) g.box((i / (g.fine ? 8 : 2) - 0.5) * 1.6, 0.89, 0, 0.018, 0.014, 0.62);
      for (let i = 0; i < 5; i++) {
        const q = (i / 4 - 0.5) * 1.35;
        if ((i + s) % 5 < 3)
          g.ink('plain', [0x9a5a30, 0xb8743c, 0x7a4a2c][i % 3], { age: 0.5 }).ball(q, 0.94, 0, 0.07, 0.045, 0.24, 7);
        else for (const z of [-0.18, 0, 0.18]) g.ink('plain', 0xe8743c).ball(q, 0.93, z, 0.1, 0.03, 0.045, 6);
      }
      g.solid(true);
    });
}
/** a table with a cloth and four chairs of plastic; laid for supper */
export function table(g, s) {
  g.ink('teak', 0x7a5a3c).box(0, 0, 0, 0.12, 0.7, 0.12, { no: 'yY' }).ink('cloth', CLOTH[s % 4], { age: 0.2 }).box(0, 0.7, 0, 1.5, 0.05, 0.9, { under: true }); // prettier-ignore
  g.ink('paint', s % 3 ? 0xc83a2c : 0x2a62a8, { age: 0.3 });
  for (const [x, z, f] of [[-0.38, 0.78, 1], [0.38, 0.78, 1], [-0.38, -0.78, -1], [0.38, -0.78, -1]]) { g.box(x, 0.42, z, 0.42, 0.04, 0.42, { under: true }).box(x, 0.46, z + f * 0.2, 0.42, 0.4, 0.035); if (g.fine) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x + a * 0.18, 0, z + b * 0.18, 0.035, 0.42, 0.035, { no: 'yY' }); } // prettier-ignore
  if (!g.fine) return;
  g.solid(false).ink('china', 0xf0ede4).round([[0, 0.752], [0.2, 0.756], [0.27, 0.785]], 14); // prettier-ignore
  g.ink('plain', 0xa8623a)
    .ball(0, 0.79, 0, 0.19, 0.035, 0.06, 7)
    .ink('leaf', 0x4a8a3a)
    .ball(0.12, 0.79, 0.08, 0.05, 0.02, 0.04, 5);
  for (const [x, z] of [[-0.42, 0.26], [0.42, 0.26], [-0.42, -0.26], [0.42, -0.26]]) g.ink('china', 0xf0ede4).at(x, 0, z, 0, 1, (g) => g.round([[0, 0.752], [0.08, 0.754], [0.115, 0.772]], 10)); // prettier-ignore
  g.ink('glass', 0xc8884a, { p: 0.3 })
    .round(
      [
        [0.03, 0.75],
        [0.035, 0.94],
        [0.014, 1.0],
        [0.014, 1.04],
      ],
      7,
    )
    .solid(true);
}
/** at(s, o) -> { x, z, turn }: the shore of Rawai */
export function market(P, at) {
  const y = P.ground, mid = at((FROM + TO) / 2, ROW), long = N * BAY; // prettier-ignore
  const bays = Array.from({ length: N }, (_, i) => ({ i, kind: kind(i), ...at(FROM + (i + 0.5) * BAY, ROW) }));
  const floorY = Math.max(...bays.map((b) => y(b.x, b.z))) + 0.06;
  const at2 = (q, u, v) => {
    const a = (q.turn * PI) / 180;
    return [q.x + u * cos(a) + v * sin(a), q.z - u * sin(a) + v * cos(a)];
  }; // prettier-ignore u to the right, v to the sea
  for (let k = 0; k < 2; k++)
    P.part('seafood market ' + (k + 1), { near: 90, close: 0 }, function* (g) {
      for (const b of bays) {
        if (floor((b.i / N) * 2) !== k) continue;
        g.at(b.x, floorY, b.z, b.turn, 1, (g) => {
          g.ink('concrete', 0xb8b4aa, { age: 0.3 }).box(0, -0.9, 0.1, BAY + 0.06, 0.9, 4.6);
          // posts and a roof of iron that falls to the sea, a cloth fringe along it, bulbs
          g.ink('paint', 0x3a6a7a, { age: 0.6 });
          for (const [x, z, h] of [[-BAY / 2, 2.2, 2.5], [-BAY / 2, -2, 3.1], ...(b.i === N - 1 ? [[BAY / 2, 2.2, 2.5], [BAY / 2, -2, 3.1]] : [])]) g.box(x, 0, z, 0.12, h, 0.12, { no: 'yY' }); // prettier-ignore
          const w = BAY / 2 + 0.02, R = [[-w, 2.5, 2.7], [w, 2.5, 2.7], [w, 3.2, -2.4], [-w, 3.2, -2.4]]; // prettier-ignore
          g.ink('iron', b.i % 3 ? 0x8aa0a4 : 0x5a8a94, { age: 0.6 }).quad(...R).ink('iron', 0x9a9c98, { glow: 0.45 }).quad(R[3].map((v, j) => v - (j === 1) * 0.04), R[2].map((v, j) => v - (j === 1) * 0.04), R[1].map((v, j) => v - (j === 1) * 0.04), R[0].map((v, j) => v - (j === 1) * 0.04)); // prettier-ignore
          const c = CLOTH[b.i % 4], F = [[-w, 2.16, 2.71], [w, 2.16, 2.71], [w, 2.5, 2.71], [-w, 2.5, 2.71]]; // prettier-ignore
          g.solid(false)
            .ink('cloth', c, { glow: 0.5, p: 0.04 })
            .quad(...F)
            .quad(F[1], F[0], F[3], F[2]);
          g.ink('lamp', 0xfff0d0, { glow: 0.5 });
          for (const x of [-1.4, 0, 1.4]) g.ball(x, 2.36, 0.5, 0.045, 0.06, 0.045, 9); // prettier-ignore
          g.solid(true);
          if (b.kind === 'tanks') tanks(g, b.i);
          if (b.kind === 'ice') ice(g, b.i);
          if (b.kind === 'grill') grill(g, b.i);
          if (b.i % 4 === 1) P.sign(g.push().move(0, 2.62, 2.74), [['ตลาดอาหารทะเลราไวย์', 'RAWAI SEAFOOD MARKET'], ['เลือกปลา · ชั่ง · ย่าง', 'CHOOSE IT · WE GRILL IT'], ['กุ้ง หอย ปู ปลา', 'PRAWNS · CRABS · FISH']][floor(b.i / 4) % 3], 4.6, 0.86, { back: 0x1f5a78, ink: 0xfff4dc, night: 0.8, thick: 0.08 }), g.pop(); // prettier-ignore
        });
        yield;
      }
    });
  P.smoke(bays.filter((b) => b.kind === 'grill').flatMap((b) => [-1.05, 1.05].map((u) => { const [x, z] = at2(b, u, 0); return [x, floorY + 0.95, z, 0.8, 1]; }))); // prettier-ignore
  // buyers before the counters, who sells behind them
  for (const b of bays) {
    const [x, z] = at2(b, 0.3, 1.5), [u, v] = at2(b, any(b.i, 2) - 0.5, -1.15); // prettier-ignore
    P.crowd(x, z, b.kind === 'grill' ? 2 : 3, 1.1, { y: floorY, turn: b.turn + 180 });
    P.crowd(u, v, 1, 0.1, { y: floorY, turn: b.turn });
    if (b.i % 2 === 0) P.lamp(b.x, floorY + 2.2, b.z, 0.7, 0xffe4b8, { r: 7, spark: false });
  }
  // ---- by the sand: a dozen tables, bulbs on lines over them, somebody at most of them ----
  const T = Array.from({ length: 12 }, (_, i) => ({ i, ...at(FROM + 4 + i * 4.7, TABLES + (i % 2 ? 0.9 : -1)) }));
  P.part('tables by the sea', { near: 75, close: 0 }, (g) => {
    for (const t of T) g.at(t.x, y(t.x, t.z), t.z, t.turn + 90 + 14 * (any(t.i, 3) - 0.5), 1, (g) => table(g, t.i));
    const poles = []; // two lines of poles, the bulbs in zigzag from one to the other
    for (let i = 0; i <= 8; i++) { const q = at(FROM + 1 + i * 7.2, i % 2 ? -2.2 : -6.9), h = y(q.x, q.z); poles.push([q.x, h + 3.1, q.z]); g.ink('teak', 0x6a5038, { age: 0.6 }).box(q.x, h - 0.4, q.z, 0.09, 3.6, 0.09, { no: 'y' }); } // prettier-ignore
    g.solid(false);
    for (let i = 1; i < poles.length; i++) {
      const [a, b] = [poles[i - 1], poles[i]], n = g.fine ? 10 : 5, L = Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.55 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }); // prettier-ignore
      if (g.fine) g.ink('plain', 0x2a2a2a).tube(L.map((p) => [...p, 0.008]), 3); // prettier-ignore
      g.ink('lamp', 0xffd080, { glow: 0.5 });
      for (const p of L.slice(1, -1)) g.ball(p[0], p[1] - 0.05, p[2], 0.04, 0.055, 0.04, 6);
    }
    g.solid(true);
  });
  for (const t of T) {
    if (t.i % 3 === 0) P.lamp(t.x, y(t.x, t.z) + 2.6, t.z, 1, 0xffd090, { r: 8, spark: false });
    if (any(t.i, 7) < 0.2) continue; // still free
    const a = t.turn + 90 + 14 * (any(t.i, 3) - 0.5), q = { x: t.x, z: t.z, turn: a }; // prettier-ignore
    P.seat([[-0.38, 0.78], [0.38, 0.78], [-0.38, -0.78], [0.38, -0.78]].filter((_, k) => k === 0 || any(t.i * 4 + k, 5) < 0.75).map(([u, v]) => { const [x, z] = at2(q, u, v); return [x, y(t.x, t.z) + 0.46, z, a + (v > 0 ? 180 : 0)]; }), { hours: [10.5, 22.5] }); // prettier-ignore
  }
  P.sound('market', mid.x, floorY + 1.5, mid.z, { r: 45, gain: 0.6 });
  return long;
}
