// Who somebody is, read off the twelve numbers the crowd is drawn with (js/traffic/wardrobe.js), and what each role puts on. Node as well.
//
//   whoIs(row, at, seed, role, region)   -> { sex, age: 'child' | 'grown' | 'old', role, name: [Thai, English], seed, close }
//   dressFor(r, role, kind, act)         -> twelve numbers
//
// `close`: may be drawn with the detailed body (close.js). That body is for grown people only. Children and pupils, whatever their size,
// stay the simple figures of js/traffic/figure.js at every distance; whatever cannot be read with certainty counts as a child.
import { dress } from '../../traffic/wardrobe.js';
import { number as N } from '../../traffic/figure.js';
import { nameOf } from './names.js';

const part = (x, from, size) => Math.floor(x / from) % size;
/** the shapes, back from the numbers */
export function read(row, at = 0) {
  const [a, b, c] = [row[at], row[at + 1], row[at + 2]],
    build = Math.floor(row[at + 11] / 65536),
    name = (kind, i) => Object.keys(N[kind]).find((k) => N[kind][k] === i) ?? null;
  return {
    head: name('head', part(a, 1, 16)),
    hair: name('hair', part(a, 16, 16)),
    trunk: name('trunk', part(a, 256, 16)),
    skirt: name('skirt', part(b, 16384, 16)),
    gear: name('gear', part(c, 1, 8)),
    act: part(c, 64, 16),
    fem: (build % 16) / 15,
    years: Math.floor(build / 16) % 16, // 0..7 a child, 8 grown, more: old
    size: 0.55 + (0.65 * (row[at + 11] % 256)) / 255, // 1 = 1.70 m
  };
}
/** only a grown head on a body marked as grown, tall enough, and not in school uniform */
export const grown = (q, role) =>
  q.years >= 8 && q.head !== null && q.head !== 'child' && q.size > 0.86 && q.skirt !== 'pleats' && role !== 'school';

export function whoIs(row, at, seed, role = null, region = 'central') {
  const q = read(row, at),
    close = grown(q, role),
    age = !close ? 'child' : q.years > 8 ? 'old' : 'grown',
    sex = q.hair === 'shaved' && q.trunk === 'robe' ? 'm' : close ? (q.fem > 0.5 ? 'f' : 'm') : q.skirt === 'pleats' ? 'f' : seed * 97 - Math.floor(seed * 97) < 0.5 ? 'f' : 'm'; // prettier-ignore
  role = q.trunk === 'robe' ? 'monk' : age === 'child' ? 'school' : role || (q.trunk === 'jacket' ? 'win' : q.gear === 'apron' ? 'market' : q.gear === 'pass' ? 'office' : 'walker'); // prettier-ignore
  return { sex, age, role, seed, region, close, size: q.size, name: nameOf(seed, sex, age, role) };
}

