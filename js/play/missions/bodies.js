// From the words in cast.js (blouse, sarong, bun, ...) to the twelve numbers a person in the street is drawn with (js/traffic/wardrobe.js),
// and from what they do in the story to the movements people know (js/th/folk/acts.js).
import { number as N } from '../../traffic/figure.js';
import { dice } from '../online/clock.js';
const NO = 7,
  { max, min, round } = Math,
  hex = (s) => parseInt(s, 16) || 0,
  pack = (c) => ((c >> 16) & 255) + 256 * ((c >> 8) & 255) + 65536 * (c & 255),
  hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) | 0, 7) >>> 0;
const HAIR = {
    bun: 'bun', bob: 'bob', short: 'crop', tied: 'low', cropped: 'crop', ponytail: 'tail', parted: 'parted', long: 'long', curly: 'perm', 'big curls': 'perm', fringe: 'fringe', wild: 'waves', slick: 'parted', headscarf: 'scarf',
    'long tied': 'tail', 'sun-bleached': 'fringe', shaved: 'shaved',
  }, // prettier-ignore
  // name: [trunk, sleeves, collar, pattern]
  TOP = {
    blouse: ['blouse', 'rolled'], tee: ['tee', 'tee'], vest: ['singlet', 'none'], shirt: ['open', 'rolled', 'shirt'], jacket: ['jacket', 'jacket'], 'woven tunic': ['loose', 'loose', 0, 'band'], sequins: ['blouse', 'long', 0, 'dot'],
    'bare with a checked cloth': ['singlet', 'none', 0, 'check'], 'shirt open': ['open', 'loose', 'shirt'], 'captain’s shirt': ['tucked', 'tee', 'shirt'], jumper: ['loose', 'long'], 'football shirt': ['tee', 'tee', 0, 'stripe'],
    'southern batik': ['open', 'loose', 'shirt', 'flower'], 'long shirt': ['open', 'long', 'shirt'], bare: ['singlet', 'none'], polo: ['tee', 'tee', 'polo'], uniform: ['tucked', 'tee', 'shirt'], tracksuit: ['jacket', 'jacket'],
    khaki: ['tucked', 'rolled', 'shirt'], 'field shirt': ['open', 'long', 'shirt'], wetsuit: ['tee', 'long'], dress: ['bodice', 'cap'], 'lace blouse': ['blouse', 'long', 0, 'dot'], 'school blouse': ['tucked', 'tee', 'shirt'],
    'Akha jacket': ['loose', 'long', 0, 'band'], 'fisher shirt': ['loose', 'loose'], 'mo hom shirt': ['loose', 'loose'], 'chef’s jacket': ['tucked', 'long', 'shirt'], apron: ['tee', 'tee'], hoodie: ['loose', 'long'],
    'folk blouse': ['blouse', 'rolled', 0, 'flower'], 'Mon blouse': ['blouse', 'long'], raincoat: ['jacket', 'jacket'], patchwork: ['open', 'loose', 'shirt', 'check'], 'bead vest': ['singlet', 'none', 0, 'dot'], robe: ['robe', 'none'],
  }, // prettier-ignore
  LOW = { skirt: ['bare', 'midi'], shorts: ['shorts', 'seat'], trousers: ['straight', 'seat'], jeans: ['slim', 'seat'], sarong: ['bare', 'sarong'], 'fisher trousers': ['wide', 'seat'], tracksuit: ['straight', 'seat'], robe: ['bare', 'monk'] }, // prettier-ignore
  FOOT = { flats: 'flat', sneakers: 'trainer', sandals: 'sandal', boots: 'leather', leather: 'leather', none: 'bare', 'football boots': 'trainer' }, // prettier-ignore
  PAT = { plain: 0, stripe: 1, check: 2, flower: 3, denim: 4, band: 6, dot: 10, hem: 11 },
  HATS = { cap: 'cap', 'cap back to front': 'backcap', 'captain’s cap': 'cap', 'peaked cap': 'cap', 'straw hat': 'sun', 'knitted cap': 'bucket', helmet: 'cap', 'kapiyoh cap': 'kapiyoh', 'flying helmet': 'cap', 'likay headdress': 'crown' }; // prettier-ignore
