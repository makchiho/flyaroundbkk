// What guest houses are called: 48 invented names in four dozens. Adjoining cells of the map take different dozens, so a house needs to know
// only those of its own cell for a name never to come twice within NEXT metres.
export const NEXT = 300,
  DOZEN = 12;
const STREET = 22, // metres from the middle of a house to the kerb: it stands on the street
  COMPOUND = 60;
export const NAMES = [
  ['บ้านปูลม', 'BAAN POO LOM GUESTHOUSE'],
  ['เรือนดาวเล', 'RUEAN DAO LAY ROOMS'],
  ['สวนใบเตย', 'SUAN BAI TOEI BUNGALOWS'],
  ['เก๋งหอยขาว', 'KENG HOI KHAO INN'],
  ['บ้านลมว่าว', 'BAAN LOM WAO GUESTHOUSE'],
  ['ระเบียงปลาทู', 'RABIANG PLA THU ROOMS'],
  ['เรือนหมอนข้าง', 'RUEAN MON KHANG INN'],
  ['บ้านตะเกียงสามดวง', 'BAAN TAKIANG SAM DUANG'],
  ['ชานมะพร้าวเอน', 'CHAN MAPHRAO EN ROOMS'],
  ['บ้านป้าสายหยุด', 'BAAN PA SAI YUT HOMESTAY'],
  ['สวนลั่นทมเก่า', 'SUAN LANTHOM KAO ROOMS'],
  ['เรือนกุ้งเต้น', 'RUEAN KUNG TEN GUESTHOUSE'],

  ['บ้านปลาดาวหลับ', 'BAAN PLA DAO LAP GUESTHOUSE'],
  ['เรือนลมบก', 'RUEAN LOM BOK ROOMS'],
  ['สวนมะม่วงสามต้น', 'SUAN MAMUANG SAM TON'],
  ['บ้านเรือใบเล็ก', 'BAAN RUEA BAI LEK INN'],
  ['ชานจิ้งจก', 'CHAN CHING CHOK ROOMS'],
  ['บ้านลุงเข่ง', 'BAAN LUNG KHENG HOMESTAY'],
  ['เรือนผักบุ้งทะเล', 'RUEAN PHAK BUNG THALE'],
  ['เปลสองหลัง', 'PLE SONG LANG BUNGALOWS'],
  ['บ้านหอยเสียบ', 'BAAN HOI SIAP GUESTHOUSE'],
  ['ระเบียงฝนซา', 'RABIANG FON SA ROOMS'],
  ['สวนตะไคร้หอม', 'SUAN TAKHRAI HOM INN'],
  ['เรือนกะลาลาย', 'RUEAN KALA LAI ROOMS'],

  ['บ้านน้ำตาลโตนด', 'BAAN NAM TAN TANOT INN'],
  ['เรือนคลื่นเบา', 'RUEAN KHLUEN BAO ROOMS'],
  ['สวนกล้วยน้อย', 'SUAN KLUAI NOI BUNGALOWS'],
  ['บ้านนกกินปลา', 'BAAN NOK KIN PLA GUESTHOUSE'],
  ['ชานเสื่อกก', 'CHAN SUEA KOK ROOMS'],
  ['บ้านพี่แก้วตา', 'BAAN PHI KAEO TA HOMESTAY'],
  ['เรือนหน้าต่างฟ้า', 'RUEAN NA TANG FA ROOMS'],
  ['ระเบียงหูกวาง', 'RABIANG HU KWANG INN'],
  ['บ้านปูเสฉวน', 'BAAN PU SECHUAN GUESTHOUSE'],
  ['สวนเฟื่องฟ้าแดง', 'SUAN FUEANG FA DAENG'],
  ['เรือนหวดข้าว', 'RUEAN HUAT KHAO ROOMS'],
  ['บ้านว่าวจุฬา', 'BAAN WAO CHULA INN'],

  ['บ้านทรายแป้ง', 'BAAN SAI PAENG GUESTHOUSE'],
  ['เรือนสองตุ่ม', 'RUEAN SONG TUM ROOMS'],
  ['สวนพริกไทย', 'SUAN PHRIK THAI BUNGALOWS'],
  ['บ้านหมึกแดดเดียว', 'BAAN MUEK DAET DIAO INN'],
  ['ชานแมวส้ม', 'CHAN MAEO SOM ROOMS'],
  ['บ้านน้าหวาน', 'BAAN NA WAN HOMESTAY'],
  ['เรือนใบจาก', 'RUEAN BAI CHAK GUESTHOUSE'],
  ['ระเบียงร่มไม้', 'RABIANG ROM MAI ROOMS'],
  ['บ้านกระดิ่งลม', 'BAAN KRADING LOM INN'],
  ['สวนชมพู่', 'SUAN CHOMPHU ROOMS'],
  ['เรือนอวนเก่า', 'RUEAN UAN KAO GUESTHOUSE'],
  ['บ้านไข่เค็ม', 'BAAN KHAI KHEM ROOMS'],
];
// ... and the bars on the sand, by the same rule
export const BARS = [
  ['บาร์ปูเมา', 'POO MAO BAR'],
  ['ลมเอื่อยบาร์', 'LOM UEAI BAR'],
  ['บาร์มะพร้าวหล่น', 'MAPHRAO LON BAR'],
  ['บาร์เท้าเปล่า', 'THAO PLAO BAREFOOT BAR'],
  ['บาร์ปลาหมึกยิ้ม', 'PLA MUEK YIM BAR'],
  ['หาดหลังบ้านบาร์', 'HAT LANG BAAN BAR'],
  ['บาร์น้าหมู', 'NA MOO BEACH BAR'],
  ['บาร์ตะวันช้า', 'TAWAN CHA SUNSET BAR'],
  ['บาร์เรือรั่ว', 'RUEA RUA BAR'],
  ['บาร์หอยขม', 'HOI KHOM BAR'],
  ['บาร์ทรายในรองเท้า', 'SAI NAI RONG THAO'],
  ['เลข้างบาร์', 'LAY KHANG BAR'],

  ['บาร์จั๊กจั่นทะเล', 'CHAKKACHAN LAY BAR'],
  ['บาร์ฟองคลื่น', 'FONG KHLUEN BAR'],
  ['บาร์เต่าไม่รีบ', 'TAO MAI RIP BAR'],
  ['บาร์ใบตาลแห้ง', 'BAI TAN HAENG BAR'],
  ['บาร์พี่หนวด', 'PHI NUAT BEACH BAR'],
  ['บาร์สับปะรดเอียง', 'SAPPAROT IANG BAR'],
  ['บาร์ดาวตกน้ำ', 'DAO TOK NAM BAR'],
  ['บาร์ผ้าขาวม้า', 'PHA KHAO MA BAR'],
  ['บาร์นกเงือกนอน', 'NOK NGUEAK NON BAR'],
  ['บาร์น้ำขึ้น', 'NAM KHUEN BAR'],
  ['บาร์สมอเก่า', 'SAMO KAO BAR'],
  ['บาร์มะนาวสองลูก', 'MANAO SONG LUK BAR'],

  ['บาร์กุ้งแดด', 'KUNG DAET BAR'],
  ['บาร์เปลขาด', 'PLE KHAT HAMMOCK BAR'],
  ['บาร์หิ่งห้อย', 'HING HOI BAR'],
  ['บาร์ลุงเคี้ยง', 'LUNG KHIANG BAR'],
  ['บาร์ปลาการ์ตูน', 'PLA KATUN BAR'],
  ['บาร์คลื่นลูกที่เจ็ด', 'SEVENTH WAVE BAR'],
  ['บาร์ใต้ต้นสน', 'TAI TON SON BAR'],
  ['บาร์น้ำแข็งละลาย', 'NAM KHAENG LALAI'],
  ['บาร์แมวเล', 'MAEO LAY BAR'],
  ['บาร์จันทร์เสี้ยว', 'CHAN SIAO MOON BAR'],
  ['บาร์เกลือกับพริก', 'KLUEA KAP PHRIK BAR'],
  ['บาร์ไม้ลอย', 'MAI LOI DRIFTWOOD BAR'],

  ['บาร์ม้าน้ำ', 'MA NAM BAR'],
  ['บาร์สองเกลอ', 'SONG KLOE BAR'],
  ['บาร์ลืมนาฬิกา', 'LUEM NALIKA BAR'],
  ['บาร์ป้าติ๋ว', 'PA TIO BEACH BAR'],
  ['บาร์หางกระเบน', 'HANG KRABEN BAR'],
  ['บาร์มะม่วงหาว', 'MAMUANG HAO BAR'],
  ['บาร์ฝนเดือนห้า', 'FON DUEAN HA BAR'],
  ['บาร์ตะเกียงเรือ', 'TAKIANG RUEA BAR'],
  ['บาร์กะลาสีหลับ', 'KALASI LAP BAR'],
  ['บาร์ไก่ข้างหาด', 'KAI KHANG HAT BAR'],
  ['บาร์สายรุ้งเก่า', 'SAI RUNG KAO BAR'],
  ['บาร์นอนก่อน', 'NON KON BAR'],
];
// ... and what stands over the way in of a public building, by the numbers of S2 in rules.js: the first of three for the one at the street
export const CALLED = [
  ['โรงเรียน', 'SCHOOL'],
  ['อาคารเรียน 2', 'CLASSROOMS 2'],
  ['อาคารเรียน 3', 'CLASSROOMS 3'],
  ['โรงพยาบาล', 'HOSPITAL'],
  ['ผู้ป่วยนอก', 'OUT-PATIENTS'],
  ['ผู้ป่วยใน', 'WARDS'],
  ['ศูนย์ราชการ', 'GOVERNMENT OFFICES'],
  ['อาคารอำนวยการ', 'ADMINISTRATION'],
  ['หอประชุม', 'ASSEMBLY HALL'],
  ['อาคาร 1', 'BUILDING 1'],
  ['อาคาร 2', 'BUILDING 2'],
  ['อาคาร 3', 'BUILDING 3'],
];
export const BOARDS = [['#1d5a6b', '#fff'], ['#5a2f1a', '#f6dca0'], ['#24573a', '#f4f0d8'], ['#f1e7d0', '#8a2a1c'], ['#23406e', '#ffe9b0'], ['#f6c945', '#4a2410'], ['#e9f0ee', '#17616b']]; // prettier-ignore
/** houses: [{ x, z, s, street }] of one cell in metres, street: how far it is to one; dozen: 0 to 3 -> the number of a name for each, or -1. The blocks
 *  of a resort share one reception: whoever stands back from the street has none if there is one within COMPOUND. Nor has a house for which no name is left.
 *  alone: bars share nothing, there it is 0 */
export function christen(houses, dozen = 0, alone = COMPOUND) {
  const has = [],
    out = houses.map(() => -1);
  for (const i of houses.map((_, i) => i).sort((p, q) => houses[p].street - houses[q].street)) {
    const h = houses[i],
      far = Array(DOZEN).fill(1e9);
    let next = 1e9;
    for (const o of has) {
      const d = Math.hypot(o.x - h.x, o.z - h.z);
      far[o.n] = Math.min(far[o.n], d);
      next = Math.min(next, d);
    }
    if (next < (h.street < STREET ? Math.min(14, alone) : alone)) continue;
    const from = Math.floor(h.s * 1e5) % DOZEN;
    for (let k = 0; k < DOZEN; k++) {
      const n = (from + k) % DOZEN;
      if (far[n] <= NEXT) continue;
      has.push({ x: h.x, z: h.z, n });
      out[i] = n + DOZEN * dozen;
      break;
    }
  }
  return out;
}
/** which dozen the cell round this place takes */
export const dozenOf = (E, N, S = 1250) => (Math.floor(E / S) & 1) + 2 * (Math.floor(N / S) & 1);
