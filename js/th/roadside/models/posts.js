// What stands along every road: power poles, lamps, rails and kerbs, signs, kilometre stones, signals.
import {
  M,
  TINT,
  pick,
  shape,
  round,
  DIAMOND,
  OCTA,
  GIVE,
  SQUARE,
  print,
  STEEL,
  WHITE,
  BLACK,
  tube,
  stain,
  tuft,
} from './parts.js';
const CONC = 0xa9a59a;
// porcelain on a pin
function insulator(f, x, y, z, s = 1, col = 0x5a2c18) {
  f.ink(0x6d7274, M.steel).rod([x, y - 0.06 * s, z], [x, y + 0.05 * s, z], 0.012 * s, undefined, 5);
  f.ink(col, M.sheen).lathe([[0.035 * s, 0], [0.095 * s, 0.02 * s], [0.045 * s, 0.07 * s], [0.08 * s, 0.09 * s], [0.04 * s, 0.13 * s], [0.055 * s, 0.17 * s], [0.03 * s, 0.22 * s], [0, 0.23 * s]], 10, x, y, z); // prettier-ignore
}
// four spools one above the other on the road side, for the low-voltage wires
function spools(f, y, z, n = 4, gap = 0.2) {
  f.ink(0x6d7274, M.steel).box(0, y - 0.12, z + 0.02, 0.05, gap * (n - 1) + 0.28, 0.025);
  for (let i = 0; i < n; i++) {
    f.ink(0x6d7274, M.steel).box(0, y + i * gap - 0.055, z + 0.07, 0.035, 0.012, 0.1).box(0, y + i * gap + 0.05, z + 0.07, 0.035, 0.012, 0.1); // prettier-ignore
    f.ink(0xb9b2a4, M.sheen).lathe([[0.04, -0.045], [0.045, -0.02], [0.026, 0], [0.045, 0.02], [0.04, 0.045]], 9, 0, y + i * gap, z + 0.085); // prettier-ignore
  }
}
// the square concrete pole of the electricity board: tapered, with the row of holes linemen climb by
function shaft(f, h, a, b) {
  stain(f, 0, 0.1, 1.1, 0.9);
  tuft(f, 0, 0, a * 1.2, 22, 0.17);
  const t = b / a;
  f.ink(CONC, M.concrete).box(0, 0, 0, a, h, a * 0.82, { top: t, r: 0.03 });
  if (f.q < 2) {
    f.ink(0x1a1a19, M.dark);
    for (let i = 0; i < Math.floor(h / 0.62); i++) {
      const y = 0.9 + i * 0.6,
        w = (a / 2) * (1 - (1 - t) * (y / h));
      if (y > h - 0.4) break;
      for (const s of [-1, 1]) f.box(s * (w + 0.001), y, 0, 0.004, 0.035, 0.035);
    }
  }
  // number plate and the yellow and black band for drivers
  f.ink(0xd9b11c, M.paint).box(0, 1.25, 0, a * 0.975, 0.12, a * 0.8);
  f.ink(BLACK, M.paint)
    .box(0, 1.13, 0, a * 0.977, 0.12, a * 0.8)
    .box(0, 1.37, 0, a * 0.973, 0.12, a * 0.8);
  if (f.q < 2) print(f, 0, 2.0, a * 0.41 * (1 - (1 - t) * (2 / h)) + 0.004, 0.17, 0.065, 2, 'tag', 24);
}
const arm = (f, y, z0, z1, x = 0.12) => {
  f.ink(0x7b8183, M.steel).box(x, y, (z0 + z1) / 2, 0.075, 0.1, z1 - z0, { r: 0.006 });
  if (f.q < 2) for (const s of [-1, 1]) f.rod([x, y - 0.55, s * 0.06], [x, y + 0.02, s * 0.62], 0.014, undefined, 4);
};
const mv = (f) => {
  arm(f, 10.42, -1.2, 1.2);
  for (const z of [-1.05, -0.4, 0.4, 1.05]) insulator(f, 0.12, 10.58, z, 1.3);
};
export const POSTS = {
  // the city's pole: high voltage above, the low-voltage arm, and the thick bundle of cables on its hooks (js/mod/cables.js knows the heights)
  pole: (f) => {
    shaft(f, 11.2, 0.32, 0.19);
    mv(f);
    arm(f, 9.36, -0.45, 1.05, 0.11);
    for (const z of [-0.35, 0.1, 0.55, 0.9]) insulator(f, 0.11, 9.47, z, 0.7, 0xb9b2a4);
    f.ink(0x7b8183, M.steel).box(0, 7.55, 0.2, 0.06, 1.05, 0.05).box(0, 8.0, 0.29, 0.05, 0.03, 0.22).box(0, 7.7, 0.29, 0.05, 0.03, 0.22);
    // splice boxes slung in the bundle, hanks of spare cable, what has been screwed on over the years
    f.ink(0x1b1c1f, M.plastic).rod([0.5, 7.75, 0.32], [1.05, 7.72, 0.33], 0.09, undefined, 9, true).rod([-1.2, 7.9, 0.33], [-0.75, 7.88, 0.32], 0.07, undefined, 9, true);
    for (const [x, y, z, r, n] of [[0.05, 7.0, 0.3, 0.34, 3], [-0.12, 6.85, 0.33, 0.27, 2], [0.42, 7.3, 0.34, 0.24, 2]])
      for (let k = 0; k < n; k++) {
        const c = Array.from({ length: 19 }, (_, i) => [x + Math.cos(i * 0.349) * (r + k * 0.022), y + Math.sin(i * 0.349) * (r * 1.12 + k * 0.02), z + k * 0.018]);
        f.ink(0x17181b, M.rubber).tube(c, 0.012, 5);
      }
    f.ink(0x9aa0a2, M.paint).box(0.02, 5.7, 0.22, 0.34, 0.46, 0.2, { r: 0.012 }).ink(0x24272a, M.plastic).box(-0.24, 5.95, 0.06, 0.2, 0.34, 0.16, { r: 0.012 });
    f.ink(0x2a2c30, M.rubber).tube([[0.17, 0, 0.05], [0.165, 3, 0.05], [0.14, 5.8, 0.08]], 0.028, 7).tube([[-0.17, 0, 0.0], [-0.15, 4, 0.0], [-0.13, 7.6, 0.1]], 0.018, 6);
    f.ink(CONC, M.concrete).box(0, 0, 0, 0.52, 0.09, 0.48, { r: 0.02, top: 0.86 });
  }, // prettier-ignore
  // the same out of town: three high wires, four low ones on spools, a thin telephone line
  poleOpen: (f) => {
    shaft(f, 11.2, 0.3, 0.18);
    mv(f);
    spools(f, 8.5, 0.1);
    f.ink(0x7b8183, M.steel).box(0, 6.75, 0.14, 0.05, 0.2, 0.05).box(0, 6.8, 0.22, 0.04, 0.025, 0.18);
    f.ink(0x2a2c30, M.rubber).tube([[0.15, 0, 0.03], [0.15, 3, 0.03], [0.12, 8.4, 0.05]], 0.014, 5);
  }, // prettier-ignore
  // village streets: a low pole with spools only
  poleLow: (f) => {
    shaft(f, 8.2, 0.24, 0.15);
    spools(f, 7.2, 0.08);
    f.ink(0x7b8183, M.steel).box(0, 6.2, 0.1, 0.04, 0.16, 0.05).box(0, 6.24, 0.16, 0.035, 0.022, 0.14);
    f.ink(0x9aa0a2, M.paint)
      .box(0.0, 1.7, 0.13, 0.2, 0.28, 0.12, { r: 0.01 })
      .ink(0xdfe6e8, M.glass)
      .disc(0, 1.86, 0.192, 0.06, 0, 12);
  },
  // two transformers on a platform, for between the arms of a pole
  trafo: (f) => {
    f.ink(0x7b8183, M.steel).box(0, 6.88, 0.55, 2.1, 0.1, 0.09).box(0, 6.88, 0.85, 2.1, 0.1, 0.09).box(0, 6.88, 0.25, 2.1, 0.1, 0.09);
    for (const x of [-0.7, 0.7]) f.rod([x, 6.0, 0.12], [x, 6.9, 0.85], 0.03, undefined, 5).box(x, 6.98, 0.55, 0.08, 0.05, 0.75);
    for (const x of [-0.6, 0.52]) {
      f.ink(0x9aa2a3, M.paint).lathe([[0.36, 0], [0.38, 0.04], [0.38, 0.92], [0.4, 0.94], [0.4, 0.98], [0.3, 1.06], [0, 1.08]], 18, x, 7.02, 0.55);
      if (f.q < 2) for (let i = 0; i < 9; i++) f.push().move(x, 7.1, 0.55).turn((i / 9) * 6.283).box(0.42, 0, 0, 0.1, 0.74, 0.035).pop();
      for (const u of [-0.17, 0, 0.17]) insulator(f, x + u, 8.08, 0.55 + u * 0.4, 1.1);
      for (const u of [-0.12, 0.12]) insulator(f, x + u, 7.7, 0.98, 0.5, 0xb9b2a4);
      print(f, x, 7.45, 0.935, 0.26, 0.1, 2, 'tag', 23);
    }
    f.ink(0x9aa0a2, M.paint).box(0, 5.6, 0.32, 0.55, 0.85, 0.32, { r: 0.015 });
    for (const [x, z] of [[-0.6, 0.55], [0.52, 0.6]]) f.ink(0x1b1c1f, M.rubber).tube([[x, 8.35, z], [x * 0.6, 8.9, z * 0.7], [x * 0.3, 9.9, 0.3], [0.12, 10.6, 0.4]], 0.011, 4);
  }, // prettier-ignore
  // a lamp on a power pole: bent pipe and a small head
  tubeLight: (f) => {
    f.ink(0x8b9092, M.steel).tube([[0, 7.0, 0.1], [0, 7.35, 0.25], [0, 7.55, 0.8], [0, 7.6, 1.5]], 0.026, 7);
    f.ink(0xb9bfc1, M.paint).box(0, 7.54, 1.78, 0.2, 0.07, 0.6, { r: 0.02, topZ: 0.9 });
    f.ink(0xffffff, M.lamp).box(0, 7.525, 1.8, 0.13, 0.016, 0.46);
  }, // prettier-ignore
  lowLight: (f) => {
    f.ink(0x8b9092, M.steel).tube([[0, 5.6, 0.08], [0, 5.9, 0.2], [0, 6.05, 0.7], [0, 6.08, 1.1]], 0.022, 6);
    f.ink(0xb9bfc1, M.paint).box(0, 6.02, 1.34, 0.16, 0.06, 0.46, { r: 0.018 });
    f.ink(0xffffff, M.lamp).box(0, 6.006, 1.35, 0.11, 0.014, 0.36);
  }, // prettier-ignore
  // main road lamp: tapered column, long arm over the road, short one over the pavement
  lamp: (f) => {
    column(f);
    head(f, 1, 9.2, 2.9);
    f.ink(0x868d90, M.steel).tube([[0, 5.2, 0], [0, 5.5, -0.35], [0, 5.62, -1.05]], 0.03, 6);
    f.ink(0x9aa0a2, M.paint).box(0, 5.58, -1.3, 0.2, 0.07, 0.5, { r: 0.02 }).ink(0xffffff, M.lamp).box(0, 5.565, -1.32, 0.14, 0.016, 0.38);
  }, // prettier-ignore
  // the open highway: the arm over the road only
  lampOpen: (f) => {
    column(f);
    head(f, 1, 9.2, 2.6);
  },
  // two arms, for the strip in the middle
  lamp2: (f) => {
    column(f);
    head(f, 1, 9.2, 2.4);
    head(f, -1, 9.2, 2.4);
  },
  lampSwan: (f) => ornate(f, 'swan'),
  lampNaga: (f) => ornate(f, 'naga'),
  lampLotus: (f) => ornate(f, 'lotus'),
  // four metres of steel guard rail; the posts stay upright on a slope
  rail: (f) => {
    const y = 0.72,
      S = [[0, 0.155], [0.02, 0.15], [0.075, 0.1], [0.075, 0.062], [0.012, 0.018], [0.012, -0.018], [0.075, -0.062], [0.075, -0.1], [0.02, -0.15], [0, -0.155]];
    f.ink(STEEL, M.steel);
    const pts = f.q < 2 ? S : [S[0], S[2], S[4], S[7], S[9]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [z0, v0] = pts[i],
        [z1, v1] = pts[i + 1];
      f.quad([-2.02, y + v1, 0.12 + z1], [2.02, y + v1, 0.12 + z1], [2.02, y + v0, 0.12 + z0], [-2.02, y + v0, 0.12 + z0]);
    }
    for (const x of [-1, 1]) {
      f.ink(0x9ca1a4, M.steel).lathe([[0.058, 0], [0.058, 0.88], [0.04, 0.9], [0, 0.905]], 9, x, 0, 0).box(x, y - 0.1, 0.09, 0.09, 0.2, 0.1);
      if (f.q === 0) f.ink(0x7b8082, M.steel).disc(x, y, 0.137, 0.02, 0, 6);
      f.ink(0xf2b41c, M.reflex).box(x, 0.9, 0.02, 0.09, 0.075, 0.012, { sides: 63 });
    }
    if (f.q === 0) for (const v of [-0.08, 0.08]) for (const x of [-1.96, 1.96]) f.ink(0x7b8082, M.steel).disc(x, y + v, 0.198, 0.013, 0, 6);
  }, // prettier-ignore
  railEnd: (f) => {
    f.ink(STEEL, M.steel);
    f.sheet([-0.5, 0.56, 0.17], [0.35, 0.56, 0.1], [0.35, 0.88, 0.1], [-0.5, 0.88, 0.17], 6, 4, (u, v) => [0, 0, u * u * -0.16 + 0.03 * Math.cos(v * 12.6)]);
    f.lathe([[0.058, 0], [0.058, 0.9], [0, 0.905]], 9, -0.1, 0, 0);
    f.ink(0xd9b11c, M.reflex).box(0.36, 0.56, -0.06, 0.012, 0.32, 0.12);
  }, // prettier-ignore
  // concrete barrier, 3 m
  jersey: (f) => {
    for (let i = 0; i < 4; i++) {
      f.ink(i % 2 ? 0x1c1d1f : 0xdcdad0, M.paint);
      const x0 = -1.5 + i * 0.75,
        x1 = x0 + 0.75,
        S = [[0.3, 0], [0.3, 0.08], [0.17, 0.3], [0.09, 0.82], [-0.09, 0.82], [-0.17, 0.3], [-0.3, 0.08], [-0.3, 0]];
      for (let k = 0; k + 1 < S.length; k++) f.quad([x0, S[k][1], S[k][0]], [x1, S[k][1], S[k][0]], [x1, S[k + 1][1], S[k + 1][0]], [x0, S[k + 1][1], S[k + 1][0]]);
    }
    f.ink(CONC, M.concrete);
    for (const s of [-1, 1]) f.plate([[-0.3, 0], [0.3, 0], [0.17, 0.3], [0.09, 0.82], [-0.09, 0.82], [-0.17, 0.3]].map(([a, b]) => [a, b]), 0, 0.001);
  }, // prettier-ignore
  // two metres of kerb: one painted black, one white (or the colour of the copy)
  kerb: (f) => {
    f.ink(TINT, M.paint).box(-0.5, 0, 0, 1, 0.16, 0.2, { r: 0.025, topZ: 0.9, top: 1 });
    f.ink(WHITE, M.paint).box(0.5, 0, 0, 1, 0.16, 0.2, { r: 0.025, topZ: 0.9, top: 1 });
  },
  // the white posts with a black band that lead round every bend and past every culvert
  guide: (f) => {
    f.ink(WHITE, M.paint).box(0, 0, 0, 0.13, 0.98, 0.13, { r: 0.018 });
    f.ink(BLACK, M.paint).box(0, 0.6, 0, 0.133, 0.2, 0.133);
    f.ink(0xf2701c, M.reflex).box(0, 0.67, 0, 0.137, 0.065, 0.05).box(0.0, 0.67, 0, 0.05, 0.065, 0.137);
  },
  chevron: (f) => bend(f, 48),
  chevronL: (f) => bend(f, 49),
  signRound: (f) => plate(f, round(f.q ? 14 : 24), 0.36, 2.35),
  signWarn: (f) => plate(f, DIAMOND, 0.53, 2.3),
  signSquare: (f) => plate(f, SQUARE, 0.36, 2.3),
  signStop: (f) => plate(f, OCTA, 0.38, 2.35),
  signGive: (f) => plate(f, GIVE, 0.46, 2.35),
  // the big square boards of the highway: "dangerous bend", "low gear", "beware of wild elephants"
  signBig: (f) => {
    for (const x of [-0.42, 0.42]) stake(f, x, 2.75);
    f.ink(0x9aa0a2, M.steel).box(0, 1.5, 0.075, 1.2, 1.2, 0.02);
    f.ink(0xffffff, pick('plate')).face(0, 2.1, 0.09, 1.2, 1.2, 2);
  },
  // thin round posts of the town
  townRound: (f) => plate(f, round(f.q ? 14 : 24), 0.3, 2.5, true),
  townSquare: (f) => plate(f, SQUARE, 0.31, 2.5, true),
  // where the road goes: a board on two posts, painted with the names of the real towns
  board: (f) => {
    for (const x of [-1.15, 1.15]) stake(f, x, 3.35, 0.16);
    f.ink(0x9aa0a2, M.steel).box(0, 1.55, 0.1, 3.4, 1.7, 0.03);
    for (const y of [1.8, 2.4, 3.0]) f.box(0, y, 0.07, 3.3, 0.06, 0.04);
    f.ink(0xffffff, pick('guide')).face(0, 2.4, 0.118, 3.36, 1.66, 2);
  },
  // the same over the lanes, on a mast with an arm
  gantry: (f) => {
    f.ink(0x9aa0a2, M.steel).lathe([[0.32, 0], [0.32, 0.05], [0.2, 0.08], [0.15, 7.9], [0, 7.95]], 16);
    f.ink(CONC, M.concrete).box(0, 0, 0, 1.0, 0.28, 1.0, { r: 0.03 });
    f.ink(0x9aa0a2, M.steel);
    for (const y of [6.05, 7.5]) f.rod([0, y, 0], [0, y, 6.9], 0.08, 0.06, 9);
    for (let i = 0; i < 7; i++) f.rod([0, i % 2 ? 6.05 : 7.5, 0.4 + i * 0.95], [0, i % 2 ? 7.5 : 6.05, 1.35 + i * 0.95], 0.03, undefined, 5);
    f.box(-0.12, 5.6, 4.7, 0.04, 2.3, 4.6);
    for (const y of [6.05, 7.5]) f.box(-0.09, y - 0.04, 4.7, 0.1, 0.08, 4.4);
    f.ink(0xffffff, pick('guide')).face(-0.145, 6.75, 4.7, 4.56, 2.26, 1);
  }, // prettier-ignore
  // the number of the highway on a plate of its own
  shield: (f) => {
    stake(f, 0, 2.5);
    f.ink(0x9aa0a2, M.steel).box(0, 1.8, 0.065, 0.62, 0.62, 0.012);
    f.ink(0x000000, pick('stone')).face(0, 2.11, 0.074, 0.62, 0.62, 2, [0, 0.5, 1, 1]);
  },
  // kilometre stone: how far on its two flanks, the number to the road
  stone: (f) => {
    // upright flanks under a round arch
    const S = (k) => [[-0.27 * k, 0.42], [0.27 * k, 0.42], ...Array.from({ length: 15 }, (_, i) => [0.265 * k * Math.cos((i / 14) * Math.PI), 0.72 + 0.28 * Math.sin((i / 14) * Math.PI)])];
    f.ink(WHITE, M.concrete).plate(S(1), 0, 0.34);
    // in two parts, so that its shade is measured where the lettering ends as well: no line there
    f.plate([[-0.27, 0], [0.27, 0], [0.27, 0.42], [-0.27, 0.42]], 0, 0.34);
    f.ink(CONC, M.concrete).box(0, 0, 0, 0.78, 0.1, 0.6, { r: 0.02 });
    const uv = (x, y) => [0.5 + x / 0.56, 0.5 + 0.5 * ((y - 0.42) / 0.56)];
    f.ink(WHITE, pick('stone')); // a colour of its own: painted on the stone (shade.js)
    const P = S(0.985).map(([x, y]) => [x, 0.42 + (y - 0.42) * 0.96]); // the print ends at 0.98
    for (let i = 1; i + 1 < P.length; i++) {
      const t = [P[0], P[i], P[i + 1]];
      f.tri(...t.map(([x, y]) => [x, y, 0.174]), null, t.map(([x, y]) => uv(x, y)));
    }
    for (const [x, to] of [[0.2735, 0], [-0.2735, 1]]) f.face(x, 0.5, 0, 0.34, 0.42, to, [0, 0, 1, 0.5]);
    f.ink(WHITE, M.concrete);
    for (const [x, to] of [[0.2735, 0], [-0.2735, 1]]) f.face(x, 0.145, 0, 0.34, 0.29, to, [-0.17, 0, 0.17, 0.29]);
  }, // prettier-ignore
  // name of a village or river: a long plate on two posts
  village: (f) => {
    for (const x of [-0.85, 0.85]) stake(f, x, 1.95);
    f.ink(0x9aa0a2, M.steel).box(0, 1.35, 0.065, 2.4, 0.6, 0.015);
    f.ink(0xffffff, pick('strip')).face(0, 1.65, 0.075, 2.4, 0.6, 2).face(0, 1.65, 0.063, 2.4, 0.6, 3);
  },
  // the name of a soi, on a thin post at its mouth
  soi: (f) => {
    // the plate rides on the post, held by a clamp, so that nothing runs through the name
    f.ink(0x3a4042, M.paint).lathe([[0.09, 0], [0.09, 0.03], [0.05, 0.05], [0.04, 2.2], [0, 2.2]], 12); // prettier-ignore
    f.ink(0x8f9698, M.steel).box(0, 2.14, 0, 0.3, 0.085, 0.075, { r: 0.01 }).box(0, 2.205, 0, 1.72, 0.022, 0.06);
    f.ink(0x0d3a7c, M.paint).box(0, 2.22, 0.0, 1.7, 0.44, 0.045, { r: 0.01 });
    f.ink(0xffffff, pick('strip')).face(0, 2.44, 0.025, 1.66, 0.415, 2).face(0, 2.44, -0.025, 1.66, 0.415, 3);
  },
  // traffic lights: a mast with an arm and a count-down, and the plain post on the far side
  signal: (f) => {
    striped(f, 2.1);
    f.ink(0x868d90, M.steel).lathe([[0.09, 2.1], [0.07, 6.3], [0, 6.34]], 12).tube([[0, 6.0, 0], [0, 6.25, 0.6], [0, 6.35, 5.9]], [0.06, 0.06, 0.042], 8).rod([0, 4.6, 0], [0, 6.24, 1.6], 0.022, undefined, 5);
    lights(f, -0.1, 2.5, 0.3);
    lights(f, -0.1, 5.1, 3.0);
    lights(f, -0.1, 5.12, 5.5);
    count(f, -0.1, 5.9, 4.3);
    f.ink(0x8f9698, M.paint).box(0.05, 0, -0.55, 0.5, 1.35, 0.4, { r: 0.015 }).ink(0x3b4143, M.dark).box(0.05, 0.1, -0.347, 0.01, 1.15, 0.006).ink(0x9aa0a2, M.chrome).box(0.12, 0.7, -0.345, 0.02, 0.1, 0.02);
  }, // prettier-ignore
  signal2: (f) => {
    striped(f, 2.1);
    f.ink(0x868d90, M.steel).lathe([[0.08, 2.1], [0.065, 3.7], [0, 3.74]], 12);
    lights(f, -0.1, 2.55, 0);
    count(f, -0.1, 4.02, 0);
  }, // prettier-ignore
};
// a square concrete post, white with a black foot, as the highway department sets them
function stake(f, x, h, a = 0.12) {
  f.ink(WHITE, M.paint).box(x, 0.45, 0, a, h - 0.45, a, { r: 0.012 });
  f.ink(BLACK, M.paint).box(x, 0, 0, a * 1.01, 0.45, a * 1.01);
}
function plate(f, pts, r, y, town = false) {
  if (town)
    f.ink(0xc9cccb, M.steel).lathe([[0.036, 0], [0.034, y + r * 0.8], [0, y + r * 0.8 + 0.02]], 9); // prettier-ignore
  else stake(f, 0, y + r * 0.86);
  const z = town ? 0.042 : 0.066;
  f.ink(0x9aa0a2, M.steel);
  const back = (k) => shape(f, 0, y, z, r * k, pts, 3);
  back(1);
  if (f.q === 0)
    f.box(0, y + r * 0.4, z - 0.02, r * 1.1, 0.035, 0.018).box(0, y - r * 0.4 - 0.03, z - 0.02, r * 1.1, 0.035, 0.018);
  f.ink(0xffffff, pick('plate'));
  shape(f, 0, y, z + 0.008, r, pts, 2);
}
function bend(f, i) {
  stake(f, 0, 1.75, 0.1);
  f.ink(0x9aa0a2, M.steel).box(0, 0.98, 0.055, 0.6, 0.72, 0.012);
  print(f, 0, 1.34, 0.069, 0.6, 0.72, 2, 'plate', i);
  return f;
}
function column(f) {
  f.ink(0x868d90, M.steel).lathe([[0.2, 0], [0.2, 0.03], [0.13, 0.05], [0.125, 1.15], [0.1, 1.2], [0.05, 9.2]], 12); // prettier-ignore
  f.ink(CONC, M.concrete).box(0, 0, 0, 0.55, 0.03, 0.55, { r: 0.01 });
  if (f.q) return;
  f.ink(0x757c7f, M.steel).box(0, 0.45, 0.122, 0.12, 0.42, 0.02, { r: 0.006 });
  for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) f.lathe([[0.018, 0.03], [0.018, 0.075], [0, 0.08]], 6, x, 0, z); // prettier-ignore
}
function head(f, s, y, reach) {
  f.ink(0x868d90, M.steel).tube([[0, y - 0.15, 0], [0, y + 0.45, s * 0.25], [0, y + 0.72, s * 0.9], [0, y + 0.82, s * reach]], [0.05, 0.048, 0.042, 0.036], 7); // prettier-ignore
  f.ink(0x9aa0a2, M.paint).hull([[-0.14, 0, 0.3, 0.045], [-0.1, 0, 0.42, 0.06], [0.1, 0, 0.42, 0.06], [0.14, 0, 0.3, 0.045]].map(([x, h, w, k]) => [x, y + 0.84 + h, w, k, s * (reach + 0.3)]), 10); // prettier-ignore
  f.ink(0xffffff, M.lamp).box(0, y + 0.775, s * (reach + 0.32), 0.2, 0.012, 0.6);
}
// the festive lamps of provincial towns: fluted post, gilded scrolls, two hanging lanterns and a creature on top
function ornate(f, top) {
  const G = 0xc8942a;
  f.ink(0x1f4a34, M.paint).lathe([[0.34, 0], [0.34, 0.12], [0.27, 0.16], [0.25, 0.5], [0.3, 0.55], [0.2, 0.62], [0.13, 0.72], [0.105, 0.8], [0.085, 5.2]], 12); // prettier-ignore
  f.ink(G, M.gold);
  for (const y of [0.52, 0.74, 2.2, 5.1]) f.lathe([[0.1, 0], [0.16, 0.03], [0.16, 0.06], [0.1, 0.09]], 12, 0, y, 0); // prettier-ignore
  for (let i = 0; i < 6; i++) f.push().turn((i / 6) * 6.283).plate([[0.12, 5.18], [0.24, 5.3], [0.2, 5.46], [0.1, 5.3]], 0, 0.02).pop(); // prettier-ignore
  for (const s of [-1, 1]) {
    const curl = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        a = t * 4.6;
      curl.push([0, 5.0 + 0.62 * Math.sin(Math.min(t * 1.9, 1) * 1.57) - (t > 0.53 ? 0.16 * (1 - Math.cos(a - 2.44)) : 0), s * (0.08 + 1.05 * Math.min(1, t * 1.35) - (t > 0.74 ? 0.2 * Math.sin(a - 3.4) : 0))]);
    }
    f.ink(G, M.gold).tube(curl, 0.03, 7).tube([[0, 4.55, s * 0.09], [0, 4.7, s * 0.45], [0, 5.35, s * 0.72]], 0.018, 6).rod([0, 5.45, s * 1.02], [0, 5.12, s * 1.02], 0.012, undefined, 5);
    f.lathe([[0.03, 0.36], [0.2, 0.3], [0.22, 0.26], [0.17, 0.26]], 10, 0, 4.84, s * 1.02).lathe([[0.02, -0.16], [0.07, -0.1], [0.13, -0.02], [0.15, 0]], 10, 0, 4.84, s * 1.02);
    f.ink(0xffffff, M.lamp).lathe([[0.13, 0], [0.18, 0.1], [0.19, 0.2], [0.17, 0.27]], 10, 0, 4.84, s * 1.02);
    f.lamp(0, 5.0, s * 1.02, 1.4);
  } // prettier-ignore
  f.ink(G, M.gold);
  if (top === 'lotus') {
    for (const [n, r, h, o] of [[8, 0.2, 0.34, 0.26], [6, 0.13, 0.46, 0.1]])
      for (let i = 0; i < n; i++) f.push().move(0, 5.34, 0).turn(((i + (n === 6 ? 0.5 : 0)) / n) * 6.283).tilt(0, -o).plate([[0.02, 0], [r * 0.75, 0.1], [r * 0.8, h * 0.5], [r * 0.45, h], [0.05, h * 0.55]], 0, 0.03).pop();
    f.lathe([[0.1, 5.3], [0.14, 5.42], [0.06, 5.75], [0, 5.98]], 10);
  } else if (top === 'swan') {
    f.at(0, 5.3, 0, Math.PI / 2, () => {
      f.lathe([[0.1, 0], [0.14, 0.05], [0.05, 0.1]], 10);
      f.hull([[-0.42, 0.42, 0.02, 0.03], [-0.25, 0.34, 0.09, 0.07], [0, 0.28, 0.13, 0.12], [0.18, 0.32, 0.1, 0.12], [0.28, 0.42, 0.05, 0.07]], 9);
      f.tube([[0.22, 0.36, 0], [0.38, 0.5, 0], [0.38, 0.68, 0], [0.28, 0.82, 0], [0.3, 0.95, 0], [0.42, 0.97, 0]], [0.06, 0.05, 0.04, 0.035, 0.05, 0.03], 8).rod([0.42, 0.97, 0], [0.56, 0.93, 0], 0.025, 0.004, 6).rod([0.3, 1.0, 0], [0.24, 1.2, 0], 0.02, 0.003, 5);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.quad([0.12 - i * 0.07, 0.34, s * 0.1], [0.0 - i * 0.07, 0.34, s * 0.11], [-0.22 - i * 0.1, 0.72 - i * 0.1, s * (0.3 + i * 0.02)], [-0.08 - i * 0.1, 0.82 - i * 0.1, s * (0.27 + i * 0.02)]);
      for (let i = 0; i < 5; i++) f.rod([-0.35, 0.4, (i - 2) * 0.015], [-0.62 - (i % 2) * 0.08, 0.66 + i * 0.05, (i - 2) * 0.05], 0.022, 0.004, 5);
    });
  } else
    f.at(0, 5.3, 0, Math.PI / 2, () => {
      f.lathe([[0.1, 0], [0.14, 0.05], [0.05, 0.1]], 10);
      const p = [];
      for (let i = 0; i <= 20; i++) p.push([-0.4 + i * 0.036 + 0.05 * Math.sin(i * 0.9), 0.14 + 0.09 * Math.sin(i * 0.95) + (i > 12 ? (i - 12) * 0.075 : 0), 0.05 * Math.cos(i * 0.95)]);
      f.tube(p, p.map((_, i) => 0.02 + 0.045 * Math.sin((i / 20) * 2.6)), 8);
      const [x, y] = p.at(-1);
      f.hull([[x - 0.02, y, 0.05, 0.06], [x + 0.08, y + 0.04, 0.07, 0.07], [x + 0.2, y + 0.02, 0.05, 0.04], [x + 0.3, y + 0.03, 0.02, 0.02]], 8).rod([x + 0.05, y + 0.1, 0], [x - 0.02, y + 0.36, 0], 0.045, 0.004, 5);
      for (let i = 0; i < 7; i++) f.rod([p[12 + i][0] - 0.03, p[12 + i][1], 0], [p[12 + i][0] - 0.12, p[12 + i][1] + 0.08, 0], 0.02, 0.003, 4);
    }); // prettier-ignore
}
const striped = (f, h) => {
  for (let i = 0; i < 5; i++) f.ink(i % 2 ? 0xe8e8e4 : BLACK, M.paint).lathe([[0.095, (i * h) / 5], [0.095, ((i + 1) * h) / 5]], 12); // prettier-ignore
  f.ink(CONC, M.concrete).box(0, 0, 0, 0.5, 0.06, 0.5, { r: 0.01 });
};
// a signal head looking down the road to -x: three lenses with their hoods on a black board with a white edge
function lights(f, x, y, z) {
  f.ink(0x101113, M.plastic).box(x + 0.1, y, z, 0.17, 1.06, 0.36, { r: 0.03 });
  f.ink(0xdedfda, M.paint)
    .box(x + 0.034, y - 0.11, z, 0.012, 1.28, 0.6)
    .ink(0x101113, M.paint)
    .box(x + 0.026, y - 0.085, z, 0.012, 1.23, 0.55);
  f.always(() => {
    [0, 1, 2].forEach((k) => {
      const h = y + 0.88 - k * 0.35,
        n = f.q > 1 ? 6 : 16,
        p = (i, r, d = 0) => [x + 0.008 - d, h + Math.sin((i / n) * 6.2832) * r, z + Math.cos((i / n) * 6.2832) * r];
      f.ink(0xffffff, M.lens);
      for (let i = 0; i < n; i++) f.tri([x + 0.002, h, z], p(i, 0.145), p(i + 1, 0.145), null, [[k, 0], [k, 0], [k, 0]]);
      if (f.q < 2) {
        f.ink(0x101113, M.plastic);
        for (let i = -1; i < n / 2 + 1; i++) f.quad(p(i, 0.155), p(i + 1, 0.155), p(i + 1, 0.15, 0.22), p(i, 0.15, 0.22));
      }
    }); // prettier-ignore
  });
}
function count(f, x, y, z) {
  f.ink(0x101113, M.plastic).box(x + 0.09, y - 0.33, z, 0.13, 0.66, 0.94, { r: 0.02 });
  f.always(() => f.ink(0xffffff, M.digits).quad([x + 0.022, y - 0.28, z - 0.42], [x + 0.022, y - 0.28, z + 0.42], [x + 0.022, y + 0.28, z + 0.42], [x + 0.022, y + 0.28, z - 0.42], null, [[0, 0], [2, 0], [2, 1], [0, 1]])); // prettier-ignore
}
