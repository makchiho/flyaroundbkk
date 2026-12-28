// The people of the story. name: ['ไทย', 'English']; age; voice: how they talk, for whoever writes them another line; look: in plain
// words and colours, translated for the close-up body (js/play/hero) and the people in the street (js/th/folk) by bodies.js; ride: what they
// are seen in; days: [[from, to, place, what they are doing], ...] by the hour in Thailand (js/play/online/clock.js), so that friends who play
// together find them in the same place; hum: what they say when one just comes by; side: the colour of their name in the dialogue box.
const L = (body, age, tall, o) => ({ body, age, tall, ...o });
export const CAST = {
  // ---- the lost property room ----
  jaem: {
    name: ['ป้าแจ่ม', 'Pa Jaem'],
    age: 71,
    about: ['เฝ้าห้องของหายมาสามสิบแปดปี ไม่เคยไปไหนเลย', 'Has kept the lost property room for 38 years. Has never been anywhere.'],
    voice: 'Dry, exact, never raises it. Kind in the second half of the sentence. Writes everything down.',
    look: L('woman', 71, 1.52, { skin: 'b68b6c', hair: ['bun', '9a9691'], top: ['blouse', 'e9e4d6'], low: ['skirt', '3a4660'], shoes: ['flats', '2a2624'], wear: ['glasses', 'cardigan:7c8f86', 'keys'] }), // prettier-ignore
    side: 'f2c879',
    days: [
      [5.5, 10, 'hlp-counter', 'write'],
      [10, 10.5, 'hlp-front', 'cup'], // iced black coffee at ten, on the minute
      [10.5, 21, 'hlp-counter', 'write'],
      [21, 5.5, 'hlp-counter', 'doze'],
    ],
    hum: [
      ['อย่าวางแก้วบนสมุด', 'Do not put that glass on the ledger.'],
      ['พัดลมตัวนี้หันซ้ายอย่างเดียว อย่าไปบังคับมัน', 'That fan only turns left. Do not force it.'],
      ['ของหายไม่ได้หนีเรา มันแค่รอ', 'Lost things don’t run from us. They wait.'],
    ],
  },
  tok: {
    name: ['ตกขบวน', 'Tok'],
    age: 9,
    animal: 'dog',
    about: ['หมาสีน้ำตาล หมายเลข ๔,๔๑๒ ชื่อแปลว่าตกรถไฟ', 'A brown dog, item 4,412. His full name means Missed-the-Train.'],
    voice: 'A dog.',
    look: { fur: ['a9713f', '92602f', 'd9b68a', '2b2019'], tips: [0, 1.3] },
    side: 'd9a066',
    days: [
      [6, 11, 'hlp-front', 'nap'],
      [11, 15, 'hlp-hall', 'nap'],
      [15, 6, 'hlp-counter', 'nap'],
    ],
    hum: [['(หาว)', '(yawns)']],
  },
  tonkhao: {
    name: ['ต้นข้าว', 'Ton Khao'],
    age: 20,
    about: ['หลานลุงเส็ง ท่องตารางรถไฟได้ทั้งประเทศ', 'Uncle Seng’s granddaughter. Knows the whole timetable by heart.'],
    voice: 'A student who runs everything like a project manager. Numbers first. Never laughs at her own jokes.',
    look: L('woman', 20, 1.55, { skin: 'bf9778', hair: ['bob', '1c1614'], top: ['tee', 'f0c23a'], low: ['shorts', '33486a'], shoes: ['sneakers', 'e9e7e2'], wear: ['pencil behind the ear', 'backpack:c0392b'] }), // prettier-ignore
    side: 'ffe066',
    days: [
      [6, 7.5, 'seng-stall', 'eat'],
      [15.5, 20.5, 'hlp-hall', 'map'],
      [20.5, 22, 'seng-stall', 'sit'],
    ],
    hum: [
      ['ขบวน 109 ช้าสิบเอ็ดนาที ปกติดี', 'Train 109 is eleven minutes late. All normal.'],
      ['มีคำถามไหม ถ้าไม่มี ไปได้', 'Questions? If not, dismissed.'],
    ],
  },
  seng: {
    name: ['ลุงเส็ง', 'Uncle Seng'],
    age: 66,
    about: ['ขายบะหมี่ในตรอกข้างเยาวราช ยืนขายมายี่สิบเจ็ดปี', 'Egg noodles in a lane off Yaowarat. Has been on his feet for 27 years.'],
    voice: 'Shouts orders, whispers feelings. Every sentence ends in food.',
    look: L('man', 66, 1.62, { skin: 'c7a084', hair: ['short', '8d8a86'], belly: 0.5, top: ['vest', 'f1efe9'], low: ['shorts', '3a3d42'], shoes: ['sandals', '26272b'], wear: ['apron:2c3a55', 'towel'] }), // prettier-ignore
    side: 'ff9d6b',
    days: [
      [16.5, 24, 'seng-stall', 'cook'],
      [0, 1.5, 'seng-stall', 'cook'],
      [6, 11, 'seng-stall', 'sit'],
    ],
    hum: [['กินก่อน ค่อยคุย', 'Eat first. Talk later.']],
  },
  wan: {
    name: ['ช่างหวาน', 'Chang Wan'],
    age: 58,
    about: ['อู่ในตลาดน้อย พูดหวานกับเครื่องยนต์เท่านั้น', 'Garage in Talat Noi. Speaks sweetly to engines only.'],
    voice: 'Short. Gravel. The name means sweet and she has heard all the jokes.',
    look: L('woman', 58, 1.6, { skin: 'a07355', hair: ['tied', '2a201b'], muscle: 0.6, top: ['shirt', '5b6169'], low: ['trousers', '2b3448'], shoes: ['boots', '3a2417'], wear: ['headband:c0392b', 'grease'] }), // prettier-ignore
    side: 'a7c7e7',
    ride: 'saleng',
    days: [
      [8, 12, 'wan-garage', 'mend'],
      [12, 13, 'wan-garage', 'eat'],
      [13, 22, 'wan-garage', 'mend'],
    ],
    hum: [['อย่าจับ', 'Don’t touch that.'], ['อย่าจับอันนั้นด้วย', 'Or that.']], // prettier-ignore
  },
  mek: {
    name: ['วิทยุ 77.7', 'Radio 77.7'], // until one knows better
    real: ['เมฆ', 'Mek'],
    age: 72,
    about: ['เสียงที่อ่านของหายทุกคืน จากคลื่นที่ไม่มีบนหน้าปัด', 'The voice that reads the lost list each night, on a frequency no dial has.'],
    voice: 'Low, unhurried, amused. Hears weather, engines and lies. Leaves pauses in.',
    look: L('woman', 72, 1.64, { skin: 'ac7f60', hair: ['cropped', 'c6c2be'], top: ['shirt', '33425c'], low: ['trousers', '5a5148'], shoes: ['boots', '3a2417'], wear: ['dark glasses', 'scarf:clouds', 'white cane'] }), // prettier-ignore
    side: 'c9b6ff',
    days: [[0, 24, 'betong-hut', 'sit']],
    hum: [],
  },

  // ---- the competition ----
  ploy: {
    name: ['พลอย', 'Ploy'],
    age: 27,
    about: ['คนซื้อของบริษัท "ได้ทุกชิ้น" เร็วกว่าเราเสมอ เกือบเสมอ', 'Buyer for Every Piece Ltd. Always faster than you. Nearly.'],
    voice: 'Quick, polite like a parking ticket. Jokes when cornered. Counts things when nervous.',
    look: L('woman', 27, 1.66, { skin: 'c7a084', hair: ['ponytail', '1a1513'], top: ['jacket', '1f5a4a'], low: ['jeans', '23262e'], shoes: ['sneakers', 'e9e7e2'], wear: ['receipt book', 'rings'] }), // prettier-ignore
    side: '7be0c3',
    ride: 'blackpickup',
    days: [],
  },
  tong: {
    name: ['ต๋อง', 'Tong'],
    age: 31,
    about: ['คนขับรถของพลอย หิวตลอด หลงตลอด', 'Ploy’s driver. Always hungry, always lost.'],
    voice: 'Big soft voice. Honest by accident.',
    look: L('man', 31, 1.78, { skin: '92674d', hair: ['short', '171312'], belly: 0.7, top: ['tee', '1d1e22'], low: ['shorts', '7d7058'], shoes: ['sandals', '26272b'], wear: ['cap:c9a23a', 'bag of pork skewers'] }), // prettier-ignore
    side: '9ed67a',
    ride: 'blackpickup',
    days: [[18, 23, 'yaowarat-mid', 'eat']],
    hum: [['ร้านนี้อร่อย อย่าบอกพลอยนะ', 'This place is good. Don’t tell Ploy.']],
  },
  khrop: {
    name: ['คุณครบ', 'Khun Khrop'],
    age: 64,
    about: ['เจ้าของ "ได้ทุกชิ้น" ชื่อแปลว่าสมบูรณ์ ตัวเขาบอกว่ายัง', 'Owns Every Piece Ltd. His name means Complete. He says: not yet.'],
    voice: 'Soft, generous, never in a hurry. Buys your chair while you sit in it.',
    look: L('man', 64, 1.7, { skin: 'd1ae94', hair: ['parted', '7d7975'], top: ['shirt', 'f1ecd9'], low: ['trousers', '5a5148'], shoes: ['leather', '5a3a24'], wear: ['bow tie:7a2f3c', 'pocket watch'] }), // prettier-ignore
    side: 'e8b4a0',
    days: [[9, 18, 'korat-warehouse', 'sit']],
    hum: [['เก้าอี้ที่คุณนั่งอยู่ ขายไหม', 'That chair you are in. Is it for sale?']],
  },

  // ---- the north ----
  kham: {
    name: ['อุ๊ยคำ', 'Ui Kham'],
    age: 82,
    about: ['ช่างทอเมืองน่าน ขับซาเล้งเร็วกว่ากฎหมาย', 'Weaver in Nan. Drives her saleng faster than the law.'],
    voice: 'Northern Thai, slow words, fast driving. Winks with the whole face.',
    look: L('woman', 82, 1.48, { skin: 'b68b6c', hair: ['bun', 'd6d2cc'], top: ['blouse', '6d2a2a'], low: ['sarong', '274a55'], shoes: ['sandals', '3a2c22'], wear: ['flower in the hair'] }), // prettier-ignore
    side: 'f7a6c2',
    ride: 'saleng',
    days: [
      [7, 12, 'nan-loom', 'weave'],
      [15, 18, 'nan-loom', 'weave'],
    ],
    hum: [['กิ๋นข้าวแล้วก่อเจ้า', 'Have you eaten, dear?']],
  },
  nawpaw: {
    name: ['หน่อพอ', 'Naw Paw'],
    age: 34,
    about: ['ปลูกกาแฟ บินพารามอเตอร์เฝ้าไฟป่า', 'Grows coffee, flies a paramotor on fire watch.'],
    voice: 'Pga K’nyau. Calm as altitude. Laughs with her eyes on the horizon.',
    look: L('woman', 34, 1.58, { skin: '92674d', hair: ['long', '171312'], top: ['woven tunic', 'a8322d'], low: ['trousers', '3f4a38'], shoes: ['boots', '3a2417'], wear: ['flying helmet', 'goggles'] }), // prettier-ignore
    side: 'ff8e72',
    ride: 'paramotor',
    days: [[6, 17, 'ridge-field', 'dry coffee']],
    hum: [['ลมยังไม่พร้อม ดื่มกาแฟก่อน', 'The wind isn’t ready. Coffee first.']],
  },
  od: {
    name: ['ครูอ๊อด', 'Kru Od'],
    age: 45,
    about: [
      'ครูคนเดียวของโรงเรียนบนสันเขา สอนห้าวิชาพร้อมกัน',
      'The only teacher of a school on a ridge. Teaches five subjects at once.',
    ],
    voice: 'Explains everything, then apologises for explaining.',
    look: L('man', 45, 1.68, { skin: 'ac7f60', hair: ['curly', '1e1815'], top: ['shirt', 'a7b8a4'], low: ['trousers', '7d7058'], shoes: ['boots', '3a2417'], wear: ['whistle', 'chalk dust'] }), // prettier-ignore
    side: 'bfe3a4',
    days: [[7, 17, 'ridge-school', 'teach']],
    hum: [['ถามได้นะ ครูว่างระหว่างหายใจ', 'Ask me anything. I’m free between breaths.']],
  },

  // ---- the plateau and the Mekong ----
  aeow: {
    name: ['แอ๋ว', 'Aeow'],
    age: 29,
    about: ['หมอลำ เจ้าของรถแห่ "แอ๋วเอฟเฟกต์" ดังสามอำเภอ', 'Mor lam singer with a sound truck. Heard in three districts.'],
    voice: 'Isan, all volume, no brakes, in the case of the truck literally.',
    look: L('woman', 29, 1.6, { skin: '92674d', hair: ['big curls', '6b4a30'], top: ['sequins', 'd13f7a'], low: ['skirt', '2a2c33'], shoes: ['boots', 'e9e7e2'], wear: ['headset', 'glitter'] }), // prettier-ignore
    side: 'ff6fb1',
    ride: 'soundtruck',
    days: [[17, 24, 'roiet-fair', 'sing']],
    hum: [['ได้ยินบ่! ...ดังไปบ่', 'CAN YOU HEAR THAT! ...too loud?']],
  },
  son: {
    name: ['พ่อใหญ่สอน', 'Pho Yai Son'],
    age: 74,
    about: ['คนหาปลาแม่น้ำโขง ไม่เชื่อเรื่องพญานาค แต่จ่ายค่าเช่าให้', 'Mekong fisherman. Doesn’t believe in the Naga. Pays it rent.'],
    voice: 'Isan, half asleep, always right about the river.',
    look: L('man', 74, 1.63, { skin: '704c37', hair: ['short', 'c6c2be'], top: ['bare with a checked cloth', '8c2f2f'], low: ['fisher trousers', '2b3350'], shoes: ['none'], wear: ['checked cloth round the head'] }), // prettier-ignore
    side: 'ffc37b',
    ride: 'longtail',
    days: [
      [4.5, 9, 'phonphisai-pier', 'nets'],
      [16, 21, 'phonphisai-pier', 'sit'],
    ],
    hum: [['น้ำมันบ่รีบ เฮากะบ่รีบ', 'The river’s not hurrying. Nor am I.']],
  },
  boem: {
    name: ['เบิ้ม', 'Boem'],
    age: 17,
    about: ['เป่าแคนเก่งที่สุดในรุ่น ถ้าไม่มีใครมอง', 'The best khaen player of his year, if nobody is looking.'],
    voice: 'Three words at a time. The khaen does the rest.',
    look: L('boy', 17, 1.74, { skin: '825a41', hair: ['fringe', '1a1513'], top: ['tee', '9aa3ac'], low: ['jeans', '33486a'], shoes: ['sneakers', '2a2b2f'], wear: ['khaen on the back'] }), // prettier-ignore
    side: 'b5e2ff',
    days: [[16, 20, 'mahasarakham-hall', 'khaen']],
    hum: [['...ครับ', '...yes.']],
  },
  phlu: {
    name: ['ตาพลุ', 'Ta Phlu'],
    age: 70,
    about: ['ช่างบั้งไฟ หูดับข้างซ้าย ใจไม่เคยดับ', 'Rocket builder. Deaf in the left ear, lit in every other respect.'],
    voice: 'Isan at full thrust. Answers the question before last.',
    look: L('man', 70, 1.65, { skin: '825a41', hair: ['wild', 'a19d99'], top: ['shirt open', 'b8433a'], low: ['trousers', '3a3a3c'], shoes: ['sandals', '26272b'], wear: ['soot', 'one eyebrow'] }), // prettier-ignore
    side: 'ffab4c',
    ride: 'etan',
    days: [[8, 17, 'yaso-yard', 'mend']],
    hum: [['หา? บั้งไฟ? เออ!', 'What? Rockets? Yes!']],
  },

  // ---- the east ----
  miu: {
    name: ['กัปตันหมิว', 'Captain Miu'],
    age: 41,
    about: ['นายท้ายเรือที่ทะเลตราดยอมฟัง', 'The skipper even the sea off Trat listens to.'],
    voice: 'Orders like jokes and jokes like orders. Never says please to a wave.',
    look: L('woman', 41, 1.75, { skin: '92674d', hair: ['tied', '6b4a30'], muscle: 0.5, top: ['captain’s shirt', 'f5f4f1'], low: ['trousers', '1c1e24'], shoes: ['boots', 'f1efe9'], wear: ['captain’s cap', 'earrings'] }), // prettier-ignore
    side: '8fd3ff',
    ride: 'speedboat',
    days: [[6, 18, 'laemngop-pier', 'boat']],
    hum: [['ลมสี่ คลื่นสอง กาแฟหนึ่ง', 'Wind four, waves two, coffee one.']],
  },
  saeng: {
    name: ['ลุงแสง', 'Uncle Saeng'],
    age: 78,
    about: ['คนเฝ้าไฟ ปิดไฟนอนไม่ได้', 'Lighthouse keeper. Cannot sleep with the light off.'],
    voice: 'One sentence, then the beam goes round, then the next.',
    look: L('man', 78, 1.66, { skin: 'a07355', hair: ['short', 'd6d2cc'], top: ['jumper', '2b3350'], low: ['trousers', '7a6a50'], shoes: ['boots', '1c1512'], wear: ['knitted cap'] }), // prettier-ignore
    side: 'fff1a8',
    days: [[17, 7, 'lighthouse', 'watch']],
    hum: [['...', '...'], ['สว่างดี', 'Good light.']], // prettier-ignore
  },

  // ---- the south ----
  lim: {
    name: ['โกหลิม', 'Ko Lim'],
    age: 60,
    about: ['ร้านโกปี๊เมืองเก่าภูเก็ต รู้จักทุกบาน ทุกประตู', 'Coffee shop in old Phuket. Knows every door in town.'],
    voice: 'Gossip with architecture. Pours from a great height.',
    look: L('man', 60, 1.67, { skin: 'c7a084', hair: ['slick', '4a4644'], belly: 0.4, top: ['shirt', '8fb0a4'], low: ['trousers', 'bdb092'], shoes: ['leather', '3a2417'], wear: ['suspenders', 'moustache'] }), // prettier-ignore
    side: 'ffd3a5',
    days: [[6, 17, 'phuket-kopi', 'pour']],
    hum: [['โกปี๊ก่อน เรื่องใหญ่ทีหลัง', 'Coffee first, catastrophes after.']],
  },
  nasrin: {
    name: ['นัสรีน', 'Nasrin'],
    age: 12,
    about: ['กัปตันทีมฟุตบอลเกาะปันหยี สนามลอยน้ำ', 'Captain of the team at Koh Panyee, home ground: afloat.'],
    voice: 'Gives interviews. All of life is a second half.',
    look: L('girl', 12, 1.45, { skin: '825a41', hair: ['headscarf', 'f0b93a'], top: ['football shirt', '2d5a8c'], low: ['tracksuit', '1f3a63'], shoes: ['football boots', 'df7f34'], wear: ['captain’s armband'] }), // prettier-ignore
    side: '6fd3e0',
    ride: 'longtail',
    days: [[15.5, 18.5, 'panyee-pitch', 'football']],
    hum: [['ลูกออก! ...ออกไปถึงกระบี่', 'Out! ...out as far as Krabi.']],
  },
  loet: {
    name: ['น้าเลิศ', 'Na Loet'],
    age: 55,
    about: ['นายหนังตะลุง พากย์ได้ทุกเสียง ยกเว้นเสียงตัวเอง', 'Shadow puppet master. Does every voice except his own.'],
    voice: 'Southern Thai, whoever he is being at the moment.',
    look: L('man', 55, 1.7, { skin: '825a41', hair: ['long tied', '4a4644'], top: ['southern batik', '7a2f3c'], low: ['sarong', '3a2a5c'], shoes: ['sandals', '3a2c22'], wear: ['ring on every finger'] }), // prettier-ignore
    side: 'd7a8ff',
    days: [[18, 24, 'phatthalung-stage', 'puppets']],
    hum: [['ไหนพรือมั่ง ...เสียงนี้ของใครหว่า', 'How are things ...now whose voice was that?']],
  },
  farida: {
    name: ['ฟารีดา', 'Farida'],
    age: 23,
    about: ['เขียนลายเรือกอและ เรียนวิศวะ ซ่อมได้ทั้งสองอย่าง', 'Paints kolae boats, studies engineering, repairs both.'],
    voice: 'Precise and warm. Draws while she talks. Corrects your angle, then your thinking.',
    look: L('woman', 23, 1.6, { skin: 'a07355', hair: ['headscarf', '39504a'], top: ['long shirt', '8a3f5a'], low: ['trousers', '2a2d35'], shoes: ['sneakers', 'd8d6d2'], wear: ['paint on the hands', 'pencils'] }), // prettier-ignore
    side: '9be8b0',
    ride: 'kolae',
    days: [[8, 17, 'saiburi-bow', 'paint']],
    hum: [['เส้นตรงใครก็ทำได้ เส้นคลื่นต้องฟังทะเล', 'Anyone can do a straight line. A wave you have to listen for.']],
  },
  han: {
    name: ['หาญ', 'Han'],
    age: 38,
    about: ['ชาวอูรักลาโว้ย อ่านทะเลเหมือนอ่านหน้าคน', 'Urak Lawoi. Reads the sea the way others read faces.'],
    voice: 'Few words, all of them about water, none of them only about water.',
    look: L('man', 38, 1.7, { skin: '704c37', hair: ['sun-bleached', '5a3a26'], muscle: 0.8, top: ['bare', ''], low: ['shorts', '7a3a34'], shoes: ['none'], wear: ['wooden goggles'] }), // prettier-ignore
    side: '7fe3d4',
    ride: 'longtail',
    days: [[6, 18, 'lipe-beach', 'boat']],
    hum: [['ทะเลไม่ได้เงียบ เราฟังไม่ออกเอง', 'The sea isn’t silent. We just don’t speak it.']],
  },
};

