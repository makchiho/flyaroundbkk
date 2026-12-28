// The north, off the main line: tea, candles under water, indigo, a town where nobody lies, a coconut, a flying supper, cabbages.
import { go, ride, leap, photo, cook, say, meet, scene, choose, label, jump, find, off } from '../steps.js';
const side = (m) => ({ line: 'side', after: ['bkk/stool'], online: { n: [1, 4], how: 'together' }, ...m });
export default [
  side({
    id: 'side/chiangrai',
    name: ['ขับรถไม่ให้ชาหก', 'Drive Without Spilling the Tea'],
    about: [
      'กระติกน้ำชาหนึ่งใบ ใครขับรถแล้วชาไม่กระเพื่อม ถือว่าผ่าน',
      'One tea flask. Drive so that the tea lies still and you have passed.',
    ],
    at: 'salong-low',
    who: 'ami',
    minutes: 4,
    items: ['chiangrai'],
    gives: { baht: 600, stamp: 'mae-salong', outfit: 'tea-hat' },
    steps: [
      meet('ami', 'salong-low', ['คืนกระติกให้อาหมี่ที่ไร่ชา', 'Return the flask to A-Mi in the tea hills'], [
        ['ami', 'กระติกพ่อ! พ่อสอนฉันขับรถด้วยใบนี้', 'Dad’s flask! He taught me to drive with it.', { act: 'take' }],
        ['ami', 'รินชาจนเต็ม วางบนคอนโซล ขับไปโรงชาของพ่อ หกเมื่อไหร่ เริ่มใหม่', 'Fill a cup, stand it on the dash, drive to Dad’s tea house. Spill, start over.'],
        ['ami', 'ฉันสอบตกสี่สิบรอบ ตอนนี้ขนชาส่งทั้งดอย เธอลองไหม', 'I failed forty times. Now I haul for the whole mountain. Want a go?', { look: 'you' }],
      ], { scene: { hour: 7, sky: 'haze' } }), // prettier-ignore
      ride('pickup', 'salong-truck', { as: 'tea', with: 'ami' }),
      go('salong-yard', { by: 'pickup', carry: 'tea', r: 16, goal: ['ขับไปโรงชา อย่าให้ชาหก', 'To the tea house. Don’t spill the tea.'], music: 'mountain', talk: [
        [['ami', 'มองไกล ๆ มือเบา ๆ รถมันไปตามตา', 'Look far, hold light. The car goes where you look.', { at: 0.1 }]],
        [
          ['ami', 'คนถามว่าชุดนี้ใส่ให้นักท่องเที่ยวดูเหรอ', 'People ask if I wear this for the tourists.', { at: 0.4 }],
          ['ami', 'วันนี้วันเกิดยาย ฉันใส่ให้ยายดู', 'It’s my gran’s birthday. I’m wearing it for her.'],
        ],
        [['ami', 'โค้งสุดท้าย พ่อเรียกว่าโค้งขอโทษ', 'Last bend. Dad called this one the Apology.', { at: 0.8 }]],
      ], oops: { spill: ['ชาอู่หลงบนคอนโซล รอบที่หนึ่งในสี่สิบ', 'Oolong on the dashboard. One down, thirty-nine to go.'] } }), // prettier-ignore
      scene(
        { at: 'salong-terrace', cast: { ami: [0.9, 1.5, 200, 'lean'] }, you: [-0.5, 0.9, 20], hour: 7.2, quick: 8, music: 'wonder', shots: {
          0: ['spot', [-5.5, -5.5, 2.3], [3, 12, 0.2], 46, 0.7], 1: ['two', 'ami', 'you'], 2: ['spot', [-0.6, 1.9, 2.1], [14, 12, -0.6], 38, 0.5],
        } },
        ['ami', '(ดื่มรวดเดียว) ...ไม่หกสักหยด', '(drinks it in one) ...Not a drop.'],
        ['ami', 'พ่อว่าถ้าเจอคนขับแบบนี้ ให้เขายืมรถได้', 'Dad said: if you meet someone who drives like that, lend them the car.'],
        ['ami', 'แถวล่างสุดนั่นยายปลูก ปีนี้แปดสิบสอง ยังเก็บเองอยู่', 'Gran planted that lowest row. She’s eighty-two and still picks it herself.', { act: 'point' }],
      ), // prettier-ignore
    ],
  }),
  side({
    id: 'side/phayao',
    name: ['พายเรือเวียนเทียนกลางกว๊านพะเยา', 'Row a Candle Boat at Phayao'],
    about: [
      'กลางกว๊านพะเยามีวัดอยู่ใต้น้ำ ปีละสามคืน คนพายเรือเวียนเทียน',
      'A temple lies under Phayao’s lake. Three nights a year they circle it by boat.',
    ],
    at: 'kwan-pier',
    who: 'pon',
    minutes: 6,
    items: ['phayao'],
    gives: { baht: 600, stamp: 'kwan-phayao' },
    steps: [
      meet('pon', 'kwan-pier', ['คืนตะเกียงให้ลุงปอน', 'Return the lantern to Uncle Pon'], [
        ['pon', 'ตะเกียงหัวเรือ! คืนนี้คืนเพ็ญพอดี', 'My bow lantern! And it’s full moon tonight.', { act: 'take' }],
        ['pon', 'ใต้น้ำนั่นมีวัด ห้าร้อยปีแล้ว น้ำท่วมปี 2484', 'There’s a temple under there, five hundred years old. Flooded in 1941.'],
        ['pon', 'พระท่านกลับขึ้นมาแล้ว เราก็พายเรือเวียนเทียนให้ท่าน', 'The Buddha came up again. So we circle him by boat, with candles.', { mood: 'soft' }],
        ['pon', 'พายช้า ๆ เทียนดับง่ายกว่าคนน้อยใจ', 'Row slowly. A candle goes out faster than a proud man.'],
      ], { scene: { hour: 18.4, sky: 'clear' } }), // prettier-ignore
      leap('kwan-water', {
        by: 'rowboat',
        with: 'pon',
        hour: 18.6,
        title: ['กลางกว๊านพะเยา', 'Out on Kwan Phayao', 'วัดติโลกอาราม / Wat Tilok Aram'],
      }),
      go('kwan-1', { by: 'rowboat', r: 16, carry: 'candle', goal: ['พายไปหาแสงเทียนรอบวัด', 'Row to the candles round the island'], music: 'quiet', talk: [['pon', '(เบา ๆ) สามรอบนะ รอบหนึ่งให้พระ รอบหนึ่งให้คนที่ไป', '(softly) Three times round. One for the Buddha, one for those who’ve gone.']] }), // prettier-ignore
      go('kwan-2', { by: 'rowboat', r: 16, carry: 'candle', goal: ['เวียนขวารอบวัดกลางน้ำ', 'Clockwise, round the island'], talk: [['pon', 'รอบที่สาม ให้ใครก็ได้ ไม่ต้องบอก', 'The third is for whoever you like. You needn’t say.']] }), // prettier-ignore
      go('kwan-3', {
        by: 'rowboat',
        r: 16,
        carry: 'candle',
        goal: ['รอบแรก ชิดขวาไว้', 'The first time round. Keep the altar on your right.'],
      }),
      go('kwan-1', { by: 'rowboat', r: 16, carry: 'candle', goal: ['รอบที่สอง', 'The second time round'], talk: [['pon', '(เบา ๆ) ตอนฉันเด็ก หน้าน้ำแล้งยังเห็นยอดเจดีย์', '(softly) When I was a boy, in dry years you could see the tip of the spire.']] }), // prettier-ignore
      go('kwan-2', { by: 'rowboat', r: 16, carry: 'candle', goal: ['รอบที่สาม อีกนิดเดียว', 'The third. Nearly there.'] }),
      leap('kwan-altar', { by: 'foot', title: ['ขึ้นเกาะ', 'Ashore on the island', 'หลวงพ่อศิลา / Luang Pho Sila'] }),
      scene(
        {
          at: 'kwan-altar',
          cast: { pon: [1.05, 0.35, -12, 'kneel'] },
          you: [-0.35, 0.5, 6, 'kneel'],
          shots: {
            0: ['spot', [1.6, -5.6, 1.5], [-0.4, 6, 2.1], 46, 0.14],
            1: ['close', 'pon'],
            2: ['spot', [-2.4, 4.6, 1.1], [0.7, -1, 0.9], 50, 0.1],
            3: ['spot', [7, -13, 5.5], [-1.2, 5, 1], 44, 0.16],
          },
          music: 'home',
        },
        ['you', '(วางเทียนลงบนขั้นหิน)', '(sets the candle down on the stone step)', { wait: 4 }],
        ['pon', '...ยังติดอยู่ เก่งมาก', '...Still burning. Well rowed.', { mood: 'soft' }],
        ['pon', 'รอบที่สาม ฉันให้เมียฉัน ให้มาสิบหกปีแล้ว', 'My third is for my wife. Sixteen years now.', { wait: 3 }],
        ['tonkhao', '(วิทยุ) หนูให้รอบที่สามกับแม่ บอกไว้เฉย ๆ', '(radio) I gave my third to Mum. Just so it’s on file.', { wait: 4 }],
      ),
    ],
  }),
  side({
    id: 'side/phrae',
    name: ['ย้อมเสื้อหม้อห้อม', 'Dye a Shirt Blue'],
    about: ['เสื้อหม้อห้อมตัวหนึ่ง ซักมาสามสิบปี ยังตกสีอยู่เลย', 'An indigo shirt, washed for thirty years and still bleeding blue.'],
    at: 'thunghong-lane',
    who: 'mo',
    minutes: 4,
    items: ['phrae'],
    gives: { baht: 500, stamp: 'mo-hom', outfit: 'mo-hom' },
    steps: [
      meet('mo', 'thunghong-yard', ['คืนเสื้อให้ป้าหม้อที่ทุ่งโฮ้ง', 'Return the shirt to Pa Mo in Thung Hong'], [
        ['mo', 'ตะเข็บนี้ฝีมือฉันเอง ตอนยังเย็บเบี้ยว', 'That’s my own seam. From when I still sewed crooked.', { act: 'take' }],
        ['mo', 'ดูมือสิ ไปไหนใครก็รู้ว่ามาจากไหน', 'Look at my hands. Wherever we go, everyone knows where we’re from.'],
        ['mo', 'หม้อครามวันนี้อารมณ์ดี ย้อมใหม่เลย จังหวะต้องได้นะ', 'The vat’s in a good mood today. Let’s dip it again. Mind the rhythm.'],
      ], { hour: 14.6, sky: 'clear', scene: { at: 'thunghong-yard', you: [-0.65, -0.35, 60], cast: { mo: [0.55, 0.3, 240] }, shots: {
        0: ['spot', [2.3, -2.4, 1.5], [-0.5, 1.4, 1.25], 46, 0.35], 1: ['close', 'mo'], 2: ['spot', [-2.6, -2.2, 1.5], [1.2, 2.6, 1.5], 46, 0.25],
      } } }), // prettier-ignore
      cook('indigo', [
        [0, 'left', 'จุ่ม', 'Dip'], [2, 'right', 'บีบ', 'Squeeze'], [3, 'right', 'บีบ', 'Squeeze'], [4, 'up', 'ยก', 'Lift'], [6, 'use', 'รอให้หายใจ', 'Let it breathe'],
        [8, 'left', 'จุ่ม', 'Dip'], [9, 'right', 'บีบ', 'Squeeze'], [10, 'right', 'บีบ', 'Squeeze'], [11, 'up', 'ยก', 'Lift'], [12, 'left', 'สะบัด', 'Shake'], [13, 'right', 'สะบัด', 'Shake'], [15, 'use', 'ตาก', 'Hang'],
      ], { bpm: 84, pass: 0.5, scene: { at: 'thunghong-vat', you: [1.3, 0.05, -20], cast: { mo: [0, 0, 0, 'stir'] } }, shots: {
        0: ['spot', [1.7, 2.35, 1.5], [0.35, 0, 1.0], 48, 0.15], 3: ['spot', [0.55, 2.2, 1.65], [0, 0.85, 0.6], 42, 0.1], 5: ['spot', [-2.3, -2.4, 1.6], [0.6, 0.8, 0.85], 46, 0.3], 8: ['spot', [-0.95, 1.8, 1.25], [0, 0, 1.2], 38, 0.1],
      }, goal: ['ย้อมครามกับป้าหม้อ', 'Dye with Pa Mo'] }), // prettier-ignore
      go('thunghong-line', { by: 'foot', r: 3, carry: 'shirt', goal: ['เอาไปตากที่ราวหน้าบ้าน', 'Hang it on the line out front'] }),
      scene(
        { at: 'thunghong-line', you: [-0.6, -0.1, 25], cast: { mo: [0.75, -0.25, -40] }, shots: { 0: ['spot', [3.4, -2.4, 1.55], [-0.5, 0.8, 1.35], 46, 0.3], 1: ['close', 'mo'], 2: ['spot', [-3.2, -2.9, 1.5], [0.5, 0.6, 1.25], 46, 0.3] } }, // prettier-ignore
        [
          'mo',
          'ขึ้นมาเขียว แล้วพอโดนลมก็น้ำเงิน เห็นกี่ทีก็ยังตกใจ',
          'It comes out green, and then the air turns it blue. It still startles me.',
        ],
        [
          'mo',
          'มือเธอจะน้ำเงินไปสามวัน ถือว่าเป็นญาติ',
          'Your hands will be blue for three days. That makes you family.',
          { mood: 'happy' },
        ],
        [
          'mo',
          'ญาติก็ต้องช่วยงาน เสื้อนักเรียนยี่สิบตัว ส่งก่อนระฆังนะ',
          'Family helps out. Twenty school shirts, please, before the bell.',
          { act: 'give' },
        ],
      ),
      ride('bicycle', 'thunghong-road', { as: 'shirtbike' }),
      go('thunghong-school', { by: 'bicycle', r: 9, time: 300, stop: true, goal: ['ปั่นเอาเสื้อไปส่งโรงเรียน', 'Cycle the shirts to the school'], music: 'errand', talk: [
        [['mo', '(ตะโกนตามหลัง) อย่าจับอะไรขาว ๆ นะ!', '(shouting after you) Don’t touch anything white!', { at: 0.05 }]],
        [['tonkhao', '(วิทยุ) มีคนโทรมาถามว่าใครปั่นจักรยานสีน้ำเงิน', '(radio) Someone’s rung to ask who’s on the blue bicycle.', { at: 0.5 }], ['tonkhao', '(วิทยุ) ...มันเคยเป็นสีขาวใช่ไหม', '(radio) ...It used to be white, didn’t it?']],
      ] }), // prettier-ignore
      scene(
        { at: 'thunghong-school', you: [0, 0, 0], cast: { hom1: [-1.35, 2.3, 170], hom2: [-0.45, 2.5, 176], hom3: [0.5, 2.45, 184], hom4: [1.4, 2.3, 190] }, shots: {
          0: ['spot', [-2.3, -2.9, 1.55], [0.5, 3.4, 1.55], 48, 0.4], 1: ['spot', [-0.4, 0.5, 1.25], [-0.1, 2.5, 1.0], 44, 0.1], 2: ['spot', [2.4, 5.4, 1.5], [-0.4, 0, 1.05], 46, 0.3], 3: ['spot', [-5, -5.5, 2.3], [1, 5, 1.0], 46, 0.8],
        } }, // prettier-ignore
        ['hom1', '(ระฆังดัง) ขอบคุณค่ะ!', '(the bell rings) Thank you!', { act: 'wai' }],
        ['hom2', 'มือพี่ก็น้ำเงินเหมือนผมเลย!', 'Your hands are blue as well. Just like mine!', { act: 'wave' }],
        ['hom3', 'ญาติป้าหม้อแน่ ๆ', 'Must be family of Pa Mo’s.', { mood: 'happy' }],
        ['mo', '(โทรศัพท์) เห็นไหม ใครก็รู้ว่ามาจากไหน', '(on the phone) See? Everyone knows where they’re from.', { mood: 'soft' }],
      ),
    ],
  }),
  side({
    id: 'side/uttaradit',
    name: ['คืนหวีโดยไม่พูดโกหก', 'Return a Comb Without Lying'],
    about: ['ลับแล ใครพูดโกหกต้องออกจากเมือง เขาว่ากันอย่างนั้น', 'In Laplae whoever tells a lie has to leave. So they say.'],
    at: 'laplae-gate',
    who: 'laplae',
    minutes: 1,
    items: ['uttaradit'],
    gives: { baht: 500, stamp: 'laplae' },
    steps: [
      say(
        [
          'tonkhao',
          'เมืองลับแล ป้ายเขียนว่าห้ามพูดเท็จ หนูจะปิดไมค์ไว้ก่อน',
          'Laplae. The sign says no lying. I’m switching off my microphone.',
        ],
        ['tonkhao', '...หนูไม่ได้ปิด นั่นเป็นการทดสอบ', '...I haven’t. That was a test.'],
      ),
      meet('laplae', 'laplae-house', ['พบแม่เฒ่าลับแล', 'Meet the old lady of Laplae'], [
        ['laplae', 'เอาอะไรมาคืน', 'What have you brought me?', { look: 'you' }],
        ['you', 'หวีไม้หนึ่งอัน ฟันหักสามซี่', 'A wooden comb. Three teeth missing.', { act: 'give' }],
      ], { hour: 16.4, sky: 'clear', scene: { at: 'laplae-house', you: [-0.65, -0.35, 60], cast: { laplae: [0.55, 0.3, 240] }, shots: {
        0: ['spot', [2.3, -2.9, 1.5], [-0.5, 1.4, 1.3], 46, 0.3], 1: ['two', 'laplae', 'you'],
      } } }), // prettier-ignore
      choose(
        ['laplae', 'ใครทำหัก', 'Who broke them?'],
        ['มันหักอยู่แล้ว', 'They were like that.', { set: { honest: true }, to: 'true' }],
        ['ฉันนั่งทับซี่ที่สาม', 'I sat on it. The third one’s mine.', { set: { honest: true }, to: 'more' }],
        ['ลิง', 'A monkey.', { set: { honest: false }, to: 'lie' }],
      ),
      label('lie'),
      scene(
        { keep: true, shots: { 0: ['close', 'laplae'], 1: ['close', 'you'] } },
        ['laplae', 'ลิงที่ไหน', 'WHAT monkey?'],
        ['tonkhao', '(วิทยุ) ลพบุรีค่ะ เรื่องจริง แต่คนละชิ้น ขอโทษค่ะ', '(radio) Lopburi, ma’am. True, but about another item. Sorry.'],
      ), // prettier-ignore
      jump('end'),
      label('more'),
      scene({ keep: true, shots: { 0: ['close', 'laplae'] } }, [
        'laplae',
        'ดี ฉันนับไว้แล้วก่อนหาย หักแค่สอง',
        'Good. I counted before I lost it. Only two were missing.',
        { mood: 'happy' },
      ]),
      jump('end'),
      label('true'),
      scene({ keep: true, shots: { 0: ['close', 'laplae'] } }, [
        'laplae',
        'หักอยู่แล้วสอง ซี่ที่สามใหม่เชียว ...แต่เธอก็พูดเท่าที่รู้',
        'Two were. The third’s quite fresh. ...But you said what you knew.',
      ]),
      label('end'),
      scene(
        { keep: true, shots: { 0: ['over', 'you', 'laplae'], 1: ['close', 'laplae'] } },
        [
          'laplae',
          'นิทานว่าพ่อปลอบลูกว่า "แม่มาแล้ว" เลยต้องออกจากเมือง',
          'In the tale a father tells his crying child “Mummy’s here”. He’s sent away.',
        ],
        ['laplae', 'ฉันว่าเขาไม่ได้โกหก เขาแค่พูดเร็วไป', 'I don’t think he lied. I think he was early.', { mood: 'soft', wait: 3 }],
      ), // prettier-ignore
    ],
  }),
  side({
    id: 'side/tak',
    name: ['ลอยกระทงสาย', 'Float a Line of Lights'],
    about: ['กระทงสายเมืองตาก ใช้กะลาพันใบ ขาดอยู่หนึ่ง', 'Tak floats a thousand coconut shells in one long line. It is one short.'],
    at: 'tak-bank',
    who: 'yim',
    minutes: 2,
    items: ['tak'],
    floats: { step: 4, way: [[-152687.6, 346107.6], [-152690, 346104.5], [-152699, 346092], [-152716, 346060], [-152728, 346010], [-152724, 345950], [-152706, 345880], [-152684, 345800], [-152664, 345720], [-152650, 345650]] }, // prettier-ignore
    gives: { baht: 550, stamp: 'krathong-sai' },
    steps: [
      meet('yim', 'tak-bank', ['เอากะลาไปคืนตายิ้มริมแม่น้ำปิง', 'Bring the shell to Ta Yim on the Ping'], [
        ['yim', 'เก้าร้อยเก้าสิบเก้า ...นับกี่ทีก็เท่าเดิม', 'Nine hundred and ninety-nine. ...However I count it.'],
        ['you', '(ยื่นกะลา)', '(holds out half a coconut)', { act: 'give', wait: 1.8 }],
        ['yim', 'พัน!', 'A THOUSAND!', { act: 'raise', wait: 1.6 }],
        ['yim', '...อ้าว ลมเอาไปสามใบ', '...Oh. The wind’s had three of them.', { act: 'point' }],
      ], { scene: { hour: 19, sky: 'clear' } }), // prettier-ignore
      find(['tak-shell-1', 'tak-shell-2', 'tak-shell-3'], { all: true, by: 'foot', r: 4, goal: ['เก็บกะลาที่กลิ้งไปตามตลิ่ง', 'Gather the shells that rolled along the bank'], lines: {
        'tak-shell-1': [['yim', 'ใบนั้นหนีทุกปี ฉันจำหน้าได้', 'That one runs off every year. I know its face.']],
        'tak-shell-2': [['yim', 'เคาะดู ถ้าเสียงใส แปลว่าลอย', 'Tap it. If it rings, it floats.']],
      } }), // prettier-ignore
      say([
        'yim',
        'ครบพัน! ปล่อยทีละใบ เท่า ๆ กัน ห้ามใจร้อน ห้ามใจลอย',
        'A thousand again! One by one, evenly. Don’t hurry. Don’t dream.',
      ]),
      go('tak-water', { by: 'foot', r: 5, goal: ['ลงไปที่ริมน้ำ', 'Down to the water’s edge'] }),
      cook('krathong', Array.from({ length: 14 }, (_, i) => (i === 13 ? [i * 1.5, 'use', 'ใบที่พัน', 'The last'] : [i * 1.5, ['left', 'right'][i % 2], 'ปล่อย', 'Let go'])), { bpm: 60, pass: 0.6, tune: 'krathong', scene: { at: 'tak-water', you: [0, 2.3, -30, 'kneel'], cast: { yim: [-1.35, 1.7, 10, 'kneel'] }, shots: { 0: ['spot', [2.6, -0.4, 1.7], [-3.5, 6.5, -0.6], 46, 0.1] } }, shots: { 0: ['spot', [2.6, -0.4, 1.7], [-3.5, 6.5, -0.6], 46, 0.1] }, goal: ['ปล่อยกะลาทีละใบ เท่า ๆ กัน', 'Let them go, one by one, evenly'], oops: { missed: ['ชนกันเป็นกระจุก ...เหมือนรถติด เอาใหม่', 'They’ve bunched up. ...Like traffic. Again.'] } }), // prettier-ignore
      scene(
        {
          keep: true,
          at: 'tak-water',
          you: [0, 2.3, -30, 'kneel'],
          cast: { yim: [-1.35, 1.7, 10, 'kneel'] },
          shots: {
            0: ['spot', [2.2, -1.2, 2.6], [-14, 9, -0.6], 50, 0.2],
            1: ['spot', [-0.3, 5, 1], [-0.95, 1.8, 0.5], 32, 0.15],
            2: ['spot', [-3, 5, 1.6], [-20, 13, -0.4], 42, 0.4],
          },
        },
        ['yim', 'ดูสิ เส้นเดียว จากมือเราไปถึงโค้งน้ำโน่น', 'Look at that. One line, from our hands to the bend.'],
        [
          'yim',
          'กะลาพวกนี้เหลือจากทำเมี่ยง ของเหลือทั้งนั้น',
          'They’re leftovers, you know. From making snacks. All leftovers.',
          { mood: 'soft' },
        ],
        ['yim', 'แต่จุดไฟแล้ว ใครจะรู้', 'But light them, and who can tell.'],
      ),
    ],
  }),
  side({
    id: 'side/phitsanulok',
    name: ['รับผักบุ้งลอยฟ้า', 'Catch Flying Vegetables'],
    about: [
      'ผักบุ้งไฟแดงที่ข้ามถนนได้ คนรับหายไปเมื่อแปดปีก่อน',
      'Fried greens that cross the street through the air. The catcher quit years ago.',
    ],
    at: 'phitlok-night',
    who: 'gob',
    minutes: 4,
    items: ['phitsanulok'],
    gives: { baht: 500, stamp: 'flying-greens' },
    steps: [
      meet('gob', 'phitlok-night', ['คืนกระทะให้พ่อครัวกบ', 'Return the pan to Chef Gob'], [
        ['gob', 'กระทะของฉัน! น้ำหนักพอดีมือ เหวี่ยงได้สิบสองเมตร', 'My good pan! Perfect balance. Throws twelve metres.', { act: 'take' }],
        ['gob', 'กระทะมี ไฟมี ...ผักบุ้งหมด ไปตลาดให้หน่อย เร็ว ๆ', 'Got the pan. Got the fire. ...Out of greens. Run to the market, would you?', { act: 'point' }],
      ], { scene: { hour: 19.6 } }), // prettier-ignore
      ride('scooter', 'phitlok-kitchen', { as: 'greens' }),
      go('phitlok-greens', { by: 'scooter', r: 11, stop: true, goal: ['ไปเอาผักบุ้งที่ตลาด', 'Fetch the morning glory'], music: 'errand', talk: [['tonkhao', '(วิทยุ) เอากำที่ก้านกลวง มันบินดีกว่า หนูคำนวณแล้ว', '(radio) Hollow stems. They fly better. I’ve done the sums.', { at: 0.3 }]] }), // prettier-ignore
      go('phitlok-kitchen', { by: 'scooter', r: 11, time: 165, carry: 'greens', stop: true, goal: ['เอากลับไปก่อนกระทะไหม้', 'Back before the pan burns'], talk: [['gob', '(โทรศัพท์) ได้ยินเสียงฉ่าไหม นั่นคือเวลา', '(on the phone) Hear that sizzle? That’s the time.', { at: 0.2 }]] }), // prettier-ignore
      off(),
      scene(
        { at: 'phitlok-night', cast: { gob: [0.6, 1.1, 205, 'stand'] }, you: [-0.4, -0.5, 25], shots: { 0: ['two', 'gob', 'you'], 1: ['close', 'gob'] } },
        ['gob', 'คนโยนมี คนรับไม่มี ข้ามถนนไป ยืนตรงนั้น ถือจาน', 'I can throw. Nobody can catch. Go over there, stand still, hold a plate.', { act: 'point' }],
        ['gob', 'กฎข้อเดียว อย่าหลับตา', 'One rule. Don’t close your eyes.'],
      ), // prettier-ignore
      go('phitlok-catch', { by: 'foot', r: 4, load: 'plate', goal: ['ข้ามไปยืนอีกฝั่ง', 'Cross over and take your place'] }),
      cook('catch', [
        [0, 'left', 'ซ้าย', 'Left'], [3, 'right', 'ขวา', 'Right'], [6, 'left', 'ซ้าย', 'Left'], [8, 'up', 'สูง!', 'High!'], [10, 'right', 'ขวา', 'Right'], [11, 'left', 'ซ้าย', 'Left'], [12, 'right', 'ขวา', 'Right'], [13, 'up', 'สูง!', 'High!'], [15, 'use', 'รับ!!', 'CATCH!!'],
      ], { rounds: 3, bpm: 100, pass: 0.5, load: 'plate', throws: ['flyinggreens', 'gob'],
        scene: { at: 'phitlok-catch', cast: { gob: [-3.5, -8.9, 22, 'cook'] }, you: [0, 0, 202], hour: 19.6, ready: 'flyinggreens' },
        shots: { 0: ['over', 'you', 'gob'], 5: ['wide', 'gob'], 9: ['over', 'gob', 'you'], 14: ['over', 'you', 'gob'], 18: ['wide', 'you'], 23: ['over', 'you', 'gob'] }, goal: ['รับผักบุ้งกลางอากาศ', 'Catch the greens in mid-air'], oops: { missed: ['อยู่บนหัว ...อร่อยไหม', 'It’s on your head. ...Any good?'] } }), // prettier-ignore
      scene(
        { at: 'phitlok-catch', cast: { gob: [-0.9, -1.5, 32, 'stand'] }, you: [0, 0, 212], shots: { 0: ['two', 'gob', 'you'], 1: ['over', 'you', 'gob'], 2: ['close', 'gob'] } },
        ['crowd', 'รับได้! ...ไม่หกสักใบ!', 'CAUGHT! ...Not a leaf lost!'],
        ['gob', 'คนรับคนเก่าคือเมียฉัน เขาย้ายไปเปิดร้านฝั่งตรงข้าม', 'My last catcher was my wife. She opened her own place across the road.'],
        ['gob', '...จานเมื่อกี้ลงโต๊ะเขาพอดี', '...That plate just landed on her table.', { mood: 'soft' }],
      ), // prettier-ignore
    ],
  }),
  side({
    id: 'side/sukhothai',
    name: ['ถ่ายรูปวัดเก่าที่สุโขทัย', 'Photograph a Temple in Sukhothai'],
    about: ['ชามสังคโลกครึ่งใบ อายุเจ็ดร้อยปี อีกครึ่งอยู่ที่ไหนสักแห่ง', 'Half a bowl, seven hundred years old. The other half is somewhere.'],
    at: 'sukho-walk',
    who: 'din',
    minutes: 9,
    items: ['sukhothai'],
    gives: { baht: 600, stamp: 'sukhothai' },
    steps: [
      meet('din', 'sukho-walk', ['พบครูดินหน้าเมืองเก่า', 'Meet Kru Din by the old city'], [
        ['din', 'ลายปลา ...ฉันมีหางมันอยู่ที่บ้าน ยี่สิบปีแล้ว', 'A fish. ...I’ve had its tail at home for twenty years.', { act: 'take' }],
        ['din', 'ขอเวลาไปเอา ระหว่างนั้นปั่นดูเมืองสักรอบ', 'Let me fetch it. Take a turn round the ruins meanwhile.'],
        ['din', 'ดูตอนเงาลงน้ำ อย่าดูแต่ข้างบน', 'Look at them in the water, not only above it.'],
      ], { scene: { hour: 16.9, sky: 'clear' } }), // prettier-ignore
      ride('bicycle', 'sukho-gate', { as: 'ruins' }),
      go('sukho-bridge', { by: 'bicycle', r: 9, stop: true, goal: ['ปั่นไปสะพานไม้วัดสระศรี', 'Cycle to the footbridge of Wat Sa Si'], music: 'dusk', talk: [['din', '(วิทยุ) ปั่นรอบนอกนะ ทางเดินข้างในให้เดิน', '(radio) Cycle round the outside. Inside, we walk.']] }), // prettier-ignore
      off({ goal: ['จอดจักรยาน ข้างในเดินเอา', 'Leave the bicycle here. Inside, we walk.'] }),
      photo('sukho-chedi', { from: 'sukho-span', r: 9, hour: 17.6, goal: ['ถ่ายเงาเจดีย์ในน้ำจากกลางสะพาน', 'From the bridge: photograph the stupa in the water'], music: 'dusk' }), // prettier-ignore
      go('sukho-kiln', { by: 'bicycle', r: 13, goal: ['ไปเตาเผาของครูดิน', 'On to Kru Din’s kiln'], talk: [['din', '(วิทยุ) เจอหางปลาแล้ว อยู่ใต้กองใบเสร็จ', '(radio) Found the tail. It was under the receipts.']] }), // prettier-ignore
      scene(
        {
          at: 'sukho-kiln',
          cast: { din: [0.4, 1.6, 200, 'sit'] },
          you: [0, 0, 5],
          shots: { 0: ['insert', 'bowl'], 1: ['close', 'din'] },
        },
        ['din', '(สองชิ้นเข้ากัน แต่มีช่องเล็ก ๆ อยู่ตรงกลาง)', '(the halves meet; there’s one small gap in the middle)', { wait: 3 }],
        [
          'din',
          'ตรงนี้เราจะอุดด้วยดินใหม่ คนละสี ไม่ต้องซ่อน',
          'We’ll fill it with new clay. Another colour. No need to hide it.',
          { mood: 'soft' },
        ],
        ['din', 'เจ็ดร้อยปีหน้า เขาจะได้รู้ว่าเราเคยเจอมัน', 'So that in seven hundred years they’ll know we found it.'],
      ),
    ],
  }),
  side({
    id: 'side/phetchabun',
    after: [], // one of the three that are open from the beginning
    name: ['รถกะหล่ำลงเขา', 'Mountain Truck Run'],
    about: ['ขับรถบรรทุกกะหล่ำสองตันลงจากภูทับเบิกให้ถึงตลาด', 'Drive two tonnes of cabbage down Phu Thap Boek without losing the load.'],
    at: 'thapboek-rows',
    who: 'jai',
    minutes: 7,
    items: ['phetchabun'],
    gives: { baht: 700, stamp: 'thap-boek' },
    steps: [
      meet('jai', 'thapboek-rows', ['คืนกุญแจรถให้จ่ายบนภูทับเบิก', 'Return the truck keys to Jai on Phu Thap Boek'], [
        ['jai', 'กุญแจ! ...ผมสตาร์ตรถด้วยไขควงมาสามปี', 'My keys! ...I’ve been starting it with a screwdriver for three years.', { act: 'take' }],
        ['jai', 'หกพันหัว ปลูกทีละหัว ปู่จำได้ทุกหัว', 'Six thousand heads, planted one by one. My grandad knows them all.', { act: 'point' }],
        ['jai', 'ต้องลงไปก่อนหมอกหมด พี่ขับ ผมจับกะหล่ำ', 'They must be down before the fog lifts. You drive, I’ll hold the cabbages.'],
        ['jai', 'ใช้เกียร์ต่ำ เบรกไหม้มันกลิ่นเหมือนกะหล่ำผัด', 'Low gear. Burning brakes smell just like fried cabbage.'],
      ], { scene: { at: 'thapboek-rows', hour: 7.1, sky: 'haze', cast: { jai: [0.75, 0.9, 235] }, you: [-0.75, 0.5, 60], shots: {
        0: ['spot', [-1.6, -6.4, 2.4], [1, 9, 0.2], 50, 0.5], 1: ['spot', [-8, 8, 2.8], [6, 40, -9], 50, 2.2], 2: ['two', 'jai', 'you'], 3: ['close', 'jai'],
      } } }), // prettier-ignore
      ride('pickup', 'thapboek-field', { as: 'cabbage', with: 'jai' }),
      go('thapboek-down', { by: 'pickup', carry: 'cabbage', r: 16, whole: 0.6, goal: ['พากะหล่ำลงเขา', 'Bring the cabbages down'], music: 'mountain', talk: [
        [['jai', 'หล่นหนึ่งหัว! ...ไม่เป็นไร แพะเพื่อนบ้านรออยู่ตรงนั้นทุกวัน', 'One gone! ...Never mind. The neighbour’s goat waits there every day.', { at: 0.15 }]],
        [
          ['jai', 'ปู่ขึ้นเขานี้มาด้วยม้าสองตัว ผมเรียนจบกลับมาพร้อมโดรนหนึ่งลำ', 'My grandad came with two horses. I came back with a degree and a drone.', { at: 0.45 }],
          ['jai', 'ปู่ถามว่าโดรนกินอะไร', 'He asked what it eats.'],
        ],
        [['jai', 'โค้งนี้ห้ามเบรก! ...โอเค เบรกได้! เบรก!', 'Don’t brake on this one! ...Okay, brake! BRAKE!', { at: 0.75 }]],
      ], oops: { spill: ['กะหล่ำกลิ้งนำหน้าเราไปแล้ว', 'The cabbages have overtaken us.'] } }), // prettier-ignore
      scene(
        {
          at: 'thapboek-scale',
          cast: { jai: [0.8, 0.9, 225], billy: [-3.6, 2.4, 160, 'graze'] },
          you: [-0.6, 0.4, 50],
          sky: 'haze',
          shots: {
            0: ['spot', [-3.4, 6.2, 2.0], [1.2, -3.5, 1.2], 58, 0.5],
            1: ['two', 'jai', 'you'],
            2: ['spot', [-0.9, 0.2, 0.95], [-3.6, 2.1, 0.45], 42, 0.3],
            3: ['close', 'jai'],
            4: ['insert', 'survivor'],
            5: ['spot', [-2.6, -5.2, 2.3], [2, 14, 0.2], 54, 1.2],
          },
        },
        ['jai', 'ครบ! ...ขาดสามหัว ขาดสี่', 'All here! ...Three short. Four.', { act: 'count' }],
        ['jai', 'ขาดห้า พี่ถืออยู่หัวหนึ่ง', 'Five. You’re holding one.', { wait: 2.2 }],
        ['jai', 'แล้วตัวนั้น ...มันลงมาก่อนเราได้ยังไง', 'And him. ...How did he get down here before us?', { wait: 3.4 }],
        ['jai', 'หัวนั้นตกสองรอบ ยังไม่แตก พี่เอาไปเถอะ', 'That one fell off twice and never split. Keep it.', { mood: 'soft' }],
        ['jai', 'มีชื่อแล้วด้วย ชื่อบุญรอด', 'It even has a name. Survivor.', { wait: 3 }],
        ['jai', 'ปู่จะถามว่าขายได้กี่หัว ผมจะบอกว่า มีหัวหนึ่งไปเที่ยวต่อ', 'Grandad will ask. I’ll tell him one of them went travelling.', { wait: 3.4 }],
      ), // prettier-ignore
    ],
  }),
];
