// What there is to do, as data: who wants to go somewhere, what has to be brought hot, which roads are worth driving against the clock,
// which pictures a postcard shows, what one should have eaten. The engine is jobs.js. Lines are [English, Thai].
// {to} is the name of the place they want to go to.

// ---- passengers ----
// who, hours they are about (from, to), what they say when they get in
export const RIDERS = [
  { id: 'nurse', who: ['A nurse after the night shift', 'พยาบาลเพิ่งออกเวรดึก'], hours: [6, 10], in: ['{to}, please. If I fall asleep, that is a compliment.', 'ไป{to}ค่ะ ถ้าหลับไปแปลว่าขับดีนะคะ'] },
  { id: 'aunt', who: ['A lady with four bags from the market', 'คุณป้ากับถุงจากตลาดสี่ใบ'], hours: [5, 13], in: ['{to}. Mind the eggs.', 'ไป{to}จ้ะ ระวังไข่ป้าด้วยนะ'], care: true },
  { id: 'student', who: ['A student who is late', 'นักศึกษาที่กำลังจะสาย'], hours: [7, 17], in: ['{to}! My exam began four minutes ago.', '{to}ครับพี่! สอบเริ่มไปสี่นาทีแล้ว'], haste: true },
  { id: 'packers', who: ['Two travellers with large rucksacks', 'นักท่องเที่ยวกับเป้ใบยักษ์'], hours: [8, 23], in: ['Hello! {to}? Is it far? It looks far.', 'สวัสดีครับ {to} ไกลไหมครับ ในแผนที่ดูไกลมาก'] },
  { id: 'grandpa', who: ['A grandfather in his best shirt', 'คุณตาใส่เสื้อตัวเก่ง'], hours: [7, 20], in: ['{to}, son. No hurry. I met my wife there.', 'ไป{to}นะลูก ไม่ต้องรีบ ตาเจอยายที่นั่น'], care: true },
  { id: 'chef', who: ['A cook with a whole sea bass', 'แม่ครัวกับปลากะพงทั้งตัว'], hours: [9, 19], in: ['{to}. The fish is fresh now. In an hour it is not.', 'ไป{to} ปลายังสดอยู่ แต่อีกชั่วโมงไม่แน่'], haste: true },
  { id: 'bride', who: ['A bridesmaid with a cake on her knees', 'เพื่อนเจ้าสาวอุ้มเค้กไว้บนตัก'], hours: [7, 18], in: ['{to}. Drive as if this were your own wedding.', 'ไป{to}ค่ะ ขับเหมือนเป็นงานแต่งพี่เองเลยนะ'], care: true },
  { id: 'boss', who: ['A man talking on two telephones', 'ผู้ชายคุยโทรศัพท์สองเครื่อง'], hours: [8, 21], in: ['{to}. Yes. No, not you. {to}.', 'ไป{to} ครับ… ไม่ใช่ครับ ผมคุยกับคนขับ ไป{to}'], haste: true },
  { id: 'singer', who: ['A singer in sequins', 'นักร้องลูกทุ่งชุดเลื่อม'], hours: [17, 3], in: ['{to}! I am on after the comedian, and he is not funny.', '{to}จ้า! คิวต่อจากตลก แล้วตลกก็ไม่ค่อยตลก'], haste: true },
  { id: 'boys', who: ['Three boys with one football', 'เด็กสามคนกับบอลหนึ่งลูก'], hours: [14, 20], in: ['{to}, please! We have forty baht and a mango.', 'ไป{to}ครับ! มีสี่สิบบาทกับมะม่วงหนึ่งลูก'] },
  { id: 'gardener', who: ['A gardener with a small tree', 'คนสวนกับต้นไม้หนึ่งต้น'], hours: [6, 17], in: ['{to}. The tree gets the window seat.', 'ไป{to}ครับ ให้ต้นไม้นั่งริมหน้าต่างนะ'], care: true },
  { id: 'coder', who: ['Somebody who has not slept since Thursday', 'คนที่ยังไม่ได้นอนตั้งแต่วันพฤหัส'], hours: [22, 8], in: ['{to}. Is it still Thursday?', 'ไป{to}ครับ วันนี้ยังวันพฤหัสอยู่ไหม'] },
  { id: 'auntie-gold', who: ['A lady on the way to the gold shop', 'คุณนายกำลังไปร้านทอง'], hours: [9, 17], in: ['{to}. Quickly, the price is going up.', 'ไป{to}ค่ะ เร็วหน่อย ทองกำลังขึ้น'], haste: true },
  { id: 'cat', who: ['A girl with a cat in a basket', 'เด็กผู้หญิงกับแมวในตะกร้า'], hours: [8, 20], in: ['{to}, please. He does not like corners. Or horns.', 'ไป{to}ค่ะ น้องไม่ชอบโค้ง ไม่ชอบแตรด้วย'], care: true },
  { id: 'watchman', who: ['A night watchman', 'ลุงยาม'], hours: [17, 23], in: ['{to}. I start at seven and I have never been late.', 'ไป{to} เข้ากะทุ่มนึง ไม่เคยสายเลยสักวัน'] },
  { id: 'painter', who: ['A sign painter with a wet sign', 'ช่างเขียนป้ายกับป้ายที่สียังไม่แห้ง'], hours: [8, 18], in: ['{to}. Please do not touch the letter N.', 'ไป{to}ครับ อย่าโดนตัว น.หนู นะ ยังไม่แห้ง'], care: true },
]; // prettier-ignore
export const REMARKS = {
  bump: [
    ['Ow. Was that a hole, or the end of the road?', 'โอ๊ย หลุมหรืออะไรน่ะ'],
    ['My teeth were straighter this morning.', 'เมื่อเช้าฟันยังเรียงสวยกว่านี้'],
    ['We have brakes, I hope?', 'รถมีเบรกใช่ไหม'],
    ['That one was parked. It could not have come from the left.', 'คันนั้นเขาจอดอยู่นะ'],
    ['I shall walk next time.', 'คราวหน้าเดินดีกว่า'],
  ],
  fast: [
    ['Slowly, please. I should like to arrive with both shoes.', 'ช้า ๆ หน่อย อยากถึงแบบรองเท้าครบสองข้าง'],
    ['Is somebody chasing us?', 'มีใครไล่ตามเรามาเหรอ'],
    ['Oh, this is fun. Do not tell my mother.', 'สนุกจัง อย่าบอกแม่นะ'],
  ],
  slow: [
    ['A dog has just overtaken us.', 'หมาแซงเราไปเมื่อกี้'],
    ['Lovely view of this one shop.', 'ร้านนี้สวยดีนะ ดูมาห้านาทีแล้ว'],
  ],
  rain: [
    ['It rains like at my cousin’s wedding.', 'ตกหนักเหมือนวันแต่งงานลูกพี่ลูกน้องเลย'],
    ['At least the street is getting a wash.', 'ดีเหมือนกัน ถนนได้อาบน้ำ'],
  ],
  night: [
    ['The city is kinder at night.', 'กลางคืนเมืองใจดีกว่าตอนกลางวัน'],
    ['Do you know where one can still get noodles?', 'แถวนี้ยังมีก๋วยเตี๋ยวเปิดอยู่ไหม'],
  ],
  half: [
    ['There used to be a cinema here.', 'ตรงนี้เมื่อก่อนเป็นโรงหนัง'],
    ['My uncle drove one of these for thirty years.', 'ลุงผมก็ขับแบบนี้มาสามสิบปี'],
    ['Left here? No, no. You know best.', 'เลี้ยวซ้ายตรงนี้หรือเปล่า ไม่ ๆ แล้วแต่คนขับเลย'],
    ['Have you eaten yet?', 'กินข้าวหรือยัง'],
  ],
  good: [
    ['Smoother than the Skytrain. Keep the change.', 'นิ่มกว่ารถไฟฟ้าอีก ไม่ต้องทอน'],
    ['You are an artist. This is for a coffee.', 'ฝีมือจริง ๆ เอาไว้กินกาแฟนะ'],
    ['Already? I had just got comfortable.', 'ถึงแล้วเหรอ เพิ่งจะนั่งสบาย'],
  ],
  fair: [
    ['Here we are. Thank you.', 'ถึงแล้ว ขอบคุณนะ'],
    ['Thank you. Drive safely.', 'ขอบคุณค่ะ ขับรถดี ๆ นะ'],
  ],
  poor: [
    ['Solid ground! I never loved it so much.', 'พื้นดิน! ไม่เคยรักพื้นดินขนาดนี้มาก่อน'],
    ['I shall remember this. So will my back.', 'จะจำไว้ หลังก็คงจำด้วย'],
  ],
};

