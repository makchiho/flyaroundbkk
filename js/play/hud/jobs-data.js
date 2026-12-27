// What there is to do, as data: who wants to go somewhere, what has to be brought hot, which roads are worth driving against the clock,
// which pictures a postcard shows, what one should have eaten. The engine is jobs.js. Lines are [English, Thai].
// {to} is the name of the place they want to go to.

// ---- passengers ----
// who, hours they are about (from, to), what they say when they get in
export const RIDERS = [
  { id: 'nurse', who: ['A nurse after the night shift', 'พยาบาลเพิ่งออกเวรดึก'], hours: [6, 10], in: ['{to}, please. I worked all night.', 'ไป{to}ค่ะ เพิ่งออกเวรดึกมา'] },
  { id: 'aunt', who: ['A lady with four bags from the market', 'คุณป้ากับถุงจากตลาดสี่ใบ'], hours: [5, 13], in: ['{to}. Drive gently, I have eggs.', 'ไป{to}จ้ะ ขับเบาๆ นะ มีไข่'], care: true },
  { id: 'student', who: ['A student who is late', 'นักศึกษาที่กำลังจะสาย'], hours: [7, 17], in: ['{to}! Fast, I am late for my exam.', 'ไป{to}! เร็วหน่อยครับ สอบสายแล้ว'], haste: true },
  { id: 'packers', who: ['Two travellers with large rucksacks', 'นักท่องเที่ยวกับเป้ใบยักษ์'], hours: [8, 23], in: ['Hello! {to}? Is it far? It looks far.', 'สวัสดีครับ {to} ไกลไหมครับ ในแผนที่ดูไกลมาก'] },
  { id: 'grandpa', who: ['A grandfather in his best shirt', 'คุณตาใส่เสื้อตัวเก่ง'], hours: [7, 20], in: ['{to}, son. No hurry. I met my wife there.', 'ไป{to}นะลูก ไม่ต้องรีบ ตาเจอยายที่นั่น'], care: true },
  { id: 'chef', who: ['A cook with a whole sea bass', 'แม่ครัวกับปลากะพงทั้งตัว'], hours: [9, 19], in: ['{to}. Quickly, the fish must stay fresh.', 'ไป{to} เร็วหน่อย เดี๋ยวปลาไม่สด'], haste: true },
  { id: 'bride', who: ['A bridesmaid with a cake on her knees', 'เพื่อนเจ้าสาวอุ้มเค้กไว้บนตัก'], hours: [7, 18], in: ['{to}. Drive gently, this is the wedding cake.', 'ไป{to}ค่ะ ขับเบาๆ นะคะ นี่เค้กแต่งงาน'], care: true },
  { id: 'boss', who: ['A man talking on two telephones', 'ผู้ชายคุยโทรศัพท์สองเครื่อง'], hours: [8, 21], in: ['{to}. Quickly, I have a meeting.', 'ไป{to} เร็วหน่อย มีประชุม'], haste: true },
  { id: 'singer', who: ['A singer in sequins', 'นักร้องลูกทุ่งชุดเลื่อม'], hours: [17, 3], in: ['{to}! Fast, my show starts soon.', 'ไป{to}! เร็วหน่อยค่ะ ใกล้ถึงคิวขึ้นเวทีแล้ว'], haste: true },
  { id: 'boys', who: ['Three boys with one football', 'เด็กสามคนกับบอลหนึ่งลูก'], hours: [14, 20], in: ['{to}, please! We have forty baht and a mango.', 'ไป{to}ครับ! มีสี่สิบบาทกับมะม่วงหนึ่งลูก'] },
  { id: 'gardener', who: ['A gardener with a small tree', 'คนสวนกับต้นไม้หนึ่งต้น'], hours: [6, 17], in: ['{to}. Drive gently, please, for the tree.', 'ไป{to}ครับ ขับเบาๆ นะ เดี๋ยวต้นไม้หัก'], care: true },
  { id: 'coder', who: ['Somebody who has not slept since Thursday', 'คนที่ยังไม่ได้นอนตั้งแต่วันพฤหัส'], hours: [22, 8], in: ['{to}. I need to sleep.', 'ไป{to} อยากนอนเต็มที'] },
  { id: 'auntie-gold', who: ['A lady on the way to the gold shop', 'คุณนายกำลังไปร้านทอง'], hours: [9, 17], in: ['{to}. Quickly, the price is going up.', 'ไป{to}ค่ะ เร็วหน่อย ทองกำลังขึ้น'], haste: true },
  { id: 'cat', who: ['A girl with a cat in a basket', 'เด็กผู้หญิงกับแมวในตะกร้า'], hours: [8, 20], in: ['{to}, please. He does not like corners. Or horns.', 'ไป{to}ค่ะ น้องไม่ชอบโค้ง ไม่ชอบแตรด้วย'], care: true },
  { id: 'watchman', who: ['A night watchman', 'ลุงยาม'], hours: [17, 23], in: ['{to}. I start at seven and I have never been late.', 'ไป{to} เข้ากะทุ่มนึง ไม่เคยสายเลยสักวัน'] },
  { id: 'painter', who: ['A sign painter with a wet sign', 'ช่างเขียนป้ายกับป้ายที่สียังไม่แห้ง'], hours: [8, 18], in: ['{to}. Drive gently, the paint is wet.', 'ไป{to}ครับ ขับเบาๆ นะ สียังไม่แห้ง'], care: true },
]; // prettier-ignore
export const REMARKS = {
  bump: [
    ['Ow! Watch the road, please.', 'โอ๊ย! ดูทางหน่อย'],
    ['That hurt!', 'เจ็บนะ!'],
    ['Please brake earlier!', 'เบรกให้เร็วกว่านี้หน่อย!'],
    ['You hit something!', 'ชนแล้ว!'],
    ['Next time I will walk.', 'คราวหน้าเดินดีกว่า'],
  ],
  fast: [
    ['Slower, please!', 'ช้าหน่อย!'],
    ['Too fast!', 'เร็วไปแล้ว!'],
    ['This is fun!', 'สนุกจัง!'],
  ],
  slow: [
    ['Can we go faster?', 'เร็วกว่านี้ได้ไหม'],
    ['Why have we stopped?', 'จอดทำไม'],
  ],
  rain: [
    ['What heavy rain.', 'ฝนตกหนักจัง'],
    ['Careful, the road is wet.', 'ระวังนะ ถนนลื่น'],
  ],
  night: [
    ['The city is nice at night.', 'เมืองตอนกลางคืนสวยดี'],
    ['Do you know where one can still get noodles?', 'แถวนี้ยังมีก๋วยเตี๋ยวเปิดอยู่ไหม'],
  ],
  half: [
    ['I know this street.', 'ถนนนี้คุ้นๆ'],
    ['My uncle drove one of these for thirty years.', 'ลุงผมก็ขับแบบนี้มาสามสิบปี'],
    ['Just follow the line.', 'ไปตามเส้นทางได้เลย'],
    ['Have you eaten yet?', 'กินข้าวหรือยัง'],
  ],
  good: [
    ['Great drive! Keep the change.', 'ขับดีมาก! ไม่ต้องทอน'],
    ['You drive very well. Here is a tip.', 'ขับเก่งมาก นี่ทิป'],
    ['That was fast. Thank you!', 'เร็วจัง ขอบคุณนะ'],
  ],
  fair: [
    ['Here we are. Thank you.', 'ถึงแล้ว ขอบคุณนะ'],
    ['Thank you. Drive safely.', 'ขอบคุณค่ะ ขับรถดี ๆ นะ'],
  ],
  poor: [
    ['That was a rough ride.', 'ขับน่ากลัวมาก'],
    ['My back hurts now.', 'ปวดหลังไปหมดแล้ว'],
  ],
};

