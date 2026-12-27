// The shophouses of the street: a gallery under a lower roof, timber fronts with fretted windows, grey roofs between white walls that rise over them in
// steps with little roofs of their own. A house looks at +z; its front wall stands at z = 0, x from -w / 2 to w / 2.
import { LIME, TIMBER, grey, lattice } from '../mae-salong/yunnan.js';
import { cloth, dry, kitchen, tasting } from './wares.js';
const { min, max, abs, floor, sin, cos, PI } = Math;
const D = 8.6,
  F = 0.18; // depth, height of the floor // prettier-ignore
export const HOUSES = [
  { x: 31.4, w: 6.4, trade: 'cloth', sign: ['ผ้าชาวดอย', 'HILL CLOTH'], seed: 1, bare: 1 },
  { x: 25, w: 6.4, trade: 'tea', sign: ['โรงชาสามพี่น้อง', 'THREE SISTERS TEA'], seed: 2, tall: 0.35, lime: true },
  { x: 18.1, w: 7.4, trade: 'noodles', sign: ['บะหมี่ยูนนาน', 'YUNNAN NOODLES'], seed: 3 },
  { x: 11.4, w: 6, trade: null, seed: 4, tall: 0.2 },
  { x: 5.4, w: 6, trade: 'dry', sign: ['เห็ดหอม ผลไม้แห้ง', 'MUSHROOMS · DRIED PLUMS'], seed: 5, lime: true, bare: -1 },
  { x: -7.4, w: 7, trade: 'dough', sign: ['ปาท่องโก๋ น้ำเต้าหู้', 'DOUGH STICKS · SOY MILK'], seed: 6, tall: 0.3, bare: 1 },
  { x: -13.9, w: 6, trade: 'tea', sign: ['ชาหมอกเช้า', 'MORNING MIST TEA'], seed: 7 },
  { x: -20.1, w: 6.4, trade: null, seed: 8, lime: true, tall: 0.4 },
  { x: -26.7, w: 6.8, trade: 'buns', sign: ['หมั่นโถว ขาหมู', 'STEAMED BUNS'], seed: 9 },
  { x: -33.2, w: 6.2, trade: 'dry', sign: ['สมุนไพรจากป่า', 'HERBS OF THE FOREST'], seed: 10, tall: 0.2, bare: -1 },
  // on the side of the valley, their backs to the view
  { x: 30.4, w: 6.4, trade: 'tea', sign: ['ชาแม่เฒ่า', "GRANDMOTHER'S TEA"], seed: 11, turn: 180, bare: -1 },
  { x: 23.8, w: 6.8, trade: null, seed: 12, turn: 180, lime: true, low: true, bare: 1 },
  { x: -23.6, w: 6.4, trade: null, seed: 13, turn: 180, low: true, bare: -1 },
  { x: -30.2, w: 6.8, trade: 'cloth', sign: ['รองเท้าปัก', 'STITCHED SHOES'], seed: 14, turn: 180, lime: true, bare: 1 },
].map((h) => ({ ...h, z: h.turn ? 7.6 : -6.6 }));
// a white wall that stands out over the roof in three steps, along z at x
function firewall(g, x, H, rise, out) {
  const len = D + 0.5, z0 = 0.55; // prettier-ignore
  const steps = [[z0, z0 - len * 0.27, H + 0.55], [z0 - len * 0.27, z0 - len * 0.73, H + rise + 0.45], [z0 - len * 0.73, z0 - len, H + 0.55]]; // prettier-ignore
  for (const [a, b, h] of steps) {
    const m = (a + b) / 2, l = a - b; // prettier-ignore
    g.ink('wash', LIME, { age: 0.3 }).box(x, -3, m, 0.22, h + 3, l);
    // ink lines under the coping, as they are drawn round every such wall
    if (g.fine) for (const [d, t, c] of [[0.17, 0.11, 0x59605f], [0.34, 0.03, 0x7a7f7c]]) g.ink('plain', c, { age: 0.6 }).box(x + out * 0.112, h - d, m, 0.012, t, l - 0.02, { no: 'yY' }); // prettier-ignore
    g.ink('pantile', 0x565a5b, { age: 0.6 });
    if (!g.fine) { g.box(x, h, m, 0.5, 0.14, l + 0.3); continue; } // prettier-ignore
    for (const s of [1, -1]) g.quad([x + s * 0.34, h, m + (s * (l + 0.34)) / 2], [x + s * 0.34, h, m - (s * (l + 0.34)) / 2], [x, h + 0.2, m - (s * (l + 0.34)) / 2], [x, h + 0.2, m + (s * (l + 0.34)) / 2]); // prettier-ignore
    g.box(x, h - 0.04, m, 0.66, 0.05, l + 0.3, { under: true });
    // the ends turn up
    const e = l / 2 + 0.17;
    g.tube([[x, h + 0.42, m - e - 0.2, 0.03], [x, h + 0.24, m - e + 0.12, 0.07], [x, h + 0.2, m, 0.07], [x, h + 0.24, m + e - 0.12, 0.07], [x, h + 0.42, m + e + 0.2, 0.03]], 6); // prettier-ignore
  }
}
/** a stack of split logs against a wall, w wide, h high, on two stones; the wall is at z = 0 */
function firewood(g, w, h, seed) {
  g.ink('granite', 0x8a857a, { age: 0.6 }).box(0, -2.2, 0.32, w, 2.32, 0.5);
  if (!g.fine) return g.ink('bark', 0x8a6a48).box(0, 0.12, 0.32, w, h, 0.5);
  g.ink('teak', 0x4a3424, { age: 0.6 });
  for (const s of [1, -1]) g.box(s * (w / 2 + 0.03), 0.1, 0.32, 0.06, h + 0.25, 0.42);
  for (let j = 0; j * 0.145 < h; j++)
    for (let i = 0, n = floor(w / 0.16) - (j % 2); i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.16, y = 0.2 + j * 0.142, a = i * 2.4 + j * 1.7 + seed, d = 0.05 + 0.014 * sin(a * 3), out = 0.56 + 0.03 * sin(a * 5); // prettier-ignore
      g.ink('teak', [0xc49a68, 0xb48856, 0xd0aa78][(i * 3 + j * 5) % 3], { age: 0.2 });
      const p = [0, 1, 2, 3, 4].map((k) => [x + d * 1.35 * cos(a + k * 1.2566), y + d * 1.35 * sin(a + k * 1.2566)]);
      for (let k = 1; k < 4; k++) g.tri([...p[0], out], [...p[k], out], [...p[k + 1], out]);
      g.ink('bark', 0x6e5238);
      for (let k = 0; k < 5; k++) { const q = p[k], v = p[(k + 1) % 5]; g.quad([...q, out], [...q, 0.07], [...v, 0.07], [...v, out]); } // prettier-ignore
    }
  // bark laid over it against the rain
  return g.ink('bark', 0x5a4632, { age: 0.6 }).at(0, h + 0.27, 0.36, 0, 1, (g) => g.push().tilt(8).box(0, 0, 0, w + 0.2, 0.05, 0.72, { under: true }).pop()); // prettier-ignore
}
/** what a bare gable has on it: a window with shutters under a little roof of tiles, firewood, and high up a round window of fretwork */
function flank(g, H, seed) {
  const C = [0x3f5a52, 0x5a2a20, 0x33506a][seed % 3], x = -0.9, y = 1.15, w = 1.15, h = 1.3; // prettier-ignore
  g.ink('teak', TIMBER, { age: 0.4 }).box(x, y - 0.08, 0.05, w + 0.24, 0.08, 0.16).box(x, y + h, 0.05, w + 0.24, 0.1, 0.12); // prettier-ignore
  for (const s of [1, -1]) g.box(x + s * (w / 2 + 0.05), y, 0.04, 0.1, h, 0.1);
  g.solid(false).ink('room', 0x2a1c14).box(x, y, 0.004, w, h, 0.02);
  for (const s of [1, -1])
    g.at(x + (s * w) / 2, y + 0.03, 0.09, -s * (seed % 2 ? 24 : 9), 1, (g) => {
      const c = (-s * w) / 4;
      g.ink('teak', C, { age: 0.55 }).box(c, 0, 0, w / 2 - 0.02, h - 0.06, 0.035);
      if (g.fine) for (let k = 0; k < 9; k++) g.box(c, 0.12 + k * 0.125, 0.025, w / 2 - 0.14, 0.05, 0.03, { no: 'X' }); // slats // prettier-ignore
    });
  g.ink('pantile', 0x565a5b, { age: 0.6 }).quad([x - 0.95, y + h + 0.2, 0.62], [x + 0.95, y + h + 0.2, 0.62], [x + 0.95, y + h + 0.55, 0], [x - 0.95, y + h + 0.55, 0]); // prettier-ignore
  g.ink('teak', TIMBER, { age: 0.4 }).box(x, y + h + 0.13, 0.31, 1.86, 0.05, 0.6, { under: true });
  for (const s of [1, -1]) g.beam([x + s * 0.75, y + h - 0.2, 0.03], [x + s * 0.75, y + h + 0.14, 0.5], 0.05, 0.05);
  if (H > 5) {
    const Y = 4.35, R = 0.62; // prettier-ignore
    g.ink('room', 0x2a1c14).push().move(0, Y, 0.006).tilt(90).round([[R, 0], [0, 0.004]], g.fine ? 24 : 10).pop(); // prettier-ignore
    g.ink('granite', 0x9a948a, { age: 0.4 }).tube(Array.from({ length: 25 }, (_, i) => [R * cos((i * PI) / 12), Y + R * sin((i * PI) / 12), 0.04, 0.06]), g.fine ? 6 : 3); // prettier-ignore
    g.ink('teak', 0x6a3a26, { age: 0.4 });
    for (const t of [-0.36, -0.12, 0.12, 0.36]) { const e = Math.sqrt(R * R - t * t); g.box(t, Y - e, 0.04, 0.04, 2 * e, 0.04, { no: 'yY' }).box(0, Y + t - 0.02, 0.045, 2 * e, 0.04, 0.04, { no: 'xX' }); } // prettier-ignore
  }
  return g.solid(true).at(1.75, 0, 0, 0, 1, (g) => firewood(g, 1.9, 1.15 + 0.15 * (seed % 3), seed));
}
/** a quilt hung over a rail to air: patches in rows with a border, a little of it on the far side */
function quilt(g, w, h, seed) {
  const C = [[0x2a3a66, 0xd8d0bc, 0x9a3440], [0x7a2838, 0xe0c070, 0x2f5a50], [0x3a5a48, 0xe4dccb, 0xc8703a]][seed % 3], n = 6, m = 4; // prettier-ignore
  const at = (i, j) => [((i / n - 0.5) * w * (1 - 0.03 * j)), -((j / m) * h) + 0.02 * sin(i * 1.9) * (j / m), 0.05 + 0.03 * sin(i * 1.35 + j * 0.5) * (j / m)]; // prettier-ignore
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) g.ink('cloth', i === 0 || i === n - 1 || j === m - 1 ? C[0] : C[1 + ((i + j) % 2)], { age: 0.25 }).quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)); // prettier-ignore
  return g.ink('cloth', C[0], { age: 0.25 }).box(0, -0.02, 0, w, 0.05, 0.11).box(0, -h * 0.55, -0.05, w * 0.98, h * 0.55, 0.02); // prettier-ignore
}
export function house(P, g, { w, trade, sign, seed, tall = 0, lime = false, low = false, bare }) {
  const H1 = 3.15, H = low ? 3.5 : 5.9 + tall, rise = 1.9, W = w - 0.22; // prettier-ignore
  g.ink('granite', 0x8f897e, { age: 0.6 }).box(0, -3, -D / 2 + 1.0, w, 3 + F, D + 2.2);
  firewall(g, w / 2 - 0.11, H, rise, 1);
  firewall(g, -w / 2 + 0.11, H, rise, -1);
  g.ink('wash', LIME, { age: 0.6 }).box(0, 0, -D + 0.1, W, H, 0.2);
  if (bare) g.at((bare * w) / 2, 0, -3.6, bare * 90, 1, (g) => flank(g, H, seed));
  // ---- the ground floor ----
  g.ink('teak', TIMBER, { age: 0.4 });
  for (const s of [1, -1]) g.box(s * (W / 2 - 0.12), F, 0, 0.24, H - F, 0.24);
  g.box(0, F + 2.55, 0, W, 0.28, 0.2, { under: true });
  g.box(0, H1 - 0.12, -D / 2, W, 0.16, D - 0.2, { under: true }); // the floor above
  const open = !!trade, o = W * 0.74; // prettier-ignore
  g.ink('teak', 0x5e2a1c, { age: 0.45 });
  if (open) {
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) g.at(s * (o / 2 + 0.1 + i * 0.13), F, 0.06 + i * 0.05, s * (72 - i * 6), 1, (g) => g.box(0, 0, 0, 0.5, 2.55, 0.045)); // prettier-ignore
    g.ink('plain', 0x8f8474, { age: 0.6 }).box(0, F - 0.02, -2.4, W, 0.03, 4.6);
    g.ink('wash', 0xd8cdb4, { age: 0.5 }).box(0, F, -4.45, W, H1 - F - 0.1, 0.12); // the back of the shop
    if (g.fine)
      g.at(0, F, 0, 0, 1, (g) => {
        if (trade === 'tea') tasting(g, W, seed);
        else if (trade === 'dry') dry(g, W, seed);
        else if (trade === 'cloth') cloth(g, W, seed);
        else for (const x of [-1.6, 1.4]) g.at(x, 0, -2.4, 0, 1, (g) => g.ink('teak', 0x6a4328, { age: 0.35, q: 1 }).box(0, 0.7, 0, 1.3, 0.05, 0.75, { under: true }).both((g) => g.box(0.55, 0, 0, 0.07, 0.7, 0.6)).box(0, 0, 0.75, 1.3, 0.42, 0.26).box(0, 0, -0.75, 1.3, 0.42, 0.26)); // prettier-ignore
        g.solid(false).ink('lamp', 0xffd090, { p: 0.6 }).ball(0, 2.35, -1.9, 0.08, 0.09, 0.08, 8).solid(true);
      });
  } else {
    // boards set into a groove, one beside the other, and a door
    const n = floor(W / 0.34);
    for (let i = 0; i < n; i++) g.box(-W / 2 + 0.24 + ((W - 0.48) * (i + 0.5)) / n, F, 0, ((W - 0.48) / n) * 0.96, 2.55, 0.06 + 0.02 * (i % 2)); // prettier-ignore
    if (g.fine) g.ink('teak', 0x3a2016, { age: 0.4 }).box(-0.9, F + 0.9, 0.06, 1.6, 0.09, 0.05).box(0.9, F + 1.9, 0.06, 1.4, 0.09, 0.05).ink('bronze').both((g) => g.at(0.2, F + 1.2, 0.07, 0, 1, (g) => g.push().tilt(90).round([[0.06, 0], [0.06, 0.02], [0, 0.03]], 10).pop())); // prettier-ignore
  }
  // red lines for the new year on both sides, and what is sold here over the door
  g.solid(false);
  for (const s of [1, -1]) g.ink('cloth', 0xb8241a, { age: 0.3 }).box(s * (W / 2 - 0.12), F + 0.75, 0.128, 0.19, 1.55, 0.015);
  g.solid(true);
  // ---- the gallery ----
  for (const s of [1, -1]) {
    g.ink('granite', 0x9a948a).box(s * (W / 2 - 0.15), F, 1.75, 0.32, 0.16, 0.32);
    g.ink('lacquer', 0x6e2418, { age: 0.45 }).at(s * (W / 2 - 0.15), 0, 1.75, 0, 1, (g) => g.round([[0.1, F + 0.16], [0.095, 2.75]], g.fine ? 10 : 5)); // prettier-ignore
    g.ink('teak', TIMBER, { age: 0.4 }).beam([s * (W / 2 - 0.15), 2.95, 0], [s * (W / 2 - 0.15), 2.7, 1.9], 0.11, 0.18);
  }
  g.ink('teak', TIMBER, { age: 0.4 }).box(0, 2.6, 1.75, W, 0.2, 0.14, { under: true });
  if (sign) P.sign(g.push().move(0, 2.62, 2.42).tilt(5), sign, min(3.6, W * 0.62), 0.62, { back: seed % 2 ? 0x2a1610 : 0x6e1a14, ink: 0xe8c070, night: 0.25 }), g.pop(); // prettier-ignore
  const skirt = (u, v) => [(u - 0.5) * (w - 0.1), 2.78 + 0.85 * v + 0.05 * abs(2 * u - 1) ** 4 * (1 - v), 2.35 - 2.3 * v];
  g.ink('pantile', 0x5b5f60, { age: 0.6, q: 8 / 255 }).sheet(skirt, g.fine ? 6 : 1, g.fine ? 3 : 1, { U: (u, v) => [u * w, v * 2.45], thick: 0.11 }); // prettier-ignore
  if (g.fine) { g.ink('teak', TIMBER, { age: 0.4 }).solid(false); for (let x = -W / 2 + 0.3; x < W / 2; x += 0.55) g.beam([x, 2.66, 2.28], [x, 3.4, 0.05], 0.06, 0.08); g.solid(true); } // prettier-ignore
  // ---- the upper floor ----
  if (!low) {
    const y = H1 + 0.45, h = H - y - 0.25; // prettier-ignore
    if (lime) g.ink('wash', LIME, { age: 0.5 });
    else g.ink('teak', 0x6a3a26, { age: 0.5 });
    const n = 3, b = (W - 0.4) / n; // prettier-ignore
    g.box(0, H1, 0, W - 0.3, y + 0.55 - H1, 0.14).box(0, y + h - 0.25, 0, W - 0.3, H - (y + h - 0.25), 0.14);
    for (let i = 0; i <= n; i++) g.box(-W / 2 + 0.2 + i * b, y + 0.55, 0, i % n ? 0.4 : 0.24, h - 0.8, 0.14);
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + 0.2 + (i + 0.5) * b, lit = (seed * 5 + i * 3) % 7 < 3; // prettier-ignore
      g.solid(false).ink(lit ? 'lamp' : 'room', lit ? 0xffb060 : 0x2a1c14, { p: 0.12 }).quad([x - b / 2, y + 0.5, -0.12], [x + b / 2, y + 0.5, -0.12], [x + b / 2, y + h - 0.2, -0.12], [x - b / 2, y + h - 0.2, -0.12]); // prettier-ignore
      g.solid(true).push().move(x, 0, 0).turn(-90);
      lattice(g, 0.03, y + 0.55, 0, b - 0.36, h - 0.8);
      g.pop();
    }
    // a rail to dry quilts on
    if (g.fine && seed % 3 === 0) g.ink('bamboo', 0xa88e54).beam([-W / 2 + 0.4, y + 0.5, 0.42], [W / 2 - 0.4, y + 0.5, 0.42], 0.05, 0.05).solid(false).at(-0.4, y + 0.55, 0.42, 0, 1, (g) => quilt(g, 1.5, 0.95, seed)).solid(true); // prettier-ignore
  }
  // ---- the roof ----
  g.push()
    .move(0, 0, -D / 2 + 0.1)
    .turn(90);
  grey(g, D - 0.2, W, H, rise, { over: 0.75, ends: 0, gables: false });
  g.pop();
  // ---- the stove before the door ----
  if (g.fine && /noodles|dough|buns/.test(trade || '')) g.at(0, F, 1.45, 0, 1, (g) => kitchen(g, trade));
  return g;
}
/** the gate at the end of the street: three ways through, red posts, grey roofs; it looks at +z, the street is 10 m wide */
export function gate(P, g) {
  const X = [1.95, 4.7]; // prettier-ignore
  const roof = (x, y, w) => g.at(x, 0, 0, 90, 1, (g) => grey(g, 1.5, w, y, 0.75, { over: 0.55, ends: 0.5, gables: false })); // prettier-ignore
  for (const s of [1, -1])
    for (const [i, x] of X.entries()) {
      g.ink('granite', 0x9a948a, { age: 0.4 })
        .box(s * x, 0, 0, 0.72, 0.8, 1.1)
        .box(s * x, 0.8, 0, 0.56, 0.12, 0.8);
      g.ink('lacquer', 0x8a2218, { age: 0.35 }).at(s * x, 0, 0, 0, 1, (g) => g.round([[0.2, 0.9], [0.185, i ? 4.0 : 5.3]], g.fine ? 14 : 6)); // prettier-ignore
    }
  const beam = (a, b, y, h) => g.ink('teak', 0x24483c, { age: 0.35 }).box((a + b) / 2, y, 0, b - a, h, 0.26, { under: true }).ink('gilt', 0xd8a848).box((a + b) / 2, y + h * 0.42, 0, (b - a) * 0.96, h * 0.12, 0.28); // prettier-ignore
  beam(-2.2, 2.2, 3.55, 0.32);
  beam(-2.2, 2.2, 4.85, 0.36);
  for (const s of [1, -1]) beam(min(s * 1.95, s * 4.95), max(s * 1.95, s * 4.95), 3.3, 0.36);
  for (const t of [0, 180]) { P.sign(g.push().turn(t).move(0, 3.92, 0.06), ['ตลาดเช้าดอยแม่สลอง', 'MAE SALONG MORNING MARKET'], 3.7, 0.88, { back: 0x6e1a14, ink: 0xf0c870, night: 0.4 }); g.pop(); } // prettier-ignore
  // brackets under the roofs
  g.ink('teak', 0x8a2a1c, { age: 0.3 }).solid(false);
  const rows = (a, b, y) => { for (let x = a; x <= b + 0.01; x += (b - a) / (g.fine ? 6 : 2)) for (const [d, h] of [[0.5, 0], [0.8, 0.13], [1.1, 0.26]]) g.box(x, y + h, 0, 0.16, 0.12, d); }; // prettier-ignore
  rows(-1.9, 1.9, 5.22);
  for (const s of [1, -1]) rows(min(s * 2.4, s * 4.7), max(s * 2.4, s * 4.7), 3.67);
  g.solid(true);
  roof(0, 5.62, 4.6);
  for (const s of [1, -1]) roof(s * 3.65, 4.06, 2.6);
  return g;
}