// ---- things to bring ----
// soft: how much a bump spoils it (0 not at all, 1 everything); hot: seconds a kilometre it may take
/* prettier-ignore */
export const FOOD = [
  { id: 'boat', dish: ['Boat noodles, five bowls', 'ก๋วยเตี๋ยวเรือห้าชาม'], soft: 0.7, note: ['Soup. Mind the bumps.', 'มีน้ำซุป ระวังหลุม'] },
  { id: 'somtam', dish: ['Papaya salad, very hot', 'ส้มตำเผ็ดมาก'], soft: 0.1, note: ['It travels well. The customer asked for eleven chillies.', 'ทนมือ ลูกค้าสั่งพริกสิบเอ็ดเม็ด'] },
  { id: 'khaomankai', dish: ['Chicken rice for an office', 'ข้าวมันไก่ทั้งออฟฟิศ'], soft: 0.2, note: ['Twelve boxes. Twelve hungry people.', 'สิบสองกล่อง คนหิวสิบสองคน'] },
  { id: 'coffee', dish: ['Iced coffee, four cups', 'กาแฟเย็นสี่แก้ว'], soft: 0.8, note: ['The lids are only decoration.', 'ฝาปิดแค่พอเป็นพิธี'] },
  { id: 'cake', dish: ['A birthday cake', 'เค้กวันเกิด'], soft: 1, note: ['It says “Happy birthday, Lek”. It should still say so when you arrive.', 'หน้าเค้กเขียนว่า “สุขสันต์วันเกิดเล็ก” ถึงแล้วต้องยังอ่านออก'] },
  { id: 'mango', dish: ['Mango with sticky rice', 'ข้าวเหนียวมะม่วง'], soft: 0.3, note: ['The coconut milk is in the small bag.', 'น้ำกะทิอยู่ถุงเล็ก'] },
  { id: 'durian', dish: ['A ripe durian', 'ทุเรียนสุกงอม'], soft: 0.1, note: ['Hurry. For everybody’s sake.', 'รีบหน่อย เพื่อทุกคน'], haste: true },
  { id: 'jok', dish: ['Rice porridge for a sick friend', 'โจ๊กให้เพื่อนที่ไม่สบาย'], soft: 0.6, note: ['With an egg, and a get well card.', 'ใส่ไข่ พร้อมการ์ดหายไว ๆ'] },
  { id: 'roti', dish: ['Banana roti', 'โรตีกล้วย'], soft: 0.2, note: ['Only good while it crackles.', 'ต้องกินตอนยังกรอบ'], haste: true },
  { id: 'satay', dish: ['Forty sticks of pork satay', 'หมูสะเต๊ะสี่สิบไม้'], soft: 0.3, note: ['The sauce is the important part.', 'น้ำจิ้มสำคัญที่สุด'] },
  { id: 'orchid', dish: ['An orchid in a pot', 'กล้วยไม้หนึ่งกระถาง'], soft: 0.8, note: ['An apology, by the look of the card.', 'ดูจากการ์ดแล้วน่าจะเป็นการง้อ'] },
  { id: 'icecream', dish: ['Coconut ice cream', 'ไอติมกะทิ'], soft: 0.2, note: ['It is thirty-five degrees.', 'วันนี้สามสิบห้าองศา'], haste: true },
];
export const BROUGHT = {
  good: [
    ['Still steaming! You must have flown.', 'ยังร้อนอยู่เลย บินมาเหรอ'],
    ['Perfect. The whole street will order from you.', 'เป๊ะมาก เดี๋ยวบอกให้ทั้งซอยสั่ง'],
  ],
  fair: [
    ['Thank you! Have you eaten yourself?', 'ขอบคุณค่ะ แล้วกินข้าวหรือยัง'],
    ['It smells right. Thank you.', 'หอมเลย ขอบคุณครับ'],
  ],
  spilt: [
    ['Interesting. It used to be in the bowl, yes?', 'อืม เดิมมันอยู่ในชามใช่ไหม'],
    ['We shall eat it with a spoon, then.', 'งั้นใช้ช้อนตักเอาแล้วกัน'],
  ],
  late: [['We have had supper in the meantime. The dog says thank you.', 'เรากินอย่างอื่นไปแล้ว หมาฝากขอบคุณ']],
};