// ---- things to bring ----
// soft: how much a bump spoils it (0 not at all, 1 everything); hot: seconds a kilometre it may take
/* prettier-ignore */
export const FOOD = [
  { id: 'boat', dish: ['Boat noodles, five bowls', 'ก๋วยเตี๋ยวเรือห้าชาม'], soft: 0.7, note: ['Soup. Mind the bumps.', 'มีน้ำซุป ระวังหลุม'] },
  { id: 'somtam', dish: ['Papaya salad, very hot', 'ส้มตำเผ็ดมาก'], soft: 0.1, note: ['Easy to carry.', 'ถือไปง่าย ไม่หก'] },
  { id: 'khaomankai', dish: ['Chicken rice for an office', 'ข้าวมันไก่ทั้งออฟฟิศ'], soft: 0.2, note: ['Twelve boxes for twelve people.', 'สิบสองกล่อง สำหรับสิบสองคน'] },
  { id: 'coffee', dish: ['Iced coffee, four cups', 'กาแฟเย็นสี่แก้ว'], soft: 0.8, note: ['It spills easily. Drive gently.', 'หกง่าย ขับเบาๆ นะ'] },
  { id: 'cake', dish: ['A birthday cake', 'เค้กวันเกิด'], soft: 1, note: ['It says “Happy birthday, Lek”. It should still say so when you arrive.', 'หน้าเค้กเขียนว่า “สุขสันต์วันเกิดเล็ก” ถึงแล้วต้องยังอ่านออก'] },
  { id: 'mango', dish: ['Mango with sticky rice', 'ข้าวเหนียวมะม่วง'], soft: 0.3, note: ['The coconut milk is in the small bag.', 'น้ำกะทิอยู่ถุงเล็ก'] },
  { id: 'durian', dish: ['A ripe durian', 'ทุเรียนสุกงอม'], soft: 0.1, note: ['Hurry, it smells strong.', 'รีบหน่อย กลิ่นแรง'], haste: true },
  { id: 'jok', dish: ['Rice porridge for a sick friend', 'โจ๊กให้เพื่อนที่ไม่สบาย'], soft: 0.6, note: ['With an egg, and a get well card.', 'ใส่ไข่ พร้อมการ์ดหายไว ๆ'] },
  { id: 'roti', dish: ['Banana roti', 'โรตีกล้วย'], soft: 0.2, note: ['Hurry, it must arrive hot.', 'รีบหน่อย ต้องส่งตอนร้อนๆ'], haste: true },
  { id: 'satay', dish: ['Forty sticks of pork satay', 'หมูสะเต๊ะสี่สิบไม้'], soft: 0.3, note: ['The sauce is the important part.', 'น้ำจิ้มสำคัญที่สุด'] },
  { id: 'orchid', dish: ['An orchid in a pot', 'กล้วยไม้หนึ่งกระถาง'], soft: 0.8, note: ['Drive gently, it breaks easily.', 'ขับเบาๆ นะ หักง่าย'] },
  { id: 'icecream', dish: ['Coconut ice cream', 'ไอติมกะทิ'], soft: 0.2, note: ['Hurry, it melts.', 'รีบหน่อย เดี๋ยวละลาย'], haste: true },
];
export const BROUGHT = {
  good: [
    ['Still hot! Thank you.', 'ยังร้อนอยู่เลย ขอบคุณ'],
    ['Perfect. Thank you!', 'เยี่ยมเลย ขอบคุณ!'],
  ],
  fair: [
    ['Thank you! Have you eaten yourself?', 'ขอบคุณค่ะ แล้วกินข้าวหรือยัง'],
    ['It smells good. Thank you.', 'หอมจัง ขอบคุณ'],
  ],
  spilt: [
    ['Half of it has spilt.', 'หกไปครึ่งหนึ่งแล้ว'],
    ['Oh no, it is a mess.', 'แย่จัง เละหมดแล้ว'],
  ],
  late: [['Too late. We have already eaten.', 'ช้าไป กินข้าวกันแล้ว']],
};

