// Who sells what along the rail: worked out once from seeds, used by all the models.
import { dice } from '../kit/ruins.js';
import { CLOTHS } from '../market/stalls.js';
const { floor } = Math;
// boards of goods: [theme, seed]; the first LOW of them hold only what a train may pass over
export const BOARDS = [
  ['veg', 1], ['veg', 2], ['veg', 5], ['herbs', 1], ['herbs', 4], ['fruit', 1], ['fruit', 3], ['mackerel', 1], ['sea', 2], ['sea', 5], ['eggs', 1], ['sweets', 1], ['food', 2],
  ['local', 1], ['dried', 1], ['paste', 2], ['flowers', 1], ['snacks', 3],
]; // prettier-ignore
/** narrow rows on the ground right beside the rail */
export const ROWS = [
  ['veg', 3],
  ['herbs', 2],
  ['fruit', 5],
  ['mackerel', 2],
];
const of = (...names) => BOARDS.map((b, i) => (names.includes(b[0]) ? i : -1)).filter((i) => i >= 0);
export const SELLERS = [
  { is: 'veg', low: of('veg', 'herbs'), high: of('veg', 'herbs'), hang: 'garlic', name: 'ผักสดจากสวน' },
  { is: 'fruit', low: of('fruit'), high: of('fruit', 'local'), hang: 'bags', name: 'ผลไม้ตามฤดูกาล' },
  { is: 'mackerel', low: of('mackerel'), high: of('mackerel', 'sea'), hang: null, name: 'ปลาทูแม่กลอง หน้างอ คอหัก' },
  { is: 'sea', low: of('sea', 'mackerel'), high: of('sea'), hang: null, name: 'กุ้ง หอย ปู ปลา' },
  { is: 'dried', low: of('eggs', 'herbs'), high: of('dried', 'paste'), hang: 'garlic', name: 'ของแห้ง กะปิคลองโคน' },
  { is: 'paste', low: of('herbs'), high: of('paste', 'herbs'), hang: 'bags', name: 'พริกแกงตำสด' },
  { is: 'sweets', low: of('sweets'), high: of('sweets', 'snacks'), hang: 'bags', name: 'ขนมไทย แม่สาย' },
  { is: 'food', low: of('food'), high: of('food', 'sweets'), hang: 'bags', name: 'อาหารตามสั่ง' },
  { is: 'flowers', low: of('fruit', 'eggs'), high: of('flowers'), hang: null, name: 'พวงมาลัย ดอกไม้สด' },
  { is: 'cloth', low: of('sweets'), high: of('snacks'), hang: 'shirts', name: 'เสื้อผ้า ๕๙ บาท' },
]; // prettier-ignore
const ORDER = [0, 2, 1, 3, 0, 5, 1, 2, 4, 0, 6, 3, 8, 1, 7, 0, 2, 9, 5, 3];
const LANES = {
  '-1': [
    [-22.6, -19.6],
    [-0.9, 2.3],
    [33.4, 36],
    [63, 66],
  ],
  1: [
    [-29.5, -26.4],
    [-1.4, 2],
    [19, 23],
    [47.6, 50.4],
  ],
}; // ways out between the stalls // prettier-ignore
/** { u, side, w, late, seller, seed, cover: 'awning' | 'striped' | 'parasol', colour, low, high: numbers of boards, crowdedly: 0..1 } */
export const STALLS = [];
for (const side of [-1, 1]) {
  const r = dice(side + 41);
  let n = side < 0 ? 0 : 7;
  for (let u = -57.5; u < 86;) {
    const w = 2.45 + 0.5 * r(),
      lane = LANES[side].find(([a, b]) => u + w > a && u < b);
    if (lane) {
      u = lane[1];
      continue;
    }
    const far = u > 46; // the market thins out towards the bend
    if (!far || r() < 0.72) {
      const seller = SELLERS[ORDER[(n * 3 + floor(r() * 2)) % ORDER.length]],
        q = r(),
        some = (list) => list[floor(r() * list.length)];
      STALLS.push({ u: u + w / 2, side, w: w - 0.06, late: r(), seller, seed: n, cover: q < (far ? 0.4 : 0.13) ? 'parasol' : q < 0.36 ? 'striped' : 'awning', colour: some(CLOTHS), low: some(seller.low), high: some(seller.high), row: r() < 0.7 ? ROWS.findIndex((b) => b[0] === ({ fruit: 'fruit', mackerel: 'mackerel', sea: 'mackerel', veg: 'veg', sweets: 'fruit' }[seller.is] ?? 'herbs')) : -1, far }); // prettier-ignore
    }
    n++;
    u += w;
  }
}
