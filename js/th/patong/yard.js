// The yard beside Bangla Road: three trucks that cook, tables between them, bulbs from pole to pole. For families: noodles, grilled squid, ice cream.
import { table } from '../rawai/market.js';
const any = (n, k) => { const x = Math.sin(n * 91.7 + k * 33.1) * 43758.5453; return x - Math.floor(x); }; // prettier-ignore
const FROM = 179.5, TO = 212.5, BACK = -44, FRONT = -14.8; // prettier-ignore
const TRUCKS = [[184.4, -35, 90, 0xd8482e, ['ก๋วยเตี๋ยวรถแดง', 'RED TRUCK NOODLES']], [196, -40.4, 0, 0x2a8a8e, ['หมึกย่าง · กุ้งเผา', 'SQUID & PRAWNS']], [207.8, -34, -90, 0xe8b23a, ['ไอติมกะทิ', 'COCONUT ICE CREAM']]]; // prettier-ignore
/** a van whose side opens into a counter, 5.4 m long, the guests at +z */
function truck(g, colour, lines, P, s) {
  g.ink('glaze', colour, { age: 0.15 }).box(0, 0.5, 0, 5.4, 0.62, 2.1, { under: true }).box(-2.55, 1.12, 0, 0.3, 1.5, 2.1).box(1.45, 1.12, 0, 0.12, 1.5, 2.1).box(-0.55, 1.12, -1, 4, 1.5, 0.1).box(-0.6, 2.62, 0, 4.24, 0.1, 2.14, { under: true }); // prettier-ignore
  g.loft([[1, 1.12], [0.78, 1.95]], [[1.5, -1.02], [2.7, -1.02], [2.7, 1.02], [1.5, 1.02]].reverse()).ink('glass', 0x30444c).quad([2.62, 1.2, 0.8], [2.62, 1.2, -0.8], [2.4, 1.85, -0.7], [2.4, 1.85, 0.7]); // prettier-ignore
  g.ink('plain', 0x1e1e20);
  for (const x of [-1.7, 1.75]) for (const z of [-0.95, 0.95]) g.push().move(x, 0.36, z).roll(0).tilt(90).round([[0, -0.11], [0.34, -0.11], [0.36, 0], [0.34, 0.11], [0, 0.11]], g.sides(14, 8)).pop(); // prettier-ignore
  g.solid(false).ink('lamp', 0xffe2b4, { glow: 0.6 }).quad([-2.35, 1.2, -0.93], [1.35, 1.2, -0.93], [1.35, 2.55, -0.93], [-2.35, 2.55, -0.93]); // prettier-ignore
  g.ink('steel', 0xb8bcc0).box(-0.5, 1.12, 1.14, 3.9, 0.05, 0.5, { under: true });
  // the flap over the counter, its edge in light
  g.ink('glaze', colour).quad([-2.4, 2.66, 1.05], [1.4, 2.66, 1.05], [1.4, 3.0, 2.3], [-2.4, 3.0, 2.3]).ink('paint', 0xf4ead4, { glow: 0.6 }).quad([-2.4, 2.98, 2.3], [1.4, 2.98, 2.3], [1.4, 2.63, 1.05], [-2.4, 2.63, 1.05]).ink('neon', 0xffc860).box(-0.5, 2.98, 2.3, 3.8, 0.04, 0.04, { under: true }); // prettier-ignore
  if (g.fine) for (let i = 0; i < 7; i++) g.ink('china', [0xf0ece0, 0xd8604a, 0x4a9a9a][(i + s) % 3]).box(-2.1 + i * 0.52, 1.17, 1.16, 0.2, 0.1 + 0.12 * any(i, s), 0.2); // prettier-ignore
  g.solid(true).at(-0.55, 2.74, 0.9, 0, 2, (g) =>
    P.sign(g, lines, 1.8, 0.4, { back: 0x1c1a28, ink: 0xffe8b0, night: 1, thick: 0.04 }),
  );
}
/** W(s, t): the frame of Bangla Road, see index.js */
export function yard(P, W, turn) {
  const y = P.ground, T = []; // prettier-ignore
  for (let i = 0; i < 16; i++) { const [x, z] = W(187.6 + (i % 4) * 5.2 + 0.6 * any(i, 1), -33.6 + Math.floor(i / 4) * 4.6); T.push({ i, x, z, a: turn + 24 * (any(i, 2) - 0.5) }); } // prettier-ignore
  P.part('yard', { near: 60, close: 12 }, function* (g) {
    P.paving(g, [W(FROM, BACK), W(TO, BACK), W(TO, FRONT), W(FROM, FRONT)], { mat: 'slabs', colour: 0x9a8c7c, ink: { age: 0.6 }, lift: 0.05 }); // prettier-ignore
    TRUCKS.forEach(([s, t, a, colour, lines], i) => { const [x, z] = W(s, t); g.at(x, y(x, z) + 0.05, z, turn + a, 1, (g) => truck(g, colour, lines, P, i)); }); // prettier-ignore
    yield;
    for (const q of T) g.at(q.x, y(q.x, q.z) + 0.05, q.z, q.a, 1, (g) => table(g, q.i));
    const poles = [[182, -16.4], [195.5, -17], [210, -16.4], [210, -29], [182, -29]].map(([s, t]) => { const [x, z] = W(s, t); g.ink('teak', 0x5a4636).box(x, y(x, z), z, 0.12, 4, 0.12, { no: 'y' }); return [x, y(x, z) + 3.9, z]; }); // prettier-ignore
    g.solid(false);
    for (const [i, k] of [
      [0, 3],
      [1, 3],
      [1, 4],
      [2, 4],
      [0, 1],
      [1, 2],
    ]) {
      const [a, b] = [poles[i], poles[k]], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / (g.fine ? 1.1 : 2.2)); // prettier-ignore
      const L = Array.from({ length: n + 1 }, (_, j) => { const t = j / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 2.6 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }); // prettier-ignore
      if (g.fine) g.ink('plain', 0x222222).tube(L.map((p) => [...p, 0.01]), 3); // prettier-ignore
      g.ink('lamp', 0xffd490, { glow: 0.5 });
      for (const p of L.slice(1, -1)) g.ball(p[0], p[1] - 0.06, p[2], 0.055, 0.075, 0.055, 6);
    }
    g.solid(true);
  });
  for (const q of T) {
    if (any(q.i, 6) < 0.15) continue;
    const a = (q.a * Math.PI) / 180, rows = [[-0.38, 0.78], [0.38, 0.78], [-0.38, -0.78], [0.38, -0.78]].filter((_, k) => any(q.i * 4 + k, 7) < 0.75); // prettier-ignore
    if (rows.length) P.seat(rows.map(([u, v]) => [q.x + u * Math.cos(a) + v * Math.sin(a), y(q.x, q.z) + 0.51, q.z - u * Math.sin(a) + v * Math.cos(a), q.a + (v > 0 ? 180 : 0)]), { hours: [16, 24] }); // prettier-ignore
  }
  for (const [s, t, a] of TRUCKS) {
    const r = ((turn + a) * Math.PI) / 180, [x, z] = W(s, t); // prettier-ignore
    P.crowd(x + 2.6 * Math.sin(r), z + 2.6 * Math.cos(r), 3, 1, { turn: turn + a + 180 });
    P.lamp(x + 2 * Math.sin(r), y(x, z) + 2.6, z + 2 * Math.cos(r), 0.9, 0xffd8a0, { spark: false, r: 8 });
  }
  const [x, z] = W(196, -26);
  P.lamp(x, y(x, z) + 3.4, z, 0.9, 0xffc888, { spark: false, r: 12 });
}
