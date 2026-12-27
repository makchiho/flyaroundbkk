// Houses of Bangla Road: open bars, stages, kitchens and shops below; terraces, hoardings and hotel windows above. Fronts are made up.
import { neon } from './things.js';
const { round, max, min, floor, sin, PI } = Math;
const any = (n, k) => { const x = sin(n * 91.7 + k * 47.3) * 43758.5453; return x - floor(x); }; // prettier-ignore
// a colour as the sides of a house have it: thinned and grey
const pale = (c) => [16, 8, 0].reduce((o, k) => o | (round(((c >> k) & 255) * 0.22 + 150) << k), 0);
const WARES = [0x9a3a2a, 0x2a5a6a, 0xc0a878, 0x3a5a3a, 0x8a5a7a, 0xd8d0bc, 0x2a2a3a, 0xb8803a]; // prettier-ignore
const LIQUID = [0xd84a2a, 0xe8b030, 0x3aa86a, 0x3a7ad8, 0xf0e8d0, 0xb03a8a];
function stool(g, colour) {
  g.ink('steel', 0x4a4a4e).round([[0.17, 0], [0.17, 0.03], [0.03, 0.05], [0.03, 0.72]], g.sides(9, 5)).ink('cloth', colour).round([[0.16, 0.72], [0.18, 0.76], [0.16, 0.8], [0, 0.8]], g.sides(9, 5)); // prettier-ignore
}
function high(g, colour) {
  g.ink('steel', 0x3a3a3e).round([[0.24, 0], [0.24, 0.03], [0.035, 0.06], [0.035, 1.02]], g.sides(9, 5)).ink('teak', 0x6a4028).round([[0.34, 1.02], [0.36, 1.05], [0, 1.06]], g.sides(12, 6)); // prettier-ignore
  for (const [x, z] of [[0.6, 0.1], [-0.55, 0.25], [0, -0.62]]) g.at(x, 0, z, 0, 1, (g) => stool(g, colour)); // prettier-ignore
}
// a wall of bottles, a warm light behind them
function bottles(g, w, seed) {
  g.ink('teak', 0x3a241a).box(0, 0, -0.18, w, 2.9, 0.12);
  for (let r = 0; r < 4; r++) {
    g.ink('lamp', 0x9a5420, { glow: 0.1 }).quad([-w / 2 + 0.05, 1.0 + r * 0.45, -0.115], [w / 2 - 0.05, 1.0 + r * 0.45, -0.115], [w / 2 - 0.05, 1.36 + r * 0.45, -0.115], [-w / 2 + 0.05, 1.36 + r * 0.45, -0.115]); // prettier-ignore
    g.ink('teak', 0x5a3a26).box(0, 0.95 + r * 0.45, 0, w, 0.04, 0.26, { under: true });
    const n = round(w / (g.close ? 0.18 : 0.3));
    for (let i = 0; i < n; i++) {
      const q = any(seed + i, r), h = 0.17 + 0.05 * any(i, seed), e = 0.034 + 0.01 * any(r, i); // prettier-ignore
      if (q > 0.88) continue; // a gap
      g.at((i + 0.5 + 0.3 * (any(i, r) - 0.5)) * (w / n) - w / 2, 0.99 + r * 0.45, 0.03 * (any(r + 3, i) - 0.5), 0, 1, (g) => {
        g.ink('glaze', [0x7a3412, 0x1e4a2a, 0xa8741c, 0x2a4a6a, 0xc8c4b0, 0x40180e, 0x5a2a4a][floor(q * 7.9)], { glow: 0.35 });
        g.close ? g.round([[e, 0], [e, h * 0.95], [0.014, h * 1.28], [0.014, h * 1.6]], 6).ink('plain', 0xe8dcc0).quad([-e * 0.6, h * 0.25, e + 0.001], [e * 0.6, h * 0.25, e + 0.001], [e * 0.6, h * 0.75, e + 0.001], [-e * 0.6, h * 0.75, e + 0.001], { E: false }) : g.box(0, 0, 0, e * 1.8, h * 1.35, e * 1.8, { no: 'yz' }); // prettier-ignore
      });
    }
  }
}
// lamps on cables, posters, a fan: what hangs in every room
function hung(g, w, d, h, s) {
  const n = max(2, round(w / 2.6)), warm = [0xffc070, 0xffa850, 0xffd8a0][s % 3]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w * 0.86, y = h - 0.95; // prettier-ignore
    g.ink('metal', 0x1c1c1e).box(x, y + 0.2, -d * 0.45, 0.012, 0.7, 0.012, { no: 'yY' }); // prettier-ignore
    g.at(x, y, -d * 0.45, 0, 1, (g) => g.ink('metal', [0x7a2a22, 0x24404a, 0x3a3a30][s % 3]).round([[0.21, 0], [0.16, 0.14], [0.03, 0.22]], g.sides(12, 6)).ink('lamp', warm, { glow: 0.6 }).ball(0, 0.03, 0, 0.07, 0.07, 0.07, 7)); // prettier-ignore
  }
  // posters and framed pictures on the side walls, a little crooked
  g.both((g, k) => { for (let i = 0; i < 4; i++) { const q = any(s + k * 9, i); if (q < 0.2) continue; g.push().move(w / 2 - 0.02, h * 0.42 + 0.25 * q, (-(i + 0.7) * d) / 4.6).turn(-90).roll(5 * (q - 0.6)); g.ink('teak', 0x2a1a12).box(0, 0, 0, 0.66, 0.9, 0.03, { under: true, no: 'z' }).ink('paint', [0xb8402c, 0x2a6a78, 0xc8922c, 0x4a3a6a, 0x3a6a40][floor(q * 4.99)], { glow: 0.7, age: 0.4 }).box(0, 0.05, 0.02, 0.56, 0.8, 0.02, { no: 'z' }).ink('paint', 0xe8d8b0, { glow: 0.7 }).plate([[-0.16, 0.42], [0, 0.26], [0.16, 0.42], [0, 0.62]], 0.045, 0); g.pop(); } }); // prettier-ignore
}
// the room behind an open front w wide, d deep and h high
function room(g, U, w, d, h) {
  const { seed: s, colour, glow } = U;
  g.ink('tiles', [0x4a4440, 0x8a5a40, 0x6a6e70][s % 3], { age: 0.3 }).flat([[-w / 2, -d], [w / 2, -d], [w / 2, 0], [-w / 2, 0]], 0.02); // prettier-ignore
  g.ink('paint', [0x6a4438, 0x3a5a5c, 0x8a5a3a, 0x5a4866][s % 4], { glow: 0.8, age: 0.4 }).quad([-w / 2, 0, -d], [w / 2, 0, -d], [w / 2, h, -d], [-w / 2, h, -d], { ao: 0.7 }); // prettier-ignore
  g.quad([-w / 2, 0, 0], [-w / 2, 0, -d], [-w / 2, h, -d], [-w / 2, h, 0], { ao: 0.7 }).quad([w / 2, 0, -d], [w / 2, 0, 0], [w / 2, h, 0], [w / 2, h, -d], { ao: 0.7 }); // prettier-ignore
  g.ink('teak', 0x2c2220).quad([-w / 2, h, 0], [-w / 2, h, -d], [w / 2, h, -d], [w / 2, h, 0], { ao: 0.6 });
  g.solid(false);
  for (let i = 1; i < 4; i++) g.ink('teak', 0x4a3024).box(0, h - 0.24, (-i * d) / 4, w, 0.2, 0.14, { no: 'xXY', under: true });
  g.solid(true);
  g.solid(false), hung(g, w, d, h, s), g.solid(true); // prettier-ignore
  if (U.kind === 'bar') {
    // a long counter with stools round it, bottles behind, a pool table
    g.at(0, 0, -d + 0.35, 0, 1, (g) => bottles(g, w * 0.8, s));
    const c = min(w * 0.62, 6);
    g.ink('teak', 0x6a3e26, { age: 0.2 }).box(-w * 0.1, 0, -d * 0.52, c, 1.02, 0.5).ink('granite', 0x2c2c30).box(-w * 0.1, 1.02, -d * 0.52, c + 0.2, 0.06, 0.8, { under: true }); // prettier-ignore
    g.solid(false)
      .ink('neon', glow)
      .box(-w * 0.1, 0.9, -d * 0.52 + 0.27, c, 0.04, 0.03);
    for (let i = 0; i < c / 0.75; i++)
      g.at(-w * 0.1 - c / 2 + 0.4 + i * 0.75, 0, -d * 0.52 + 0.85, 0, 1, (g) => stool(g, colour));
    g.solid(true).at(w * 0.24, 0, -d * 0.24, 90 * (s % 2), 1, (g) => high(g, colour));
    g.at(-w * 0.28, 0, -d * 0.22, 40, 1, (g) => high(g, colour));
  } else if (U.kind === 'stage') {
    const b = w * 0.7;
    g.ink('teak', 0x2c241f)
      .box(0, 0, -d + 1.5, b, 0.6, 3)
      .ink('neon', glow)
      .box(0, 0.5, -d + 3.02, b, 0.05, 0.03);
    // drums, amplifiers, stands, a row of coloured lamps
    g.at(0, 0.6, -d + 1.1, 0, 1, (g) => {
      const drum = (x, y, z, r, h, t = 0) => g.push().move(x, y, z).tilt(t).ink('glaze', 0xb0242c).round([[r, 0], [r, h]], g.sides(14, 7)).ink('plain', 0xf0ece0).round([[r, h], [0, h]], g.sides(14, 7)).pop(); // prettier-ignore
      drum(0, 0.32, 0.45, 0.32, 0.34, 90), drum(-0.45, 0.55, 0.2, 0.18, 0.18), drum(0.42, 0.45, 0.1, 0.2, 0.32), drum(-0.18, 0.72, 0.3, 0.14, 0.16, 12), drum(0.18, 0.72, 0.3, 0.14, 0.16, 12); // prettier-ignore
      g.ink('gold').at(-0.62, 1.05, 0.35, 0, 1, (g) => g.round([[0.24, 0], [0, 0.05]], 10)).at(0.6, 1.1, 0.35, 0, 1, (g) => g.round([[0.26, 0], [0, 0.05]], 10)); // prettier-ignore
      g.ink('steel').box(-0.62, 0, 0.35, 0.03, 1.05, 0.03).box(0.6, 0, 0.35, 0.03, 1.1, 0.03);
    });
    g.both((g) => {
      g.ink('plain', 0x1c1c20).box(b / 2 - 0.4, 0.6, -d + 0.9, 0.7, 1.5, 0.6).ink('metal', 0x3a3a40).at(b / 2 - 0.4, 1.0, -d + 1.21, 0, 1, (g) => g.push().tilt(90).round([[0.26, 0], [0.1, 0.03], [0, 0.0]].reverse(), 12).pop()); // prettier-ignore
      g.ink('steel')
        .box(b * 0.2, 0.6, -d + 2.4, 0.03, 1.5, 0.03)
        .ink('plain', 0x222226)
        .ball(b * 0.2, 2.14, -d + 2.4, 0.05);
    });
    for (let i = 0; i < 6; i++) g.ink('lamp', LIQUID[i % 6]).push().move((i / 5 - 0.5) * b, h - 0.5, -d + 3).round([[0.05, 0.25], [0.13, 0], [0, 0.04]].reverse(), 8).pop(); // prettier-ignore
    for (const [x, z] of [[-w * 0.28, -d * 0.3], [w * 0.05, -d * 0.42], [w * 0.3, -d * 0.24]]) g.at(x, 0, z, x * 30, 1, (g) => high(g, colour)); // prettier-ignore
  } else if (U.kind === 'food') {
    // the catch on ice, tables behind
    g.at(0, 0, -0.9, 0, 1, (g) => {
      const c = w * 0.72;
      g.ink('steel', 0xb8bcc0).box(0, 0, 0, c, 0.75, 1.0).ink('plain', 0xe8f0f4).quad([-c / 2, 0.76, 0.5], [c / 2, 0.76, 0.5], [c / 2, 1.05, -0.5], [-c / 2, 1.05, -0.5]); // prettier-ignore
      const n = round(c / 0.34);
      for (let i = 0; i < n; i++) for (const r of [0.22, -0.2]) { const x = (i + 0.5) * (c / n) - c / 2, t = floor(any(s + i, r * 9) * 4); t < 2 ? g.ink('plain', [0xd85a3a, 0x8a9aa4][t]).ball(x, 0.95 - r * 0.29, r, 0.06, 0.05, 0.19, 6) : t === 2 ? g.ink('plain', 0xc84a28).ball(x, 0.95 - r * 0.29, r, 0.12, 0.06, 0.09, 6) : g.ink('leaf', 0x5a8a34).ball(x, 0.95 - r * 0.29, r, 0.11, 0.06, 0.11, 5); } // prettier-ignore
    });
    for (let i = 0; i < 4; i++) g.at((i % 2 ? 1 : -1) * w * 0.24, 0, -d * (0.48 + 0.26 * (i >> 1)), 0, 1, (g) => { g.ink('teak', 0x8a5a34).box(0, 0.7, 0, 1.3, 0.05, 0.8, { under: true }).both((g) => g.box(0.58, 0, 0, 0.06, 0.7, 0.7)); for (const [x, z] of [[-0.35, 0.65], [0.35, 0.65], [-0.35, -0.65], [0.35, -0.65]]) g.ink('plain', [0xc83a2a, 0x2a6a9a][s % 2]).box(x, 0, z, 0.32, 0.45, 0.32); }); // prettier-ignore
  } else {
    // a shop: shelves at both sides with folded and stacked wares, a counter
    g.both((g, k) => {
      for (let r = 0; r < 4; r++) {
        g.ink('teak', 0x6a4e38, { age: 0.3 }).box(w / 2 - 0.25, 0.35 + r * 0.55, -d / 2, 0.45, 0.04, d - 1, { under: true });
        const n = round(d / 0.42);
        for (let i = 0; i < n; i++) {
          const q = any(i + r * 7, s + k), z = -0.7 - (i * (d - 1.2)) / n, y = 0.39 + r * 0.55, c = WARES[floor(any((i >> 1) + r * 5, s + k) * WARES.length)]; // prettier-ignore
          if (q < 0.12) continue;
          if (q > 0.7) g.ink('glaze', c).at(w / 2 - 0.27, y, z, 0, 1, (g) => g.round([[0.07, 0], [0.13, 0.1], [0.11, 0.22], [0.05, 0.28], [0.06, 0.32]], g.sides(9, 5))); // prettier-ignore
          else for (let m = 0; m < (g.close ? 1 + floor(q * 4) : 1); m++) g.ink('cloth', WARES[(floor(q * 40) + m) % WARES.length], { age: 0.2 }).box(w / 2 - 0.27 + 0.02 * any(m, i), y + m * 0.082, z, 0.32, g.close ? 0.074 : 0.22, 0.3, { no: 'y' }); // prettier-ignore
        }
      }
    });
    g.ink('teak', 0x7a5236).box(0, 0, -d * 0.6, min(2.4, w * 0.4), 1, 0.7);
  }
}
/** A house. U: { w, d, floors, kind: 'bar' | 'stage' | 'food' | 'shop', up: 'terrace' | 'hoarding' | 'windows' | 'glass' | 'fins', top: 'plain' | 'thatch' | 'frame', colour, wall, glow, neon, sign(g, w, h), seed, back } */
export function venue(g, U) {
  const { w, d, seed: s, colour, wall, glow } = U, h1 = U.h1 ?? 4.1, hs = 3.3, H = h1 + U.floors * hs, W = w - 0.7, t = 0.35, open = min(d - 1, U.kind === 'shop' ? 6 : 9.5); // prettier-ignore
  const skin = (o) => g.ink('paint', wall, { age: 0.3, glow: 0.35, ...o });
  // the body: sides and back in plain wash that has seen rain, a flat roof with tanks and machines
  const B = min(d, 26), z0 = g.fine ? open : 0.02; // prettier-ignore
  const plain = () => g.ink('wash', pale(wall), { age: 0.5, glow: 0.05 });
  plain().box(0, 0, -(B + z0) / 2, w, H, B - z0, { no: 'yY' });
  g.ink('concrete', 0x9a948a, { age: 0.6 }).flat([[-w / 2, -B], [w / 2, -B], [w / 2, 0], [-w / 2, 0]], H + 0.02); // prettier-ignore
  if (d > B + 4) {
    plain().box(0, 0, -(d + B) / 2, w - 0.6, H * 0.8, d - B, { no: 'yY' });
    const e = H * 0.8, x = w / 2; // prettier-ignore
    g.ink('iron', [0x9aa0a0, 0x8a4a3a, 0x5a7a6a][s % 3], { age: 0.6, p: 1 }).quad([-x, e, -B], [0, e + 1.3, -B], [0, e + 1.3, -d - 0.4], [-x, e, -d - 0.4]).quad([0, e + 1.3, -B], [x, e, -B], [x, e, -d - 0.4], [0, e + 1.3, -d - 0.4]); // prettier-ignore
    plain().tri([x - 0.3, e, -d], [0.3 - x, e, -d], [0, e + 1.25, -d]);
  }
  if (g.fine) {
    const y = H + 0.02;
    for (let i = 0; i < 1 + (s % 2); i++) g.at(w * 0.2 - i * 1.5, y, -B + 3.4, 0, 1, (g) => g.ink('steel', 0x6a6e70).box(0, 0, 0, 1.2, 0.7, 1.2).ink('glaze', [0x3a6a9a, 0xb8bcb8][s % 2], { age: 0.3 }).round([[0.55, 0.7], [0.58, 1.0], [0.58, 1.9], [0.3, 2.15], [0.2, 2.25], [0, 2.25]], 12)); // prettier-ignore
    for (let i = 0; i < 3; i++)
      g.ink('metal', 0xc8c6bc, { age: 0.4 }).box(-w * 0.3 + i * 1.3, y, -B + 1.6 + (i % 2) * 2, 0.95, 0.75, 0.5);
    plain()
      .box(-w * 0.22, y, -B * 0.45, 2.6, 2.3, 3.2)
      .ink('teak', 0x5a4a40)
      .box(-w * 0.22, y, -B * 0.45 + 1.61, 0.9, 1.95, 0.04, { no: 'z' });
    // windows at the back and pipes
    for (let f = 0; f <= U.floors; f++) for (const x of [-0.26, 0.24]) g.at(x * w, f * hs + 1.4, -(d > B + 4 ? d : B), 180, 1, (g) => (f * hs + 3 < (d > B + 4 ? H * 0.8 : H) ? g.ink('glass', 0x4a5a60, { p: 0.6, seed: any(s, f + x) }).box(0, 0, 0, 1.2, 1.2, 0.04, { no: 'z' }).ink('paint', 0xe0dcd0).box(0, -0.1, 0, 1.4, 0.1, 0.2, { no: 'z', under: true }) : g)); // prettier-ignore
  }
  if (!g.fine) {
    g.ink('room', 0x5a3a2a, { seed: s * 0.13 }).quad(
      [-W / 2, 0.1, 0],
      [W / 2, 0.1, 0],
      [W / 2, h1 - 0.7, 0],
      [-W / 2, h1 - 0.7, 0],
    );
    for (let f = 0; f < U.floors; f++) g.ink(U.up === 'windows' ? 'glass' : 'room', U.up === 'windows' ? 0x5a7078 : 0x4a3a34, { p: 0.7, seed: (s * 0.31 + f * 0.2) % 1 }).quad([-W / 2 + 0.4, h1 + f * hs + 0.8, 0.02], [W / 2 - 0.4, h1 + f * hs + 0.8, 0.02], [W / 2 - 0.4, h1 + f * hs + 2.6, 0.02], [-W / 2 + 0.4, h1 + f * hs + 2.6, 0.02]); // prettier-ignore
    g.ink('neon', glow, { q: (s % 3) * 0.3 }).box(0, h1 - 0.62, 0.5, w * 0.92, 0.1, 0.1, { no: 'yY' });
    if (U.neon) g.at(U.nx ?? 0, h1 + hs * 0.55, 0.3, 0, 1, (g) => neon(g, U.neon, 2.1));
  } else {
    // side walls and ceiling over the open room, front pillars
    skin().quad([-w / 2, h1 - 0.35, 0], [w / 2, h1 - 0.35, 0], [w / 2, H, 0], [-w / 2, H, 0]);
    plain().box(0, h1 - 0.35, -open / 2, w, H - h1 + 0.35, open, { under: true, no: 'zZY' });
    g.both((g) => g.quad([w / 2, 0, 0], [w / 2, 0, -open], [w / 2, h1, -open], [w / 2, h1, 0]));
    skin().both((g) => g.box(w / 2 - 0.2, 0, -0.2, 0.4, h1, 0.4, { no: 'yY' }));
    g.push().move(0, 0.12, -0.1), room(g, U, W, open - 0.2, h1 - 0.5), g.pop(); // prettier-ignore
    g.ink('granite', 0x7a746c, { age: 0.3 }).box(0, 0, 0.05, w - 0.05, 0.14, 0.5);
    if (w > 9) { const n = round(w / 5); for (let i = 1; i < n; i++) g.ink('steel', 0x3a3c40).box((i / n - 0.5) * w, 0.1, -0.15, 0.2, h1 - 0.4, 0.2, { no: 'yY' }); } // prettier-ignore
    if (U.kind === 'shop')
      // a window to each side: a frame, a low stand, clothes on busts or shells, hats and kites
      g.both((g, k) => {
        const x = W * 0.33, b = W * 0.3, t = h1 - 1.1; // prettier-ignore
        g.solid(true).ink('teak', 0x3a2a20, { age: 0.4 }).box(x, 0.12, -0.4, b, 0.42, 0.7, { under: true });
        g.box(x, 0.12 + t, -0.1, b, 0.07, 0.07, { under: true }).box(x - b / 2, 0.12, -0.1, 0.06, t, 0.06, { no: 'yY' }).box(x + b / 2, 0.12, -0.1, 0.06, t, 0.06, { no: 'yY' }); // prettier-ignore
        g.solid(false);
        const n = max(2, round(b / 0.62));
        for (let i = 0; i < n; i++) {
          const c = WARES[floor(any(s + i, k + 5) * WARES.length)];
          g.at(x - b / 2 + ((i + 0.5) * b) / n, 0.54, -0.42, 40 * (any(i, s) - 0.5), 1, (g) => {
            g.ink('metal', 0x2a2a2a).box(0, 0, 0, 0.03, 0.62, 0.03, { no: 'yY' });
            g.ink('cloth', c, { age: 0.2, glow: 0.7 }).round([[0.2, 0.42], [0.17, 0.68], [0.14, 0.84], [0.19, 1.05], [0.2, 1.2], [0.07, 1.28], [0.05, 1.36], [0, 1.37]], g.sides(10, 6)); // prettier-ignore
          });
        }
        g.ink('lamp', 0xffd9a0, { glow: 0.6 }).box(x, 0.05 + t, -0.28, b * 0.8, 0.03, 0.05, { under: true });
        g.solid(true);
      });
    // the awning or fascia with a tube of light along its edge
    g.solid(false)
      .ink('neon', glow, { q: (s % 3) * 0.3 })
      .box(0, h1 - 0.72, 0.92, w * 0.94, 0.06, 0.05, { under: true });
    if (s % 3 === 1)
      g.ink('cloth', colour, { p: 0.1 }).quad([-w * 0.47, h1 - 0.66, 0.95], [w * 0.47, h1 - 0.66, 0.95], [w * 0.47, h1 - 0.2, 0], [-w * 0.47, h1 - 0.2, 0]).quad([w * 0.47, h1 - 0.67, 0.94], [-w * 0.47, h1 - 0.67, 0.94], [-w * 0.47, h1 - 0.21, 0], [w * 0.47, h1 - 0.21, 0]); // prettier-ignore
    else skin().box(0, h1 - 0.66, 0.45, w * 0.96, 0.5, 0.9, { under: true, no: 'z' });
    g.solid(true);
    for (let f = 0; f < U.floors; f++) g.push().move(0, h1 + f * hs, 0), upper(g, U, f, w, hs, skin), g.pop(); // prettier-ignore
    if (U.neon) g.at(U.nx ?? 0, h1 + hs * 0.6, 0.18, 0, 1, (g) => neon(g, U.neon, 2.3, (s % 4) * 0.25));
  }
  // the crown
  g.push().move(0, H, 0);
  if (U.top === 'thatch') {
    g.ink('thatch', undefined, { age: 0.3 });
    const D = min(d, 9), y0 = 2.3; // prettier-ignore
    if (g.fine) for (const x of [-1, 0, 1]) for (const z of [-0.4, -D + 0.5]) g.ink('bamboo').tube([[x * (w / 2 - 0.4), 0, z, 0.08], [x * (w / 2 - 0.4), y0 + 0.2, z, 0.07]], 7).ink('thatch', undefined, { age: 0.3 }); // prettier-ignore
    const a = [-w / 2 - 0.5, y0, 0.7], b = [w / 2 + 0.5, y0, 0.7], c = [w / 2 + 0.5, y0, -D - 0.4], e = [-w / 2 - 0.5, y0, -D - 0.4], p = [-w * 0.22, y0 + 2.1, -D / 2], q = [w * 0.22, y0 + 2.1, -D / 2]; // prettier-ignore
    g.quad(a, b, q, p).quad(c, e, p, q).tri(b, c, q).tri(e, a, p);
    if (g.fine) g.quad(b, a, e, c, { ao: 0.5 }).ink('teak', 0x5a3a26).box(0, 0.95, 0, w - 0.4, 0.08, 0.08, { under: true }), [...Array(round(w / 0.5))].forEach((_, i, A) => g.box(((i + 0.5) / A.length - 0.5) * (w - 0.5), 0, 0, 0.05, 0.95, 0.05)); // prettier-ignore
  } else if (U.top === 'frame') {
    // a hoarding on struts over the roof
    g.ink('steel', 0x4a4e52);
    if (g.fine) for (let i = 0; i <= 4; i++) { const x = (i / 4 - 0.5) * w * 0.8; g.beam([x, 0, -0.4], [x, 2.6, -0.4], 0.1).beam([x, 0, -1.8], [x, 2.2, -0.45], 0.08); } // prettier-ignore
    g.ink('plain', 0x1c1a24).box(0, 0.5, -0.25, w * 0.84, 2.2, 0.16, { under: true });
    g.ink('neon', glow, { q: 0.4 });
    for (const y of [0.45, 2.66]) g.box(0, y, -0.15, w * 0.86, 0.07, 0.07, { under: true });
    g.both((g) => g.box(w * 0.43, 0.45, -0.15, 0.07, 2.28, 0.07));
  } else
    skin()
      .box(0, 0, -0.15, w, 0.9, 0.3)
      .ink('paint', colour, { age: 0.3 })
      .box(0, 0.9, -0.15, w + 0.1, 0.12, 0.42);
  g.pop();
}
// an upper storey: what the front shows between two floors
function upper(g, U, f, w, h, skin) {
  const { seed: s, colour, glow } = U, W = w - 0.6; // prettier-ignore
  const kind = f && U.up === 'terrace' ? 'windows' : U.up;
  if (kind === 'terrace') {
    // people sit up here over the street: a dark room behind, rail, tables, strings of bulbs
    g.ink('room', 0x6a4634, { seed: s * 0.17 }).quad(
      [-W / 2, 0.1, 0.03],
      [W / 2, 0.1, 0.03],
      [W / 2, h - 0.5, 0.03],
      [-W / 2, h - 0.5, 0.03],
    );
    skin().box(0, -0.1, 0.65, w, 0.18, 1.3, { under: true });
    g.ink('steel', 0x2c2c30)
      .box(0, 1.05, 1.22, w - 0.1, 0.06, 0.06, { under: true })
      .solid(false);
    const n = round(w / 0.24);
    for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * (w - 0.1), 0.08, 1.22, 0.025, 0.98, 0.025, { no: 'yY' });
    g.ink('lamp', 0xffd890);
    for (let i = 0; i < w / 0.6; i++)
      g.ball((i + 0.5) * 0.6 - w / 2, h - 0.45 - 0.16 * sin((((i + 0.5) * 0.6) / 2.4) * PI) ** 2, 1.2, 0.05, 0.06, 0.05, 5);
    g.solid(true)
      .ink('steel', 0x2c2c30)
      .both((g) => g.box(w / 2 - 0.1, 0.08, 1.2, 0.07, h - 0.3, 0.07));
    for (let i = 0; i < w / 2.6 - 0.5; i++) g.ink('teak', 0x6a4028).box(-w / 2 + 1.4 + i * 2.6, 0.78, 0.7, 0.6, 0.05, 0.6, { under: true }).box(-w / 2 + 1.4 + i * 2.6, 0.08, 0.7, 0.07, 0.7, 0.07); // prettier-ignore
  } else if (kind === 'hoarding') {
    // a wall of coloured panels with light in the joints
    g.ink('plain', 0x201c28).box(0, 0.15, 0.06, W, h - 0.3, 0.14, { no: 'z' });
    const n = max(3, round(W / 1.5));
    for (let i = 0; i < n; i++) if (any(s + i, f) > 0.35) g.ink('lamp', [colour, glow, 0x2a3a8a, 0x8a2a6a][floor(any(i, s + f) * 4)], { glow: 0.3 }).box(((i + 0.5) / n - 0.5) * W, 0.3, 0.14, W / n - 0.16, h - 0.6, 0.05, { no: 'z' }); // prettier-ignore
    g.solid(false).ink('neon', glow, { q: 0.5 }).box(0, 0.12, 0.2, W, 0.06, 0.06, { under: true }).box(0, h - 0.18, 0.2, W, 0.06, 0.06, { under: true }).solid(true); // prettier-ignore
  } else if (kind === 'windows') {
    const n = max(2, round(W / 3));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * W;
      g.ink('plain', 0xe8e4da).box(x, 0.35, 0.02, 2.1, 2.3, 0.1, { no: 'z' }).ink('glass', 0x5a7078, { p: 0.75, seed: any(i, s + f) }).box(x - 0.5, 0.42, 0.08, 0.92, 2.14, 0.03, { no: 'z' }).box(x + 0.5, 0.42, 0.08, 0.92, 2.14, 0.03, { no: 'z' }); // prettier-ignore
      skin()
        .box(x, 0, 0.5, 2.5, 0.12, 1, { under: true })
        .ink('steel', 0xd8d8d4)
        .box(x, 0.95, 0.96, 2.5, 0.05, 0.05, { under: true })
        .solid(false);
      for (let k = 0; k <= 8; k++) g.box(x + (k / 8 - 0.5) * 2.45, 0.12, 0.96, 0.025, 0.85, 0.025, { no: 'yY' });
      g.solid(true)
        .ink('metal', 0xd4d2c8)
        .box(x + 0.95, 0.14, 0.35, 0.7, 0.5, 0.3);
    }
  } else if (kind === 'glass') {
    g.ink('glass', 0x3a6a7a, { p: 0.6, seed: s * 0.1 }).quad(
      [-W / 2, 0.2, 0.08],
      [W / 2, 0.2, 0.08],
      [W / 2, h - 0.2, 0.08],
      [-W / 2, h - 0.2, 0.08],
    );
    const n = round(W / 1.2);
    g.ink('steel', 0xc8ccd0);
    for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * W, 0.1, 0.08, 0.07, h - 0.2, 0.14, { no: 'z' });
    g.box(0, h * 0.5, 0.08, W, 0.07, 0.12, { no: 'z', under: true });
  } else {
    // fins of timber before a wall that shines in the colour of the house
    g.ink('lamp', glow, { glow: 0.2 }).quad(
      [-W / 2, 0.2, 0.05],
      [W / 2, 0.2, 0.05],
      [W / 2, h - 0.2, 0.05],
      [-W / 2, h - 0.2, 0.05],
    );
    const n = round(W / 0.42);
    g.ink('teak', 0x5a3c28, { age: 0.2 }).solid(false);
    for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * W, 0.05, 0.1, 0.14, h - 0.1, 0.3, { no: 'zyY' });
    g.solid(true);
  }
}