// ---- against the clock ----
// The road runs through these points (longitude, latitude). gold, silver, bronze: shares of the time the directions reckon with
/* prettier-ignore */
export const TRIALS = [
  { id: 'old-town', title: ['Old Town Race', 'แข่งรอบเมืองเก่า'], about: ['Race past temples and the river.', 'แข่งผ่านวัดและแม่น้ำ'], by: 'car', via: [[100.5018, 13.7566], [100.4938, 13.7588], [100.4915, 13.7461], [100.4995, 13.7420], [100.5061, 13.7510], [100.5018, 13.7566]] },
  { id: 'yaowarat', title: ['Chinatown Race', 'แข่งที่เยาวราช'], about: ['Race through Chinatown.', 'แข่งผ่านย่านคนจีน'], by: 'car', via: [[100.5136, 13.7380], [100.5085, 13.7405], [100.5052, 13.7520]] },
  { id: 'doi-suthep', title: ['Temple Mountain Race', 'แข่งขึ้นดอยสุเทพ'], about: ['Race up the mountain to the temple.', 'แข่งขึ้นเขาไปถึงวัด'], by: 'car', via: [[98.9446, 18.8076], [98.9235, 18.8037]] },
  { id: 'samoeng', title: ['Samoeng Mountain Race', 'แข่งบนเขาสะเมิง'], about: ['A mountain road with many bends.', 'ถนนเขา โค้งเยอะ'], by: 'car', via: [[98.8930, 18.9150], [98.7340, 18.8480]] },
  { id: 'pai', title: ['Mountain Race to Pai', 'แข่งขึ้นเขาไปปาย'], about: ['A mountain road with 762 bends.', 'ถนนเขา 762 โค้ง'], by: 'car', via: [[98.9340, 19.0850], [98.4400, 19.3590]] },
  { id: 'mae-hong-son', title: ['Race from Pai to Mae Hong Son', 'แข่งจากปายไปแม่ฮ่องสอน'], about: ['A long mountain road.', 'ถนนเขาทางยาว'], by: 'car', via: [[98.4400, 19.3590], [97.9654, 19.3020]] },
  { id: 'inthanon', title: ['Highest Mountain Race', 'แข่งขึ้นดอยอินทนนท์'], about: ['Up the highest mountain in Thailand.', 'ขึ้นภูเขาที่สูงที่สุดในไทย'], by: 'car', via: [[98.6670, 18.4960], [98.4867, 18.5886]] },
  { id: 'nan-1148', title: ['Mountain Top Race, Nan', 'แข่งบนสันเขา น่าน'], about: ['A famous road along the mountain tops.', 'ถนนบนสันเขาที่มีชื่อเสียง'], by: 'car', via: [[100.7060, 19.2000], [100.4700, 19.3400]] },
  { id: 'khao-kho', title: ['Khao Kho Mountain Race', 'แข่งขึ้นเขาค้อ'], about: ['A steep road up into the clouds.', 'ถนนชันขึ้นไปในเมฆ'], by: 'car', via: [[101.2460, 16.7780], [101.0490, 16.7890]] },
  { id: 'khao-yai', title: ['National Park Race', 'แข่งผ่านเขาใหญ่'], about: ['Through the national park. Watch for elephants.', 'ผ่านอุทยาน ระวังช้าง'], by: 'car', via: [[101.3850, 14.5260], [101.3722, 14.4394]] },
  { id: 'noen-nangphaya', title: ['Sea Road Race', 'แข่งเลียบทะเล'], about: ['A road along the sea.', 'ถนนเลียบทะเล'], by: 'car', via: [[101.9036, 12.5290], [101.8811, 12.5912]] },
  { id: 'patong-hill', title: ['Patong Hill Race', 'แข่งข้ามเขาป่าตอง'], about: ['A steep road over the hill to the beach.', 'ถนนชันข้ามเขาไปหาด'], by: 'car', via: [[98.3400, 7.9080], [98.2990, 7.8960]] },
  { id: 'samui-ring', title: ['Ko Samui Island Race', 'แข่งรอบเกาะสมุย'], about: ['Fifty kilometres round the island.', 'รอบเกาะห้าสิบกิโลเมตร'], by: 'scooter', via: [[99.9350, 9.5350], [100.0630, 9.5310], [100.0480, 9.4630], [99.9500, 9.4300], [99.9350, 9.5350]] },
];

