// The streets of the test page as the numbers of a cell. Plain numbers, no page.
import { typify, REGION } from './rules.js';
// ---- the streets: [kind, style, length, depth, height, region, gap] ----
const { BANGKOK: B, CENTRAL: C, NORTH: N, ISAN: I, SOUTH: Z } = REGION;
const STREETS = {
  row: { w: 7, c: 4, list: [[0, 0, 20, 12, 13, B], [0, 0, 5, 14, 10, B], [0, 0, 5, 14, 13, B], [0, 0, 5, 14, 13, B], [0, 0, 16, 11, 9, B], [0, 5, 9, 14, 14, B], [0, 0, 5, 12, 7, B], [2, 0, 14, 11, 16, B]] }, // prettier-ignore
  lane: { w: 4.5, c: 6, list: [[0, 3, 20, 10, 7, B], [0, 4, 8, 8, 4, B], [0, 6, 10, 9, 9, B], [2, 1, 22, 12, 15, B], [0, 3, 15, 10, 9.5, B], [1, 1, 11, 10, 6.5, B, 4], [2, 4, 14, 11, 8, B, 3]] }, // prettier-ignore
  old: { w: 7, c: 5, list: [[0, 1, 24, 10, 7, C], [0, 1, 12, 9, 6.6, C], [0, 2, 20, 14, 8.4, Z], [0, 2, 15, 14, 8, Z], [0, 1, 16, 9, 7.2, N]] }, // prettier-ignore
  homes: { w: 5, c: 6, list: [[1, 0, 11, 9, 4.6, C, 6], [1, 1, 12, 10, 7, C, 6], [1, 2, 10, 8, 6.6, C, 6], [1, 7, 12, 10, 7.4, B, 6], [1, 11, 12, 9, 6.5, B, 6], [1, 6, 6, 5, 3.2, B, 6]] }, // prettier-ignore
  village: { w: 5, c: 6, list: [[1, 3, 12, 8, 6, I, 9], [1, 10, 4, 3.4, 4.6, I, 4], [1, 2, 11, 9, 6.6, I, 9], [1, 0, 12, 8, 4.4, I, 9], [1, 3, 10, 7, 5.6, C, 9], [1, 4, 13, 8, 7, N, 9]] }, // prettier-ignore
  south: { w: 5, c: 6, list: [[1, 12, 7, 6, 4.4, Z, 7], [1, 13, 9, 7, 3.6, Z, 7], [1, 12, 5, 6, 4.4, Z, 7], [1, 12, 15, 7, 4.4, Z, 7], [1, 13, 6, 5, 3.6, Z, 7], [1, 5, 11, 9, 6, Z, 8], [1, 8, 7, 6, 4.6, Z, 8], [1, 9, 9, 7, 4.6, Z, 6], [1, 9, 10, 6, 4.4, Z, 4], [1, 5, 10, 8, 5.6, Z, 8], [1, 8, 6, 6, 4.6, Z, 6]] }, // prettier-ignore
  works: { w: 8, c: 4, list: [[5, 7, 30, 18, 5.8, C, 8], [5, 7, 24, 20, 5.6, N, 7], [5, 0, 30, 18, 8, C, 8], [5, 5, 18, 14, 6.5, C, 6], [5, 2, 24, 18, 6, C, 8], [5, 3, 34, 22, 9, C, 10], [5, 1, 34, 20, 11, C, 10], [5, 4, 48, 10, 4, C, 8], [8, 0, 36, 22, 5.5, C, 8], [8, 0, 13, 8, 3.8, C, 8]] }, // prettier-ignore
  temples: { w: 8, c: 4, list: [[7, 0, 22, 11, 11, C, 7], [7, 0, 20, 10, 10, N, 7], [7, 0, 24, 11, 11, I, 7], [7, 0, 19, 10, 10, Z, 7], [7, 0, 22, 11, 11, N, 7], [7, 0, 20, 10, 10, C, 7], [7, 0, 22, 11, 11, B, 7]] },
  civic: { w: 8, c: 4, list: [[2, 5, 24, 11, 6.8, Z, 9], [2, 5, 20, 11, 6.8, Z, 9], [2, 3, 48, 10, 11, C, 12], [2, 2, 26, 14, 11, C, 10], [7, 0, 22, 11, 11, C, 14], [2, 1, 30, 12, 18, B, 8]] }, // prettier-ignore
};
/** S: side of the cell. -> { D, at: name -> how far north of the middle its street runs } */
export function streets(S) {
  const D = { n: [0, 0, 0], lanes: [], cars: [] },
    a = [],
    b = [],
    put = [],
    at = {};
  Object.entries(STREETS).forEach(([name, { w, c, list }], row) => {
    const y = -520 + row * 130;
    at[name] = y;
    D.lanes.push({ x: Float32Array.of(-260, 260), y: Float32Array.of(y, y), w, c });
    for (const side of [1, -1]) {
      let x = -30,
        i = side > 0 ? 0 : 3;
      while (x < 170) {
        const [k, st, L, W, H, reg, gap = 0] = list[i++ % list.length],
          back = k === 1 ? 6.5 : k > 4 ? 9 : k === 2 && st ? 6 : 3.1,
          yy = y + side * (w / 2 + back + W / 2),
          long = L >= W, // the longer side is the length of the box
          ang = long ? 0 : 0.5;
        a.push(Math.round(((x + L / 2) / S + 0.5) * 65535), Math.round((yy / S + 0.5) * 65535), Math.round(Math.max(L, W) * 50), Math.round(Math.min(L, W) * 50)); // prettier-ignore
        b.push(Math.round(ang * 65535), Math.round(H * 20), [0x8410, 0x9c0c, 0x6b4d, 0xa534, 0x7a27][i % 5], k);
        put.push([k, st, reg]);
        x += L + gap + 0.05;
      }
    }
  });
  D.a = Uint16Array.from(a);
  D.b = Uint16Array.from(b);
  D.n = [put.length, put.length, put.length];
  typify(D, 0, 0, S);
  put.forEach(([k, st, reg], i) => {
    const w = D.b[i * 4 + 3];
    D.b[i * 4 + 3] = k + 16 * st + 256 * (((w >> 8) & 15) + 16 * reg + 128);
  });

  return { D, at };
}
