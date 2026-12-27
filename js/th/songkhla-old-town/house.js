// Houses of Songkhla's old town: long, narrow, straight at the street without an arcade. Three ages stand side by side: Chinese houses of one storey with a door
// between two windows, shophouses of plaster below and boards above, and merchants' houses with pilasters and arched windows. Curved gables of brick stand
// between the roofs. Made up from what the streets have in common, no single house is copied. The front stands at z = 0 and looks to +z.
import { inside } from '../phuket-old-town/shops.js';
const { sin, cos, PI, floor, min, max, round } = Math;
const pickOf = (s) => (n, k) => floor(((((sin(s * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1) * k);
const arc = (x, y, a, rise, n) => Array.from({ length: n + 1 }, (_, i) => [x - a * cos((i / n) * PI), y + rise * sin((i / n) * PI)]); // prettier-ignore

function leaf(g, s, w, h, colour, slats = true) {
  g.ink('teak', colour, { q: 1, age: 0.45, glow: 0.35 }).box((s * w) / 2, 0, 0, w - 0.015, h, 0.045, { no: 'z' });
  if (!g.close) return;
  const n = slats ? max(5, round(h / 0.13)) : 2;
  for (let i = 0; i < n; i++) g.box((s * w) / 2, 0.07 + (i * (h - 0.14)) / n, 0.03, w - 0.13, slats ? 0.055 : (h - 0.3) / 2, 0.022, slats ? { top: [1, 0.3], no: 'z' } : { no: 'z' }); // prettier-ignore
}
/** a plastered wall with openings { x, y, w, h, rise }, those with y < .02 cut out from below, reveals t deep */
function pierced(g, w, h, holes, t = 0.24) {
  const n = g.sides(9, 4), out = [[-w / 2, 0]]; // prettier-ignore
  const H = holes.map((o) => (o.rise ? [[o.x + o.w / 2, o.y], [o.x - o.w / 2, o.y], ...arc(o.x, o.y + o.h - o.rise, o.w / 2, o.rise, n)] : [[o.x - o.w / 2, o.y], [o.x - o.w / 2, o.y + o.h], [o.x + o.w / 2, o.y + o.h], [o.x + o.w / 2, o.y]])); // prettier-ignore
  for (const o of holes.filter((o) => o.y < 0.02).sort((a, b) => a.x - b.x)) out.push([o.x - o.w / 2, 0], [o.x - o.w / 2, o.h], [o.x + o.w / 2, o.h], [o.x + o.w / 2, 0]); // prettier-ignore
  out.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  g.plate(out, 0, 0, { holes: H.filter((_, i) => holes[i].y >= 0.02), back: false, w: 0 });
  for (const q of H) q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[1] < 0.02 && b[1] < 0.02) return; g.quad([b[0], b[1], 0], [a[0], a[1], 0], [a[0], a[1], -t], [b[0], b[1], -t], { E: false, ao: 0.75 }); }); // prettier-ignore
}
const glassOf = (lit) => (lit ? ['glass', 0x4a4a40, { p: 1 }] : ['glass', 0x2a3438, { p: 0.35 }]);
/** a window with shutters: arched ones have a fan of glass on top */
function opening(g, o, colour, seed, z = -0.1) {
  const { x, y, w, h, rise = 0 } = o, top = h - rise, ajar = seed % 3; // prettier-ignore
  g.at(x, y, z, 0, 1, (g) => {
    g.ink(...glassOf(seed % 5 === 0)).quad([-w / 2, 0, -0.1], [w / 2, 0, -0.1], [w / 2, h, -0.1], [-w / 2, h, -0.1]);
    if (rise) {
      const A = arc(0, top, w / 2, rise, 6);
      for (let i = 0; i < 6; i++) g.ink('glass', [0xb8a060, 0x5a7a6a, 0x96685c][(i + seed) % 3], { p: 0.8 }).tri([0, top, 0], [...A[i + 1], 0], [...A[i], 0], { E: false }); // prettier-ignore
      g.ink('teak', colour, { age: 0.4 }).box(0, top - 0.04, 0.02, w, 0.08, 0.05, { under: true });
    }
    for (const s of [-1, 1]) ajar === 2 ? g.at((s * w) / 2, 0, 0.12, s * 163, 1, (g) => leaf(g, -s, w / 2, top, colour)) : ajar === 1 && s > 0 ? g.at((s * w) / 2, 0, 0.1, 158, 1, (g) => leaf(g, -1, w / 2, top, colour)) : g.at((s * w) / 2, 0, 0.02, 0, 1, (g) => leaf(g, -s, w / 2, top, colour)); // prettier-ignore
  });
}
/** H: { w, d, seed, kind: 'court' | 'wood' | 'euro' | 'plain' | 'ruin', shop: { trade, live, front }, colour, trim, wood, age, open: bit 1 left flank free, bit 2 right, h1, h2, sign(g, where, o) } */
export function house(g, H) {
  const { w, d, seed: s, kind, h1 } = H, pick = pickOf(s), two = kind !== 'court', h2 = two ? H.h2 : 0, top = h1 + h2, d1 = min(d, 9 + pick(1, 3)); // prettier-ignore
  const wall = (o) =>
    g.ink(kind === 'ruin' ? 'brick' : 'paint', kind === 'ruin' ? 0x9a5a40 : H.colour, { p: 0.35, age: H.age, glow: 0.42, ...o });
  const trim = () => g.ink('paint', H.trim, { age: H.age * 0.8, glow: 0.5 });
  body(g, H, { d1, top, pick, wall });
  if (!g.fine) {
    // from afar: the dark of the shop, windows, a band
    (wall(), g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, top, 0], [-w / 2, top, 0]));
    if (kind === 'wood')
      g.ink('teak', H.board, { q: 0.4, age: 0.6 }).quad(
        [-w / 2, h1, 0.05],
        [w / 2, h1, 0.05],
        [w / 2, top, 0.05],
        [-w / 2, top, 0.05],
      );
    g.ink('room', 0x4a3424, { seed: (s * 0.137) % 1 }).quad(
      [-w / 2 + 0.5, 0, 0.03],
      [w / 2 - 0.5, 0, 0.03],
      [w / 2 - 0.5, 2.7, 0.03],
      [-w / 2 + 0.5, 2.7, 0.03],
    );
    if (two)
      for (const x of [-0.27, 0.27])
        g.ink('teak', H.wood, { age: 0.4 }).quad(
          [x * w - 0.55, h1 + 0.7, 0.08],
          [x * w + 0.55, h1 + 0.7, 0.08],
          [x * w + 0.55, top - 0.7, 0.08],
          [x * w - 0.55, top - 0.7, 0.08],
        );
    return;
  }
  const live = H.shop.live, W = w - 1.0, holes = []; // prettier-ignore
  if (kind === 'court' || live)
    holes.push(
      { x: 0, y: 0, w: 1.5, h: 2.65 },
      { x: -w * 0.32, y: 0.95, w: min(1.1, w * 0.2), h: 1.45 },
      { x: w * 0.32, y: 0.95, w: min(1.1, w * 0.2), h: 1.45 },
    );
  else holes.push({ x: 0, y: 0, w: W, h: 2.85 });
  (wall(), pierced(g, w, h1, holes));
  // ---- ground floor ----
  if (kind === 'court' || live) {
    for (const o of holes.slice(1)) opening(g, o, H.wood, s + round(o.x)), trim().box(o.x, o.y - 0.12, 0.02, o.w + 0.24, 0.12, 0.16, { under: true }); // prettier-ignore
    for (const e of [-1, 1])
      (g.at(e * 0.75, 0.1, -0.2, 0, 1, (g) => leaf(g, -e, 0.75, 2.5, H.wood, false)),
        trim().box(e * 0.86, 0, 0.02, 0.22, 2.75, 0.1));
    trim().box(0, 2.68, 0.02, 1.95, 0.24, 0.16, { under: true });
    g.ink('lacquer', 0x9a1c14).box(0, 2.98, 0.03, 1.7, 0.5, 0.06, { under: true });
    H.sign?.(g, 'door', { y: 3.03 });
    for (const e of [-1, 1])
      if (g.close)
        g.ink('cloth', 0xb8241a).quad(
          [e * 0.86 - 0.09, 0.8, 0.09],
          [e * 0.86 + 0.09, 0.8, 0.09],
          [e * 0.86 + 0.09, 2.3, 0.09],
          [e * 0.86 - 0.09, 2.3, 0.09],
        ); // red paper beside the door
    if (kind === 'court' && g.close)
      for (const e of [-1, 1])
        g.ink('glaze', 0x2f6a5a).at(e * w * 0.32, 2.7, 0.01, 0, 1, (g) => {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 2; j++) g.box((i - 1) * 0.24, j * 0.24, 0, 0.17, 0.17, 0.05, { under: true });
        }); // tiles that let the air through
  } else {
    const depth = 4.6;
    trim().box(0, 2.85, 0.03, W + 0.4, 0.16, 0.14, { under: true });
    g.ink('tiles', [0xb85a40, 0xc8bca0, 0x7a8a80][pick(4, 3)], { age: 0.4 }).box(0, 0, -depth / 2 - 0.1, w - 0.3, 0.12, depth, {
      no: 'y',
    });
    if (H.shop.front === 'shut')
      for (let i = 0; i < 8; i++) g.ink('teak', H.wood, { q: 1, age: 0.6 }).box(-W / 2 + ((i + 0.5) * W) / 8, 0.1, -0.16, W / 8 - 0.02, 2.72, 0.05 + 0.02 * (i & 1)); // prettier-ignore
    else {
      for (const e of [-1, 1])
        for (let i = 0; i < 3; i++)
          g.ink('teak', H.wood, { q: 1, age: 0.55 }).box(e * (W / 2 - 0.05 - i * 0.07), 0.1, -0.36, 0.05, 2.7, 0.44);
      g.at(0, 0.12, -0.3, 0, 1, (g) => inside(g, H, { w: w - 0.5, d: depth - 0.4, h: 2.75, pick }));
      g.solid(false).ink('lamp', 0xffd8a0).box(0, 2.8, -2.2, 0.9, 0.05, 0.06, { under: true }).solid(true);
    }
    g.ink('granite', undefined, { age: 0.5 }).box(0, 0, 0.08, W, 0.1, 0.4);
    H.sign?.(g, 'board', { y: 3.02 });
  }
  // ---- upstairs ----
  if (two) g.at(0, h1, 0, 0, 1, (g) => (kind === 'wood' ? boards(g, H, h2, pick) : plaster(g, H, h2, { wall, trim })));
  crown(g, H, top, { wall, trim });
}
// an upper storey of boards built a hand's breadth out over the street, with a band of shutters
function boards(g, H, h, pick) {
  const { w, seed: s } = H, n = w > 5.6 ? 4 : 3, k = (w - 0.5) / n; // prettier-ignore
  g.ink('teak', H.board, { q: 0.4, age: 0.65, glow: 0.35 }).box(0, -0.1, 0.12, w, 0.24, 0.3, { under: true });
  (pierced(
    g.push().move(0, 0, 0.14),
    w,
    h,
    Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * k, y: 0.75, w: k * 0.78, h: h - 1.45 })),
    0.1,
  ),
    g.pop());
  for (let i = 0; i < n; i++)
    g.at(0, 0, 0.17, 0, 1, (g) =>
      opening(g, { x: (i - (n - 1) / 2) * k, y: 0.75, w: k * 0.78, h: h - 1.45 }, H.wood, s + i * 2 + pick(9, 3), -0.03),
    );
  g.ink('teak', H.wood, { age: 0.5 })
    .box(0, 0.62, 0.2, w - 0.2, 0.1, 0.12, { under: true })
    .box(0, h - 0.66, 0.2, w - 0.2, 0.09, 0.08, { under: true });
  // a frieze of cut boards that lets the warm air out
  if (g.close)
    for (let i = 0; i < round(w / 0.16); i++)
      g.ink('plain', 0x1c1410).box(-w / 2 + 0.16 + i * 0.16, h - 0.5, 0.145, 0.05, 0.26, 0.012, { no: 'z' });
}
function plaster(g, H, h, { wall, trim }) {
  const { w, seed: s, kind } = H, euro = kind === 'euro', n = w > 6 ? 3 : euro ? 3 : 2, k = (w - 0.8) / n, ow = min(1.15, k * 0.66); // prettier-ignore
  const O = Array.from({ length: n }, (_, i) => ({
    x: (i - (n - 1) / 2) * k,
    y: euro ? 0.35 : 0.8,
    w: ow,
    h: euro ? h - 1.0 : h - 1.5,
    rise: euro ? ow / 2 : 0,
  }));
  (wall(), pierced(g, w, h, O));
  for (const [i, o] of O.entries()) {
    if (kind !== 'ruin' || i !== s % n) opening(g, o, H.wood, s + i * 2);
    trim();
    if (euro) { const A = arc(o.x, o.y + o.h - o.rise, o.w / 2, o.rise, 8), B = arc(o.x, o.y + o.h - o.rise, o.w / 2 + 0.14, o.rise + 0.14, 8); for (let j = 0; j < 8; j++) g.quad([...A[j], 0.05], [...A[j + 1], 0.05], [...B[j + 1], 0.05], [...B[j], 0.05], { E: false }); } // prettier-ignore
    else g.box(o.x, o.y + o.h, 0.04, o.w + 0.36, 0.1, 0.24, { under: true });
    g.box(o.x, o.y - 0.12, 0.03, o.w + 0.24, 0.12, 0.16, { under: true });
  }
  if (!euro) return;
  for (const x of Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * k)) trim().box(x, 0.05, 0.03, 0.26, h - 0.1, 0.12, { no: 'z' }).box(x, h - 0.35, 0.05, 0.38, 0.2, 0.18, { under: true, no: 'z' }).box(x, 0.05, 0.05, 0.36, 0.22, 0.18, { no: 'z' }); // prettier-ignore
  trim().box(0, -0.1, 0.05, w, 0.2, 0.24, { under: true });
}
function crown(g, H, top, { wall, trim }) {
  const { w, kind } = H;
  if (kind !== 'euro') return;
  trim().box(0, top - 0.02, 0.1, w, 0.22, 0.4, { under: true });
  wall().box(0, top + 0.2, 0, w, 0.7, 0.22), trim().box(0, top + 0.9, 0, w + 0.06, 0.1, 0.34, { under: true }); // prettier-ignore
  const n = g.sides(12, 5), a = w * 0.23; // prettier-ignore
  wall().plate([[a, top + 1], ...arc(0, top + 1, a, a * 0.62, n).reverse(), [-a, top + 1]].slice(1, -1), -0.1, 0.2);
  if (g.fine)
    for (const e of [-1, 1])
      trim().at(e * (w / 2 - 0.2), top + 1, 0, 0, 1, (g) =>
        g.round(
          [
            [0.13, 0],
            [0.08, 0.1],
            [0.19, 0.3],
            [0.1, 0.5],
            [0, 0.62],
          ],
          10,
        ),
      );
  if (g.close)
    trim().at(0, top + 1 + a * 0.24, 0.12, 0, 1, (g) =>
      g
        .push()
        .tilt(90)
        .round(
          [
            [0.24, 0],
            [0.24, 0.05],
            [0.16, 0.05],
            [0.16, 0.02],
            [0, 0.02],
          ],
          14,
        )
        .pop(),
    );
}
function rear(g, H, w, Y) {
  const s = H.seed, up = Y > 4.6, W = w - 0.5; // prettier-ignore
  g.ink('teak', H.wood, { age: 0.6 });
  for (const x of [-0.26, 0.26])
    for (const y of up ? [0.9, 3.5] : [0.9])
      if ((s + y * 2 + x * 8) % 4 > 0.6) g.box(x * w, y, 0.03, 1.05, y > 3 ? 1.5 : 1.4, 0.06, { under: true });
  // somebody is at home
  for (const x of [-0.05, 0.42])
    if (up && (s + (x > 0 ? 1 : 0)) % 3)
      g.ink('glass', 0x3a4442, { p: 1 }).box(x * w, 3.6, 0.03, 0.75, 1.3, 0.05, { under: true });
  if (up && s % 3 !== 1) {
    g.ink('teak', H.board, { q: 1, age: 0.75 }).box(0, 3.0, 0.75, W, 0.09, 1.5, { under: true });
    g.ink('iron', 0x8a7466, { age: 0.85 })
      .quad([-W / 2, Y - 0.6, 1.8], [W / 2, Y - 0.6, 1.8], [W / 2, Y - 0.05, 0], [-W / 2, Y - 0.05, 0])
      .quad([W / 2, Y - 0.6, 1.8], [-W / 2, Y - 0.6, 1.8], [-W / 2, Y - 0.05, 0], [W / 2, Y - 0.05, 0]);
    if (!g.fine) return;
    g.ink('teak', 0x6a4e38, { age: 0.7 });
    for (const e of [-1, 0, 1]) g.box((e * (W - 0.12)) / 2, -1.2, 1.42, 0.13, Y + 0.6, 0.13);
    g.beam([-W / 2, 4.0, 1.42], [W / 2, 4.0, 1.42], 0.08, 0.08);
    for (let i = 1; i < W / 0.3; i++) g.box(-W / 2 + i * 0.3, 3.05, 1.42, 0.05, 0.95, 0.04);
    // washing
    for (let i = 0; i < 5; i++)
      g.ink('cloth', [0xd8d4c8, 0x3a6a8a, 0xc8483a, 0xe0b85a, 0x7a9a8a][(i + s) % 5], { p: 0.25 }).box(
        -W * 0.36 + i * 0.62,
        4.25,
        1.1,
        0.46,
        0.7,
        0.012,
        { under: true },
      );
  } else if (g.fine)
    g.ink('metal', 0xb8b4a8, { age: 0.6 }).tube(
      [
        [w * 0.42, -1, 0.09, 0.05],
        [w * 0.42, Y - 0.3, 0.09, 0.05],
      ],
      6,
    );
}
// roofs, gables, flanks, the court and the back house
function body(g, H, { d1, top, pick, wall }) {
  const { w, d, seed: s, kind } = H, k = 0.52, a = w / 2, back = min(d, 40), y0 = top + (kind === 'euro' ? 0 : 0.15); // prettier-ignore
  const blocks = [[0, d1, y0]];
  if (back - d1 > 7) blocks.push([d1 + 3.2, back, top - 0.6 - 0.3 * pick(2, 3)]);
  for (const [t0, t1, Y] of blocks) {
    const m = (t0 + t1) / 2, rise = ((t1 - t0) / 2) * k, o0 = t0 || kind === 'euro' ? 0 : 0.75; // prettier-ignore
    g.ink('pantile', H.roof, { age: 0.6 + 0.08 * pick(3, 4), glow: 0 });
    g.quad([-a, Y - o0 * k, -t0 + o0], [a, Y - o0 * k, -t0 + o0], [a, Y + rise, -m], [-a, Y + rise, -m]).quad(
      [a, Y - 0.1, -t1 - 0.2],
      [-a, Y - 0.1, -t1 - 0.2],
      [-a, Y + rise, -m],
      [a, Y + rise, -m],
    );
    if (g.fine)
      g.ink('pantile', H.roof, { age: 0.85 }).beam([-a, Y + rise + 0.04, -m], [a, Y + rise + 0.04, -m], 0.24, 0.18, {
        ends: false,
      });
    if (g.fine && o0) { g.ink('teak', H.wood, { age: 0.6 }).box(0, Y - o0 * k - 0.16, o0 - 0.03, w, 0.16, 0.04, { under: true }).quad([a, Y - o0 * k - 0.03, o0], [-a, Y - o0 * k - 0.03, o0], [-a, Y - 0.03, 0], [a, Y - 0.03, 0]); } // prettier-ignore
    // walls: back, front of the back house, flanks with the curve of the gable above the tiles
    g.ink('wash', [0xe0d4b8, 0xd8c8a8, 0xcfc6b4][pick(5, 3)], { age: 0.75, glow: 0.1 });
    g.quad([a, 0, -t1], [-a, 0, -t1], [-a, Y, -t1], [a, Y, -t1]);
    if (t0) g.quad([-a, 0, -t0], [a, 0, -t0], [a, Y, -t0], [-a, Y, -t0]);
    // the back of a house by the lake: a gallery of boards over the water, doors behind it, a pipe
    if (H.side < 0 && t1 === back && g) g.at(0, 0, -t1, 180, 1, (g) => rear(g, H, w, Y));
    const n = g.fine ? 14 : 4, half = (t1 - t0) / 2; // prettier-ignore
    const line = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [u * half, Y + rise * (1 - Math.abs(u)) + 0.12 + 0.55 * cos((u * PI) / 2) ** 2 + 0.18 * max(0, Math.abs(u) - 0.8) * 5 * (t0 ? 0 : 1)]; }); // prettier-ignore
    for (const e of [-1, 1]) {
      const free = H.open & (e < 0 ? 1 : 2);
      if (free) wall({ age: 0.7, glow: 0.2 });
      else g.ink('wash', 0xd8ccb0, { age: 0.85, glow: 0.1 });
      g.at(e * (a - 0.1), 0, -m, e * 90, 1, (g) => {
        const f = [[-half, free || !g.fine ? 0 : Y - 0.3], [half, free || !g.fine ? 0 : Y - 0.3], ...line.slice().reverse()];
        g.plate(f, -0.02, 0.2);
        if (g.fine)
          (g.ink('pantile', 0x6a4a3c, { age: 0.9 }),
            line
              .slice(1)
              .forEach((q, i) =>
                g.beam([line[i][0], line[i][1] + 0.03, 0.08], [q[0], q[1] + 0.03, 0.08], 0.3, 0.08, { ends: false }),
              ));
        if (free && !t0)
          for (let i = 0; i < 2; i++)
            g.at(
              -half + ((half * (2 * i + 1)) / 2) * 1.0 + 1,
              0,
              0.19,
              0,
              1,
              (g) =>
                kind !== 'court' &&
                H.flank !== false &&
                (g.ink('teak', H.wood, { age: 0.6 }).box(0, H.h1 + 0.8, 0, 1.1, 1.4, 0.05),
                g.ink('paint', H.trim, { age: 0.6 }).box(0, H.h1 + 2.2, 0.04, 1.4, 0.09, 0.2, { under: true })),
            );
      });
    }
  }
  if (blocks[1]) { g.ink('iron', 0x9a8a7a, { age: 0.85 }).quad([-a, 2.9, -d1 - 3.2], [0, 2.9, -d1 - 3.2], [0, 3.3, -d1], [-a, 3.3, -d1]); for (const e of [-1, 1]) if (H.open & (e < 0 ? 1 : 2)) g.ink('wash', 0xd0c4aa, { age: 0.85 }).box(e * (a - 0.1), 0, -d1 - 1.6, 0.18, 2.6, 3.2); } // prettier-ignore
}
