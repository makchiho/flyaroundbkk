// Both seas and the deep south, off the main line: a flute, hawks, a pebble, a hundred dumplings, a frog, a kite, golden fingernails.
import { scene, go, ride, off, fly, leap, photo, cook, hold, say, meet, put, choose } from '../steps.js';
const side = (m) => ({ line: 'side', after: ['bkk/stool'], online: { n: [1, 4], how: 'together' }, ...m });
export default [
  side({
    id: 'side/rayong',
    name: ['เป่าปี่ที่เกาะเสม็ด', 'Play a Flute on Koh Samet'],
    about: [
      'ในวรรณคดี ปี่เลานี้เป่าแล้วยักษ์หลับ ในชีวิตจริง ข้างบ้านร้องเรียน',
      'In the old poem this flute sends giants to sleep. In life, the neighbours complain.',
    ],
    at: 'banphe-pier',
    who: 'pi',
    minutes: 5,
    items: ['rayong'],
    gives: { baht: 550, stamp: 'koh-samet' },
    nap: { play: 8, sleep: 9 },
    steps: [
      scene(
        { at: 'banphe-pier', hour: 16, sky: 'clear', you: [0, 0, 0, 'read'], shots: { 0: ['spot', [-1.7, -3.4, 1.5], [0.6, 12, 1.7], 50, 0.4], 1: ['spot', [1.6, 2.6, 1.5], [-0.3, 0, 1.35], 44, 0.2] } }, // prettier-ignore
        ['tonkhao', 'ปี่หนึ่งเลา ป้ายเขียนว่า "ฝากคืนน้าปี่ เกาะเสม็ด ขอโทษด้วย"', 'One flute. Label: “For Na Pi, Koh Samet. Sorry.”'],
        ['tonkhao', 'ขอโทษเรื่องอะไรไม่บอก น่าสงสัย', 'It doesn’t say what for. Suspicious.'],
      ),
      ride('speedboat', 'banphe-water', { as: 'sametboat', way: 'banphe-pier' }),
      leap('samet-out', {
        by: 'speedboat',
        hour: 16.3,
        title: ['ยี่สิบนาทีต่อมา', 'Twenty minutes later', 'หัวเกาะเสม็ด / the north cape of Samet'],
      }),
      go('samet-cape', { by: 'speedboat', r: 90, goal: ['อ้อมแหลมไป', 'Round the cape'], music: 'sea' }),
      go('samet-bay', { by: 'speedboat', r: 90, goal: ['เข้าอ่าวฝั่งตะวันออก', 'Into the bay on the east side'], music: 'sea' }),
      go('samet-water', { by: 'speedboat', r: 20, stop: true, goal: ['ไปที่โขดหินพระอภัย', 'To the rocks where the prince sits'], music: 'sea', talk: [
        [['radio', 'ถึงเรือที่กำลังข้ามไปเสม็ด คลื่นลูกที่เจ็ดใหญ่กว่าเพื่อน', 'To the boat crossing to Samet: every seventh wave is the big one.', { at: 0.2 }]],
      ] }), // prettier-ignore
      off({ goal: ['ลงที่โขดหิน', 'Ashore at the rocks'] }),
      meet('pi', 'samet-rocks', ['พบน้าปี่ที่โขดหิน', 'Find Na Pi by the rocks'], [
        ['pi', 'เพื่อนบ้านเอาไปซ่อน! ฉันรู้! สามปีที่เงียบ!', 'The neighbours hid it! I knew it! Three years of silence!', { act: 'take' }],
        ['pi', 'ในเรื่องเขาเป่าแล้วยักษ์หลับทั้งกองทัพ', 'In the poem he plays and a whole army of giants falls asleep.', { act: 'point' }],
        ['pi', 'ฉันเป่า หมาหอน', 'I play and the dogs howl.', { mood: 'soft' }],
        ['pi', 'ปากฉันแก่แล้ว เธอเป่าสิ ฉันบอกนิ้วให้', 'My lips are past it. You blow. I’ll call the notes.', { act: 'give' }],
      ], { scene: { at: 'samet-rocks', hour: 17.2, you: [0, 0, -60], cast: { pi: [-1.15, 0.55, 118] }, shots: {
        0: ['spot', [2.9, 2.4, 1.5], [-1.4, 0, 1.3], 44, 0.25], 1: ['spot', [3.4, 0.8, 1.2], [-5.6, 0.1, 2.5], 48, 0.4], 2: ['close', 'pi'], 3: ['spot', [1.5, -2.6, 1.6], [-0.7, 3, 1.0], 48, 0.3],
      } } }), // prettier-ignore
      cook('flute', [
        [0, 'left', 'ต่ำ', 'Low'], [2, 'up', 'สูง', 'High'], [3, 'left', 'ต่ำ', 'Low'], [4, 'right', 'กลาง', 'Mid'], [6, 'left', 'ต่ำ', 'Low'], [7, 'right', 'กลาง', 'Mid'], [8, 'up', 'สูง', 'High'], [10, 'right', 'กลาง', 'Mid'], [12, 'use', 'ค้างไว้', 'And hold'],
      ], { rounds: 2, bpm: 76, pass: 0.5, tune: 'flute', scene: { at: 'samet-rocks', you: [0, 0, 0], cast: { pi: [-1.25, -0.35, 70] } }, shots: {
        0: ['spot', [2.6, 2.2, 1.35], [-0.9, 0, 1.45], 42, 0.2], 5: ['spot', [3.6, 0.5, 1.1], [-5.6, 0.1, 2.3], 46, 0.3], 9: ['spot', [1.3, -2.7, 1.75], [-0.2, 5, 0.7], 46, 0.3], 14: ['spot', [2.6, 2.2, 1.35], [-0.9, 0, 1.45], 42, 0.2],
      }, goal: ['เป่าตามนิ้วน้าปี่', 'Play as Na Pi calls'] }), // prettier-ignore
      scene(
        { at: 'samet-rocks', you: [0, 0, 0], cast: { pi: [-1.25, -0.35, 40] }, shots: { 0: ['spot', [-0.6, 2.9, 1.25], [0.2, 7, 0.5], 46, 0.4], 1: ['spot', [2.4, 10.5, 1.1], [-1.2, 0, 1.6], 42, 0.5], 2: ['close', 'pi'] } }, // prettier-ignore
        ['pi', '...ฟังสิ หมาเงียบ ...แล้วเพื่อนบ้านล่ะ', '...Listen. No dogs. ...And the neighbours?', { wait: 5 }],
        ['tonkhao', '(วิทยุ) หลับค่ะ ทั้งหาด หนูก็เกือบ', '(radio) Asleep. The whole beach. Me too, nearly.'],
        ['pi', '(กระซิบ) งั้นพรุ่งนี้เอาใหม่', '(whispers) Same time tomorrow, then.', { mood: 'happy' }],
      ),
    ],
  }),
  side({
    id: 'side/chumphon',
    name: ['บินไปกับฝูงเหยี่ยว', 'Fly With Hawks'],
    about: [
      'ห่วงขานกหนึ่งวง เบอร์ 0077 กับเหยี่ยวแสนตัวที่ผ่านมาทุกตุลา',
      'Bird ring 0077, and the hundred thousand hawks that pass each October.',
    ],
    at: 'dinso-foot',
    who: 'yiao',
    minutes: 4,
    items: ['chumphon'],
    gives: { baht: 700, stamp: 'khao-dinso' },
    steps: [
      meet('yiao', 'dinso-foot', ['พบพี่เหยี่ยวที่เขาดินสอ', 'Meet Yiao at Khao Dinso'], [
        ['yiao', 'ศูนย์ศูนย์เจ็ดเจ็ด! ฉันใส่ห่วงนี้ให้เขาเอง หกปีก่อน', 'Double-oh seven seven! I ringed that one myself, six years ago.', { act: 'take' }],
        ['yiao', 'ห่วงหลุด ไม่ได้แปลว่านกหาย แปลว่านกไม่ต้องใช้แล้ว', 'A lost ring isn’t a lost bird. It means the bird’s done with it.', { mood: 'soft' }],
        ['yiao', 'ลมดี เขากำลังไต่ลมร้อนขึ้นไป เธอมีของที่บินได้ใช่ไหม', 'Good air. They’re climbing the thermals now. You’ve something that flies?', { act: 'point' }],
      ], { scene: { at: 'dinso-foot', cast: { yiao: [0.9, 1.5, 200] }, you: [-0.4, 0.2, 20], hour: 9.6, sky: 'clear', shots: {
        0: ['two', 'yiao', 'you'], 1: ['two', 'you', 'yiao'], 2: ['spot', [-3.4, -3.6, 1.2], [1.5, 20, 9], 52, 0.7],
      } } }), // prettier-ignore
      ride('flytuk', 'dinso-road', { goal: ['ขึ้นหมายเลขหนึ่ง', 'Into Number One'] }),
      fly('dinso-south', { by: ['flytuk', 'paramotor'], r: 90, goal: ['บินไปกับฝูงเหยี่ยว อย่าตัดหน้า', 'Fly with the hawks. Don’t cut in.'], gates: [['dinso-air-1', 150, 90], ['dinso-air-2', 210, 90], ['dinso-air-3', 180, 90]], music: 'fly', talk: [
        [['yiao', '(วิทยุ) วนขวา ไต่ขึ้น แบบนั้น เขาไม่กระพือปีกเลย', '(radio) Turn right and rise. Like that. See, they don’t even flap.', { at: 0.1 }]],
        [['yiao', '(วิทยุ) จากไซบีเรียไปอินโดนีเซีย ไม่มีพาสปอร์ต', '(radio) From Siberia to Indonesia. No passports.', { at: 0.5 }]],
      ] }), // prettier-ignore
      say(
        ['yiao', '(วิทยุ) นับได้ไหม', '(radio) Did you count them?'],
        ['tonkhao', '(วิทยุ) สี่พันสามร้อยสิบสอง ตัวหนึ่งมองหนู', '(radio) Four thousand three hundred and twelve. One looked at me.'],
      ),
    ],
  }),
  side({
    id: 'side/satun',
    name: ['คืนหินให้เกาะหินงาม', 'Return a Stone to Its Island'],
    about: ['หินจากเกาะหินงาม กับจดหมายขอโทษ ลายมือคุ้น ๆ', 'A stone from Koh Hin Ngam, and an apology in a hand we’ve seen before.'],
    at: 'lipe-pier',
    who: 'han',
    minutes: 3,
    items: ['satun'],
    gives: { baht: 700, stamp: 'hin-ngam' },
    steps: [
      say(
        [
          'tonkhao',
          '"ขอโทษค่ะ หนูหยิบหินมา แล้วเรือก็เสีย มือถือก็ตกน้ำ"',
          '“Sorry. I took a stone. Then the boat broke down and my phone fell in.”',
        ],
        ['tonkhao', '...ลายมือเดียวกับอิฐอยุธยา คนนี้ไปเที่ยวมาทั่วประเทศ', '...It’s the same writing as the brick. She’s been EVERYWHERE.'],
      ),
      meet('han', 'lipe-pier', ['หาคนเรือที่เกาะหลีเป๊ะ', 'Find a boat on Koh Lipe'], [
        ['han', 'เกาะหินงาม ใครเอาหินไปจะโชคร้าย ปู่ผมว่าอย่างนั้น', 'Take a stone from Hin Ngam and your luck goes. So my grandfather said.'],
        ['han', 'ผมว่าจริง ๆ ท่านแค่ไม่อยากให้เกาะหายไป', 'I think he just didn’t want the island to run out.', { mood: 'soft' }],
        ['han', 'เรือหัวโทงผม ขับดี ๆ มันอายุเท่าผม', 'Take my boat. Be nice to her. We’re the same age.', { act: 'point' }],
      ], { scene: { hour: 8.4, sky: 'clear' } }), // prettier-ignore
      ride('longtail', 'lipe-water', { as: 'hanboat', with: 'han' }),
      leap('hinngam-out', { by: 'longtail', title: ['ครึ่งชั่วโมงต่อมา', 'Half an hour later', 'ทะเลอาดัง / the Adang sea'] }),
      go('hinngam-water', { by: 'longtail', r: 14, goal: ['ไปเกาะหินงาม', 'Out to Koh Hin Ngam'], stop: true, music: 'sea', talk: [
        [['han', 'คนอูรักลาโว้ยดูกระแสน้ำจากสี ตรงเขียวอ่อนอย่าไป', 'We Urak Lawoi read the current by its colour. Keep off the pale green.', { at: 0.15 }]],
        [['han', 'ปู่ไม่มีคำว่าเป็นเจ้าของทะเล มีแต่คำว่ารู้จัก', 'Grandfather had no word for owning a sea. Only for knowing one.', { at: 0.6 }]],
      ] }), // prettier-ignore
      off({ goal: ['ลงหาดหิน', 'Onto the stones'] }),
      hold(3, { at: 'hinngam-beach', r: 4, still: true, goal: ['วางหินคืนที่เดิม', 'Put the stone back'], bar: ['วางลง', 'Setting down'] }), // prettier-ignore
      scene(
        { at: 'hinngam-beach', you: [0, 0, 10, 'kneel'], cast: { han: [1.15, -0.55, -25] }, shots: {
          0: ['spot', [-1.9, -2.3, 1.35], [0.4, 2.2, 0.45], 50, 0.3], 1: ['spot', [-1.9, 4.6, 1.0], [0.6, -2, 1.5], 48, 0.4], 2: ['close', 'han'], 3: ['spot', [5.5, 5.5, 2.4], [-1.5, -3, 1.6], 50, 0.8],
        } }, // prettier-ignore
        [
          'han',
          '(คลื่นถอยลงไป หินทั้งหาดส่งเสียงกริ๊ง)',
          '(a wave draws back and the whole beach rings like glass)',
          { wait: 3.4, cue: 'stones' },
        ],
        ['tonkhao', '(วิทยุ) เมื่อกี้มีคนโทรมา บอกว่ามือถือเปิดติดแล้ว', '(radio) A woman just rang. Her phone’s come back on.'],
        ['han', '...บังเอิญครับ', '...Coincidence.', { wait: 2 }],
        ['han', '(ไหว้ทะเลเบา ๆ)', '(a small wai, to the sea)', { act: 'wai', wait: 2.4 }],
      ),
    ],
  }),
  side({
    id: 'side/songkhla',
    name: ['ส่งติ่มซำร้อยเข่ง', 'Deliver 100 Dim Sum Baskets'],
    about: ['เข่งติ่มซำหนึ่งใบ เจ้าของกำลังจะส่งอีกเก้าสิบเก้า', 'One bamboo steamer. The owner is about to send out the other ninety-nine.'],
    at: 'dimsum-shop',
    who: 'timsam',
    minutes: 2,
    items: ['songkhla'],
    gives: { baht: 600, stamp: 'songkhla-old-town' },
    steps: [
      meet('timsam', 'dimsum-shop', ['คืนเข่งให้เฮียติ่ม', 'Return the steamer to Hia Tim'], [
        ['timsam', 'เข่งที่ร้อย! ครบชุดแล้ว! วันนี้งานเลี้ยงรุ่นสั่งร้อยเข่งพอดี', 'Number one hundred! The set’s complete! And there’s an order for a hundred.', { act: 'take' }],
        ['timsam', 'หกโมงครึ่งต้องถึงแหลมสมิหลา ร้อน ๆ ไม่ใช่อุ่น ๆ', 'It must be at Samila Beach by half past six. Hot. Not warm. Hot.'],
        ['timsam', 'แปดสิบคน เรียนจบพร้อมกันหกสิบปีก่อน ฟันรวมกันสามร้อยซี่', 'Eighty old classmates, sixty years on. About three hundred teeth between them.'],
      ], { scene: { hour: 6, sky: 'clear' } }), // prettier-ignore
      ride('pickup', 'dimsum-road', { as: 'steam' }),
      go('samila-beach', { by: 'pickup', carry: 'dimsum', time: 178, r: 14, goal: ['ส่งติ่มซำร้อยเข่งที่แหลมสมิหลา', 'A hundred baskets to Samila Beach'], music: 'drive', talk: [
        [['timsam', '(วิทยุ) เลี้ยวขวาแล้วขนมจีบไหลซ้าย จำไว้', '(radio) Turn right and the dumplings slide left. Remember that.', { at: 0.1 }]],
        [['timsam', '(วิทยุ) เมืองเก่าถนนแคบ ลุงฝั่งขวาไม่เคยหลบใคร', '(radio) Old town, narrow streets. The gentleman on the right yields to nobody.', { at: 0.45 }]],
      ], oops: { spill: ['ซาลาเปากลิ้งลงทะเลสาบ มันลอยนะ', 'The buns are in the lake. They float, though.'] } }), // prettier-ignore
      scene(
        {
          at: 'samila-party',
          cast: { somsi: [0.75, 1.1, 230], tawichai: [-0.7, 1.3, 140], timsam: [1.5, -0.6, 300] },
          you: [-1.1, -0.5, 20],
          hour: 6.4,
          sky: 'clear',
          shots: {
            0: ['spot', [-2.2, -5, 1.95], [0.6, 7, 0.9], 56, 0.4],
            1: ['close', 'somsi'],
            2: ['close', 'tawichai'],
            3: ['over', 'somsi', 'tawichai'],
            4: ['spot', [-7.5, 3, 3.4], [2.6, 8, 0.8], 58, 1.2],
          },
        },
        ['timsam', 'ร้อยเข่ง! ร้อน! ...นับแล้วครบ', 'A hundred baskets! Hot! ...All there, I counted.'],
        ['somsi', 'เธอ! ฉันจำเธอได้! เธอลอกการบ้านฉัน!', 'YOU! I remember you! You copied my homework!', { act: 'point' }],
        [
          'tawichai',
          'หกสิบปีแล้วสมศรี ...แล้วข้อสามเธอก็ผิด',
          'That’s sixty years ago, Somsi. ...And you got question three wrong.',
          { wait: 2.6 },
        ],
        ['somsi', '...นั่งตรงนี้ ข้างฉัน', '...Sit here. Next to me.', { mood: 'soft' }],
        ['timsam', 'ติ่มซำต้องร้อน เรื่องอื่นเย็นได้', 'Dumplings must be hot. Other things may cool.', { wait: 3.6 }],
      ),
    ],
  }),
  side({
    id: 'side/trang',
    name: ['ขับตุ๊กตุ๊กหัวกบรับคนที่ตรัง', 'Drive a Tuk-Tuk Taxi in Trang'],
    about: [
      'ไฟหน้าของตุ๊กตุ๊กหัวกบเมืองตรัง และผู้หญิงที่เคยยืมเก้าอี้',
      'A headlamp off a frog-nosed tuk-tuk. And a woman who once borrowed a stool.',
    ],
    at: 'trang-station',
    who: 'hua',
    minutes: 8,
    items: ['trang'],
    gives: { baht: 600, car: 'frog', stamp: 'trang', outfit: 'frog-cap' },
    steps: [
      meet('hua', 'trang-station', ['คืนไฟหน้าให้น้าหัวกบ', 'Return the headlamp to Na Hua Kob'], [
        ['hua', 'ตากบ! ขับตาเดียวมาเจ็ดปี คนนึกว่ามันขยิบ', 'The frog’s eye! Seven years on one lamp. People thought it was winking.', { act: 'take' }],
        ['hua', 'ลองขับดู ต้องไปรับป้าคนหนึ่งที่ตลาด ลูกค้าประจำ', 'Have a go. I’ve a regular to pick up at the market.'],
      ], { scene: { hour: 6.7 } }), // prettier-ignore
      put({ regular: 'trang-lady' }),
      ride('frog', 'trang-station-road'),
      go('trang-market', { by: 'frog', r: 12, goal: ['ไปรับลูกค้าที่ตลาด', 'To the market for the regular'], music: 'city' }),
      {
        ...say(
          [
            'regular',
            'ไปสถานีค่ะ วันนี้ลูกสาวกลับบ้าน ยี่สิบหกแล้ว',
            'The station, please. My daughter’s coming home today. Twenty-six, she is.',
          ],
          [
            'regular',
            'เกือบคลอดบนรถไฟเที่ยวนั้นแหละ ตั๋วยืน แต่มีคนให้ยืมเก้าอี้',
            'Nearly had her on that very train. Standing ticket. But a man lent me a stool.',
          ],
          ['you', '...เก้าอี้พลาสติก สีแดงเหรอ', '...A plastic stool? A red one?'],
        ),
        with: 'regular',
      },
      // the friend on the back seat answers her, if there is one
      choose(
        ['regular', 'หนูรู้ได้ยังไง', 'How would you know that?', { mood: 'soft' }],
        ['เราเป็นคนเอาไปคืน', 'We carried it home', { set: { stool: 'us' } }],
        ['เก้าอี้มันเล่าให้ฟัง', 'The stool told us', { set: { stool: 'it' } }],
        { theirs: true },
      ),
      say(
        ['regular', 'หนูนี่เอง! ...ป้ากอดได้ไหม ระวังผักบุ้งนะ', 'So it was you! ...Can I hug you? Mind the vegetables.', { if: { flag: { stool: 'us' } } }],
        ['regular', 'มันจำป้าได้ด้วยเหรอ ...ตอนนั้นป้านั่งไม่เบาเลยนะ', 'It remembers me? ...I wasn’t exactly a light passenger.', { if: { flag: { stool: 'it' } } }],
      ), // prettier-ignore
      go('trang-station-road', { by: 'frog', r: 12, time: 340, goal: ['พาคุณแม่ไปให้ทันรถไฟเข้า', 'Get her to the station before the train is in'], talk: [
        [['regular', 'ฉันฝากเก้าอี้ไปกับรถไฟขาขึ้น ติดป้ายไว้ด้วย คงหลุด', 'I sent the stool back up on the train. With a label. It must’ve come off.', { at: 0.1 }]],
        [['regular', 'ฝากบอกเขานะ เด็กคนนั้นเป็นหมอแล้ว ...หมอเข่า', 'Do tell him the baby’s a doctor now. ...Knees.', { at: 0.6 }]],
      ] }), // prettier-ignore
      say([
        'tonkhao',
        '(วิทยุ) ...ก๋งนั่งลงแล้ว บอกว่าฝุ่นเข้าตา ทั้งสองข้าง',
        '(radio) ...Grandpa’s sitting down. He says there’s dust in his eye. Both eyes.',
      ]),
    ],
  }),
  side({
    id: 'side/narathiwat',
    name: ['เล่นว่าววงเดือน', 'Fly a Moon Kite'],
    about: [
      'ว่าววงเดือนตัวใหญ่ สายขาดเมื่อสองปีก่อน เจ้าของยังมองฟ้าอยู่',
      'A great moon kite whose string broke two years ago. Its maker still looks up.',
    ],
    at: 'narathat-beach',
    who: 'wau',
    minutes: 2,
    items: ['narathiwat'],
    gives: { baht: 600, stamp: 'moon-kite' },
    kite: { step: 1, end: 'narathat-end', from: [147015.3, -806498.5], look: 188, ahead: 104 },
    steps: [
      meet('wau', 'narathat-beach', ['คืนว่าวให้แบวาวที่หาดนราทัศน์', 'Return the kite to Bae Wau on the beach'], [
        ['wau', 'วันที่สายขาด ผมบอกหลานว่าไม่เป็นไร มันไปเที่ยว', 'The day it broke I told my grandson: it’s all right, it’s gone travelling.'],
        ['wau', 'เขาถามทุกเย็นว่ากลับหรือยัง', 'Every evening he asks if it’s back.', { mood: 'soft' }],
        ['wau', 'ว่าววงเดือนมันร้องได้นะ มีคันธนูอยู่บนหลัง', 'A moon kite sings, you know. There’s a bow on its back.', { act: 'open' }],
        ['wau', 'ลมมาแล้ว ช่วยวิ่งที เข่าผมส่งเข้าอู่', 'Here’s the wind. Run for me. My knees are in the shop.', { act: 'give' }],
      ], { scene: { hour: 17.1, sky: 'clear', at: 'narathat-beach', you: [1.15, 0, -70], cast: { wau: [-1.05, 0.35, 85] }, shots: {
        0: ['spot', [0.15, -3.5, 2.15], [0, 1, 1.35], 52, 0.3], 1: ['close', 'wau'], 2: ['spot', [0.9, -1.7, 1.5], [-0.35, 2, 1.35], 48, 0.25], 3: ['close', 'wau'],
      } } }), // prettier-ignore
      go('narathat-end', { by: 'foot', r: 6, time: 80, goal: ['วิ่ง! ให้ว่าวขึ้น!', 'Run! Get it up!'], music: 'kite', talk: [
        [['wau', 'อย่ามองข้างหลัง! ฟังเอา!', 'Don’t look round! Listen!', { at: 0.12 }]],
        [['wau', 'ข้ามหัวเธอแล้ว! ทีนี้มันจูงเธอ!', 'It’s over your head! Now it’s pulling YOU!', { at: 0.6, cue: 'kite' }]],
      ] }), // prettier-ignore
      scene(
        { at: 'narathat-end', hour: 17.8, you: [0, 0, 0], cast: { wauson: [0.95, 0.35, -8], wau: [-1.25, -0.25, 10] }, shots: {
          0: ['spot', [1.5, -5.6, 0.75], [0.3, 8, 3.2], 52, 0.5], 1: ['spot', [-0.5, 2.6, 1.0], [0.8, 0.3, 1.15], 42, 0.15], 2: ['spot', [2.6, 3.4, 1.5], [-0.5, 0, 1.3], 46, 0.3], 3: ['spot', [-2.4, -7.5, 0.7], [1, 8, 4.2], 54, 0.8],
        } }, // prettier-ignore
        ['wau', '(เสียงคันธนูครางอยู่บนฟ้า)', '(high up, the bow begins to hum)', { wait: 3, cue: 'kite' }],
        ['wauson', 'ปู่! มันกลับมาแล้ว!', 'Grandpa! It’s come back!', { act: 'point', mood: 'happy' }],
        ['wau', 'ปู่บอกแล้ว มันแค่ไปเที่ยว', 'I told you. It only went travelling.', { mood: 'soft' }],
        ['wauson', '...แล้วเราไปเที่ยวบ้างได้ไหม', '...Can we go travelling too?', { mood: 'soft' }],
      ),
    ],
  }),
  side({
    id: 'side/nakhonsi',
    name: ['หัดรำโนรา', 'Learn the Nora Dance'],
    about: ['เล็บยาวสีทองห้านิ้ว ของครูโนราที่เมืองคอน', 'Five long golden fingernails that belong to a Nora dancer.'],
    at: 'nakhonsi-square',
    who: 'nora',
    minutes: 3,
    items: ['nakhonsithammarat'],
    gives: { baht: 550, stamp: 'nora', outfit: 'nora-nails' },
    steps: [
      meet('nora', 'nakhonsi-square', ['คืนเล็บให้ครูโนรา', 'Return the nails to Kru Nora'], [
        ['nora', 'มือขวา! สิบปีมานี้ฉันรำด้วยมือซ้าย', 'The right hand! For ten years I’ve danced with the left.', { act: 'take' }],
        ['nora', 'โนราคือครึ่งคนครึ่งนก เล็บนี่แหละปีก', 'A Nora is half person, half bird. These are the wings.', { act: 'dance' }],
        ['nora', 'มา สอนท่าแรก เข่างอ หลังแอ่น อกตั้ง แล้วลืมว่าเจ็บ', 'Come, first lesson. Bend the knees, arch the back, and forget it hurts.'],
      ], { scene: { hour: 17.4 } }), // prettier-ignore
      cook('nora', [
        [0, 'left', 'ซ้าย', 'Left'], [1, 'right', 'ขวา', 'Right'], [2, 'up', 'ปีกขึ้น', 'Wings'], [4, 'left', 'ซ้าย', 'Left'], [5, 'right', 'ขวา', 'Right'], [6, 'up', 'ปีกขึ้น', 'Wings'],
        [8, 'right', 'หมุน', 'Turn'], [9, 'right', 'หมุน', 'Turn'], [10, 'left', 'ซ้าย', 'Left'], [11, 'right', 'ขวา', 'Right'], [12, 'left', 'ซ้าย', 'Left'], [13, 'use', 'นิ่ง', 'Freeze'],
      ], { rounds: 3, bpm: 88, pass: 0.5, tune: 'nora', scene: { at: 'nakhonsi-square', cast: { nora: [-0.75, 0.5, 6, 'dance'] }, you: [0.85, -0.35, -4, 'dance'] }, shots: {
        0: ['spot', [0.5, 5.2, 1.35], [0, 0, 1.15], 40, 0.25], 12: ['spot', [-3.4, 3.1, 1.2], [0.2, 0, 1.2], 42, 0.25], 24: ['spot', [2.9, 3.6, 1.6], [-0.1, 0, 1.1], 42, 0.25],
      }, goal: ['รำตามครูโนรา', 'Dance after Kru Nora'], oops: { missed: ['นกตกต้นไม้ เอาใหม่', 'The bird fell out of the tree. Again.'] } }), // prettier-ignore
      scene(
        {
          at: 'nakhonsi-square',
          cast: { nora: [-0.75, 0.5, 125] },
          you: [0.85, -0.35, 298],
          shots: { 0: ['close', 'nora'], 1: ['over', 'nora', 'you'], 2: ['two', 'nora', 'you'] },
        },
        ['nora', '...ไม่สวยเลย', '...That wasn’t pretty at all.'],
        ['nora', 'แต่มันบิน ฉันเห็น', 'But it flew. I saw it.', { mood: 'soft' }],
        [
          'nora',
          'คืนนี้มีโรง ฉันไม่ได้รำเต็มสองมือมาสิบปี ไปส่งหน่อย ห้ามสาย',
          'There’s a show tonight. Two whole hands! Drive me. We can’t be late.',
        ],
      ),
      ride('tuktuk', 'nakhonsi-road', { as: 'norataxi', with: 'nora' }),
      go('nora-stage', { by: ['tuktuk', 'flytuk'], r: 13, time: 200, stop: true, goal: ['ส่งครูโนราที่โรง', 'Take Kru Nora to her stage'], music: 'nora', talk: [
        [['nora', 'ถนนนี้ตรงยาวเหมือนปี่โหมโรง ไม่มีพัก', 'This road’s like our overture: long, straight and no rests.', { at: 0.1 }]],
        [['nora', 'เลี้ยวนิ่ม ๆ เล็บฉันยื่นออกนอกรถ', 'Gently round the bends. My nails stick out.', { at: 0.5 }]],
      ] }), // prettier-ignore
      scene(
        {
          at: 'nora-mat',
          cast: { nora: [-0.6, 0.3, 80] },
          you: [0.7, 0.1, 280],
          hour: 19,
          sky: 'clear',
          shots: { 0: ['spot', [3.4, -7.4, 1.8], [-0.4, 3, 1.5], 54, 0.4], 1: ['close', 'nora'] },
        },
        ['nora', 'ได้ยินไหม ทับ กลอง โหม่ง ...เขารอฉันอยู่', 'Hear them? Drums, gongs. ...They’re waiting for me.'],
        ['nora', 'สิบปีที่ฉันซ่อนมือขวาไว้ข้างหลัง', 'Ten years I kept my right hand behind my back.', { mood: 'soft' }],
      ),
      scene(
        {
          at: 'nora-mat',
          cast: { nora: [0, 3.4, 180, 'dance'] },
          you: [1.7, -1.6, 340],
          shots: {
            0: ['spot', [-1.7, -0.9, 1.25], [0, 3.4, 1.2], 42, 0.4],
            1: ['spot', [-2.4, -6.2, 1.5], [0.3, 3.4, 1.4], 48, 1],
          },
        },
        ['crowd', '(กลองเงียบไปหนึ่งจังหวะ แล้วเธอก็ยกมือทั้งสองข้าง)', '(the drums miss one beat, and she lifts both hands)', { wait: 5 }],
        ['nora', 'คืนนี้นกมีปีกสองข้าง', 'Tonight the bird has both her wings.', { wait: 5 }],
      ),
    ],
  }),
];