// ---- postcards ----
// of: a famous place (thailand.js); from: how far away (metres); high: metres above the ground of what is looked at; look: compass bearing the
// camera points to, give or take 40 degrees; hours: when the light is right
/* prettier-ignore */
export const CARDS = [
  { of: 'wat-arun', from: [150, 700], high: 35, look: 255, hours: [17, 19.2], text: ['The Temple of Dawn, at dusk, from the other bank.', 'วัดอรุณยามพลบค่ำ จากอีกฝั่งแม่น้ำ'] },
  { of: 'grand-palace', from: [120, 700], high: 25, hours: [6.5, 18.5], text: ['White walls and golden roofs.', 'กำแพงขาวกับหลังคาทอง'] },
  { of: 'golden-mount', from: [80, 900], high: 50, text: ['A golden tower on a green hill.', 'เจดีย์ทองบนเขาเขียว'] },
  { of: 'yaowarat', from: [0, 500], high: 8, hours: [18.5, 4], text: ['Chinatown at night.', 'เยาวราชตอนกลางคืน'] },
  { of: 'lumphini', from: [60, 900], high: 6, text: ['The lake with the towers behind it.', 'บึงน้ำกับตึกสูงข้างหลัง'] },
  { of: 'chaiwatthanaram', from: [80, 600], high: 20, hours: [16.5, 19], text: ['Ayutthaya, the last light on the brick.', 'อยุธยา แสงสุดท้ายบนอิฐ'] },
  { of: 'wat-mahathat', from: [3, 40], high: 1, text: ['The face among the roots. Kneel down for it.', 'พระพักตร์ในรากไม้ ย่อตัวลงถ่าย'] },
  { of: 'kwai', from: [40, 500], high: 8, text: ['The black bridge.', 'สะพานเหล็กสีดำ'] },
  { of: 'maeklong', from: [2, 120], high: 2, text: ['The market on the rails.', 'ตลาดบนรางรถไฟ'] },
  { of: 'doi-suthep', from: [15, 150], high: 18, text: ['Gold on the mountain.', 'ทองบนดอย'] },
  { of: 'tha-phae', from: [20, 200], high: 5, text: ['Tha Phae Gate and its pigeons.', 'ประตูท่าแพกับนกพิราบ'] },
  { of: 'white-temple', from: [40, 300], high: 14, text: ['The white temple and its mirror.', 'วัดขาวกับเงาในน้ำ'] },
  { of: 'phu-chi-fa', from: [30, 900], high: 0, hours: [5, 8], text: ['Sunrise above the sea of mist.', 'ตะวันขึ้นเหนือทะเลหมอก'] },
  { of: 'sukhothai', from: [30, 700], high: 14, text: ['Sukhothai in a lotus pond.', 'สุโขทัยในสระบัว'] },
  { of: 'phanom-rung', from: [40, 500], high: 12, text: ['The long stair to the volcano temple.', 'บันไดยาวสู่ปราสาทบนภูเขาไฟ'] },
  { of: 'hin-sam-wan', from: [60, 2500], high: 0, text: ['Three big rocks shaped like whales.', 'หินใหญ่สามก้อนรูปเหมือนวาฬ'] },
  { of: 'red-lotus', from: [0, 3000], high: 0, hours: [6, 10.5], text: ['A lake of red lotus.', 'ทะเลบัวแดง'] },
  { of: 'promthep', from: [0, 900], high: 10, look: 265, hours: [17, 19.2], text: ['Sunset at the southern cape.', 'ตะวันตกที่แหลมพรหมเทพ'] },
  { of: 'khao-phing-kan', from: [60, 900], high: 10, text: ['A tall thin rock in the sea.', 'หินสูงแหลมกลางทะเล'] },
  { of: 'maya-bay', from: [40, 900], high: 20, text: ['Maya Bay between its cliffs.', 'อ่าวมาหยาในอ้อมผา'] },
  { of: 'railay', from: [60, 1200], high: 40, text: ['Railay from the beach.', 'ไร่เลย์จากชายหาด'] },
  { of: 'nang-yuan', from: [60, 900], high: 5, text: ['Three islands and one beach.', 'สามเกาะหาดเดียว'] },
  { of: 'hua-hin', from: [15, 2500], high: 5, text: ['The little red station.', 'สถานีเล็กสีแดง'] },
  { of: 'thi-lo-su', from: [80, 900], high: 60, text: ['Thi Lo Su, the whole width of it.', 'ทีลอซูเต็มความกว้าง'] },
];

