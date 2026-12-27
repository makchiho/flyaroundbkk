// The hall of an airport on its land side: a roof in waves that reaches out over the kerb, a front of glass that may bend outwards, open doors with
// a piece of the arrivals hall behind them. For any airport: phuket-airport is the first. x runs along the front, +z looks at whoever comes to fetch you.
const { cos, sin, min, max, round, abs, PI } = Math;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** what the rest needs to know of a hall: o = { x0, x1, back: z of its back wall, front: z of the glass at both ends, bulge: how much further out in
 *  the middle, high: the eaves over the glass, waves: how many, swell: how high they are, reach: metres the roof goes out over the kerb } */
export function shape({ x0, x1, back, front, bulge = 6, high = 13, waves = 8, swell = 1.3, reach = 11 }) {
  const c = (x0 + x1) / 2, half = (x1 - x0) / 2; // prettier-ignore
  const face = (x) => front + bulge * cos((min(1, abs(x - c) / half) * PI) / 2),
    top = (x, z) => high - 2.4 * (1 - max(0, min(1, (z - back) / (front - back)))) + swell * cos(((x - x0) / (x1 - x0)) * waves * 2 * PI) + 0.07 * max(0, z - face(x)); // prettier-ignore
  return { x0, x1, back, face, top, waves, reach, bay: (x1 - x0) / waves };
}
/** the roof alone, one part */
export function roof(g, S, { colour = 0xe9edee, under = 0xf2efe6 } = {}) {
  const { x0, x1, back, face, top, waves, reach } = S, w = x1 - x0; // prettier-ignore
  const at = (u, v, d = 0) => { const x = x0 - 2 + (w + 4) * u, z = back - 2 + (face(x) + reach - back + 2) * v; return [x, top(x, z) - d, z]; }; // prettier-ignore
  const n = waves * 5;
  g.solid(false).ink('metal', colour, { age: 0.2, glow: 0.2 });
  g.sheet((u, v) => at(u, 1 - v), n, 4, { E: false });
  // the underside in pale boards, lit from the kerb at night
  g.ink('plain', under, { age: 0, glow: 0.75 }).sheet((u, v) => at(u, v, 0.7), n, 4, { E: false });
  g.ink('paint', 0xf6f6f2, { age: 0.1, glow: 0.5 });
  const m = max(4, round(n * [0.5, 1, 1.6][g.level]));
  for (const v of [0, 1])
    for (let i = 0; i < m; i++) { const [a, b] = v ? [i / m, (i + 1) / m] : [(i + 1) / m, i / m]; g.quad(at(a, v, 0.72), at(b, v, 0.72), at(b, v, -0.02), at(a, v, -0.02), { E: false }); } // prettier-ignore
  for (const u of [0, 1])
    for (let i = 0; i < 4; i++) { const [a, b] = u ? [(i + 1) / 4, i / 4] : [i / 4, (i + 1) / 4]; g.quad(at(u, a, 0.72), at(u, b, 0.72), at(u, b, -0.02), at(u, a, -0.02), { E: false }); } // prettier-ignore
}
/** walls: white at the back and the ends with a band of windows, glass along the front. doors: [[x, width], ...] stand open;
 *  clear: [x from, to] panes there are left out, since one sees through them: a hall must lie behind (inside()) */
