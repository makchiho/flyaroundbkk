// Who one can be and what there is to wear. An outfit is a handful of words, one from each list below:
//   { sex, build, face, skin, hair, dye, top, topc, legs, legsc, feet, feetc, head, headc, back, backc, eyes }
// cut(outfit) makes of it what build.js wants to know, paint(outfit) the colours and the face for the shader: a new colour needs no new body.
// { figure: 'man' } is somebody out of a file instead, clothes and all, see figures.js.
import { dice } from './maths.js';
import { FIGURES } from './figures.js';

const C = (id, en, th, hex) => ({ id, en, th, c: hex });
// skin from light to dark, as one meets it between Chiang Mai and Yala, and visitors
const SKIN = [['ivory', 0xe6c0a4], ['sand', 0xd7ae8f], ['honey', 0xc69a79], ['tan', 0xb08463], ['bronze', 0x976c50], ['brown', 0x7a543f], ['deep', 0x5b3e2f], ['dark', 0x422c22]].map(([id, c], i) => C(id, `Skin ${i + 1}`, `สีผิว ${i + 1}`, c)); // prettier-ignore
const HAIR = [C('black', 'Black', 'ดำ', 0x14100e), C('soft', 'Soft black', 'ดำอมน้ำตาล', 0x231912), C('brown', 'Dark brown', 'น้ำตาลเข้ม', 0x3a2417), C('chestnut', 'Chestnut', 'น้ำตาลแดง', 0x553018), C('honey', 'Honey', 'น้ำตาลทอง', 0x8a5b2e), C('blond', 'Blond', 'บลอนด์', 0xb58c55), C('grey', 'Grey', 'เทา', 0x7c7873), C('red', 'Copper', 'ทองแดง', 0x7a3416)]; // prettier-ignore
const CLOTH = [
  C('white', 'White', 'ขาว', 0xe9e6de), C('cream', 'Cream', 'ครีม', 0xddcfae), C('grey', 'Grey', 'เทา', 0x8d8f91), C('black', 'Black', 'ดำ', 0x26272a),
  C('navy', 'Navy', 'กรมท่า', 0x2a3550), C('denim', 'Denim blue', 'ยีนส์', 0x41566f), C('sky', 'Sky blue', 'ฟ้า', 0x7fa6c4), C('indigo', 'Indigo', 'คราม', 0x2f3f74),
  C('teal', 'Teal', 'เขียวหัวเป็ด', 0x2f6f6e), C('leaf', 'Leaf green', 'เขียวใบไม้', 0x55713d), C('olive', 'Olive', 'เขียวขี้ม้า', 0x5f5b3c), C('khaki', 'Khaki', 'กากี', 0xa28f6a),
  C('sand', 'Sand', 'ทราย', 0xc0a987), C('brown', 'Brown', 'น้ำตาล', 0x65452f), C('mustard', 'Mustard', 'เหลืองมัสตาร์ด', 0xc0913a), C('yellow', 'Yellow', 'เหลือง', 0xdcbb4e),
  C('orange', 'Orange', 'ส้ม', 0xd0713a), C('red', 'Red', 'แดง', 0xa93a34), C('wine', 'Wine red', 'แดงเลือดหมู', 0x6b2733), C('rose', 'Rose', 'ชมพู', 0xd39a9c),
  C('magenta', 'Magenta', 'บานเย็น', 0xa8396b), C('lilac', 'Lilac', 'ม่วงอ่อน', 0xa08db5), C('purple', 'Purple', 'ม่วง', 0x55406e), C('mint', 'Mint', 'เขียวมินต์', 0x9cc4ad),
]; // prettier-ignore
const HEX = Object.fromEntries(CLOTH.map((q) => [q.id, q.c]));
/** what goes with a colour as the second one of a print */
const WITH = { white: 'navy', cream: 'brown', grey: 'white', black: 'white', navy: 'white', denim: 'white', sky: 'white', indigo: 'cream', teal: 'cream', leaf: 'cream', olive: 'cream', khaki: 'brown', sand: 'indigo', brown: 'cream', mustard: 'brown', yellow: 'indigo', orange: 'white', red: 'white', wine: 'cream', rose: 'wine', magenta: 'cream', lilac: 'white', purple: 'cream', mint: 'teal' }; // prettier-ignore

