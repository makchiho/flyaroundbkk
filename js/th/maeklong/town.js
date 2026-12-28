// The houses round the market: rows of shophouses of wood and concrete along the rail and the two streets.
import { groups } from '../groups.js';
import { shophouse } from '../kit/houses.js';
import { end } from './ends.js';
import { byRail } from './track.js';
const PAINT = [0xe4d8bc, 0xd8c4a0, 0xb8c8c0, 0xd8b8a0, 0xc8d0d8, 0xe0d0a8, 0xcfc0b4], WOOD = [0x7a5a40, 0x8a6a4a, 0x6a5444, 0x94806a], SHUT = [0x3a6a58, 0x5a7a8a, 0x8a4a38, 0x6a6a5a]; // prettier-ignore
const NAMES = [
  'ร้านทองใบ',
  'แม่กลองการยาง',
  'ข้าวสารเจ๊ศรี',
  'สมใจพานิช',
  'กาแฟลุงดำ',
  'ร้านยาใจดี',
  'ก๋วยเตี๋ยวเรือยายปุ้ย',
  'บ้านขนมจีน',
  'เครื่องเขียนนานา',
  'ตัดผมชายบุญมี',
  'อวนแหคลองโคน',
  'ผ้าม่านมณี',
];
// rows: x, z of the middle of the first house's front, the way it looks, how many, how wide, how deep, how many of wood
const ROWS = [
  [-56.6, -9.4, 0, 5, 4.6, 9, 1], [-33.6, -8.4, 0, 3, 4.8, 7.6, 2], [-6, -9.8, 0, 2, 4, 5, 2], [5, -8.6, 0, 2, 4.5, 6, 0], [28, -8.6, 0, 2, 5, 4.5, 1],
  [58.4, -26.6, 180, 12, 4.7, 11, 3], [-15.4, -26.6, 180, 3, 4.6, 10, 0], [-31, -31.6, 180, 6, 4.6, 11, 4],
  [-61, 11.6, -104.7, 8, 4.7, 9, 2], [-47.5, 46.4, 75.3, 7, 4.7, 8, 5], [50.6, 24.6, 101, 4, 4.6, 6, 1],
]; // prettier-ignore
export function town(P) {
  let k = 0;
  const one = (g, i, w, d, wood, ends = []) => {
    const o = { w: w - 0.02, d, floors: wood ? 2 : 2 + ((i * 7) % 5 === 0 ? 1 : 0) + ((i * 3) % 4 === 0 ? 1 : 0), style: wood ? 'wood' : 'modern', colour: wood ? WOOD[i % 4] : PAINT[(i * 3) % 7], shutter: SHUT[i % 4], seed: i, back: true, age: 0.5 + 0.1 * (i % 4), sign: i % 2 ? (g, w) => P.sign(g, [NAMES[i % NAMES.length]], w * 0.72, 0.62, { back: [0xf4ecd8, 0x2a5a4a, 0xb8281c, 0x2a4a7a][i % 4], ink: i % 4 ? 0xfff4dc : 0x7a1c14 }) : undefined }; // prettier-ignore
    shophouse(g, o);
    for (const side of ends) end(g, side, o.w, d, o);
  };
  const first = ROWS.map((q) => ((k += q[3]), k - q[3]));
  // along the rail, along the street to the north, along the street to the south: a piece each
  for (const [name, mine] of [['rail', [0, 1, 2, 3, 4]], ['north', [5, 6, 7]], ['south', [8, 9, 10]]]) // prettier-ignore
    groups(P, 'houses ' + name, { near: 130, close: 4, within: 15 }, function* (g) {
      for (const j of mine) {
        const [x, z, turn, n, w, d, wooden] = ROWS[j], a = (turn * Math.PI) / 180; // prettier-ignore
        for (let i = 0; i < n; i++) {
          g.at(x + Math.cos(a) * w * i, 0, z - Math.sin(a) * w * i, turn, 1, (g) => one(g, first[j] + i, w, d, (i * 5) % n < wooden, [-1, 1].filter((s) => i === (s < 0 ? 0 : n - 1) && !(j === 0 && s > 0) && !(j === 1 && s < 0)))); // prettier-ignore
          yield;
        }
      }
    });
  // where the line bends away, houses follow it on both sides
  P.part('bend', { near: 130, close: 4 }, function* (g) {
    let i = k;
    for (const [side, from, to, back] of [[-1, 67, 113, 8.2], [1, 88, 118, 8.4]]) // prettier-ignore
      for (let u = from; u < to; u += 4.75, i++) {
        byRail(g, u, side, (g) => one(g.move(0, 0, -back), i, 4.7, 5.5, i % 3 !== 0));
        yield;
      }
  });
}
