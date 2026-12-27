// The sticky waterfall as one sum: for the land, for the mesh over it, for the feet and for the water. Metres of the place: x to the right when one looks
// up the falls, z down the stream, 0 is 490 m above the sea.
//   surface(x, z)  the crust of lime one walks on; height(x, z) the land, half a metre beneath it so that its coarse mesh stays hidden
//   crust(x, z)    how far the one lies over the other: js/land/patch.js puts the feet up there
//   film(x, z)     how deep the water runs there: a hand's breadth on the slopes, up to the knee in the pools
// The place of the falls and the lie of the land are from the open map; how the slope is shared between three levels is worked out, not surveyed.
import { noise, hash, clamp, smooth, mix } from '../../land/noise.js';
const { floor, hypot, min, max, abs, sin } = Math;
// down the stream: [z, height, half the width of the water]
// prettier-ignore
const LINE = [[-84,18.6,1],[-66,15.6,1.3],[-52,13.4,2],[-45,12.75,4.6],[-40,12.4,6.6],[-31.6,5.2,7.6],[-29.6,5,6.6],[-26.4,5,5.4],[-24,5.5,4.6],[-16,4.95,6.8],[-7.4,-2.4,8],[-5.4,-2.6,7],[-2,-2.6,5.8],[0.6,-2.05,4.8],[9,-2.6,7.2],[17.4,-9.5,8.4],[19.4,-9.9,7.8],[25,-9.9,6.4],[28.4,-9.35,3.6],[37,-10.3,2.2],[52,-13.4,1.7],[68,-15.4,1.5],[88,-17.4,1.4]];
/** the pools at the foot of the levels: from, to, height of the water */
export const POOLS = [[-32.4, -23.4, 5.42], [-8.2, 1.2, -2.14], [16.6, 29.2, -9.42]]; // prettier-ignore
/** the three levels: from the lip to the foot */
export const LEVELS = [[-40, -31.6], [-16, -7.4], [9, 17.4]]; // prettier-ignore
export const EDGE = 3.6; // metres of rock beside the water
const FROM = -80, TO = 84, OUT = 11, UNDER = 0.95; // prettier-ignore
const raw = (z, k) => {
  if (z <= LINE[0][0]) return LINE[0][k];
  for (let i = 1; i < LINE.length; i++) {
    const a = LINE[i - 1], b = LINE[i]; // prettier-ignore
    if (z < b[0]) return a[k] + ((b[k] - a[k]) * (z - a[0])) / (b[0] - a[0]);
  }
  return LINE.at(-1)[k];
};
// the corners of the line worn round
const worn = (z, k) => (raw(z - 0.8, k) + 2 * raw(z - 0.35, k) + 2 * raw(z + 0.35, k) + raw(z + 0.8, k)) / 6;
/** where the middle of the stream is */
export const middle = (z) => 1.3 * sin(z / 15) + 0.7 * sin(z / 6.1 + 1);
export const width = (z) => worn(z, 2);
/** 0..1: how steep it falls there */
export const steep = (z) => clamp(((raw(z - 0.6, 1) - raw(z + 0.6, 1)) / 1.2 - 0.2) / 0.5);
// round knobs, side by side, each with its own size: 0 between them, 1 on top
function knobs(x, y, side, seed) {
  const i = floor(x / side), j = floor(y / side); // prettier-ignore
  let m = 0;
  for (let b = -1; b < 2; b++)
    for (let a = -1; a < 2; a++) {
      const I = i + a, J = j + b, r = side * (0.55 + 0.3 * hash(I, J, seed)), d = hypot(x - (I + 0.2 + 0.6 * hash(I, J, seed + 1)) * side, y - (J + 0.2 + 0.6 * hash(I, J, seed + 2)) * side) / r; // prettier-ignore
      if (d < 1) m = max(m, (1 - d * d) ** 0.75 * (0.6 + 0.4 * hash(I, J, seed + 3)));
    }
  return m;
}
// the slope without its knobs. The lips bulge out down the stream in the middle, for there the water has built longest
function form(x, z) {
  const X = x - middle(z), w = width(z), q = X / w; // prettier-ignore
  const s = steep(z), bulge = (1.5 * (1 - min(1.6, q * q)) + 1.5 * noise(x / 4.2, z / 7, 3) + 0.6 * noise(x / 1.7, z / 3, 4)) * smooth(2.4, 5.5, w); // prettier-ignore
  let h = worn(z - bulge, 1);
  // small terraces across the slope, one lobe hanging over the next
  if (s > 0) {
    const t = h / 0.62 + 0.9 * noise(x / 2.1, z / 2.4, 6), i = floor(t); // prettier-ignore
    h += (i + smooth(0.35, 0.95, t - i) - t) * 0.62 * 0.42 * s;
  }
  // it is hollow where the water runs and comes up at both sides, and from there on up to the forest floor
  const o = abs(X) - w,
    low = 1 - smooth(44, 74, z); // below the falls the banks sink away
  return (
    h +
    0.14 * smooth(-1.6, 0.4, o) +
    low * (0.35 + 0.5 * max(0, noise(x / 2.2, z / 2.6, 8))) * smooth(0.2, 2.6, o) +
    0.32 * low * max(0, o - 1.8)
  );
}
// how the lime stands out: great backs like those of elephants, on them lobes, on those knobs a foot can hold on to. 0 in the creases
const GREAT = 2.6, LOBE = 1.05, KNOB = 0.42; // prettier-ignore
function lumps(x, z) {
  const s = steep(z), y = z * (1 + 0.38 * s) + 0.5 * noise(x / 1.9, z / 2.3, 21); // prettier-ignore
  return [s, knobs(x, y / 1.5, GREAT, 41), knobs(x + 7, y / 1.4, LOBE, 57), knobs(x + 3, y, KNOB, 73)];
}
export function surface(x, z) {
  const [s, a, b, c] = lumps(x, z), X = abs(x - middle(z)) - width(z); // prettier-ignore
  const deep = pooled(z) * smooth(0, -1.5, X);
  return form(x, z) + (0.5 * s * a + (0.1 + 0.2 * s) * b + (0.05 + 0.05 * s) * c) * (1 - 0.65 * deep) - 0.08;
}
/** 0 in the creases between the lobes, 1 on their backs */
export const back = (x, z) => {
  const [, a, b, c] = lumps(x, z);
  return clamp(0.3 * a + 0.45 * b + 0.35 * c);
};
const pooled = (z) => max(...POOLS.map(([a, b]) => smooth(a, a + 2, z) * smooth(b, b - 2, z)));
/** height of the pool that lies there, or null */
export const pool = (z) => POOLS.find(([a, b]) => z > a && z < b)?.[2] ?? null;
/** 0..1: how much water runs over the rock: the edges wander, and here and there a knob stands dry */
export function wet(x, z) {
  const o = abs(x - middle(z)) - width(z) + 1.3 * noise(x / 2.4, z / 6, 12) + 0.6 * noise(x / 0.8, z / 2.6, 13);
  const parted = smooth(0.25, 0.75, noise(x / 1.9, z / 9, 14)) * steep(z); // on the slope it goes round some backs
  return smooth(0.5, -0.9, o) * (1 - 0.8 * parted);
}
export function film(x, z) {
  const p = pool(z), y = surface(x, z); // prettier-ignore
  const still = p === null || abs(x - middle(z)) > width(z) + 1.5 ? 0 : p - y;
  return max(still, wet(x, z) > 0.3 ? 0.075 : 0);
}
// ---- what js/th/pads.js and js/land/ ask ----
export function part(x, z) {
  if (z < FROM || z > TO) return 0;
  const o = abs(x - middle(z)) - width(z);
  return smooth(OUT, EDGE + 0.4, o) * smooth(FROM, FROM + 9, z) * smooth(TO, TO - 9, z);
}
const under = (x, z) => UNDER * smooth(EDGE - 0.1, EDGE - 1.6, abs(x - middle(z)) - width(z));
export const height = (x, z) => form(x, z) - under(x, z);
export const crust = (x, z) => (under(x, z) > 0 ? surface(x, z) - height(x, z) : 0);
export const water = (x, z) => -999; // none that the land would have to draw
/** where one takes the shoes off (js/play/hero): on all of the lime */
export const barefoot = (x, z) => under(x, z) > 0;
export const sand = () => 0;
export const shoulder = () => 0;
/** what covers it: bare rock beside the water, then the floor of the forest */
export const kind = (x, z) => (abs(x - middle(z)) - width(z) < EDGE - 0.9 ? 17 : 1);
export const tint = (x, z) => {
  const g = 0.85 + 0.3 * noise(x / 3, z / 3, 7);
  return mix(0, 1, smooth(EDGE, EDGE - 2, abs(x - middle(z)) - width(z))) > 0.5
    ? [168 * g, 150 * g, 116 * g]
    : [92 * g, 84 * g, 58 * g];
};
