// A made-up country, for tests and for as long as a place has no files: hills in the west, a coast in the south, towers of rock in the sea,
// rivers, paddies on the plain. Same shapes as what js/land/sources.js answers for real places.
import { noise, clamp, smooth } from './noise.js';
import { GRID } from '../border.js';
const ridge = (x, y, k) => 1 - Math.abs(noise(x, y, k));
// height without water, and what grows there
function lay(E, N) {
  const far = Math.max(GRID.west - E, E - GRID.east, GRID.south - N, N - GRID.north, 0) / 1000, // km from Bangkok's old ground
    a = smooth(6, 22, far) * smooth(-0.35, 0.45, noise(E / 26000, N / 26000, 1) + (N > 20000 ? 0.25 : -0.05)),
    big =
      a *
      a *
      (ridge(E / 5200, N / 5200, 2) ** 2 * 900 + ridge(E / 1900, N / 1900, 3) ** 2 * 330 + ridge(E / 700, N / 700, 4) * 90 - 120),
    plain = 2 + 6 * smooth(0, 60, far) + 1.2 * noise(E / 3000, N / 3000, 5);
  let h = Math.max(plain, plain + big) * smooth(0, 1, far),
    k = h > plain + 25 ? 1 : noise(E / 2600, N / 2600, 6) > 0.35 ? (noise(E / 900, N / 900, 7) > 0 ? 14 : 4) : 5;
  // the sea in the south, with a beach
  const sea = (-46000 - N) / 1000 + 5 * noise(E / 9000, N / 9000, 8) + 1.2 * noise(E / 2100, N / 2100, 9);
  let s = sea * 420; // metres off shore, roughly
  if (s > -90) k = s > -45 ? 8 : 16;
  h = h * smooth(-1.6, -0.1, -sea) + Math.max(0.3, 0.02 * -s) * (1 - smooth(-1.6, -0.1, -sea));
  // towers of limestone in it
  const c = noise(E / 1150, N / 1150, 10);
  if (s > -2500 && c > 0.38) {
    const top = (90 + 160 * (0.5 + 0.5 * noise(E / 900, N / 900, 11))) * smooth(0.38, 0.62, c);
    h = Math.max(s > 0 ? -2 : h, top - 6);
    if (h > 1) {
      s = -Math.max(3, (c - 0.41) * 1500);
      k = 13;
    }
  }
  // a river
  const r = Math.abs(noise(E / 11000, N / 11000, 12) + 0.25 * noise(E / 2600, N / 2600, 13)) * 9000 - 75;
  if (s < -200 && h < plain + 20 && far > 1) s = Math.max(s, clamp(-r, -290, 90));
  if (s > 0) k = 9;
  return [h, k, clamp(s, -300, 300), s > 0 && sea > -0.4 ? 0 : plain - 1.4];
}
export const land = async (A, B) => {
  const e = -25500 + A * 20000,
    n = -30000 + B * 20000,
    h = new Float32Array(513 * 513),
    w = new Float32Array(513 * 513),
    k = new Uint8Array(512 * 512),
    s = new Int16Array(1025 * 1025);
  for (let j = 0; j < 513; j++)
    for (let i = 0; i < 513; i++) {
      const q = lay(e + i * 39.0625, n + j * 39.0625);
      h[j * 513 + i] = q[2] > 0 ? Math.min(q[0], q[3] - 3) : q[0];
      w[j * 513 + i] = q[3];
    }
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 512; i++) k[j * 512 + i] = lay(e + (i + 0.5) * 39.0625, n + (j + 0.5) * 39.0625)[1];
  for (let j = 0; j < 1025; j++) for (let i = 0; i < 1025; i++) s[j * 1025 + i] = lay(e + i * 19.53125, n + j * 19.53125)[2] * 10;
  return { h, k, nk: 512, s, ns: 1025, sUnit: 0.1, w };
};
const table = (e, n, step, w, hh) => {
  const h = new Float32Array(w * hh);
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) h[j * w + i] = lay(e + i * step, n + j * step)[0];
  return { e, n, step, w, h };
};
export const far = async () => table(-400000, -400000, 2500, 321, 321);
export const mid = async (a, b) => table(-25500 + a * 80000, -30000 + b * 80000, 156.25 * 2, 257, 257);
const TINT = {
  1: [52, 74, 40],
  4: [132, 124, 82],
  5: [118, 132, 74],
  8: [226, 212, 178],
  9: [38, 88, 96],
  13: [128, 126, 112],
  14: [66, 92, 46],
  16: [84, 104, 56],
};
const paint = (e, n, side, N) => {
  const d = new Uint8ClampedArray(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const E = e + ((i + 0.5) * side) / N,
        y = n + side - ((j + 0.5) * side) / N,
        c = TINT[lay(E, y)[1]] || [120, 120, 100],
        l = 1 + 0.16 * noise(E / 160, y / 160, 20) + 0.1 * noise(E / 40, y / 40, 21);
      d.set([c[0] * l, c[1] * l, c[2] * l, 255], (j * N + i) * 4);
    }
  return { width: N, height: N, data: d };
};
export const picture = async (A, B) => paint(-25500 + A * 20000, -30000 + B * 20000, 20000, 512);
export const midPicture = async (a, b) => paint(-25500 + a * 80000, -30000 + b * 80000, 80000, 512);
export const farPicture = async () => ({ e: -400000, n: -400000, step: 800000 / 512, p: paint(-400000, -400000, 800000, 512) });
export const heights = async (A, B) => (await land(A, B)).h;