// ---- what one should have eaten ----
/* prettier-ignore */
export const DISHES = [
  ['pad-thai', 'Phat Thai', 'ผัดไทย'], ['som-tam', 'Som Tam', 'ส้มตำ'], ['boat-noodles', 'Boat noodles', 'ก๋วยเตี๋ยวเรือ'], ['khao-man-kai', 'Khao Man Kai', 'ข้าวมันไก่'],
  ['mu-ping', 'Mu Ping', 'หมูปิ้ง'], ['kai-yang', 'Kai Yang', 'ไก่ย่าง'], ['khao-niao-mamuang', 'Mango sticky rice', 'ข้าวเหนียวมะม่วง'], ['roti', 'Roti', 'โรตี'],
  ['khao-soi', 'Khao Soi', 'ข้าวซอย'], ['sai-ua', 'Sai Ua', 'ไส้อั่ว'], ['hoi-thot', 'Hoi Thot', 'หอยทอด'], ['jok', 'Jok', 'โจ๊ก'], ['patongko', 'Patongko', 'ปาท่องโก๋'],
  ['khanom-krok', 'Khanom Krok', 'ขนมครก'], ['khanom-bueang', 'Khanom Bueang', 'ขนมเบื้อง'], ['satay', 'Satay', 'สะเต๊ะ'], ['larb', 'Larb', 'ลาบ'], ['kluai-thot', 'Banana fritters', 'กล้วยทอด'],
  ['coconut-ice', 'Coconut ice cream', 'ไอติมกะทิ'], ['cha-yen', 'Thai iced tea', 'ชาเย็น'], ['oliang', 'Oliang', 'โอเลี้ยง'], ['khao-lam', 'Khao Lam', 'ข้าวหลาม'],
  ['kaeng-tai-pla', 'Kaeng Tai Pla', 'แกงไตปลา'], ['mu-krop', 'Crispy pork', 'หมูกรอบ'],
];
