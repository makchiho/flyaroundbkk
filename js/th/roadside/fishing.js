// Villages of fishermen, wherever houses stand near the sea: every household has its trade and keeps what belongs to it before its door, beside
// the house and along the lane. Pure sums, as rules.js. C.sea: which squares of a coarse grid are open sea (collect.js).
import { dice, from, LINK, BRIDGE } from './lines.js';
import { CLOTH } from './colours.js';
const REACH = 520, // metres from the water
  // length, depth, how far its middle stands from a wall at least
  ROOM = {
    netDry: [5.6, 1.7, 1.5],
    netHeap: [3, 2.2, 1.7],
    crabTraps: [3, 1.5, 1],
    squidLine: [5, 1.4, 1.5],
    squidRack: [3.6, 1.7, 1.5],
    iceBoxes: [3, 1.7, 1.1],
    boatUp: [8.4, 2.9, 2.2],
  },
  TRADES = [
    ['crabTraps', 'crabTraps', 'netHeap', 'iceBoxes'],
    ['squidLine', 'squidRack', 'iceBoxes', 'squidRack'],
    ['netDry', 'netHeap', 'iceBoxes', 'netDry'],
    ['boatUp', 'netHeap', 'netDry', 'crabTraps'],
  ];
// where people lie in the sun and few still fish: E, N, radius, km
const RESORTS = [
  [-243.0, -647.1, 2.6], // Patong
  [-243.2, -652.8, 2.2], // Karon
  [-242.8, -655.5, 1.6], // Kata
  [-244.5, -641.1, 1.3], // Kamala
  [-244.3, -636.7, 3], // Surin, Bang Tao
  [-249.7, -564.9, 4], // Khao Lak
  [-184.8, -632.0, 2.2], // Ao Nang
  [-183.4, -634.4, 1], // Railay
  [-190.6, -664.4, 1], // Phi Phi
  [-161.6, -677.7, 2.5], // Long Beach, Lanta
  [-49.2, -465.8, 3], // Chaweng
  [-50.5, -473.3, 2], // Lamai
  [-48.3, -450.2, 1.2], // Haad Rin
  [-61.2, -130.8, 3], // Hua Hin
  [-59.2, -135.7, 1.5], // Khao Takiab
  [-60.7, -105.0, 2], // Cha-am
  [38.5, -89.3, 3.5], // Pattaya
  [37.6, -94.8, 3], // Jomtien
  [102.7, -129.5, 1], // Sai Kaew, Samet
  [191.3, -179.9, 1.8], // White Sand, Chang
];
export const resort = (E, N) => RESORTS.some(([e, n, r]) => Math.hypot(E / 1000 - e, N / 1000 - n) < r);
/** metres from (x, y) to the open sea, 1e9 where there is none near: enough of it, so that a river does not count */
export function shore(sea) {
  if (!sea) return () => 1e9;
  const { n, step, a } = sea,
    k = Math.ceil(REACH / step);
  return (x, y) => {
    const i = x / step + n / 2 - 0.5,
      j = y / step + n / 2 - 0.5;
    let near = 1e9,
      wet = 0;
    for (let q = Math.max(0, Math.round(j) - k); q <= Math.min(n - 1, Math.round(j) + k); q++)
      for (let p = Math.max(0, Math.round(i) - k); p <= Math.min(n - 1, Math.round(i) + k); p++)
        if (a[q * n + p]) (wet++, (near = Math.min(near, Math.hypot(p - i, q - j) * step)));
    return wet > (2 * k + 1) ** 2 * 0.12 ? near : 1e9;
  };
}
export function fishing(C, boxes) {
  const far = shore(C.sea),
    { ground: g } = C;
  if (!C.sea || !C.sea.a.some((v) => v)) return;
  // many big blocks by the sea: hotels, whatever the place is called
  let big = 0;
  for (let b = 0; b < boxes.length; b += 7) big += boxes[b + 6] !== 5 && boxes[b + 5] > 11;
  const hotels = big > Math.max(6, C.houses * 0.05),
    share = hotels ? 0.04 : C.bars.length > 2 ? 0.1 : C.houses > 2200 ? 0.12 : C.town ? 0.4 : 0.8,
    clear = (x, y, a, l, w) => {
      for (const u of [-l / 2, -l / 4, 0, l / 4, l / 2])
        for (const v of [-w / 2, 0, w / 2]) {
          const [px, py] = from(x, y, a, u, v),
            k = g.look(px, py);
          if (k < 0 || k & 3 || g.trunk(px, py) || g.wet(px, py) || g.shut?.(px, py) || g.below(px, py) || !g.alone(px, py, 0.4))
            return false;
        }
      return true;
    },
    set = (name, x, y, a, D) => {
      const [l, w] = ROOM[name];
      if (C.bars.some(([p, q]) => Math.hypot(p - x, q - y) < 30)) return false; // guests sit there, nobody mends nets
      if (!clear(x, y, a, l, w)) return false;
      const n = Math.max(1, Math.round(l / 1.5));
      for (let i = 0; i < n; i++) g.take(...from(x, y, a, ((i + 0.5) / n - 0.5) * l, 0), w / 2);
      C.put(name, x, y, a + (name === 'boatUp' && D.is(0.5) ? Math.PI : 0), { size: D.in(0.94, 1.06), col: D.pick(CLOTH) });
      return true;
    },
    trade = (x, y) => TRADES[Math.floor(dice(Math.floor((C.ME + x) / 70), Math.floor((C.MN + y) / 70), 97)() * 4)]; // neighbours do the same
  for (let b = 0; b < boxes.length; b += 7) {
    const [x, y, L, W, t, , kind] = boxes.subarray(b, b + 7);
    if (resort(C.ME + x, C.MN + y)) continue;
    if (kind !== 1 || L * W < 24 || L * W > 300) continue;
    const D = dice(C.ME + x, C.MN + y, 96),
      d = far(x, y);
    // (in three steps: how far the sea is comes out a little different from every side one arrives, and what stands here must not)
    if (d > REACH || !D.is(share * (d < REACH / 3 ? 1 : d < (2 * REACH) / 3 ? 0.75 : 0.4))) continue;
    const T = trade(x, y),
      many = 1 + Math.floor(D() * 2.6),
      // the walls, those that look on the lane first
      walls = [0, 1, 2, 3]
        .map((i) => {
          const n = t + (i * Math.PI) / 2,
            c = Math.cos(n),
            s = Math.sin(n),
            out = (i % 2 ? W : L) / 2;
          let road = 40;
          for (let q = 1; q < 40 && road === 40; q++) if (g.look(x + c * (out + q), y + s * (out + q)) & 1) road = q;
          return { c, s, out, road, long: i % 2 ? L : W, a: Math.atan2(c, -s) };
        })
        .sort((p, q) => p.road - q.road);
    for (let i = 0; i < many; i++) {
      const name = T[(i + Math.floor(D() * 2)) % 4],
        [l, , off] = ROOM[name];
      search: for (const w of walls)
        for (const more of [0, 1.2, 2.8])
          for (const u of [0, -1, 1]) {
            const e = w.out + off + more,
              v = u * Math.max(1, (w.long + l) / 2 - 1.5) * 0.7;
            if (set(name, x + w.c * e - w.s * v, y + w.s * e + w.c * v, w.a, D)) break search;
          }
    }
  }
  // along the lanes
  for (const l of C.lines) {
    if (l.c < 3.5 || l.c > 6.6 || l.f & (LINK | BRIDGE)) continue;
    for (let s = 8; s < l.len - 8; s += 17)
      for (const side of [1, -1]) {
        const D = dice(C.ME + l.at(s)[0], C.MN + l.at(s)[1], 98 + side),
          [mx, my] = l.at(s);
        if (!D.is(share * 0.45) || resort(C.ME + mx, C.MN + my)) continue;
        const d = far(mx, my);
        if (d > REACH * 0.8) continue;
        const name = trade(mx, my)[Math.floor(D() * 4)];
        if (name === 'boatUp') continue;
        const [x, y, a] = l.beside(s + D.in(-5, 5), side, l.half + 0.9 + ROOM[name][1] / 2);
        set(name, x, y, a, D);
      }
  }
}