export function* walls(g, S, { doors = [], clear = null, wall = 0xeceae2, trim = 0x3f6f7c, y = 0 } = {}) {
  const { x0, x1, back, face, top, bay } = S;
  const lid = (x, z) => top(x, z) - 0.7;
  g.ink('paint', wall, { age: 0.35, glow: 0.1 });
  const X = range(x0, x1, S.waves * (g.fine ? 4 : 2));
  for (let i = 1; i < X.length; i++) { const [a, b] = [X[i - 1], X[i]]; g.quad([b, y - 2, back], [a, y - 2, back], [a, lid(a, back), back], [b, lid(b, back), back]); } // prettier-ignore
  for (const [x, s] of [
    [x0, -1],
    [x1, 1],
  ]) {
    // prettier-ignore
    const Z = range(back, face(x), 4);
    for (let i = 1; i < 5; i++) { const [a, b] = s > 0 ? [Z[i], Z[i - 1]] : [Z[i - 1], Z[i]]; g.quad([x, y - 2, a], [x, y - 2, b], [x, lid(x, b), b], [x, lid(x, a), a]); } // prettier-ignore
  }
  g.solid(false).ink('glass', 0x2c4650, { p: 0.55 });
  for (const h of [3, 7.4]) {
    g.quad([x1 - 3, y + h, back - 0.06], [x0 + 3, y + h, back - 0.06], [x0 + 3, y + h + 2.2, back - 0.06], [x1 - 3, y + h + 2.2, back - 0.06]); // prettier-ignore
    for (const [x, s] of [[x0 - 0.06, -1], [x1 + 0.06, 1]]) { const [a, b] = s > 0 ? [face(x1) - 3, back + 3] : [back + 3, face(x0) - 3]; g.quad([x, y + h, a], [x, y + h, b], [x, y + h + 2.2, b], [x, y + h + 2.2, a]); } // prettier-ignore
  }
  g.solid(true);
  yield;
  // the glass front, in fields as wide as a door is
  const n = round((x1 - x0) / 3.1), step = (x1 - x0) / n, open = (x) => doors.some(([d, w]) => abs(x - d) < w / 2); // prettier-ignore
  const DOOR = y + 2.9, BAND = y + 4.6; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = x0 + i * step, b = a + step, p = face(a), q = face(b), o = open((a + b) / 2), air = clear && g.fine && a >= clear[0] && b <= clear[1]; // prettier-ignore
    if (!o && !air) g.solid(true).ink('glass', 0x37565e, { p: 0.7 }).quad([a, y + 0.25, p], [b, y + 0.25, q], [b, DOOR, q], [a, DOOR, p]); // prettier-ignore
    if (!o) g.solid(true).ink('granite', 0x5c5e60).quad([a, y, p + 0.03], [b, y, q + 0.03], [b, y + 0.25, q + 0.03], [a, y + 0.25, p + 0.03]); // prettier-ignore
    g.solid(false).ink('paint', trim, { age: 0.15, glow: 0.3 }).quad([a, DOOR, p + 0.12], [b, DOOR, q + 0.12], [b, BAND, q + 0.12], [a, BAND, p + 0.12]).quad([a, DOOR, p - 0.2], [b, DOOR, q - 0.2], [b, DOOR, q + 0.12], [a, DOOR, p + 0.12]); // prettier-ignore
    if (o || air) g.quad([b, DOOR, q - 0.2], [a, DOOR, p - 0.2], [a, BAND, p - 0.2], [b, BAND, q - 0.2]);
    g.ink('glass', 0x37565e, { p: 0.7 }).quad([a, BAND, p], [b, BAND, q], [b, lid(b, q), q], [a, lid(a, p), p]);
    if (g.fine) {
      g.ink('paint', 0xe6e8e8, { age: 0.1, glow: 0.4 }).box(a, BAND, p + 0.05, 0.1, lid(a, p) - BAND, 0.24, { no: 'yYz' });
      if (!o || !open(a - step / 2)) g.box(a, y, p + 0.05, 0.12, DOOR - y, 0.2, { no: 'yYz' });
      for (const h of [7.2, 9.8]) g.quad([a, y + h, p + 0.06], [b, y + h, q + 0.06], [b, y + h + 0.09, q + 0.06], [a, y + h + 0.09, p + 0.06]); // prettier-ignore
    }
    if (i % 24 === 23) yield;
  }
  g.solid(true);
}
/** what one runs into where the panes are left out, for P.bump() */
export const panes = (S, { doors, clear, y = 0 }) => {
  const E = [clear[0], ...doors.flatMap(([d, w]) => [d - w / 2, d + w / 2]).sort((a, b) => a - b), clear[1]], out = []; // prettier-ignore
  for (let i = 0; i < E.length; i += 2) for (const X = range(E[i], E[i + 1], 3), k = [1]; k[0] < 4; k[0]++) { const [a, b] = [X[k[0] - 1], X[k[0]]]; out.push([a, S.face(a), b, S.face(b), y, y + 3]); } // prettier-ignore
  return { walls: out };
};
/** columns that fork like a tree under the edge of the roof, one to a wave: [x, z] of each foot */
export const feet = (S, out = 7.5) => Array.from({ length: S.waves }, (_, i) => { const x = S.x0 + (i + 0.5) * S.bay; return [x, S.face(x) + out]; }); // prettier-ignore
export function columns(g, S, { out = 7.5, colour = 0xf4f3ee, y = 0 } = {}) {
  for (const [x, z] of feet(S, out))
    g.at(x, 0, z, 0, 1, (g) => {
      g.ink('paint', colour, { age: 0.15, glow: 0.5 }).round([[0.44, y], [0.32, y + 5.4]], g.sides(14, 6)); // prettier-ignore
      g.ink('granite', 0x6a6c6e).round([[0.62, y], [0.62, y + 0.4], [0.46, y + 0.5]], g.sides(14, 6)); // prettier-ignore
      g.solid(false).ink('paint', colour, { age: 0.15, glow: 0.6 });
      for (const [a, b] of [[-1, 0.45], [1, 0.45], [-0.62, -1], [0.62, -1]]) { const p = a * S.bay * 0.36, q = b * 4.6; g.tube([[0, y + 5.2, 0, 0.24], [p, S.top(x + p, z + q) - 0.66, q, 0.13]], g.sides(8, 4)); } // prettier-ignore
      g.solid(true);
    });
}
/** the piece of the arrivals hall one sees through the doors, and in which one arrives: x from a to b, depth metres deep */
export function* inside(
  g,
  S,
  P,
  { a, b, depth = 20, y = 0, title = ['ผู้โดยสารขาเข้า', 'ARRIVALS'], board = [], belt = true } = {},
) {
  const { face } = S, m = (a + b) / 2, z0 = min(face(a), face(b)) - depth, H = 5.4; // prettier-ignore
  const X = range(a, b, 6), F = (x) => face(x) - 0.05; // prettier-ignore
  g.ink('terrazzo', 0xd8d2c4, { glow: 0.3 }).flat([[a, z0], [b, z0], ...X.slice().reverse().map((x) => [x, F(x) + 0.2])], y + 0.02); // prettier-ignore
  g.ink('plain', 0xfaf8f0, { age: 0, glow: 0.8 }).flat([[a, z0], [b, z0], ...X.slice().reverse().map((x) => [x, F(x) - 0.3])], y + H, { down: true }); // prettier-ignore
  g.ink('paint', 0xefe8d8, { age: 0.05, glow: 0.45 });
  g.quad([a, y, F(a)], [a, y, z0], [a, y + H, z0], [a, y + H, F(a)]).quad(
    [b, y, z0],
    [b, y, F(b)],
    [b, y + H, F(b)],
    [b, y + H, z0],
  );
  g.quad([a, y, z0], [b, y, z0], [b, y + H, z0], [a, y + H, z0]);
  // a band of the sea along the back wall: waves in three blues with the hills behind
  g.solid(false);
  const n = g.fine ? 48 : 16;
  for (const [k, c, lo, amp, f] of [
    [0, 0xf3c98a, 3.9, 0, 1],
    [1, 0x6a9a86, 3.0, 0.42, 3.1],
    [2, 0x3f9fb4, 2.2, 0.16, 9],
    [3, 0x2f7f9f, 1.6, 0.2, 7],
    [4, 0x215f82, 1.0, 0.2, 5],
  ]) {
    // prettier-ignore
    g.ink('paint', c, { age: 0, glow: 0.6 });
    const h = (x) => y + lo + amp * sin((x - a) * 0.12 * f + k * 1.9) + amp * 0.5 * sin((x - a) * 0.31 * f + k);
    for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n; g.quad([p, y + 0.3, z0 + 0.02 + k * 0.012], [q, y + 0.3, z0 + 0.02 + k * 0.012], [q, h(q), z0 + 0.02 + k * 0.012], [p, h(p), z0 + 0.02 + k * 0.012], { E: false }); } // prettier-ignore
  }
  // rows of light in the ceiling
  g.ink('lamp', 0xfff4e0, { p: 1, glow: 0.8 });
  for (let z = z0 + 3; z < F(m) - 2; z += 4.5) g.box(m, y + H - 0.08, z, b - a - 6, 0.06, 0.24, { under: true, no: 'Y' });
  g.solid(true);
  yield;
  if (belt) {
    // the belt with the suitcases comes out of the wall and goes back into it
    const x = m - (b - a) * 0.22, z = z0 + 4.6; // prettier-ignore
    g.ink('metal', 0xaab0b4).box(x, y, z, 13, 0.36, 5, { top: [0.98, 0.94] }).ink('plain', 0x26282a).box(x, y + 0.36, z, 12.6, 0.05, 4.6).ink('metal', 0xc0c6ca).box(x, y + 0.36, z, 10, 0.5, 2.2, { top: [0.95, 0.6] }); // prettier-ignore
    if (g.fine) for (let i = 0; i < 9; i++) { const c = [0x2a3a5a, 0xc8452f, 0x17181a, 0xe0a030, 0x2f8a7a, 0x8a3a5a][(i * 5) % 6]; g.at(x - 5.4 + i * 1.32, y + 0.41, z + (i % 2 ? 1.72 : 1.6), 8 * (i % 5) - 14, 1, (g) => bag(g, c, i % 3 === 0)); } // prettier-ignore
  }
  // the board of flights
  const bx = m + (b - a) * 0.24;
  g.at(bx, y + 1.75, z0 + 0.35, 0, 1, (g) => {
    g.ink('plain', 0x15181c).box(0, -0.15, 0, 9.4, 2.9, 0.24, { under: true });
    P.sign(g.push().move(0, 0.02, 0.14), title, 9, 0.75, { back: 0x15181c, ink: 0xf6c94a, night: 1 });
    g.pop();
    board.forEach((row, i) => (P.sign(g.push().move(0, 2.1 - i * 0.42, 0.14), [row], 9, 0.36, { back: 0x15181c, ink: 0xf4f2ea, night: 1 }), g.pop())); // prettier-ignore
  });
  // a counter for whoever has a question, seats
  g.at(m + (b - a) * 0.36, y, z0 + 7.5, 0, 1, (g) => {
    g.ink('paint', 0x3f6f7c, { glow: 0.4 }).box(0, 0, 0, 4.4, 1.05, 0.9).ink('marble', 0xf0ece2, { glow: 0.4 }).box(0, 1.05, 0, 4.7, 0.06, 1.1, { under: true }); // prettier-ignore
    P.sign(g.push().move(0, 0.2, 0.47), ['ประชาสัมพันธ์ · INFORMATION'], 3.8, 0.55, { back: 0x3f6f7c, ink: 0xffffff, night: 1 });
    g.pop();
  });
  for (const k of [-0.05, 0.1]) g.at(m + (b - a) * k, y, z0 + 11, 0, 1, (g) => seats(g, 5));
}
/** a suitcase lying or standing, its foot at y 0 */
export function bag(g, c, tall = false) {
  const [l, h, w] = tall ? [0.44, 0.66, 0.26] : [0.66, 0.26, 0.44];
  g.ink('glaze', c, { age: 0.2, glow: 0.2 }).box(0, 0.03, 0, l, h, w, { top: 0.96 });
  if (g.close) g.ink('plain', 0x1c1d1f).box(0, tall ? h + 0.03 : 0.12, tall ? -0.08 : w / 2 + 0.02, 0.2, tall ? 0.22 : 0.05, 0.03); // prettier-ignore
}
/** n joined seats that look to +z */
export function seats(g, n = 4) {
  g.ink('steel', 0xb8bcc0).box(0, 0.36, 0, n * 0.6, 0.06, 0.08, { under: true }).both((g) => g.box(n * 0.3 - 0.3, 0, 0, 0.08, 0.38, 0.5)); // prettier-ignore
  g.ink('plain', 0x2f5f6c, { glow: 0.2 });
  for (let i = 0; i < n; i++) g.box((i - (n - 1) / 2) * 0.6, 0.42, 0, 0.54, 0.05, 0.48, { under: true }).box((i - (n - 1) / 2) * 0.6, 0.5, -0.25, 0.54, 0.42, 0.05); // prettier-ignore
}
