// The shops of the old town: names (all invented), what they sell and how they look inside. An inside is a room behind an open front, seen from the street and the covered way.
import { cafe } from './cafe.js';
const { sin, cos, min, max, round, floor } = Math;
const WARE = [0x7a3426, 0x2f4f5a, 0xb09a6c, 0x3f5638, 0x6a4a62, 0xcfc4a8, 0x2c2c38, 0x9a6a30, 0x8a8478]; // prettier-ignore
// [Thai, Chinese, English, trade]
export const SHOPS = [
  ['ผ้าปาเต๊ะลายคราม', '藍花布', 'BLUE VINE BATIK', 'cloth'], ['กาแฟระเบียงไม้', '', 'WOODEN VERANDA COFFEE', 'cafe'], ['ยาจีนฮกเล้งตึ๋ง', '福龍堂', 'HERBS & ROOTS', 'jars'],
  ['ขนมเต่าแดงอาม่า', '紅龜粿', 'RED TURTLE SWEETS', 'food'], ['ของเก่าตะเกียงดีบุก', '錫燈', 'TIN LANTERN ANTIQUES', 'goods'], ['หมี่ฮกเกี้ยนลุงเส็ง', '福建炒麵', 'HOKKIEN NOODLES', 'food'],
  ['ห้องภาพหัวมุม', '', 'CORNER GALLERY', 'gallery'], ['ใบชาเขาเขียว', '青山茶行', 'GREEN HILL TEA', 'jars'], ['ตัดเสื้อป้าเนี้ยว', '裁縫', 'TAILOR', 'cloth'], ['โรงแรมบานเกล็ด', '', 'THE LOUVRE HOUSE HOTEL', 'hotel'],
  ['โรตีมะตะบะบังหมาด', '', 'ROTI & CURRY', 'food'], ['ไข่มุกอันดา', '珍珠', 'SEA PEARLS', 'goods'], ['ร้านหนังสือชั้นสอง', '書店', 'UPSTAIRS BOOKS', 'books'], ['ไอศกรีมกะทิถัง', '', 'COCONUT ICE CREAM', 'cafe'],
  ['เครื่องเทศท่าเรือ', '香料', 'HARBOUR SPICES', 'jars'], ['ร่มกระดาษบ้านทุ่ง', '', 'PAPER PARASOLS', 'goods'], ['ติ่มซำเช้าตรู่', '點心', 'EARLY DIM SUM', 'food'], ['ช่างทองแดงเฮง', '銅匠', 'COPPERSMITH', 'goods'],
  ['ปาเต๊ะบ้านย่า', '', 'GRANDMA’S BATIK', 'cloth'], ['คาเฟ่ช่องลม', '', 'AIR WELL CAFÉ', 'cafe'], ['เกสต์เฮาส์กระเบื้องลาย', '', 'PATTERNED TILE GUESTHOUSE', 'hotel'], ['เปลือกหอยและลมทะเล', '', 'SHELLS & SEA WIND', 'goods'],
  ['โอวต้าวหน้าตลาด', '蠔煎', 'OYSTER OMELETTE', 'food'], ['นาฬิกาเก่าโกหลี', '鐘錶', 'OLD CLOCKS', 'goods'], ['ผ้าลูกไม้ป้าจันทน์', '', 'LACE & KEBAYA', 'cloth'], ['แกลเลอรีสีน้ำ', '', 'WATERCOLOUR ROOM', 'gallery'],
  ['ขนมปังเตาถ่าน', '', 'CHARCOAL BAKERY', 'cafe'], ['เครื่องเขียนหมึกจีน', '文具', 'INK & PAPER', 'books'], ['น้ำแข็งไสอ่าวมะพร้าว', '刨冰', 'SHAVED ICE', 'cafe'], ['สมุนไพรนวดบ้านเย็น', '', 'COOL HOUSE MASSAGE', 'hotel'],
  ['รองเท้าสานอาฉ่าย', '鞋店', 'WOVEN SHOES', 'goods'], ['ข้าวต้มโต้รุ่ง', '粥', 'LATE NIGHT RICE SOUP', 'food'], ['เซรามิกดินดำ', '', 'BLACK CLAY CERAMICS', 'goods'], ['โกปี๊เตาหลอม', '咖啡店', 'SMELTER KOPI', 'cafe'],
  ['เหรียญและแสตมป์', '', 'COINS & STAMPS', 'books'], ['มะม่วงหิมพานต์สวนตา', '', 'CASHEW NUTS', 'jars'], ['ผ้าบาติกปลาการ์ตูน', '', 'CLOWNFISH BATIK', 'cloth'], ['กล้องฟิล์มตึกเหลือง', '', 'FILM CAMERAS', 'goods'],
  ['หมูฮ้องร้อยเตา', '滷肉', 'BRAISED PORK KITCHEN', 'food'], ['ดอกไม้หน้าบ้าน', '花店', 'FRONT DOOR FLOWERS', 'flowers'], ['ที่พักตรอกชา', '', 'TEA LANE ROOMS', 'hotel'], ['หมวกสานใบเตย', '', 'PANDAN HATS', 'goods'],
  ['ร้านขายของชำแป๊ะเอี่ยม', '雜貨', 'GENERAL STORE', 'jars'], ['สตูดิโอเงาไม้', '', 'TREE SHADE STUDIO', 'gallery'], ['ช็อกโกแลตเกาะใต้', '', 'SOUTH ISLAND CHOCOLATE', 'cafe'], ['ว่าวและของเล่นไม้', '', 'KITES & WOODEN TOYS', 'goods'],
  ['บะหมี่ไข่ตาทวด', '雲吞麵', 'WONTON NOODLES', 'food'], ['ผ้าไหมปีกแมลง', '', 'BEETLE WING SILK', 'cloth'], ['ห้องชาจีบน้ำชา', '茶樓', 'TEA ROOM', 'cafe'], ['แผ่นเสียงครั่ง', '唱片', 'SHELLAC RECORDS', 'books'],
  ['เครื่องเงินบ้านเหมือง', '銀樓', 'MINE TOWN SILVER', 'goods'], ['สบู่ดอกพุดซ้อน', '', 'GARDENIA SOAP', 'jars'], ['บาร์แจ๊ซใต้บันได', '', 'JAZZ UNDER THE STAIRS', 'cafe'], ['จักรยานเช่าลุงดำ', '', 'BICYCLES FOR HIRE', 'goods'],
  ['น้ำพริกกุ้งเสียบ', '', 'SHRIMP CHILLI PASTE', 'jars'], ['กระเป๋าปาหนัน', '', 'SCREWPINE BAGS', 'goods'], ['เรือนพักหน้ามุข', '', 'PORTICO HOUSE', 'hotel'], ['ลอดช่องต้นหูกวาง', '', 'PANDAN DESSERTS', 'cafe'],
  ['ภาพถ่ายขาวดำ', '照相館', 'BLACK & WHITE PORTRAITS', 'gallery'], ['ตะเกียบและถ้วยชาม', '碗筷', 'BOWLS & CHOPSTICKS', 'goods'],
]; // prettier-ignore
/** what a shop looks like from outside: 'old' a house front, 'shut', 'open', 'glass' */
export const FRONT = { cloth: ['open', 'open', 'glass'], cafe: ['glass', 'open', 'glass'], jars: ['open', 'open', 'old'], food: ['open'], goods: ['open', 'glass', 'open'], gallery: ['glass', 'open'], hotel: ['old', 'glass'], books: ['open', 'glass'], flowers: ['open'] }; // prettier-ignore
const BRIGHT = [0xc8452f, 0x2f6a9a, 0xe0a030, 0x3f8a5a, 0x9a3f7a, 0xe8dcc0, 0x2a8a90, 0xd87a5a, 0x4a3f8a, 0xb8c840]; // prettier-ignore
// a small round table with two bentwood chairs
export function table(g, colour = 0x3a2a1e, top = 0xe8e4da) {
  g.ink('marble', top, { age: 0.1 }).round([[0.33, 0.72], [0.34, 0.75], [0, 0.75]], 14); // prettier-ignore
  g.ink('metal', 0x2a2c2c).round(
    [
      [0.2, 0],
      [0.18, 0.03],
      [0.03, 0.06],
      [0.025, 0.72],
    ],
    8,
  );
  g.ink('teak', colour, { age: 0.2 });
  for (const a of [80, 260]) g.at(0, 0, 0, a, 1, (g) => g.at(0, 0, 0.62, 180, 1, (g) => chair(g)));
}
export function chair(g) {
  g.box(0, 0.43, 0, 0.4, 0.035, 0.4, { under: true });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x * 0.17, 0, z * 0.17, 0.032, 0.43, 0.032, { no: 'Y' }); // prettier-ignore
  if (g.fine) g.tube([[-0.18, 0.43, -0.18, 0.016], [-0.17, 0.82, -0.22, 0.016], [0, 0.9, -0.23, 0.016], [0.17, 0.82, -0.22, 0.016], [0.18, 0.43, -0.18, 0.016]], 5, { smooth: 2, caps: false }); // prettier-ignore
}
/** the room behind an open front, w wide, d deep and h high: floor, walls, lamps, and what is sold */
export function inside(g, H, { w, d, h, pick }) {
  const T = H.shop.trade, a = w / 2, s = H.seed; // prettier-ignore
  if (T === 'cafe') return void g.solid(true).at(0, 0, 0, 0, 1, (g) => cafe(g, H, { w, d, h }));
  const paint = [0xf2ead6, 0xdfe8dc, 0xe4dccc, 0xd6e2e8, 0xf0dcc8][pick(11, 5)];
  g.push().solid(true);
  g.ink(T === 'food' ? 'tiles' : 'terrazzo', [0xb8b0a0, 0xa85a44, 0xc8c0b0, 0x7a8a84][pick(12, 4)], { age: 0.3 }).quad([-a, 0.01, 0], [a, 0.01, 0], [a, 0.01, -d], [-a, 0.01, -d], { ao: 0.55 }); // prettier-ignore
  g.ink('paint', paint, { age: 0.25, glow: 0.7 });
  g.quad([-a, 0, -d], [a, 0, -d], [a, h, -d], [-a, h, -d], { ao: 0.45 });
  g.both((g) => g.quad([a, 0, -d], [a, 0, -0.2], [a, h, -0.2], [a, h, -d], { ao: [0.4, 0.62, 0.62, 0.4] }));
  g.solid(false).quad([-a, h, -d], [a, h, -d], [a, h, -0.2], [-a, h, -0.2], { ao: 0.4 });
  // lamps that hang from the ceiling, lit by day as well in the depth of the room
  for (const z of [-1.8, -4.2]) {
    g.ink('lamp', [0xffe8c4, 0xfff0d8, 0xffdca8][pick(13, 3)], { p: 0.0 })
      .push()
      .move(0, h - 0.95, z);
    if (T === 'food' || T === 'jars') g.box(0, 0.5, 0, 1.2, 0.05, 0.07, { under: true });
    else g.ball(0, 0, 0, 0.15, 0.17, 0.15, 9).ink('metal', 0x2a2a28).box(0, 0.15, 0, 0.012, 0.8, 0.012);
    g.pop();
  }
  // a doorway at the back
  g.ink('room', 0x4a3020, { seed: 0.3 }).quad([-0.45 + a * 0.4, 0, -d + 0.02], [0.45 + a * 0.4, 0, -d + 0.02], [0.45 + a * 0.4, 2.1, -d + 0.02], [-0.45 + a * 0.4, 2.1, -d + 0.02]); // prettier-ignore
  const C = (i) => BRIGHT[(i * 7 + s * 3) % BRIGHT.length];
  if (T === 'cloth') {
    // lengths of batik on rails along both walls, a table with folded ones
    g.both((g, m) => {
      const n = g.close ? 14 : 7;
      for (let i = 0; i < n; i++) {
        const z = -0.7 - (i * (d - 2)) / n;
        g.ink('cloth', C(i + (m > 0 ? 5 : 0)), { age: 0.1 }).push().move(a - 0.36, 0, z).turn(-8 + ((i * 5) % 3) * 6).quad([-0.3, 0.7, 0], [0.3, 0.7, 0], [0.3, 2.1, 0], [-0.3, 2.1, 0], { p: [0.05, 0.05, 0, 0] }).pop(); // prettier-ignore
      }
      g.ink('teak', 0x5a3a24).beam([a - 0.36, 2.12, -0.4], [a - 0.36, 2.12, -d + 1], 0.04);
    });
    g.ink('teak', 0x6a4a30).box(0, 0, -2.6, 1.0, 0.8, 1.9);
    if (g.close) for (let i = 0; i < 12; i++) g.ink('cloth', C(i)).box(((i % 3) - 1) * 0.31, 0.8, -1.95 - floor(i / 3) * 0.43, 0.28, 0.08 + 0.05 * ((i * 5) % 3), 0.38); // prettier-ignore
  } else if (T === 'cafe' || T === 'food') {
    const col = T === 'food' ? 0x8a2a20 : 0x3a2a1e;
    for (const [x, z] of [[-a * 0.52, -1.5], [a * 0.52, -1.7], [-a * 0.5, -3.5]]) g.at(x, 0, z, 20 * x, 1, (g) => table(g, col)); // prettier-ignore
    g.ink('teak', [0x5a3a24, 0x2f5a50, 0x7a2a22][pick(14, 3)], { q: 1 }).box(a * 0.35, 0, -d + 1.5, w * 0.55, 1.05, 0.6);
    g.ink('marble').box(a * 0.35, 1.05, -d + 1.5, w * 0.58, 0.05, 0.7, { under: true });
    g.ink('teak', 0x5a3a24).box(-a * 0.35, 1.5, -d + 0.2, w * 0.4, 0.05, 0.3, { under: true }).box(-a * 0.35, 2.0, -d + 0.2, w * 0.4, 0.05, 0.3, { under: true }); // prettier-ignore
    if (g.close) for (let i = 0; i < 12; i++) g.ink('glaze', C(i)).at(-a * 0.35 + ((i % 6) / 5 - 0.5) * w * 0.36, i < 6 ? 1.55 : 2.05, -d + 0.2, 0, 1, (g) => g.round([[0.05, 0], [0.07, 0.1], [0.04, 0.2], [0.04, 0.24]], 7)); // prettier-ignore
    g.ink('steel').box(a * 0.5, 1.1, -d + 1.45, 0.55, 0.42, 0.4);
  } else if (T === 'gallery') {
    // pictures on the walls: fields of colour, nobody's painting
    const n = 4;
    g.both((g, m) => {
      for (let i = 0; i < n; i++) {
        const z = -1 - i * 1.25, y = 1.1 + 0.1 * ((i * 3) % 2), k = i + (m > 0 ? 4 : 0), W = 0.36, T = 0.8 + 0.2 * (i % 2); // prettier-ignore
        g.at(a - 0.02, y, z, -90, 1, (g) => {
          g.ink('teak', 0x2a2420).box(0, 0, 0, W * 2 + 0.1, T + 0.1, 0.05, { no: 'z' });
          g.ink('plain', C(k), { glow: 0.8 }).quad([-W, 0.05, 0.03], [W, 0.05, 0.03], [W, T * 0.45, 0.03], [-W, T * 0.6, 0.03]).ink('plain', C(k + 3), { glow: 0.8 }).quad([-W, T * 0.6, 0.03], [W, T * 0.45, 0.03], [W, T + 0.05, 0.03], [-W, T + 0.05, 0.03]); // prettier-ignore
        });
      }
    });
    g.ink('teak', 0x8a6a48).box(0, 0.4, -3, 0.5, 0.06, 1.6, { under: true }).box(0, 0, -2.4, 0.4, 0.4, 0.08).box(0, 0, -3.6, 0.4, 0.4, 0.08); // prettier-ignore
  } else if (T === 'hotel') {
    g.ink('teak', 0x4a2c1c)
      .box(0, 0, -d + 1.8, w * 0.5, 1.1, 0.6)
      .ink('marble')
      .box(0, 1.1, -d + 1.8, w * 0.54, 0.05, 0.7, { under: true });
    g.ink('teak', 0x2f1a10, { age: 0.2 });
    for (const m of [-1, 1]) for (const z of [-1.4, -2.6]) g.at(m * (a - 0.45), 0, z, -m * 90, 1.15, (g) => chair(g.ink('teak', 0x2f1a10))); // prettier-ignore
    g.ink('cloth', C(2)).box(0, 0.012, -2.2, 1.6, 0.01, 2.4);
    g.at(-a * 0.75, 0, -4, 0, 1, (g) => plant(g, 1.2, 0x7a3a2a));
  } else {
    // shelves on both sides with jars, boxes, books
    g.both((g, m) => {
      const jars = T === 'jars', n = g.close ? 9 : 4; // prettier-ignore
      for (const y of [0.35, 0.85, 1.35, 1.85]) {
        g.ink('teak', [0x6a4426, 0x3a2a20, 0x8a6a4a][pick(15, 3)], { q: 1 }).box(a - 0.2, y, -d * 0.48, 0.38, 0.035, d * 0.78, { under: true }); // prettier-ignore
        for (let i = 0; i < n; i++) {
          const k = i + round(y * 9) + (m > 0 ? 4 : 0), z = -d * 0.1 - ((i + 0.5) * d * 0.76) / n, q = (d * 0.76) / n, t = 0.2 + 0.05 * (k % 4); // prettier-ignore
          if (jars && g.close) g.ink('glass', [0xb87a3a, 0x8a5a2a, 0xc8a860, 0x6a7a3a][k % 4], { p: 0.4, seed: 0.1 }).at(a - 0.2, y + 0.035, z, 0, 1, (g) => g.round([[0.1, 0], [0.12, 0.04], [0.12, t], [0.07, t + 0.05]], 8).ink('metal', 0xa83a2a).round([[0.08, t + 0.04], [0.08, t + 0.08], [0, t + 0.08]], 8)); // prettier-ignore
          else if (!g.close && T !== 'books') g.ink('cloth', WARE[(k * 5) % WARE.length], { age: 0.4, glow: 0.4 }).box(a - 0.2, y + 0.035, z, 0.24, t * (0.4 + 0.2 * (k % 4)), q * (0.5 + 0.12 * (k % 3)), { no: 'x' }); // prettier-ignore
          else if (T === 'books') {
            // books by the spine, or from the street a dull stack
            const e = T === 'books' && g.close ? 5 : 1;
            for (let b = 0; b < e; b++) g.ink('cloth', WARE[(k * 5 + b * 3) % WARE.length], { age: 0.4, glow: 0.4 }).box(a - 0.2, y + 0.035, z + ((b + 0.5) / e - 0.5) * q * 0.9, 0.24, t * (0.82 + 0.05 * ((k + b * 2) % 4)), (q * 0.8) / e, { no: 'x' }); // prettier-ignore
          } else if (k % 3 === 0) for (let b = 0; b < 2 + (k % 4); b++) g.ink('cloth', WARE[(k + b * 5) % WARE.length], { age: 0.2, glow: 0.4 }).box(a - 0.2 + 0.01 * (b % 3), y + 0.035 + b * 0.055, z, 0.27, 0.048, q * 0.72, { no: 'x' }); // prettier-ignore
          else if (k % 3 === 1) g.ink('glaze', WARE[(k * 3) % WARE.length], { glow: 0.3 }).at(a - 0.2, y + 0.035, z, 0, 1, (g) => g.round([[0.06, 0], [0.11, 0.07], [0.1, t * 0.7], [0.045, t * 0.95], [0.06, t * 1.15]], 9)); // prettier-ignore
          else if (k % 5) g.ink(k % 2 ? 'bamboo' : 'metal', 0xb09a6a).box(a - 0.2, y + 0.035, z, 0.26, t * 0.75, q * 0.66, { no: 'x' }); // prettier-ignore
        }
      }
      g.ink('teak', 0x5a3a24)
        .box(a - 0.2, 0, -d * 0.09, 0.4, 2.2, 0.05)
        .box(a - 0.2, 0, -d * 0.87, 0.4, 2.2, 0.05);
    });
    g.ink('teak', 0x6a4a30, { q: 1 }).box(0, 0, -2.5, 0.9, 0.78, 1.7);
    if (g.close) for (let i = 0; i < 10; i++) g.ink(T === 'flowers' ? 'leaf' : 'glaze', C(i + 2), { q: T === 'flowers' ? 0.9 : 0 }).ball(((i % 2) - 0.5) * 0.44, 0.9, -1.8 - floor(i / 2) * 0.33, 0.12, 0.13, 0.12, 7); // prettier-ignore
  }
  g.pop();
}
/** a plant with long leaves in a glazed pot, h high */
export function plant(g, h = 1, colour = 0x2f5a6a, flowers = 0) {
  const r = 0.2 + h * 0.05;
  g.ink('glaze', colour, { age: 0.25 }).round([[r * 0.7, 0], [r * 0.95, r * 0.5], [r, r * 1.3], [r * 1.12, r * 1.4], [r * 1.05, r * 1.55], [r * 0.9, r * 1.45]], 11); // prettier-ignore
  g.solid(false).ink('leaf', flowers ? 0x4a6a30 : 0x35602c, { q: flowers });
  if (!g.fine) return g.ball(0, h * 0.68, 0, h * 0.3, h * 0.36, h * 0.3, 7).solid(true);
  const [n, w0, T, W] = g.close ? [17, 0.028 + h * 0.034, [0, 0.35, 0.65, 0.88, 1], [0.25, 0.8, 1, 0.6, 0.04]] : [12, 0.034 + h * 0.041, [0, 0.55, 1], [0.4, 1, 0.04]]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + h, u = ((i * 7) % 11) / 11, out = h * (0.16 + 0.3 * u), top = h * (1.12 - 0.42 * u), y0 = r * 1.45; // prettier-ignore
    if (!flowers) g.ink('leaf', [0x35602c, 0x47763a, 0x2c5230][i % 3], { q: 0 });
    // a leaf rises, bends over and hangs; its two halves are folded along the middle
    const P = T.map((t, k) => { const x = out * (t + 0.35 * t * t), y = y0 + (top - y0) * sin(t * (1.75 + 0.5 * u)), b = w0 * W[k]; return [-1, 0, 1].map((m) => [cos(a) * x - sin(a) * b * m, y + (m ? 0.35 * b : 0), sin(a) * x + cos(a) * b * m]); }); // prettier-ignore
    for (let k = 0; k < T.length - 1; k++) for (const m of [0, 1]) { const Q = [P[k][m], P[k][m + 1], P[k + 1][m + 1], P[k + 1][m]]; g.quad(...Q, { E: false }).quad(...Q.reverse(), { E: false }); } // prettier-ignore
  }
  return g.solid(true);
}
(void max, min);