// whoever works with a bare chest in a story wears an old shirt here: everybody is dressed
const WORN = ['5d6b7a', '7a6a52', '6b7359', '8a5a48'];
const num = (kind, k, or) => N[kind][k] ?? N[kind][or] ?? 0;
/** the number that decides which of the painted figures somebody has (figure() in js/th/folk/model.js rolls with it): the same wherever they are
 * put, and one of their own age. The old, above 60, are told by their row */
function seedOf(id, she, age) {
  const n = [...('story/' + id)].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) | 0, 7),
    [from, to] = she ? (age < 40 ? [0, 0.95] : age < 55 ? [0.24, 0.95] : [0.95, 1]) : age < 50 ? [0, 0.86] : [0.86, 1];
  for (let k = 0; k < 400; k++) {
    const s = Math.fround(k ? dice(n, 2, k) : dice(n, 2)),
      x = Math.sin(s * 127.1 + 311.7) * 43758.5453,
      r = x - Math.floor(x);
    if (r > from + 0.002 && r < to - 0.002) return s;
  }
  return Math.fround(dice(n, 2));
}
/** look as in cast.js -> { row: twelve numbers, role, seed } */
export function body(id, look = {}) {
  const h = hash(id),
    child = look.body === 'girl' || look.body === 'boy',
    she = look.body === 'girl' || look.body === 'woman',
    old = !child && (look.age ?? 40) > 60,
    pickOf = (a, k) => a[(h >>> k) % a.length],
    hair = look.hair ?? [she ? (old ? 'curly' : pickOf(['ponytail', 'long', 'bun'], 3)) : 'short', old ? '9a9691' : '1c1614'],
    top = look.top ?? [
      she ? 'blouse' : pickOf(['tee', 'shirt'], 5),
      pickOf(['c9b79c', '7fa8cc', 'e9e4d6', '4e7a5a', 'd98a7a', '8c2a2a'], 7),
    ],
    low = look.low ?? [she && old ? 'sarong' : 'trousers', pickOf(['33486a', '2b3448', '5a5148', '3a2a5c'], 9)],
    shoes = look.shoes ?? ['sandals', '3a2c22'],
    wear = (look.wear ?? []).map((w) => w.split(':')),
    has = (w) => wear.find((x) => x[0] === w),
    scarf = hair[0] === 'headscarf', // covered arms and legs go with it
    [cut, sleeve, collar, pat] = TOP[top[0]] ?? TOP.tee,
    trunk = scarf && (cut === 'singlet' || cut === 'bodice') ? 'tee' : cut,
    arm = scarf ? 'long' : sleeve,
    [leg, skirt] = LOW[low[0]] ?? LOW.trousers,
    hat = wear.find((w) => HATS[w[0]]),
    monk = top[0] === 'robe',
    apron = has('apron'),
    bag = has('backpack'),
    // with a skirt the top goes into the waistband
    waist = skirt !== 'seat' && !monk ? ({ tee: 'slipped', loose: 'slipped', blouse: 'bodice', open: 'tucked', singlet: 'bodice' }[trunk] ?? trunk) : trunk, // prettier-ignore
    tall = (look.tall ?? (she ? 1.58 : 1.68)) / 1.7,
    fat = max(-1, min(1, (look.belly ?? 0.2) * 1.4 - 0.3)),
    years = child ? round(1 + 6 * max(0, min(1, (0.95 - tall) / 0.35))) : old ? 11 + ((h >>> 4) % 3) : 8,
    q = (x, m) => max(0, min(m, round(x))),
    gear = apron ? 'apron' : bag ? 'pack' : null,
    trim = wear.find((w) => /^[0-9a-f]{6}$/.test(w[1] ?? ''))?.[1] ?? 'c9a35a';
  const row = [
    num('head', child ? 'child' : old ? 'elder' : she ? 'lady' : fat > 0.4 ? 'broad' : 'man') + 16 * num('hair', monk ? 'shaved' : HAIR[hair[0]], 'crop') + 256 * num('trunk', waist, 'tee') + 4096 * (collar ? num('collar', collar) : monk ? num('collar', 'sash') : NO) + 32768 * (hat ? num('hat', HATS[hat[0]]) : NO),
    num('arm', arm, 'tee') + 8 * num('arm', monk ? 'robe' : arm, 'tee') + 64 * num('hand', 'easy') + 256 * num('hand', 'easy') + 1024 * num('leg', leg, 'straight') + 16384 * num('skirt', skirt, 'seat') + 262144 * num('foot', FOOT[shoes[0]], 'sandal'),
    (gear ? num('gear', gear) : NO) + 8 * NO + 1024 * (PAT[pat] ?? 0) + 16384 * (low[0] === 'jeans' ? PAT.denim : low[0] === 'sarong' ? PAT.hem : 0) + (has('dark glasses') ? 2 * 2097152 : 0),
    pack(hex(trim)), pack(hex(top[1] || pickOf(WORN, 6))), pack(hex(low[1])), pack(hex(apron?.[1] ?? bag?.[1] ?? '3a3f4a')), pack(hex(hat?.[1] ?? (scarf ? hair[1] : hat?.[0] === 'straw hat' ? 'd3bb84' : '22242a'))),
    pack(hex(look.skin ?? 'b68b6c')), pack(hex(scarf ? '1c1614' : hair[1])), pack(hex(shoes[1] ?? '26272b')),
    q(((tall - 0.55) / 0.65) * 255, 255) + 256 * q((fat + 1) * 127.5, 255) + 65536 * (q((child ? 0.35 : she ? 0.9 : 0.1) * 15, 15) + 16 * years),
  ]; // prettier-ignore
  return {
    row,
    role: child ? 'school' : monk ? 'monk' : apron ? 'cook' : 'keeper',
    tall: tall * 1.7,
    seed: seedOf(id, she, look.age ?? 40),
  };
}
// ---- what they do ----
const DOES = {
  lap: 'lap', // a monk who receives people
  stir: 'stir', // a pan of sugar, a vat of blue
  ghost: 'ghost hop 4', 'ghost 2': 'ghost hop 1', // in a mask, js/th/dan-sai/dance.js
  umbrella: 'brolly', lean: 'lean', map: 'phone', sit: 'sit', row: 'sit', floor: 'sit', write: 'write', eat: 'eat', mend: 'tinker', kneel: 'squat', mud: 'squat', sing: 'talk', khaen: 'khaen', listen: 'listen', loupe: 'peruse', watch: 'watch', radio: 'phone', carry: 'tray', puppets: 'talk',
  pose: 'strike', cup: 'drink', doze: 'drowse', cook: 'cook', weave: 'mend', 'dry coffee': 'sweep', teach: 'tell', nets: 'mend', boat: 'squat', pour: 'pour', football: 'kick', paint: 'tinker', count: 'count', give: 'offer', pick: 'pick', point: 'point',
  search: 'tinker', open: 'open', read: 'peruse', beckon: 'beckon', salute: 'salute', phone: 'call', whistle: 'whistle', wink: 'wink', smile: 'smile', take: 'take', hug: 'hold', shout: 'shout', press: 'press', rope: 'tinker', fan: 'fan', awning: 'pull',
  ring: 'pull', key: 'key', catch: 'hold', laugh: 'laugh', bow: 'wai', wai: 'wai', wave: 'wave', close: 'close', touch: 'touch', stamp: 'stamp', drum: 'drum', raise: 'raise', cheer: 'cheer', wear: 'wear', dance: 'dance',
}; // prettier-ignore
/** a word of the story -> an act of js/th/folk, or null: just standing there */
export const does = (word) => DOES[word] ?? null;
/** how high they sit, metres: on a stool of their own, on the floor ('floor': temples, rafts, sand), or 0: not at all */
export const sits = (word) =>
  word === 'floor' ? 0.1 : word === 'row' ? 0.36 : word === 'sit' || word === 'doze' || word === 'eat' ? 0.45 : 0;