// ---- against the clock ----
// The road runs through these points (longitude, latitude). gold, silver, bronze: shares of the time the directions reckon with
/* prettier-ignore */
export const TRIALS = [
  { id: 'old-town', title: ['Round the old town', 'รอบเกาะรัตนโกสินทร์'], about: ['Temples left, temples right, and the river.', 'ซ้ายวัด ขวาวัด แล้วก็แม่น้ำ'], by: 'car', via: [[100.5018, 13.7566], [100.4938, 13.7588], [100.4915, 13.7461], [100.4995, 13.7420], [100.5061, 13.7510], [100.5018, 13.7566]] },
  { id: 'yaowarat', title: ['Yaowarat to the Golden Mount', 'เยาวราชถึงภูเขาทอง'], about: ['Two kilometres of neon.', 'สองกิโลเมตรแห่งป้ายไฟ'], by: 'car', via: [[100.5136, 13.7380], [100.5085, 13.7405], [100.5052, 13.7520]] },
  { id: 'doi-suthep', title: ['Doi Suthep', 'ขึ้นดอยสุเทพ'], about: ['From the foot of the mountain to the naga stairs.', 'จากตีนดอยถึงบันไดนาค'], by: 'car', via: [[98.9446, 18.8076], [98.9235, 18.8037]] },
  { id: 'samoeng', title: ['The Samoeng road', 'ทางขึ้นสะเมิง'], about: ['Every corner has a view and no railing.', 'ทุกโค้งมีวิว ไม่มีราวกั้น'], by: 'car', via: [[98.8930, 18.9150], [98.7340, 18.8480]] },
  { id: 'pai', title: ['Mae Malai to Pai', 'แม่มาลัยถึงปาย'], about: ['762 bends. Nobody has ever counted them twice.', '762 โค้ง ไม่มีใครนับรอบสอง'], by: 'car', via: [[98.9340, 19.0850], [98.4400, 19.3590]] },
  { id: 'mae-hong-son', title: ['Pai to Mae Hong Son', 'ปายถึงแม่ฮ่องสอน'], about: ['The other half of the famous loop.', 'อีกครึ่งของเส้นทางพันโค้ง'], by: 'car', via: [[98.4400, 19.3590], [97.9654, 19.3020]] },
  { id: 'inthanon', title: ['Up Doi Inthanon', 'ขึ้นดอยอินทนนท์'], about: ['Take a jacket.', 'อย่าลืมเสื้อกันหนาว'], by: 'car', via: [[98.6670, 18.4960], [98.4867, 18.5886]] },
  { id: 'nan-1148', title: ['Road 1148', 'ทางหลวง 1148'], about: ['The ridge road that motorcyclists dream of.', 'ถนนสันเขาในฝันของนักบิด'], by: 'car', via: [[100.7060, 19.2000], [100.4700, 19.3400]] },
  { id: 'khao-kho', title: ['Lom Sak to Khao Kho', 'หล่มสักถึงเขาค้อ'], about: ['Up into the cloud and through it.', 'ขึ้นไปหาเมฆแล้วทะลุไป'], by: 'car', via: [[101.2460, 16.7780], [101.0490, 16.7890]] },
  { id: 'khao-yai', title: ['Across Khao Yai', 'ข้ามเขาใหญ่'], about: ['Animals have the right of way.', 'สัตว์ป่าไปก่อนเสมอ'], by: 'car', via: [[101.3850, 14.5260], [101.3722, 14.4394]] },
  { id: 'noen-nangphaya', title: ['The coast at Khung Wiman', 'เลียบทะเลคุ้งวิมาน'], about: ['The road by the sea everybody photographs.', 'ถนนเลียบทะเลที่ใครก็ถ่ายรูป'], by: 'car', via: [[101.9036, 12.5290], [101.8811, 12.5912]] },
  { id: 'patong-hill', title: ['Over Patong hill', 'ข้ามเขาป่าตอง'], about: ['Steep on both sides, tuk-tuks in the middle.', 'ชันสองฝั่ง ตุ๊กตุ๊กอยู่กลาง'], by: 'car', via: [[98.3400, 7.9080], [98.2990, 7.8960]] },
  { id: 'samui-ring', title: ['Round Ko Samui', 'รอบเกาะสมุย'], about: ['Fifty kilometres, and you are back.', 'ห้าสิบกิโลเมตรแล้วก็กลับมาที่เดิม'], by: 'scooter', via: [[99.9350, 9.5350], [100.0630, 9.5310], [100.0480, 9.4630], [99.9500, 9.4300], [99.9350, 9.5350]] },
];

