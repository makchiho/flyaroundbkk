// Everything players can call themselves and say to each other. Only the number of a word ever travels, never text, and everybody reads it in
// their own language. Append to these lists, never reorder them. No imports: the server reads it too.
//
// A name is one of each list and a number: Mango Express 27, รถด่วนมะม่วง 27. Any two must go together innocently in both languages.
export const FIRST = [
  ['Mango', 'มะม่วง'],
  ['Lotus', 'ดอกบัว'],
  ['Jasmine', 'มะลิ'],
  ['Orchid', 'กล้วยไม้'],
  ['Tamarind', 'มะขาม'],
  ['Mangosteen', 'มังคุด'],
  ['Rambutan', 'เงาะ'],
  ['Pomelo', 'ส้มโอ'],
  ['Longan', 'ลำไย'],
  ['Lychee', 'ลิ้นจี่'],
  ['Pandan', 'ใบเตย'],
  ['Lemongrass', 'ตะไคร้'],
  ['Ginger', 'ขิง'],
  ['Sticky Rice', 'ข้าวเหนียว'],
  ['Coconut', 'มะพร้าว'],
  ['Papaya', 'มะละกอ'],
  ['Pineapple', 'สับปะรด'],
  ['Starfruit', 'มะเฟือง'],
  ['Plumeria', 'ลั่นทม'],
  ['Bamboo', 'ไม้ไผ่'],
  ['Teak', 'ไม้สัก'],
  ['Golden', 'สีทอง'],
  ['Silver', 'สีเงิน'],
  ['Turquoise', 'สีฟ้าคราม'],
  ['Indigo', 'สีคราม'],
  ['Sunrise', 'อรุณรุ่ง'],
  ['Sunset', 'ตะวันตกดิน'],
  ['Monsoon', 'มรสุม'],
  ['Moonlight', 'แสงจันทร์'],
  ['Rainbow', 'สายรุ้ง'],
  ['Starlight', 'แสงดาว'],
  ['Sunny', 'แดดจ้า'],
  ['Breezy', 'ลมเย็น'],
  ['Coral', 'ปะการัง'],
  ['Pearl', 'ไข่มุก'],
  ['Emerald', 'สีมรกต'],
  ['Amber', 'สีอำพัน'],
  ['Firefly', 'หิ่งห้อย'],
  ['Hornbill', 'นกเงือก'],
  ['Kingfisher', 'นกกระเต็น'],
  ['Turtle', 'เต่าทะเล'],
  ['Butterfly', 'ผีเสื้อ'],
  ['Dolphin', 'โลมา'],
  ['Elephant', 'ช้างน้อย'],
  ['Silk', 'ผ้าไหม'],
  ['Night Market', 'ตลาดโต้รุ่ง'],
  ['Floating Market', 'ตลาดน้ำ'],
  ['Riverside', 'ริมน้ำ'],
  ['Mountain', 'ภูเขา'],
  ['Island', 'เกาะ'],
  ['Lagoon', 'ทะเลใน'],
  ['Waterfall', 'น้ำตก'],
  ['Cloud', 'ก้อนเมฆ'],
  ['Northern', 'เมืองเหนือ'],
  ['Southern', 'ปักษ์ใต้'],
  ['Happy', 'อารมณ์ดี'],
  ['Lucky', 'โชคดี'],
  ['Brave', 'ใจกล้า'],
  ['Gentle', 'ใจดี'],
  ['Swift', 'สายฟ้า'],
];
export const SECOND = [
  ['Express', 'รถด่วน'],
  ['Captain', 'กัปตัน'],
  ['Explorer', 'นักสำรวจ'],
  ['Navigator', 'ต้นหน'],
  ['Driver', 'โชเฟอร์'],
  ['Pilot', 'นักบิน'],
  ['Voyager', 'นักเดินทาง'],
  ['Skipper', 'นายท้าย'],
  ['Wanderer', 'คนพเนจร'],
  ['Racer', 'นักซิ่ง'],
  ['Tourist', 'นักท่องเที่ยว'],
  ['Scout', 'ลูกเสือ'],
  ['Guide', 'มัคคุเทศก์'],
  ['Ranger', 'ผู้พิทักษ์ป่า'],
  ['Painter', 'จิตรกร'],
  ['Dreamer', 'คนช่างฝัน'],
  ['Sailor', 'กะลาสี'],
  ['Runner', 'นักวิ่ง'],
  ['Cyclist', 'นักปั่น'],
  ['Drummer', 'มือกลอง'],
  ['Star', 'ดาว'],
  ['Comet', 'ดาวหาง'],
  ['Rocket', 'จรวด'],
  ['Wave', 'คลื่น'],
  ['Lantern', 'โคม'],
  ['Kite', 'ว่าว'],
  ['Tuk-Tuk', 'ตุ๊กตุ๊ก'],
  ['Long-tail', 'เรือหางยาว'],
  ['Songthaew', 'สองแถว'],
  ['Scooter', 'สกู๊ตเตอร์'],
  ['Balloon', 'บอลลูน'],
  ['Locomotive', 'รถไฟ'],
];
export const NUMBERS = 99; // 1 to 99
export const nameOf = ([a, b, n], lang = 'en') =>
  a < FIRST.length && b < SECOND.length
    ? lang === 'th'
      ? `${SECOND[b][1]}${FIRST[a][1]} ${n}`
      : `${FIRST[a][0]} ${SECOND[b][0]} ${n}`
    : lang === 'th'
      ? `นักเดินทาง ${n}`
      : `Traveller ${n}`;
