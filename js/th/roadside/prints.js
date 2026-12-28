// The artwork of the first printed sheet: Thai traffic signs, menus, adverts, notices and price tags, each a small drawing with the pen of
// sheet.js, (p, w, h) => ... Every brand, shop, film and product here is made up.
const RED = '#c4161c',
  BLUE = '#12439b',
  YEL = '#f6bd16',
  INK = '#101214',
  WHITE = '#f7f7f4';
// ---- traffic signs, 128 x 128 ----
const ban = (f) => (p) => (p.fill(RED), p.disc(64, 64, 63, RED), p.disc(64, 64, 49, WHITE), f(p)),
  slash = (p, col = RED) => p.turned(64, 64, Math.PI / 4, () => p.fill(col, -56, -6, 112, 12)),
  must = (f) => (p) => (p.fill(BLUE), p.disc(64, 64, 59, null, WHITE, 4), f(p)),
  speed = (n) => ban((p) => p.text(n, 64, 70, 68, 78, { font: 700, fill: INK })),
  // the diamond stands on its corner: it is drawn upright inside a square turned by 45 degrees
  warn =
    (f, col = YEL) =>
    (p) => (p.fill(col), p.shape([[64, 5], [123, 64], [64, 123], [5, 64]], null, INK, 4), f(p)), // prettier-ignore
  bend = (d) => warn((p) => (p.path(d, INK, 11), p)),
  info =
    (f, col = '#1450ad') =>
    (p) => (p.fill(col), p.round(6, 6, 116, 116, 9, null, '#fff', 4), f(p));
const mirror = (f) => (p, w, h) => {
  p.c.translate(128, 0);
  p.c.scale(-1, 1);
  f(p, w, h);
};
const man = (p, x, y, s, col = INK) => {
  p.disc(x, y - 17 * s, 5.5 * s, col);
  p.path(`M${x} ${y - 11 * s} L${x - 1 * s} ${y + 4 * s} L${x - 9 * s} ${y + 19 * s} M${x - 1 * s} ${y + 4 * s} L${x + 7 * s} ${y + 10 * s} L${x + 9 * s} ${y + 20 * s} M${x} ${y - 8 * s} L${x + 9 * s} ${y + 1 * s} M${x} ${y - 8 * s} L${x - 9 * s} ${y + 2 * s}`, col, 6 * s, 'round'); // prettier-ignore
};
const elephant =
    'M27 84 L27 62 C27 46 40 40 58 41 L72 42 C74 34 86 31 94 37 C102 42 102 52 101 60 C100 70 103 80 108 84 C104 89 97 86 95 78 C94 72 92 68 88 66 L84 66 L84 90 L74 90 L73 74 L52 74 L51 90 L41 90 L40 72 L34 66 L32 84 Z',
  cow =
    'M28 88 L30 62 L26 56 L30 48 L78 48 L86 38 L84 32 L91 36 L99 34 L97 40 L104 50 L100 55 L90 54 L84 66 L84 90 L77 90 L75 70 L46 70 L42 90 L35 90 L36 70 Z',
  truck = 'M34 62 L70 62 L70 40 L34 40 Z M73 62 L73 46 L86 46 L94 56 L94 62 Z';
