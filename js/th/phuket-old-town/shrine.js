// A shrine of the Hokkien families, set back from the street behind a gate on a small lane: a hall under a roof with swallow tails, two lower
// wings, a yard with an urn for incense and an oven for paper. Outline and place are the map's; that it looks to the lane, and all of its
// carving, is worked out from the manner of such houses.
// x along the front, z towards the yard, y = 0 the ground of the yard; the front steps at z = 0.
import { country, guests } from '../andaman-life.js';
import { plant } from './shops.js';
const { sin, cos, PI, abs } = Math;
const RED = 0x7e1a14, GREEN = 0x2f7a5a, GOLD = 0xd8a63a, STONE = 0xb4aea2; // prettier-ignore

/** a roof whose eaves and ridge rise towards both ends, w wide and d deep, its eaves at y and the ridge `rise` above them */
function swallow(g, w, d, y, rise, lift = 0.75) {
  const nx = g.fine ? 10 : 4, nz = g.fine ? 4 : 2, up = (u) => lift * abs(u) ** 2.6, fall = (v) => rise * ((1 - v) * 0.62 + (1 - v) ** 2 * 0.38); // prettier-ignore
  const at = (u, v, o = 0) => [(u * w) / 2, y + fall(v) + up(u) + o, (v * d) / 2];
  for (const a of [0, 180])
    g.at(0, 0, 0, a, 1, (g) => {
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const u = -1 + (2 * i) / nx, U = u + 2 / nx, v = k / nz, V = v + 1 / nz; // prettier-ignore
          g.ink('pantile', 0xa8482a, { age: 0.5 }).quad(at(u, V, 0.12), at(U, V, 0.12), at(U, v, 0.12), at(u, v, 0.12), {
            E: false,
          });
          if (g.fine)
            g.ink('paint', 0x7a241a, { age: 0.3, glow: 0.5 }).quad(at(u, v), at(U, v), at(U, V), at(u, V), { E: false });
        }
      // the row of glazed ends along the eaves
      g.ink('glaze', GREEN, { age: 0.2 });
      for (let i = 0; i < nx; i++) { const u = -1 + (2 * i) / nx; g.beam(at(u, 1, 0.06), at(u + 2 / nx, 1, 0.06), 0.08, 0.16); } // prettier-ignore
      // the ribs that run down at both ends
      for (const e of [-1, 1]) for (let k = 0; k < nz; k++) g.ink('wash', 0xe8dcc4, { age: 0.4 }).beam(at(e * 0.985, k / nz, 0.24), at(e * 0.985, (k + 1) / nz, 0.24), 0.16, 0.24); // prettier-ignore
    });
  // the ridge, a wall of its own with flowers of broken porcelain, and its split ends
  const r = (u, o = 0) => [(u * w) / 2, y + rise + up(u) + 0.3 + o, 0];
  for (let i = 0; i < nx; i++) {
    const u = -1 + (2 * i) / nx, U = u + 2 / nx; // prettier-ignore
    g.ink('wash', 0xe8dcc4, { age: 0.35 }).beam(r(u), r(U), 0.24, 0.5).ink('glaze', RED).beam(r(u, 0.3), r(U, 0.3), 0.3, 0.1);
    if (g.close && i % 2) for (const m of [-1, 1]) { const [x, h] = r((u + U) / 2); g.ink('glaze', [0x2a6a9a, 0xd8a63a, 0xc84a5a][i % 3]).ball(x, h, m * 0.12, 0.16, 0.12, 0.04, 7).ink('glaze', GREEN).ball(x - 0.3, h - 0.04, m * 0.12, 0.14, 0.05, 0.03, 6).ball(x + 0.3, h - 0.04, m * 0.12, 0.14, 0.05, 0.03, 6); } // prettier-ignore
  }
  if (g.fine)
    for (const e of [-1, 1]) for (const m of [-1, 1]) { const [x, h] = r(e); g.ink('glaze', RED, { age: 0.2 }).tube([[x - e * 0.1, h + 0.1, 0, 0.17], [x + e * 0.45, h + 0.4, m * 0.08, 0.11], [x + e * 0.85, h + 1.0, m * 0.2, 0.025]], 6, { smooth: 3 }); } // prettier-ignore
  return at;
}
/** a dragon of glazed clay that comes along the ridge to the pearl in its middle */
function dragon(g, l) {
  const n = g.close ? 22 : 12, p = (t) => [l * t, 0.3 + 0.26 * sin(t * 9) * (0.4 + 0.6 * t), 0.07 * sin(t * 13), 0.045 + 0.1 * sin(PI * (0.12 + 0.8 * t))]; // prettier-ignore
  g.ink('glaze', GREEN).tube(Array.from({ length: n + 1 }, (_, i) => p(i / n)), g.close ? 7 : 5); // prettier-ignore
  g.ink('glaze', GOLD);
  for (let i = 1; i < n; i++) { const [x, y, z, r] = p(i / n); g.tri([x - 0.05, y + r * 0.8, z], [x + 0.05, y + r * 0.8, z], [x - 0.03, y + r + 0.1, z]).tri([x + 0.05, y + r * 0.8, z], [x - 0.05, y + r * 0.8, z], [x - 0.03, y + r + 0.1, z]); } // prettier-ignore
  const [x, y, z] = p(1);
  g.ink('glaze', GREEN)
    .ball(x + 0.1, y + 0.06, z, 0.19, 0.13, 0.13, 8)
    .ink('glaze', RED)
    .ball(x + 0.25, y, z, 0.1, 0.05, 0.08, 6);
  g.ink('glaze', GOLD).both((g) => g.tube([[x, y + 0.16, z + 0.05, 0.025], [x - 0.2, y + 0.4, z + 0.12, 0.008]], 4)); // prettier-ignore
}
/** one of the gods: small, seated, in a robe; the face lies in the shade of the hat */
function god(g, robe, beard) {
  const s = g.close ? 14 : 9, FACE = 0xa8704a; // prettier-ignore
  // the seat: a chair of lacquer with a tall back, its rim gilded
  g.ink('lacquer', 0x4a120e).box(0, 0, -0.06, 0.86, 0.16, 0.66).box(0, 0.16, -0.27, 0.8, 1.05, 0.06).ink('gilt').box(0, 1.2, -0.27, 0.9, 0.06, 0.1).both((g) => g.box(0.4, 0.16, -0.26, 0.05, 1.05, 0.08).tube([[0.39, 0.62, -0.24, 0.03], [0.4, 0.6, 0.12, 0.03], [0.4, 0.5, 0.17, 0.04]], 6)); // prettier-ignore
  // robe: lap and knees, skirt that falls to the shoes, chest, wide sleeves that meet before it
  g.ink('cloth', robe, { glow: 0.15 }).ball(0, 0.42, 0.04, 0.33, 0.16, 0.27, s).ball(0, 0.74, -0.07, 0.24, 0.33, 0.18, s);
  g.both((g) => {
    g.ink('cloth', robe, { glow: 0.15 }).tube(
      [
        [0.15, 0.44, 0.2, 0.13],
        [0.16, 0.26, 0.29, 0.13],
        [0.17, 0.1, 0.3, 0.16],
      ],
      s >> 1,
      { smooth: 2 },
    );
    g.tube([[0.21, 0.92, -0.06, 0.09], [0.31, 0.7, 0.04, 0.11], [0.2, 0.62, 0.22, 0.13], [0.07, 0.66, 0.27, 0.1]], s >> 1, { smooth: 3 }).ink('gilt').tube([[0.09, 0.66, 0.27, 0.115], [0.055, 0.665, 0.28, 0.11]], s >> 1); // prettier-ignore
    g.ink('lacquer', 0x16100e)
      .ball(0.17, 0.05, 0.42, 0.07, 0.05, 0.1, 7)
      .ink('plain', FACE, { glow: 0.15 })
      .ball(0.035, 0.67, 0.31, 0.04, 0.05, 0.035, 7);
  });
  // collar, girdle and the round field on the breast
  g.ink('gilt').tube([[-0.13, 1.0, 0.02, 0.022], [0, 0.88, 0.12, 0.022], [0.13, 1.0, 0.02, 0.022]], 5, { smooth: 3 }).box(0, 0.12, 0.44, 0.1, 0.34, 0.012); // prettier-ignore
  if (g.close)
    for (let i = -2; i <= 2; i++) g.ink('gilt').ball(i * 0.1, 0.13 + 0.03 * abs(i), 0.45 - 0.02 * abs(i), 0.04, 0.03, 0.012, 7);
  g.ink('teak', 0xe0d0a8).box(0, 0.68, 0.33, 0.055, 0.4, 0.012);
  // head
  g.ink('plain', FACE, { glow: 0.15 }).ball(0, 1.17, 0, 0.115, 0.145, 0.12, s).ball(0, 1.16, 0.12, 0.018, 0.03, 0.022, 6).both((g) => g.ball(0.115, 1.17, 0, 0.02, 0.045, 0.025, 6).ball(0.055, 1.13, 0.085, 0.035, 0.035, 0.03, 6)); // prettier-ignore
  if (g.close) g.both((g) => g.ink('plain', 0x120c0a).ball(0.043, 1.195, 0.108, 0.018, 0.008, 0.01, 6).push().move(0.047, 1.23, 0.105).roll(-12).ball(0, 0, 0, 0.032, 0.008, 0.01, 6).pop()); // prettier-ignore
  g.ink('plain', beard, { glow: 0.15 }).tube([[0, 1.075, 0.09, 0.045], [0, 0.98, 0.13, 0.05], [0, 0.82, 0.16, 0.012]], 7, { flat: 0.5 }).both((g) => g.tube([[0.015, 1.115, 0.12, 0.012], [0.06, 1.08, 0.12, 0.01], [0.075, 0.96, 0.12, 0.004]], 5)); // prettier-ignore
  // the hat of an officer: a cap, a higher crown behind it, two long wings
  g.ink('lacquer', 0x14100f).round([[0.128, 1.24], [0.132, 1.32], [0.11, 1.35], [0, 1.36]], s).box(0, 1.33, -0.05, 0.19, 0.15, 0.12).ink('gilt').tube([[-0.12, 1.255, 0.05, 0.014], [0, 1.255, 0.132, 0.014], [0.12, 1.255, 0.05, 0.014]], 5, { smooth: 3 }).ball(0, 1.3, 0.13, 0.025, 0.03, 0.012, 7); // prettier-ignore
  g.both((g) => g.ink('lacquer', 0x14100f).box(0.24, 1.29, -0.06, 0.24, 0.045, 0.012).ink('gilt').ball(0.36, 1.31, -0.06, 0.025, 0.03, 0.01, 6)); // prettier-ignore
}
/** a vessel of bronze with sand in it and glowing sticks, r wide */
function urn(g, r, sticks, seed) {
  g.ink('bronze', 0x7a5a2c, { age: 0.5 }).round([[r * 0.55, r * 0.35], [r * 0.95, r * 0.6], [r * 1.02, r * 1.0], [r * 0.86, r * 1.25], [r * 1.05, r * 1.4], [r * 0.95, r * 1.42], [r * 0.88, r * 1.3]], g.close ? 16 : 10); // prettier-ignore
  for (const a of [30, 150, 270]) g.tube([[r * 0.6 * sin((a * PI) / 180), r * 0.55, r * 0.6 * cos((a * PI) / 180), r * 0.17], [r * 0.85 * sin((a * PI) / 180), 0, r * 0.85 * cos((a * PI) / 180), r * 0.1]], 6); // prettier-ignore
  g.both((g) => g.tube([[r * 0.9, r * 1.3, 0, r * 0.08], [r * 1.35, r * 1.5, 0, r * 0.08], [r * 1.3, r * 1.95, 0, r * 0.07], [r * 1.05, r * 1.85, 0, r * 0.07]], 5)); // prettier-ignore
  g.ink('plain', 0xb8b0a0).flat(Array.from({ length: 10 }, (_, i) => [r * 0.88 * cos((i * PI) / 5), r * 0.88 * sin((i * PI) / 5)]), r * 1.33); // prettier-ignore
  if (!g.fine) return;
  for (let i = 0; i < sticks; i++) {
    const a = i * 2.4 + seed, d = r * 0.7 * Math.sqrt((i + 0.5) / sticks), h = r * 1.33 + 0.2 + 0.14 * ((i * 7) % 5) * 0.4, x = d * cos(a), z = d * sin(a); // prettier-ignore
    g.ink('teak', 0xa8522c)
      .box(x, r * 1.3, z, 0.008, h - r * 1.3, 0.008)
      .ink('lamp', 0xff6a2a, { glow: 1 })
      .box(x, h, z, 0.012, 0.016, 0.012);
  }
}
/** a lion of stone; m 1: a ball under its paw */
function lion(g, m) {
  const s = g.close ? 12 : 7, B = 0xb8b2a4; // prettier-ignore
  g.ink('granite', STONE, { age: 0.4 }).box(0, 0, 0, 0.75, 0.5, 1.05).box(0, 0.5, 0, 0.85, 0.08, 1.15, { under: true });
  g.at(0, 0.06, 0, 0, 1, (g) => {
    g.ink('granite', B, { age: 0.5 })
      .ball(0, 0.8, -0.24, 0.25, 0.27, 0.3, s)
      .push()
      .move(0, 1.05, 0.03)
      .tilt(-20)
      .ball(0, 0, 0, 0.22, 0.36, 0.22, s)
      .pop();
    g.both((g) => g.tube([[0.14, 1.08, 0.18, 0.1], [0.16, 0.85, 0.27, 0.075], [0.16, 0.6, 0.3, 0.085]], 8).ball(0.16, 0.57, 0.37, 0.09, 0.06, 0.12, 8).ball(0.21, 0.68, -0.14, 0.12, 0.17, 0.22, s).ball(0.23, 0.56, 0.06, 0.09, 0.06, 0.15, 8)); // prettier-ignore
    // the head: a broad snout, an open mouth with its teeth, eyes under heavy brows
    g.at(0, 1.42, 0.2, m * 18, 1, (g) => {
      g.ink('granite', B, { age: 0.5 })
        .ball(0, 0.03, 0, 0.21, 0.2, 0.2, s)
        .box(0, -0.02, 0.2, 0.25, 0.1, 0.18)
        .box(0, -0.17, 0.17, 0.22, 0.055, 0.18)
        .ball(0, 0.09, 0.28, 0.07, 0.045, 0.05, 8);
      g.ink('plain', 0x2a1a16).box(0, -0.12, 0.16, 0.19, 0.11, 0.14).ink('granite', 0xd8d2c4);
      g.both((g) => g.box(0.08, -0.07, 0.275, 0.03, 0.05, 0.02).box(0.08, -0.125, 0.25, 0.025, 0.05, 0.02).ball(0.095, 0.1, 0.17, 0.045, 0.04, 0.04, 8).ink('plain', 0x1a1614).ball(0.1, 0.1, 0.205, 0.018, 0.018, 0.01, 6).ink('granite', B, { age: 0.5 }).ball(0.1, 0.155, 0.17, 0.075, 0.03, 0.05, 7).tube([[0.17, 0.12, 0.02, 0.05], [0.25, 0.16, -0.02, 0.02]], 6)); // prettier-ignore
      // the mane, in rows of curls
      if (g.fine) for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const a = ((i + (r % 2) / 2) / (8 - r)) * 1.5 * PI - 0.25 * PI, q = 0.22 - 0.02 * r; g.ball(q * cos(a), 0.04 + q * sin(a), -0.02 - r * 0.085, 0.062, 0.062, 0.055, g.close ? 7 : 5); } // prettier-ignore
    });
    g.ink('granite', B, { age: 0.5 })
      .tube(
        [
          [0, 0.7, -0.5, 0.06],
          [0, 1.0, -0.58, 0.09],
          [0, 1.3, -0.46, 0.02],
        ],
        7,
        { smooth: 2 },
      )
      .ball(m * 0.17, 0.62, 0.42, 0.11, 0.11, 0.11, s);
  });
}
/** incense wound into a cone, that burns for days */
const coil = (g, r, h) => { const n = g.close ? 56 : 22; g.ink('plain', 0x9a7038, { glow: 0.4 }).tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = t * 10 * PI; return [r * t * cos(a), -h * t, r * t * sin(a), 0.014]; }), 3, { caps: false }).ink('lamp', 0xff5a20, { glow: 1 }).ball(r, -h, 0, 0.02, 0.02, 0.02, 4); }; // prettier-ignore
const lantern = (g, r) => {
  g.ink('lamp', 0xd8281c, { glow: 0.5 }).round([[r * 0.4, -r * 1.7], [r * 0.85, -r * 1.45], [r, -r * 0.95], [r * 0.85, -r * 0.45], [r * 0.4, -r * 0.2]], g.close ? 12 : g.fine ? 9 : 5); // prettier-ignore
  if (g.fine) g.ink('gilt').round([[r * 0.42, -r * 0.24], [r * 0.42, -r * 0.1], [0, -r * 0.1]], 8).ink('cloth', GOLD, { glow: 0.3, p: 0.2 }).box(0, -r * 2.5, 0, r * 0.16, r * 0.8, r * 0.16); // prettier-ignore
};

