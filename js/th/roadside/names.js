// Names of villages as the country makes them: water, wood or hill first, and then what is special about it.
import { hash } from './lines.js';
// prettier-ignore
const FIRST = { all: ['หนอง|Nong', 'ดอน|Don', 'ห้วย|Huai', 'ป่า|Pa', 'นา|Na', 'วัง|Wang', 'ท่า|Tha'], isan: ['โนน|Non', 'โคก|Khok', 'กุด|Kut'], north: ['สัน|San', 'แม่|Mae', 'ปาง|Pang'], south: ['บาง|Bang', 'ควน|Khuan', 'อ่าว|Ao'], centre: ['บาง|Bang', 'คลอง|Khlong', 'โพธิ์|Pho'] },
  LAST = ['บัว|Bua', 'ไผ่|Phai', 'แดง|Daeng', 'ยาว|Yao', 'ใหญ่|Yai', 'ทอง|Thong', 'แก้ว|Kaeo', 'มะม่วง|Mamuang', 'สวรรค์|Sawan', 'ขาม|Kham', 'ตาล|Tan', 'เสือ|Suea', 'ช้าง|Chang', 'หลวง|Luang', 'กลาง|Klang', 'น้ำใส|Nam Sai', 'ม่วง|Muang', 'เดื่อ|Duea', 'ข่า|Kha', 'จิก|Chik'];
// one name for each square of 2.6 km -> [Thai, English]
export function villageName(E, N, where) {
  const q = (v) => Math.floor(v / 2600),
    f = [...FIRST.all, ...(FIRST[where] || FIRST.centre), ...(FIRST[where] || [])],
    [a, b] = f[Math.floor(hash(q(E), q(N), 81) * f.length)].split('|'),
    [c, d] = LAST[Math.floor(hash(q(E), q(N), 82) * LAST.length)].split('|');
  return [`บ้าน${a}${c}`, `Ban ${b} ${d}`];
}
