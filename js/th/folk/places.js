// What people know about the places round them: for asking the way, and for rumours that lead somewhere. Runs in Node too.
//
//   await load(read)               read(name) -> the contents of data/NAME.json, or null
//   add([{ en, th, E, N, kind }])  more places (the names of the whole country, when they have been read)
//   near(E, N, r, ok)              -> places within r metres, nearest first, each with d
//   toAsk(E, N, chance)            -> a place worth asking the way to from here, or null
//   rumour(E, N, chance)           -> a sight not too near and not too far, or null
//   heard(list)                    places as js/play/hud/desk.js tells them: [{ name, th, E, N, kind, size }]
//   lonlat(E, N)                   -> [lon, lat], good to a metre
import { geo } from '../../land/frame.js';

// kind: s station, q pier, t temple, m market, b beach, p park, e school, n nature, r old ruins, v view, d quarter, c town, h other building
const read = (s) =>
  s
    .trim()
    .split('\n')
    .map((l) => {
      const [en, th, lon, lat, kind] = l.split('|').map((q) => q.trim()),
        [E, N] = geo(+lon, +lat);
      return { en, th, E, N, kind, sight: true };
    });
export const SIGHTS = read(`
Wat Arun | วัดอรุณ | 100.4889 | 13.7437 | t
Wat Pho | วัดโพธิ์ | 100.4930 | 13.7465 | t
the Golden Mount | ภูเขาทอง | 100.5066 | 13.7538 | v
Yaowarat Road | ถนนเยาวราช | 100.5095 | 13.7407 | d
Chatuchak Market | ตลาดนัดจตุจักร | 100.5510 | 13.7999 | m
Lumphini Park | สวนลุมพินี | 100.5418 | 13.7307 | p
Pak Khlong Talat flower market | ปากคลองตลาด | 100.4963 | 13.7416 | m
Amphawa floating market | ตลาดน้ำอัมพวา | 99.9553 | 13.4259 | m
the train market at Maeklong | ตลาดร่มหุบ | 99.9995 | 13.4076 | m
Phra Pathom Chedi | พระปฐมเจดีย์ | 100.0600 | 13.8197 | t
the ruins of Ayutthaya | อุทยานประวัติศาสตร์อยุธยา | 100.5585 | 14.3570 | r
the monkeys of Lopburi | ลิงลพบุรี | 100.6137 | 14.8028 | r
the bridge at Kanchanaburi | สะพานข้ามแม่น้ำแคว | 99.5034 | 14.0410 | v
Erawan Falls | น้ำตกเอราวัณ | 99.1435 | 14.3689 | n
Khao Yai | เขาใหญ่ | 101.3720 | 14.4390 | n
Hua Hin beach | หาดหัวหิน | 99.9630 | 12.5700 | b
Phraya Nakhon Cave | ถ้ำพระยานคร | 100.0110 | 12.2010 | n
Ko Samet | เกาะเสม็ด | 101.4530 | 12.5670 | b
Ko Chang | เกาะช้าง | 102.3300 | 12.0900 | b
Pattaya beach | หาดพัทยา | 100.8800 | 12.9350 | b
the old town of Sukhothai | อุทยานประวัติศาสตร์สุโขทัย | 99.7040 | 17.0170 | r
Si Satchanalai | ศรีสัชนาลัย | 99.7860 | 17.4290 | r
Doi Suthep | ดอยสุเทพ | 98.9215 | 18.8049 | t
the old town of Chiang Mai | เมืองเก่าเชียงใหม่ | 98.9869 | 18.7883 | d
Doi Inthanon | ดอยอินทนนท์ | 98.4867 | 18.5885 | v
Pai | ปาย | 98.4400 | 19.3590 | d
the white temple of Chiang Rai | วัดร่องขุ่น | 99.7633 | 19.8242 | t
Mae Salong | ดอยแม่สลอง | 99.6260 | 20.1660 | v
the Golden Triangle | สามเหลี่ยมทองคำ | 100.0815 | 20.3530 | v
Phu Chi Fa | ภูชี้ฟ้า | 100.4530 | 19.8510 | v
Wat Phumin in Nan | วัดภูมินทร์ | 100.7716 | 18.7747 | t
Lampang and its horse carts | รถม้าลำปาง | 99.4910 | 18.2920 | d
Phu Kradueng | ภูกระดึง | 101.7900 | 16.8850 | n
Chiang Khan by the Mekong | เชียงคาน | 101.6590 | 17.8960 | d
Phu Thok | ภูทอก | 103.8820 | 18.1310 | v
the red lotus lake | ทะเลบัวแดง | 103.0390 | 17.1700 | n
the Naga caves of Nakhi | ถ้ำนาคี | 104.1420 | 18.1560 | n
Phanom Rung | ปราสาทพนมรุ้ง | 102.9400 | 14.5320 | r
Phimai | ปราสาทหินพิมาย | 102.4940 | 15.2210 | r
Pha Taem | ผาแต้ม | 105.5080 | 15.3990 | v
Sam Phan Bok | สามพันโบก | 105.3950 | 15.7930 | n
Phang Nga Bay | อ่าวพังงา | 98.5010 | 8.2740 | n
the old town of Phuket | เมืองเก่าภูเก็ต | 98.3880 | 7.8850 | d
Promthep Cape | แหลมพรหมเทพ | 98.3050 | 7.7620 | v
Railay | ไร่เลย์ | 98.8380 | 8.0110 | b
Khao Sok | เขาสก | 98.5300 | 8.9360 | n
Ko Samui | เกาะสมุย | 100.0100 | 9.5120 | b
Ko Tao | เกาะเต่า | 99.8400 | 10.0960 | b
the great stupa of Nakhon Si Thammarat | พระบรมธาตุนครศรีธรรมราช | 99.9660 | 8.4110 | t
Phatthalung and its sea of lotus | ทะเลน้อย | 100.1220 | 7.7780 | n
the old town of Songkhla | เมืองเก่าสงขลา | 100.5900 | 7.1970 | d
Ko Lipe | เกาะหลีเป๊ะ | 99.3040 | 6.4880 | b
`);
const SQUARE = 2000,
  squares = new Map(),
  // names that are not for chatting about in the street
  leave =
    /king\b|queen|royal|princ|palace|rama\b|bhumi[bpr]|sirikit|sirindhorn|chulabhorn|vajira|wachira|h\.?r\.?h|พระราช|พระบรม|สมเด็จ|เฉลิมพระเกียรติ|ภูมิพล|ภูมิราช|สิริกิติ์|สิรินธร|จุฬาภรณ์|วชิร|วัง/i;