const I = (id, en, th, o = {}) => ({ id, en, th, ...o });
const FACES = [
  I('a', 'Face 1', 'หน้า 1', { face: {}, eye: 0x3a2113, brows: [1, 0], lip: 1 }),
  I('b', 'Face 2', 'หน้า 2', { face: { jaw: 1.07, chin: 1.1, nose: 1.1, bridge: 0.7, cheek: 1.04, full: 0.55, lip: 1.08, fold: 0.2 }, eye: 0x2c1a10, brows: [1.25, -0.0005], lip: 1.08 }), // prettier-ignore
  I('c', 'Face 3', 'หน้า 3', { face: { jaw: 0.92, chin: 0.95, nose: 0.92, bridge: 1.35, cheek: 0.96, long: 1.04, lip: 0.9, fold: 0.85, full: 0.1 }, eye: 0x452a17, brows: [0.85, 0.0008], lip: 0.9 }), // prettier-ignore
  I('d', 'Face 4', 'หน้า 4', { face: { jaw: 0.98, cheek: 1.07, nose: 1.02, bridge: 0.55, eye: 1.05, tilt: 0.5, fold: 0.12, full: 0.6, long: 0.97, lip: 1.02 }, eye: 0x291810, brows: [0.95, 0.001], lip: 1.02 }), // prettier-ignore
  I('e', 'Face 5', 'หน้า 5', { face: { jaw: 1.03, chin: 1.06, nose: 1.0, bridge: 1.7, cheek: 0.95, long: 1.05, brow: 1.2, fold: 1, full: 0.05, lip: 0.92 }, eye: 0x5a6b52, brows: [1.1, -0.001], lip: 0.92 }), // prettier-ignore
  I('f', 'Face 6', 'หน้า 6', { face: { jaw: 1.02, chin: 1, nose: 1.17, bridge: 0.8, cheek: 1.0, lip: 1.26, mouth: 1.07, fold: 0.6, full: 0.35 }, eye: 0x24150d, brows: [1.1, 0], lip: 1.26 }), // prettier-ignore
];
const LISTS = {
  sex: [I('m', 'Man', 'ผู้ชาย'), I('f', 'Woman', 'ผู้หญิง')],
  build: [
    I('medium', 'Medium', 'สันทัด', { b: {} }),
    I('slim', 'Slim', 'ผอมบาง', { b: { soft: 0.12, waist: 0.93, sh: 0.97, hip: 0.96, muscle: 0.25 } }),
    I('strong', 'Strong', 'กำยำ', { b: { muscle: 0.95, sh: 1.05, soft: 0.25, neck: 1.08 }, by: 0.02 }),
    I('round', 'Round', 'ท้วม', { b: { belly: 0.75, soft: 0.85, waist: 1.12, hip: 1.05, neck: 1.06 } }),
    I('tall', 'Tall', 'สูง', { b: { soft: 0.2, waist: 0.97 }, by: 0.1 }),
    I('small', 'Small', 'ตัวเล็ก', { b: { soft: 0.35, sh: 0.97 }, by: -0.08 }),
  ],
  face: FACES,
  skin: SKIN,
  hair: [
    I('short', 'Short', 'ผมสั้น'), I('crop', 'Cropped', 'รองทรง'), I('buzz', 'Very short', 'สกินเฮด'), I('bob', 'Bob', 'ผมบ๊อบ'),
    I('long', 'Shoulder length', 'ผมประบ่า'), I('tail', 'Ponytail', 'หางม้า'), I('bun', 'Bun', 'มวยผม'),
  ], // prettier-ignore
  dye: HAIR,
  top: [
    I('tee', 'T-shirt', 'เสื้อยืด', { stuff: 'knit', cut: {} }),
    I('boat', 'T-shirt with a longtail boat', 'เสื้อยืดลายเรือหางยาว', { stuff: 'knit', cut: {}, print: 6 }),
    I('stripes', 'Striped T-shirt', 'เสื้อยืดลายขวาง', { stuff: 'knit', cut: {}, print: 1 }),
    I('raglan', 'Two-tone T-shirt', 'เสื้อยืดสองสี', { stuff: 'knit', cut: {}, print: 8 }),
    I('vest', 'Sleeveless top', 'เสื้อกล้าม', { stuff: 'knit', cut: { sleeve: 0, ease: 0.012, deep: 0.35, strap: 0.004 } }),
    I('linen', 'Linen shirt', 'เสื้อเชิ้ตลินิน', { stuff: 'linen', cut: { sleeve: 0.2, ease: 0.023, hem: 0.855, cuff: 0.064, deep: 0.5, tail: 0.03, cling: 0.03 } }), // prettier-ignore
    I('longlinen', 'Linen shirt, long sleeves', 'เสื้อลินินแขนยาว', { stuff: 'linen', cut: { sleeve: 0.45, ease: 0.023, hem: 0.855, cuff: 0.05, gather: 0.86, deep: 0.5, tail: 0.03, cling: 0.03 } }), // prettier-ignore
    I('holiday', 'Holiday shirt', 'เสื้อฮาวาย', { stuff: 'linen', cut: { sleeve: 0.205, ease: 0.024, hem: 0.87, cuff: 0.066, deep: 0.55, cling: 0.02 }, print: 4 }), // prettier-ignore
    I('check', 'Checked shirt', 'เสื้อลายสก๊อต', { stuff: 'linen', cut: { sleeve: 0.45, ease: 0.02, hem: 0.86, cuff: 0.05, gather: 0.82, deep: 0.35, tail: 0.03 }, print: 3 }), // prettier-ignore
    I('farm', 'Indigo farm shirt', 'เสื้อม่อฮ่อม', {
      stuff: 'linen',
      cut: { sleeve: 0.3, ease: 0.028, hem: 0.86, cuff: 0.07, cling: 0.02 },
    }),
    I('football', 'Football shirt', 'เสื้อฟุตบอล', { stuff: 'sport', cut: { ease: 0.02, sleeve: 0.2 }, print: 11 }),
    I('raincoat', 'Raincoat', 'เสื้อกันฝน', { stuff: 'plastic', cut: { sleeve: 0.52, ease: 0.036, hem: 0.62, cuff: 0.062, gather: 0.95, flare: 0.1, cling: 0.01, neck: 0.3, thick: 0.0014 } }), // prettier-ignore
    I('rash', 'Rash vest', 'เสื้อว่ายน้ำแขนยาว', { stuff: 'sport', cut: { sleeve: 0.5, ease: 0.006, cuff: 0.043, gather: 0.72, cling: 0.6, hem: 0.9 }, print: 7 }), // prettier-ignore
    I('swim', 'Swimsuit top', 'ชุดว่ายน้ำ', { stuff: 'sport', cut: { sleeve: 0, ease: 0.006, cling: 0.7, hem: 0.88, deep: 0.3 } }),
  ],
  topc: CLOTH,
  legs: [
    I('shorts', 'Shorts', 'กางเกงขาสั้น', { stuff: 'denim', cut: {} }),
    I('chino', 'Light shorts', 'กางเกงขาสั้นผ้า', { stuff: 'linen', cut: { hem: 0.52 } }),
    I('sport', 'Sports shorts', 'กางเกงกีฬา', { stuff: 'sport', cut: { hem: 0.56, radius: [0.1, 0.094, 0.096] } }),
    I('jeans', 'Jeans', 'กางเกงยีนส์', { stuff: 'denim', cut: { hem: 0.075, ease: 0.006, radius: [0.092, 0.069, 0.064, 0.062] } }),
    I('trousers', 'Linen trousers', 'กางเกงผ้าลินิน', { stuff: 'linen', cut: { hem: 0.075, radius: [0.1, 0.088, 0.086, 0.086] } }),
    I('elephant', 'Elephant trousers', 'กางเกงช้าง', { stuff: 'linen', cut: { hem: 0.085, ease: 0.014, radius: [0.118, 0.122, 0.112, 0.06], gather: 0.05 }, print: 5 }), // prettier-ignore
    I('fisher', 'Fisherman trousers', 'กางเกงเล', {
      stuff: 'linen',
      cut: { hem: 0.2, ease: 0.016, radius: [0.122, 0.125, 0.125] },
    }),
    I('swimshorts', 'Swim shorts', 'กางเกงว่ายน้ำ', { stuff: 'sport', cut: { hem: 0.58, radius: [0.1, 0.094, 0.097] }, print: 4 }),
    I('skirt', 'Skirt', 'กระโปรง', { stuff: 'linen', skirt: true, cut: { hem: 0.44, flare: 0.3 } }),
    I('sin', 'Woven tube skirt', 'ผ้าซิ่น', { stuff: 'linen', skirt: true, cut: { hem: 0.2, flare: 0.06 }, print: 9 }),
    I('sundress', 'Sundress', 'ชุดเดรส', { stuff: 'linen', dress: true, cut: { hem: 0.45, flare: 0.25 }, print: 4 }),
  ],
  legsc: CLOTH,
  feet: [
    I('trainers', 'Trainers', 'รองเท้าผ้าใบ', { stuff: 'sport' }),
    I('hightops', 'High trainers', 'ผ้าใบหุ้มข้อ', { kind: 'trainers', stuff: 'sport', cut: { high: 1 } }),
    I('flipflops', 'Flip-flops', 'รองเท้าแตะหูหนีบ', { kind: 'sandals', stuff: 'rubber', cut: {} }),
    I('slides', 'Slides', 'รองเท้าแตะสวม', { kind: 'sandals', stuff: 'leather', cut: { strap: 'wide' } }),
    I('bare', 'Barefoot', 'เท้าเปล่า', { kind: 'bare', stuff: 'rubber' }),
  ],
  feetc: CLOTH,
  head: [
    I('none', 'Nothing', 'ไม่สวม'),
    I('cap', 'Cap', 'หมวกแก๊ป', { brim: 0.05 }),
    I('straw', 'Straw hat', 'หมวกสาน', { brim: 0.052 }),
    I('field', 'Farmer’s hat', 'งอบ', { brim: 0.055 }),
    I('bucket', 'Bucket hat', 'หมวกบักเก็ต', { brim: 0.046 }),
    I('scarf', 'Headscarf', 'ฮิญาบ', { covers: true }),
    I('helmet', 'Motorbike helmet', 'หมวกกันน็อก', { covers: true }),
  ],
  headc: CLOTH,
  back: [
    I('none', 'Nothing', 'ไม่มี'),
    I('pack', 'Backpack', 'เป้'),
    I('small', 'Day pack', 'เป้ใบเล็ก'),
    I('sling', 'Shoulder bag', 'ย่าม'),
    I('vest', 'Life jacket', 'เสื้อชูชีพ'),
  ],
  backc: CLOTH,
  eyes: [I('none', 'No glasses', 'ไม่ใส่แว่น'), I('sun', 'Sunglasses', 'แว่นกันแดด')],
};
const TITLE = { sex: ['Body', 'ร่างกาย'], build: ['Build', 'รูปร่าง'], face: ['Face', 'ใบหน้า'], skin: ['Skin', 'สีผิว'], hair: ['Hair', 'ทรงผม'], dye: ['Hair colour', 'สีผม'], top: ['Top', 'เสื้อ'], topc: ['Colour', 'สีเสื้อ'], legs: ['Bottom', 'กางเกงและกระโปรง'], legsc: ['Colour', 'สี'], feet: ['Shoes', 'รองเท้า'], feetc: ['Colour', 'สีรองเท้า'], head: ['Hat', 'หมวก'], headc: ['Colour', 'สีหมวก'], back: ['Bag', 'กระเป๋า'], backc: ['Colour', 'สีกระเป๋า'], eyes: ['Glasses', 'แว่น'] }; // prettier-ignore
export const PARTS = Object.keys(LISTS);
/** for a menu: { top: { en, th, list: [{ id, en, th, c: colour or undefined }] }, ... } */
export const CHOICES = Object.fromEntries(PARTS.map((p) => [p, { en: TITLE[p][0], th: TITLE[p][1], colour: LISTS[p].some((q) => q.c !== undefined), list: LISTS[p] }])); // prettier-ignore
const find = (p, id) => LISTS[p].find((q) => q.id === id) ?? LISTS[p][0];

