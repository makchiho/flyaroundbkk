// The seventy-seven things nobody ever came for, one from each province, in the order of the ledger. id: [thing, province], each ['ไทย', 'English'].
const I = {
  // the four lines of the railway
  ayutthaya: [
    ['อิฐหนึ่งก้อน', 'One brick'],
    ['พระนครศรีอยุธยา', 'Ayutthaya'],
  ],
  lopburi: [
    ['แว่นตาคุณยาย', 'Grandmother’s spectacles'],
    ['ลพบุรี', 'Lopburi'],
  ],
  lampang: [
    ['นกหวีดพนักงานรถไฟ', 'A railway guard’s whistle'],
    ['ลำปาง', 'Lampang'],
  ],
  chiangmai: [
    ['รองเท้าผ้าใบข้างเดียว', 'One canvas shoe'],
    ['เชียงใหม่', 'Chiang Mai'],
  ],
  maehongson: [
    ['ถุงไปรษณีย์', 'A mailbag'],
    ['แม่ฮ่องสอน', 'Mae Hong Son'],
  ],
  nan: [
    ['ผ้าทอครึ่งผืน', 'Half a scarf'],
    ['น่าน', 'Nan'],
  ],
  buriram: [
    ['นาฬิกาที่เดินเร็ว', 'A watch that runs fast'],
    ['บุรีรัมย์', 'Buriram'],
  ],
  yasothon: [
    ['หัวจรวดบั้งไฟ', 'The nose of a rocket'],
    ['ยโสธร', 'Yasothon'],
  ],
  roiet: [
    ['ไมโครโฟนหมอลำ', 'A mor lam microphone'],
    ['ร้อยเอ็ด', 'Roi Et'],
  ],
  udon: [
    ['แหวนแต่งงาน', 'A wedding ring'],
    ['อุดรธานี', 'Udon Thani'],
  ],
  nongkhai: [
    ['เกล็ดพญานาค', 'A Naga’s scale'],
    ['หนองคาย', 'Nong Khai'],
  ],
  nakhonratchasima: [
    ['กระเป๋าสะพายของคุณครบ', 'Khun Khrop’s satchel'],
    ['นครราชสีมา', 'Nakhon Ratchasima'],
  ],
  nakhonnayok: [
    ['เทปเสียงชะนี', 'A cassette of gibbon song'],
    ['นครนายก', 'Nakhon Nayok'],
  ],
  chonburi: [
    ['ถ้วยแชมป์เจ็ตสกี', 'A jet-ski trophy'],
    ['ชลบุรี', 'Chonburi'],
  ],
  chanthaburi: [
    ['หินในกล่องลูกอม', 'A stone in a sweets tin'],
    ['จันทบุรี', 'Chanthaburi'],
  ],
  trat: [
    ['หลอดไฟประภาคาร', 'A lighthouse bulb'],
    ['ตราด', 'Trat'],
  ],
  samutsongkhram: [
    ['เสาร่มตลาด', 'An awning pole'],
    ['สมุทรสงคราม', 'Samut Songkhram'],
  ],
  suratthani: [
    ['ระฆังโรงเรียน', 'A school bell'],
    ['สุราษฎร์ธานี', 'Surat Thani'],
  ],
  krabi: [
    ['จดหมายในขวด', 'A letter in a bottle'],
    ['กระบี่', 'Krabi'],
  ],
  phuket: [
    ['กุญแจไม่มีบ้าน', 'A key without a house'],
    ['ภูเก็ต', 'Phuket'],
  ],
  phangnga: [
    ['ลูกฟุตบอลมีลายเซ็น', 'A signed football'],
    ['พังงา', 'Phang Nga'],
  ],
  phatthalung: [
    ['หนังตะลุงไร้หน้า', 'A puppet with no face'],
    ['พัทลุง', 'Phatthalung'],
  ],
  pattani: [
    ['กล่องสีเรือกอและ', 'A boat painter’s tin'],
    ['ปัตตานี', 'Pattani'],
  ],
  yala: [
    ['วิทยุทรานซิสเตอร์', 'A transistor radio'],
    ['ยะลา', 'Yala'],
  ],
  bangkok: [
    ['เด็กหญิงหนึ่งคน', 'One little girl'],
    ['กรุงเทพมหานคร', 'Bangkok'],
  ],
  // off the lines
  samutprakan: [
    ['กล้องส่องทางไกล', 'A pair of binoculars'],
    ['สมุทรปราการ', 'Samut Prakan'],
  ],
  nonthaburi: [
    ['หม้อดินเอียง', 'A leaning pot'],
    ['นนทบุรี', 'Nonthaburi'],
  ],
  samutsakhon: [
    ['งอบคนทำนาเกลือ', 'A salt farmer’s hat'],
    ['สมุทรสาคร', 'Samut Sakhon'],
  ],
  nakhonsawan: [
    ['ขวดเปล่าสองใบ', 'Two empty bottles'],
    ['นครสวรรค์', 'Nakhon Sawan'],
  ],
  uthaithani: [
    ['จดหมายถึงบ้านลอยน้ำ', 'A letter to a floating house'],
    ['อุทัยธานี', 'Uthai Thani'],
  ],
  angthong: [
    ['ไม้ตีกลองข้างเดียว', 'One drumstick'],
    ['อ่างทอง', 'Ang Thong'],
  ],
  suphanburi: [
    ['พัดแม่เพลงอีแซว', 'A folk singer’s fan'],
    ['สุพรรณบุรี', 'Suphan Buri'],
  ],
  kanchanaburi: [
    ['รองเท้าเด็กคู่หนึ่ง', 'A pair of child’s shoes'],
    ['กาญจนบุรี', 'Kanchanaburi'],
  ],
  ratchaburi: [
    ['เล็บมังกร', 'A dragon’s claw'],
    ['ราชบุรี', 'Ratchaburi'],
  ],
  phetchaburi: [
    ['มีดปาดตาล', 'A palm tapper’s knife'],
    ['เพชรบุรี', 'Phetchaburi'],
  ],
  prachuap: [
    ['หลอดไฟเขียวเรือหมึก', 'A green squid lamp'],
    ['ประจวบคีรีขันธ์', 'Prachuap Khiri Khan'],
  ],
  chachoengsao: [
    ['ร่มหนึ่งคัน', 'An umbrella'],
    ['ฉะเชิงเทรา', 'Chachoengsao'],
  ],
  chiangrai: [
    ['กระติกน้ำชา', 'A tea flask'],
    ['เชียงราย', 'Chiang Rai'],
  ],
  phayao: [
    ['โคมเรือเวียนเทียน', 'A boat lantern'],
    ['พะเยา', 'Phayao'],
  ],
  phrae: [
    ['เสื้อหม้อห้อม', 'An indigo shirt'],
    ['แพร่', 'Phrae'],
  ],
  uttaradit: [
    ['ขมิ้นเมืองลับแล', 'Turmeric from Laplae'],
    ['อุตรดิตถ์', 'Uttaradit'],
  ],
  tak: [
    ['กะลาใบที่พัน', 'The thousandth shell'],
    ['ตาก', 'Tak'],
  ],
  phitsanulok: [
    ['กระทะผักบุ้งลอยฟ้า', 'A flying-greens pan'],
    ['พิษณุโลก', 'Phitsanulok'],
  ],
  sukhothai: [
    ['ชามสังคโลกครึ่งใบ', 'Half a bowl'],
    ['สุโขทัย', 'Sukhothai'],
  ],
  phetchabun: [
    ['กุญแจรถกะหล่ำปลี', 'Keys to a cabbage truck'],
    ['เพชรบูรณ์', 'Phetchabun'],
  ],
  khonkaen: [
    ['กระดูกหมายเลข ๒๐๗', 'Bone 207'],
    ['ขอนแก่น', 'Khon Kaen'],
  ],
  mahasarakham: [
    ['โน้ตเพลงแคน', 'A sheet of khaen music'],
    ['มหาสารคาม', 'Maha Sarakham'],
  ],
  loei: [
    ['หน้ากากยิ้มครึ่งเดียว', 'A mask with half a smile'],
    ['เลย', 'Loei'],
  ],
  sakonnakhon: [
    ['ดาวกระดาษ', 'A paper star'],
    ['สกลนคร', 'Sakon Nakhon'],
  ],
  nakhonphanom: [
    ['ตะเกียงเรือไฟ', 'A lamp off a fire boat'],
    ['นครพนม', 'Nakhon Phanom'],
  ],
  ubonratchathani: [
    ['หน้านางฟ้าขี้ผึ้ง', 'An angel’s face in wax'],
    ['อุบลราชธานี', 'Ubon Ratchathani'],
  ],
  surin: [
    ['กระดิ่งช้าง', 'An elephant’s bell'],
    ['สุรินทร์', 'Surin'],
  ],
  chaiyaphum: [
    ['หมวกฟาง', 'A straw hat'],
    ['ชัยภูมิ', 'Chaiyaphum'],
  ],
  buengkan: [
    ['ร่มพระ', 'A monk’s umbrella'],
    ['บึงกาฬ', 'Bueng Kan'],
  ],
  rayong: [
    ['ปี่หนึ่งเลา', 'A flute'],
    ['ระยอง', 'Rayong'],
  ],
  chumphon: [
    ['ห่วงขานก ๐๐๗๗', 'Bird ring 0077'],
    ['ชุมพร', 'Chumphon'],
  ],
  satun: [
    ['หินเกาะหินงาม', 'A pebble from Hin Ngam'],
    ['สตูล', 'Satun'],
  ],
  songkhla: [
    ['เข่งติ่มซำ', 'A bamboo steamer'],
    ['สงขลา', 'Songkhla'],
  ],
  trang: [
    ['ไฟหน้าตุ๊กตุ๊กหัวกบ', 'A frog-nosed headlamp'],
    ['ตรัง', 'Trang'],
  ],
  narathiwat: [
    ['ว่าววงเดือน', 'A moon kite'],
    ['นราธิวาส', 'Narathiwat'],
  ],
  nakhonsithammarat: [
    ['เล็บโนรา', 'A dancer’s golden nails'],
    ['นครศรีธรรมราช', 'Nakhon Si Thammarat'],
  ],
  // small enough for a pocket
  lamphun: [
    ['เมล็ดลำไยเม็ดสุดท้าย', 'The last longan stone'],
    ['ลำพูน', 'Lamphun'],
  ],
  phichit: [
    ['ฟันจระเข้ปูน', 'A plaster crocodile’s tooth'],
    ['พิจิตร', 'Phichit'],
  ],
  kamphaengphet: [
    ['ตะกร้ากล้วยไข่', 'A banana basket'],
    ['กำแพงเพชร', 'Kamphaeng Phet'],
  ],
  chainat: [
    ['ขนนกฟาง', 'A straw feather'],
    ['ชัยนาท', 'Chai Nat'],
  ],
  singburi: [
    ['รูปถ่ายไม่มีปลา', 'A photo without the fish'],
    ['สิงห์บุรี', 'Sing Buri'],
  ],
  saraburi: [
    ['เมล็ดทานตะวันตัวดื้อ', 'A stubborn sunflower seed'],
    ['สระบุรี', 'Saraburi'],
  ],
  nakhonpathom: [
    ['ช้อนไม้ไผ่', 'A bamboo spoon'],
    ['นครปฐม', 'Nakhon Pathom'],
  ],
  pathumthani: [
    ['ตะเกียบเรือก๋วยเตี๋ยว', 'Noodle-boat chopsticks'],
    ['ปทุมธานี', 'Pathum Thani'],
  ],
  sakaeo: [
    ['สมุดวาดผีเสื้อ', 'A book of butterflies'],
    ['สระแก้ว', 'Sa Kaeo'],
  ],
  prachinburi: [
    ['เลื่อยด้ามชมพู', 'A saw with a pink handle'],
    ['ปราจีนบุรี', 'Prachin Buri'],
  ],
  kalasin: [
    ['ไหมแพรวาครึ่งหลอด', 'Half a spool of silk'],
    ['กาฬสินธุ์', 'Kalasin'],
  ],
  nongbualamphu: [
    ['หอยหิน', 'A stone mussel'],
    ['หนองบัวลำภู', 'Nong Bua Lam Phu'],
  ],
  mukdahan: [
    ['กบสำริด', 'A bronze frog'],
    ['มุกดาหาร', 'Mukdahan'],
  ],
  amnatcharoen: [
    ['กลอนลำไม่มีตอนจบ', 'A verse without an end'],
    ['อำนาจเจริญ', 'Amnat Charoen'],
  ],
  sisaket: [
    ['ถุงมือทุเรียน', 'A durian glove'],
    ['ศรีสะเกษ', 'Si Sa Ket'],
  ],
  ranong: [
    ['กระติกน้ำแร่ร้อน', 'A flask of hot spring'],
    ['ระนอง', 'Ranong'],
  ],
};
export default I;
export const thing = (id) => ({ th: I[id][0][0], en: I[id][0][1] });
export const from = (id) => ({ th: I[id][1][0], en: I[id][1][1] });