export const PLATES = [
  (p) => (ban(() => {})(p), p.disc(64, 64, 49, BLUE), slash(p), p.turned(64, 64, -Math.PI / 4, () => p.fill(RED, -52, -6, 104, 12))), // 0 no stopping
  speed(50),
  speed(80),
  speed(90),
  speed(30), // 4
  (p) => (p.fill(RED), p.round(20, 51, 88, 26, 2, WHITE)), // no entry
  (p) => (p.fill(RED), p.shape([[38, 3], [90, 3], [125, 38], [125, 90], [90, 125], [38, 125], [3, 90], [3, 38]], null, WHITE, 5), p.text('หยุด', 64, 68, 56, 108, { font: 700, fill: WHITE })), // stop
  (p) => (p.fill(RED), p.shape([[14, 14], [114, 14], [64, 102]], WHITE), p.text('ให้ทาง', 64, 34, 25, 74, { font: 700, fill: INK })), // give way
  ban((p) => (p.path('M50 96 L50 42 M78 96 L78 42', INK, 0), p.path('M42 92 L42 62 Q42 52 48 52 L52 52 Q58 52 58 62 L58 92 Z', INK, 6), p.path('M70 92 L70 62 Q70 52 76 52 L80 52 Q86 52 86 62 L86 92 Z', RED, 6), slash(p))), // 8 no overtaking
  ban((p) => (p.path('M46 94 L46 56 Q46 40 62 40 Q78 40 78 56 L78 74', INK, 10), p.shape([[66, 72], [90, 72], [78, 90]], INK), slash(p))), // no U-turn
  (p) => (ban(() => {})(p), p.disc(64, 64, 49, BLUE), slash(p)), // 10 no parking
  must((p) => p.arrow(60, 66, 74, (-3 * Math.PI) / 4 + Math.PI / 12)), // keep left
  must((p) => p.arrow(64, 64, 84, 0)),
  must((p) => p.arrow(64, 64, 84, -Math.PI / 2)),
  must((p) => (p.path('M44 64 A20 20 0 1 1 64 84', WHITE, 9), p.shape([[60, 72], [60, 97], [42, 84]], WHITE))), // roundabout
  ban((p) => (p.blob(truck, INK), p.disc(46, 65, 6, INK), p.disc(82, 65, 6, INK), slash(p))), // no lorries
  bend('M76 98 L76 66 Q76 52 62 48 L54 45'), // 16 bend left
  mirror(bend('M76 98 L76 66 Q76 52 62 48 L54 45')),
  bend('M72 102 L72 84 Q72 74 62 68 Q52 62 54 50 L62 28'), // 18 winding
  mirror(bend('M72 102 L72 84 Q72 74 62 68 Q52 62 54 50 L62 28')),
  bend('M78 98 L78 54 Q78 38 64 38 Q50 38 50 52 L50 70'), // 20 hairpin
  mirror(bend('M78 98 L78 54 Q78 38 64 38 Q50 38 50 52 L50 70')),
  warn((p) => (p.shape([[28, 60], [98, 92], [28, 92]], INK), p.turned(66, 60, 0.43, () => (p.c.scale(0.62, 0.62), p.c.translate(-64, -62), p.blob(truck, INK), p.disc(46, 65, 6, INK), p.disc(82, 65, 6, INK))))), // 22 down
  warn((p) => (p.shape([[30, 92], [100, 60], [100, 92]], INK), p.turned(60, 60, -0.43, () => (p.c.scale(0.62, 0.62), p.c.translate(-64, -62), p.blob(truck, INK), p.disc(46, 65, 6, INK), p.disc(82, 65, 6, INK))))),
  warn((p) => p.blob(elephant, INK)), // 24
  warn((p) => p.blob(cow, INK)),
  warn((p) => p.path('M64 30 L64 98 M34 64 L94 64', INK, 11)), // 26 crossroads
  warn((p) => p.path('M58 28 L58 100 M58 62 L92 62', INK, 11)),
  warn((p) => p.path('M70 28 L70 100 M70 62 L36 62', INK, 11)),
  warn((p) => (p.round(48, 28, 32, 72, 8, INK), p.disc(64, 42, 9, '#e0261c'), p.disc(64, 64, 9, '#ffb014'), p.disc(64, 86, 9, '#1fae4b'))), // 29 lights
  warn((p) => (man(p, 54, 62, 1.15), man(p, 78, 68, 0.85))), // 30 children
  warn((p) => (p.round(50, 32, 28, 22, 5, INK), p.path('M52 60 Q42 70 54 80 T52 100 M76 60 Q66 70 78 80 T76 100', INK, 5))), // slippery
  warn((p) => (p.shape([[34, 34], [66, 34], [94, 94], [34, 94]], INK), p.disc(82, 50, 7, INK), p.disc(94, 66, 6, INK), p.disc(76, 36, 5, INK))), // 32 falling stones
  warn((p) => (p.path('M44 28 L44 46 L52 56 L52 74 L44 84 L44 100 M84 28 L84 46 L76 56 L76 74 L84 84 L84 100', INK, 7))), // narrow bridge
  warn((p) => (p.path('M38 82 L90 82 M34 94 L94 94 M46 76 L42 100 M58 76 L56 100 M70 76 L72 100 M82 76 L86 100', INK, 5), p.round(44, 42, 40, 28, 4, INK), p.fill(YEL, 50, 47, 12, 9), p.fill(YEL, 66, 47, 12, 9))), // 34 rails
  warn((p) => p.blob('M24 82 L42 82 Q48 62 56 62 Q62 62 64 76 Q68 62 74 62 Q80 62 86 82 L104 82 L104 90 L24 90 Z', INK)), // bumps
  warn((p) => (p.path('M46 96 L46 56 Q46 38 62 38 Q78 38 78 56 L78 72', INK, 10), p.shape([[64, 70], [92, 70], [78, 90]], INK))), // 36 U-turn ahead
  warn((p) => (p.arrow(50, 62, 60, 0, INK), p.arrow(78, 66, 60, Math.PI, INK))),
  warn((p) => (man(p, 52, 62, 1.1), p.blob('M66 92 L96 92 Q90 72 80 74 Z', INK), p.path('M58 58 L80 84', INK, 5)), '#f27a1a'), // 38 works
  info((p) => (p.shape([[64, 16], [112, 106], [16, 106]], WHITE), man(p, 66, 72, 1.15)), BLUE), // zebra
  warn((p) => p.text('ช้าๆ', 64, 66, 46, 88, { font: 700, fill: INK })), // 40 slowly
  warn((p) => (p.text('โรงเรียน', 64, 58, 27, 88, { font: 700, fill: INK }), p.text('ลดความเร็ว', 64, 80, 18, 70, { fill: INK }))),
  warn((p) => (p.path('M64 100 L64 62 M64 62 L38 36 M64 62 L90 36', INK, 11))), // 42 fork
  warn((p) => p.text('เขตชุมชน', 64, 64, 26, 96, { font: 700, fill: INK })),
  info((p) => (p.text('รถประจำทาง', 64, 32, 24, 104, { fill: '#fff' }), p.round(26, 50, 76, 42, 7, '#fff'), [0, 1, 2, 3].forEach((i) => p.fill('#1450ad', 32 + i * 17, 57, 13, 14)), p.disc(44, 94, 8, '#fff'), p.disc(84, 94, 8, '#fff'))), // 44 bus
  info((p) => (p.path('M44 98 L44 52 Q44 28 64 28 Q84 28 84 52 L84 74', '#fff', 13), p.shape([[66, 70], [102, 70], [84, 96]], '#fff'))), // 45 U-turn
  info((p) => p.text('P', 64, 70, 100, 90, { font: 700, fill: '#fff' })),
  info((p) => p.text('H', 64, 70, 98, 90, { font: 700, fill: '#fff' })), // 47 hospital
  (p) => (p.fill(YEL), p.shape([[30, 10], [66, 10], [104, 64], [66, 118], [30, 118], [68, 64]], INK)), // 48 chevron
  (p) => (p.fill(YEL), p.shape([[98, 10], [62, 10], [24, 64], [62, 118], [98, 118], [60, 64]], INK)),
  (p) => (p.fill(WHITE), p.shape([[30, 10], [66, 10], [104, 64], [66, 118], [30, 118], [68, 64]], RED)), // 50
  info((p) => (p.round(34, 30, 38, 66, 5, '#fff'), p.fill('#1450ad', 41, 38, 24, 18), p.path('M72 50 L86 50 L86 84 Q86 92 92 90 L92 56 L84 40', '#fff', 5))), // 51 petrol
  info((p) => (p.path('M24 92 Q40 40 60 74 Q74 30 104 92', '#fff', 6), p.disc(88, 38, 9, '#fff')), '#7a4a1c'), // 52 viewpoint
  info((p) => (p.path('M44 26 L44 78 M58 26 L58 84 M72 26 L72 80 M86 26 L86 76', '#fff', 7), p.path('M26 92 Q38 84 50 92 T76 92 T104 92 M26 106 Q38 98 50 106 T76 106 T104 106', '#fff', 5)), '#7a4a1c'), // waterfall
  info((p) => (p.shape([[64, 20], [72, 44], [96, 62], [92, 70], [92, 104], [36, 104], [36, 70], [32, 62], [56, 44]], '#fff'), p.fill('#7a4a1c', 56, 78, 16, 26)), '#7a4a1c'), // 54 temple
  info((p) => (p.shape([[20, 92], [50, 40], [68, 70], [80, 54], [108, 92]], '#fff')), '#7a4a1c'), // mountain
  info((p) => (p.shape([[64, 16], [90, 60], [38, 60]], '#fff'), p.shape([[64, 40], [98, 88], [30, 88]], '#fff'), p.fill('#fff', 58, 88, 12, 20)), '#7a4a1c'), // 56 park
  info((p) => (p.text('กล้องวงจรปิด', 64, 40, 21, 106, { fill: '#fff' }), p.round(34, 62, 46, 24, 4, '#fff'), p.shape([[80, 68], [96, 60], [96, 88], [80, 80]], '#fff'))),
  (p) => (p.fill(WHITE), p.round(5, 5, 118, 118, 6, null, RED, 7), p.text('โค้งอันตราย', 64, 48, 27, 106, { font: 700, fill: RED }), p.text('ลดความเร็ว', 64, 84, 27, 106, { font: 700, fill: INK })), // 58
  (p) => (p.fill(WHITE), p.round(5, 5, 118, 118, 6, null, RED, 7), p.text('ทางลงเขา', 64, 46, 28, 106, { font: 700, fill: RED }), p.text('ใช้เกียร์ต่ำ', 64, 84, 28, 106, { font: 700, fill: INK })), // 59 low gear
  (p) => (p.fill('#1a8a4a'), p.round(5, 5, 118, 118, 6, null, '#fff', 4), p.text('ระวังช้างป่า', 64, 100, 22, 106, { fill: '#fff' }), p.turned(0, -16, 0, () => p.blob(elephant, '#fff'))), // 60
  info((p) => (p.text('ชิดซ้าย', 64, 34, 30, 104, { font: 700, fill: '#fff' }), p.disc(40, 88, 14, null, '#fff', 5), p.disc(88, 88, 14, null, '#fff', 5), p.path('M40 88 L58 66 L78 66 L88 88 M58 66 L52 58 M78 66 L82 54 L90 54', '#fff', 5))),
  (p) => (p.fill('#e9eae4'), p.round(4, 4, 120, 120, 4, null, '#1d8a3f', 6), p.text('ถังขยะ', 64, 40, 30, 104, { fill: '#1d8a3f' }), p.text('ช่วยกันรักษา', 64, 72, 20, 104, { fill: INK }), p.text('ความสะอาด', 64, 96, 20, 104, { fill: INK })),
  (p) => (p.fill('#fff'), p.round(4, 4, 120, 120, 6, null, BLUE, 5), p.text('จุดชม', 64, 40, 34, 100, { font: 700, fill: BLUE }), p.text('วิว', 64, 84, 46, 100, { font: 700, fill: BLUE })),
]; // prettier-ignore
// ---- menus and A-boards, 128 x 192 ----
const list =
  (bg, fg, head, rows, line = fg) =>
  (p, w, h) => {
    p.fill(bg)
      .round(5, 5, w - 10, h - 10, 5, null, line, 2)
      .text(head, w / 2, 26, 25, w - 20, { font: 700, fill: fg });
    rows.forEach(([a, b], i) => {
      const y = 56 + (i * (h - 72)) / Math.max(1, rows.length - 0.4);
      p.text(a, 13, y, 16, w - 54, { align: 'left', fill: fg, font: 500 }).text(b, w - 12, y, 18, 38, {
        align: 'right',
        fill: line,
        font: 700,
      });
    });
  };
