// What people are called: nearly everybody in Thailand goes by a short name given at home. [Thai, English]
const read = (s) => s.trim().split(/\s*,\s*/).map((q) => q.split('=')); // prettier-ignore
export const MEN = read(`ต้น=Ton, เอก=Ek, หนุ่ม=Num, บอย=Boy, โต้ง=Tong, เก่ง=Keng, ชัย=Chai, ป้อม=Pom, อ๊อด=Ott, ตั้ม=Tam, นัท=Nat, บาส=Bas,
  แบงค์=Bank, กอล์ฟ=Golf, เจ=Jay, ปอนด์=Pond, โอ๊ต=Oat, สมชาย=Somchai, วิชัย=Wichai, ประเสริฐ=Prasert, สมศักดิ์=Somsak, อ้วน=Uan, ดำ=Dam, เล็ก=Lek,
  ใหญ่=Yai, หมู=Moo, ตี๋=Tee, เบิร์ด=Bird, แม็ก=Mac, ก้อง=Kong, ทศ=Thot, ชาติ=Chat`);
export const WOMEN =
  read(`นก=Nok, แอน=Ann, หญิง=Ying, ปุ๊ก=Puk, ฝน=Fon, ฟ้า=Fah, ดาว=Dao, น้ำ=Nam, แนน=Nan, เมย์=May, ส้ม=Som, อ้อย=Oy, จิ๊บ=Jib,
  กุ้ง=Kung, ปลา=Pla, แก้ว=Kaew, มะลิ=Mali, สมใจ=Somjai, บุญมี=Bunmee, แดง=Daeng, ต่าย=Tai, พลอย=Ploy, ใบเตย=Baitoey, มุก=Muk, นุ่น=Noon,
  ขวัญ=Khwan, อร=On, เปิ้ล=Apple, แตงโม=Taengmo, จอย=Joy, ไหม=Mai, นิด=Nit`);
export const VISITORS = { m: read(`ทอม=Tom, ลูคัส=Lucas, มาร์โก=Marco, เคนจิ=Kenji, เลียม=Liam, อาร์ยัน=Aryan, โอเล=Ole, มิโล=Milo`), f: read(`เอ็มมา=Emma, โซเฟีย=Sofia, ยูกิ=Yuki, แอนนา=Anna, ลีนา=Lena, คลาร่า=Clara, มินจี=Minji, ปรียา=Priya`) }; // prettier-ignore
const TITLE = { m: ['ลุง', 'Uncle'], f: ['ป้า', 'Aunt'] };
export function nameOf(seed, sex, age, role) {
  const L = role === 'tourist' ? VISITORS[sex] : sex === 'f' ? WOMEN : MEN,
    [th, en] = L[Math.floor(seed * 7919) % L.length];
  if (role === 'monk') return ['หลวงพี่' + th, `Venerable ${en}`];
  if (age === 'old' && role !== 'tourist') return [TITLE[sex][0] + th, `${TITLE[sex][1]} ${en}`];
  if (age === 'child') return ['น้อง' + th, `Nong ${en}`];
  return role === 'tourist' ? [th, en] : ['คุณ' + th, en];
}
