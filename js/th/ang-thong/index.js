// Ko Wua Ta Lap in the marine park of Ang Thong: the beach with its floating pier, the ranger station, the trail with ropes and five resting places,
// and the sharp rock at its end, two hundred metres over the bay. Way, beach, pier and resting places: the open map (OpenStreetMap, Overture);
// the islands themselves are the survey's. Huts, signs and boats are made up.
import { rocks, stone } from '../karst.js';
import { buoys, fleet, kayak, palms, sand, shack, walkway } from '../andaman.js';
import { bench } from '../kit/parts.js';
import { place, BEACH, PATH, TOP, TRAIL } from './place.js';
export { place };
const { hypot, max, sin, cos, round } = Math;
/** a line in steps of about `every` metres */
const even = (L, every) => {
  const o = [];
  L.forEach((a, i) => {
    const b = L[i + 1];
    if (!b) return void o.push(a);
    const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / every));
    for (let k = 0; k < n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return o;
};
/** the same with heights: over the ground on both sides of the way, and without leaps */
const lay = (P, L, w, every) => {
  const Q = even(L, every),
    high = Q.map(([x, z], i) => {
      const a = Q[max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (-(b[1] - a[1]) / l) * w, v = ((b[0] - a[0]) / l) * w; // prettier-ignore
      return max(P.ground(x, z), P.ground(x + u, z + v), P.ground(x - u, z - v)) + 0.1;
    });
  return Q.map(([x, z], i) => [x, max(high[i], ((high[i - 1] ?? high[i]) + high[i] + (high[i + 1] ?? high[i])) / 3), z]);
};
const RESTS = [[-62, 203, 1, 'จุดพักที่ 1', 'REST 1  100 m'], [-73, 268, 2, 'จุดพักที่ 2', 'REST 2  200 m'], [-64.5, 356, 3, 'จุดพักที่ 3', 'REST 3  300 m'], [-29.5, 351, 4, 'จุดพักที่ 4', 'REST 4  350 m'], [-34, 464, 5, 'จุดพักที่ 5', 'REST 5  450 m']]; // prettier-ignore
// blades of limestone round the platform: x, z, half axes, height over it
const BLADES = [[-62, 501.6, 3.4, 1.7, 2.1], [-65, 505, 3, 3.6, 1.2], [-47, 503.4, 2.0, 2.8, 1.5], [-43.4, 506, 2.4, 2, 2.6], [-58.4, 508.8, 4, 1.8, 1.9], [-50, 510, 3.4, 1.6, 1.2], [-57.5, 497.2, 1.5, 1.0, -0.4], [-50.5, 496.4, 2.0, 1.2, -0.7]]; // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x35a79c).flat([[-1200, -1500], [1500, -1500], [1500, 1200], [-1200, 1200]], 0)); // prettier-ignore
  // ---- the bay ----
  const shore = sand(P, 'beach', BEACH, { y: 1.7, soft: 16, cell: 2.5, near: 320, land: true });
  const ring = (x, z, a, b, i) => Array.from({ length: 11 }, (_, k) => [x + a * (1 + 0.2 * sin(i * 2 + k * 2.1)) * cos(k * 0.5712), z + b * (1 + 0.2 * cos(i * 3 + k * 1.7)) * sin(k * 0.5712)]); // prettier-ignore
  yield* rocks(P, 'islet', [{ plan: [[128, -729], [111, -723], [100, -718], [97, -704], [101, -690], [106, -679], [123, -684], [137, -694], [144, -706], [143, -718]], h: 27, seed: 31, lean: 0.03, notch: 3.2, trees: 6, tall: [3, 7], peaks: [[120, -706, 27, 16]] }], { near: 420, close: 60, cells: [6, 2.4, 1.2] }); // prettier-ignore
  yield* rocks(P, 'blades', BLADES.map(([x, z, a, b, h], i) => ({ plan: ring(x, z, a, b, i), h: TOP.y + h, foot: TOP.y - 7, seed: 70 + i, notch: 0, ledges: 0.5, drip: 0, rough: 0.8, hollow: 0.6, crags: 0.5, lean: 0.12, shoulder: 0.99, round: 0.8 })), { near: 160, close: 24, cells: [2, 0.7, 0.3], green: 0.12 }); // prettier-ignore
  const pier = [[-33, 1.75, 74], [-26, 0.75, 70.6], [27, 0.6, 46]];
  P.part('pier', { near: 200, close: 0 }, (g) => {
    walkway(g, pier, { w: 2.4, mat: 'teak', colour: 0x8a7252, rail: 'rope', sides: [-1], piles: 3.4, down: () => -3.2 });
    walkway(g, [[27, 0.6, 46], [33, 0.6, 58]], { w: 3, mat: 'teak', colour: 0x8a7252, rail: 0, piles: 3.4, down: () => -3.6 });
  });
  buoys(P, 'swimming', [[4, 88], [22, 110], [30, 150], [36, 190], [48, 222]], 4);
  fleet(P, 'longtails', 'longtail', [[-22, 98, 62, 0x2f7fb8], [-14, 116, 66, 0xd8452f], [-2, 140, 60, 0x2f9a62], [36, 84, 20, 0xe8b02c]], { near: 80 });
  fleet(P, 'speedboats', 'speedboat', [[14, 41, 64], [58, 74, 40], [66, 100, 48]], { near: 100 });
  fleet(P, 'tour boats', 'tourboat', [[92, 30, 75, 0x2f6fae], [150, -60, 40, 0xf2f0e8], [340, -120, 110, 0x2f9a62]], { near: 120 });
  P.copies('kayaks', { near: 60, far: 400, close: 0 }, kayak, Array.from({ length: 11 }, (_, i) => [-38 + i * 1.55, shore(-38 + i * 1.55, 142 + i * 2.7) + 0.1, 142 + i * 2.7, 62, 1, [0xe8b02c, 0xd8452f, 0x2f7fb8][i % 3]])); // prettier-ignore
  // two boats drawn up on the sand, and those who came with them
  fleet(P, 'on the sand', 'longtail', [[-17, 132, 250, 0xe8b02c], [6, 186, 236, 0x2f9a62]], { near: 80, draught: 0.55 });
  P.crowd(-26, 118, 5, 4, { hours: [7, 18] });
  P.crowd(-12, 168, 7, 6, { turn: 70, hours: [8, 18] });
  palms(P, [[-60, 78], [-72, 116], [-58, 146], [-34, 184], [-6, 218]], 9, { seed: 5 });
  // ---- the station ----
  P.part('station', { near: 170, close: 26 }, (g) => {
    const put = (x, z, t, f) => g.at(x, P.ground(x, z), z, t, 1, f);
    put(-78, 84, 40, (g) => shack(P, g, 'trip', { w: 7, d: 4.6, sign: ['อุทยานแห่งชาติหมู่เกาะอ่างทอง', 'ANG THONG NATIONAL PARK'], seed: 3, roof: true }));
    put(-93, 120, 65, (g) => shack(P, g, 'food', { w: 8, d: 5, sign: ['ร้านอาหารสวัสดิการ', 'PARK KITCHEN'], seed: 8, roof: true }));
    for (const [x, z, t] of [[-84, 128, 40], [-80, 122, 70], [-76, 130, 10]]) put(x, z, t, (g) => bench(g, 1.8, 'teak', 0x7a5c3e));
    put(-121, 180, 155, (g) => {
      g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(1.35, -0.4, 0, 0.14, 2.6, 0.14));
      g.at(0, 1.1, 0.08, 0, 1, (g) => P.sign(g, ['จุดชมวิวผาจันทร์จรัส', 'PHA CHAN CHARAT VIEWPOINT', '500 m   60 min'], 2.7, 1.05, { back: 0x3a2a1a, ink: 0xf2dc9a })); // prettier-ignore
    });
  });
  // ---- the trail ----
  const way = lay(P, PATH, 0.7, 4),
    up = lay(P, TRAIL, 0.75, 3);
  // the wood comes up to the ropes: young trees and bamboo at arm's length, tall ones behind
  up.forEach(([x, , z], i) => {
    const a = up[max(0, i - 1)], b = up[Math.min(up.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, u = -(b[2] - a[2]) / l, v = (b[0] - a[0]) / l; // prettier-ignore
    for (const side of [-1, 1]) {
      const r = (((sin(i * 12.99 + side * 78.2) * 43758.5) % 1) + 1) % 1, d = side * (2.3 + 2.2 * r), e = side * (6 + 3 * r), free = (px, pz, m) => up.every((p) => hypot(p[0] - px, p[2] - pz) > m); // prettier-ignore
      if (free(x + u * d, z + v * d, 1.9) && P.ground(x + u * d, z + v * d) < 197) P.tree(r < 0.25 ? 'bamboo' : 'mango', x + u * d, z + v * d, 1.2 + 1.8 * r, { turn: r * 3600, lamp: 0 });
      const high = Math.min(7 + 6 * r, z > 380 ? 192 - P.ground(x + u * e, z + v * e) : 99); // nothing may stand before the view
      if (i % 2 && high > 4 && free(x + u * e, z + v * e, 4)) P.tree(['fig', 'tamarind', 'angsana'][(i + side + 3) % 3], x + u * e, z + v * e, high, { turn: r * 3600, lamp: 0 });
    }
  });
  // its last steps lead on to the platform
  const end = up.at(-1);
  P.part('path', { near: 90, close: 0 }, (g) => P.path(g, PATH, 1.8, { mat: 'sand', colour: 0xcbb890, lift: 0.05, step: 3 }));
  const LONG = 30;
  for (let i = 0; i + 1 < up.length; i += LONG)
    P.part('trail ' + i, { near: 60, close: 0 }, (g) => {
      const mine = up.slice(i, i + LONG + 1);
      walkway(g, mine, { w: 1.5, mat: 'slabs', colour: 0xa8957a, rail: 'rope', piles: 3, pile: 0, thick: 0.5, age: 0.8 });
    });
  P.part('last steps', { near: 90, close: 0 }, (g) => walkway(g, [end, [TOP.x, TOP.y + 0.32, TOP.z - 4.0]], { w: 1.5, mat: 'slabs', colour: 0xa8957a, rail: 'rope', pile: 0, thick: 0.5, age: 0.8 })); // prettier-ignore
  P.part('rests', { near: 90, close: 14 }, (g) => {
    for (const [x, z, , th, en] of RESTS)
      g.at(x, P.ground(x, z), z, x < -50 ? 90 : -90, 1, (g) => {
        g.ink('teak', 0x8a7252, { q: 1, age: 0.6 }).box(0, -1.2, 0, 3.4, 1.38, 2.4);
        g.at(0, 0.18, -0.8, 0, 1, (g) => bench(g, 2.2, 'teak', 0x7a5c3e));
        g.ink('teak', 0x5a4028, { age: 0.6 }).box(1.55, 0.1, 1, 0.1, 1.5, 0.1);
        g.at(1.55, 1.1, 1.07, 0, 1, (g) => P.sign(g, [th, en], 0.95, 0.42, { back: 0x3a2a1a, ink: 0xf2dc9a }));
      });
  });
  // ---- the rock at the end ----
  P.part('platform', { near: 160, close: 16 }, (g) =>
    g.at(TOP.x, TOP.y, TOP.z, 0, 1, (g) => {
      const n = g.level ? 26 : 1;
      for (let i = 0; i < n; i++) g.ink('teak', 0x8a7252, { q: 1, age: 0.75 }).box(0, 0.22, -4 + ((i + 0.5) * 8) / n, 8.4, 0.08, 8 / n - (n > 1 ? 0.02 : 0), { under: true }); // prettier-ignore
      g.ink('teak', 0x6a5238, { age: 0.8 }).box(0, -3, 0, 8, 3.2, 7.6);
      const R = [[0.9, -3.9], [4.1, -3.9], [4.1, 3.9]], L = [[-0.9, -3.9], [-4.1, -3.9], [-4.1, 3.9], [4.1, 3.9]]; // prettier-ignore
      for (const W of [R, L]) {
        const Q = even(W, 1.6);
        for (const [x, z] of Q) g.box(x, 0.3, z, 0.1, 1.05, 0.1);
        g.ink('rope');
        for (const y of [0.72, 1.24]) for (let i = 0; i + 1 < Q.length; i++) g.tube([[Q[i][0], y, Q[i][1], 0.022], [(Q[i][0] + Q[i + 1][0]) / 2, y - 0.07, (Q[i][1] + Q[i + 1][1]) / 2, 0.022], [Q[i + 1][0], y, Q[i + 1][1], 0.022]], 5); // prettier-ignore
        g.ink('teak', 0x6a5238, { age: 0.8 });
      }
      g.at(3.2, 0.3, 2.9, -150, 1, (g) => {
        g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(0.85, 0, 0, 0.1, 1.9, 0.1));
        g.at(0, 1.0, 0.07, 0, 1, (g) => P.sign(g, ['ผาจันทร์จรัส', 'PHA CHAN CHARAT', '200 m'], 1.7, 0.85, { back: 0x3a2a1a, ink: 0xf2dc9a }));
      });
      g.at(-3, 0.3, 3, 0, 1, (g) => bench(g, 1.8, 'teak', 0x7a5c3e));
    }),
  );
  // ---- who is there ----
  P.crowd(TOP.x - 2.6, TOP.z - 2.6, 3, 0.9, { y: TOP.y + 0.3, turn: 180, snap: { share: 0.7, hours: [8, 18] }, hours: [7, 18] });
  P.crowd(TOP.x + 2.7, TOP.z - 2.2, 2, 0.8, { y: TOP.y + 0.3, turn: 160, snap: { share: 0.5, hours: [8, 18] }, hours: [8, 17] });
  P.seat([[TOP.x - 3.3, TOP.y + 0.76, TOP.z + 3, 180], [TOP.x - 2.6, TOP.y + 0.76, TOP.z + 3, 180]], { hours: [8, 18] });
  P.walk(up.filter((_, i) => i % 2 === 0 || i === up.length - 1), { width: 0.5, perMetre: 0.05, hours: [7, 18] });
  P.walk(way.map((p) => [p[0], undefined, p[2]]), { width: 1, perMetre: 0.09, hours: [7, 19] });
  P.walk([[-46, 104], [-40, 140], [-20, 176], [6, 208]], { width: 5, perMetre: 0.12, hours: [7, 19] });
  P.crowd(-88, 114, 6, 3, { hours: [7, 20] });
  P.crowd(-28, 78, 5, 3, { hours: [8, 17] });
  P.crowd(-30, 160, 6, 6, { turn: 70, hours: [8, 18] });
  P.lamp(-78, 6, 88, 0.4, 0xffd49a), P.lamp(-90, 6, 118, 0.5, 0xffd49a), P.lamp(-31, 4, 74, 0.35, 0xffd49a);
  P.point({ id: 'pha-chan', name: 'Pha Chan Charat', local: 'ผาจันทร์จรัส', x: TOP.x, y: TOP.y, z: TOP.z, r: 7, kind: 'view', about: 'Two hundred metres over the bay, at the end of a path with ropes. The islands to the north are Ko Mae Ko, with a green lake inside it, and Ko Sam Sao.' }); // prettier-ignore
  P.point({ id: 'wua-ta-lap', name: 'Ko Wua Ta Lap', local: 'เกาะวัวตาหลับ', x: -34, z: 92, r: 12, kind: 'beach', about: 'The island of the sleeping cow. The rangers live here, and here the trail to the viewpoint begins.' }); // prettier-ignore
}