/** a dragon that climbs round a pillar, its head out to whoever comes */
function climbing(g) {
  const n = g.close ? 46 : 20, p = (t) => { const a = t * 5 * PI - PI / 2, r = 0.24 + 0.03 * sin(t * 40); return [r * cos(a), 0.45 + 3.0 * t, r * sin(a), 0.025 + 0.055 * sin(PI * (0.06 + 0.8 * t))]; }; // prettier-ignore
  g.ink('gilt', 0xb89248).tube(
    Array.from({ length: n + 1 }, (_, i) => p(i / n)),
    g.close ? 7 : 5,
  );
  if (g.close) {
    for (let i = 2; i < n * 2 - 2; i++) { const [x, y, z, r] = p(i / n / 2), l = Math.hypot(x, z), u = x / l, v = z / l, e = r + 0.055; g.ink('glaze', i % 2 ? GREEN : 0x2a6a9a); const A = [x + u * r * 0.6 - v * 0.035, y + r * 0.5, z + v * r * 0.6 + u * 0.035], B = [x + u * r * 0.6 + v * 0.035, y + r * 0.5, z + v * r * 0.6 - u * 0.035], C = [x + u * e, y + r * 0.7 + 0.04, z + v * e]; g.tri(A, B, C).tri(B, A, C); } // prettier-ignore
    for (const t of [0.3, 0.62]) { const [x, y, z] = p(t), l = Math.hypot(x, z), u = x / l, v = z / l; g.ink('gilt', 0xb89248).tube([[x, y, z, 0.05], [x + u * 0.12, y - 0.08, z + v * 0.12, 0.035], [x + u * 0.16 - v * 0.1, y - 0.02, z + v * 0.16 + u * 0.1, 0.025]], 6); for (const k of [-1, 0, 1]) g.tube([[x + u * 0.16 - v * 0.1, y - 0.02, z + v * 0.16 + u * 0.1, 0.015], [x + u * 0.2 - v * 0.16, y - 0.05 + k * 0.05, z + v * 0.2 + u * 0.16, 0.004]], 4); } // prettier-ignore
  }
  g.at(0, 3.45, 0.3, 0, 1, (g) => {
    g.ink('gilt', 0xb89248)
      .ball(0, 0, 0, 0.1, 0.09, 0.13, 9)
      .box(0, 0.0, 0.15, 0.1, 0.045, 0.15)
      .box(0, -0.075, 0.13, 0.085, 0.03, 0.13)
      .ink('plain', 0x8a1a14)
      .box(0, -0.045, 0.12, 0.07, 0.045, 0.11);
    g.both((g) => g.ink('glaze', 0xf0ead8).ball(0.05, 0.075, 0.07, 0.028, 0.028, 0.028, 7).ink('gilt').tube([[0.05, 0.07, -0.04, 0.018], [0.09, 0.17, -0.14, 0.013], [0.13, 0.2, -0.24, 0.003]], 5).tube([[0.05, 0.02, 0.22, 0.007], [0.14, 0.03, 0.27, 0.006], [0.2, -0.08, 0.25, 0.003]], 4, { smooth: 2 }).ink('glaze', GREEN).tube([[0.08, 0, -0.03, 0.04], [0.15, 0.02, -0.12, 0.008]], 5)); // prettier-ignore
  });
}
function hall(g, P, name) {
  // the floor and its steps
  g.ink('granite', STONE, { age: 0.4 })
    .box(0, -1, -4.6, 11.4, 1.35, 9.2)
    .box(0, -1, 0.3, 3.6, 1.18, 0.7)
    .box(0, -1, 0.75, 4.2, 1.02, 0.6);
  const F = 0.35;
  g.ink('tiles', 0x8a4a38, { age: 0.3 }).flat([[-5.5, -9], [5.5, -9], [5.5, -0.05], [-5.5, -0.05]], F + 0.01); // prettier-ignore
  // walls: red without and within, pale stone to the height of the hip
  g.ink('paint', RED, { age: 0.35, glow: 0.15 }).box(0, F, -8.95, 11, 4.4, 0.25);
  g.both((g) => {
    g.ink('paint', RED, { age: 0.35, glow: 0.15 })
      .box(5.4, F, -5.55, 0.25, 4.1, 6.9)
      .ink('wash', 0xe6dac0, { age: 0.45 })
      .box(3.4, F, -2.2, 4.0, 4.1, 0.25);
    g.ink('granite', STONE)
      .box(3.4, F, -2.05, 4.0, 0.9, 0.08)
      .ink('gilt')
      .box(3.4, F + 0.9, -2.05, 4.0, 0.05, 0.1);
    // a round window behind bars like bamboo
    g.push().move(3.4, F + 2.15, -2.09).tilt(90).ink('granite', 0x6a7a70).round([[0.98, 0], [0.98, 0.14], [0.8, 0.14], [0.8, 0]], g.close ? 28 : 16).pop(); // prettier-ignore
    if (g.fine) { g.push().move(3.4, F + 2.15, -2.07).tilt(90).ink('room', 0x4a2018, { seed: 0.4 }).round([[0.82, 0.01], [0, 0.011]], 20).pop(); for (let i = -2; i <= 2; i++) { const h = 0.78 * Math.sqrt(1 - (i * 0.3) ** 2); g.ink('glaze', GREEN).tube([[3.4 + i * 0.29, F + 2.15 - h, -1.99, 0.055], [3.4 + i * 0.29, F + 2.15 + h, -1.99, 0.055]], 6); } } // prettier-ignore
    // the leaves of the great door, open
    g.at(1.36, F, -2.3, 78, 1, (g) => { g.ink('lacquer', 0x7c1812).box(-0.62, 0, 0, 1.24, 3.05, 0.09); if (g.close) for (let i = 0; i < 28; i++) g.ink('gilt').ball(-0.2 - (i % 4) * 0.28, 0.4 + ((i / 4) | 0) * 0.38, 0.05, 0.035, 0.035, 0.03, 5); }); // prettier-ignore
  });
  g.ink('wash', 0xe6dac0, { age: 0.3 })
    .box(0, F + 3.1, -2.2, 2.9, 1.0, 0.25)
    .ink('teak', 0x5a1a12)
    .box(0, F + 3.02, -2.2, 3.1, 0.12, 0.36, { under: true });
  if (P) g.at(0, F + 3.24, -2.0, 0, 1, (g) => g.tilt(8) && P.sign(g, name.hall, 2.3, 0.78, { back: 0x1a120e, ink: 0xe8c060, night: 0.6, thick: 0.07 })); // prettier-ignore
  // pillars: two of stone with a dragon round each, two of lacquer
  g.both((g) => {
    g.ink('granite', STONE).box(1.95, F, -0.45, 0.56, 0.3, 0.56).round([[0.19, F + 0.3], [0.19, F + 3.9]], 12, { at: [1.95, -0.45] }).box(5.15, F, -0.45, 0.5, 0.25, 0.5); // prettier-ignore
    g.ink('lacquer', RED).round(
      [
        [0.17, F + 0.25],
        [0.17, F + 3.9],
      ],
      12,
      { at: [5.15, -0.45] },
    );
    if (g.fine) g.at(1.95, F, -0.45, 0, 1, climbing);
    g.at(3.55, F + 3.55, -0.2, 0, 1, (g) => lantern(g, 0.36));
  });
  // beams in green, blue and gold, with carved boards that hang below them
  g.ink('paint', 0x1f5a5a, { glow: 0.5 }).box(0, F + 3.7, -0.45, 10.9, 0.36, 0.26, { under: true }).ink('gilt').box(0, F + 3.67, -0.45, 10.9, 0.05, 0.3, { under: true }).box(0, F + 4.05, -0.45, 10.9, 0.05, 0.3); // prettier-ignore
  if (g.close) for (let i = -8; i <= 8; i++) g.ink('paint', [0x8e261a, 0x2a5a9a, 0xb88a3a][(i + 9) % 3], { glow: 0.5 }).box(i * 0.6, F + 3.77, -0.31, 0.36, 0.22, 0.02); // prettier-ignore
  if (g.fine) for (const [a, b] of [[-5, -2.2], [-1.75, 1.75], [2.2, 5]]) for (const e of [a, b]) g.ink('gilt').tri([e, F + 3.67, -0.42], [e + (e === a ? 0.6 : -0.6), F + 3.67, -0.42], [e, F + 3.2, -0.42]).tri([e + (e === a ? 0.6 : -0.6), F + 3.67, -0.42], [e, F + 3.67, -0.42], [e, F + 3.2, -0.42]); // prettier-ignore
  // the roof, its gables, dragons and the pearl
  g.at(0, 0, -4.5, 0, 1, (g) => {
    const top = F + 4.1, d = 10.4, rise = 2.5; // prettier-ignore
    swallow(g, 12, d, top - 0.15, rise);
    for (const m of [-1, 1]) g.at(m * 5.4, 0, 0, 90, 1, (g) => g.ink('paint', RED, { age: 0.35, glow: 0.2 }).plate([[-4.6, top - 0.2], [4.6, top - 0.2], [2.3, top + 1.1], [0, top + rise + 0.4], [-2.3, top + 1.1]], -0.1, 0.2)); // prettier-ignore
    if (g.fine)
      for (const m of [0, 180]) g.at(0, top + rise + 0.35, 0, m, 1, (g) => g.at(-3.6, 0, 0, 0, 1, (g) => dragon(g, 2.9)));
    g.ink('lamp', 0xe83a20, { glow: 0.7 })
      .ball(0, top + rise + 0.95, 0, 0.2, 0.2, 0.2, 9)
      .ink('gilt')
      .ball(0, top + rise + 0.68, 0, 0.3, 0.07, 0.2, 8);
  });
}
/** the pillar of a town, in the place of the middle god: gilded wood with a bud for its head, silk of many colours and garlands about it */
function cityPillar(g) {
  const n = g.sides(18, 8);
  g.ink('granite', STONE).round([[0.42, 0], [0.42, 0.1], [0.3, 0.16], [0.3, 0.2]], n); // prettier-ignore
  g.ink('gilt').round([[0.2, 0.2], [0.24, 0.26], [0.16, 0.32], [0.15, 1.42], [0.21, 1.47], [0.21, 1.52], [0.13, 1.57], [0.17, 1.66], [0.13, 1.8], [0.05, 1.94], [0, 2.04]], n); // prettier-ignore
  [0xc8281e, 0xe8b020, 0x2f8a50, 0x2a5aa0, 0xe07aa0].forEach((c, i) => {
    const y = 0.52 + i * 0.13, m = 0.183 - i * 0.003; // prettier-ignore
    g.ink('cloth', c, { glow: 0.2 }).round([[0.155, y], [m, y + 0.02], [m, y + 0.11], [0.155, y + 0.13]], n); // prettier-ignore
  });
  if (!g.close) return;
  g.ink('cloth', 0xc8281e, { glow: 0.2 }).both((g) => g.at(0.07, 0.2, 0.19, 0, 1, (g) => g.box(0, 0, 0, 0.09, 0.36, 0.012))); // the ends of the silk
  for (const [y, c] of [[1.24, 0xf0a020], [1.33, 0xf4efe2]]) for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * PI; g.ink('plain', c).ball(0.18 * cos(a), y - 0.05 * Math.max(0, sin(a)), 0.18 * sin(a), 0.028, 0.028, 0.028, 6); } // prettier-ignore
}
/** what one sees through the great door */
function within(g, pillar) {
  if (!g.fine) return;
  const F = 0.36;
  g.at(0, F, 0, 0, 1, (g) => {
    // the niche with three gods, the table before it with its cloth, lights and gifts
    g.ink('lacquer', 0x5a1410).box(0, 0, -8.2, 5.4, 1.25, 1.2).ink('gilt').both((g) => g.box(2.5, 1.25, -7.75, 0.22, 2.3, 0.22).box(0.95, 1.25, -7.75, 0.1, 2.2, 0.1)).box(0, 3.45, -7.75, 5.6, 0.4, 0.3, { under: true }); // prettier-ignore
    g.ink('plain', 0x3a0f0c, { glow: 0.3 }).box(0, 1.25, -8.78, 5.2, 2.3, 0.05);
    [[0, 1.25, 0xa8741c, 0x1c1614], [-1.75, 1.05, 0x2a5a4a, 0xc8c0b0], [1.75, 1.05, 0x2c4270, 0x1c1614]].forEach(([x, k, c, b]) => (x || !pillar) && g.at(x, 1.25, -8.15, 0, k, (g) => god(g, c, b)));
    if (pillar) g.at(0, 1.25, -8.05, 0, 1, cityPillar); // prettier-ignore
    g.ink('lacquer', RED)
      .box(0, 0.95, -6.4, 3.8, 0.1, 0.95, { under: true })
      .both((g) => g.box(1.75, 0, -6.4, 0.16, 0.95, 0.8));
    g.ink('cloth', 0x8e1c16, { glow: 0.2 }).box(0, 0.25, -5.93, 3.5, 0.72, 0.03).ink('gilt').box(0, 0.86, -5.91, 3.5, 0.05, 0.02);
    if (g.close) for (const x of [-1.2, 0, 1.2]) g.ink('gilt').ball(x, 0.56, -5.92, 0.22, 0.2, 0.02, 10).ink('cloth', 0x2a6a8a, { glow: 0.3 }).ball(x, 0.56, -5.905, 0.12, 0.11, 0.02, 9); // prettier-ignore
    g.at(0, 1.05, -6.25, 0, 1, (g) => urn(g, 0.2, 14, 2));
    g.both((g) => {
      g.ink('gilt').round([[0.12, 1.05], [0.04, 1.1], [0.04, 1.25], [0.09, 1.28]], 8, { at: [0.85, -6.3] }).ink('plain', 0xa02418, { glow: 0.4 }).round([[0.05, 1.28], [0.05, 1.7], [0, 1.72]], 8, { at: [0.85, -6.3] }).ink('lamp', 0xffb050, { glow: 1 }).ball(0.85, 1.77, -6.3, 0.02, 0.05, 0.02, 5); // prettier-ignore
      if (g.close) for (let i = 0; i < 6; i++) g.ink('plain', 0xe88a20).ball(1.35 + (i % 3) * 0.12, 1.12 + (i > 2 ? 0.1 : 0), -6.35 + (i > 2 ? 0.04 : 0), 0.065, 0.06, 0.065, 7); // prettier-ignore
      // a small altar for others at each side
      g.ink('lacquer', 0x6a1812).box(4.55, 0, -6.6, 1.2, 1.0, 1.6).ink('gilt').box(5.18, 1.0, -6.6, 0.06, 1.7, 1.7);
      g.at(4.6, 1.0, -6.6, -90, 0.85, (g) => god(g, 0x3a4a8a, 0x1c1614));
      for (const [x, z] of [[1.7, -4.4], [3.3, -4.4], [1.7, -3.2]]) g.at(x, 3.55, z, x * 40, 1, (g) => coil(g, 0.42, 0.55)); // prettier-ignore
      g.at(2.6, 3.4, -5.6, 0, 1, (g) => lantern(g, 0.26));
    });
    g.at(0, 3.6, -3.7, 0, 1, (g) => coil(g, 0.55, 0.75));
    // where one kneels
    for (const x of [-0.75, 0, 0.75]) g.ink('cloth', x ? 0x8a2a20 : 0xb8862c, { glow: 0.4 }).box(x, 0, -4.75, 0.56, 0.12, 0.4);
  });
}
function wing(g) {
  g.ink('granite', STONE, { age: 0.4 }).box(0, -1, -4.6, 5.4, 1.25, 7.4);
  g.ink('wash', 0xdccfb2, { age: 0.55 })
    .box(0, 0.25, -4.6, 5.0, 3.0, 6.6)
    .ink('granite', STONE)
    .box(0, 0.25, -1.28, 5.0, 0.7, 0.06);
  g.ink('lacquer', 0x8a1f18).box(-1.1, 0.25, -1.29, 1.1, 2.2, 0.07);
  // two leaves with sunk panels and rings of brass
  if (g.fine)
    for (const m of [-1, 1]) {
      const x = -1.1 + m * 0.275;
      for (const [y, h] of [[0.3, 0.75], [1.12, 0.22], [1.42, 0.95]]) g.ink('lacquer', 0x5e1410).box(x, y, -1.255, 0.4, h, 0.012).ink('lacquer', 0x9a2a1e).box(x, y + 0.05, -1.25, 0.3, h - 0.1, 0.014); // prettier-ignore
      g.ink('plain', 0x1a0c0a).box(-1.1, 0.25, -1.252, 0.02, 2.2, 0.01).ink('bronze', 0xb08a40).ball(-1.1 + m * 0.08, 1.24, -1.235, 0.045, 0.045, 0.025, 8); // prettier-ignore
    }
  g.ink('granite', 0x6a7a70).box(-1.1, 2.45, -1.24, 1.4, 0.12, 0.12, { under: true });
  g.ink('room', 0x4a2a18, { seed: 0.7 }).quad([0.5, 1.2, -1.27], [1.7, 1.2, -1.27], [1.7, 2.3, -1.27], [0.5, 2.3, -1.27]);
  if (g.fine) for (let i = 0; i < 6; i++) g.ink('glaze', GREEN).box(0.6 + i * 0.2, 1.2, -1.24, 0.05, 1.1, 0.05);
  g.at(0, 0, -4.6, 0, 1, (g) => {
    for (const m of [-1, 1]) g.at(m * 2.4, 0, 0, 90, 1, (g) => g.ink('wash', 0xdccfb2, { age: 0.5 }).plate([[-3.3, 3.2], [3.3, 3.2], [0, 4.9]], -0.1, 0.2)); // prettier-ignore
    swallow(g, 5.6, 8, 3.2, 1.5, 0.35);
  });
}
/** where gold paper is burnt for those who have gone before: a small tower with six sides and a fire in it */
function oven(g) {
  const six = (L) => g.round(L, 6);
  g.ink('granite', STONE);
  six([[1.0, -0.5], [1.0, 0.3], [0.85, 0.3]]); // prettier-ignore
  g.ink('paint', RED, { age: 0.5, glow: 0.15 });
  six([[0.72, 0.3], [0.72, 1.7]]); // prettier-ignore
  g.ink('glaze', GREEN, { age: 0.3 });
  six([[0.98, 1.68], [0.98, 1.74], [0.5, 2.1]]); // prettier-ignore
  g.ink('wash', 0xe8d8b0, { age: 0.6 });
  six([[0.48, 2.05], [0.48, 2.7]]); // prettier-ignore
  g.ink('glaze', GREEN, { age: 0.3 });
  six([[0.72, 2.68], [0.72, 2.73], [0.12, 3.2]]); // prettier-ignore
  g.ink('gilt').ball(0, 3.3, 0, 0.12, 0.17, 0.12, 8);
  g.ink('plain', 0x120c0a)
    .box(0, 0.62, 0.6, 0.5, 0.62, 0.1)
    .ink('lamp', 0xff7a2a, { glow: 0.8 })
    .box(0, 0.66, 0.655, 0.36, 0.16, 0.01);
}
function gate(g, P, name) {
  g.both((g) => {
    g.ink('granite', STONE)
      .box(1.9, -0.6, 0, 0.6, 0.95, 0.6)
      .ink('lacquer', RED, { age: 0.3 })
      .box(1.9, 0.35, 0, 0.34, 3.1, 0.34);
    g.at(1.9, 2.75, 0.42, 0, 1, (g) => lantern(g, 0.26));
  });
  g.ink('paint', 0x1f5a5a, { glow: 0.6 })
    .box(0, 2.95, 0, 4.4, 0.3, 0.26, { under: true })
    .ink('gilt')
    .box(0, 3.25, 0, 4.5, 0.05, 0.3);
  for (const a of P ? [0, 180] : []) g.at(0, 2.35, 0, a, 1, (g) => g.at(0, 0, 0.1, 0, 1, (g) => P.sign(g, name.gate, 2.6, 0.56, { back: 0x8a1f16, ink: 0xf2d890, night: 0.7, thick: 0.05 }))); // prettier-ignore
  swallow(g, 4.9, 1.9, 3.3, 0.6, 0.3);
}