const BASE = { sex: 'm', build: 'medium', face: 'a', skin: 'honey', hair: 'short', dye: 'black', top: 'tee', topc: 'white', legs: 'shorts', legsc: 'denim', feet: 'trainers', feetc: 'white', head: 'none', headc: 'khaki', back: 'none', backc: 'olive', eyes: 'none' }; // prettier-ignore
/** every part named, unknown words replaced */
export const whole = (o = {}) => {
  const q = {};
  for (const p of PARTS) q[p] = find(p, o[p] ?? BASE[p]).id;
  if (Object.hasOwn(FIGURES, o.figure ?? '')) q.figure = o.figure; // a whole figure out of a file: the words above then only fill its place
  if (o.old > 0) q.old = Math.min(1, o.old); // 0..1, not on the menu and not sent to others
  return q;
};
const L = (id, en, th, look) => ({ id, en, th, look: whole(look) });
/** ready-made, for a menu and for the first minute; the first six are told apart from behind and from afar */
export const OUTFITS = [
  L('day', 'City day', 'เที่ยวในเมือง', { top: 'linen', topc: 'sky', legs: 'chino', legsc: 'sand', feetc: 'white' }),
  L('sights', 'Seeing the sights', 'เที่ยวชมเมือง', { sex: 'f', hair: 'tail', top: 'stripes', topc: 'cream', legs: 'shorts', legsc: 'denim', feet: 'trainers', feetc: 'rose', head: 'straw', headc: 'sand', back: 'small', backc: 'red', face: 'c', skin: 'honey' }), // prettier-ignore
  L('match', 'Match day', 'วันแข่งบอล', { top: 'football', topc: 'indigo', legs: 'sport', legsc: 'white', feet: 'trainers', feetc: 'orange', head: 'cap', headc: 'indigo', skin: 'bronze', face: 'b', hair: 'buzz' }), // prettier-ignore
  L('temple', 'Temple visit', 'ไปวัด', { sex: 'f', hair: 'bun', top: 'longlinen', topc: 'white', legs: 'sin', legsc: 'wine', feet: 'slides', feetc: 'brown', face: 'c', skin: 'sand' }), // prettier-ignore
  L('rain', 'Rainy season', 'หน้าฝน', { sex: 'f', top: 'raincoat', topc: 'yellow', legs: 'shorts', legsc: 'navy', feet: 'flipflops', feetc: 'teal', hair: 'bob', face: 'd' }), // prettier-ignore
  L('beach', 'Beach', 'ชายหาด', { sex: 'f', hair: 'long', legs: 'sundress', legsc: 'yellow', feet: 'flipflops', feetc: 'white', head: 'straw', headc: 'sand', eyes: 'sun', face: 'c', skin: 'honey' }), // prettier-ignore
  L('market', 'Market morning', 'ตลาดเช้า', { sex: 'f', hair: 'tail', top: 'linen', topc: 'mint', legs: 'trousers', legsc: 'cream', feet: 'slides', feetc: 'brown', back: 'sling', backc: 'indigo', skin: 'sand', face: 'd' }), // prettier-ignore
  L('traveller', 'Backpacker', 'แบ็กแพ็กเกอร์', { top: 'vest', topc: 'grey', legs: 'elephant', legsc: 'indigo', feet: 'flipflops', feetc: 'black', back: 'pack', backc: 'teal', skin: 'ivory', dye: 'brown', face: 'e', hair: 'crop' }), // prettier-ignore
  L('sea', 'Boat trip', 'ทริปทะเล', {
    top: 'rash',
    topc: 'teal',
    legs: 'swimshorts',
    legsc: 'navy',
    feet: 'bare',
    back: 'vest',
    backc: 'orange',
    skin: 'tan',
  }),
  L('swim', 'Swimming', 'ว่ายน้ำ', { sex: 'f', hair: 'bun', top: 'swim', topc: 'navy', legs: 'swimshorts', legsc: 'navy', feet: 'bare', skin: 'tan', face: 'b' }), // prettier-ignore
  L('ride', 'On two wheels', 'ขี่มอเตอร์ไซค์', { sex: 'f', hair: 'bob', top: 'check', topc: 'red', legs: 'jeans', legsc: 'denim', feet: 'hightops', feetc: 'black', head: 'helmet', headc: 'cream', back: 'small', backc: 'mustard', face: 'a' }), // prettier-ignore
  L('fields', 'In the fields', 'ลงนา', { top: 'farm', topc: 'indigo', legs: 'fisher', legsc: 'olive', feet: 'flipflops', feetc: 'brown', head: 'field', headc: 'sand', skin: 'brown', face: 'f' }), // prettier-ignore
  L('south', 'By the southern sea', 'แดนใต้', { sex: 'f', head: 'scarf', headc: 'rose', top: 'longlinen', topc: 'cream', legs: 'trousers', legsc: 'brown', feet: 'slides', feetc: 'black', face: 'a', skin: 'honey' }), // prettier-ignore
  L('holiday', 'On holiday', 'พักร้อน', { build: 'round', top: 'holiday', topc: 'teal', legs: 'chino', legsc: 'sand', feet: 'slides', feetc: 'brown', head: 'straw', headc: 'cream', eyes: 'sun', skin: 'sand', dye: 'grey', face: 'e' }), // prettier-ignore
];

