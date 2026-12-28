// The stands as places to use: what each kind sells, where its lamps hang, where one stands to buy, sits to eat, and who minds it.
// sit: how high the keeper's seat is; without it they stand, and then nothing solid may be there (tools/test/roadside.mjs).
// All places in the stand's own metres: u along its front, v towards the road, where the customers are.
import { BOARDS, STORES } from './goods.js';
const at = (...t) => t.map((s) => BOARDS.findIndex((b) => b[0].startsWith(s))).filter((i) => i >= 0);
const S = (goods, boards, more = {}) => ({
  goods,
  boards,
  stand: [0, 1.15],
  keeper: [0, -0.75],
  seats: [],
  lamps: [[0, 0.9, 1.9, 0.42]],
  open: [6, 22],
  ...more,
});
// prettier-ignore
export const STANDS = {
  cartGrill: S('grill', at('ไก่ย่าง', 'หมูปิ้ง'), { open: [5, 21] }),
  cartBalls: S('balls', at('ลูกชิ้น')),
  cartNoodle: S('noodle', at('ก๋วยเตี๋ยว', 'บะหมี่'), { open: [10, 23], lamps: [[0, 0.75, 2, 0.44]] }),
  cartFruit: S('fruitcart', at('ผลไม้สด')),
  cartDrinks: S('drinks', at('ชาเย็น', 'น้ำผลไม้')),
  cartRoti: S('roti', at('โรตี'), { open: [15, 24] }),
  cartSweets: S('sweets', at('ขนมไทย')),
  cartFried: S('fried', at('กล้วยทอด', 'ปาท่องโก๋'), { open: [5, 19] }),
  cartSquid: S('squid', at('ปลาหมึก'), { open: [15, 24] }),
  cartInsects: S('insects', at('แมลง'), { open: [16, 24], lamps: [[0, 0.85, 1.8, 0.44]] }),
  cartPorridge: S('porridge', at('โจ๊ก'), { open: [5, 9.4], lamps: [[0, 0.75, 2, 0.44]] }),
  cartDough: S('dough', at('ปาท่องโก๋'), { open: [5, 9.4] }),
  cartCoffee: S('oldcoffee', at('ชาเย็น'), { open: [5, 10] }),
  somtam: S('somtam', at('ส้มตำ', 'ไก่ย่าง'), { stand: [0.3, 1.7], keeper: [0.2, -0.5], open: [9, 21], lamps: [[-0.9, 0.75, 2, 0.33], [0.9, 0.75, 2, 0.33]] }),
  fruitStand: S('fruit', at('ส้ม มะม่วง', 'ผลไม้สด'), { stand: [0, 1.9], keeper: [0.9, -0.8], open: [7, 21], lamps: [[-1, 0.85, 2, 0.33], [1, 0.85, 2, 0.33]] }),
  durianStand: S('fruit', at('ทุเรียน'), { stand: [0.8, 1.5], keeper: [1.1, -0.5], open: [8, 22], lamps: [[0, 0.85, 2, 0.55]] }),
  coconutStand: S('coconut', at('มะพร้าว'), { stand: [0.1, 1.3], keeper: [0.2, -0.6], lamps: [] }),
  curryStand: S('curry', at('ข้าวแกง', 'ข้าวราดแกง'), { stand: [0, 1.6], keeper: [0, -0.55], open: [6, 15], lamps: [[0, 0.65, 2.1, 0.60]] }),
  garlandStand: S('garland', at('พวงมาลัย'), { open: [5, 20] }),
  lottery: S('lottery', at('ลอตเตอรี่'), { stand: [0, 0.95], open: [8, 19], lamps: [] }),
  bottleRack: S('bottles', at('น้ำมันขวด'), { stand: [0, 0.9], open: [5, 22], lamps: [] }),
  coinPump: S('handpump', at('น้ำมันขวด'), { stand: [0, 1.0], open: [0, 24], lamps: [[0, 0.3, 2.3, 0.16]] }),
  handPump: S('handpump', at('น้ำมันขวด'), { stand: [0, 1.0], open: [5, 22], lamps: [] }),
  tyreShop: S('tyres', at('ปะยาง'), { stand: [0.4, 1.9], keeper: [0.2, -0.1], open: [7, 22], lamps: [[0, 0.25, 2.2, 0.60]] }),
  bambooRice: S('khaolam', at('ข้าวหลาม'), { open: [7, 19], lamps: [] }),
  crafts: S('crafts', at('งานสาน'), { stand: [0, 1.7], keeper: [1.1, -0.6], open: [8, 18], lamps: [] }),
  potteryYard: S('pots', at('โอ่ง'), { stand: [0, 1.6], keeper: [1.3, -1.0], open: [8, 18], lamps: [] }),
  vegStand: S('veg', at('ผักสด'), { stand: [0, 1.5] }),
  fishStand: S('fish', at('ปลาทู'), { stand: [0, 1.5] }),
  clothStand: S('clothes', at('เสื้อผ้า'), { stand: [0, 1.4], keeper: [0.6, -0.9] }),
  trinkets: S('trinkets', at('ของฝาก'), { stand: [0, 1.1], lamps: [[0, 0.65, 1.9, 0.44]] }),
  coffee: S('coffee', at('บ้านกาแฟ'), { stand: [-0.2, 1.55], keeper: [-0.2, 0.2], open: [6, 20], seats: [[-1.38, 2.1], [-0.42, 2.1], [0.42, 2.1], [1.38, 2.1]], lamps: [[0, 1.2, 2.4, 0.4]] }),
  shop: S('shop', at('ร้านสะดวก'), { stand: [0, 5.2], keeper: [4.4, 1.5], open: [0, 24], lamps: [[-3, 5, 3, 0.4], [3, 5, 3, 0.4]] }),
  grocer: S('grocer', BOARDS.map((_, i) => i).slice(STORES), { stand: [0.7, 2.1], keeper: [0.75, 0.25], open: [6, 21], seats: [[-1.9, 2.65], [-1.3, 2.65]], lamps: [[0, 2.4, 2.2, 0.5]] }),
  pump: S('pump', at('นกแก้ว'), { stand: [0, 1.0], keeper: [0.9, 0.7], open: [0, 24], lamps: [] }),
  winStand: S('taxi', at('วินมอ'), { stand: [0, 1.2], keeper: [-0.9, -0.34], sit: 0.48, role: 'win', seats: [[0, -0.35], [0.7, -0.35]], open: [5, 24], lamps: [[0, 0.2, 2.1, 0.2]] }),
};
// who stands in the place of an evening's stand in the morning
export const EARLY = { cartNoodle: 'cartPorridge', cartRoti: 'cartDough', cartSquid: 'cartCoffee', cartInsects: 'cartDough' };
// what is left of a stand when it has shut: things under a sheet, a shed with its cloths let down; the rest stays as it is
const SHEDS = ['somtam', 'fruitStand', 'durianStand', 'curryStand', 'crafts'],
  TABLES = ['garlandStand', 'coconutStand', 'bambooRice', 'vegStand', 'fishStand', 'clothStand', 'trinkets'];
export const shut = (kind) =>
  kind.startsWith('cart') ? 'cartShut' : kind === 'grocer' ? 'grocerShut' : SHEDS.includes(kind) ? 'shedShut' : TABLES.includes(kind) ? 'tableShut' : kind === 'lottery' ? 'stools' : null; // prettier-ignore
// the cell of the sheet for its sign board
export const boardFor = (kind, dice) => (STANDS[kind]?.boards.length ? dice.pick(STANDS[kind].boards) : 0);
