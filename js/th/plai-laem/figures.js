// Guanyin with eighteen arms and the laughing Buddha, in white with gold. Shapes of my own after the common manner of such images; no statue is copied.
const { sin, cos, PI } = Math;
const white = (g, c = 0xf6f4ee) => g.ink('marble', c, { age: 0.14, glow: 1 });
const gold = (g) => g.ink('gold', undefined, { age: 0.1, glow: 1 });
/** petals round a ring of radius r at height y */
function petals(g, n, r, y, w, h, out, ink) {
  g.ring(n, (g) => {
    ink(g);
    g.at(0, y, r, 0, 1, (g) => g.sheet((u, v) => { const x = (u * 2 - 1) * (w / 2) * (1 - Math.max(0, (v - 0.4) / 0.6) ** 2.4) ** 0.6; return [x, h * v, out * sin(v * 1.9) - (x * x) / w]; }, g.sides(8, 2), g.sides(8, 3), { thick: 0.05 })); // prettier-ignore
  });
}
/** the lotus on which they sit: r wide, h high */
export function lotusSeat(g, r, h) {
  white(g).round([[r * 1.02, 0], [r * 1.02, h * 0.12], [r * 0.86, h * 0.2], [r * 0.74, h * 0.45], [r * 0.9, h * 0.9], [r * 0.9, h], [0, h]], g.sides(44, 16)); // prettier-ignore
  if (!g.fine) return;
  petals(g, 18, r * 0.76, h * 0.34, r * 0.31, h * 0.62, r * 0.26, (g) => g.ink('marble', 0xf2c8cc, { age: 0.1, glow: 1 }));
  g.push().turn(10), petals(g, 18, r * 0.74, h * 0.38, r * 0.3, h * 0.74, r * 0.2, (g) => white(g)), g.pop();
  gold(g).round([[r * 1.03, h * 0.12], [r * 1.05, h * 0.16], [r * 0.95, h * 0.2]], g.sides(44, 16));
}
// a hand at 0 that reaches along +y, its palm to +z
function hand(g, s = 1, side = 1) {
  g.push().grow(s);
  g.ball(0, 0.1, 0, 0.085, 0.12, 0.045, 10);
  if (g.fine) { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.043, l = [0.15, 0.19, 0.18, 0.13][i]; g.tube([[x, 0.17, 0, 0.023], [x * 1.15, 0.17 + l * 0.55, 0.012, 0.021], [x * 1.1, 0.17 + l, 0.035, 0.012]], 6, { smooth: 1 }); } g.tube([[side * 0.075, 0.07, 0.01, 0.026], [side * 0.13, 0.15, 0.03, 0.022], [side * 0.135, 0.22, 0.04, 0.012]], 6, { smooth: 1 }); } // prettier-ignore
  g.pop();
}
function face(g, r, smile) {
  // eyes that look down, brows, nose, lips, ears; r: half the width of the head, its middle at 0
  const at = (x, y, o = 0) => [x * r, y * r, r * 1.08 * Math.sqrt(Math.max(0.02, 1 - (x / 1.0) ** 2 - (y / 1.32) ** 2)) + o * r];
  const line = (c, L, w) => g.ink('plain', c, { glow: 1, age: 0 }).tube(L.map(([x, y]) => [...at(x, y, 0.012), w * r]), 5, { smooth: 2 }); // prettier-ignore
  for (const s of [-1, 1]) {
    line(0x3a302c, [[s * 0.16, 0.1], [s * 0.34, smile ? 0.17 : 0.06], [s * 0.56, 0.11]], 0.022);
    line(0x4a3c34, [[s * 0.12, 0.33], [s * 0.34, 0.45], [s * 0.62, 0.34]], 0.017);
  }
  white(g).tube([[...at(0, 0.3, -0.01), 0.04 * r], [...at(0, 0.02, 0.07), 0.075 * r], [...at(0, -0.12, 0.1), 0.1 * r], [...at(0, -0.17, 0.0), 0.05 * r]], 8, { smooth: 2 }); // prettier-ignore
  if (smile) {
    line(0x9a3a30, [[-0.42, -0.34], [-0.2, -0.5], [0, -0.54], [0.2, -0.5], [0.42, -0.34]], 0.04);
    for (const s of [-1, 1]) white(g).ball(...at(s * 0.52, -0.26, -0.1), 0.25 * r, 0.2 * r, 0.18 * r, 10);
  } else line(0xc04a48, [[-0.18, -0.42], [-0.07, -0.385], [0, -0.41], [0.07, -0.385], [0.18, -0.42]], 0.036);
  g.ink('plain', 0xc8382e, { glow: 1 }).ball(...at(0, 0.52, 0), 0.05 * r, 0.05 * r, 0.03 * r, 6);
}
/** Guanyin, seated at ease on her lotus, about 10.6 high from the lotus to the top of the crown; looks to +z. Her left foot rests on the dragon */
export function guanyin(g) {
  const n = g.sides(30, 12);
  // the folded leg, the leg that hangs, the lap
  white(g);
  g.tube([[-0.5, 0.95, 0.2, 1.0], [-1.9, 0.9, 1.0, 0.88], [-3.1, 0.75, 1.5, 0.62], [-2.2, 0.55, 2.2, 0.5], [-0.6, 0.5, 2.35, 0.4], [0.2, 0.5, 2.3, 0.26]], g.sides(16, 7), { smooth: 3 }); // prettier-ignore
  g.tube([[0.5, 0.95, 0.2, 1.0], [1.5, 1.05, 1.5, 0.86], [2.0, 0.95, 2.7, 0.68], [2.0, -0.3, 3.1, 0.52], [1.95, -1.5, 3.2, 0.42], [1.95, -1.9, 3.3, 0.34]], g.sides(16, 7), { smooth: 3 }); // prettier-ignore
  g.ball(1.95, -2.05, 3.75, 0.3, 0.2, 0.62, 12);
  if (g.fine) for (let i = 0; i < 7; i++) { const x = -0.9 + i * 0.32; g.tube([[x, 1.5 - i * 0.03, 1.1, 0.05], [x * 0.9 + 0.1, 1.15, 2.1, 0.07], [x + 0.2, 0.2, 2.75, 0.06], [x + 0.3, -0.5 - (i % 2) * 0.25, 2.8, 0.03]], 5, { smooth: 2 }); } // prettier-ignore
  g.sheet((u, v) => { const x = -1.1 + 2.4 * u; return [x, 1.35 - 2.1 * v, 1.9 + 0.95 * sin(v * 1.5) + 0.09 * sin(u * 19 + v * 2)]; }, g.sides(24, 6), g.sides(8, 3), { thick: 0.08 }); // prettier-ignore
  // body and the mantle that falls from the crown over the shoulders
  g.round([[1.75, 0.4], [1.5, 1.4], [1.15, 2.6], [1.2, 3.6], [1.5, 4.7], [1.62, 5.3], [1.25, 5.85], [0.55, 6.15], [0.46, 6.7]], n, { sz: 0.74 }); // prettier-ignore
  const back = [[2.9, 0.1, 2.0], [2.55, 1.6, 1.85], [2.15, 3.4, 1.45], [2.05, 4.8, 1.25], [1.75, 5.7, 1.15], [1.18, 6.35, 1.1], [1.08, 7.3, 1.12], [1.0, 8.2, 1.05], [0.72, 8.95, 0.75], [0.1, 9.25, 0.1]]; // prettier-ignore
  g.sheet((u, v) => { const k = v * (back.length - 1), i = Math.min(back.length - 2, k | 0), f = k - i, [a, b, c] = [0, 1, 2].map((q) => back[i][q] + (back[i + 1][q] - back[i][q]) * f), t = PI * (-0.14 + 1.28 * u), w = 1 + 0.028 * sin(u * 34) * (1 - v); return [cos(t) * a * w, b, -sin(t) * c * w + 0.05]; }, g.sides(44, 12), g.sides(26, 9), { thick: 0.09 }); // prettier-ignore
  // jewels on the breast
  gold(g);
  if (g.fine) for (const [r, y] of [[0.75, 5.75], [0.95, 5.35], [1.1, 4.85]]) g.tube(Array.from({ length: 9 }, (_, i) => { const t = PI * (0.12 + (0.76 * i) / 8); return [cos(t) * r * 1.15, y - 0.55 * r * sin(t), 0.55 + 0.62 * sin(t), 0.05]; }), 6, { smooth: 1 }); // prettier-ignore
  g.round([[1.24, 2.45], [1.32, 2.6], [1.24, 2.75]], n, { sz: 0.76 });
  // head, hair, crown
  white(g).ball(0, 7.45, 0.12, 0.8, 1.05, 0.86, 22);
  g.push().move(0, 7.45, 0.12), face(g, 0.8, false), g.pop();
  g.ink('plain', 0x2a2422, { glow: 1, age: 0 }).ball(0, 7.85, -0.12, 0.86, 0.85, 0.86, 18).ball(0, 8.9, 0, 0.42, 0.55, 0.42, 12);
  gold(g).round([[0.86, 7.95], [0.92, 8.05], [0.86, 8.2]], g.sides(24, 10));
  if (g.fine) for (let i = -3; i <= 3; i++) g.push().move(0, 8.15, 0).turn(i * 24), g.plate([[-0.2, 0], [0.2, 0], [0.24, 0.3], [0, 1.05 - Math.abs(i) * 0.17], [-0.24, 0.3]], 0.84, 0.07), g.pop(); // prettier-ignore
  else g.round([[0.85, 8.1], [0.3, 9.1], [0, 9.2]], 8);
  for (const s of [-1, 1]) gold(g).ball(s * 0.84, 6.95, 0.12, 0.09, 0.2, 0.09, 8);
  // arms: two joined before the breast, sixteen spread like a fan
  const T = g.sides(12, 5);
  for (const s of [-1, 1]) {
    white(g).tube([[s * 1.4, 5.35, 0.1, 0.46], [s * 1.75, 4.1, 0.75, 0.42], [s * 1.0, 3.75, 1.6, 0.34], [s * 0.14, 4.3, 1.75, 0.17]], T, { smooth: 3 }); // prettier-ignore
    g.at(s * 0.09, 4.3, 1.78, s * 78, 1, (g) => hand(g, 1.8, s));
    for (let i = 0; i < 8; i++) {
      const row = i % 2, a = ((-26 + i * 14.5) * PI) / 180, l = 3.7 + 0.35 * row, z = -0.25 - 0.35 * row, e = a - 0.42, x0 = s * 1.35, y0 = 5.0 + i * 0.05; // prettier-ignore
      const ex = x0 + s * cos(e) * l * 0.52, ey = y0 + sin(e) * l * 0.52, hx = x0 + s * cos(a) * l, hy = y0 + sin(a) * l; // prettier-ignore
      white(g).tube([[x0, y0, z, 0.36], [ex, ey, z + 0.2, 0.3], [hx * 0.6 + ex * 0.4, hy * 0.6 + ey * 0.4, z + 0.42, 0.24], [hx, hy, z + 0.6, 0.13]], T, { smooth: 3 }); // prettier-ignore
      if (g.fine) gold(g).ball(hx, hy, z + 0.6, 0.17, 0.17, 0.17, 8);
      const roll = (Math.atan2(hy - ey, s * (hx - ex)) * 180) / PI - 90;
      g.push().move(hx, hy, z + 0.6).roll(s * roll), white(g), hand(g, 1.7, -s);
      if (g.fine) {
        // what the hands hold
        gold(g).move(0, 0.62, 0.12);
        [(g) => g.round([[0.06, 0], [0.24, 0.12], [0.26, 0.3], [0.1, 0.46], [0.13, 0.6]], 10), (g) => g.ball(0, 0.2, 0, 0.26, 0.26, 0.26, 12), (g) => g.tube([[0, -0.3, 0, 0.04], [0, 1.0, 0, 0.04]], 6).ball(0, 1.1, 0, 0.13, 0.2, 0.13, 8), (g) => g.push().tilt(90).round([[0.3, -0.05], [0.38, 0], [0.3, 0.05]], 16).pop(), (g) => g.round([[0.05, 0], [0.22, 0.2], [0.12, 0.42], [0, 0.55]], 8)][(i + (s > 0 ? 2 : 0)) % 5](g); // prettier-ignore
      }
      g.pop();
    }
  }
}
// a spine of its back: a curved fin with a keel on either side, not a sheet
const FIN = [[-0.12, 0.3, -0.35, 0.07], [0.18, 0.12, -0.36, 0.055], [0.38, -0.06, -0.38, 0.034], [0.58, -0.36, -0.42, 0.004]]; // height, front, back, half as thick as it is there // prettier-ignore
const spine = (g) => {
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const [y, f, b, t] = FIN[i], [Y, F, B, T] = FIN[i + 1], m = (f + b) / 2, M = (F + B) / 2; // prettier-ignore
      const q = (a, b, c, d) => (s > 0 ? g.quad(a, b, c, d) : g.quad(b, a, d, c));
      q([s * t, y, m], [0, y, b], [0, Y, B], [s * T, Y, M]);
      q([0, y, f], [s * t, y, m], [s * T, Y, M], [0, Y, F]);
    }
};
/** a dragon that comes round the foot of her seat out of clouds, r its way round, its head to +z a little to her left */
export function dragon(g, r) {
  const L = Array.from({ length: 17 }, (_, i) => { const a = PI * (1.95 - (1.62 * i) / 16); return [cos(a) * r * (1 + 0.04 * sin(i * 1.6)), 0.75 + 0.5 * sin(i * 1.35) + (i > 13 ? (i - 13) * 0.3 : 0), -sin(a) * r, 0.16 + 0.4 * sin(Math.min(1, i / 9) * PI * 0.5)]; }); // prettier-ignore
  const e = [1.9, 1.75, r + 0.6];
  g.ink('scales', 0x3f8f7a, { glow: 1, age: 0.15 }).tube([...L, [e[0] + 0.9, 1.9, r - 0.1, 0.56], [...e, 0.5]], g.sides(14, 6), { smooth: 2 }); // prettier-ignore
  if (g.fine) for (let i = 1; i < 16; i++) { const [x, y, z, q] = L[i], [X, , Z] = L[i + 1] || L[i], a = Math.atan2(X - x, Z - z); gold(g).at(x, y + q * 0.8, z, (a * 180) / PI, 1, spine); } // prettier-ignore
  g.at(e[0], e[1], e[2] + 0.3, 0, 1, (g) => {
    g.ink('scales', 0x3f8f7a, { glow: 1, age: 0.15 }).ball(0, 0.1, 0.2, 0.52, 0.42, 0.62, 14).tube([[0, 0.05, 0.6, 0.38], [0, 0.0, 1.2, 0.3], [0, 0.08, 1.5, 0.22]], 12, { smooth: 1 }); // prettier-ignore
    g.ink('plain', 0xb8322a, { glow: 1 }).ball(0, -0.28, 1.0, 0.24, 0.1, 0.45, 8);
    gold(g);
    for (const s of [-1, 1]) {
      g.tube([[s * 0.25, 0.4, 0.1, 0.09], [s * 0.45, 0.85, -0.3, 0.07], [s * 0.4, 1.25, -0.75, 0.02]], 7, { smooth: 2 });
      g.tube([[s * 0.2, 0.05, 1.45, 0.045], [s * 0.7, 0.2, 1.7, 0.03], [s * 1.1, -0.1, 1.5, 0.01]], 5, { smooth: 2 });
      g.ink('plain', 0xf8f4ea, { glow: 1 }).ball(s * 0.3, 0.32, 0.55, 0.13, 0.13, 0.13, 8).ink('plain', 0x14100c).ball(s * 0.34, 0.34, 0.65, 0.07, 0.07, 0.06, 6), gold(g); // prettier-ignore
    }
    for (let i = 0; i < 7; i++) g.tube([[(i - 3) * 0.14, 0.2, -0.2, 0.09], [(i - 3) * 0.24, 0.35, -0.8, 0.07], [(i - 3) * 0.3, 0.1 + (i % 2) * 0.3, -1.2, 0.01]], 5, { smooth: 1 }); // prettier-ignore
  });
  // clouds
  white(g, 0xdfe9ee);
  for (let i = 0; i < 13; i++) { const a = i * 0.55 + 0.2, q = r + 0.4 * sin(i * 4.1); g.ball(cos(a) * q, 0.25, sin(a) * q, 0.75, 0.42 + 0.2 * sin(i * 2.3), 0.6, 9); } // prettier-ignore
}
/** the laughing Buddha, 10 high, seated on 0 and looking to +z */
export function budai(g) {
  const n = g.sides(20, 8);
  // lap and knees under the robe
  white(g).tube([[-3.6, 0.95, 1.3, 0.95], [-2.4, 1.0, 1.7, 1.15], [0, 0.95, 1.9, 1.0], [2.4, 1.0, 1.7, 1.15], [3.6, 0.95, 1.3, 0.95]], n, { smooth: 2 }); // prettier-ignore
  g.ball(0, 1.6, -0.5, 3.5, 1.6, 2.5, 24);
  g.ink('marble', 0xf4e6d6, { age: 0.1, glow: 1 }).ball(0, 3.35, 0.75, 2.55, 2.3, 2.15, 30).ball(0, 5.35, 0.25, 2.2, 1.35, 1.5, 24);
  if (g.fine) for (const s of [-1, 1]) g.ball(s * 0.95, 5.2, 1.25, 0.8, 0.55, 0.55, 14).ink('plain', 0xd8a89a).ball(s * 1.05, 5.1, 1.8, 0.09, 0.09, 0.05, 6).ink('marble', 0xf4e6d6, { age: 0.1, glow: 1 }); // prettier-ignore
  g.ink('plain', 0xc89a88).ball(0, 3.0, 2.92, 0.12, 0.15, 0.06, 8);
  // the robe, open in front, with a hem of gold
  white(g);
  const robe = (u, v, o = 0) => { const t = PI * (-0.2 + 1.4 * u), a = 2.95 + o - 0.45 * v - 0.9 * Math.max(0, v - 0.7) + 0.06 * sin(u * 40) * (1 - v), b = 2.35 + o - 0.5 * v; return [cos(t) * a, 1.1 + 5.0 * v, 0.2 - sin(t) * b]; }; // prettier-ignore
  g.sheet((u, v) => robe(u, v), g.sides(40, 12), g.sides(14, 5), { thick: 0.12 });
  gold(g);
  for (const u of [0, 1]) g.tube(Array.from({ length: 7 }, (_, i) => [...robe(u, i / 6, 0.04), 0.12]), 6, { smooth: 1 });
  // arms: one hand on the knee with the beads, one on the sack
  white(g).tube([[-2.0, 5.5, 0.1, 0.85], [-3.2, 4.2, 0.5, 0.8], [-3.5, 2.9, 1.4, 0.7], [-3.1, 2.2, 2.2, 0.5]], n, { smooth: 3 }).tube([[2.0, 5.5, 0.1, 0.85], [3.2, 4.3, 0.5, 0.8], [3.7, 3.0, 1.2, 0.68], [3.5, 2.5, 2.0, 0.5]], n, { smooth: 3 }); // prettier-ignore
  g.ink('marble', 0xf4e6d6, { age: 0.1, glow: 1 });
  for (const s of [-1, 1]) g.push().move(s * 3.2, 2.15, 2.2).tilt(80), hand(g, 3.6, s), g.pop();
  g.ink('cloth', 0xc88a2a, { glow: 1, age: 0.1 }).ball(4.0, 1.35, 0.6, 1.25, 1.5, 1.3, 14).tube([[4.0, 2.6, 0.6, 0.5], [4.1, 3.0, 0.7, 0.25], [4.2, 3.5, 0.8, 0.5]], 9, { smooth: 1 }); // prettier-ignore
  g.ink('gold', 0xb8762a, { glow: 1 });
  for (let i = 0; i < 26; i++) { const t = PI * (0.04 + (0.92 * i) / 25), x = cos(t) * 1.75, y = 6.0 - 2.1 * sin(t); if (g.fine || i % 3 === 0) g.ball(x, y, 0.7 + 1.65 * sin(t) ** 0.7, 0.17, 0.17, 0.17, 8); } // prettier-ignore
  // the head
  g.ink('marble', 0xf4e6d6, { age: 0.1, glow: 1 }).ball(0, 7.95, 0.35, 1.55, 1.9, 1.6, 26).tube([[-0.9, 6.65, 0.7, 0.5], [0, 6.4, 1.2, 0.55], [0.9, 6.65, 0.7, 0.5]], 12, { smooth: 2 }); // prettier-ignore
  for (const s of [-1, 1]) g.tube([[s * 1.45, 8.5, 0.2, 0.2], [s * 1.72, 8.2, 0.15, 0.27], [s * 1.68, 7.3, 0.25, 0.22], [s * 1.55, 6.7, 0.4, 0.3]], 9, { smooth: 2 }); // prettier-ignore
  g.push().move(0, 7.95, 0.35), face(g, 1.5, true), g.pop();
}