const chalk = (a, b, d, bg = '#20231f', fg = '#f4efe0') => (p, w, h) => {
  p.fill('#6a4526').fill(bg, 7, 7, w - 14, h - 14);
  p.text(a, w / 2, 46, 32, 104, { font: 600, fill: fg }).text(b, w / 2, 100, 42, 104, { font: 700, fill: '#ffd85a' }).text(d, w / 2, 152, 19, 104, { font: 400, fill: fg });
}; // prettier-ignore
export const MENUS = [
  list('#fff', '#a3201a', 'ส้มตำ', [['ตำไทย', 50], ['ตำปูปลาร้า', 50], ['ตำข้าวโพด', 60], ['ไก่ย่าง', 80], ['ลาบหมู', 60], ['ข้าวเหนียว', 10]], '#1e6b35'),
  list('#fff7dc', '#7a2b0c', 'ก๋วยเตี๋ยว', [['เล็กน้ำตก', 50], ['บะหมี่แห้ง', 50], ['เย็นตาโฟ', 55], ['ต้มยำ', 55], ['พิเศษ', 60]], '#c0341a'),
  list('#1f3f8c', '#fff', 'เครื่องดื่ม', [['ชาเย็น', 25], ['กาแฟเย็น', 25], ['โอเลี้ยง', 20], ['น้ำแดงมะนาว', 25], ['โกโก้', 30], ['นมเย็น', 25]], '#ffe14d'),
  list('#ffe14d', '#8f1a10', 'อาหารตามสั่ง', [['กะเพราไข่ดาว', 55], ['ข้าวผัดหมู', 50], ['ผัดซีอิ๊ว', 50], ['คะน้าหมูกรอบ', 60], ['สุกี้', 55]], '#0d5c3a'),
  chalk('กาแฟสด', '45.-', 'เย็น ปั่น ร้อน'),
  chalk('นวดแผนไทย', '300.-', '1 HOUR', '#1f5b43', '#ffe9b0'),
  chalk('ข้าวมันไก่', '50.-', 'พิเศษ 60', '#7a1c12', '#fff'),
  chalk('OPEN', 'เปิด', '7.00 - 17.00', '#16324a', '#fff'),
  list('#e8f4e2', '#1b6d3a', 'ผลไม้วันนี้', [['มังคุด', 40], ['เงาะ', 35], ['ลองกอง', 45], ['ทุเรียน', 150], ['มะม่วง', 60]], '#c0341a'),
  (p, w, h) => (p.fill('#d40f2c').text('SALE', w / 2, 54, 46, 112, { font: 700, fill: '#fff' }).text('ลดทั้งร้าน', w / 2, 100, 27, 112, { fill: '#fff' }).text('50%', w / 2, 148, 50, 112, { font: 700, fill: '#ffe14d' })),
  (p, w, h) => (p.fill('#fff').text('เลขเด็ด', w / 2, 34, 32, 112, { font: 700, fill: '#c01a2a' }).text('งวดวันที่ 16', w / 2, 66, 19, 112, { fill: '#333' }).text('789', w / 2, 112, 62, 112, { font: 700, fill: '#1c8a3f' }).text('ขอให้โชคดี', w / 2, 162, 21, 112, { fill: '#c01a2a' })),
  (p, w, h) => (p.fill('#f7d11c').text('ปะยาง', w / 2, 44, 40, 112, { font: 700, fill: '#111' }).disc(w / 2, 104, 34, null, '#111', 13).text('24 ชม.', w / 2, 166, 30, 112, { font: 700, fill: '#c0141c' })),
  list('#fdf4df', '#5b2f17', 'โรตี', [['กล้วย', 40], ['ไข่', 35], ['นมน้ำตาล', 30], ['ช็อกโกแลต', 45]], '#e9437a'),
  (p, w, h) => (p.fill('#0f8a5f').text('น้ำแข็ง', w / 2, 60, 34, 112, { font: 700, fill: '#fff' }).text('ICE', w / 2, 118, 56, 112, { font: 700, fill: '#d6f6ff' })),
  (p, w, h) => (p.fill('#f07a12').text('วิน', w / 2, 50, 52, 112, { font: 700, fill: '#111' }), list('#f7f7f2', '#111', 'อัตราค่าโดยสาร', [['ตลาด', 15], ['วัด', 20], ['ถนนใหญ่', 25], ['สถานี', 40]], '#c0141c')(p, w, h)),
  (p, w, h) => (p.fill('#f7f7f4').round(8, 8, w - 16, h - 16, 4, null, '#12439b', 3).text('ประกาศ', w / 2, 34, 27, 104, { font: 700, fill: '#12439b' }), [0, 1, 2, 3, 4, 5, 6].forEach((i) => p.fill('#555', 20, 60 + i * 16, i === 6 ? 50 : 88 - ((i * 7) % 20), 4))),
]; // prettier-ignore
// ---- boards behind a beach, 128 x 192 ----
const offer = (bg, fg, top, big, low, mark = '#ffe14d') => (p, w, h) => {
  p.fill(bg).round(5, 5, w - 10, h - 10, 6, null, fg, 2);
  p.text(top, w / 2, 40, 27, 108, { font: 700, fill: fg }).text(big, w / 2, 96, 44, 108, { font: 700, fill: mark }).text(low, w / 2, 152, 20, 108, { font: 600, fill: fg });
}; // prettier-ignore
export const TOURS = [
  offer('#c4161c', '#fff', 'RENT BIKE', '250.-', 'เช่ามอเตอร์ไซค์'),
  offer('#1f5aa8', '#fff', 'LAUNDRY', '40.-', 'ซักรีด 1 KG'),
  offer('#0f7f8a', '#fff', 'ISLAND TOUR', '4 เกาะ', 'BOAT + LUNCH'),
  offer('#4b1f6e', '#ffe9b0', 'MASSAGE', '300.-', 'นวดไทย 1 HOUR'),
  offer('#f4efe0', '#174a7a', 'SEAFOOD', 'กุ้งเผา', 'BBQ TONIGHT', '#d8421c'),
  offer('#20231f', '#f4efe0', 'HAPPY HOUR', '2 = 1', '17.00 - 20.00'),
  offer('#fff', '#1b6d3a', 'ROOM', 'ว่าง', 'FAN / AIR / WIFI', '#c4161c'),
  offer('#ffe14d', '#12439b', 'SNORKEL', '100.-', 'หน้ากาก ห่วงยาง', '#c4161c'),
  offer('#fff7dc', '#7a2b0c', 'BREAKFAST', '120.-', 'กาแฟ ไข่ ขนมปัง', '#1b6d3a'),
  offer('#f07a12', '#111', 'TAXI', 'AIRPORT', 'รถตู้ รถรับจ้าง', '#fff'),
  offer('#1c7a3a', '#fff', 'COLD', 'มะพร้าว', 'COCONUT 50.-'),
  offer('#1a1030', '#ff8fd0', 'LIVE MUSIC', 'BAR', 'เปิด 18.00', '#fff'),
  offer('#06283a', '#7fe6ff', 'COCKTAILS', '2 for 1', 'ดนตรีสด', '#fff'),
  offer('#fff', '#c4161c', 'ที่ดิน', 'ขาย', 'ติดต่อเจ้าของ', '#c4161c'), // 13: land for sale
  offer('#ffe14d', '#111', 'ที่ดิน', 'ให้เช่า', 'ติดต่อเจ้าของ', '#c4161c'), // to let
]; // prettier-ignore
// ---- big advert boards, 512 x 256 ----
export const BILLS = [
  (p, w, h) => {
    p.fill(p.fade(0, 0, 0, h, '#8fd0f0', '#e8f6ea'));
    p.shape([[0, 190], [120, 96], [220, 170], [330, 80], [512, 196], [512, 256], [0, 256]], '#5d9b63').shape([[0, 226], [200, 186], [512, 216], [512, 256], [0, 256]], '#e8c84c'); // prettier-ignore
    p.round(318, 92, 150, 118, 10, '#fff')
      .round(330, 104, 126, 66, 6, '#2f8f5c')
      .disc(393, 137, 22, '#ffe14d')
      .text('5 กก.', 393, 190, 26, 120, { fill: '#2f8f5c' });
    p.text('ข้าวหอมทุ่งทอง', 160, 74, 50, 300, { font: 700, fill: '#1d5a34' }).text('หอมจากนา ถึงจานคุณ', 160, 122, 27, 290, { fill: '#25502f' }).text('GOLDEN FIELD RICE', 160, 228, 22, 280, { font: 500, fill: '#5b4310' }); // prettier-ignore
  },
  (p, w, h) => {
    p.fill(p.fade(0, 0, w, h, '#e4142c', '#8a0a1c'));
    for (let i = 0; i < 7; i++) p.disc(360 + ((i * 61) % 130), 40 + ((i * 83) % 190), 10 + (i % 3) * 6, 'rgba(255,255,255,.16)');
    p.round(388, 40, 62, 186, 18, '#7a1012').round(402, 14, 34, 40, 8, '#ffe14d').round(388, 104, 62, 60, 0, '#fff').text('ซ่า', 419, 136, 38, 58, { font: 700, fill: '#d4142c' }); // prettier-ignore
    p.text('ซ่าโซดา', 180, 92, 82, 330, { font: 700, fill: '#fff' }).text('สดชื่นทุกโค้ง ทุกกิโล', 180, 158, 32, 320, { fill: '#ffe9b0' }).text('RED LIME SODA', 180, 210, 24, 300, { font: 500, fill: '#fff' }); // prettier-ignore
  },
  (p, w, h) => {
    p.fill('#0f2f5a').shape([[0, 256], [0, 150], [512, 60], [512, 256]], '#f7c51e'); // prettier-ignore
    p.disc(400, 150, 72, '#17191c').disc(400, 150, 40, '#8b9398').disc(400, 150, 14, '#17191c');
    for (let i = 0; i < 18; i++) p.turned(400, 150, (i * Math.PI) / 9, () => p.fill('#2a2d31', -5, -72, 10, 12));
    p.text('ยางช้างศึก', 170, 62, 58, 310, { font: 700, fill: '#fff' }).text('เกาะทุกดอย ลุยทุกฝน', 170, 118, 30, 300, { fill: '#cfe2f7' }).text('4 เส้น 5,900.-', 150, 206, 46, 270, { font: 700, fill: '#0f2f5a' }); // prettier-ignore
  },
  (p, w, h) => {
    p.fill(p.fade(0, 0, 0, h, '#0b2a4a', '#1c6a8c', '#7fd0c8'));
    p.shape([[260, 256], [290, 90], [330, 60], [360, 110], [372, 256]], '#23493c').shape([[390, 256], [410, 130], [450, 104], [486, 150], [500, 256]], '#2f5f4c').fill('#58c4bd', 0, 206, 512, 50); // prettier-ignore
    p.shape(
      [
        [70, 214],
        [220, 214],
        [240, 196],
        [206, 204],
        [84, 204],
        [58, 192],
      ],
      '#7a4420',
    );
    p.text('เกาะฟ้าใส รีสอร์ท', 190, 62, 48, 340, { font: 700, fill: '#fff' }).text('ห้องริมทะเล เริ่ม 1,290.-', 190, 114, 28, 330, { fill: '#ffe9b0' }).text('45 กม. ข้างหน้า', 180, 160, 26, 320, { fill: '#fff' }); // prettier-ignore
  },
  (p, w, h) => {
    p.fill('#f4efe2').fill('#b3301c', 0, 0, 512, 60).text('ศูนย์วัสดุ ช่างใหญ่', 256, 31, 40, 480, { font: 700, fill: '#fff' });
    p.round(28, 90, 130, 86, 4, '#8d9296').text('ปูน 135.-', 93, 206, 30, 150, { font: 700, fill: '#b3301c' }).text('ช้างปูน', 93, 133, 30, 110, { font: 700, fill: '#fff' }); // prettier-ignore
    for (let i = 0; i < 4; i++) p.fill(['#3a6fb5', '#c0341a', '#2f8f5c', '#e0a21c'][i], 200 + i * 28, 96, 22, 80);
    p.text('สีทาบ้าน 399.-', 256, 206, 30, 170, { font: 700, fill: '#b3301c' }).path('M360 170 L480 170 M372 150 L468 150 M384 130 L456 130 M396 110 L444 110', '#8a5a34', 12).text('กระเบื้อง 12.-', 420, 206, 30, 150, { font: 700, fill: '#b3301c' }); // prettier-ignore
  },
  (p, w, h) => {
    p.fill(p.fade(0, 0, w, 0, '#5a1470', '#ff4fa0', '#ffb14f'));
    p.text('หมอลำ ซุปตาร์ภูไท', 256, 72, 60, 480, { font: 700, fill: '#fff' }).text('งานวัดประจำปี 9 วัน 9 คืน', 256, 136, 36, 470, { font: 600, fill: '#fff36a' }).text('ชิงช้าสวรรค์  หนังกลางแปลง  รำวง', 256, 184, 28, 470, { fill: '#fff' }); // prettier-ignore
    for (let i = 0; i < 26; i++) p.disc(12 + i * 19.6, 236, 6, i % 2 ? '#fff36a' : '#7ef2ff');
  },
  (p, w, h) => {
    p.fill('#eef6f1').fill('#0c7a5a', 0, 190, 512, 66);
    p.round(330, 26, 150, 150, 75, '#0c7a5a').text('รพ.', 405, 104, 70, 130, { font: 700, fill: '#fff' });
    p.text('ง่วงให้พัก', 170, 66, 66, 310, { font: 700, fill: '#0c5c44' }).text('จอดพัก 15 นาที ถึงบ้านทุกคน', 170, 136, 27, 310, { fill: '#0c5c44' }).text('ด้วยความห่วงใย จากคนริมทาง', 256, 224, 30, 480, { fill: '#fff' }); // prettier-ignore
  },
  (p, w, h) => {
    p.fill(p.fade(0, 0, 0, h, '#20140c', '#5a3218'));
    p.shape([[360, 70], [470, 70], [456, 214], [374, 214]], 'rgba(255,240,220,.92)').shape([[364, 104], [466, 104], [456, 210], [374, 210]], '#a85a24').round(352, 52, 126, 22, 8, '#fff'); // prettier-ignore
    p.text('บ้านกาแฟ ริมทาง', 172, 78, 50, 310, { font: 700, fill: '#fbe6c4' }).text('คั่วเองทุกเช้า', 172, 130, 32, 300, { fill: '#e9b46a' }).text('2 กม.  ในปั๊มนกแก้ว', 172, 196, 32, 300, { fill: '#fff' }); // prettier-ignore
  },
];
// ---- narrow banners and notices, 128 x 256 ----
const tall = (bg, f) => (p, w, h) => (p.fill(typeof bg === 'string' ? bg : p.fade(0, 0, 0, h, ...bg)), f(p, w, h));
export const POSTERS = [
  tall(['#ffcf3f', '#ff8a1f'], (p, w) => (p.ball(52, 150, 34, '#fff3a8', '#e77b0c'), p.ball(84, 164, 32, '#fff3a8', '#e2700a'), p.text('เทศกาล', w / 2, 34, 30, 116, { font: 700, fill: '#7a2508' }).text('ผลไม้', w / 2, 76, 44, 116, { font: 700, fill: '#7a2508' }).text('พ.ค. - มิ.ย.', w / 2, 226, 22, 116, { fill: '#7a2508' }))),
  tall(['#0c1f4a', '#0d5c8f'], (p, w) => (p.text('วิ่งชมเมือง', w / 2, 40, 28, 116, { font: 700, fill: '#fff' }).text('10K', w / 2, 120, 66, 116, { font: 700, fill: '#7be0ff' }).text('อาทิตย์นี้ ตี 5', w / 2, 190, 22, 116, { fill: '#fff' }).text('ฟรี!', w / 2, 228, 30, 116, { font: 700, fill: '#ffe14d' }))),
  tall(['#c2281c', '#7a0f12'], (p, w) => ([60, 128, 196].forEach((y) => p.disc(w / 2, y, 28, '#ffd34d').disc(w / 2, y, 20, '#e2502a')), p.text('ตรุษจีน', w / 2, 128, 25, 110, { font: 700, fill: '#fff' }))),
  tall(['#1b1033', '#5a1f6e', '#d8502a'], (p, w) => (p.disc(w / 2, 168, 32, '#ffd38a'), p.text('เรือเที่ยว', w / 2, 40, 27, 116, { fill: '#fff1d6' }).text('สุดท้าย', w / 2, 74, 32, 116, { font: 700, fill: '#fff1d6' }).text('THE LAST FERRY', w / 2, 232, 15, 116, { fill: '#fff1d6' }))),
  tall('#f7f7f4', (p, w) => (p.fill('#0c9cb8', 0, 0, 128, 60).text('บ้านเช่า', w / 2, 31, 32, 116, { font: 700, fill: '#fff' }).text('2 ห้องนอน', w / 2, 100, 22, 116, { fill: '#333' }).text('4,500.-', w / 2, 146, 32, 116, { font: 700, fill: '#c0141c' }).text('08 5550 0123', w / 2, 200, 18, 116, { fill: '#111' }))),
  tall('#ffe14d', (p, w) => (p.text('รับซื้อ', w / 2, 44, 34, 116, { font: 700, fill: '#111' }).text('ของเก่า', w / 2, 88, 34, 116, { font: 700, fill: '#c0141c' }).text('ขวด เหล็ก', w / 2, 142, 25, 116, { fill: '#111' }).text('กระดาษ', w / 2, 174, 25, 116, { fill: '#111' }).text('08 5550 0177', w / 2, 226, 18, 116, { font: 700, fill: '#111' }))),
  tall(['#e8f7ff', '#9fd6ea'], (p, w) => (p.text('ตลาดน้ำ', w / 2, 44, 34, 116, { font: 700, fill: '#0f4d78' }).shape([[12, 170], [116, 170], [104, 190], [26, 190]], '#7a4420'), p.ball(46, 160, 12, '#ffd36a', '#e2700a'), p.ball(66, 158, 13, '#ffef9a', '#d8b01c'), p.ball(86, 161, 11, '#ff9a8a', '#c0281c'), p.fill('#3f8fb0', 0, 192, 128, 64).text('เสาร์ - อาทิตย์', w / 2, 224, 20, 116, { fill: '#fff' }))),
  tall('#13563a', (p, w) => (p.text('ปลูกป่า', w / 2, 48, 34, 116, { font: 700, fill: '#fff' }), p.shape([[64, 80], [100, 140], [28, 140]], '#7fc45a').shape([[64, 110], [108, 176], [20, 176]], '#5fa844').fill('#6a4526', 57, 176, 14, 24), p.text('คนละต้น', w / 2, 226, 27, 116, { fill: '#ffe9b0' }))),
  tall(['#ff7ab8', '#7a3aa8'], (p, w) => (p.text('สงกรานต์', w / 2, 46, 30, 116, { font: 700, fill: '#fff' }), [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach((i) => p.disc(18 + ((i * 41) % 96), 90 + ((i * 57) % 110), 7 + (i % 3) * 4, 'rgba(200,240,255,.75)')), p.text('13-15 เม.ย.', w / 2, 228, 23, 116, { fill: '#fff' }))),
  tall('#f3ead2', (p, w) => (p.round(34, 96, 60, 110, 8, '#a85a24').round(28, 84, 72, 18, 5, '#fff'), p.text('ชาไทย', w / 2, 40, 36, 116, { font: 700, fill: '#5b2f17' }).text('แก้วละ 25', w / 2, 232, 22, 116, { fill: '#5b2f17' }))),
  tall('#12439b', (p, w) => (p.text('ชุมชน', w / 2, 48, 32, 116, { fill: '#fff' }).text('ปลอด', w / 2, 98, 40, 116, { font: 700, fill: '#ffe14d' }).text('ขยะ', w / 2, 146, 44, 116, { font: 700, fill: '#ffe14d' }).text('ช่วยกันนะ', w / 2, 210, 24, 116, { fill: '#fff' }))),
  tall(['#fff', '#dfeee4'], (p, w) => (p.disc(64, 96, 40, null, '#1c8a3f', 8), p.path('M46 96 L60 112 L86 80', '#1c8a3f', 9), p.text('สวมหมวก', w / 2, 170, 28, 116, { font: 700, fill: '#12439b' }).text('ทุกครั้ง', w / 2, 206, 28, 116, { font: 700, fill: '#c0141c' }))),
  tall('#ffd21c', (p, w) => p.disc(64, 128, 50, null, '#b3281c', 5).disc(64, 128, 12, '#b3281c') && [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => p.turned(64, 128, (i * Math.PI) / 4, () => p.fill('#b3281c', -2, 12, 4, 36)))), // 12: temple flag, wheel
  tall('#fff', (p) => (p.fill('#a5192b', 0, 0, 128, 256).fill('#f4f4f0', 21, 0, 86, 256).fill('#2d2a63', 42, 0, 44, 256))), // 13: the national colours, hung upright
  tall('#e9437a', (p, w) => [0, 1, 2, 3].forEach((i) => p.fill(['#e9437a', '#ffd21c', '#2f9fd6', '#38a852'][i], 0, i * 64, 128, 64))), // 14: fair bunting
  tall('#f07a12', (p, w) => (p.text('วิน', w / 2, 60, 60, 110, { font: 700, fill: '#111' }).text('12', w / 2, 158, 96, 110, { font: 700, fill: '#fff' }))),
]; // prettier-ignore
// ---- small labels, 128 x 48 ----
const tag =
  (t, bg = '#fff', fg = '#c0141c', px = 34) =>
  (p, w, h) =>
    p.fill(bg).text(t, w / 2, h / 2 + 2, px, w - 10, { font: 700, fill: fg });
export const TAGS = [
  tag('20.-'),
  tag('กก. 40.-'),
  tag('กก. 150', '#ffe14d'),
  tag('3 โล 100', '#ffe14d', '#0d5c2a'),
  tag('หวานมาก', '#fff', '#0d5c2a'),
  tag('10.-', '#ff5fa2', '#fff'),
  tag('ถุงละ 25'),
  tag('ชิม ฟรี', '#fff', '#12439b'),
  tag('95', '#f07a12', '#fff', 42), // 8: petrol
  tag('91', '#1c8a3f', '#fff', 42),
  tag('ดีเซล', '#12439b', '#fff'),
  tag('E20', '#7ac043', '#fff', 40),
  (p, w, h) => p.fill('#e9e8e0').round(2, 2, w - 4, h - 4, 4, null, '#222', 2).text('กข 4821', w / 2, 19, 25, w - 14, { font: 700, fill: '#111' }).text('เชียงใหม่', w / 2, 38, 13, w - 14, { fill: '#111' }), // 12: number plate
  (p, w, h) => p.fill('#e9e8e0').round(2, 2, w - 4, h - 4, 4, null, '#222', 2).text('บท 307', w / 2, 19, 25, w - 14, { font: 700, fill: '#111' }).text('ขอนแก่น', w / 2, 38, 13, w - 14, { fill: '#111' }),
  (p, w, h) => { p.fill('#f3dfe6'); p.fill('#d8a6bd', 0, 0, w, 9).fill('#c9d9ef', 0, 38, w, 10); p.text('482915', w / 2 + 10, 24, 25, 90, { font: 600, fill: '#8a1a3a' }).round(5, 13, 22, 22, 3, '#e9b46a'); }, // 14: lottery
  (p, w, h) => { p.fill('#e6ecd8'); p.fill('#a9c48e', 0, 0, w, 9).fill('#efd9b0', 0, 38, w, 10); p.text('037162', w / 2 + 10, 24, 25, 90, { font: 600, fill: '#2a5a3a' }).round(5, 13, 22, 22, 3, '#c97a9a'); },
  tag('เปิด', '#c0141c', '#fff'),
  tag('เงินสด', '#fff', '#111'),
  (p, w, h) => { p.fill('#fff'); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i * 7 + j * 13 + i * j) % 3) p.fill('#111', 6 + i * 4.2, 5 + j * 4.2, 4.2, 4.2); p.text('สแกนจ่าย', 86, 24, 19, 72, { fill: '#12439b' }); }, // 18: pay by phone
  (p, w, h) => { for (let i = 0; i < 16; i++) p.fill(i % 2 ? '#141516' : '#f2c21a', i * 8, 0, 8, h); }, // 19: hazard stripes
  tag('น้ำดื่ม', '#cfeeff', '#0f4d78'),
  tag('น้ำแข็ง', '#eef8ff', '#0f6ea8'),
  tag('หมายเลข 9', '#0d4a9c', '#fff', 26),
  tag('ระวัง ไฟฟ้า', '#ffd21c', '#111', 26), // 23
  tag('การไฟฟ้า 24', '#f4f4ee', '#111', 23),
  tag('โทร. 1669', '#fff', '#c0141c', 26),
  tag('ราคา 40', '#fff', '#111'),
  tag('NO. 07', '#f2c21a', '#111', 30),
  tag('PUSH', '#1f5aa8', '#fff', 30),
  tag('ซ่าโซดา', '#d4142c', '#fff', 30), // 29: the red bottle
  tag('โชคดี', '#c0141c', '#ffd21c', 32),
  tag('24 ชม.', '#0f8a5f', '#fff', 30),
]; // prettier-ignore

