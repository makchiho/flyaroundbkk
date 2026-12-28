// Bangkok's corners and the river plain: small things, taken home.
import { go, ride, off, fly, leap, race, chase, follow, find, photo, sneak, cook, until, hold, say, meet, scene, choose, label, jump, put } from '../steps.js'; // prettier-ignore
// both of them on the bank below the bridge, his boat behind them
const FINISH = {
  at: 'saensaep-end',
  cast: { jit: [-0.9, 2.2, 160], yot: [0.9, 2.4, -150] },
  you: [0, 0, 0],
  stands: [['yot', 'longtail', 'saensaep-moor']],
};
// forty squid boats out in the bay of Prachuap: the three one asks, and those that only light the rim of the sky
const LIGHTS = [[-76800, -214900], [-75900, -214000], [-75300, -215000]]; // prettier-ignore
for (let i = 0; LIGHTS.length < 40; i++) {
  const u = (i * 0.618034) % 1, v = (i * 0.754878 + 0.31) % 1, p = [Math.round(-76900 + 4600 * u ** 0.8), Math.round(-216100 + 3500 * v)]; // prettier-ignore
  if (LIGHTS.every(([e, n]) => Math.hypot(e - p[0], n - p[1]) > 210)) LIGHTS.push(p);
}
const side = (m) => ({ line: 'side', after: ['bkk/stool'], online: { n: [1, 4], how: 'together' }, ...m });
export default [
  side({
    id: 'side/likay',
    name: ['ขี่รถพาพระเอกลิเกไปโรงให้ทัน', 'Drive an Actor to His Show'],
    about: ['สามร้อยคนรอดูลิเก พระเอกติดอยู่บนทางด่วน', 'Three hundred people wait for the opera. The hero is stuck across town.'],
    at: 'likay-kerb',
    who: 'phra_ek',
    minutes: 7,
    gives: { baht: 500, outfit: 'likay-sash' },
    steps: [
      meet('phra_ek', 'likay-kerb', ['หาพระเอกลิเก', 'Find the leading man'], [
        ['phra_ek', 'อย่าเพิ่งหัวเราะ ผมแต่งหน้าเสร็จในแท็กซี่', 'Don’t laugh. I did the make-up in a taxi.'],
        ['phra_ek', 'แท็กซี่ไปส่งผิดวัด วัดชื่อเดียวกันมีสี่วัด', 'It took me to the wrong temple. There are four with that name.'],
        ['phra_ek', 'อีกเจ็ดนาทีผมต้องสู้กับโจรป่า แล้วผมก็คือคนที่ชนะ', 'In seven minutes I fight a bandit. And I’m the one who wins.', { act: 'pose' }],
      ], { scene: { hour: 20.2 } }), // prettier-ignore
      ride('scooter', 'likay-soi', { as: 'likay', with: 'phra_ek' }),
      go('likay-fair', {
        by: 'scooter',
        r: 12,
        time: 420,
        whole: 0.6,
        goal: ['พาพระเอกไปให้ทันงานวัด', 'Get him to the temple fair in time'],
        music: 'likay',
        talk: [
          [['phra_ek', 'ชฎาผมกินลม! ลดหัวหน่อย! ไม่ใช่คุณ ผม!', 'My crown’s catching the wind! Duck! Not you. Me!', { at: 0.05 }]],
          [
            ['phra_ek', '(ร้อง) โอ้ม้าคู่ใจ เจ้าพาพี่ไป...', '(sings) O faithful steed, thou carriest me...', { at: 0.35 }],
            ['phra_ek', 'ขอโทษนะ ผมต้องวอร์มเสียง คุณคือม้า', 'Sorry. I have to warm up. You’re the horse.'],
          ],
          [['phra_ek', 'เห็นไฟไหม นั่นวัดถูกอัน ...ผมว่านะ', 'See the lights? That’s the right one. ...I think.', { at: 0.75 }]],
        ],
      }),
      scene(
        {
          at: 'likay-stage',
          cast: { phra_ek: [0.9, 0.5, 0, 'pose'], bandit: [-2, 0.2, 15, 'laugh'], tonkhao: [3.6, -0.6, -30, 'write'] },
          you: [-0.35, 0.5, 0],
          back: true,
          shots: {
            0: ['spot', [-1.6, 15.5, 1.6], [0.2, 0, 2.2], 46, 0.6],
            1: ['close', 'bandit'],
            2: ['spot', [1.5, -3.4, 2.1], [-0.4, 8, 0.4], 58],
            3: ['close', 'phra_ek'],
            4: ['spot', [0, 6.5, 0.6], [-0.1, 0, 1.5], 44],
            5: ['close', 'tonkhao'],
          },
          music: 'likay',
        },
        ['crowd', 'มาแล้ว! พระเอกมาแล้ว! ...มากับมอเตอร์ไซค์!', 'He’s here! The hero’s here! ...On a SCOOTER!', { wait: 2.6 }],
        [
          'bandit',
          'มาสักที! ข้าหัวเราะชั่วร้ายรอมายี่สิบนาทีแล้ว!',
          'At LAST! I have been laughing evilly for twenty minutes!',
          { act: 'laugh' },
        ],
        ['phra_ek', 'ข้าขี่ลมมา! ...ติดไฟแดงสองที', 'I rode upon the wind! ...There were two red lights.', { act: 'pose' }],
        ['phra_ek', 'และนี่ ม้าคู่ใจของข้า!', 'And THIS... is my faithful horse!', { look: 'you', act: 'point' }],
        ['crowd', '(ปรบมือให้ม้า นานกว่าให้พระเอก)', '(applause for the horse; longer than for the hero)', { wait: 3 }],
        ['tonkhao', 'บันทึก: ส่งคืนพระเอกหนึ่งคน สภาพดี ชฎาเอียง', 'Returned: one leading man. Condition good. Crown crooked.'],
      ),
    ],
  }),
  side({
    id: 'side/saensaep',
    after: [], // one of the three that are open from the beginning
    name: ['แข่งกับเรือคลอง', 'Race the Canal Boat'],
    about: ['ขี่สกู๊ตเตอร์บนถนนเพชรบุรี แข่งกับเรือในคลองแสนแสบ', 'Ride a scooter down Phetchaburi Road and beat the boat on the canal.'],
    at: 'saensaep-win',
    who: 'jit',
    minutes: 5,
    online: { n: [1, 6], how: 'versus' },
    gives: { baht: 600, outfit: 'win-vest' },
    steps: [
      meet(
        'jit',
        'saensaep-win',
        ['คุยกับพี่จิต วินมอเตอร์ไซค์ ริมคลองแสนแสบ', 'Talk to Jit, on the bank of the canal'],
        [
          ['jit', 'ผัวขับเรือ ฉันขับวิน กินข้าวไม่เคยสงบ', 'My husband drives the canal boat. I drive this. Dinner is never peaceful.'],
          ['yot', 'คลองไม่มีไฟแดง', 'A canal has no red lights.', { look: 'jit' }],
          ['jit', 'คลองไม่มีทางลัด เก้าปีแล้ว!', 'A canal has no shortcuts. Nine YEARS, Yot!', { look: 'yot' }],
          ['jit', 'วันนี้หลังฉันไม่ดี เธอขี่แทน อย่าให้ฉันแพ้ในบ้านตัวเอง', 'My back’s bad today. You ride. Don’t make me lose in my own home.', { act: 'give' }],
        ],
        {
          scene: {
            hour: 16.2,
            at: 'saensaep-win',
            cast: { jit: [-0.9, 1.1, 150], yot: [1.1, 1.3, -150] },
            you: [0, -1.1, 0],
            stands: [['yot', 'longtail', 'saensaep-boat'], ['win', 'scooter', 'saensaep-bike']],
            shots: { 0: ['spot', [3.6, -4, 1.9], [-0.9, 3, 0.9], 50, 0.4], 1: ['close', 'yot'], 2: ['spot', [2.9, -1.2, 1.6], [-0.1, 1.3, 1.3], 40, 0.2], 3: ['close', 'jit'] },
          },
        },
      ), // prettier-ignore
      ride('scooter', 'saensaep-bike', { as: 'win' }),
      race('yot', ['saensaep-win', 'saensaep-mid', 'saensaep-end'], {
        kind: 'longtail',
        other: ['saensaep-boat', 'saensaep-moor'],
        by: 'scooter',
        // whoever drives decently and stands at a red light still wins
        pace: 9,
        waits: 70,
        stops: [
          [0.36, 12],
          [0.95, 12, 90],
        ],
        lost: 'lost',
        r: 14,
        goal: ['ไปถึงสะพานอโศกก่อนเรือ', 'Beat the boat to the Asok bridge'],
        music: 'race',
        talk: [
          [['jit', '(วิทยุ) เขาออกแล้ว! คนลงเรือยังไม่ทันนั่งเลย!', '(radio) He’s off! They haven’t even sat down yet!', { at: 0 }]],
          [['jit', '(วิทยุ) ฟุตบาทไม่ใช่ถนนนะ ฉันถือ', '(radio) The pavement is not a road. I’m strict about that.', { at: 0.4 }]],
          [
            [
              'jit',
              '(วิทยุ) เร็วอีก! ...ไม่ใช่เธอ ฉันพูดกับ... ช่างเถอะ',
              '(radio) Faster! ...Not you. I was talking to... never mind.',
              { at: 0.7 },
            ],
          ],
        ],
      }),
      scene(
        FINISH,
        ['jit', 'ชนะ! คืนนี้ฉันเลือกช่อง!', 'WON! Tonight I choose the channel!', { act: 'cheer' }],
        ['yot', 'ฉันจอดรับแม่ค้าสองท่า', 'I stopped twice. For ladies with shopping.'],
      ),
      jump('end'),
      label('lost'),
      scene(
        FINISH,
        ['yot', 'อ้าว มาแล้วเหรอ กินข้าวหรือยัง', 'Oh. You’re here. Have you eaten?'],
        ['jit', 'เธอเป็นนักท่องเที่ยว ไม่นับ!', 'They’re a tourist, Yot. It doesn’t COUNT.', { look: 'yot' }],
      ),
      label('end'),
      scene(
        {
          ...FINISH,
          keep: true,
          shots: { 0: ['close', 'yot'], 1: ['close', 'jit'], 3: ['spot', [-5.5, -3.2, 2], [0.8, 4, 0.6], 52, 0.4] },
        },
        ['yot', 'ถามเขาสิ ว่าเขามายังไง', 'Ask her how she got here.', { look: 'jit' }],
        ['jit', '...', '...', { wait: 2.4 }],
        ['jit', '...เรือ', '...By boat.', { mood: 'soft' }],
        ['jit', 'ก็หลังฉันไม่ดี! เอาเสื้อวินไป แล้วห้ามบอกใคร', 'My BACK is bad! Here, have a vest. And tell nobody.', { act: 'give' }],
      ),
    ],
  }),
  side({
    id: 'side/bangkachao',
    name: ['ปั่นจักรยานทางแคบที่บางกะเจ้า', 'Cycle the Narrow Garden Path'],
    about: ['ทางปูนกว้างเมตรครึ่ง ไม่มีราว ข้างล่างคือสวน', 'A concrete path five feet wide. No rail. Garden below.'],
    at: 'kachao-gate',
    who: 'nok',
    minutes: 3,
    gives: { baht: 400, car: 'bicycle' },
    steps: [
      meet('nok', 'kachao-gate', ['พบน้องนกที่ปากทางสวน', 'Meet Nok where the path begins'], [
        ['nok', 'ไข่เป็ดสามสิบฟอง ต้องไปถึงยายก่อนหกโมง', 'Thirty duck eggs. Gran needs them by six.'],
        ['nok', 'หนูทำหล่นเมื่อวาน วันก่อนด้วย วันนี้พี่ลอง', 'I dropped them yesterday. And the day before. Today, you.', { act: 'give' }],
      ], { scene: { hour: 16.6, at: 'kachao-gate', cast: { nok: [2.3, 3, 186] }, you: [2.1, 1.3, 6], stands: [['eggs', 'bicycle', 'kachao-bike']], shots: {
        0: ['spot', [3.5, -2.3, 1.7], [1.2, 4, 0.95], 50, -0.3], 1: ['close', 'nok'],
      } } }), // prettier-ignore
      ride('bicycle', 'kachao-bike', { as: 'eggs' }),
      put({ lizard: [{ E: 4039.03, N: -5661, y: 1.16, yaw: 5.55, kind: 'path' }, { pose: 'bask' }] }), // is there already when one comes round the bend
      go('kachao-mid', {
        by: 'bicycle',
        carry: 'eggs',
        lane: 'kachao-gate',
        r: 5,
        goal: ['ปั่นไปตามทางยกระดับ', 'Along the raised path'],
        music: 'garden',
        talk: [
          [
            'nok',
            'ทางกว้างเมตรครึ่ง ไม่มีราว ยายว่าราวทำให้คนประมาท',
            'Five feet wide, no rail. Gran says a rail makes people careless.',
          ],
          [
            'nok',
            'ถ้าสวนกัน คนที่ตัวเล็กกว่าหลบ ...ตะกวดไม่หลบนะ',
            'If you meet somebody, the smaller one gives way. ...Not the monitor lizards.',
          ],
        ],
      }),
      // the path bends to the right here: [right, ahead] of where it lies across it
      scene(
        {
          at: 'kachao-mid',
          you: [0.1, 0, 0],
          cast: { lizard: [1.45, 5.2, 113, 'bask'] },
          stands: [['eggs', 'bicycle', 'kachao-halt']], // behind you, the way one goes on
          shots: {
            0: ['spot', [3.1, 9.6, 1.25], [1.1, 3.6, 0.55], 44, -0.2],
            1: ['close', 'lizard'],
            2: ['spot', [-0.95, -2.3, 2.05], [1.2, 5, 0.25], 44, 0.1],
          },
        },
        ['lizard', '(นอนขวางทาง)', '(is lying across the path)', { wait: 2.8 }],
        ['nok', 'หยุดทำไม ...อ๋อ ตัวยาวเมตรครึ่งใช่ไหม นั่นลุงสมชาย', 'Why’ve you stopped? ...Oh. Five feet long? That’s Uncle Somchai.'],
        ['nok', 'เขาอยู่ก่อนมีทาง พูดกับเขาดี ๆ', 'He was here before the path was. Be polite.'],
      ),
      choose(
        ['lizard', '(มอง)', '(looks at you)'],
        ['ขอทางหน่อยครับลุง', 'Excuse me, Uncle.', { to: 'polite' }],
        ['กริ๊ง กริ๊ง', 'Ring the bell.', { to: 'bell' }],
      ),
      label('bell'),
      scene({ keep: true, cast: { lizard: [1.45, 5.2, 113, 'bask'] }, shots: { 0: ['close', 'lizard'] } }, [
        'lizard',
        '(มองกระดิ่ง แล้วมองไข่)',
        '(looks at the bell. Then at the eggs.)',
        { wait: 2.8 },
      ]),
      label('polite'),
      scene(
        {
          keep: true,
          cast: { lizard: [1.45, 5.2, 113, 'bask'] },
          shots: { 0: ['spot', [0.1, 0.9, 1.35], [1, 5.6, 0.1], 46, 0.05] },
        },
        ['lizard', '(ลุกขึ้น ไม่รีบ)', '(gets up. Takes his time.)', { wait: 4.5, walk: ['lizard', [[0.7, 5.5], [-0.3, 5.9], [-1.6, 7.6]], { v: 0.6, then: 'stand' }] }], // prettier-ignore
      ),
      go('kachao-end', {
        by: 'bicycle',
        carry: 'eggs',
        lane: 'kachao-mid',
        r: 7,
        goal: ['ไปบ้านยายสุดทาง', 'On to Gran’s, where the path ends'],
        talk: [['nok', 'ตรงนี้หายใจลึก ๆ ได้ฟรี ฝั่งโน้นเขาคิดเงิน', 'You can breathe in here for free. Over the river they charge.']],
      }),
      scene(
        {
          at: 'kachao-end',
          cast: { nuan: [-0.5, 2.1, 160], nok: [1.4, 1.8, -120] },
          you: [0.1, 0.5, 0],
          hour: 17.4,
          shots: {
            0: ['close', 'nuan'],
            1: ['close', 'nuan'], // Nok has only just come and is not seen before the next line
            2: ['two', 'nuan', 'nok'],
            4: ['close', 'nok'],
            6: ['spot', [3.4, -3.2, 1.6], [-0.8, 4, 1.3], 50, 0.4],
          },
        },
        ['nuan', 'ยี่สิบแปด ยี่สิบเก้า สามสิบ ...ครบ', 'Twenty-eight. Twenty-nine. Thirty. ...All of them.', { wait: 3 }],
        ['nuan', '...ใครเนี่ย ไม่ใช่หลานฉัน', '...Who are you? You’re not my grandchild.'],
        ['nok', 'ยาย! หนูอยู่นี่ พ่อขับมาส่ง ทางถนนสิบนาทีเอง', 'GRAN! I’m here. Dad drove me round by the road. It’s ten minutes.'],
        ['nuan', 'แล้วทำไมไข่ไม่มากับรถ', 'Then why didn’t the eggs come in the car?', { look: 'nok' }],
        ['nok', '...', '...', { wait: 2.2 }],
        ['nuan', 'นั่งก่อน เดี๋ยวเจียวไข่ให้', 'Sit down, dear. I’ll make you an omelette.', { mood: 'soft' }],
        ['nok', 'ยาย! ไข่นั่นไว้ขาย!', 'Gran! Those are for SELLING!'],
      ),
    ],
  }),
  side({
    id: 'side/flowers',
    name: ['ส่งพวงมาลัยข้ามกรุงเทพฯ', 'Rush Flowers Across Bangkok'],
    about: ['มะลิบานได้สิบชั่วโมง รถติดได้สิบเอ็ด', 'Jasmine lasts ten hours. The traffic can last eleven.'],
    at: 'pakkhlong-market',
    who: 'malai',
    minutes: 7,
    gives: { baht: 550, outfit: 'garland' },
    steps: [
      meet('malai', 'pakkhlong-market', ['พบป้ามาลัยที่ปากคลองตลาด', 'Meet Pa Malai at the flower market'], [
        ['malai', 'ร้อยพวงมาลัยมาห้าสิบปี ไม่เคยรู้ว่าปลายทางเป็นใคร', 'Fifty years I’ve strung these. I never learn where they go.'],
        ['malai', 'พวงนี้รู้ เด็กเขามาสั่งเอง แต่งงานเช้านี้ เงินไม่พอ', 'This one I know. A boy ordered it. He marries this morning. He’s broke.'],
        ['malai', 'ฉันบอกว่าลดราคา ...ร้อยเปอร์เซ็นต์', 'I told him there’s a discount. ...A hundred per cent.', { act: 'give' }],
        ['malai', 'ไป ก่อนมะลิจะเหลือง', 'Go. Before the jasmine turns.', { act: 'point' }],
      ], { scene: { hour: 4.9, sky: 'clear', at: 'pakkhlong-market', cast: { malai: [0.2, 1.5, 185] }, you: [-0.5, -0.1, 20], shots: {
        0: ['spot', [-5.5, -1.6, 1.7], [1.5, 1.8, 1.25], 50, 0.5], 1: ['insert', 'garland'], 2: ['close', 'malai'], 3: ['over', 'you', 'malai'],
      } } }), // prettier-ignore
      ride('scooter', 'pakkhlong-road', { as: 'jasmine' }),
      go('wedding-lane', {
        by: 'scooter',
        r: 12,
        hour: 6.6,
        quick: 240,
        time: 480,
        carry: 'garland',
        goal: ['พามาลัยข้ามเมืองก่อนพิธี', 'Carry the garland across town before the ceremony'],
        music: 'dawn-drive',
        talk: [
          [
            [
              'malai',
              '(วิทยุ) อย่าให้ลมตี ขี่เหมือนมีคนหลับซ้อนท้าย',
              '(radio) Keep the wind off. Ride as if someone’s asleep behind you.',
              { at: 0.05 },
            ],
          ],
          [
            [
              'radio',
              'คืนนี้มีของหายสองชิ้น ความกล้าของเจ้าบ่าว กับแหวน',
              'Lost tonight, two things. The groom’s nerve. And the ring.',
              { at: 0.5 },
            ],
          ],
        ],
      }),
      go('wedding-yard', {
        by: 'foot',
        r: 3,
        goal: ['เข้าไปหลังตึก', 'Take it in, behind the shops'],
        talk: [
          [
            ['tonkhao', '(วิทยุ) เจอเจ้าบ่าวแล้ว อยู่ในห้องน้ำ แหวนก็อยู่ด้วย', '(radio) Found the groom. He’s in the bathroom. So is the ring.', { at: 0.1 }], // prettier-ignore
          ],
        ],
      }),
      scene(
        {
          at: 'wedding-yard',
          cast: { nop: [0.5, 1.5, 235], fah: [-0.55, 1.6, 150] },
          you: [0, -0.5, 0],
          hour: 6.95,
          sky: 'clear',
          shots: {
            0: ['spot', [0.6, -5.6, 1.9], [0, 2, 1.35], 48, 0.6],
            1: ['close', 'fah'],
            2: ['insert', 'garland'],
            3: ['close', 'nop'],
            4: ['spot', [2.5, -0.3, 1.45], [0.7, -1.6, 0.72], 36, 0.2],
            6: ['close', 'fah'],
            7: ['spot', [0.25, 5, 1.75], [0.15, -3, 1.05], 48, -0.5],
          },
          music: 'krathong',
        },
        ['nop', 'ผมอยู่ในห้องน้ำชั่วโมงนึง นึกว่าฟ้าจะเปลี่ยนใจ', 'I hid in the bathroom for an hour. I thought she’d change her mind.'],
        ['fah', 'ฉันยืนอยู่หน้าห้องน้ำ ชั่วโมงเดียวกัน', 'I was outside the bathroom. Same hour.'],
        ['fah', 'ใครร้อยคะ ...สวยจัง', 'Who made this? ...Look at it.'],
        ['nop', 'ป้าเขาไม่ยอมบอกชื่อ แล้วก็ไม่ยอมเอาเงิน', 'She wouldn’t tell me her name. She wouldn’t take my money, either.'],
        ['nop', 'เราเลยเว้นเก้าอี้ไว้ตัวนึง แถวหน้า', 'So we kept a chair. Front row.', { wait: 3, act: 'point' }],
        ['malai', '(วิทยุ) ...ฉันใส่ผ้ากันเปื้อนอยู่นะ', '(radio) ...I’m in my apron.', { wait: 3.4 }],
        ['fah', 'มาทั้งผ้ากันเปื้อนเลยค่ะ', 'Then come in your apron.', { mood: 'soft' }],
        ['malai', '(วิทยุ) ห้าสิบปี ...เพิ่งรู้ว่ามันไปไหน', '(radio) Fifty years. ...So this is where they go.', { wait: 3, mood: 'soft' }],
      ),
    ],
  }),
  side({
    id: 'side/bangpu',
    name: ['ถ่ายรูปนกนางนวลที่บางปู', 'Photograph Seagulls at Bang Pu'],
    about: ['กล้องส่องทางไกลหนึ่งอัน กับนกที่บินมาจากไซบีเรีย', 'A pair of binoculars, and birds that fly in from Siberia.'],
    at: 'bangpu-gate',
    who: 'local2',
    minutes: 3,
    items: ['samutprakan'],
    gives: { baht: 400, stamp: 'bang-pu' },
    steps: [
      meet('local2', 'bangpu-bay', ['คืนกล้องส่องทางไกลให้คุณตาที่ริมราว', 'Return the binoculars to the man at the rail'], [
        ['local2', 'ปีที่กล้องหาย ฉันเลยต้องดูด้วยตาเปล่า', 'The year I lost these I had to watch with my bare eyes.'],
        ['local2', 'เห็นชัดกว่าเดิมอีก เพราะต้องเดินเข้าไปใกล้', 'Saw them better, in fact. I had to walk closer.', { mood: 'soft' }],
        ['local2', 'ไปถ่ายรูปให้ฉันหน่อยสิ ก่อนเขาไปนอนกัน', 'Go and take a picture for me, before they turn in.', { act: 'point' }],
      ], { hour: 17, sky: 'clear', way: 'bangpu-gate', scene: { at: 'bangpu-bay', hour: 17.1, you: [-0.4, -0.7, 60], cast: { local2: [0.75, 0.1, 235] }, shots: {
        0: ['spot', [-2.6, -1.9, 1.75], [2, 3, 1.35], 46, 0.35], 1: ['close', 'local2'], 2: ['spot', [-1.7, -2.4, 2.0], [3, 16, 1.6], 50, 0.5],
      } } }), // prettier-ignore
      photo('bangpu-gulls', {
        from: 'bangpu-pier',
        r: 9,
        way: 'bangpu-bay',
        hour: 17.6,
        goal: ['ถ่ายฝูงนางนวลปลายสะพาน', 'Photograph the gulls at the end of the pier'],
        music: 'sea',
      }),
      scene(
        { at: 'bangpu-pier', hour: 17.7, quick: 5, you: [0.2, 0.4, 250], cast: { local2: [-0.9, 0.9, 60] }, shots: { 0: ['spot', [-3.4, -1.6, 1.9], [1.4, 2.6, 1.3], 40, 0.25], 1: ['over', 'local2', 'you'], 2: ['spot', [-7, -6, 2.6], [3, 4, 1.5], 46, 0.7] } }, // prettier-ignore
        ['local2', 'ตัวซ้ายสุดน่ะ มาทุกปี ขาเป๋ข้างหนึ่ง หกพันกิโล', 'The one on the left comes every year. Limps. Six thousand kilometres.'],
        ['tonkhao', '(วิทยุ) ช้ากี่นาที', '(radio) How many minutes late?'],
        ['local2', 'ไม่เคยช้าเลยลูก', 'Never been late once, child.'],
      ),
    ],
  }),
  side({
    id: 'side/kret',
    name: ['ปั่นจักรยานที่เกาะเกร็ด', 'Cycle on Koh Kret Island'],
    about: ['หม้อดินใบหนึ่ง ปั้นเอียงโดยตั้งใจ หรือไม่ตั้งใจ', 'A clay pot that leans. On purpose, or not.'],
    at: 'kret-stupa',
    who: 'kret',
    minutes: 3,
    items: ['nonthaburi'],
    gives: { baht: 450, stamp: 'koh-kret' },
    steps: [
      meet('kret', 'kret-stupa', ['พบพี่เกร็ดที่เจดีย์เอียง เกาะเกร็ด', 'Meet Kret at the leaning stupa'], [
        ['kret', 'หม้อเอียงเหมือนเจดีย์เอียงเลย ปู่ปั้นไว้', 'It leans like our leaning stupa. My grandfather made it.'],
        ['kret', 'คนอื่นว่าเสีย ปู่บอกว่าแม่น้ำก็ไม่ได้ตรงนี่', 'People said it was spoiled. He said, the river isn’t straight either.', { mood: 'soft' }],
        ['kret', 'เอาไปที่เตาเผาให้หน่อย ใส่ตะกร้าจักรยาน ค่อย ๆ ไป', 'Could you take it to the kiln? In the bicycle basket. Gently.'],
        ['kret', 'ผมไปทางลัด คุณไปทางสวย', 'I’ll take the short way. You take the pretty one.', { act: 'point' }],
      ], { scene: { hour: 17.1, sky: 'clear', at: 'kret-stupa', cast: { kret: [1, 1.7, 215] }, you: [-0.5, 0, 25], shots: {
        0: ['spot', [-2.6, -6.2, 1.3], [1.4, 6, 3.7], 58, 0.5], 1: ['insert', 'leaner'], 2: ['close', 'kret'],
      } } }), // prettier-ignore
      ride('bicycle', 'kret-bike', { as: 'pots' }),
      go('kret-kiln', { by: 'bicycle', carry: 'pot', r: 7, way: 'kret-bike', goal: ['ปั่นเลียบแม่น้ำไปที่เตาเผา', 'Cycle along the river to the kiln'], music: 'garden', talk: [
        [['kret', '(ตะโกน) เกาะนี้ไม่มีรถยนต์ มีแต่คนมอญ หมา แล้วก็ทอดมันหน่อกะลา', '(shouts) No cars on this island! Just Mon families, dogs and fishcakes!', { at: 0.06 }]],
        [['kret', '(วิทยุ) เจอทางแคบ คนถือถาดขนมไปก่อนเสมอ', '(radio) Where it’s narrow, whoever carries sweets goes first.', { at: 0.5 }]],
      ] }), // prettier-ignore
      scene(
        {
          at: 'kret-kiln',
          cast: { kret: [-1.3, 1.5, 100] },
          you: [0.3, -0.2, 20],
          shots: {
            0: ['spot', [3.1, 4.1, 1.75], [-1.9, -0.6, 0.95], 48, 0.3],
            1: ['close', 'kret'],
            2: ['insert', 'upright'],
            3: ['close', 'kret'],
          },
          music: 'garden',
        },
        ['kret', 'มาแล้วเหรอ ...ไม่ร้าวเลย', 'There you are. ...Not a crack in it.'],
        ['kret', 'วางตรงช่องว่างนั้น ปู่เว้นไว้ตั้งแต่ปี 2500', 'Put it there, in the gap. He’s kept that gap since 1957.', { act: 'point' }],
        ['kret', '...ตรง', '...It’s straight.', { wait: 3 }],
        ['kret', 'พื้นมันเอียงมาตลอด ปู่วัดไว้แล้วนี่หว่า', 'It’s the FLOOR that leans. He measured it. The old devil.'],
        ['kret', 'ทั้งเกาะหัวเราะหม้อใบนี้มาหกสิบปี', 'This whole island laughed at that pot for sixty years.', { mood: 'soft' }],
      ),
    ],
  }),
  side({
    id: 'side/samutsakhon',
    name: ['เก็บเกลือหนีฝน', 'Save the Salt From the Rain'],
    about: ['ฝนกำลังมา เกลือทั้งนากองอยู่กลางแจ้ง', 'Rain is coming, and a whole field of salt lies in the open.'],
    at: 'salt-hut',
    who: 'kluea',
    minutes: 1,
    items: ['samutsakhon'],
    gives: { baht: 600, stamp: 'salt' },
    steps: [
      meet('kluea', 'salt-hut', ['คืนหมวกงอบให้ลุงเกลือ', 'Return the palm-leaf hat to Uncle Kluea'], [
        ['kluea', 'หมวกฉัน! ...ใส่ไม่ทันแล้ว ดูนั่น', 'My hat! ...No time to wear it. Look at that.', { act: 'point' }],
        ['kluea', 'เกลือสี่เดือน ฝนสิบนาที เดาซิใครชนะ', 'Four months of salt. Ten minutes of rain. Guess who wins.'],
        ['kluea', 'เอากระบะไป ขนกองที่เหลือเข้ายุ้ง', 'Take the pick-up. Get the last heaps into the barn.'],
      ], { scene: { at: 'salt-hut', cast: { kluea: [0.6, 1.2, 200] }, you: [-0.4, 0, 10], hour: 16.2, sky: 'haze', shots: {
        0: ['spot', [3.4, -3.1, 1.75], [-1.2, 8, 0.75], 50, 0.4], 1: ['close', 'kluea'], 2: ['spot', [-6, 9, 7], [2, 60, 0], 50, 1.4],
      } } }), // prettier-ignore
      ride('pickup', 'salt-road', { as: 'saltcar' }),
      find(['salt-heap-1', 'salt-heap-2', 'salt-heap-3'], { all: true, by: 'pickup', r: 8, time: 90, sky: 'storm', slow: 330, fills: 'salt', stop: ['จอดข้างกองเกลือ', 'Stop beside the heap'], music: 'storm', goal: ['เก็บเกลือสามกองก่อนฝนลง', 'Load three heaps before the rain'], lines: {
        'salt-heap-1': [['kluea', 'ตักเร็ว! อย่าเอาดินมาด้วย! ...เอามานิดหน่อยก็ได้!', 'Shovel! Not the mud! ...All right, a bit of mud!']],
        'salt-heap-2': [['kluea', 'เมฆมันเดินเร็วกว่าเมียฉันอีก!', 'That cloud’s moving faster than my wife!']],
      } }), // prettier-ignore
      go('salt-barn', { by: 'pickup', open: true, r: 7, time: 38, stop: true, bed: 'salt', goal: ['เข้ายุ้ง!', 'Into the barn!'] }),
      scene(
        {
          at: 'salt-inside',
          cast: { kluea: [-0.75, 0.9, 20] },
          you: [0.6, 0.7, 350],
          hour: 16.6,
          sky: 'storm',
          shots: {
            0: ['spot', [0.2, -2.2, 1.75], [0, 6, 1.35], 58, 0.2],
            1: ['close', 'kluea'],
            2: ['spot', [-1.7, 3.3, 1.5], [0.15, 0.5, 1.32], 44, 0.2],
            3: ['insert', 'hat'],
          },
        },
        ['kluea', '...ทัน เม็ดแรกตกบนหลังคาพอดี ฟังสิ', '...Made it. First drop on the roof. Listen.', { wait: 3.4 }],
        ['kluea', 'เมียฉันบอกว่าปลูกข้าวสิ ข้าวไม่ละลาย', 'My wife says grow rice. Rice doesn’t dissolve.'],
        ['kluea', 'ฉันบอกว่า ข้าวไม่ใส่เกลือ ใครจะกิน', 'I say, and who’d eat it without salt?', { act: 'laugh' }],
        ['kluea', 'เออ ...หมวก', 'Right. ...The hat.', { act: 'take' }],
      ),
      scene(
        {
          at: 'salt-inside',
          cast: { hatted: [-0.75, 0.9, 20], kluea: [0, -46, 0] },
          you: [0.6, 0.7, 350],
          shots: { 0: ['spot', [-0.2, 6.5, 1.6], [-0.05, 0.6, 1.4], 40, 0.3] },
        },
        ['hatted', 'ในยุ้งไม่มีแดด ไม่มีฝน ...แต่ค่อยยังชั่ว', 'No sun in here. No rain either. ...That’s better, though.', { wait: 3.6 }],
      ),
    ],
  }),
  side({
    id: 'side/nakhonsawan',
    name: ['ขับเรือไปดูแม่น้ำสองสี', 'Boat to Where Two Rivers Meet'],
    about: ['ตรงที่น้ำปิงกับน้ำน่านมาเจอกัน แล้วยังไม่ยอมเข้ากัน', 'Where two rivers meet and take a while to get on.'],
    at: 'paknam-pier',
    who: 'ping',
    minutes: 7,
    items: ['nakhonsawan'],
    gives: { baht: 500, stamp: 'chao-phraya-zero' },
    steps: [
      meet('ping', 'paknam-pier', ['พบน้าปิงที่ปากน้ำโพ', 'Meet Na Ping at Pak Nam Pho'], [
        ['ping', 'ขวดน้ำสองขวด! ขวดเขียวน้ำปิง ขวดแดงน้ำน่าน', 'My two bottles! Green’s the Ping, red’s the Nan.'],
        ['ping', 'ฉันแต่งงานตรงนี้ เขามาจากน่าน ฉันมาจากปิง ชื่อก็บอก', 'I got married here. He’s from the Nan. I’m from the Ping, as you’d guess.'],
        ['ping', 'ไปตักน้ำใหม่ให้หน่อย ฝั่งละขวด อย่าตักตรงกลาง', 'Fetch me fresh ones, would you? One from each side. Not the middle.', { act: 'give' }],
      ], { scene: { hour: 7.5, sky: 'clear' } }), // prettier-ignore
      ride('longtail', 'paknam-water', { as: 'pingboat' }),
      find(['paknam-green', 'paknam-red'], { all: true, by: 'longtail', r: 24, goal: ['ตักน้ำฝั่งเขียวกับฝั่งแดง', 'Fill one bottle green, one red'], music: 'river', lines: {
        'paknam-green': [['ping', '(วิทยุ) เขียวแล้ว ใจเย็น น้ำปิงมาจากเชียงดาว', '(radio) That’s the green one. It’s come from Chiang Dao. It’s in no hurry.']],
        'paknam-red': [['ping', '(วิทยุ) แดงแล้ว ใจร้อน เหมือนเขาแหละ', '(radio) That’s the red one. Hot-tempered. Like him.']],
      } }), // prettier-ignore
      go('paknam-meet', { by: 'longtail', r: 26, goal: ['ไปตรงที่สองสีบรรจบกัน', 'Go to where the colours meet'], stop: true }),
      scene(
        { at: 'paknam-meet', you: [0, 0, 0], hour: 9, quick: 7, music: 'river', shots: { 0: ['spot', [-7, -20, 9], [3, 26, 0], 50, 0.8], 1: ['spot', [-6, -70, 62], [-6, 90, 0], 48, 0.8], 2: ['spot', [0, 62, 48], [6, -130, 0], 50, 1.2] } }, // prettier-ignore
        ['ping', 'เห็นเส้นไหม มันไหลเคียงกันไปหลายร้อยเมตร ไม่ยอมผสม', 'See the line? They run side by side for ages and won’t mix.'],
        ['ping', 'แล้วพอถึงสะพาน ก็ลืมไปแล้วว่าใครเป็นใคร', 'And by the bridge they’ve forgotten which was which.'],
        ['ping', 'จากตรงนี้ไป เขาเรียกเจ้าพระยา ชื่อใหม่ของสองคน', 'From here on it’s the Chao Phraya. A new name for the two of them.'],
      ),
    ],
  }),
  side({
    id: 'side/uthaithani',
    name: ['พายเรือส่งจดหมาย', 'Deliver a Letter by Rowing Boat'],
    about: ['จดหมายจ่าหน้าถึงบ้านที่ย้ายที่ตามระดับน้ำ', 'A letter to a house that moves up and down with the river.'],
    at: 'sakae-market',
    who: 'phae',
    minutes: 8,
    items: ['uthaithani'],
    gives: { baht: 450, car: 'rowboat', stamp: 'sakae-krang' },
    steps: [
      say(
        [
          'tonkhao',
          'จดหมายถึง "แพยายแพ" บ้านเลขที่ลอยอยู่ บุรุษไปรษณีย์ลาออก',
          'A letter to “Raft of Yai Phae”. The address floats. The postman resigned.',
        ],
        ['tonkhao', 'แม่น้ำสะแกกรัง มีบ้านแพเป็นร้อยหลัง ถามเอา', 'There are scores of raft houses on the Sakae Krang. We’ll ask.'],
      ),
      ride('rowboat', 'sakae-water', { as: 'post' }),
      put({ local3: 'sakae-shop', local1: 'sakae-old' }),
      find(['sakae-raft-1', 'sakae-raft-2', 'sakae-raft-3'], { by: 'rowboat', r: 14, is: 'sakae-raft-3', music: 'river', hour: 6.8, goal: ['พายถามทีละแพ', 'Row from raft to raft and ask'], lines: {
        'sakae-raft-1': [['local3', 'ยายแพเหรอ เมื่อหน้าฝนอยู่ข้างบ้านฉัน ตอนนี้ลงไปแล้ว', 'Yai Phae? She was next door in the rains. She’s drifted since.']],
        'sakae-raft-2': [['local1', 'แพที่มีเตยหอมสามแถว ปลาแรดสองกระชัง แมวหนึ่งตัว', 'Look for three rows of pandan, two cages of fish and a cat.']],
      } }), // prettier-ignore
      scene(
        {
          at: 'sakae-phae',
          cast: { phae: [0.72, -0.2, 272, 'floor'] },
          you: [-0.72, 0.28, 95, 'floor'],
          shots: {
            0: ['spot', [-0.35, 3.7, 1.5], [0.05, 0, 0.62], 38, -0.06],
            1: ['spot', [-2.1, 1.0, 1.15], [4, -0.2, 0.75], 44, 0.02],
            2: ['spot', [-0.75, 0.95, 0.92], [0.72, -0.2, 0.74], 32, 0],
          },
        },
        [
          'phae',
          'จดหมายจากลูกสาว สิบสี่ปีก่อน บอกว่าให้ย้ายขึ้นบก',
          'From my daughter, fourteen years ago. She says, move onto dry land.',
          { act: 'read' },
        ],
        ['phae', 'ป่านนี้เขาย้ายมาอยู่แพข้าง ๆ แล้ว', 'She lives on the next raft now.', { act: 'point' }],
        [
          'phae',
          'บนบกน้ำขึ้นก็ท่วม ที่นี่น้ำขึ้นก็สูงขึ้น',
          'On land, when the river rises you’re flooded. Here you’re just taller.',
          { mood: 'soft' },
        ],
      ),
    ],
  }),
  side({
    id: 'side/angthong',
    name: ['ตีกลองใบยักษ์', 'Play a Giant Drum'],
    about: ['กลองใหญ่ที่สุดในหมู่บ้าน ตีได้ครึ่งจังหวะมาหกปี', 'The biggest drum in the village has kept half a beat for six years.'],
    at: 'drum-yard',
    who: 'klong',
    minutes: 3,
    items: ['angthong'],
    gives: { baht: 450, stamp: 'ekkarat-drums' },
    steps: [
      meet('klong', 'drum-yard', ['คืนไม้กลองให้ลุงกลอง', 'Return the drumstick to Uncle Klong'], [
        ['klong', 'ตุ้ม ...', 'BOOM. ...', { act: 'drum', wait: 2.2 }],
        ['klong', 'ได้ยินไหม มันควรเป็นตุ้ม-ตุ้ม หกปีแล้ว', 'Hear that? It ought to be boom-BOOM. Six years.'],
        ['klong', 'ไม้มันมีคู่ ใช้ไม้อื่น กลองมันรู้', 'They’re a pair. I tried another. The drum knew.'],
        ['klong', 'เอ้า เธอถือข้างนั้น ฉันถือข้างนี้', 'Come on. You take that one. I’ll take this.', { act: 'give' }],
      ], { scene: { at: 'drum-yard', cast: { klong: [-0.62, 1.62, 20] }, you: [0.9, 0.9, 330], hour: 16.4, sky: 'clear', shots: {
        0: ['spot', [-3.3, -1.5, 1.5], [0.15, 2.1, 1.05], 46, 0.3], 1: ['close', 'klong'], 2: ['two', 'klong', 'you'], 3: ['over', 'you', 'klong'],
      } } }), // prettier-ignore
      cook('drum', [
        [0, 'left', 'ตุ้ม', 'Boom'], [1, 'right', 'ตุ้ม', 'Boom'], [2, 'left', 'ตุ้ม', 'Boom'], [2.5, 'left', 'ตุ้ม', 'Boom'], [3, 'right', 'ปัง', 'BANG'],
        [4, 'left', 'ตุ้ม', 'Boom'], [5, 'right', 'ตุ้ม', 'Boom'], [6, 'left', 'ตุ้ม', 'Boom'], [6.5, 'left', 'ตุ้ม', 'Boom'], [7, 'up', 'ชู', 'Up!'],
        [8, 'left', 'ตุ้ม', 'Boom'], [8.5, 'right', 'ตุ้ม', 'Boom'], [9, 'left', 'ตุ้ม', 'Boom'], [9.5, 'right', 'ตุ้ม', 'Boom'], [10, 'use', 'ปัง!', 'BANG!'],
      ], { rounds: 3, bpm: 100, pass: 0.5, tune: 'drums',
        scene: { at: 'drum-yard', cast: { klong: [-0.62, 1.62, 12] }, you: [0.62, 1.62, 348], hour: 16.4 },
        shots: { 0: ['spot', [2.9, -1.5, 1.6], [0, 2.6, 1.1], 46, 0.3], 5: ['spot', [-3, 0.4, 1.3], [0, 2.2, 1.2], 44, 0.3], 10: ['spot', [0, -2.6, 1.5], [0, 2.4, 1.15], 46, 0] },
        acts: Object.fromEntries(Array.from({ length: 15 }, (_, i) => [i, ['klong', 'drum']])), goal: ['ตีกลองคู่กับลุงกลอง', 'Drum with Uncle Klong'] }), // prettier-ignore
      say(
        ['klong', 'นั่นแหละ! ...ได้ยินไหม หมาทั้งหมู่บ้านดีใจ', 'THAT’S it! ...Hear that? Every dog in the village is pleased.'],
        [
          'klong',
          'กลองทัดบ้านเราไปทั่วประเทศ แต่ใบนี้ไม่ขาย มันขี้เหงา',
          'Our drums go all over the country. Not this one. It gets lonely.',
        ],
        [
          'klong',
          'พามันไปดูโรงเรียนหน่อย เด็ก ๆ เคยได้ยินแต่ครึ่งเพลง',
          'Let’s take it to the school. Those children only know half the tune.',
        ],
      ),
      ride('pickup', 'drum-road', { as: 'drumcar', with: 'klong' }),
      go('drum-school', { by: 'pickup', r: 13, carry: 'drum', stop: true, goal: ['พากลองไปโรงเรียน อย่าให้กลิ้ง', 'Take the drum to school. Don’t let it roll.'], music: 'drums', talk: [
        [['klong', 'ขับนิ่ม ๆ มันตื่นเต้นแล้วจะดังเอง', 'Gently. When it’s excited it goes off by itself.', { at: 0.15 }]],
        [['klong', 'หลานฉันเกิดมาก็ได้ยินแต่ ตุ้ม...', 'My grandson has only ever heard BOOM...', { at: 0.5 }], ['klong', '...เขาเดินทีละก้าวแล้วหยุด หมอก็หาสาเหตุไม่เจอ', '...He walks one step and waits. The doctors were baffled.']],
      ] }), // prettier-ignore
      scene(
        {
          at: 'drum-floor',
          cast: {
            klong: [-0.62, 1.1, 12],
            dino: [-1.7, -2.2, 20],
            pupil1: [-3.1, -1.5, 40],
            pupil2: [2.7, -1.7, 330],
            nok: [1.6, -2.9, 340],
          },
          you: [0.62, 1.1, 348],
          hour: 16.8,
          sky: 'clear',
          shots: {
            0: ['spot', [3.4, -5.4, 1.9], [-0.4, 1.2, 1.1], 50, 0.6],
            1: ['spot', [1.7, 0.2, 1.35], [-1, -2.6, 0.85], 54, 0.3],
          },
          music: 'drums',
        },
        ['klong', 'ตุ้ม ...', 'BOOM. ...', { act: 'drum', wait: 2 }],
        ['dino', '...', '...', { wait: 2 }],
        ['you', '...ตุ้ม', '...BOOM.', { act: 'drum', wait: 2 }],
      ),
      scene(
        {
          at: 'drum-floor',
          cast: { klong: [-0.62, 1.1, 12], dino: [-1.7, -2.2, 20], pupil1: [-3.1, -1.5, 40], pupil2: [2.7, -1.7, 330], pupil3: [1.4, -3.1, 340], pupil4: [-0.4, -3.3, 10], nok: [3.8, -0.2, 300] }, // prettier-ignore
          you: [0.62, 1.1, 348],
          hour: 16.8,
          shots: {
            0: ['spot', [-1.8, 3.0, 1.65], [-0.68, 1.05, 1.5], 27, 0.1],
            1: ['close', 'dino'],
            2: ['spot', [-1.5, 2.9, 1.75], [-0.95, -0.6, 1.2], 46, 0.3],
          },
          keep: true,
        },
        ['klong', 'หลานฉันรอจังหวะนี้มาหกปี', 'My grandson has waited six years for that one.'],
        ['dino', 'ตา... มันมีต่อด้วยเหรอ', 'Grandpa... there’s MORE of it?', { mood: 'soft' }],
        ['klong', 'มีอีกเยอะเลย', 'There’s a lot more of it.', { act: 'laugh', mood: 'soft' }],
      ),
      scene(
        {
          at: 'drum-floor',
          cast: { klong: [-0.62, 1.1, 12, 'drum'], dino: [-1.2, -1.7, 20, 'dance'], pupil1: [-2.9, -1.5, 60, 'dance'], pupil2: [2.7, -1.7, 330, 'dance'], pupil3: [1.4, -3.1, 200, 'dance'], pupil4: [-2.2, -3.4, 90, 'dance'], nok: [3.8, -0.2, 300, 'dance'] }, // prettier-ignore
          you: [0.62, 1.1, 348, 'drum'],
          hour: 16.8,
          shots: { 0: ['spot', [-4.4, -5.6, 1.9], [0, -0.6, 0.85], 50, 0.9] },
          music: 'drums',
        },
        ['crowd', '(ทั้งโรงเรียนเต้น ครบสองจังหวะ เป็นครั้งแรก)', '(a whole school dances, on both beats, for the first time)', { wait: 5 }], // prettier-ignore
      ),
    ],
  }),
  side({
    id: 'side/suphanburi',
    name: ['ดวลเพลงอีแซว', 'Win a Rhyming Contest'],
    about: [
      'พัดหนึ่งเล่มของแม่เพลงอีแซว ใครจะคืน ต้องว่ากลอนให้ชนะ',
      'The fan of a folk-song queen. To return it you must win an argument in rhyme.',
    ],
    at: 'samchuk-market',
    who: 'euang',
    minutes: 2,
    items: ['suphanburi'],
    gives: { baht: 500, stamp: 'sam-chuk', radio: 'i-saew' },
    steps: [
      meet('euang', 'samchuk-market', ['หาแม่เอื้องหน้าตลาดร้อยปี', 'Find Mae Uang outside the old market'], [
        ['euang', 'พัดของแม่เรา หายไปเหงาใจ', 'My mother’s fan, gone from my hand.', { act: 'fan' }],
        ['euang', 'ใครเก็บมาให้ ต้องว่ากลอนไหวจึงได้คืน', 'Who’d give it back must rhyme on demand.', { act: 'fan' }],
        ['tonkhao', '...เธอพูดเป็นกลอนตลอดเลยเหรอ', '...Does she ALWAYS talk like that?'],
        ['euang', 'เอ้า เริ่ม', 'Ready? Go.', { wait: 1.4 }],
      ], { scene: { cast: { euang: null, tonkhao: [1.4, 0.8, 230, 'stand'] } } }), // prettier-ignore
      choose(['euang', 'มาจากกรุงเทพฯ แดนไกล เอาอะไรมาอวด', 'You’ve come from the city, so what have you got?'], ['มีแต่พัดเก่าหนึ่งเล่ม กับรถที่ปวดเข่า', 'One fan and a tuk-tuk that’s falling to bits.', { set: { a: 0 } }], ['มีตุ๊กตุ๊กบินได้หนึ่งคัน กับกาแฟหมดหนึ่งขวด', 'A tuk-tuk that flies and an empty coffee pot.', { set: { a: 1 } }]), // prettier-ignore
      choose(['euang', 'คนหนุ่มสาวสมัยนี้ ไม่มีเวลาฟัง', 'You young ones today have no time for a song.'], ['ฟังอยู่นี่ไง ถึงได้นั่งจนขาชา', 'I’ve sat and I’ve listened till both my legs hurt.', { set: { b: 0 } }], ['ก็เพลงมันยาว แต่ฟังแล้วยังอยากฟังต่ออีกครั้ง', 'We’d stay to the end if it weren’t quite so long.', { set: { b: 1 } }]), // prettier-ignore
      choose(['euang', 'แล้วพัดเล่มนี้ จะคืนใครดี ว่ามา', 'So whose is this fan, then? Come on, who’s to say?'], ['ของคนที่โบกแล้ว ลมมันรู้จักหน้า', 'It’s hers whom the wind knows, and always obeys.', { set: { c: 1 } }], ['ของแม่ครับ ของแม่ค่ะ ของแม่เถอะนะ', 'It’s yours. It’s all yours. Please just take it away.', { set: { c: 1 } }]), // prettier-ignore
      say(
        ['euang', '...ใครสอน', '...Who taught you that?'],
        ['euang', 'เดินไปท่าน้ำด้วยกัน แม่ฉันเคยร้องตรงนั้นทุกคืน', 'Walk me to the landing. My mother sang there every night.'],
      ),
      go('samchuk-landing', { by: 'foot', with: 'euang', r: 6, hour: 17.8, music: 'dusk', goal: ['เดินไปท่าน้ำกับแม่เอื้อง', 'Walk to the landing with Mae Uang'], talk: [
        [['euang', 'ตลาดนี้ร้อยปี ไม้มันลั่นเป็นจังหวะ', 'A hundred years old, our market. The boards creak in time.', { at: 0.05 }]],
        [['euang', 'คนขายขนมจ่ายแม่ด้วยขนม แม่เลยเสียงหวาน ฟันเลยผุ', 'They paid her in sweets. It did her voice good. Not her teeth.', { at: 0.5 }]],
      ] }), // prettier-ignore
      scene(
        {
          at: 'samchuk-landing',
          cast: { euang: [0.75, 0.5, 285] },
          you: [-0.65, 0.2, 75],
          hour: 17.8,
          music: 'dusk',
          shots: { 0: ['spot', [0.35, -4.2, 1.75], [0, 8, 1.05], 42, 0.12], 1: ['close', 'euang'] },
        },
        ['euang', 'แม่ฉันว่ากลอนสู้กับพ่อฉันสามคืน แล้วก็แต่งงานกัน', 'My mother and father duelled for three nights. Then they got married.'],
        ['euang', 'ไม่มีใครรู้ว่าใครชนะ สองคนนั้นก็ไม่รู้', 'Nobody knows who won. Nor did they.'],
      ),
    ],
  }),
  side({
    id: 'side/kanchanaburi',
    name: ['เดินข้ามสะพานมอญ', 'Walk the Mon Wooden Bridge'],
    about: ['รองเท้าเด็กคู่หนึ่ง ข้ามสะพานมอญมาแล้วไม่ได้ข้ามกลับ', 'A child’s shoes that crossed the Mon bridge and never went back.'],
    at: 'sangkhla-town',
    who: 'chan',
    minutes: 2,
    items: ['kanchanaburi'],
    gives: { baht: 550, stamp: 'mon-bridge', outfit: 'thanaka' },
    steps: [
      {
        hour: 6.8,
        quick: 0,
        sky: 'haze',
        slow: 0,
        ...say(['tonkhao', 'สังขละบุรี ลงรถแล้วเดิน สะพานไม้ยาวที่สุดในประเทศ', 'Sangkhla Buri. On foot from here. The longest wooden bridge in the country.']), // prettier-ignore
      },
      go('sangkhla-bridge', { by: 'foot', way: 'sangkhla-town', r: 5, hour: 6.8, sky: 'haze', music: 'dawn', goal: ['เดินข้ามสะพานไม้', 'Walk across the wooden bridge'], talk: [
        ['crowd', 'ทาแป้งไหมคะ ทานาคา เย็นดี', 'Some thanaka on your cheeks? It’s cooling.', { at: 0.4 }],
        ['tonkhao', '(วิทยุ) ทาเลยพี่ เหมือนตั๋วที่โดนปั๊มแล้ว', '(radio) Go on. You’ll look like a stamped ticket.'],
      ] }), // prettier-ignore
      meet('chan', 'sangkhla-mon', ['เดินต่อไปหามิจันทร์', 'Walk on to Mi Chan'], [
        ['chan', 'ฝั่งโน้นพูดไทย ฝั่งนี้พูดมอญ กลางสะพานพูดอะไรก็ได้', 'They speak Thai over there, Mon over here. On the bridge, anything.'],
        ['chan', 'รองเท้าคู่นี้ของฉัน ตอนห้าขวบ แม่อุ้มข้ามมาตอนน้ำขึ้น', 'These were mine. I was five. My mother carried me over in the flood.', { act: 'take', mood: 'soft', shot: ['insert', 'shoes'] }],
        ['chan', 'เขาว่าหมู่บ้านเก่าอยู่ใต้น้ำ หน้าแล้งยังเห็นยอดโบสถ์', 'The old village is under the lake. In the dry season the roof comes up.', { act: 'point' }],
        ['chan', 'ลูกสาวฉันห้าขวบพอดี', 'My daughter’s just turned five.', { wait: 2.6 }],
        ['chan', '...คับไป เด็กสมัยนี้เท้าใหญ่', '...Too tight. Children have such big feet nowadays.'],
      ], { way: 'sangkhla-bridge', scene: { at: 'sangkhla-mon', cast: { chan: [0.8, 1.5, 200], mimi: [1.25, 2.2, 250] }, you: [-0.4, 0.2, 20], hour: 7, quick: 8, music: 'dawn', shots: {
        0: ['spot', [-1.1, -4.8, 2.1], [1.4, 24, 0.4], 50, 0.5], 2: ['spot', [1.6, 3.6, 1.9], [-3.4, -30, 0.2], 50, 0.4], 3: ['spot', [-1.3, 0.6, 1.4], [1.05, 1.95, 1.0], 48, 0.2], 4: ['spot', [-1.25, 2, 1.15], [1.1, 1.9, 0.86], 50, 0.2],
      } } }), // prettier-ignore
    ],
  }),
  side({
    id: 'side/ratchaburi',
    name: ['ส่งโอ่งมังกร', 'Deliver a Dragon Jar'],
    about: ['โอ่งหนึ่งใบ มังกรขาดเล็บไปหนึ่ง เจ้าของเขาตามหาเล็บ', 'A water jar whose dragon lacks one claw. We have the claw.'],
    at: 'jar-works',
    who: 'ong',
    minutes: 5,
    items: ['ratchaburi'],
    gives: { baht: 600, stamp: 'dragon-jar' },
    steps: [
      meet('ong', 'jar-works', ['พบช่างโอ่งที่โรงปั้น', 'Meet the potter at the jar works'], [
        ['ong', 'มังกรห้าเล็บ ฉันปั้นสี่ แล้วเล็บที่ห้าก็หายไปกับรถไฟ', 'Five claws. I’d made four. The fifth went off on a train.'],
        ['ong', 'ลูกค้าบอกว่าไม่เป็นไร ฉันบอกว่ามังกรเป็นไร', 'The customer said never mind. I said, the dragon minds.', { mood: 'soft', shot: ['insert', 'dragonjar'] }],
        ['ong', '(ติดเล็บ) ...อ้า ทีนี้ต้องส่งแล้ว ช้าไปสิบเอ็ดปี', '(presses the claw on) ...Ahh. Now it must be delivered. Eleven years late.'],
      ]), // prettier-ignore
      ride('pickup', 'jar-road', { as: 'jar' }),
      go('jar-pier', { by: 'pickup', carry: 'jar', r: 14, goal: ['ขนโอ่งไปส่งที่ริมแม่น้ำแม่กลอง', 'Take the jar to the Mae Klong riverside'], music: 'drive', talk: [
        [['ong', 'ลูกระนาดข้างหน้า! โอ่งร้องไห้เป็นนะ!', 'Speed bump! Jars can cry, you know!', { at: 0.2 }]],
        [['ong', 'ข้างในโอ่งเย็นเสมอ ตอนเด็กฉันซ่อนตัวในนั้น', 'It’s always cool inside a jar. I used to hide in them.', { at: 0.6 }]],
      ], oops: { spill: ['เสียงร้าว ...โอเค ยังไม่ร้าว แต่มันกลัวแล้ว เอาใหม่', 'A crack. ...No, all right. But it’s frightened now. Again.'] } }), // prettier-ignore
      scene(
        {
          at: 'jar-landing',
          cast: { local1: [-0.75, 1.5, 60], ong: [0.95, 1.3, 290] },
          you: [1.9, 0.2, 320],
          hour: 17.4,
          sky: 'clear',
          shots: {
            0: ['spot', [-2.9, -2.1, 1.6], [0.45, 1.7, 0.72], 48, 0.4],
            1: ['close', 'local1'],
            2: ['insert', 'dragonjar'],
            3: ['spot', [-0.7, -0.9, 1.55], [0.75, 1.3, 1.2], 38, 0.15],
            4: ['two', 'local1', 'ong'],
            5: ['spot', [1.2, -3.6, 1.9], [0.3, 1.6, 0.55], 50, -0.5],
          },
          music: 'dusk',
        },
        ['local1', 'สั่งไว้ห้าใบ ตอนลูกสาวแต่ง ได้มาสี่', 'We ordered five for our daughter’s wedding. Four came.'],
        [
          'local1',
          'ตาแก่บอกว่าไม่เป็นไร แล้วก็เว้นที่ไว้สิบเอ็ดปี',
          'My husband said never mind. He kept the space for eleven years.',
          { mood: 'soft' },
        ],
        ['local1', 'หนึ่ง สอง สาม สี่ ...ห้า ครบ', 'One, two, three, four... five. All there.', { act: 'count' }],
        ['ong', 'ขอโทษที่ช้า งานแต่งเลิกไปนานแล้ว', 'I’m sorry it’s late. The wedding’s long over.'],
        ['local1', 'ใครว่า พรุ่งนี้หลานสาวแต่ง', 'Says who? Our granddaughter’s is tomorrow.', { act: 'laugh' }],
        ['ong', '...งั้นก็มาก่อนเวลา', '...Then I’m early.', { wait: 3 }],
      ),
    ],
  }),
  side({
    id: 'side/phetchaburi',
    name: ['เคี่ยวน้ำตาลโตนด', 'Make Palm Sugar'],
    about: ['น้ำตาลสดต้องลงจากต้นก่อนแดดแรง ไม่งั้นเปรี้ยว', 'Palm sap must come down before the sun is up, or it sours.'],
    at: 'tan-lane',
    who: 'tan',
    minutes: 5,
    items: ['phetchaburi'],
    gives: { baht: 550, stamp: 'palm-sugar' },
    steps: [
      go('tan-grove', { by: 'foot', r: 3.5, goal: ['เดินเข้าดงตาล หาตาตาล', 'Walk in under the palms and find Ta Tan'], hour: 7.4, sky: 'clear' }), // prettier-ignore
      scene(
        { at: 'tan-top', hour: 7.5, cast: { tan: [0, 0, 160, 'pick'] }, shots: { 0: ['spot', [3.2, -11.5, -8.8], [0, 0, 1.6], 38, 0.8], 1: ['spot', [1.9, -3.1, 0.2], [0.1, 0, 1.0], 44, 0.15] } }, // prettier-ignore
        ['tan', '(จากยอดตาล) วางไว้! เดี๋ยวลงไป!', '(from the top of a palm) Leave it there! Coming down!'],
        ['tan', 'เหลืออีกแค่สิบเมตร!', 'Only ten metres to go!', { mood: 'happy' }],
      ),
      scene(
        { at: 'tan-grove', you: [-0.55, -0.35, 50], cast: { tan: [0.5, 0.4, 235] }, shots: {
          0: ['spot', [2.5, -2.6, 1.5], [-0.75, 1.3, 1.75], 46, 0.3], 1: ['close', 'tan'], 2: ['spot', [-1.6, 3.4, 1.65], [0.2, -3, 1.1], 46, 0.3],
        } }, // prettier-ignore
        [
          'tan',
          'มีดเล่มนี้พ่อให้ ปาดงวงตาลต้องบางเท่ากระดาษ',
          'My father’s knife. You shave the flower stalk thin as paper.',
          { act: 'take' },
        ],
        ['tan', 'ปีนมาตั้งแต่สิบสอง ต้นนี้แก่กว่าฉันอีก', 'I’ve climbed since I was twelve. This palm is older than I am.'],
        [
          'tan',
          'ขนไปที่เตาให้ทันเก้าโมงนะ ไม่งั้นได้เหล้า',
          'Get these to the pans by nine, will you? After that it’s wine.',
          { act: 'point' },
        ],
      ),
      ride('pickup', 'tan-road', { as: 'sap' }),
      go('tan-pan', { by: 'pickup', carry: 'sap', time: 260, r: 10, stop: true, goal: ['ขนน้ำตาลสดไปที่เตา', 'Rush the sap to the pans'], music: 'drive', talk: [['tan', 'หกได้ครึ่งกระบอก เกินนั้นเมียฉันจะถามชื่อเธอ', 'You may spill half a tube. More, and my wife will ask your name.', { at: 0.2 }]] }), // prettier-ignore
      cook('palmsugar', [
        [0, 'left', 'กวน', 'Stir'], [1, 'right', 'กวน', 'Stir'], [2, 'left', 'กวน', 'Stir'], [3, 'up', 'ช้อนฟอง', 'Skim'], [4, 'left', 'กวน', 'Stir'], [5, 'right', 'กวน', 'Stir'],
        [6, 'left', 'เร็วขึ้น', 'Faster'], [6.5, 'right', 'เร็วขึ้น', 'Faster'], [7, 'left', 'เร็ว!', 'Faster!'], [7.5, 'right', 'เร็ว!', 'Faster!'], [9, 'use', 'ยกลง', 'Off the fire'],
      ], { bpm: 88, pass: 0.5, hour: 8.6, scene: { at: 'tan-stove', you: [1.35, 0.05, -25], cast: { tan: [0, 0, 0, 'stir'] } }, shots: {
        0: ['spot', [1.5, 1.98, 1.5], [0.25, 0, 1.05], 46, 0.15], 3: ['spot', [-0.75, 0.2, 1.75], [0.05, 1.05, 0.55], 40, 0.1], 5: ['spot', [-2.4, 0.9, 1.5], [0.5, 0.5, 0.95], 42, 0.25], 8: ['spot', [-0.95, 1.7, 1.3], [0, 0, 1.3], 36, 0.1],
      }, goal: ['เคี่ยวน้ำตาลโตนด', 'Boil it down to sugar'] }), // prettier-ignore
      scene(
        { at: 'tan-table', you: [-0.5, 0, 25], cast: { tan: [0.45, 0.05, -20] }, shots: { 0: ['spot', [-0.5, 2.15, 1.45], [0.05, 0, 1.12], 42, 0.2], 1: ['close', 'tan'], 2: ['spot', [1.6, 7.5, 1.9], [0, 0, 1.3], 40, 0.4] } }, // prettier-ignore
        ['tan', 'หยอดใส่ถ้วย ...ชิมสิ', 'Drop it in the cups. ...Taste.', { act: 'give' }],
        ['tan', 'นี่คือเช้านี้ ทั้งเช้าเลย', 'That’s this morning. All of it.'],
        ['tan', 'พรุ่งนี้ก็ปีนใหม่ ต้นไม้มันไม่รอใคร', 'Tomorrow I climb again. A palm waits for nobody.', { mood: 'soft' }],
      ),
    ],
  }),
  side({
    id: 'side/prachuap',
    name: ['ออกตามหาในหมู่เรือไดหมึก', 'Search the Squid Boats at Night'],
    about: [
      'แสงสีเขียวที่ขอบฟ้าทุกคืน กับลูกชายที่อยากรู้ว่าพ่ออยู่ดวงไหน',
      'Green lights on the horizon every night. A son wants to know which is his father’s.',
    ],
    at: 'prachuap-pier',
    who: 'nok',
    minutes: 6,
    items: ['prachuap'],
    gives: { baht: 700, stamp: 'squid-lights' },
    fleet: { calm: true, boats: LIGHTS, crew: { 2: 'khiao' }, blink: { boat: 2, step: 3, line: 2 } },
    steps: [
      meet('nok', 'prachuap-corner', ['หาน้องนกที่ปลายสะพานสราญวิถี', 'Find Nok out on the pier at Prachuap'], [
        ['nok', 'วิทยุมือถือของไต๋เขียวเหรอ มิน่า เรียกไม่เคยตอบ', 'Skipper Khiao’s walkie-talkie? No wonder he never answers.'],
        ['nok', 'เขาออกไปแล้ว นู่น ไฟเขียวนั่น ...หนึ่งในสี่สิบดวง', 'He’s out already. There, the green light. ...One of forty.', { act: 'point' }],
        ['nok', 'น้องหนูโบกมือให้ผิดดวงทุกคืน', 'My little brother waves at the wrong one every night.', { mood: 'soft' }],
      ], { hour: 19.2, sky: 'clear', way: 'prachuap-pier', scene: { at: 'prachuap-corner', hour: 19.3, you: [-0.6, -0.5, 55], cast: { nok: [0.7, 0.3, 235] }, shots: {
        0: ['spot', [-1.9, 1.7, 1.55], [0.3, -0.25, 0.95], 46, 0.25], 1: ['spot', [-1.6, -2.6, 2.1], [1.2, 30, 2.4], 44, 0.6], 2: ['close', 'nok'],
      } } }), // prettier-ignore
      ride('speedboat', 'prachuap-water', { as: 'squid', way: 'prachuap-corner' }),
      find(['squid-1', 'squid-2', 'squid-3'], { by: 'speedboat', r: 24, is: 'squid-3', goal: ['ไล่ถามทีละดวงไฟ', 'From light to light, and ask'], music: 'sea', lines: {
        'squid-1': [['crowd', 'ไต๋เขียวเหรอ ไม่ใช่! นี่ไต๋แดง! แต่ไฟเขียว!', 'Khiao? No! This is Skipper Red! With green lights!']],
        'squid-2': [['crowd', 'ลำนั้น ลำที่ร้องเพลงเพี้ยน ๆ น่ะ', 'That one over there. The one singing flat.']],
      } }), // prettier-ignore
      scene(
        { at: 'squid-3', shots: { 0: ['close', 'khiao'], 1: ['close', 'khiao'], 2: ['spot', [-26, -34, 7], [0, 6, 3.4], 52, 2], 3: ['spot', [34, -52, 16], [-10, 40, 0], 50, 3] } }, // prettier-ignore
        ['khiao', '(ร้องเพลงเพี้ยน) ...อ้าว วิทยุฉัน!', '(singing flat) ...Oh! My radio!'],
        ['khiao', 'บอกลูกว่าพ่อจะกะพริบไฟสามที', 'Tell the boy I’ll blink the lights three times.'],
        ['nok', '(วิทยุ) เห็นแล้ว! เห็นแล้ว!', '(radio) We see it! We SEE it!'],
        ['nok', '(วิทยุ) ...เขาไม่ยอมนอนแล้วทีนี้', '(radio) ...He’ll never go to bed now.'],
      ),
    ],
  }),
  side({
    id: 'side/chachoengsao',
    name: ['ถ่ายรูปค้างคาวที่วัด', 'Photograph the Temple Bats'],
    about: ['ที่วัดนี้ คนกางร่มทั้งที่ฟ้าใส มีเหตุผล', 'At this temple they put up umbrellas under a clear sky. There’s a reason.'],
    at: 'bat-gate',
    who: 'khang',
    minutes: 3,
    items: ['chachoengsao'],
    gives: { baht: 400, stamp: 'fruit-bats', outfit: 'umbrella' },
    steps: [
      meet('khang', 'bat-gate', ['คืนร่มให้ป้าค้าง', 'Return the umbrella to Pa Khang'], [
        ['khang', 'ร่มฉัน! ขอบใจ ...อย่าเงยหน้า', 'My umbrella! Bless you. ...Don’t look up.', { act: 'take' }],
        ['khang', 'ค้างคาวแม่ไก่สามพันตัว นอนอยู่ในวัดนี้มาตั้งแต่รุ่นทวด', 'Three thousand fruit bats. They’ve slept in this temple since my great-gran.'],
        ['khang', 'เดินเบา ๆ ไปถึงริมน้ำได้ จะได้ดูตอนเขาออก', 'Walk softly down to the river and you’ll see them leave.'],
      ], { scene: { at: 'bat-gate', cast: { khang: [0.9, 1.7, 200] }, you: [-0.5, 0.2, 20], hour: 17.5, sky: 'clear', shots: {
        0: ['spot', [-2.6, -2.6, 1.6], [1.6, 6, 2.3], 48, 0.5], 1: ['spot', [-3, 14, 2.2], [0.5, 33, 13], 36, 0.4], 2: ['close', 'khang'],
      } } }), // prettier-ignore
      sneak('bat-river', { past: ['bat-tree-1', 'bat-tree-2'], ear: 16, music: 'none', goal: ['เดินใต้ต้นไม้ อย่าปลุกค้างคาว', 'Under the trees. Don’t wake the bats.'], oops: { woke: ['...ร่ม! เร็ว!', '...UMBRELLA! QUICK!'] } }), // prettier-ignore
      photo('bat-sky', { from: 'bat-river', r: 12, hour: 18.43, goal: ['ถ่ายตอนค้างคาวออกหากิน', 'Photograph them setting out'], music: 'wonder' }), // prettier-ignore
      scene(
        { at: 'bat-river', cast: { khang: [-1.1, 1, 10] }, you: [0.3, 0.6, 0], music: 'wonder', shots: {
          0: ['spot', [-0.4, -4.4, 1.2], [0, 30, 12], 56, 0.9], 1: ['two', 'khang', 'you'],
        } },
        ['khang', 'ไปทีละพัน กลับมาครบทุกตัว ไม่ต้องมีห้องของหาย', 'They go by the thousand and every one comes back. No lost property room.', { wait: 3.6 }],
        ['tonkhao', '(วิทยุ) ...ใครทำตารางให้เขา', '(radio) ...Who does their schedule?'],
      ), // prettier-ignore
    ],
  }),
];