export const anyName = (r = Math.random) => [
  Math.floor(r() * FIRST.length),
  Math.floor(r() * SECOND.length),
  1 + Math.floor(r() * NUMBERS),
];

// What can be said: [group, English, Thai]. Groups are the slices of the wheel.
export const GROUPS = { hello: ['Hello', 'ทักทาย'], go: ['Let’s go', 'ไปกัน'], ride: ['Ride', 'นั่งรถ'], reply: ['Reply', 'ตอบ'], look: ['Look', 'ดูสิ'], fun: ['Fun', 'สนุก'] }; // prettier-ignore
export const PHRASES = [
  ['hello', 'Hello!', 'สวัสดี!'],
  ['hello', 'Good morning!', 'อรุณสวัสดิ์!'],
  ['hello', 'Good evening!', 'สวัสดีตอนเย็น!'],
  ['hello', 'Nice to meet you', 'ยินดีที่ได้รู้จัก'],
  ['hello', 'See you later!', 'แล้วเจอกันใหม่!'],
  ['hello', 'Good night!', 'ราตรีสวัสดิ์!'],
  ['go', 'Follow me!', 'ตามมาเลย!'],
  ['go', 'Wait for me!', 'รอด้วย!'],
  ['go', 'Let’s go!', 'ไปกันเลย!'],
  ['go', 'Stop here, please', 'จอดตรงนี้หน่อย'],
  ['go', 'You lead the way', 'นำไปเลย'],
  ['go', 'Turn left', 'เลี้ยวซ้าย'],
  ['go', 'Turn right', 'เลี้ยวขวา'],
  ['go', 'Straight on', 'ตรงไป'],
  ['ride', 'Hop on!', 'ขึ้นมาเลย!'],
  ['ride', 'Can I ride with you?', 'ขอนั่งไปด้วยได้ไหม'],
  ['ride', 'Where to?', 'ไปไหนดี'],
  ['ride', 'Not so fast, please', 'ช้า ๆ หน่อยนะ'],
  ['ride', 'Faster!', 'เร็วอีก!'],
  ['ride', 'Thanks for the ride!', 'ขอบคุณที่ไปส่งนะ!'],
  ['reply', 'Yes!', 'ได้เลย!'],
  ['reply', 'No, thanks', 'ไม่เป็นไร ขอบคุณ'],
  ['reply', 'Thank you!', 'ขอบคุณ!'],
  ['reply', 'You’re welcome', 'ด้วยความยินดี'],
  ['reply', 'Sorry!', 'ขอโทษที!'],
  ['reply', 'Never mind', 'ไม่เป็นไร'],
  ['reply', 'One moment', 'แป๊บนึงนะ'],
  ['look', 'Look over there!', 'ดูทางนั้นสิ!'],
  ['look', 'How beautiful!', 'สวยจัง!'],
  ['look', 'Photo together?', 'ถ่ายรูปด้วยกันไหม'],
  ['look', 'It’s going to rain', 'ฝนจะตกแล้ว'],
  ['look', 'I’m hungry', 'หิวแล้ว'],
  ['fun', 'Race you!', 'มาแข่งกัน!'],
  ['fun', 'Again!', 'เอาอีก!'],
  ['fun', 'Well done!', 'เก่งมาก!'],
  ['fun', 'That was close!', 'เกือบไปแล้ว!'],
  ['fun', 'Ha ha!', '555!'],
  ['fun', 'Dance with me!', 'มาเต้นกัน!'],
];
// Movements of the body to choose from; the first is none. The words are the ones of hero.ACTS.
export const ACTS = ['', 'wave', 'wai', 'dance', 'cheer', 'photo', 'point', 'phone', 'eat', 'drink', 'sitfloor', 'stretch', 'pick', 'push', 'open', 'land', 'roll', 'knock', 'up', 'scratch', 'wipe', 'climb']; // prettier-ignore
// name, English, Thai, seconds if not three
export const GESTURES = [
  ['wave', 'Wave', 'โบกมือ'],
  ['wai', 'Wai', 'ไหว้'],
  ['dance', 'Dance', 'รำวง', 12],
  ['cheer', 'Cheer', 'เฮ!'],
  ['photo', 'Take a photo', 'ถ่ายรูป'],
  ['point', 'Point', 'ชี้'],
  ['sitfloor', 'Sit down', 'นั่งพัก', 30],
  ['stretch', 'Stretch', 'บิดขี้เกียจ'],
];

// Codes of rooms: eight characters without vowels, so that they spell nothing, and without the ones that are mistaken for others
const LETTERS = '2346789BCDFGHJKMNPQRTVWXYZ',
  RUDE = /F[CKQ]{1,2}|CNT|SH?T|DCK|KKK|NGR|NGG|PSS|BTCH|WTF|KYS|RPD?|HTLR|NZ|69|88|1488|DMN|KVY|HRR/;
export const cleanCode = (s) => {
  const c = String(s).toUpperCase().replace(/[\s-]/g, '');
  return c.length === 8 && [...c].every((x) => LETTERS.includes(x)) && !RUDE.test(c) ? c : null;
};
export function newCode() {
  for (;;) {
    const b = crypto.getRandomValues(new Uint8Array(32));
    let c = '';
    for (const x of b) if (x < 234 && c.length < 8) c += LETTERS[x % 26]; // 234 = 9 * 26: every letter as likely as the next
    if (cleanCode(c)) return c;
  }
}
export const showCode = (c) => c.slice(0, 4) + '-' + c.slice(4);
