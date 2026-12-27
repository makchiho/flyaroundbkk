// The sea lies in the north (-z). Two long tables run along x, the stove stands at their end.
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const ROWS = [-1.6, 2.6];
export function build(P) {
  P.part('tables', { near: 70, close: 16, far: 260, solid: true }, (g) => {
    for (const z of ROWS) {
      g.ink('cloth', 0xf2ede0).box(-1.5, 0.74, z, 14.4, 0.035, 1.16);
      // the cloth hangs down in shallow folds
      const n = g.fine ? 60 : 12;
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = (k) => -8.7 + (14.4 * k) / n, d = (k) => s * (0.58 + 0.025 * (k % 2)); g.quad([x(i), 0.4, z + d(i)], [x(i + 1), 0.4, z + d(i + 1)], [x(i + 1), 0.77, z + s * 0.58], [x(i), 0.77, z + s * 0.58], { two: true }); } // prettier-ignore
      g.ink('teak', 0x7a6248);
      for (let x = -8.2; x <= 5.3; x += 2.24) for (const s of [-1, 1]) g.box(x, 0, z + s * 0.42, 0.06, 0.74, 0.06);
    }
    // the stove: a drum of fire under a great pan, and a table for what comes out of it
    g.ink('metal', 0x5f5a54, { age: 0.8 }).push().move(8.6, 0, -1.6).round([[0.42, 0], [0.44, 0.7], [0.4, 0.72], [0, 0.6]], 20).pop(); // prettier-ignore
    g.ink('steel', 0xa8aeb0).push().move(8.6, 0.72, -1.6).round([[0.4, 0], [0.62, 0.14], [0.6, 0.15], [0, 0.08]], 24).pop(); // prettier-ignore
    g.ink('teak', 0x7a6248).box(9.2, 0.7, 2.2, 1.1, 0.06, 3);
    for (const x of [8.8, 9.6]) for (const z of [0.9, 3.5]) g.box(x, 0, z, 0.07, 0.7, 0.07); // prettier-ignore
  });
  // steamers of bamboo: a ring, ribs, a lid of woven strips
  const st = [];
  for (const z of ROWS) for (let i = 0; i < 15; i++) for (let k = 0; k < 1 + ((noise(i + z * 7) * 3) | 0); k++) st.push([-8.2 + i * 0.95, 0.78 + k * 0.105, z + 0.22 * (noise(i * 3 + z) - 0.5), noise(i + k) * 360, 1, k % 2 ? 0xc8a468 : 0xd4b47c]); // prettier-ignore
  for (let k = 0; k < 9; k++) st.push([8.6, 0.88 + k * 0.105 * 1.7, -1.6, k * 40, 1.7, k % 2 ? 0xc8a468 : 0xb8925a]);
  for (let i = 0; i < 28; i++) st.push([9 + (i % 2) * 0.42, 0.77 + (((i / 8) | 0) * 0.105), 1 + ((i >> 1) % 4) * 0.62, i * 50, 1, i % 3 ? 0xc8a468 : 0xd4b47c]); // prettier-ignore
  P.copies('steamers', { near: 45, close: 9, far: 140 }, (g) => {
    const n = g.close ? 28 : 12;
    g.ink('bamboo', COPY).round([[0.15, 0], [0.155, 0.075], [0.16, 0.078], [0.16, 0.095], [0.1, 0.108], [0, 0.112]], n); // prettier-ignore
    if (g.close) g.ink('bamboo', 0x9a7a48).round([[0.158, 0.02], [0.162, 0.028], [0.158, 0.036]], n);
  }, st); // prettier-ignore
  const cups = [];
  for (const z of ROWS) for (let i = 0; i < 16; i++) for (const s of [-1, 1]) cups.push([-8.4 + i * 0.92, 0.777, z + s * 0.44, noise(i) * 90, 1, [0xe8e4da, 0x7fa8b8, 0xe8e4da, 0xc86a4a][(i + (s > 0 ? 1 : 0)) % 4]]); // prettier-ignore
  P.copies('cups', { near: 30, close: 8, far: 60 }, (g) => { g.ink('china', COPY).round([[0.022, 0], [0.036, 0.045], [0.04, 0.05], [0.034, 0.045], [0, 0.03]], g.close ? 14 : 7).push().move(0.16, 0, 0).round([[0.05, 0], [0.085, 0.014], [0.08, 0.018], [0, 0.008]], g.close ? 18 : 8).pop(); }, cups); // prettier-ignore
  const chairs = [];
  for (const z of ROWS) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) chairs.push([-8 + i * 1.18, 0, z + s * 0.95, s > 0 ? 0 : 180, 1, [0xc8342c, 0x2c6ab0, 0xc8342c, 0x3a8a5a][i % 4]]); // prettier-ignore
  P.copies('stools', { near: 40, close: 9, far: 120, solid: true }, (g) => { g.ink('enamel', COPY).box(0, 0.4, 0, 0.32, 0.04, 0.32); for (const x of [-1, 1]) for (const z of [-1, 1]) g.beam([x * 0.17, 0, z * 0.17], [x * 0.13, 0.4, z * 0.13], 0.045); }, chairs); // prettier-ignore
  // lanterns on a line, and a banner: sixty years
  P.part('line', { near: 60, close: 18, far: 220 }, (g) => {
    g.ink('bamboo', 0xb09a5a);
    for (const x of [-9.8, 6.8])
      g.tube(
        [
          [x, 0, 0.5, 0.05],
          [x, 3.4, 0.5, 0.035],
        ],
        7,
      );
    const y = (x) => 3.25 - 0.5 * (1 - ((x + 1.5) / 8.3) ** 2);
    if (g.fine) for (let x = -9.8; x < 6.7; x += 0.83) g.ink('rope', 0x4a4a44).tube([[x, y(x), 0.5, 0.008], [x + 0.83, y(x + 0.83), 0.5, 0.008]], 4); // prettier-ignore
    for (let i = 0; i < 9; i++) { const x = -8.6 + i * 1.78; g.ink('lamp', i % 2 ? 0xffb060 : 0xff8a50).push().move(x, y(x) - 0.38, 0.5).round([[0.06, 0], [0.16, 0.08], [0.18, 0.17], [0.15, 0.27], [0.06, 0.34]], g.close ? 18 : 9).pop(); } // prettier-ignore
    P.sign(g.push().move(-1.5, 2.05, 0.42), ['เลี้ยงรุ่น ๖๐ ปี', 'CLASS REUNION · 60 YEARS'], 4.4, 0.62, {
      back: 0x24506a,
      ink: 0xf4f0e0,
      thick: 0.02,
    });
    g.pop(); // prettier-ignore
  });
  P.smoke([[8.6, 2.5, -1.6]]);
  P.lamp(-5, 2.7, 0.5, 0.42, 0xffb870, { spark: false });
  P.lamp(2, 2.7, 0.5, 0.42, 0xffb870, { spark: false });
  P.lamp(8.4, 1.2, -0.8, 0.4, 0xff9040, { spark: false });
  const at = [];
  for (const z of ROWS) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) if (noise(i * 5 + z + s * 3) < 0.55) at.push([-8 + i * 1.18, 0.44, z + s * 0.95, s > 0 ? 180 : 0]); // prettier-ignore
  P.seat(at, { hours: [5, 11] });
  P.point({ id: 'end', name: 'The end of the table', local: 'หัวโต๊ะ', x: 6.6, z: 0.6, r: 4, kind: 'view', about: 'The sun comes up over the sea here. The tea is already poured.' }); // prettier-ignore
}