/** the whole of it: at [x, z] the middle of the steps, `turn` the way the front looks; `size` 1 = 21.6 m wide with its wings. name: what the boards
 *  over the door and at the gate say; pillar: the pillar of a town stands in the niche; id: for the folk, once in the country */
export function shrine(P, [cx, cz], turn, { size = 1, id = 'shrine', pillar = false, name = { hall: ['定光堂', 'ศาลเจ้าแสงธรรม'], gate: ['ศาลเจ้าแสงธรรม', '定光堂 · SERENE LIGHT'] } } = {}) {
  const a = (turn * PI) / 180, out = (x, z) => [cx + size * (x * cos(a) + z * sin(a)), cz + size * (z * cos(a) - x * sin(a))], h = P.ground(...out(0, 2)) + 0.03; // prettier-ignore
  const here = (g, f) => g.at(cx, h, cz, turn, size, f);
  P.part('shrine', { near: 110, close: 9 }, (g) => here(g, (g) => { hall(g, P, name); for (const m of [-1, 1]) g.at(m * 8.15, 0, 0, 0, 1, wing); })); // prettier-ignore
  P.part('shrine within', { near: 34, close: 5 }, (g) => here(g, (g) => within(g, pillar)));
  P.part('yard of the shrine', { near: 80, close: 7 }, (g) => {
    P.paving(g, [[-10.8, 0.2], [-10.8, 8.4], [10.8, 8.4], [10.8, 0.2]].map((p) => out(...p)), { mat: 'slabs', colour: 0xa89c88, ink: { age: 0.6 }, lift: 0.04 }); // prettier-ignore
    here(g, (g) => {
      const on = (x, z, t, f) => g.at(x, (P.ground(...out(x, z)) - h + 0.03) / size, z, t, 1, f);
      on(0, 4, 0, (g) => { g.ink('granite', STONE).box(0, 0, 0, 1.3, 0.28, 1.3); g.at(0, 0.28, 0, 0, 1, (g) => urn(g, 0.52, 34, 1)); }); // prettier-ignore
      for (const m of [-1, 1]) on(m * 2.9, 1.5, 0, (g) => lion(g, m));
      on(8.4, 5.4, -30, oven);
      for (const [x, z, k] of [[-9.6, 1.2, 0], [-6.2, 1.0, 1], [6.2, 1.0, 2], [9.8, 1.4, 3], [-9.9, 7.4, 4], [-4.9, 7.6, 5], [4.9, 7.6, 6]]) on(x, z, k * 50, (g) => plant(g, 1 + 0.15 * (k % 3), [0x8a4a2c, 0x2f5a6a, 0x3a6a4a][k % 3], k % 2 ? 0.8 : 0)); // prettier-ignore
      for (const m of [-1, 1])
        on(m * 8.2, 0.7, 0, (g) =>
          g
            .ink('teak', 0x5a2a1c, { age: 0.4 })
            .box(0, 0.4, 0, 1.7, 0.06, 0.4, { under: true })
            .both((g) => g.box(0.7, 0, 0, 0.08, 0.4, 0.34)),
        );
      on(0, 8.6, 0, (g) => gate(g, P, name));
      // tall candles in the open, a tree's worth of small lanterns on strings
      for (const m of [-1, 1]) on(m * 1.5, 3.6, 0, (g) => g.ink('gilt').round([[0.2, 0], [0.06, 0.08], [0.06, 0.5], [0.14, 0.56]], 9).ink('plain', 0xc02a1a, { glow: 0.5 }).round([[0.09, 0.56], [0.1, 1.5], [0, 1.52]], 9).ink('lamp', 0xffb050, { glow: 1 }).ball(0, 1.6, 0, 0.03, 0.08, 0.03, 6)); // prettier-ignore
      if (g.fine)
        for (const x of [-7, -3.6, 3.6, 7]) {
          const p = (t) => [x, 4.1 - 0.25 * t - 0.5 * 4 * t * (1 - t) * 0.5, 0.6 + 7.4 * t]; // prettier-ignore
          g.solid(false).ink('metal', 0x2a2a2a).tube(Array.from({ length: 6 }, (_, i) => [...p(i / 5), 0.01]), 3, { caps: false }); // prettier-ignore
          for (let i = 1; i < 6; i++) { const [X, Y, Z] = p(i / 6); g.at(X, Y, Z, 0, 1, (g) => lantern(g, 0.17)); } // prettier-ignore
          g.solid(true).ink('teak', 0x6a2a1c).box(x, -0.3, 8.0, 0.09, 4.2, 0.09);
        }
    });
  });
  const lamp = (x, y, z, s, c) => { const [X, Z] = out(x, z); P.lamp(X, h + y * size, Z, s, c, { spark: false }); }; // prettier-ignore
  lamp(0, 3.0, -5.6, 0.45, 0xffc890), lamp(-3.5, 3.2, 0.3, 0.22, 0xffa070), lamp(3.5, 3.2, 0.3, 0.22, 0xffa070), lamp(0, 3, 5, 0.3, 0xffc090), lamp(-6.5, 3, 5, 0.2, 0xffb080), lamp(6.5, 3, 5, 0.2, 0xffb080); // prettier-ignore
  const [ux, uz] = out(0, 4), [ox, oz] = out(8.4, 5.4), [ix, iz] = out(0, -6.2); // prettier-ignore
  P.smoke([[ux, h + 1.2 * size, uz, 0.8, 2], [ox, h + 3.3 * size, oz, 0.35, 2], [ix, h + 1.8 * size, iz, 0.4, 2]]); // prettier-ignore
  // the lane stays outside
  P.sound('chinese shrine', ix, h + 1.2, iz, { r: 22 });
  P.sound('still', ...((p) => [p[0], h + 1, p[1]])(out(0, 0)), { r: 12 });
  P.here(() => import('./devout.js').catch((e) => console.error('devout', e.message)));
  // those who come of an evening: sticks held before the urn, somebody on the cushions, an old couple on a bench
  guests(P, [cx, cz], [7, 21.5], (folk, say) => {
    const put = (x, z, look, o) => { const [X, Z] = out(x, z); say({ ...country(P, X, o.on ?? P.ground(X, Z) + 0.05, Z, turn + look), ...o, on: undefined }); }; // prettier-ignore
    put(-0.4, 5.3, 180, { id: id + ' 1', act: 'before the urn' });
    put(0.7, 5.5, 186, { id: id + ' 2', act: 'before the urn' });
    put(0, -4.55, 180, { id: id + ' 3', act: 'pray', on: h + 0.47 * size });
    put(-7.9, 0.72, 0, { id: id + ' 4', act: 'sit', sit: 0.46 * size });
    put(-8.6, 0.72, 0, { id: id + ' 5', act: 'sit', sit: 0.46 * size });
    put(7.6, 6.4, 40, { id: id + ' 6', act: 'stand' });
  });
  return { out, h };
}
