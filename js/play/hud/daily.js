// Everyday words in the search of the map: whoever types "coffee", "toilet" or "7-eleven" wants the nearest one that is really there, not a place
// that is called something like it. Two sources: the stands along the streets that are loaded (js/th/roadside/stalls.js), and the places of the
// country by their kind (desk.sort). Runs in Node as well.
//   daily(q)                                          -> what is meant, or null
//   nearest(what, me, { stalls, open, sort, beds })   -> [{ name, th, E, N, kind, size, far, closed }], the nearest first; [] if there is none
// stands: what is sold there (keys of GOODS, js/th/roadside/goods.js), ware: or a ware called so; kinds: of places (known.js), like: and called so
const FOOD = [
  'grill',
  'balls',
  'noodle',
  'roti',
  'sweets',
  'fried',
  'porridge',
  'dough',
  'squid',
  'insects',
  'somtam',
  'curry',
  'khaolam',
  'fruitcart',
];
// prettier-ignore
const DAILY = [
  { en: 'coffee cafe coffeeshop espresso latte', th: 'กาแฟ คาเฟ่ ร้านกาแฟ', ware: /coffee|latte|americano/i },
  { en: 'food eat eating restaurant hungry lunch dinner breakfast snack streetfood meal foodstall', th: 'อาหาร กิน ข้าว ร้านอาหาร ของกิน หิว', stands: FOOD },
  { en: 'noodle noodlesoup', th: 'ก๋วยเตี๋ยว', stands: ['noodle'] },
  { en: 'fruit', th: 'ผลไม้', stands: ['fruit', 'fruitcart', 'coconut'] },
  { en: 'drink water juice tea', th: 'น้ำ เครื่องดื่ม ชาเย็น', stands: ['drinks', 'coconut', 'coffee', 'oldcoffee', 'shop', 'grocer'] },
  { en: 'convenience conveniencestore convenienceshop 7eleven seveneleven 7 711 minimart supermarket grocery groceries', th: 'ร้านสะดวกซื้อ เซเว่น ของชำ ร้านของชำ', stands: ['shop', 'grocer'] },
  { en: 'shop store shopping mall', th: 'ร้านค้า ร้าน ห้าง', stands: ['shop', 'grocer', 'clothes', 'trinkets', 'crafts'], kinds: 'k', sure: 91 },
  { en: 'clothes clothing cloth shirt tshirt dress trousers fashion', th: 'เสื้อผ้า เสื้อ กางเกง', stands: ['clothes'] },
  { en: 'souvenir gift present', th: 'ของฝาก ของที่ระลึก', stands: ['trinkets', 'crafts'] },
  { en: 'flower garland', th: 'ดอกไม้ พวงมาลัย', stands: ['garland'] },
  { en: 'market nightmarket', th: 'ตลาด ตลาดนัด', kinds: 'k', like: /market|bazaar|ตลาด/i, also: 'hd', sure: 91 },
  { en: 'toilet wc bathroom restroom washroom loo', th: 'ห้องน้ำ สุขา ส้วม', things: 'toilets', name: ['Toilets', 'ห้องน้ำ'] },
  { en: 'hotel hostel guesthouse sleep bed room resort accommodation', th: 'โรงแรม ที่พัก ที่นอน นอน', beds: true, also: 'h', like: /hotel|hostel|guest ?house|resort|โรงแรม|รีสอร์ท/i },
  { en: 'beach sea swim swimming', th: 'หาด ชายหาด ทะเล', kinds: 'b', sure: 145 },
  { en: 'temple wat', th: 'วัด', kinds: 't' },
  { en: 'train station trainstation railway railwaystation metro subway skytrain bts mrt', th: 'รถไฟ สถานี สถานีรถไฟ รถไฟฟ้า', kinds: 's', like: /station|สถานี/i, not: /bus|pier|ferry|boat|ขนส่ง|ท่าเรือ/i },
  { en: 'boat ferry pier harbour harbor jetty', th: 'เรือ ท่าเรือ', kinds: 's', like: /pier|ferry|boat|jetty|harbou?r|ท่าเรือ|^ท่า/i },
  { en: 'bus busstation busterminal', th: 'รถเมล์ รถบัส ขนส่ง สถานีขนส่ง', kinds: 's', like: /\bbus\b|ขนส่ง/i },
  { en: 'airport plane airplane flight', th: 'สนามบิน เครื่องบิน', kinds: 'a' },
  { en: 'taxi motorbiketaxi', th: 'แท็กซี่ วินมอเตอร์ไซค์', stands: ['taxi'] },
  { en: 'petrol gas gasoline fuel petrolstation gasstation', th: 'น้ำมัน ปั๊ม ปั๊มน้ำมัน', stands: ['pump', 'bottles', 'handpump'] },
  { en: 'park garden', th: 'สวน สวนสาธารณะ', kinds: 'p', not: /industrial|estate|depot/i },
  { en: 'waterfall', th: 'น้ำตก', kinds: 'w', like: /waterfall|falls|น้ำตก/i },
  { en: 'mountain hill peak', th: 'ภูเขา เขา ดอย', kinds: 'm' },
  { en: 'island', th: 'เกาะ', kinds: 'i' },
];
const plain = (s) => s.toLowerCase().replace(/^\s*(a|an|the|some|any|nearest)\s+/, '').replace(/\s+(near|nearby|near me|around here)\s*$/, '').replace(/[\s\-–.’']/g, ''); // prettier-ignore
const words = new Map();
for (const d of DAILY)
  for (const w of [...d.en.split(' '), ...d.th.split(' ')]) {
    words.set(w, d);
    if (/^[a-z]{3,}$/.test(w) && !/s$/.test(w)) words.set(w + (/(ch|sh)$/.test(w) ? 'es' : 's'), d);
  }
export const daily = (q) => words.get(plain(q)) || null;
const FAR = 60000; // metres: further than that is no answer to "where is the nearest", but for what the country has few of
/** me: { E, N }; stalls: [{ E, N, sells, name, goods, open }]; things(name): [[E, N], ...] of what stands about; sort: desk.sort; beds: [{ name, th, E, N }] */
export async function nearest(
  what,
  me,
  { stalls = [], open = () => true, things = () => [], sort = async () => [], beds = [] } = {},
  n = 8,
) {
  const L = [],
    add = (p) => L.push({ size: 60, ...p, far: Math.hypot(p.E - me.E, p.N - me.N) });
  for (const s of stalls) {
    const ware = what.ware && s.goods?.find((g) => what.ware.test(g.en));
    if (!ware && !what.stands?.includes(s.sells)) continue;
    // (a cart of iced drinks is called after the coffee it has, for somebody who looks for that)
    add({ name: ware && s.sells === 'drinks' ? ware.en : s.name.en, th: ware && s.sells === 'drinks' ? ware.th : s.name.th || s.name.en, E: s.E, N: s.N, kind: 'z', closed: !open(s) }); // prettier-ignore
  }
  if (what.things) for (const [E, N] of things(what.things)) add({ name: what.name[0], th: what.name[1], E, N, kind: 'z' });
  if (what.beds) for (const b of beds) add({ ...b, kind: 'z' });
  if (what.kinds || what.also) {
    const { kinds = '', also = '', like, not } = what;
    for (const p of await sort(me.E, me.N, { kinds, also, like: like?.source, not: not?.source, sure: what.sure }, n).catch(
      () => [],
    ))
      add(p);
  }
  // what is shut comes after all that is open; of a row of the same carts only the nearest two
  L.sort((a, b) => !!a.closed - !!b.closed || a.far - b.far);
  const had = {},
    out = [];
  for (const p of L) {
    if (p.far > FAR && (p.kind === 'z' || !/[abim]/.test(p.kind))) continue;
    if ((had[p.name] = (had[p.name] || 0) + 1) > (p.kind === 'z' ? 2 : 1)) continue;
    if (out.push(p) >= n) break;
  }
  return out;
}
