// Round the empty plots of a town, 3 m a piece: bare concrete blocks between posts, old roofing iron on a frame, and the board of whoever wants
// to be rid of the land. Front is +z, to the street.
import { M, TINT, rnd, sign, tuft } from './parts.js';
const MORTAR = 0xa09a8e,
  RUST = [0x8a5a3c, 0xa7a9a6, 0x9aa09e, 0x7d4a30, 0xb0b2ae];
export const PLOTS = {
  wallBlock: (f) => {
    const R = rnd(81),
      H = 1.8;
    f.ink(0xa39d92, M.concrete).box(-1.5, -0.35, 0, 0.16, H + 0.47, 0.16, { r: f.q ? 0 : 0.012 });
    f.ink(TINT, M.concrete).box(0, -0.35, 0, 2.86, H + 0.35, 0.09);
    // the courses: 20 cm high, 40 long, each half a block on
    if (f.q < 2)
      for (const z of [-0.0465, 0.0465]) {
        f.ink(MORTAR, M.concrete);
        for (let k = 1; k < 9; k++) f.box(0, k * 0.2 - 0.006, z, 2.84, 0.012, 0.003, { sides: 63 });
        if (f.q === 0)
          for (let k = 0; k < 9; k++)
            for (let x = -1.2 + (k % 2) * 0.2; x < 1.42; x += 0.4) f.box(x, k * 0.2, z, 0.012, 0.2, 0.003);
      }
    // mortar that ran out of the top course
    f.ink(0x9b958a, M.concrete).box(0, H, 0, 2.86, 0.035, 0.13);
    if (f.q < 2) {
      tuft(f, R.in(-1, 1), 0.16, 0.4, 14, 0.26);
      tuft(f, R.in(-1, 1), 0.14, 0.3, 10, 0.2);
    }
  },
  wallIron: (f) => {
    const R = rnd(82),
      N = [12, 4, 1, 1][f.q];
    let x = -1.5;
    for (let i = 0; i < 4; i++) {
      const w = 0.77,
        h = 1.95 + R.in(-0.1, 0.08),
        z = (i % 2) * 0.014,
        P = (t) => z + (f.q < 2 ? 0.013 * Math.cos(t * 38) : 0);
      f.ink(RUST[Math.floor(R() * RUST.length)], M.steel);
      for (let k = 0; k < N; k++) {
        const s = k / N,
          t = (k + 1) / N;
        f.quad([x + w * s, -0.25, P(s)], [x + w * t, -0.25, P(t)], [x + w * t, h, P(t)], [x + w * s, h, P(s)]);
        f.quad([x + w * t, -0.25, P(t) - 0.004], [x + w * s, -0.25, P(s) - 0.004], [x + w * s, h, P(s) - 0.004], [x + w * t, h, P(t) - 0.004]); // prettier-ignore
      }
      x += 0.75;
    }
    if (f.q > 2) return;
    f.ink(0x75583a, M.wood);
    for (const u of [-1.42, 0.05]) f.box(u, -0.3, -0.07, 0.08, 2.35, 0.08);
    for (const y of [0.45, 1.55]) f.box(0, y, -0.035, 3, 0.07, 0.035);
    if (f.q < 2) tuft(f, 0.7, 0.12, 0.7, 16, 0.3);
  },
  // the cabinet of the telephone on its plinth: two doors, slits for air, papers pasted on it and half torn off
  telBox: (f) => {
    const R = rnd(83);
    f.ink(0x9b978c, M.concrete).box(0, -0.2, 0, 1.0, 0.38, 0.52, { r: f.q ? 0 : 0.02 });
    f.ink(0xa9b0a8, M.paint).box(0, 0.18, 0, 0.88, 1.12, 0.4, { r: f.q ? 0 : 0.012 });
    f.ink(0x8f978f, M.paint).box(0, 1.3, 0.01, 0.96, 0.045, 0.48);
    if (f.q > 2) return;
    f.ink(0x3a3d3a, M.steel).box(0, 0.22, 0.2, 0.008, 1.04, 0.006);
    if (f.q > 1) return;
    for (const u of [-0.22, 0.22]) for (let k = 0; k < 5; k++) f.box(u, 1.08 + k * 0.032, 0.2, 0.24, 0.01, 0.006);
    f.ink(0x6e7270, M.steel).box(0.05, 0.68, 0.205, 0.02, 0.12, 0.025);
    for (let k = 0; k < 6; k++) f.ink([0xe8e4d4, 0xf0d24a, 0xd8dfe4][k % 3], M.paint).box(R.in(-0.33, 0.33), R.in(0.34, 0.82), 0.2, R.in(0.08, 0.16), R.in(0.06, 0.18), 0.003); // prettier-ignore
    tuft(f, -0.5, 0.2, 0.3, 14, 0.2);
    tuft(f, 0.45, -0.2, 0.3, 10, 0.24);
  },
  // tied to the wall or the wire
  lotBoard: (f) => {
    f.ink(0xe9e6dc, M.paint).box(0, 0.42, 0, 0.94, 1.4, 0.018);
    sign(f, 0, 1.12, 0.012, 0.9, 1.34, 2, 'tour');
    if (f.q < 2) f.ink(0x6a4526, M.wood).box(-0.36, -0.2, -0.03, 0.045, 2.0, 0.035).box(0.36, -0.2, -0.03, 0.045, 1.96, 0.035);
  },
};