/** somebody who always looks put together: few colours, things that are worn with each other */
export function random(seed = (Math.random() * 1e9) | 0) {
  const r = dice(seed * 7919 + 13);
  for (let i = 0; i < 3; i++) r();
  const of = (...a) => a[Math.floor(r() * a.length)],
    f = r() < 0.5,
    // a quiet pair and one colour that may speak
    [quiet, loud, dark] = of(
      ['white', 'teal', 'navy'], ['cream', 'mustard', 'brown'], ['grey', 'red', 'black'], ['white', 'indigo', 'denim'], ['cream', 'leaf', 'olive'], ['white', 'rose', 'wine'],
      ['sand', 'sky', 'navy'], ['cream', 'orange', 'denim'], ['white', 'magenta', 'black'], ['mint', 'cream', 'brown'], ['white', 'lilac', 'purple'], ['khaki', 'white', 'olive'],
    ), // prettier-ignore
    scene = r();
  const o = {
    sex: f ? 'f' : 'm',
    build: of('medium', 'medium', 'slim', 'strong', 'round', 'tall', 'small'),
    face: of('a', 'b', 'c', 'd', 'a', 'd', 'f', 'e'),
    skin: of('sand', 'honey', 'honey', 'tan', 'tan', 'bronze', 'brown', 'ivory'),
    hair: f ? of('long', 'tail', 'bun', 'bob', 'long', 'tail') : of('short', 'short', 'crop', 'buzz', 'crop'),
    dye: of('black', 'black', 'black', 'soft', 'soft', 'brown', 'chestnut'),
    feet: 'trainers',
    feetc: of('white', 'white', dark, 'black'),
    backc: of(dark, loud, 'olive'),
    headc: of(quiet, dark, 'khaki'),
  };
  if (o.skin === 'ivory') o.dye = of('brown', 'honey', 'chestnut', 'soft', 'blond', 'red');
  if (scene < 0.3) Object.assign(o, { top: of('tee', 'stripes', 'boat', 'raglan'), topc: of(quiet, loud), legs: of('shorts', 'jeans', 'chino'), legsc: dark }); // prettier-ignore
  else if (scene < 0.5) Object.assign(o, { top: of('linen', 'longlinen'), topc: quiet, legs: of('trousers', 'chino', f ? 'skirt' : 'jeans'), legsc: dark, feet: of('slides', 'trainers'), feetc: of('brown', 'black') }); // prettier-ignore
  else if (scene < 0.62) Object.assign(o, { top: of('vest', 'tee'), topc: quiet, legs: 'elephant', legsc: dark, feet: 'flipflops', feetc: 'black', back: of('pack', 'small', 'none') }); // prettier-ignore
  else if (scene < 0.72) Object.assign(o, { top: 'football', topc: loud, legs: 'sport', legsc: dark });
  else if (scene < 0.84) Object.assign(o, f ? { legs: 'sundress', legsc: loud, feet: of('flipflops', 'slides'), feetc: 'brown' } : { top: 'holiday', topc: loud, legs: 'chino', legsc: of('sand', 'cream', 'navy'), feet: 'slides', feetc: 'brown' }); // prettier-ignore
  else if (scene < 0.92) Object.assign(o, { top: 'check', topc: loud, legs: 'jeans', legsc: 'denim' });
  else Object.assign(o, f ? { top: 'longlinen', topc: 'white', legs: 'sin', legsc: dark, feet: 'slides', feetc: 'brown', hair: 'bun' } : { top: 'farm', topc: 'indigo', legs: 'fisher', legsc: 'olive', feet: 'flipflops', feetc: 'brown' }); // prettier-ignore
  const h = r();
  o.head = h < 0.16 ? 'cap' : h < 0.24 ? 'straw' : h < 0.29 ? 'bucket' : f && h < 0.36 ? 'scarf' : 'none';
  if (o.head === 'straw') o.headc = of('sand', 'cream');
  if (r() < 0.14) o.eyes = 'sun';
  o.back ??= r() < 0.18 ? of('small', 'sling', 'pack') : 'none';
  if (o.head === 'scarf') Object.assign(o, { top: 'longlinen', topc: quiet, legs: 'trousers', legsc: dark, headc: loud }); // covered arms and legs go with it
  return whole(o);
}