// People who appear in one mission: name, body, age, a few colours. Their dress is drawn from their name, so it is always the same.
const one = (th, en, body, age, o = {}) => ({ name: [th, en], age, look: { body, age, tall: { woman: 1.58, man: 1.68, girl: 1.35, boy: 1.4 }[body], ...o }, side: o.side ?? 'dfe6ee', days: [], hum: o.hum ?? [] }); // prettier-ignore
export const GUESTS = {
  you: { name: ['คุณ', 'You'], age: 0, look: {}, side: 'ffffff', days: [], hum: [] },
  radio: { name: ['วิทยุ', 'Radio'], age: 0, look: {}, side: 'c9b6ff', days: [], hum: [] },
  crowd: { name: ['คนดู', 'The crowd'], age: 0, look: {}, side: 'dfe6ee', days: [], hum: [] },
  phak: one('น้าภาค', 'Na Phak', 'man', 59, { top: ['shirt', 'c9d6dc'], hair: ['short', '7d7975'] }), // photographer
  nid: one('พี่นิด', 'Nid', 'woman', 44, { top: ['polo', '6d2a2a'], wear: ['straw hat'] }), // looks after the ruins
  yao: one('ยายเหยา', 'Yai Yao', 'woman', 69, { top: ['blouse', 'c98b94'] }), // Lopburi, spectacles
  prasit: one('ลุงสิทธิ์', 'Uncle Sit', 'man', 76, { top: ['uniform', '8c8468'], wear: ['peaked cap'] }), // the guard with the whistle
  dao: one('ดาว', 'Dao', 'woman', 51, { top: ['tracksuit', '7a2f8c'], shoes: ['sneakers', 'e9e7e2'] }), // the climb to Doi Suthep
  chom: one('พ่อใหญ่ชม', 'Pho Yai Chom', 'man', 73, { top: ['khaki', 'a39474'], wear: ['torch'] }), // fifteen doors
  bua: one('ยายบัว', 'Yai Bua', 'woman', 70, { top: ['blouse', 'b8453f'], wear: ['straw hat:d9c48e'] }), // red lotus
  lek: one('ตาเล็ก', 'Ta Lek', 'man', 73, {
    top: ['shirt', '8fa9c4'],
    hair: ['short', 'c9c5bf'],
    wear: ['cap back to front:2f5f8c'],
  }), // red lotus
  chanida: one('หมอชะนี', 'Dr. Gibbon', 'woman', 48, { top: ['field shirt', '56604a'], wear: ['headphones'] }), // gibbons
  jood: one('ยายจู๊ด', 'Yai Jood', 'woman', 79, { top: ['wetsuit', 'd13f7a'], hair: ['short', 'd6d2cc'] }), // jet-ski champion
  khluen: one('น้องคลื่น', 'Khluen', 'boy', 12, {
    tall: 1.42,
    top: ['tee', '2f8fb0'],
    low: ['shorts', '33486a'],
    shoes: ['none', '3a2c22'],
  }), // her grandson
  thien: one('เฮียเทียน', 'Hia Thien', 'man', 62, { top: ['shirt', 'f1ecd9'], wear: ['loupe'] }), // gems
  sri: one('ป้าศรี', 'Pa Sri', 'woman', 57, { top: ['tee', 'df7f34'], wear: ['apron:274f3a'] }), // railway market
  wichai: one('ผู้ใหญ่ชัย', 'Headman Chai', 'man', 68, { top: ['shirt', '33425c'] }), // the drowned village
  mali: one('มะลิ', 'Mali', 'girl', 9, { top: ['dress', 'e8d7a4'] }), // the bottle, Gulf side
  mina: one('มีนา', 'Mina', 'girl', 10, { top: ['dress', '6e8fb8'], hair: ['headscarf', 'd9b9b4'] }), // the bottle, Andaman side
  mim: one('คุณมิม', 'Khun Mim', 'woman', 84, { top: ['lace blouse', 'f3efe8'], low: ['sarong', '8a6a2c'] }), // the key
  // side missions
  phra_ek: one('พระเอกโต', 'Leading Man Toh', 'man', 36, { top: ['sequins', 'c9a23a'], wear: ['likay headdress:e8ae30'] }),
  squidman: one('คนเรือไดหมึก', 'A fisherman', 'man', 45), // heard across the waves, east/light
  dealer: one('แม่ค้าพลอย', 'A dealer', 'woman', 48), // at the other two tables
  thientia: one('เตี่ยของเฮียเทียน', 'Thien’s father', 'man', 96, {
    // (one figure for all old men: cloth and hat tell him from his son)
    top: ['mo hom shirt', '2c4468'],
    low: ['fisher trousers', '8a8068'],
    hair: ['cropped', 'eeeae2'],
    wear: ['knitted cap:a8483a'],
    tall: 1.56,
  }),
  bandit: one('โจรป่า', 'The bandit', 'man', 44, {
    top: ['sequins', '2a2430'],
    low: ['trousers', '7a1f2a'],
    hair: ['long', '15110f'],
  }), // the villain of the same company
  yot: one('พี่ยศ', 'Yot', 'man', 44, { top: ['polo', '2f6fb0'], low: ['trousers', '2c2f38'] }), // canal boat, her husband
  jit: one('พี่จิต', 'Jit', 'woman', 39, { top: ['vest', 'df7f34'], wear: ['helmet'] }), // motorcycle taxi, boat race
  nok: one('น้องนก', 'Nok', 'girl', 13, { top: ['school blouse', 'f5f4f1'] }),
  nop: one('นพ', 'Nop', 'man', 29, { top: ['shirt', 'f4efe2'], low: ['trousers', '2c3347'] }), // marries this morning
  fah: one('ฟ้า', 'Fah', 'woman', 28, { hair: ['long', '1c1614'], top: ['blouse', 'f3e2dc'], low: ['skirt', 'c9a35a'] }), // so does she
  malai: one('ป้ามาลัย', 'Pa Malai', 'woman', 61, { top: ['blouse', '8db3ad'] }), // flower market
  ami: one('อาหมี่', 'A-Mi', 'woman', 28, { top: ['Akha jacket', '1f2430'], wear: ['silver headdress'] }),
  pon: one('ลุงปอน', 'Uncle Pon', 'man', 65, { top: ['fisher shirt', '33425c'] }),
  hom1: one('น้องคราม', 'Khram', 'girl', 9, { tall: 1.3, top: ['mo hom shirt', '2f5288'], low: ['skirt', '24324e'] }),
  hom2: one('น้องห้อม', 'Hom', 'boy', 8, { tall: 1.24, top: ['mo hom shirt', '1f3a63'], low: ['shorts', '24324e'] }),
  hom3: one('น้องฟ้า', 'Fa', 'girl', 10, { tall: 1.36, top: ['mo hom shirt', '263f72'], low: ['skirt', '24324e'] }),
  hom4: one('น้องหมึก', 'Muek', 'boy', 9, { tall: 1.29, top: ['mo hom shirt', '3a6aa0'], low: ['shorts', '24324e'] }),
  mo: one('ป้าหม้อ', 'Pa Mo', 'woman', 60, { top: ['mo hom shirt', '1f3a63'], low: ['sarong', '24324e'] }),
  laplae: one('แม่เฒ่าลับแล', 'The Old Lady of Laplae', 'woman', 88, { top: ['blouse', 'e9c9c4'] }),
  yim: one('ตายิ้ม', 'Ta Yim', 'man', 71, { top: ['shirt', '4e7a5a'] }),
  gob: one('พ่อครัวกบ', 'Chef Gob', 'man', 42, { top: ['chef’s jacket', 'f5f4f1'] }),
  din: one('ครูดิน', 'Kru Din', 'woman', 54, { top: ['apron', '7a6a50'] }),
  billy: {
    name: ['แพะเพื่อนบ้าน', 'The neighbour’s goat'],
    age: 5,
    animal: 'goat',
    about: ['รู้จักทุกโค้งบนภูทับเบิกที่กะหล่ำหล่น', 'Knows every bend on Phu Thap Boek where a cabbage falls off.'],
    voice: 'A goat.',
    look: { scale: 1.1, fur: ['e6e0d4', 'd9cfbd', 'f0ebe2', '948a7b'] },
  },
  jai: one('จ่าย', 'Jai', 'man', 33, { top: ['hoodie', '8c2a2a'] }), // Hmong cabbage farmer
  ping: one('น้าปิง', 'Na Ping', 'woman', 47, { top: ['tee', '7fa8cc'] }),
  phae: one('ยายแพ', 'Yai Phae', 'woman', 77, { top: ['blouse', 'b8cfc6'] }),
  klong: one('ลุงกลอง', 'Uncle Klong', 'man', 63, { top: ['bare', ''], muscle: 0.8 }),
  euang: one('แม่เอื้อง', 'Mae Uang', 'woman', 66, { top: ['folk blouse', 'd9763f'] }),
  kret: one('พี่เกร็ด', 'Kret', 'man', 40, { top: ['tee', 'b3a07c'] }),
  nual: one('ป้านวล', 'Pa Nual', 'woman', 62, { top: ['blouse', '8fb0a4'] }),
  kluea: one('ลุงเกลือ', 'Uncle Kluea', 'man', 67, { top: ['long shirt', '7fa8cc'] }),
  hatted: one('ลุงเกลือ', 'Uncle Kluea', 'man', 67, { top: ['long shirt', '7fa8cc'], wear: ['straw hat'] }), // the same, with his hat on
  chan: one('มิจันทร์', 'Mi Chan', 'woman', 34, {
    top: ['Mon blouse', 'e9c9c4'],
    low: ['sarong', '8c2a3a'],
    hair: ['bun', '1c1614'],
    shoes: ['flats', '5a3a2a'],
  }),
  ong: one('ช่างโอ่ง', 'Chang Ong', 'man', 58, { top: ['vest', 'f1efe9'] }),
  tan: one('ตาตาล', 'Ta Tan', 'man', 69, { top: ['bare', ''], low: ['shorts', '4a5a6e'], muscle: 0.7 }),
  khiao: one('ไต๋เขียว', 'Skipper Khiao', 'man', 46, { top: ['tee', '27553f'] }),
  khang: one('ป้าค้าง', 'Pa Khang', 'woman', 59, { top: ['raincoat', 'f0b93a'] }), // bats
  pi: one('น้าปี่', 'Na Pi', 'man', 50, { hair: ['short', '2a2422'], top: ['shirt', '3c7f86'] }),
  digger: one('นักขุด', 'The digger', 'man', 47, { top: ['shirt', 'b8a270'], hat: 'straw' }),
  mimi: one('มะมิ', 'Mami', 'girl', 5, {
    tall: 1.08,
    top: ['Mon blouse', 'e8b84a'],
    low: ['sarong', '8c2a3a'],
    hair: ['bun', '1c1614'],
  }), // her daughter
  dino: one('น้องได', 'Dai', 'boy', 8, { top: ['tee', '6fae5e'] }),
  khon: one('พี่โขน', 'Khon', 'man', 37, { top: ['patchwork', 'b8433a'] }),
  khwan: one('พี่ขวัญ', 'Khwan', 'woman', 42, { top: ['patchwork', '3a6ea8'] }), // his sister
  star: one('ครูดาว', 'Kru Dao', 'woman', 45, { top: ['dress', '2b3350'] }),
  fai: one('แม่ใหญ่ไฟ', 'Mae Yai Fai', 'woman', 67, { top: ['blouse', '7a2a2a'] }),
  somsi: one('ยายสมศรี', 'Somsi', 'woman', 78, { top: ['blouse', 'd86a7a'] }),
  tawichai: one('ตาวิชัย', 'Wichai', 'man', 78, { top: ['shirt', 'e8e0c8'] }),
  thian: one('ช่างเทียน', 'Chang Thian', 'woman', 49, { top: ['shirt', 'e2c25a'] }),
  bunlai: one('ลุงบุญ', 'Uncle Bun', 'man', 56, { top: ['mo hom shirt', '24406b'] }), // elephants
  krajiao: one('ป้าเจียว', 'Pa Jiao', 'woman', 58, { top: ['blouse', 'a87fa0'] }),
  phuthok: one('หลวงตา', 'The old monk', 'man', 81, {
    top: ['robe', 'a5561f'],
    low: ['robe', 'a5561f'],
    hair: ['shaved', ''],
    shoes: ['none'],
  }),
  yiao: one('พี่เหยี่ยว', 'Yiao', 'woman', 35, { top: ['field shirt', '7d7058'], wear: ['binoculars'] }),
  timsam: one('เฮียติ่ม', 'Hia Tim', 'man', 55, { top: ['vest', 'f1efe9'] }),
  hua: one('น้าหัวกบ', 'Na Hua Kob', 'man', 52, { top: ['tee', '6fae5e'] }),
  uncle1: one('แบเลาะ', 'Bae Loh', 'man', 54, { top: ['shirt', 'c8493a'], wear: ['kapiyoh cap:f2efe6'] }), // the kolae fleet
  uncle2: one('แบมะ', 'Bae Ma', 'man', 47, { top: ['shirt', '3f7a8c'], wear: ['straw hat'] }),
  uncle3: one('แบซู', 'Bae Su', 'man', 66, { top: ['long shirt', 'e0c070'], hair: ['short', 'c9c5bf'] }),
  uncle4: one('แบยี', 'Bae Yi', 'man', 38, { top: ['polo', '4a6a3a'] }),
  wauson: one('น้องอาดัม', 'Adam', 'boy', 9, {
    tall: 1.3,
    top: ['tee', 'e0ac34'],
    low: ['shorts', '2c4a6e'],
    shoes: ['none', '3a2c22'],
  }), // his grandson
  wau: one('แบวาว', 'Bae Wau', 'man', 61, { top: ['long shirt', 'dfe6e0'], wear: ['kapiyoh cap:f2efe6'] }),
  nora: one('ครูโนรา', 'Kru Nora', 'woman', 68, { top: ['bead vest', 'c9a23a'] }),
  // small returns
  local1: one('คุณยาย', 'A grandmother', 'woman', 74),
  local2: one('คุณตา', 'A grandfather', 'man', 75),
  yai: one('แม่ใหญ่', 'Granny', 'woman', 79),
  regular: one('ลูกค้าประจำ', 'The regular', 'woman', 52),
  local3: one('เจ้าของร้าน', 'The shopkeeper', 'woman', 46),
  nuan: one('ยายนวล', 'Yai Nuan', 'woman', 77, { top: ['blouse', 'd9a441'], low: ['skirt', '4a3a5e'], hair: ['bun', 'c9c5bf'] }), // duck eggs
  lizard: {
    name: ['ตะกวดบางกะเจ้า', 'A monitor lizard'],
    animal: 'monitor',
    about: ['ตะกวดเจ้าของทาง นอนตรงนี้มาก่อนมีทาง', 'A monitor lizard. Was lying here before there was a path.'],
    look: { scale: 1.2 },
  },
  monkey: {
    name: ['ลิงลพบุรี', 'A monkey of Lopburi'],
    animal: 'macaque',
    about: ['ลิงตัวหนึ่ง ยายนึกว่าเป็นแมว', 'A macaque, taken for a cat for six years.'],
    look: { scale: 1.15 },
  },
  mate1: one('เพื่อนร่วมรุ่น', 'A classmate', 'woman', 51),
  mate2: one('เพื่อนร่วมรุ่น', 'A classmate', 'man', 52),
  mate3: one('เพื่อนร่วมรุ่น', 'A classmate', 'woman', 50),
  // the four classes of the school on the ridge
  pupil1: one('ชั้นหนึ่ง', 'First class', 'girl', 7, { tall: 1.16, top: ['shirt', 'f2f0ea'], low: ['skirt', '24324e'] }),
  pupil2: one('ชั้นสอง', 'Second class', 'boy', 8, { tall: 1.22, top: ['shirt', 'f2f0ea'], low: ['shorts', '6a5236'] }),
  pupil3: one('ชั้นสาม', 'Third class', 'girl', 9, { tall: 1.3, top: ['tee', 'c23a4a'], low: ['skirt', '24324e'] }),
  pupil4: one('ชั้นสี่', 'Fourth class', 'boy', 10, {
    tall: 1.36,
    top: ['shirt', 'f2f0ea'],
    low: ['shorts', '6a5236'],
    wear: ['woolly hat'],
  }),
  local4: one('พี่คนขับ', 'The driver', 'man', 38),
};
export const who = (id) => CAST[id] ?? GUESTS[id];
/** Where somebody is at this hour: { place, doing } or null. In the story they are where the mission wants them */
export function whereabouts(id, hour) {
  for (const [a, b, place, doing] of who(id)?.days ?? [])
    if (a <= b ? hour >= a && hour < b : hour >= a || hour < b) return { place, doing };
  return null;
}
