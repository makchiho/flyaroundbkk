// The provinces and famous places of thailand.js with their positions in country metres, and what the kinds are called.
import { PROVINCES, FAMOUS } from './thailand.js';
import { geo } from '../../land/frame.js';
/* prettier-ignore */
export const KINDS = {
  t: ['Temple', 'วัด'], r: ['Ruins', 'โบราณสถาน'], m: ['Mountain', 'ภูเขา'], b: ['Beach', 'ชายหาด'], i: ['Island', 'เกาะ'], w: ['Water', 'แหล่งน้ำ'],
  p: ['Park', 'อุทยาน'], d: ['Quarter', 'ย่าน'], k: ['Market', 'ตลาด'], g: ['Bridge', 'สะพาน'], s: ['Station', 'สถานี'], a: ['Airport', 'สนามบิน'],
  l: ['Sight', 'สถานที่'], c: ['Town', 'เมือง'], P: ['Province', 'จังหวัด'], h: ['Building', 'อาคาร'], '.': ['Here', 'จุดนี้'], v: ['Village', 'หมู่บ้าน'], z: ['On the street', 'ริมถนน'], D: ['District', 'อำเภอ'],
};
/** Places with an evening of their own that one can go to on any day, see js/th/lanna/evening.js: a lantern marks them */
export const EVENINGS = new Set(['ping', 'sa-si']);
/** those, and the places whose card offers another hour of theirs, without a lantern: the first morning of the year at Pha Taem */
export const HOURS = new Set([...EVENINGS, 'pha-taem', 'yasothon']);
export const known = [
  ...PROVINCES.map(([id, en, th, lon, lat, , line, lineTh]) => {
    const [E, N] = geo(lon, lat);
    return { id, name: en, th, E, N, kind: 'P', size: 9000, line: [line, lineTh] };
  }),
  ...FAMOUS.map(([id, en, th, lon, lat, kind, size, line, lineTh]) => {
    const [E, N] = geo(lon, lat);
    return { id, name: en, th, E, N, kind, size, line: [line, lineTh], famous: true };
  }),
];
/** The same for the search, well ahead of others of the same name */
export const asPlaces = () => known.map((p) => [p.name, p.th, p.E, p.N, p.famous ? 60000 + p.size : 200000, p.kind]);
// ---- the lists of names of the whole country: th/places.png, and th/places/A_B.png with everything in 20 km ----
// what they call a kind -> what it is here, and how many metres of the map one of rank 1 earns
/* prettier-ignore */
const SORTS = {
  capital: ['c', 900], city: ['c', 700], town: ['c', 420], village: ['v', 230], hamlet: ['v', 110], island: ['i', 420], beach: ['b', 240], bay: ['b', 200], peak: ['m', 330],
  cave: ['l', 180], cape: ['l', 180], view: ['l', 200], museum: ['l', 120], church: ['l', 80], mosque: ['l', 80], shrine: ['l', 80], waterfall: ['w', 260], spring: ['w', 190],
  lake: ['w', 260], dam: ['w', 260], park: ['p', 480], reserve: ['p', 330], garden: ['p', 110], zoo: ['p', 200], market: ['k', 150], station: ['s', 170], bus: ['s', 150],
  pier: ['s', 130], airport: ['a', 700], wat: ['t', 150], university: ['h', 160], hospital: ['h', 90], school: ['h', 60], police: ['h', 60],
};
const LOOSE = new Set(['hospital', 'school', 'police', 'museum', 'university', 'garden']);
/** The homes and names of the royal family are not places to go to here. The Grand Palace is a sight like the temples round it */
export const spared = ([en, th], kind) =>
  kind === 's' ||
  /^grand palace/i.test(en) ||
  !/\b(palace|royal|king|queen|prince(ss)?|rama [ivx]+|bhumibol|sirikit|sirindhorn|vajira\w*|h\.?r\.?h)\b|พระราชวัง|ตำหนัก|^วัง|เฉลิมพระเกียรติ|สมเด็จพระ|พระบรม|ร\.\s?[๑-๙\d]|ภูมิพล|สิริกิติ์|สิรินธร|วชิรา/i.test(en + ' ' + th); // prettier-ignore
/** The bytes of such a file -> [name, thai, E, N, size, kind, province], without what only somebody who lives there would look for */
export function listed(b) {
  let n = b.length;
  while (n && !b[n - 1]) n--; // the picture it came in is filled up with zeros
  const { kinds, rows } = JSON.parse(new TextDecoder().decode(b.subarray(0, n))),
    out = [];
  for (const [en, th, E, N, k, rank, p] of rows) {
    const s = SORTS[kinds[k]];
    // without a rank it comes from a list of businesses, where every ward of a hospital has an entry
    if (s && (en || th) && (rank > 0 || !LOOSE.has(kinds[k]))) out.push([en, th, E, N, s[1] * Math.max(rank, 0.6), s[0], p]);
  }
  return out;
}