/** what build.js wants to know */
export function cut(outfit) {
  const o = whole(outfit),
    g = (p) => find(p, o[p]),
    f = o.sex === 'f',
    build = g('build'),
    head = g('head'),
    legs = g('legs'),
    top = g('top'),
    feet = g('feet'),
    kind = (q) => ({ stuff: q.stuff, cut: q.cut, skirt: q.skirt });
  const body = { ...build.b };
  body.tall = (f ? 1.62 : 1.73) + (build.by ?? 0);
  if (o.old) body.old = o.old;
  if (f) ((body.sh = (body.sh ?? 1) * 0.9), (body.muscle = (body.muscle ?? 0.4) * 0.45), (body.neck = (body.neck ?? 1) * 0.86));
  return {
    sex: o.sex,
    body,
    face: g('face').face,
    hair: { kind: o.hair },
    ...(legs.dress ? { dress: kind(legs) } : { top: kind(top), legs: kind(legs) }),
    feet: { kind: feet.kind ?? feet.id, stuff: feet.stuff, cut: feet.cut },
    head: o.head === 'none' ? null : { kind: o.head, brim: head.brim },
    covered: !!head.covers,
    back: o.back === 'none' ? null : { kind: o.back },
    eyes: o.eyes === 'sun',
    seed: 7,
  };
}
/** a new body has to be made only when this changes */
export const shape = (outfit) => (whole(outfit).figure ? 'figure ' + whole(outfit).figure : JSON.stringify(cut(outfit)));
/** colours by slot (build.js), the prints, and the face: { col: { slot: 0xrrggbb }, alt, pat, face, face2, iris, brow, lip } */
export function paint(outfit) {
  const o = whole(outfit),
    g = (p) => find(p, o[p]),
    f = o.sex === 'f',
    skin = g('skin').c,
    dye = g('dye').c,
    face = g('face'),
    legs = g('legs'),
    top = legs.dress ? legs : g('top'),
    topc = legs.dress ? o.legsc : o.topc,
    k = SKIN.findIndex((q) => q.id === o.skin) / (SKIN.length - 1),
    blend = (a, b, t) => [16, 8, 0].reduce((s, e) => s | (Math.round(((a >> e) & 255) * (1 - t) + ((b >> e) & 255) * t) << e), 0),
    sole = o.feet === 'flipflops' || o.feet === 'slides' ? blend(HEX[o.feetc], 0x2a2622, 0.45) : 0xe6e2d8;
  return {
    col: {
      0: skin, 1: skin, 2: skin, 3: blend(skin, 0xb05a48, 0.1),
      4: HEX[topc], 5: HEX[o.legsc], 6: HEX[o.feetc], 7: blend(HEX[o.feetc], 0x2c2c30, 0.6), 8: sole, 9: o.feetc === 'white' ? 0xf2f0ea : 0xdedbd2,
      10: dye, 11: HEX[o.headc], 12: HEX[o.backc], 13: blend(HEX[topc], 0x2a2b2f, 0.2), 14: 0x101113, 15: o.head === 'straw' || o.head === 'field' ? 0x3a2a20 : 0x1d1e21,
    },
    alt: { 4: HEX[WITH[topc]], 5: HEX[WITH[o.legsc]], 6: blend(HEX[o.feetc], 0x30343c, 0.35), 11: 0xffffff, 12: 0xffffff },
    pat: { 4: top.print ?? 0, 5: legs.print ?? 0 },
    // half the mouth, lips, length of the lower face, stubble
    face: [0.0252 * (face.face.mouth ?? 1) * (f ? 0.95 : 1), (face.face.lip ?? 1) * (f ? 1.12 : 1), (face.face.long ?? 1) * (f ? 0.965 : 1), f ? 0 : 0.12 + 0.14 * (1 - k)],
    face2: [face.brows[0] * (f ? 0.62 : 1), face.brows[1] + (f ? 0.0012 : 0), 0.0049, o.old ? -o.old : f ? 0.45 : 0.25],
    iris: face.eye,
    brow: blend(dye, 0x18100c, 0.55),
    lip: blend(blend(skin, 0xb4444c, (f ? 0.56 : 0.44) * (1 - 0.45 * k)), 0x3a1a18, 0.04 + 0.2 * k),
  }; // prettier-ignore
}