const have = new Set();
export function add(list) {
  for (const p of list) {
    if (!p.th || !p.en || leave.test(p.en) || leave.test(p.th)) continue;
    const same = p.th + Math.round(p.E / 700) + ',' + Math.round(p.N / 700);
    if (have.has(same)) continue;
    have.add(same);
    const k = Math.floor(p.E / SQUARE) + ',' + Math.floor(p.N / SQUARE);
    (squares.get(k) ?? squares.set(k, []).get(k)).push(p);
  }
}
add(SIGHTS);
export async function load(file) {
  const rows = await file('places');
  // rows of Bangkok: [en, th, E, N, how far off it is worth a label, kind]
  if (rows) add(rows.map(([en, th, E, N, big, k]) => ({ en: plain(en), th, E, N, big, kind: sort(en, th, k) })));
}
const plain = (en) => en.replace(/ Pier station$/, ' Pier');
// the lists know plots and buildings; who is to be met there the name says
function sort(en, th = '', k = 'h') {
  if (k === 'd' || /^(แขวง|ตำบล|อำเภอ|เขต)/.test(th)) return 'd';
  if (/^ท่า(?!อากาศ)/.test(th)) return 'q';
  if (k === 's') return 's';
  if (/^วัด/.test(th) || /^wat /i.test(en)) return 't';
  if (/^โรงเรียน/.test(th)) return 'e';
  if (/^ตลาด/.test(th)) return 'm';
  if (/^(สวน(?!อาหาร|สยาม)|อุทยาน)/.test(th)) return 'p';
  return k === 'b' || k === 'p' || k === 't' ? 'h' : k;
}
const DESK = { k: 'm', l: 'v', w: 'n', i: 'n', m: 'v', a: 's', v: 'c', g: 'v', P: 'c' };
export const heard = (list) =>
  add(list.map((p) => ({ en: plain(p.name || ''), th: p.th, E: p.E, N: p.N, big: p.size, kind: 'hs'.includes(p.kind) ? sort(p.name, p.th, p.kind) : (DESK[p.kind] ?? p.kind) }))); // prettier-ignore
export function near(E, N, r, ok = null) {
  const o = [],
    a = Math.floor((E - r) / SQUARE),
    b = Math.floor((E + r) / SQUARE),
    c = Math.floor((N - r) / SQUARE),
    d = Math.floor((N + r) / SQUARE);
  for (let i = a; i <= b; i++)
    for (let j = c; j <= d; j++)
      for (const p of squares.get(i + ',' + j) || []) {
        const l = Math.hypot(p.E - E, p.N - N);
        if (l <= r && (!ok || ok(p))) o.push({ ...p, d: l });
      }
  return o.sort((p, q) => p.d - q.d);
}
/** somewhere one would really ask for (no firms and no houses of flats): not in sight, not a day's walk, stations and piers first */
export function toAsk(E, N, chance) {
  const all = near(E, N, 1800, (p) => p.kind !== 'h' || (p.big > 300 && /มหาวิทยาลัย|^โรงพยาบาล/.test(p.th))).filter(
    (p) => p.d > 90,
  );
  if (!all.length) return rumour(E, N, chance);
  const worth = all.map((p) => ('sq'.includes(p.kind) ? 3 : p.sight ? 3 : p.kind === 't' ? 1.6 : 1) / (250 + p.d));
  let sum = worth.reduce((s, w) => s + w, 0) * chance;
  return all[worth.findIndex((w) => (sum -= w) <= 0)] ?? all[0];
}
export function rumour(E, N, chance) {
  const all = SIGHTS.map((p) => ({ ...p, d: Math.hypot(p.E - E, p.N - N) }))
    .filter((p) => p.d > 700)
    .sort((p, q) => p.d - q.d);
  // one of the nearest few; now and then something from far away
  return chance > 0.92 ? all[Math.floor((chance - 0.92) * 12.5 * all.length)] : all[Math.floor((chance / 0.92) * 5)];
}
export function lonlat(E, N) {
  let lon = 100.53 + E / 108300,
    lat = 13.75 + N / 110700;
  for (let i = 0; i < 4; i++) {
    const [e, n] = geo(lon, lat);
    lon += (E - e) / 108300;
    lat += (N - n) / 110700;
  }
  return [lon, lat];
}