// role -> the look of js/traffic/wardrobe.js that comes nearest, seen from afar
const LOOK = {
  office: 'office', campus: 'campus', school: 'school', market: 'market', cook: 'market', monk: 'monk', win: 'rider', warden: 'rider', rider: 'rider', tourist: 'tourist',
  runner: 'sport', football: 'sport', keeper: 'elder', chess: 'elder', giver: 'elder', guard: 'office', police: 'office', staff: 'office', flower: 'market',
  farmer: 'market', fisher: 'casual', hill: 'elder', surfer: 'sport', beach: 'casual', dancer: 'silk', weaver: 'elder', elder: 'elder', guest: 'tourist',
}; // prettier-ignore
// What a role puts on that no passer-by would: changes to the shapes and colours of the look above. [he, she] where they differ.
const cloth = (r, list) => parseInt(list.split(' ')[Math.floor(r() * list.split(' ').length)], 16);
const COSTUME = {
  // a volunteer at a school crossing: a lime vest and a cap
  warden: () => ({ trunk: 'jacket', arm: 'jacket', collar: 0, gear: 0, hat: 'cap', foot: 'leather', top: 0xb8d422, low: 0x23262e, cap: 0x23355a, patLow: 0, wear: 0 }),
  // the orange vest of the motorbike taxis
  win: (r) => ({ trunk: 'jacket', arm: 'jacket', collar: 0, top: cloth(r, 'e8641a f07018 dc5a1e') }),
  // a khaki brown uniform, close-cut, and a cap
  police: () => ({ trunk: 'tucked', arm: 'tee', collar: 'shirt', leg: 'straight', skirt: 'seat', foot: 'leather', gear: 0, hat: 'cap', top: 0x8a7350, low: 0x6e5a3d, cap: 0x6a5638, shoe: 0x17161a, patTop: 0, patLow: 0 }),
  staff: () => ({ trunk: 'tucked', arm: 'tee', collar: 'shirt', gear: 'pass', hat: 0, top: 0x9db7d2, low: 0x1f2a42, trim: 0x1f3f8a, patTop: 0, patLow: 0 }),
  guard: () => ({ trunk: 'tucked', arm: 'long', collar: 'shirt', leg: 'straight', skirt: 'seat', foot: 'leather', gear: 0, hat: 'cap', top: 0x6d86a6, low: 0x20242e, cap: 0x20242e, shoe: 0x17161a, patTop: 0, patLow: 0 }),
  sweeper: () => ({ trunk: 'loose', arm: 'long', collar: 0, leg: 'straight', skirt: 'seat', gear: 0, hat: 'sun', top: 0x3f7d4a, low: 0x2f3a34, cap: 0x3f6a4a, patTop: 0, patLow: 0 }),
  // indigo shirts of heavy cotton, against the sun. In rubber sandals: barefoot only where they stand in the field (company.js)
  farmer: (r, she) => ({ trunk: 'loose', arm: 'long', collar: 0, leg: r() < 0.5 ? 'wide' : 'cropped', skirt: 'seat', foot: 'thong', gear: 0, top: cloth(r, '2f3f66 44567c 7a4a52 5f6d48 8a7a5a 6e3f3a b8b09a 4a5a62'), low: cloth(r, '262b38 3a3a38 4a4030 55606a'), patTop: she && r() < 0.5 ? 3 : 0, patLow: 0 }),
  fisher: (r) => ({ trunk: r() < 0.5 ? 'singlet' : 'loose', arm: 'cap', collar: 0, leg: 'cropped', skirt: 'seat', foot: 'thong', gear: 0, patLow: 0 }),
  // everyday dress in the hills: a dark jacket with a bright border, a woven tube skirt for her, wide dark trousers for him
  hill: (r, she) => ({ trunk: she ? 'blouse' : 'loose', arm: 'rolled', collar: 0, leg: she ? 'bare' : 'wide', skirt: she ? 'sarong' : 'seat', foot: 'thong', gear: 0, hat: 0, top: cloth(r, '23252e 2a2438 1f2f3a'), low: she ? cloth(r, '7a2436 2a3a66 5a2a52') : 0x22242c, trim: cloth(r, 'd9853a c94f78 e0c060 5fae9a'), patTop: 1, patLow: she ? 8 : 0 }),
  // on the stage of a temple fair: a silk blouse and a long tube skirt with a gold hem; he in wide silk trousers
  dancer: (r, she) => ({ hair: she ? 'bun' : null, trunk: she ? 'bodice' : 'tucked', arm: 'tee', collar: 0, leg: she ? 'bare' : 'wide', skirt: she ? 'sarong' : 'seat', foot: 'bare', gear: 0, hat: 0, top: cloth(r, 'd9a02a c8305a 2f8a6a'), low: cloth(r, '7a1f4a 23407a 1f5f4a'), trim: 0xe0b850, patTop: 0, patLow: she ? 11 : 0 }),
  // silk or cotton of the house: a blouse and a tube skirt with a patterned hem
  weaver: (r, she) => ({ trunk: she ? 'blouse' : 'loose', arm: 'rolled', collar: 0, leg: she ? 'bare' : 'wide', skirt: she ? 'sarong' : 'seat', foot: 'thong', gear: 0, hat: 0, top: cloth(r, 'e8e0d0 d8b8a0 b8c4d4 c9a9b8'), low: cloth(r, '2a2f52 5a2438 24463c'), trim: 0xd9b050, patTop: 0, patLow: she ? 11 : 0 }),
  // lies back and has the feet rubbed: shoes, bag, hat and dark glasses are off
  guest: () => ({ foot: 'bare', gear: 0, hat: 0, wear: 0 }),
  // northern cotton: indigo, a round neck, wide fisherman's trousers for him, a tube skirt for her
  elder: (r, she) => ({ hue: cloth(r, 'b9b7b2 9a9894 d2d0ca 7d7a76'), trunk: she ? 'blouse' : 'loose', arm: 'rolled', collar: 0, leg: she ? 'bare' : 'wide', skirt: she ? 'sarong' : 'seat', foot: 'bare', gear: 0, hat: 0, wear: 0, top: cloth(r, '27365a 2f4470 e2dccb'), low: she ? cloth(r, '5a2430 2a3a5a') : cloth(r, '27365a 23252e'), patTop: 0, patLow: 0 }),
  drummer: (r) => ({ trunk: 'loose', arm: 'tee', collar: 0, leg: 'wide', skirt: 'seat', foot: 'bare', gear: 0, top: cloth(r, '27365a c9a23a'), low: 0x23252e, patTop: 0, patLow: 0 }),
  // two teams, whoever they are
  football: (r) => ({ trunk: 'tee', arm: 'tee', collar: 0, leg: 'brief', skirt: 'seat', foot: r() < 0.4 ? 'bare' : 'trainer', gear: 0, hat: 0, top: r() < 0.5 ? 0xc93a2c : 0x2f68c0, low: 0x23262e, trim: 0xf0ede4, patTop: 9, patLow: 0 }),
  builder: (r) => ({ trunk: 'loose', arm: 'long', collar: 0, leg: 'straight', skirt: 'seat', foot: 'leather', gear: 0, shoe: cloth(r, '3a2a1e 1f1d1c 5a4632'), top: cloth(r, '7a8088 a08a5a 4a5a70 8a4a3a'), cap: cloth(r, 'dda21c e8e4da 2f68b0 d8602a'), patLow: 4, patTop: 0 }),
  surfer: (r, she) => ({ trunk: 'slipped', arm: 'long', collar: 0, leg: she ? 'slim' : 'brief', skirt: 'seat', foot: 'bare', gear: 0, hat: 0, top: cloth(r, '1f5a7a 23262e d8593a'), low: 0x181b22, patTop: 9, patLow: 0 }),
  beach: (r, she) => ({ trunk: r() < 0.5 ? 'tee' : 'singlet', arm: 'cap', collar: 0, leg: 'brief', skirt: 'seat', foot: r() < 0.6 ? 'bare' : 'thong', gear: 0, low: cloth(r, she ? 'd8c8a8 2a3a5a e8e4da c86a5a' : '1f5a7a 2a3a5a c8502a 3a6a4a'), patLow: 0 }),
  // out on the road every morning with a bare head: none of them is pale
  monk: (r) => ({ arm: 'robe', foot: 'bare', skin: cloth(r, 'b68b6c ac7f60 a07355 92674d 825a41') }),
}; // prettier-ignore
COSTUME.diver = COSTUME.surfer;
const PLACE = { hair: [0, 16, 16], trunk: [0, 256, 16], collar: [0, 4096, 8], hat: [0, 32768, 8], arm: [1, 1, 8], armL: [1, 8, 8], leg: [1, 1024, 16], skirt: [1, 16384, 16], foot: [1, 262144, 8], gear: [2, 1, 8], patTop: [2, 1024, 16], patLow: [2, 16384, 16], wear: [2, 2097152, 4] }; // prettier-ignore
const COLOUR = { trim: 3, top: 4, low: 5, cap: 7, skin: 8, shoe: 10, hue: 9 };
/** the twelve numbers with some shapes and colours changed */
export function redress(row, o) {
  row = [...row];
  if (o.arm) o = { armL: o.arm, ...o };
  for (const k in o) {
    if (o[k] === null || o[k] === undefined) continue;
    if (k in COLOUR) row[COLOUR[k]] = ((o[k] >> 16) & 255) + 256 * ((o[k] >> 8) & 255) + 65536 * (o[k] & 255);
    else {
      const [i, from, size] = PLACE[k],
        v = typeof o[k] === 'number' ? (k.startsWith('pat') || k === 'wear' ? o[k] : 7) : N[k === 'armL' ? 'arm' : k][o[k]];
      if (v === undefined) throw new Error(`no ${k} ${o[k]}`);
      row[i] += (v - part(row[i], from, size)) * from;
    }
  }
  return row;
}
/** in the robe of a monk? */
export const robed = (row) => read(row).trunk === 'robe';
const RITES = new Set(['giver', 'pray', 'before the urn', 'offer', 'give', 'wai']);
export function dressFor(r, role, kind = 'walk', act = null, rite = null) {
  if (role === 'school') return dress(r, 'child', act, 'school');
  let row = dress(r, kind, act, LOOK[role] || null);
  // weaving is nearly always women's work
  for (let i = 0; role === 'weaver' && i < 8 && read(row).fem < 0.5; i++) row = dress(r, kind, act, LOOK.weaver);
  // and it is mostly the women of the house who are up before the monks come
  for (let i = 0, most = role === 'giver' && r() < 0.7 ? 8 : 0; i < most && read(row).fem < 0.5; i++)
    row = dress(r, kind, act, LOOK.giver);
  // nobody in a Muslim headscarf gives to monks, holds incense or prays before an image
  const wrong = () => {
    const q = read(row);
    return (role === 'elder' && !(q.years > 8 && grown(q, role))) || (RITES.has(rite ?? role) && q.hair === 'scarf');
  };
  for (let i = 0; i < 60 && wrong(); i++) row = dress(r, kind, act, LOOK[role] || null);
  const q = read(row);
  if (['giver', 'eater', 'cook'].includes(role) && grown(q, role))
    row = redress(row, role === 'giver' ? { wear: 0, foot: 'bare' } : { wear: 0 }); // no mask at supper, no dark glasses at dawn
  if (!COSTUME[role] || !grown(q, role)) return row;
  const o = COSTUME[role](r, q.fem > 0.5);
  if (['dancer', 'drummer', 'hill', 'football', 'surfer', 'diver'].includes(role)) o.wear = 0; // no mask, no dark glasses
  if (q.hair === 'scarf') for (const k of ['hat', 'hair', 'arm', 'leg', 'skirt', 'cap']) delete o[k]; // it goes with covered arms and legs
  return redress(row, o);
}
