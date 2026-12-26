// What street sellers have, by the kind of stall and the region, with fair prices. [Thai, English, baht, region (nothing: everywhere)]
//   goodsOf(kind, region) -> [{ th, en, baht }]   wares(role, region, seed, hour) -> what somebody with this role sells, or null
const G = {
  grill: [
    ['หมูปิ้ง', 'grilled pork skewer', 10],
    ['ไก่ย่าง', 'grilled chicken', 60],
    ['ไส้อั่ว', 'northern herb sausage', 50, 'north'],
    ['ไส้กรอกอีสาน', 'sour Isan sausage', 20, 'isan'],
    ['ปลาเผา', 'salt-grilled fish', 160],
    ['ข้าวจี่', 'grilled sticky rice with egg', 10, 'isan'],
    ['ไก่กอและ', 'chicken in coconut curry', 25, 'south'],
  ],
  noodle: [
    ['ก๋วยเตี๋ยวเรือ', 'boat noodles', 20, 'central'],
    ['บะหมี่หมูแดง', 'egg noodles with red pork', 60],
    ['ก๋วยเตี๋ยวน้ำใส', 'clear noodle soup', 50],
    ['ข้าวซอย', 'khao soi', 50, 'north'],
    ['ขนมจีนน้ำยา', 'rice noodles with fish curry', 45, 'south'],
    ['ก๋วยจั๊บญวน', 'Vietnamese-style noodle soup', 45, 'isan'],
  ],
  wok: [
    ['ผัดไทย', 'pad thai', 60],
    ['ข้าวกะเพราไข่ดาว', 'basil pork with a fried egg', 55],
    ['หอยทอด', 'crispy mussel pancake', 70],
    ['ข้าวผัด', 'fried rice', 50],
  ],
  fruit: [
    ['มะม่วงน้ำปลาหวาน', 'green mango with sweet fish sauce', 30],
    ['แตงโม', 'cold watermelon', 20],
    ['ฝรั่ง', 'guava', 20],
    ['สับปะรด', 'pineapple', 20],
    ['เงาะ', 'a kilo of rambutans', 35],
    ['ทุเรียน', 'durian', 180, 'south'],
    ['ลำไย', 'a bunch of longans', 40, 'north'],
  ],
  drink: [
    ['ชาเย็น', 'iced Thai tea', 25],
    ['กาแฟโบราณ', 'old-style iced coffee', 25],
    ['น้ำมะพร้าว', 'cold coconut', 40],
    ['น้ำอ้อย', 'sugar cane juice', 20],
    ['น้ำส้มคั้น', 'fresh orange juice', 30],
  ],
  sweet: [
    ['ข้าวเหนียวมะม่วง', 'mango with sticky rice', 80],
    ['โรตีกล้วย', 'banana roti', 40],
    ['ขนมครก', 'coconut puddings', 30],
    ['ไอติมกะทิ', 'coconut ice cream', 25],
    ['ขนมเบื้อง', 'crispy little pancakes', 30],
  ],
  salad: [
    ['ส้มตำไทย', 'papaya salad', 45],
    ['ส้มตำปูปลาร้า', 'papaya salad with crab and fermented fish', 45, 'isan'],
    ['ลาบหมู', 'spicy minced pork', 60],
    ['ยำวุ้นเส้น', 'glass noodle salad', 60],
  ],
  market: [
    ['มะม่วง', 'a kilo of mangoes', 50],
    ['ผักบุ้ง', 'a bunch of morning glory', 10],
    ['พริกแห้ง', 'dried chillies', 20],
    ['กล้วยน้ำว้า', 'a hand of bananas', 25],
    ['ปลาทู', 'steamed mackerel', 40],
  ],
  flower: [
    ['พวงมาลัย', 'jasmine garland', 20],
    ['ดอกบัว', 'lotus bouquet', 30],
    ['ดอกดาวเรือง', 'marigolds', 20],
  ],
  lottery: [['ลอตเตอรี่', 'lottery ticket', 80]],
  craft: [
    ['ผ้าทอ', 'handwoven scarf', 250],
    ['ย่าม', 'embroidered shoulder bag', 180, 'north'],
    ['ผ้าขาวม้า', 'checked cotton cloth', 120],
    ['กระติ๊บข้าว', 'sticky rice basket', 90, 'isan'],
  ],
  sea: [
    ['ปลาหมึกแห้ง', 'dried squid', 100],
    ['กุ้งเผา', 'grilled prawns', 150],
    ['หอยแมลงภู่', 'steamed mussels', 60],
  ],
  hat: [
    ['หมวกฟาง', 'straw hat', 99],
    ['แว่นกันแดด', 'sunglasses', 99],
    ['กางเกงช้าง', 'elephant trousers', 120],
  ],
};
const SELLS = { cook: ['grill', 'noodle', 'wok', 'salad'], market: ['market', 'fruit', 'sweet', 'drink'], flower: ['flower'], lottery: ['lottery'], hill: ['craft'], fisher: ['sea'], stall: Object.keys(G) }; // prettier-ignore
export const kinds = Object.keys(G);
export const goodsOf = (kind, region) =>
  (G[kind] ?? G.market).filter((g) => !g[3] || g[3] === region).map(([th, en, baht]) => ({ th, en, baht }));
export function wares(role, region, seed) {
  const k = SELLS[role];
  return k ? goodsOf(k[Math.floor(seed * 9973) % k.length], region) : null;
}