// ---- a few bytes, for others ----
/** 16 bytes: a number for every list */
export function pack(outfit) {
  const o = whole(outfit),
    b = new Uint8Array(16);
  PARTS.slice(1, 16).forEach((p, i) => (b[i + 1] = LISTS[p].findIndex((q) => q.id === o[p])));
  // sex and glasses share the first byte with the edition of the lists; a figure says so there, and its number stands where the next list would
  b[0] = 0x10 | (o.sex === 'f' ? 1 : 0) | (o.eyes === 'sun' ? 2 : 0) | (o.figure ? 4 : 0);
  if (o.figure) b[1] = Object.keys(FIGURES).indexOf(o.figure);
  return b;
}
/** never fails: whatever does not make sense becomes something that does */
export function unpack(b) {
  const o = {};
  PARTS.slice(1, 16).forEach((p, i) => (o[p] = LISTS[p][(b?.[i + 1] ?? 0) % LISTS[p].length].id));
  o.sex = (b?.[0] ?? 0) & 1 ? 'f' : 'm';
  o.eyes = (b?.[0] ?? 0) & 2 ? 'sun' : 'none';
  if ((b?.[0] ?? 0) & 4) ((o.figure = Object.keys(FIGURES)[b[1]] ?? Object.keys(FIGURES)[0]), delete o.build);
  return whole(o);
}