// number plates of motorbikes: letters, province, number, one under the other; a copy picks its own
export const NUMBERS = [
  ['1กข', 'เชียงใหม่', 482], ['กทน', 'ขอนแก่น', 71], ['2กม', 'นครราชสีมา', 3365], ['ขจต', 'ภูเก็ต', 908],
  ['1กบ', 'น่าน', 5512], ['คพล', 'สุรินทร์', 246], ['3กฉ', 'ชลบุรี', 7730], ['งธย', 'สงขลา', 19],
  ['1กญ', 'เชียงราย', 6048], ['กวร', 'อุบลราชธานี', 853], ['5กถ', 'กรุงเทพฯ', 2917], ['ขมก', 'กระบี่', 134],
  ['1กจ', 'ลำปาง', 4406], ['ฆตบ', 'พิษณุโลก', 667], ['2กร', 'เพชรบุรี', 8251], ['จนส', 'ตรัง', 590],
].map(([a, where, n]) => (p, w, h) =>
  p.fill('#f0efe8').round(2, 2, w - 4, h - 4, 4, null, '#222', 2).text(a, w / 2, 11, 15, w - 20, { font: 700, fill: '#111' }).text(where, w / 2, 23, 8, w - 20, { fill: '#111' }).text(String(n), w / 2, 36, 17, w - 14, { font: 700, fill: '#111' }),
); // prettier-ignore
