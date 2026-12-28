// The hall over the end of the line: iron on steel posts with clear sheets in between, the platform, the rails let into the floor, the sign, the
// ticket window. Its size is the map's; how it looks inside is our own.
import { bell, bench } from '../kit/parts.js';
const { max } = Math;
export const TOP = 0.92,
  FROM = -52,
  TO = 12,
  DEEP = [1.55, 5]; // the platform: height, x, z // prettier-ignore
export const LANES = [
  [-42.6, -38],
  [-11, -6.8],
]; // x: the ways out to the street // prettier-ignore
export const HALLS = [
  { x0: -59.5, x1: 16.4, z0: -6.5, z1: 8.9, h: 5.4 },
  { x0: -92.5, x1: -59.5, z0: -6.5, z1: 17.6, h: 5.1 },
  { x0: -92.5, x1: -20, z0: -21.5, z1: -6.9, h: 4.7 }, // the market beside it
];
// one roof along x: posts, trusses, sheets; every fourth pair of sheets lets the light in
function span(g, { x0, x1, z0, z1, h }) {
  const w = z1 - z0, m = (z0 + z1) / 2, l = x1 - x0, n = Math.round(l / 6.2), top = h + w * 0.17, y = (z) => h + ((w / 2 - Math.abs(z - m)) / (w / 2)) * (top - h); // prettier-ignore
  g.ink('metal', 0x8a9490, { age: 0.55 });
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.3 + ((l - 0.6) * i) / n;
    for (const z of w > 20 ? [z0 + 0.2, m, z1 - 0.2] : [z0 + 0.2, z1 - 0.2]) g.box(x, 0, z, 0.16, y(z) - 0.1, 0.16, { no: 'Y' });
    if (!g.fine) continue;
    g.beam([x, h, z0], [x, h, z1], 0.09, 0.14).beam([x, h, z0], [x, top - 0.1, m], 0.08, 0.12).beam([x, h, z1], [x, top - 0.1, m], 0.08, 0.12); // prettier-ignore
    for (const s of [-1, 1]) for (const [a, b] of [[0.32, 0.5], [0.64, 0.5], [0.64, 0.82]]) { const p = m + (s * w * a) / 2, q = m + (s * w * b) / 2; g.beam([x, a === 0.64 && b === 0.5 ? y(p) - 0.1 : h, p], [x, a === 0.64 && b === 0.5 ? h : y(q) - 0.1, q], 0.05, 0.05); } // prettier-ignore
  }
  if (g.fine) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = m + s * (w / 2) * (0.12 + 0.27 * k); g.beam([x0, y(z) - 0.03, z], [x1, y(z) - 0.03, z], 0.05, 0.08); } // prettier-ignore
  const sheets = Math.round(l / 1.24), d = l / sheets; // prettier-ignore
  // runs of iron, and single clear sheets between them, seen bright from below
  let a = 0;
  const lay = (i, j, clear) => {
    const X0 = x0 - 0.35 * (i === 0) + i * d, X1 = x0 + j * d + 0.35 * (j === sheets); // prettier-ignore
    for (const s of [-1, 1]) {
      const e = m + (s * (w + 0.9)) / 2, ey = h - 0.14, q = [[X0, ey, e], [X1, ey, e], [X1, top, m], [X0, top, m]]; // prettier-ignore
      clear ? g.ink('cloth', 0xf2f6ee, { age: 0.1 }) : g.ink('iron', 0xa8aca8, { age: 0.62 });
      s > 0 ? g.quad(...q) : g.quad(q[1], q[0], q[3], q[2]);
      // the underside
      clear ? g.ink('cloth', 0xf2f6ee, { age: 0.1 }) : g.ink('iron', 0x9aa09c, { age: 0.45 });
      const u = q.map(([x, y, z]) => [x, y - 0.025, z]);
      s > 0 ? g.quad(u[1], u[0], u[3], u[2]) : g.quad(...u);
    }
  };
  for (let i = 2; i < sheets; i += 5) (lay(a, i, false), lay(i, i + 1, true), (a = i + 1));
  if (a < sheets) lay(a, sheets, false);
}
export function halls(P) {
  P.part('hall', { near: 110, close: 0 }, function* (g) {
    for (const H of HALLS) (span(g, H), yield);
    // the floor: wet concrete, a groove along each rail
    const slab = (x0, x1, z0, z1, y = 0.045) => { const n = max(1, Math.round((x1 - x0) / 9)); for (let i = 0; i < n; i++) g.quad([x0 + ((x1 - x0) * i) / n, y, z1], [x0 + ((x1 - x0) * (i + 1)) / n, y, z1], [x0 + ((x1 - x0) * (i + 1)) / n, y, z0], [x0 + ((x1 - x0) * i) / n, y, z0], { E: false }); }; // prettier-ignore
    g.solid('floor').ink('concrete', 0x8f8a7e, { age: 0.7, p: 0.2 });
    slab(-58, 16.4, -6.6, -0.66);
    slab(-58, 16.4, -0.42, 0.42, 0.03);
    slab(-58, 16.4, 0.66, 9);
    slab(-93, -58, -6.6, 17.8);
    slab(-93, -19.5, -22, -6.6);
    // the rails beyond those of the timetable, up to where they sink into the floor
    g.solid(false).ink('steel', 0xa8a49c, { age: 0.3 });
    for (const z of [-0.53, 0.53]) g.box((-58 - 39.6) / 2, 0, z, 18.4, 0.105, 0.07);
    g.ink('gravel', 0x6a6256, { age: 0.8 });
    for (const z of [-0.54, 0.54]) g.quad([-58, 0.02, z + 0.13], [16.4, 0.02, z + 0.13], [16.4, 0.02, z - 0.13], [-58, 0.02, z - 0.13], { E: false }); // prettier-ignore
    g.solid(true);
    // where no market is behind the counters: a wall of old iron on a foot of blocks, washing and posters on it
    g.ink('concrete', 0xa8a294, { age: 0.7 }).box((16.4 - 20) / 2, 0, -6.62, 36.4, 1.05, 0.16);
    g.ink('iron', 0x8fa39a, { age: 0.8 }).box((16.4 - 20) / 2, 1.05, -6.62, 36.4, 4.2, 0.05);
    if (g.fine) for (let x = -17; x < 16; x += 6.1) g.ink('metal', 0x6a7470, { age: 0.6 }).box(x, 3.4, -6.56, 6, 0.07, 0.06).ink('lamp', 0xdce8e0, { glow: 0.5 }).box(x + 1.4, 3.62, -6.585, 1.7, 0.85, 0.02); // prettier-ignore
  });
  P.part('platform', { near: 110, close: 14 }, (g) => {
    const [z0, z1] = DEEP, w = z1 - z0, l = TO - FROM, m = (z0 + z1) / 2; // prettier-ignore
    g.ink('concrete', 0xb4ac9c, { age: 0.5 }).box((FROM + TO) / 2, 0, m, l, TOP - 0.02, w);
    g.solid('floor').ink('tiles', 0xa8604a, { age: 0.45 }).quad([FROM, TOP, z1], [TO, TOP, z1], [TO, TOP, z0], [FROM, TOP, z0], { E: false }); // prettier-ignore
    g.solid(true).ink('paint', 0xe8b820, { age: 0.35 }).quad([FROM, TOP + 0.012, z0 + 0.72], [TO, TOP + 0.012, z0 + 0.72], [TO, TOP + 0.012, z0 + 0.58], [FROM, TOP + 0.012, z0 + 0.58], { E: false }); // prettier-ignore
    // a ramp at the market's end, steps along the back
    g.ink('concrete', 0xb4ac9c, { age: 0.55 });
    const e = FROM - 5.2;
    g.quad([e, 0.05, z1], [FROM, TOP, z1], [FROM, TOP, z0], [e, 0.05, z0], { E: false }).tri([e, 0.04, z1], [FROM, 0, z1], [FROM, TOP, z1]).tri([FROM, 0, z0], [e, 0.04, z0], [FROM, TOP, z0]); // prettier-ignore
    for (const x of [-40.3, -24, -8.9, 6]) for (let i = 0; i < 4; i++) g.box(x, 0, z1 + 0.16 + 0.3 * i, 3, TOP * (1 - (i + 1) / 5), 0.32); // prettier-ignore
    if (!g.fine) return;
    // a board in red and white where the rail ends, lit at night
    g.at(-57.6, 0.04, 0, -90, 1, (g) => {
      g.ink('metal', 0x4a4440, { age: 0.5 }).both((g) => g.box(0.62, 0, 0, 0.1, 1.05, 0.1).beam([0.62, 0, -0.75], [0.62, 0.85, 0], 0.07, 0.07)); // prettier-ignore
      for (let i = 0; i < 6; i++) g.ink('paint', i & 1 ? 0xf0ece0 : 0xc02c1c, { age: 0.3 }).box((i - 2.5) * 0.36, 0.62, 0.07, 0.36, 0.34, 0.09, { under: true }); // prettier-ignore
      g.ink('lamp', 0xff3a20, { glow: 0.9 })
        .ball(0, 1.1, 0.03, 0.085, 0.085, 0.085, 12)
        .ink('metal', 0x3a3632)
        .box(0, 0.96, 0.03, 0.12, 0.06, 0.12);
    });
    // white boards with the name, seats, a bell, the clock, the way out
    for (const x of [-30, 2]) g.at(x, TOP, 4.75, 180, 1, (g) => { g.ink('concrete', 0xe8e4d8, { age: 0.3 }).both((g) => g.box(1.45, 0, 0, 0.16, 2.1, 0.16)); P.sign(g.move(0, 1.12, 0.02), ['มหาชัย', 'MAHA CHAI'], 2.8, 1, { back: 0xf6f4ec, ink: 0x14120e }); }); // prettier-ignore
    for (const x of [-48, -35, -18.4, -14.6, -2.6, 9]) g.at(x, TOP, 4.55, 180, 1, (g) => bench(g, 1.9, 'teak', 0x8a4a2a));
    g.at(-55.4, 0, 6.2, 0, 1, (g) => { g.ink('metal', 0x3a3a38).box(0, 0, 0, 0.09, 2.9, 0.09).beam([0, 2.8, 0], [0, 2.8, -0.5], 0.05, 0.06); g.at(0, 2.35, -0.42, 0, 1, (g) => bell(g, 0.42)); }); // prettier-ignore
    g.at(-51.5, 3.95, 3.2, -90, 1, (g) => {
      g.ink('metal', 0x5a6266).both((g) => g.beam([1.5, 0.4, 0], [1.5, 1.6, 0], 0.03, 0.03));
      P.sign(g, ['สุดทางรถไฟ', 'END OF THE LINE'], 3.6, 0.86, { back: 0x174a7a, ink: 0xf8f4e4, night: 0.7 });
    });
  });
  // the ticket window in its box of painted boards
  P.part('tickets', { near: 70, close: 10 }, (g) =>
    g.at(-49.5, 0.045, 7.65, 180, 1, (g) => {
      const W = 8.4, D = 2.3, H = 2.9; // prettier-ignore
      g.ink('paint', 0xf0e4b8, { age: 0.35 }).box(0, 0, 0, W, H, D).ink('paint', 0x7a2f22, { age: 0.35 }).box(0, 0, 0, W + 0.04, 0.9, D + 0.04); // prettier-ignore
      g.ink('paint', 0x7a2f22, { age: 0.3 }).box(0, H, 0, W + 0.5, 0.1, D + 0.5, { under: true });
      for (const x of [-2.6, 0]) {
        g.ink('room', 0x4a3a28, { glow: 0.5 }).box(x, 1.05, D / 2 + 0.012, 1.3, 1.1, 0.01, { no: 'Yy' });
        if (!g.fine) continue;
        g.ink('paint', 0x7a2f22, { age: 0.3 }).box(x, 2.15, D / 2 + 0.03, 1.5, 0.1, 0.06).box(x - 0.7, 1.05, D / 2 + 0.03, 0.1, 1.1, 0.06).box(x + 0.7, 1.05, D / 2 + 0.03, 0.1, 1.1, 0.06); // prettier-ignore
        g.ink('steel', 0xb8bcb8).box(x, 1.02, D / 2 + 0.16, 1.5, 0.05, 0.34, { under: true });
        for (let i = -2; i <= 2; i++) g.box(x + i * 0.24, 1.24, D / 2 + 0.03, 0.02, 0.9, 0.02);
      }
      if (!g.fine) return;
      g.at(-1.3, 2.42, D / 2 + 0.05, 0, 1, (g) =>
        P.sign(g, ['จำหน่ายตั๋ว  TICKETS'], 3.4, 0.36, { back: 0x7a2f22, ink: 0xf8f0d8, night: 0.5 }),
      );
      g.at(2.6, 1.15, D / 2 + 0.05, 0, 1, (g) => P.sign(g, ['มหาชัย – วงเวียนใหญ่', 'ขึ้นรถทางซ้าย', 'ลงเรือ เดินตรงไป'], 2.2, 1.3, { back: 0x1f3a2e, ink: 0xf0ecd8 })); // prettier-ignore
    }),
  );
  for (const H of HALLS) {
    const w = H.z1 - H.z0, l = H.x1 - H.x0; // prettier-ignore
    P.roof((H.x0 + H.x1) / 2, (H.z0 + H.z1) / 2, 90, w, l, H.h);
  }
  for (let x = -54; x < 16; x += 9) (P.lamp(x, 4.6, 3.4, 0.34, 0xf4f0e0, { spark: false, r: 9 }), P.lamp(x + 4, 4.4, -4.4, 0.3, 0xffe2b0, { spark: false, r: 8 })); // prettier-ignore
  for (let x = -26; x > -92; x -= 9) P.lamp(x, 4.2, -14, 0.3, 0xffe2b0, { spark: false, r: 8 });
  for (let x = -64; x > -92; x -= 8) for (const z of [-3.6, 5, 13]) P.lamp(x, 4.4, z, 0.32, z > 6 ? 0xffe2b0 : 0xf0f2ea, { spark: false, r: 8 }); // prettier-ignore
}
