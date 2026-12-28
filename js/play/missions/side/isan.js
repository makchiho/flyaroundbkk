// The plateau, off the main line: a bone, a shy boy, a mask, a star, a boat of fire, a candle that melts, an elephant, a hat, a stair.
import { scene, go, ride, off, chase, follow, find, photo, cook, hold, say, meet } from '../steps.js';
const side = (m) => ({ line: 'side', after: ['bkk/stool'], online: { n: [1, 4], how: 'together' }, ...m });
export default [
  side({
    id: 'side/khonkaen',
    name: ['ขุดหาไดโนเสาร์', 'Dig for a Dinosaur'],
    about: [
      'กล่องรองเท้าใส่กระดูกหนึ่งชิ้น เด็กเขียนว่า "ของไดโนเสาร์แน่นอน"',
      'A shoebox with a bone. In a child’s hand: “definitely dinosaur”.',
    ],
    at: 'phuwiang-gate',
    who: 'dino',
    minutes: 6,
    items: ['khonkaen'],
    gives: { baht: 500, stamp: 'phu-wiang' },
    steps: [
      meet('dino', 'phuwiang-gate', ['เอากล่องไปคืนน้องได', 'Take the box to Dai'], [
        ['dino', 'กระดูกผม! ไม่มีใครเชื่อเลย เขาว่าเป็นกระดูกควาย', 'My bone! Nobody believed me. They said it was a buffalo.', { act: 'take' }],
        ['dino', 'ไดโนเสาร์ตัวแรกของไทยเจอที่นี่ ผมก็อยู่ที่นี่ เพราะงั้น', 'The first dinosaur in Thailand was found here. I also live here. So.'],
        ['dino', 'ต้องเทียบกับหลุมจริง มีสามหลุม พี่ขับ ผมเป็นหัวหน้า', 'We’ll try it against the real pits. There are three. You drive. I’m the boss.'],
      ], { scene: { hour: 7.4, quick: 6, sky: 'clear', shots: { 0: ['over', 'you', 'dino'] } } }), // prettier-ignore
      ride('pickup', 'phuwiang-gate', { as: 'dig', with: 'dino' }),
      find(['phuwiang-pit-1', 'phuwiang-pit-2', 'phuwiang-pit-3'], { by: 'pickup', r: 16, is: 'phuwiang-pit-3', goal: ['ไปดูหลุมขุดทีละหลุม', 'Try the pits, one by one'], music: 'wonder', lines: {
        'phuwiang-pit-1': [['dino', 'อันนี้คอยาว สิบห้าเมตร กระดูกเราเล็กไป ลูกมันมั้ง', 'Long neck, fifteen metres. Ours is too small. Maybe its baby.']],
        'phuwiang-pit-2': [['dino', 'อันนี้กินเนื้อ ...พี่อย่าดับเครื่องนะ', 'This one ate meat. ...Don’t switch the engine off.']],
      } }), // prettier-ignore
      scene(
        { at: 'phuwiang-pit', you: [-0.7, 0.1, -20], cast: { dino: [-1.75, 0.25, 0], digger: [0.5, 0.2, -60] }, hour: 7.9, quick: 6, shots: { 0: ['spot', [-0.4, 0.5, 1.35], [-2.1, 2.5, -0.75], 44, 0.25], 1: ['spot', [-2.9, 2.6, 1.0], [-0.3, 0, 1.1], 50, 0.15], 2: ['spot', [-2.95, 1.5, 1.15], [-1.7, 0.2, 1.12], 36, 0.1] } }, // prettier-ignore
        ['dino', '...พอดี! ดูร่องสิ! มันหักจากตรงนี้!', '...It FITS! Look at the groove! It broke off right here!'],
        ['digger', '...เด็กพูดถูก ชิ้นที่สองร้อยเจ็ด หายมาสี่ปี', '...The boy’s right. Bone 207. We’ve looked for four years.'],
        ['dino', 'ควายอะไรล่ะ', 'Buffalo. HA.', { wait: 1.8 }],
      ),
    ],
  }),
  side({
    id: 'side/mahasarakham',
    name: ['ช่วยนักดนตรีขี้อาย', 'Help a Shy Musician'],
    about: ['โน้ตเพลงหนึ่งแผ่น คนเขียนซ่อนอยู่หลังเวที', 'A sheet of music. Its composer is hiding behind the stage.'],
    at: 'mahasarakham-yard',
    who: 'boem',
    minutes: 3,
    items: ['mahasarakham'],
    gives: { baht: 500, stamp: 'khaen', radio: 'khaen' },
    steps: [
      meet('boem', 'mahasarakham-hall', ['หาเบิ้มหลังเวที', 'Find Boem behind the stage'], [
        ['boem', '...ครับ', '...Yes?'],
        ['you', 'เพลงนี้ของเธอเหรอ "ลมพัดทุ่ง ยังไม่จบ"', 'Is this yours? “Wind on the Field, unfinished”.', { act: 'give' }],
        ['boem', '...ครับ', '...Yes.', { mood: 'soft' }],
        ['boem', 'คนเยอะ', 'Many people.', { act: 'point', wait: 1.8 }],
        ['tonkhao', '(วิทยุ) เป่าจากหลังม่านสิ ไม่มีกฎว่าต้องเห็น', '(radio) Play from behind the curtain. No rule says they must see you.'],
      ], { hour: 18.7, sky: 'clear', scene: { at: 'mahasarakham-hall', you: [-0.9, -0.5, 60], cast: { boem: [0.5, 0.35, 235] }, hour: 18.8, shots: {
        0: ['close', 'boem'], 2: ['two', 'boem', 'you'], 3: ['spot', [0.62, -0.75, 1.62], [0.32, 9, 1.1], 40, 0.12], 4: ['over', 'you', 'boem'],
      } } }), // prettier-ignore
      hold(5, {
        at: 'mahasarakham-hall',
        r: 8,
        goal: ['หรี่ไฟเวทีทีละดวง', 'Turn the stage lights down, one by one'],
        bar: ['หรี่ไฟ', 'Dimming'],
      }),
      cook('khaen', [
        [0, 'left', 'หายใจเข้า', 'In'], [2, 'right', 'ออก', 'Out'], [4, 'left', 'เข้า', 'In'], [5, 'right', 'ออก', 'Out'], [6, 'left', 'เข้า', 'In'], [7, 'right', 'ออก', 'Out'], [8, 'up', 'สูง', 'High'], [9, 'up', 'ค้าง', 'Hold'], [11, 'left', 'เข้า', 'In'], [12, 'right', 'ออก', 'Out'], [14, 'use', 'จบ', 'And end'],
      ], { rounds: 2, bpm: 90, pass: 0.5, tune: 'khaen', scene: { at: 'mahasarakham-hall', you: [-1, -0.7, 50], cast: { boem: [0.42, 0.7, 5, 'khaen'] } }, shots: {
        0: ['spot', [-1.5, 1.35, 1.7], [0.7, 0.4, 1.35], 44, 0.05], 6: ['spot', [2.6, 17, 2.3], [-0.2, 3, 2.3], 46, 0.35], 11: ['spot', [-0.75, 1.35, 1.5], [0.5, 0.7, 1.38], 42, 0.08], 16: ['spot', [0.9, -1.0, 1.75], [0.3, 7, 1.2], 44, 0.1], 21: ['spot', [-3.2, 12, 1.5], [0, 3, 2.2], 42, 0.3],
      }, goal: ['ปรบจังหวะเบา ๆ ให้เบิ้มจากข้างเวที', 'Clap softly for him from the wings'] }), // prettier-ignore
      scene(
        { at: 'mahasarakham-hall', you: [-0.9, -0.4, 70], cast: { boem: [0.5, 0.3, 240] }, shots: { 0: ['spot', [2.6, 16.5, 2.5], [-0.3, 3, 2.1], 50, 0.5], 1: ['close', 'boem'], 2: ['two', 'boem', 'you'] } }, // prettier-ignore
        ['crowd', '(เงียบ นานมาก แล้วก็ปรบมือไม่หยุด)', '(silence, for a long time; then applause that won’t stop)'],
        ['boem', 'จบแล้ว ...เพลง', 'It’s finished. ...The song.'],
        ['boem', 'มีคนฟัง ...มันเลยจบ', 'Someone listened. ...So it could end.'],
      ),
      ride('motorbike', 'mahasarakham-road', { as: 'boembike', with: 'boem' }),
      go('boem-home', { by: 'motorbike', r: 12, stop: true, goal: ['ไปส่งเบิ้มที่บ้าน', 'Take Boem home'], music: 'khaen', talk: [
        [['tonkhao', '(วิทยุ) เบิ้ม พูดอะไรหน่อยสิ', '(radio) Boem, say something.', { at: 0.1 }], ['boem', '...', '...', { wait: 2 }]],
        [['boem', 'ลมตรงนี้ ...คีย์ลา', 'The wind just here. ...It’s in A.', { at: 0.4 }]],
        [['boem', 'เลี้ยวซ้าย ...บ้านผมไฟเปิดอยู่ แม่รอ', 'The light’s on. ...My mother waited up.', { at: 0.75, mood: 'soft' }]],
      ] }), // prettier-ignore
      say(
        [
          'boem',
          'ผมมีอีกเพลง เริ่มไว้แล้ว ชื่อ "คนมาส่ง" วันหลังมาฟังนะครับ',
          'I’ve begun another. “The One Who Drove Me Home”. Do come and hear it.',
        ],
        ['tonkhao', '(วิทยุ) ...นั่นสิบเจ็ดคำ!', '(radio) ...That was FOURTEEN WORDS!'],
      ),
    ],
  }),
  side({
    id: 'side/loei',
    name: ['เดินขบวนผีตาโขน', 'Walk in a Ghost Mask Parade'],
    about: ['หน้ากากผีตาโขน ทาสีไปครึ่งเดียว ยิ้มครึ่งปาก', 'A Phi Ta Khon ghost mask, painted halfway. It smiles on one side.'],
    at: 'dansai-shed',
    who: 'khon',
    minutes: 2,
    items: ['loei'],
    gives: { baht: 600, stamp: 'phi-ta-khon', outfit: 'ghost-mask' },
    steps: [
      meet('khon', 'dansai-shed', ['หาคนทำหน้ากากที่ด่านซ้าย', 'Find the mask maker in Dan Sai'], [
        ['khon', 'อันนี้เริ่มไว้กับพ่อ ปีนั้นพ่อไม่ได้อยู่ทาอีกครึ่ง', 'I started this with my dad. He didn’t get to paint the other half.', { act: 'take' }],
        ['khon', 'บ่ายนี้ขบวนออก มันควรได้เดิน แต่ในขบวนทุกคนหน้าเป็นผีหมด', 'The parade’s out this afternoon. It should walk. But everybody in it is a ghost.'],
        ['khon', 'หาพี่สาวฉันให้ที เธอมีสีแดง หน้ากากเขางอ', 'Help me find my sister. She’s got the red paint. Crooked horns.', { act: 'point' }],
      ], { scene: { at: 'dansai-shed', cast: { khon: [0.7, 1.5, 205] }, you: [-0.6, 0.1, 25], hour: 14.6, sky: 'clear', shots: {
        0: ['spot', [-3.4, -3.4, 1.9], [0.6, 5, 1.2], 44, 0.5], 1: ['close', 'khon'], 2: ['two', 'khon', 'you'],
      } } }), // prettier-ignore
      // from here on it is the day of the feast, four in the afternoon: js/th/dan-sai-feast
      find(['dansai-ghost-1', 'dansai-ghost-2', 'dansai-ghost-3', 'dansai-ghost-4'], { feast: 'dan-sai', is: 'dansai-ghost-4', by: 'foot', r: 4, with: 'khon', goal: ['หาผีที่เขางอ ในขบวนรอบโบสถ์', 'Find the ghost with crooked horns, round the temple'], music: 'ghosts', lines: {
        'dansai-ghost-1': [['crowd', 'แบร่!! ...ไม่ใช่ครับ ผมเป็นครูพละ', 'BOO!! ...No, sorry. I’m the PE teacher.']],
        'dansai-ghost-2': [['crowd', '(ผีสามตัวถ่ายรูปกับคุณ แล้วเดินจากไป)', '(three ghosts take a selfie with you and leave)']],
        'dansai-ghost-3': [['crowd', 'เขางอเหรอ ทุกปีก็มีสักคนเดินชนเสา', 'Crooked horns? Every year somebody walks into a post.']],
      } }), // prettier-ignore
      scene(
        { at: 'dansai-ghost-4', feast: 'dan-sai', cast: { khwan: [0.8, 1.9, 200, 'ghost'], khon: [-1.7, 1.2, 60] }, you: [-0.5, 0, 20], shots: {
          0: ['spot', [1.9, -1.1, 1.5], [0.7, 1.9, 1.45], 40, 0.5], 1: ['close', 'khwan'], 2: ['two', 'khwan', 'khon'], 3: ['spot', [0.2, 2.3, 1.55], [-1.7, 1.2, 1.5], 30, 0.2], 4: ['close', 'khwan'],
        } },
        ['khwan', '(กระดิ่งดัง) แบร่... อ้าว โขน', '(all bells) BOO! ...Oh. Khon.'],
        ['khwan', '(ถอดหน้ากาก) เอามา ฉันจำได้ว่าพ่อจะยิ้มยังไง', '(takes the mask off) Give it here. I remember how Dad would have smiled it.', { act: 'stand', wait: 1.8 }],
        ['khwan', '(ทาสีแดง ทีเดียวจบ)', '(red paint, one single stroke)', { act: 'paint', look: 'khon', wait: 2.6 }],
        ['khon', '...ใช่เลย', '...That’s it. That’s the one.', { mood: 'soft', wait: 2 }],
        ['khwan', 'ใส่สิ วันนี้พ่อเดินกับเรา', 'Put it on. Dad walks with us today.', { look: 'khon' }],
      ), // prettier-ignore
      // up the lane and back again: straight to the ring it is sixteen metres, and nobody has said a word by then
      go('dansai-ghost-2', { feast: 'dan-sai', by: 'foot', r: 5, with: ['khon', 'khwan'], goal: ['เดินไปกับขบวนผี', 'Walk with the ghosts'], music: 'ghosts', talk: [
        [['crowd', '(กระดิ่งควายดังทั้งถนน)', '(cowbells ring the whole length of the lane)', { at: 0.05 }]],
      ] }), // prettier-ignore
      go('dansai-ring', { feast: 'dan-sai', by: 'foot', r: 5, with: ['khon', 'khwan'], goal: ['เดินกับขบวนผีกลับไปหน้าวัด', 'Walk with the ghosts to the front of the temple'], music: 'ghosts', talk: [
        [['khwan', 'พ่อเดินเร็วกว่านี้นะ', 'Dad was faster than this.', { at: 0.02 }], ['khon', 'พ่อเดินชนเสานะ', 'Dad walked into a post.']],
      ] }), // prettier-ignore
      scene(
        { at: 'dansai-ring', feast: 'dan-sai', without: ['khon', 'khwan'], cast: { khon: [0.9, 2.6, 190, 'ghost'], khwan: [-1.2, 2.9, 165, 'ghost 2'] }, you: [-0.1, 0, 10], music: 'ghosts', shots: {
          0: ['spot', [-2.6, -1.6, 1.7], [0.4, 3.4, 1.3], 46, 0.6], 1: ['spot', [0.35, -0.2, 1.8], [0.9, 2.6, 1.72], 36, 0.3], 2: ['spot', [2.8, -3.6, 2.2], [-0.4, 6, 1.4], 50, 0.8],
        } },
        ['khwan', 'ดูสิ มันยิ้มเต็มปากแล้ว', 'Look at that. The whole smile.'],
        ['khon', '(เสียงอู้อี้ในหน้ากาก) ...ขอบคุณนะ', '(from inside the mask) ...Thank you.', { wait: 2.2, mood: 'soft' }],
        ['khon', 'เห็นเสาไหม ...ฉันมองไม่เห็นอะไรเลย', 'Is there a post? ...I can’t see a thing in here.', { wait: 2.6 }],
      ), // prettier-ignore
    ],
  }),
  side({
    id: 'side/sakon',
    name: ['นำขบวนแห่ดาว', 'Lead the Star Parade'],
    about: ['ดาวกระดาษดวงใหญ่ ก่อนวันแห่ดาวที่ท่าแร่', 'A great paper star, on the eve of the Star Parade in Tha Rae.'],
    at: 'tharae-church',
    who: 'star',
    minutes: 9,
    items: ['sakonnakhon'],
    parade: { car: 'starcar', way: ['tharae-church', 'tharae-lake'], water: [384930, 394712], out: [-0.28, -0.96] },
    gives: { baht: 600, stamp: 'tha-rae' },
    steps: [
      meet('star', 'tharae-church', ['เอาดาวไปคืนที่ท่าแร่', 'Take the star back to Tha Rae'], [
        ['star', 'ดาวของตา! ท่านทำจากไม้ไผ่กับกระดาษว่าว', 'Grandpa’s star! He made it from bamboo and kite paper.', { act: 'take' }],
        ['star', 'หมู่บ้านเรามาจากเวียดนามร้อยกว่าปีแล้ว ล่องแพข้ามหนองหารมา', 'Our people came from Vietnam long ago. They crossed the lake on a raft.'],
        ['star', 'กลางคืน ไม่มีแผนที่ ดูดาวดวงเดียว', 'At night, no map. They followed one star.', { mood: 'soft' }],
        ['star', 'คืนนี้ต้องนำขบวน ช่วยขับที เบา ๆ มันบอบบางกว่าเค้ก', 'It should lead the parade tonight. Drive it, please. It’s frailer than a cake.'],
      ], { scene: { hour: 18.4, sky: 'clear' } }), // prettier-ignore
      ride('pickup', 'tharae-road', { as: 'starcar', with: 'star' }),
      go('tharae-lake', { by: 'pickup', carry: 'star', r: 14, goal: ['นำขบวนดาวไปริมหนองหาร', 'Lead the star parade down to the lake'], music: 'stars', keep: [0, 32], talk: [
        [['star', 'ช้า ๆ ข้างหลังมีดาวอีกสองร้อยดวง', 'Slowly. There are two hundred stars behind us.', { at: 0.1 }]],
        [['tonkhao', '(วิทยุ) หนูเห็นจากแผนที่เลย เหมือนฟ้ากลับหัว', '(radio) I can see it on the map. The sky’s upside down.', { at: 0.6 }]],
      ] }), // prettier-ignore
      off(),
      scene(
        { at: 'tharae-shore', cast: { star: [0.7, 0.4, 0] }, you: [-0.6, 0, 0], hour: 18.6, sky: 'clear', music: 'stars', shots: {
          0: ['spot', [0.4, -4.6, 2.1], [-0.5, 40, 1.2], 46, 0.5], 1: ['spot', [13, -8.5, 1.5], [-12, -14, 2.5], 44, 0.5], 2: ['close', 'star'], 3: ['spot', [0.2, -2.6, 1.9], [0, 60, 2.5], 38, 0.6],
        } },
        ['star', 'ทุกบ้านทำมาคนละดวง ปล่อยลงน้ำก่อนมืด', 'Every house made one. They let them out before dark.'],
        ['star', 'ตาบอกว่าทำใหญ่ ๆ ไว้', 'Grandpa said, make ours big.'],
        ['star', 'เผื่อมีใครยังอยู่กลางน้ำ', 'In case someone’s still out on the water.', { mood: 'soft' }],
        ['star', '...จะได้รู้ว่าถึงบ้านแล้ว', '...So they’d know they were home.', { mood: 'soft', wait: 3.2 }],
      ), // prettier-ignore
    ],
  }),
  side({
    id: 'side/nakhonphanom',
    name: ['จุดตะเกียงเรือไฟ', 'Light the Lamps on a Fire Boat'],
    about: ['ตะเกียงน้ำมันดวงเล็ก หนึ่งในหนึ่งหมื่นดวงของเรือไฟ', 'One small oil lamp, of the ten thousand on a fire boat.'],
    at: 'nkp-bank',
    who: 'fai',
    minutes: 1,
    items: ['nakhonphanom'],
    gives: { baht: 600, stamp: 'fire-boats' },
    steps: [
      meet('fai', 'nkp-bank', ['คืนตะเกียงให้แม่ใหญ่ไฟ', 'Return the lamp to Mae Yai Fai'], [
        ['fai', 'ดวงนี้ตรงตาพญานาค! ปีนั้นพญานาคเลยขยิบตา', 'This was the Naga’s eye! That year it went by winking.', { act: 'take' }],
        ['fai', 'หมื่นดวง จุดด้วยมือ ต้องเสร็จก่อนน้ำพาไป', 'Ten thousand, each lit by hand, before the river takes her.'],
        ['fai', 'แต่ก่อนแม่ฉันจุดตา แล้วก็ฉัน ...ปีนี้ตาเจ้า', 'My mother used to light the eye. Then I did. ...This year it’s you.', { mood: 'soft' }],
        ['fai', 'ลงเรือไปจุดดวงสุดท้ายให้แหน่ เข่าแม่ใหญ่บ่ลอยแล้ว', 'Go and light the last one for me. My knees don’t float any more.', { act: 'give' }],
      ], { scene: { at: 'nkp-bank', cast: { fai: [0.75, 1.3, 205] }, you: [-0.55, 0.1, 25], hour: 18.75, sky: 'clear', shots: {
        0: ['spot', [2.6, -4.4, 1.9], [-4, 40, 3.2], 46, 0.4], 1: ['spot', [0, 48, 3], [-1, 101, 7.4], 44, 2], 2: ['close', 'fai'], 3: ['two', 'fai', 'you'],
      } } }), // prettier-ignore
      ride('longtail', 'nkp-water', { as: 'lamp' }),
      go('nkp-fireboat', { by: 'longtail', r: 20, open: true, carry: 'lamp', goal: ['พาตะเกียงไปที่เรือไฟ', 'Take the lamp out to the fire boat'], music: 'river', stop: true }), // prettier-ignore
      find(['nkp-tail', 'nkp-lee'], {
        all: true,
        by: 'longtail',
        r: 16,
        goal: ['ลมเป่าดับไปบ้าง วนรอบเรือ จุดให้ครบ', 'The wind blew some out. Sail round her and light them.'],
        lines: {
          'nkp-tail': [['fai', '(ตะโกน) หางแล้ว! ...พญานาคบ่มีหางกะคืองู', '(shouting) The tail! ...A Naga with no tail is a snake!']],
          'nkp-lee': [['fai', '(ตะโกน) ฝั่งนู้นกะต้องจุด! ลาวเพิ่นเบิ่งอยู่!', '(shouting) The far side too! They’re watching from Laos!']],
        },
      }),
      hold(3, {
        at: 'nkp-eye',
        r: 20,
        still: true,
        goal: ['ดวงสุดท้าย: ตาพญานาค', 'The last one: the Naga’s eye'],
        bar: ['จุดไฟ', 'Lighting'],
      }),
      scene(
        {
          at: 'nkp-bank',
          cast: { fai: [0.7, 1.5, 80] },
          you: [-0.6, 1.4, 95],
          hour: 18.9,
          sky: 'clear',
          shots: {
            0: ['spot', [-14, 78, 9.5], [-13.8, 101, 11], 40, 1],
            1: ['spot', [0.6, -4.8, 2], [0.4, 60, 4], 50, 0.4],
            2: ['two', 'fai', 'you'],
            3: ['spot', [-7, 52, 2.2], [-1, 101, 7.6], 48, 3],
          },
        },
        ['crowd', '(ดวงสุดท้ายติดแล้ว)', '(the last one catches)', { wait: 4, cue: 'fireboat' }],
        ['fai', 'สองตาแล้ว! ...เบิ่งดี ๆ เขามองกลับมา', 'Now it can see! ...Look properly. It’s looking back.', { wait: 3.2 }],
        [
          'fai',
          'สี่สิบปี จุดให้คนอื่นเบิ่ง ...คืนนี้ได้นั่งเบิ่งเอง',
          'Forty years I’ve lit it for others. Tonight I get to sit and look.',
          { mood: 'soft', act: 'sit' },
        ],
        ['fai', 'บ่ต้องเว้าอีหยัง ...เบิ่งซื่อ ๆ', 'No need to say anything. ...Just look.', { wait: 5 }],
      ),
    ],
  }),
  side({
    id: 'side/ubon',
    name: ['อย่าให้นางฟ้าเทียนละลาย', 'Keep a Wax Angel From Melting'],
    about: [
      'ชิ้นส่วนต้นเทียนพรรษา แกะเป็นหน้านางฟ้า แดดสี่สิบองศา',
      'A piece of a great wax carving: an angel’s face. It’s forty degrees out.',
    ],
    at: 'ubon-workshop',
    who: 'thian',
    minutes: 5,
    items: ['ubonratchathani'],
    gives: { baht: 600, stamp: 'candle-parade' },
    steps: [
      meet('thian', 'ubon-workshop', ['เอาหน้านางฟ้าไปหาช่างเทียน', 'Take the angel’s face to Chang Thian'], [
        ['thian', 'หน้านาง! ...อย่ายืนกลางแดด! เข้ามา! เข้ามา!', 'Her face! ...Not in the SUN! Come in! Come in!', { act: 'beckon' }],
        ['thian', 'ขบวนออกบ่ายสาม ตัวเธออยู่ทุ่งศรีเมืองแล้ว สภาพเดียวกับตัวนี้', 'Parade’s at three. She’s at Thung Si Mueang already. Looking like this one.'],
        ['thian', 'ไปทีละร่ม ร่มไม้ถึงร่มไม้ อย่าอยู่กลางแดดนาน', 'Go from shade to shade. Don’t linger in the open.'],
      ], { scene: { at: 'ubon-workshop', cast: { thian: [-0.9, 1.4, 200] }, you: [0.5, 0, 340], hour: 13.6, sky: 'clear', shots: {
        0: ['spot', [2.6, -3.6, 1.8], [-1.4, 3, 1.15], 52, 0.3], 1: ['spot', [-0.6, 0.6, 1.5], [-2, 3.8, 1.6], 42, 0.3], 2: ['close', 'thian'],
      } } }), // prettier-ignore
      ride('tuktuk', 'ubon-road', { as: 'waxtuk' }),
      go('ubon-shade-1', { by: ['tuktuk', 'flytuk'], r: 13, time: 100, goal: ['ไปร่มแรก', 'To the first shade'], music: 'race', oops: { time: ['จมูกเริ่มย้อย! กลับไปแช่เย็นก่อน', 'Her nose is going! Back to the fridge.'] } }), // prettier-ignore
      go('ubon-shade-2', { by: ['tuktuk', 'flytuk'], r: 13, time: 100, goal: ['ร่มที่สอง', 'The second shade'], talk: [['thian', '(วิทยุ) พูดกับเธอด้วยนะ ใจเย็น ๆ อะไรแบบนั้น', '(radio) Talk to her. Tell her to stay cool. That kind of thing.']], oops: { time: ['คิ้วไปแล้ว! เริ่มใหม่!', 'There go the eyebrows! Again!'] } }), // prettier-ignore
      go('ubon-parade', { by: ['tuktuk', 'flytuk'], r: 14, time: 110, goal: ['ไปทุ่งศรีเมือง', 'To Thung Si Mueang'] }),
      scene(
        {
          at: 'ubon-float',
          cast: { thian: [-0.9, 1.6, 20] },
          you: [0.7, 1.1, 350],
          hour: 15,
          sky: 'clear',
          shots: {
            0: ['spot', [2.2, 1.4, 3.3], [0.05, 6, 3.72], 24, 0.25],
            1: ['spot', [-3.6, -6.5, 1.5], [-1, 6, 3.4], 58, 0.6],
            2: ['close', 'thian'],
            3: ['spot', [7.5, -5, 2.4], [-3.4, 6.4, 3.7], 56, 1.2],
          },
        },
        ['crowd', 'ติดหน้าแล้ว! ...ยิ้มด้วย!', 'Her face is on! ...She’s smiling!', { wait: 3 }],
        ['thian', 'ฉันแกะให้เธอหน้าเฉยนะ', 'I carved her solemn, you know.'],
        ['thian', '...แดดมันแก้ให้', '...The sun corrected me.', { mood: 'soft' }],
        ['thian', 'ปีหน้าจะแกะให้ยิ้มตั้งแต่แรก', 'Next year she smiles from the start.', { wait: 3.4 }],
      ),
    ],
  }),
  side({
    id: 'side/surin',
    name: ['เดินเล่นกับช้าง', 'Walk With an Elephant'],
    about: ['กระดิ่งช้างหนึ่งใบ เจ้าของสูงสองเมตรครึ่ง ใจดี เดินช้า', 'An elephant’s bell. The owner is eight feet tall, kind, and slow.'],
    at: 'surin-village',
    who: 'bunlai',
    minutes: 5,
    items: ['surin'],
    gives: { baht: 600, stamp: 'surin' },
    steps: [
      meet('bunlai', 'surin-village', ['พบลุงบุญที่หมู่บ้านช้าง', 'Meet Uncle Bun in the elephant village'], [
        ['bunlai', 'กระดิ่งของพังบุญมี หายไป เขาไม่ยอมเดินนำอีกเลย', 'Bun Mi’s bell. Since it went she hasn’t cared to walk in front.'],
        ['bunlai', 'บ้านเราไม่ขี่แล้ว เราเดินข้าง ๆ เขาเลือกทางเอง', 'We don’t ride any more. We walk beside. She picks the way.', { mood: 'soft' }],
        ['bunlai', 'ไปอาบน้ำที่แม่น้ำด้วยกัน อย่าเดินหน้า อย่าชิด อย่ารีบ', 'Come down to the river for her bath. Not in front, not too close, no hurry.'],
      ], { scene: { hour: 15.8 } }), // prettier-ignore
      follow('elephant', ['surin-village', 'surin-path-1', 'surin-river'], { kind: 'elephant', driver: 'elephant', with: 'bunlai', by: 'foot', pace: 1.6, start: 9, stops: [[0.3, 7]], shy: 3.5, lose: 60, goal: ['เดินไปกับพังบุญมี', 'Walk along with Bun Mi'], music: 'quiet', talk: [
        [['bunlai', 'หยุดดมต้นนั้นทุกวัน เพื่อนเขาเคยอยู่ตรงนั้น', 'She stops at that tree every day. A friend of hers used to stand there.', { at: 0.27 }]],
        [['bunlai', 'หูโบกแปลว่าสบายใจ หูกางแปลว่าเราควรสบายใจน้อยลง', 'Ears flapping: she’s content. Ears wide: we should be less so.', { at: 0.45 }]],
        [['bunlai', 'เห็นไหม นำแล้ว ...ได้ยินกระดิ่งไหม', 'There. She’s leading. ...Do you hear the bell?', { at: 0.8 }]],
      ], oops: { seen: ['ชิดไป เขาขอที่หายใจหน่อย', 'Too close. She’d like some room.'] } }), // prettier-ignore
      scene(
        { at: 'surin-river', hour: 16.4, you: [4.4, 0.6, 62], cast: { bunlai: [4.2, 2.5, 66] }, bath: [13, 5, 205], shots: {
          0: ['spot', [16.5, -9, -2.5], [10.5, 5, -2.9], 38, 0.1], 1: ['spot', [9.6, -0.6, -1.4], [4.2, 1.8, -1.9], 42, 0.1],
        } }, // prettier-ignore
        ['bunlai', '(เสียงน้ำ เสียงดังมาก)', '(a splash, a very large one)', { wait: 5.5, cue: 'splash' }],
        ['bunlai', '...เธอเปียกแล้ว แปลว่าเขาชอบ', '...You’re soaked. That means she likes you.'],
      ),
    ],
  }),
  side({
    id: 'side/chaiyaphum',
    name: ['ไล่จับหมวกปลิวลม', 'Chase a Hat in the Wind'],
    about: ['หมวกฟางหนึ่งใบ คืนเจ้าของแล้ว แล้วลมก็มา', 'One straw hat, safely returned. Then came the wind.'],
    at: 'wind-gate',
    who: 'krajiao',
    minutes: 2,
    items: ['chaiyaphum'],
    gives: { baht: 550, stamp: 'siam-tulips' },
    steps: [
      meet('krajiao', 'wind-gate', ['คืนหมวกให้ป้าเจียว', 'Return the hat to Pa Jiao'], [
        ['krajiao', 'หมวกฉัน! ลมพัดไปเมื่อสามปีก่อน คราวนี้จะใส่ให้แน่น', 'My hat! The wind took it three years ago. I’ll hold on this time.', { act: 'take', shot: ['insert', 'hat'] }],
        ['krajiao', '...', '...', { wait: 2.6, cue: 'gust', walk: ['hat', [[0.6, 1.4], [3, 26]], { v: 5 }], shot: ['spot', [-2.4, -3, 1.5], [2.6, 22, 7], 54, 0.5] }],
        ['krajiao', 'ไปอีกแล้ว', 'There it goes.', { act: 'point' }],
      ], { scene: { at: 'wind-gate', cast: { krajiao: [0.8, 1.3, 205] }, you: [-0.4, 0.1, 25], hour: 9.4, sky: 'clear' } }), // prettier-ignore
      ride('motorbike', 'wind-bike', { as: 'hatbike' }),
      chase('hat', ['wind-bike', 'wind-1'], { kind: 'hat', driver: 'hat', by: 'motorbike', pace: 6.5, start: 16, near: 9, hold: 3, goal: ['ไล่หมวก!', 'After that hat!'], music: 'chase', talk: [
        [['krajiao', '(วิทยุ) ลมที่นี่ปั่นไฟฟ้าได้ทั้งจังหวัด หมวกใบเดียวสบายมาก', '(radio) This wind lights half the province. One hat is nothing.', { at: 0.05 }]],
        [['tonkhao', '(วิทยุ) มันเลี้ยวซ้าย หมวกเลี้ยวเป็นด้วยเหรอ', '(radio) It turned left. Can hats TURN?', { at: 0.42 }]],
      ] }), // prettier-ignore
      go('wind-bike', {
        by: 'motorbike',
        r: 14,
        stop: true,
        goal: ['เอาหมวกกลับไป มือหนึ่งจับไว้', 'Back with the hat. Hold it down.'],
      }),
      scene(
        { at: 'wind-gate', cast: { krajiao: [0.8, 1.3, 205] }, you: [-0.4, 0.1, 25], shots: { 0: ['two', 'krajiao', 'you'], 1: ['close', 'krajiao'] } }, // prettier-ignore
        ['krajiao', 'คราวนี้มีเชือก', 'This time I’ve got string.', { act: 'take', wait: 2.4 }],
        ['krajiao', 'ดอกกระเจียวบานปีละสองเดือน ลมมีทั้งปี มาให้ถูกเดือนนะ', 'The tulips bloom two months a year. The wind, twelve. Pick your month.', { mood: 'soft' }],
      ), // prettier-ignore
    ],
  }),
  side({
    id: 'side/buengkan',
    name: ['ขึ้นบันไดไม้ภูทอก', 'Climb Phu Thok Rock'],
    about: [
      'ร่มของพระคันหนึ่ง เจ้าของอยู่บนภูเขาที่มีแต่บันไดไม้',
      'A monk’s umbrella. Its owner lives up a rock with wooden stairs all round.',
    ],
    at: 'phuthok-gate',
    who: 'phuthok',
    minutes: 4,
    items: ['buengkan'],
    gives: { baht: 500, stamp: 'phu-thok' },
    steps: [
      scene(
        { at: 'phuthok-gate', you: [0.5, 0, 0], hour: 16.6, sky: 'clear', music: 'quiet', shots: {
          0: ['spot', [-3.4, -7, 3.4], [6, 200, 50], 50, 0.8], 1: ['spot', [-0.5, 2.6, 1.6], [0.5, 0, 1.55], 34, 0.3],
        } },
        ['tonkhao', '(วิทยุ) ภูทอก เจ็ดชั้น ชาวบ้านกับพระช่วยกันทำบันไดอยู่ห้าปี', '(radio) Phu Thok. Seven levels. The stairs took monks and villagers five years.', { wait: 3 }],
        ['tonkhao', '(วิทยุ) ที่นี่เขาขอความเงียบ หนูจะเงียบ ...เริ่มเลย', '(radio) They ask for quiet here. I’ll be quiet. ...Starting now.'],
      ), // prettier-ignore
      go('phuthok-foot', { by: 'foot', way: 'phuthok-gate', r: 5, goal: ['ขึ้นบันไดไม้ไปที่เชิงผา', 'Up the plank steps to the foot of the rock'], music: 'quiet' }), // prettier-ignore
      go('phuthok-4', { by: 'foot', way: 'phuthok-foot', r: 3, goal: ['ขึ้นไปชั้นสี่ เงียบ ๆ', 'Up to the fourth level, quietly'], music: 'none', hush: 3.4, oops: { woke: ['เสียงฝีเท้าดังไปทั้งภู เดินช้า ๆ นะ', 'The whole rock heard your feet. Walk slowly.'] } }), // prettier-ignore
      go('phuthok-4b', { by: 'foot', way: 'phuthok-4', r: 3, goal: ['เลียบหน้าผาไปหาบันไดถัดไป', 'Along the cliff to the next stairs'], music: 'none', hush: 3.4, oops: { woke: ['เสียงฝีเท้าดังไปทั้งภู เดินช้า ๆ นะ', 'The whole rock heard your feet. Walk slowly.'] }, talk: [
        [['tonkhao', '(กระซิบ) ชั้นสี่ ...หนูไม่ได้พูดนะ', '(whispers) Level four. ...That wasn’t me.', { at: 0.3 }]],
      ] }), // prettier-ignore
      go('phuthok-5', { by: 'foot', way: 'phuthok-4b', r: 2.5, goal: ['ขึ้นไปชั้นห้า', 'Up to the fifth level'], music: 'none' }), // prettier-ignore
      go('phuthok-chapel', { by: 'foot', way: 'phuthok-5', r: 4, goal: ['ข้ามสะพานไปหาหลวงตา', 'Cross the bridge to the old monk'], music: 'quiet' }), // prettier-ignore
      meet('phuthok', 'phuthok-chapel', ['ข้ามสะพานไปหาหลวงตา', 'Cross the bridge to the old monk'], [
        ['phuthok', 'ร่มอาตมา ...ให้คนยืมไปวันฝนตก', 'My umbrella. ...I lent it to someone in the rain.'],
        ['you', '(วางร่มลงบนผ้าตรงหน้าท่าน)', '(lays it down on the cloth in front of him)', { act: 'kneel', wait: 2.4 }],
        ['phuthok', 'เขาไม่ได้เอามาคืน แปลว่าเขาไม่เปียก ดีแล้ว', 'It never came back. So they stayed dry. That was good.', { mood: 'soft', wait: 2.4 }],
        ['phuthok', 'ขึ้นมาถึงนี่ เหนื่อยไหม', 'Was it hard, coming up?', { look: 'you' }],
        ['phuthok', 'ขาลงง่ายกว่า แต่คนลืมดูวิว', 'Going down is easier. People forget to look.'],
      ], { scene: { at: 'phuthok-chapel', cast: { phuthok: [1.9, 1.9, 235, 'lap'] }, you: [0.5, 0.9, 55, 'kneel'], hour: 17.3, quick: 20, shots: {
        0: ['spot', [-1.5, -2.2, 1.7], [1.3, 1.6, 0.7], 44, 0.4], 1: ['spot', [-0.9, 3.1, 1.2], [1.1, 1.3, 0.75], 44, 0.3], 2: ['close', 'phuthok'], 3: ['over', 'you', 'phuthok'], 4: ['close', 'phuthok'],
      } } }), // prettier-ignore
      photo('phuthok-view', { from: 'phuthok-chapel', r: 14, hour: 17.6, goal: ['มองออกไปจากหน้าผา', 'Look out from the cliff'], music: 'quiet' }), // prettier-ignore
    ],
  }),
];
