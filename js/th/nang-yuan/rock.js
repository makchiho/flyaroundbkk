// The ground of Ko Nang Yuan: three hills of granite that run down to the sea in slopes, and the sand between them, washed by the waves from both
// sides. One sum for the land, for the fine sheet round the eye (js/land/patch.js) and for the feet: see `relief` in js/th/pads.js.
import { noise, clamp, smooth, mix } from '../../land/noise.js';
import { within } from '../karst-field.js';
import { NORTH, EAST, SOUTH, BAR, STRIP, SURVEY, TOP } from './map.js';
const { min, max, abs, ceil, floor, hypot } = Math;
export const HEAD = 44.2; // metres over the sea, the rock under the boulders of the viewpoint
export const box = [-620, -960, 420, 700];
const SIDE = 4,
  W = ceil((box[2] - box[0]) / SIDE) + 1,
  H = ceil((box[3] - box[1]) / SIDE) + 1;
let coast = null,
  beach = null; // prettier-ignore  metres to the shore of the rock and of the sand, positive on land
// metres to the line along the middle of the sand, so that it holds together where its outlines meet
const BACK = [[-78, -8], [-57, 26], [-34, 74], [-25, 105], [-22, 140], [-19, 172], [-26, 228], [-33, 270]], // prettier-ignore
  CORNER = [[-19, 172], [-4, 156], [12, 148], [44, 138]]; // prettier-ignore
const away = (L, x, z) => {
  let d = 1e9;
  for (let i = 1; i < L.length; i++) {
    const [a, b] = L[i - 1], u = L[i][0] - a, v = L[i][1] - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); // prettier-ignore
    d = min(d, hypot(x - a - u * t, z - b - v * t));
  }
  return d;
};
function open() {
  const a = new Float32Array(W * H), b = new Float32Array(W * H); // prettier-ignore
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = box[0] + i * SIDE, z = box[1] + j * SIDE; // prettier-ignore
      a[j * W + i] = max(within(NORTH, x, z), within(EAST, x, z), within(SOUTH, x, z));
      b[j * W + i] = max(within(BAR, x, z), within(STRIP, x, z), 13 - away(BACK, x, z), 12 - away(CORNER, x, z));
    }
  coast = a;
  beach = b;
}
function read(f, x, z) {
  const u = clamp((x - box[0]) / SIDE, 0, W - 1.001), v = clamp((z - box[1]) / SIDE, 0, H - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * W + i; // prettier-ignore
  return mix(mix(f[q], f[q + 1], a), mix(f[q + W], f[q + W + 1], a), b);
}
// the survey between its squares, round as hills are
const B = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
function survey(x, z) {
  const R = SURVEY.rows, u = (x - SURVEY.x) / SURVEY.step, v = (z - SURVEY.z) / SURVEY.step, i = floor(u), j = floor(v), a = B(u - i), b = B(v - j); // prettier-ignore
  let h = 0;
  for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) h += (R[j + q - 1]?.[i + p - 1] ?? 0) * a[p] * b[q];
  return h;
}
export function part(x, z) {
  return smooth(0, 60, min(x - box[0], z - box[1], box[2] - x, box[3] - z));
}
export function height(x, z) {
  if (!coast) open();
  const c = read(coast, x, z) + 1.6 * noise(x / 13, z / 13, 3), s = read(beach, x, z) + 0.8 * noise(x / 17, z / 17, 4); // prettier-ignore
  // the sand: a low back between two seas, and shallows on both sides of it
  let h = s > 0 ? min(1.3, 0.14 * s) : -min(12, 0.075 * -s + 0.03 * max(0, -s - 25));
  if (c > 0) {
    const wild = 1.1 * noise(x / 24, z / 24, 5) + 0.45 * noise(x / 8, z / 8, 6),
      rise = 0.12 + c * (0.75 + 0.35 * noise(x / 31, z / 31, 7)), // the steepest it comes up from the sea
      hill = max(survey(x, z) * 0.95 - 1, min(4, c * 0.3)) + wild * smooth(2, 16, c);
    let r = min(rise, hill);
    // the survey takes the crowns of the wood for ground: to the north the slope falls away under the eyes of those who stand on the rock
    const down = TOP.z - z, side = abs(x - TOP.x - 0.05 * down); // prettier-ignore
    if (down > 0)
      r = min(
        r,
        mix(
          r,
          max(1.6, (down < 58 ? 46 - 0.62 * down : 10.04 - 0.115 * (down - 58)) + 1.2 * noise(x / 9, z / 9, 14)),
          smooth(95, 45, side),
        ),
      );
    // the head of bare rock on the southern island, under the boulders of the viewpoint
    const t = hypot(x - TOP.x, z - TOP.z);
    if (t < 26) r = max(r, mix(r, HEAD + 0.5 * noise(x / 4, z / 4, 13), smooth(26, 9, t)));
    // level behind the beach, where the huts stand
    r = mix(r, min(r, 1.5), smooth(-2, 5, read(beach, x, z)));
    h = max(h, r);
  } else h = max(h, -min(12, 0.16 * -c + 0.02 * max(0, -c - 20)));
  return h + 0.05 * noise(x / 5, z / 5, 8);
}
export const water = () => 0;
export const shoulder = () => 0;
/** what covers it: KIND of js/land/index.js */
export function kind(x, z) {
  if (!coast) open();
  const c = read(coast, x, z), s = read(beach, x, z); // prettier-ignore
  if (s > 1 || (c < 0 && s > c)) return 8;
  if (c < 9 + 5 * noise(x / 15, z / 15, 9)) return 13;
  if (hypot(x - TOP.x, z - TOP.z) < 13 + 3 * noise(x / 6, z / 6, 10)) return 13;
  // on the steep side towards the sand the granite shows between low bushes
  const down = TOP.z - z;
  if (down > 0 && down < 160 && abs(x - TOP.x - 0.05 * down + 3 * noise(z / 9, 3, 18)) < 11 + down * 0.17)
    return noise(x / 11, z / 11, 15) + 0.5 * noise(x / 4, z / 4, 16) > 0.05 ? 13 : 2;
  return 1;
}
export const sand = (x, z) => +(kind(x, z) === 8);
const INK = {
  8: [232, 216, 182],
  13: [158, 144, 126],
  1: [58, 82, 40],
  2: [74, 92, 46],
};
export function tint(x, z) {
  const g = 0.92 + 0.2 * noise(x / 31, z / 19, 11) + 0.1 * noise(x / 6, z / 6, 12);
  return INK[kind(x, z)].map((v) => v * g);
}