// ---- postcards ----
// of: a famous place (thailand.js); from: how far away (metres); high: metres above the ground of what is looked at; look: compass bearing the
// camera points to, give or take 40 degrees; hours: when the light is right
/* prettier-ignore */
export const CARDS = [
  { of: 'wat-arun', from: [150, 700], high: 35, look: 255, hours: [17, 19.2], text: ['The Temple of Dawn, at dusk, from the other bank.', 'วัดอรุณยามพลบค่ำ จากอีกฝั่งแม่น้ำ'] },
  { of: 'grand-palace', from: [120, 700], high: 25, hours: [6.5, 18.5], text: ['White walls and golden roofs.', 'กำแพงขาวกับหลังคาทอง'] },
  { of: 'golden-mount', from: [80, 900], high: 50, text: ['A golden chedi on a green hill.', 'เจดีย์ทองบนเนินเขียว'] },
  { of: 'yaowarat', from: [0, 500], high: 8, hours: [18.5, 4], text: ['Neon over Yaowarat.', 'ป้ายไฟเยาวราช'] },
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
  { of: 'hin-sam-wan', from: [60, 2500], high: 0, text: ['Three whales in the forest.', 'วาฬสามตัวในป่า'] },
  { of: 'red-lotus', from: [0, 3000], high: 0, hours: [6, 10.5], text: ['A lake of red lotus.', 'ทะเลบัวแดง'] },
  { of: 'promthep', from: [0, 900], high: 10, look: 265, hours: [17, 19.2], text: ['Sunset at the southern cape.', 'ตะวันตกที่แหลมพรหมเทพ'] },
  { of: 'khao-phing-kan', from: [60, 900], high: 10, text: ['The nail in the sea.', 'ตะปูกลางทะเล'] },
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
