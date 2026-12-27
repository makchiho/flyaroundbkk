// The finger of Phu Chi Fa. The open heights know one point in 30 m and round the cliff into a hillside, so the place works out its ground itself
// (`relief` in place.js): LAND is the hill of the survey, RIM the cliff as the open map draws it. North of the rim grass falls gently away, south
// of it the land breaks off. Guessed: how upright the wall is, its beds, the bay in the rim west of the tip, the last eight metres of the tip (1,628 m, says every sign; the survey has 1,620).
//   x east, z south, metres of the place; 0 is 1620 m above the sea
import { noise, clamp, smooth, mix } from '../../land/noise.js';
const { hypot, max, min, floor, sin, exp, abs } = Math;
export const box = [-330, -320, 330, 330];
// the hill of the survey, every 45 m from x = -360, z = -360
const LAND = [
  [-34, -36, -67, -106, -109, -114, -127, -127, -118, -114, -91, -83, -75, -70, -62, -65, -68],
  [-46, -33, -35, -86, -93, -96, -95, -94, -95, -94, -75, -67, -54, -48, -45, -53, -81],
  [-51, -35, -31, -70, -81, -84, -79, -78, -79, -78, -63, -55, -45, -38, -45, -63, -100],
  [-56, -50, -44, -49, -61, -66, -59, -57, -58, -61, -40, -31, -28, -40, -75, -99, -138],
  [-63, -58, -51, -48, -56, -60, -50, -48, -46, -44, -34, -23, -35, -56, -92, -113, -138],
  [-73, -63, -60, -52, -52, -41, -29, -28, -28, -26, -17, -21, -57, -82, -120, -137, -170],
  [-71, -63, -63, -56, -53, -37, -22, -20, -21, -16, -16, -29, -73, -92, -129, -143, -191],
  [-73, -66, -63, -49, -43, -33, -13, -10, -5, -5, -47, -67, -115, -127, -156, -178, -226],
  [-73, -64, -58, -41, -34, -25, -12, -6, 0, -15, -63, -93, -142, -154, -173, -190, -230],
  [-70, -61, -54, -41, -36, -28, -15, -12, -21, -41, -78, -110, -158, -178, -193, -207, -236],
  [-70, -64, -62, -62, -65, -71, -78, -82, -89, -87, -101, -122, -178, -202, -236, -245, -266],
  [-75, -72, -74, -78, -82, -100, -107, -111, -116, -115, -127, -135, -181, -204, -248, -263, -282],
  [-85, -88, -98, -115, -126, -157, -171, -169, -173, -170, -179, -184, -205, -228, -266, -285, -314],
  [-96, -101, -111, -136, -148, -196, -198, -192, -188, -191, -206, -211, -230, -248, -280, -298, -331],
  [-119, -140, -154, -194, -210, -237, -241, -232, -208, -221, -258, -258, -270, -282, -313, -329, -357],
  [-131, -160, -177, -214, -227, -251, -256, -248, -221, -226, -269, -277, -290, -299, -321, -338, -371],
  [-170, -200, -209, -230, -248, -275, -286, -278, -244, -246, -271, -292, -322, -330, -345, -353, -390],
]; // prettier-ignore
/** the hill as the survey has it */
export function hill(x, z) {
  const a = clamp((x + 360) / 45, 0, 15.999), b = clamp((z + 360) / 45, 0, 15.999), i = floor(a), j = floor(b), u = smooth(0, 1, a - i) * 0.5 + (a - i) * 0.5, v = smooth(0, 1, b - j) * 0.5 + (b - j) * 0.5; // prettier-ignore
  return mix(mix(LAND[j][i], LAND[j][i + 1], u), mix(LAND[j + 1][i], LAND[j + 1][i + 1], u), v);
}
// the rim from the west over the tip to the north-east: x, z, its height, how far the wall falls under it before the slope begins
export const RIM = [
  [-360, 110, -76, 2], [-300, 88, -64, 3], [-225, 70, -46, 12], [-180, 58, -33, 26], [-138, 49.4, -22, 44], [-124, 41, -20, 50], [-106, 36, -16, 56], [-88, 40, -12, 62], [-70, 53, -7, 68], [-31, 57, 1, 74], [-6, 60, 6, 82], [9, 60, 8, 84], [17, 47, 6, 82],
  [30, 14, 1, 74], [47, -20, -6, 64], [67.3, -53.4, -12, 52], [92, -90, -16, 38], [120, -120, -20, 28], [152, -176, -29, 16], [205, -232, -36, 6], [280, -320, -48, 2],
]; // prettier-ignore
export const TIP = [9, 60];
// the footpaths of the map
export const PATHS = [
  [[-341.8, 81.5], [-323.1, 63.7], [-295.8, 65.6], [-276.1, 46.7], [-225.9, 32.9], [-192.2, 20.7], [-170.7, 24.7], [-137.1, 17.8], [-103.5, 18.6], [-80.4, 26.2], [-66.7, 37.1], [-15.3, 48.8], [-8, 47.7], [0.2, 22.1], [14.8, -6.2], [37.1, -24.3], [51.4, -60.1], [96.1, -90.7]],
  [[-321.7, -80.8], [-282.7, -120.2], [-248.5, -138.5], [-210.2, -142.7], [-174, -135.3], [-153.7, -126.5], [-120.9, -105.6], [-100.5, -87.9], [-82.3, -61.2], [-67.4, -33.4], [-49.3, -11.2], [-30.1, -5.8], [-20.9, 19.8], [-13, 29.8], [0.2, 22.1]],
  [[-192.2, 20.7], [-192.9, 9], [-197.7, -17.8], [-181, -45.8], [-168.9, -75], [-174, -135.3]],
]; // prettier-ignore
/** from the car park to where the hill of this file begins */
export const WAY_UP = [[-627, -57], [-603.6, -58.3], [-578.8, -50.3], [-559.1, -40.1], [-512.2, 0], [-476.9, 14.1], [-466.9, 23.9], [-455.3, 33.8], [-414.3, 55.6], [-373.3, 66.3], [-355.4, 82.8], [-341.8, 81.5]]; // prettier-ignore
/** metres to the middle of the nearest path */
export const trod = (x, z) => {
  let best = 1e9;
  for (const L of PATHS)
    for (let i = 1; i < L.length; i++) {
      const [ax, az] = L[i - 1], u = L[i][0] - ax, v = L[i][1] - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1); // prettier-ignore
      best = min(best, hypot(x - ax - u * t, z - az - v * t));
    }
  return best;
};
const near = { d: 0, y: 0, deep: 0, s: 0, lawn: 0 }; // lawn: the slope of grass there, the highest of those that start from any stretch of the rim
/** the slope of grass d metres behind a rim y high, before the hill takes over */
const lawn = (y, d) => y - 0.26 * d - 0.0016 * d * d;
/** how far inside the rim a point lies (minus: beyond it), and the rim's height and wall there */
export function rim(x, z) {
  let best = 1e9, side = 1, run = 0; // prettier-ignore
  near.lawn = -1e9;
  for (let i = 0; i + 1 < RIM.length; i++) {
    const [ax, az, ay, ad] = RIM[i], [bx, bz, by, bd] = RIM[i + 1], u = bx - ax, v = bz - az, l = hypot(u, v), t = clamp(((x - ax) * u + (z - az) * v) / (l * l), 0, 1), px = ax + u * t, pz = az + v * t, d = hypot(x - px, z - pz); // prettier-ignore
    near.lawn = max(near.lawn, lawn(mix(ay, by, t), d));
    if (d < best - 1e-6) {
      best = d;
      // at a corner the side of the nearer stretch would lie: the tip turns outwards, so a point beyond it is outside
      side = u * (z - pz) - v * (x - px) < 0 ? 1 : -1;
      if (t >= 1 && i + 2 < RIM.length) { const [cx, cz] = RIM[i + 2], m = (cx - bx) * (z - bz) - (cz - bz) * (x - bx); if (u * (cz - bz) - v * (cx - bx) < 0) side = side < 0 || m > 0 ? -1 : 1; } // prettier-ignore
      near.y = mix(ay, by, t);
      near.deep = mix(ad, bd, t);
      near.s = run + l * t;
    }
    run += l;
  }
  near.d = best * side;
  return near;
}
const both = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1);
  return mix(b, a, h) + k * h * (1 - h);
}; // the higher of two, rounded where they meet // prettier-ignore
export function height(x, z, fine = false) {
  const q = rim(x, z), low = hill(x, z), { y, deep, s } = q; // prettier-ignore
  // the edge wanders: bays and noses of a few metres
  const d = q.d + 2.6 * noise(s / 14, 3, 5) + 1.1 * noise(s / 4.3, 7, 6) + (fine ? 0.3 * noise(x / 1.1, z / 1.1, 9) : 0) - 1;
  const bumps =
    0.5 * noise(x / 17, z / 17, 11) + 0.16 * noise(x / 4.5, z / 4.5, 12) + (fine ? 0.05 * noise(x / 1.2, z / 1.2, 13) : 0);
  if (d >= 0) return both(q.lawn, low, 5) + bumps * smooth(0, 4, d) - 0.5 * exp(-d / 0.8);
  // the wall: beds that stand out and shelves between them, then a slope of fallen rock down to the hill below
  const o = -d, at = 4.6 * o + 3.2 * sin(o * 1.45 + 2.4 * noise(s / 23, 1, 15)) + 7 * noise(s / 9, o / 5, 16) * smooth(0, 5, o), wall = y - 0.5 - max(0.2 * o, at); // prettier-ignore
  const foot = low - deep * 0.55 * exp(-(((o - 26) / 52) ** 2));
  const scree = y - deep - 0.8 * max(0, o - deep / 4.6);
  return max(both(min(wall, y), min(foot, y - 0.7 * o), 5), min(scree, foot + 6)) + bumps * 1.6 * smooth(10, 24, o);
}
export const part = (x, z) => smooth(0, 60, min(x - box[0], z - box[1], box[2] - x, box[3] - z));
export const water = () => -1e4;
export const shoulder = () => 0;
export const sand = () => 0;
/** 3 grass, 7 a trodden path, 13 rock, 1 forest */
export function kind(x, z) {
  const q = rim(x, z), g = noise(x / 23, z / 23, 21); // prettier-ignore
  if (q.d < 0.4) return q.d > -(q.deep / 4.6 + 6) && q.deep > 8 ? 13 : 1;
  if (hypot(x - 1, z - 47) < 7 + 2.5 * noise(x / 3, z / 3, 26)) return 7; // where everybody stands
  if (trod(x + 0.5 * g, z) < 1.25 + 0.5 * noise(x / 3, z / 3, 25)) return 7;
  return q.d < MEADOW(x, z) + 9 * g ? 3 : 1;
}
/** how far the grass reaches back from the rim */
export const MEADOW = (x, z) => 62 * smooth(-215, -120, x) * smooth(150, 70, x) + 5;
export function tint(x, z) {
  const k = kind(x, z), g = 0.88 + 0.2 * noise(x / 11, z / 11, 23) + 0.1 * noise(x / 3, z / 3, 24); // prettier-ignore
  return (k === 13 ? [107, 106, 103] : k === 3 ? [146, 130, 70] : k === 7 ? [158, 112, 74] : [44, 60, 32]).map((c) => c * g);
}
