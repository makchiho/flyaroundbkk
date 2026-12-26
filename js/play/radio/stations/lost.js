// 77.7, the station that is on no dial. A clock ticks in a room full of things, somebody reads what was lost today: a small bell, the
// sound of the thing, a sentence, a pause, and sometimes a second thought about it. What she says are only tones; the words stand on the
// dial. Between the things there is time for a dulcimer. found.js is the same evening by the river, when everything has been given back.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, voice } from '../theory.js';
import { bed } from '../air.js';
export const slot = 152;
// the thing, and what one hears of it: a sound of the bank, or of the band; a third word: how loud
/* prettier-ignore */
export const THINGS = [
  ['รองเท้าแตะข้างซ้ายหนึ่งข้าง ข้างขวายังรออยู่', 'One left sandal. The right one is still waiting.', 'step.tile'],
  ['กระดิ่งจักรยานหนึ่งอัน ไม่มีจักรยาน', 'One bicycle bell. No bicycle.', 'horn.bell'],
  ['ร่มดำหนึ่งคัน หายตอนฝนหยุดพอดี', 'One black umbrella, lost the minute the rain stopped.', 'drip'],
  ['ไก่ตัวผู้หนึ่งตัว มันคิดว่ามันอยู่บ้านแล้ว', 'One rooster. He believes he is home.', 'bird.rooster', 0.6],
  ['แมวหนึ่งตัว ไม่ได้หาย แค่ไม่บอก', 'One cat. Not lost. Just not telling.', 'cat.meow'],
  ['ฝาหม้อหนึ่งใบ หม้อคิดถึง', 'One pot lid. The pot misses it.', 'wok.clank', 0.7],
  ['สากหนึ่งอัน ครกไม่ได้ขยับไปไหนเลย', 'One pestle. The mortar has not moved since.', 'mortar'],
  ['กุญแจสามดอก ไม่มีใครจำประตูได้', 'Three keys. Nobody remembers the door.', 'coin'],
  ['เรือพายหนึ่งลำ ออกไปเองตอนน้ำขึ้น', 'One rowing boat. It left by itself, at high tide.', 'water.stroke'],
  ['ไม้กวาดหนึ่งด้าม พบแล้ว กวาดอยู่หน้าบ้านคนอื่น', 'One broom. Last seen sweeping somebody else’s porch.', 'broom'],
  ['เสียงหัวเราะหนึ่งครั้ง หล่นแถวตลาดเย็น', 'One laugh, dropped near the evening market.', 'laugh.woman', 0.8],
  ['ตุ๊กแกหนึ่งตัว ร้องเจ็ดครั้งแล้วหยุด เจ้าของบ้านขอครั้งที่แปด', 'One gecko. Stops at seven. The house would like the eighth.', 'gecko.tokay'],
  ['หมวกกันน็อกหนึ่งใบ นกทำรังแล้ว อย่าเพิ่งมารับ', 'One helmet. A bird lives in it now. Don’t come yet.', 'bird.sparrow'],
  ['ควายหนึ่งตัว รู้ทางกลับ กำลังตัดสินใจ', 'One buffalo. She knows the way home. She is deciding.', 'buffalo', 0.8],
  ['น้ำปลาหนึ่งขวด เต็ม มีคนกำลังลำบาก', 'One bottle of fish sauce. Full. Somebody is suffering.', 'bottles'],
  ['ลมหนึ่งวูบ ไม่มีใครเห็นตั้งแต่เดือนมีนา', 'One breeze. Not seen since March.', 'wind.leaves', 1.3],
  ['จดหมายหนึ่งฉบับ ไม่มีแสตมป์ ลายมือเด็ก', 'One letter. No stamp. A child’s handwriting.', 'paper'],
  ['รถไฟเที่ยวสุดท้าย ไม่ได้หาย แค่ช้า', 'The last train. Not lost. Only late.', 'horn.train', 0.5],
  ['กระดิ่งลมหนึ่งพวง ได้ยินแต่หาไม่เจอ', 'One string of wind bells. Heard. Not found.', 'temple.chimes', 1.2],
  ['ลูกบอลหนึ่งลูก อยู่บนหลังคาโรงเรียนตั้งแต่ปีที่แล้ว', 'One football. On the school roof since last year.', 'school.bell', 0.6],
  ['กบหนึ่งตัว ทุกคนได้ยิน ไม่มีใครเห็น', 'One frog. Everybody heard it. Nobody saw it.', 'frog.tree'],
  ['เพลงครึ่งท่อน ติดปากคนขับแท็กซี่ไป', 'Half a tune. A taxi driver went off with it in his head.', 'tune'],
  ['ประตูบ้านหนึ่งบาน บ้านยังอยู่', 'One front door. The house is still there.', 'door.house'],
  ['หมาหนึ่งตัว ตามคนแปลกหน้าไป คนแปลกหน้าก็หายด้วย', 'One dog, gone with a stranger. The stranger is missed as well.', 'dog.whine'],
  ['กระติกข้าวเหนียวหนึ่งใบ ยังอุ่น รีบหน่อย', 'One basket of sticky rice. Still warm. Do hurry.', 'bamboo.clack', 0.7],
  ['รูปถ่ายหนึ่งใบ ทุกคนยิ้ม ไม่มีใครรู้ว่าใครถ่าย', 'One photograph. Everyone is smiling. Who took it?', 'camera'],
  ['โทรศัพท์หนึ่งเครื่อง ดังอยู่ อย่ารับ เป็นแม่', 'One telephone. It’s ringing. Careful. It’s your mother.', 'phone.buzz'],
  ['ช้างหนึ่งเชือก หายยากมาก แต่ก็หาย', 'One elephant. Very hard to lose. And yet.', 'elephant.rumble', 1.2],
];
/* prettier-ignore */
const BACK = {
  title: ['ของที่ได้คืนคืนนี้', 'Given back tonight'],
  things: [
    ['รองเท้าแตะข้างซ้าย ได้คืนแล้ว อยู่กับข้างขวา', 'The left sandal. Found. It is with the right one.', 'step.tile'],
    ['กระดิ่งจักรยาน ได้คืนแล้ว มีจักรยานมารับ', 'The bicycle bell. A bicycle came for it.', 'horn.bell'],
    ['ฝาหม้อ กลับไปหาหม้อ พอดีเหมือนเดิม', 'The pot lid. Back on its pot. Still fits.', 'wok.clank', 0.7],
    ['ครึ่งท่อนที่หายไปของเพลง คนขับแท็กซี่เอามาคืนด้วยตัวเอง', 'The other half of the tune. The taxi driver brought it himself.', 'tune'],
    ['ลม กลับมาเมื่อเย็น กระทงเลยไปไกล', 'The breeze. Back since this evening. Look how far the lights go.', 'wind.leaves', 1.3],
    ['ควาย กลับเอง ไม่ขอพูดเรื่องนี้', 'The buffalo. Came home by herself. Does not wish to discuss it.', 'buffalo', 0.8],
    ['เสียงหัวเราะ เจ้าของมารับ แล้วก็ทำหล่นอีก', 'The laugh. Its owner collected it, and dropped it again at once.', 'laugh.woman', 0.8],
    ['รถไฟเที่ยวสุดท้าย มาถึงแล้ว ทุกคนอยู่ที่ชานชาลา', 'The last train. It has come in. Everybody was on the platform.', 'horn.train', 0.5],
    ['แมว อยู่บ้านมาตลอด', 'The cat. It was at home the whole time.', 'cat.meow'],
    ['ช้าง ได้คืนแล้ว ไม่ต้องใช้แรงเยอะ', 'The elephant. Returned. Surprisingly little trouble.', 'elephant.rumble', 1.2],
    ['จดหมาย ถึงแล้ว คนรับโตแล้ว แต่ยังอ่านออก', 'The letter. Delivered. She has grown up since. She could still read it.', 'paper'],
    ['ร่มดำ ได้คืนแล้ว ฝนก็กลับมาด้วย', 'The black umbrella. Returned. So was the rain.', 'drip'],
  ],
};
export const names = { titles: [['คืนนี้มีของหายห้าชิ้น', 'Lost tonight, five things']], bands: [['เสียงกลางคืน', 'A voice in the night']] }; // prettier-ignore
export const talk = () => null; // the whole evening is talk
export const compose = (seed, n = seed) => evening(seed, n);
export function evening(seed, n, river = false) {
  const s = new Song({
      seed,
      bpm: 60,
      human: 0.02,
      room: { t60: river ? 2 : 2.8, wet: 0.5, dark: 0.45 },
      echo: { sec: 0.75, back: 0.35, wet: 0.4, dark: 0.6 },
      warm: 1.7,
      trim: 0.8,
      top: 9500,
      wow: 0.3,
      low: 1,
      mid: -2,
      high: 3,
      wide: 1.4,
      duck: 0.35,
    }),
    { r } = s,
    key = 57 + r.int(-3, 3),
    c = chart(
      river
        ? r.pick(['Iadd | VIm7 | IVM9 | V7s', 'IVM9 | Iadd | IIm9 | V7s'])
        : r.pick(['Im9 | bVIM7 | bIII | bVII', 'Im9 | IVm9 | bVIM7 | Vm7', 'VIm9 | IVM9 | Iadd | V7s']),
      key,
    ),
    scale = river || c[0].name === 'VIm9' ? SCALE.five : SCALE.lai,
    L = ladder(key, scale, 64, 88);
  /* prettier-ignore */
  for (const [k, g, pan, room, echo] of [['khim', 0.3, 0.3, 0.5, 0.35], ['pad', 0.4, 0, 0.3, 0], ['epiano', 0.22, -0.3, 0.4, 0.2], ['bell', 0.16, 0.4, 0.6, 0.4], ['khlui', 0.2, -0.35, 0.6, 0.35], ['ranat', 0.2, -0.3, 0.45, 0.2], ['choir', 0.22, 0, 0.7, 0.2]]) s.part(k, { g, pan, room, echo });
  s.part('sub', { g: 0.3, room: 0, bus: 'beat' }).part('rim', { g: 0.05, pan: 0.6, room: 0.4 }).part('ching', { g: 0.08, pan: -0.5, room: 0.5 }).part('taphon', { g: 0.2, pan: 0.2, room: 0.4 }); // prettier-ignore
  s.part('talk', { g: 0.52, room: 0.07, bus: 'voice' }).part('air', { g: 0.3, room: 0.35, echo: 0.1 });
  const say = (t, d, mood) => s.events.push({ inst: 'talk', t, d, m: 0, v: 1, notes: [], who: 'woman', base: 152 + 6 * r(), mood: mood + (river ? 0.2 : 0), pace: 0.74, soft: 0.5, k: r.int(1, 1e6) }), // prettier-ignore
    // the sign: seven, seven, point, seven
    sign = (bar) => {
      const a = key + 19;
      for (const [b, m, v] of [[0, a, 0.7], [0.5, a, 0.75], [1.5, a + 5, 0.8]]) s.note('khim', bar, b, 2, m, v).note('bell', bar, b, 2, m + 12, v * 0.7); // prettier-ignore
      s.note('rim', bar, 1, 0.2, 60, 1);
    };
  // ---- the room: a clock, and what is outside ----
  if (river)
    bed(s, 'water.lap', 0, slot, { g: 0.5 }), bed(s, 'crowd.hall', 0, slot, { g: 0.16 }); // prettier-ignore
  else {
    const out = ['cricket', 'rain.roof', 'cricket', 'city.far'][((n % 4) + 4) % 4];
    bed(s, out, 0, slot, { g: { cricket: 0.1, 'rain.roof': 0.22, 'city.far': 0.25 }[out] });
    for (let i = 0; i < slot; i++) s.note('rim', 0, i, 0.1, 60, i % 2 ? 0.45 : 0.6, { kind: 'clock' });
  }
  // ---- the music under it: a chord for two bars, two hands that hardly move ----
  let hand = null,
    low = null;
  for (let b = 0; b < 37; b += 2) {
    const q = over(c, (b / 2) * 4);
    hand = voice(q.tones, hand, 60, 78);
    low = q.root - 12 * Math.ceil((q.root - 45) / 12);
    for (const m of hand.slice(0, 3)) for (const k of [0, 1]) s.note('pad', b + k, 0, 4, m - 12, 0.6, { a: 1.2 });
    hand.forEach((m, i) => s.note('epiano', b, 0.02 * i, 6, m - 12, 0.5 + 0.1 * r()).note('epiano', b, 4.5 + 0.03 * i, 3, m - 12, 0.32)); // prettier-ignore
    s.note('sub', b, 0, 5.6, low, 0.7).note('sub', b, 6, 1.6, low + (r.is(0.5) ? 7 : 0), 0.5);
    if (river)
      for (let k = 0; k < 8; k++) {
        s.note(k % 2 ? 'chap' : 'ching', b, k, 0.5, 60, k % 2 ? 0.7 : 0.55);
        if (k % 4 === 3) s.note('taphon', b, k, 0.5, 60, 0.6, { tone: 1 }).note('taphon', b, k + 0.5, 0.5, 60, 0.7, { tone: 0 });
      }
  }
  s.part('chap', { g: 0.05, pan: -0.5, room: 0.4 });
  // ---- one thing after the other, twenty-four seconds each ----
  const things = river ? BACK.things : THINGS,
    many = things.length,
    five = Array.from({ length: 5 }, (_, i) => things[(((n * 5 + i) * 11) % many + many) % many]); // prettier-ignore
  sign(0);
  say(4.6, 4.2, 0.2);
  say(9.6, 5, 0.12);
  if (river) (s.title = BACK.title), (s.by = ['77.7 และทุกคน', '77.7 and everybody']); // prettier-ignore
  s.lines = [];
  const cells = [[[0, 0.75], [0.75, 0.25], [1, 1], [2, 1.5]], [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.8]], [[0, 1.5], [1.5, 0.5], [2, 1.7]]]; // prettier-ignore
  five.forEach(([th, en, name, g = 1], i) => {
    const bar = 4 + i * 6,
      t = bar * 4,
      first = r.to(3.4, 5.2),
      then = t + 5.2 + first + r.to(1.1, 1.9);
    s.note('bell', bar, 0, 2, key + 31, 0.6);
    s.lines.push([t, th, en]);
    if (name === 'tune') {
      // half of it, whistled; by the river the rest of it comes back too
      const half = [[0, 0.5, 0], [0.5, 0.5, 2], [1, 1, 3], [2, 0.5, 2], [2.5, 1.2, 4], ...(river ? [[4, 0.5, 4], [4.5, 0.5, 3], [5, 1, 2], [6, 1.8, 0]] : [])]; // prettier-ignore
      for (const [b, d, k] of half) s.note('khlui', bar, 1 + b * 0.8, d * 0.76, L[k + 2], 0.8, { from: -0.6 });
    } else s.events.push({ inst: 'air', t: t + 1.6, d: 4, m: 60, v: 1, name, k: r.int(0, 2), g: 1.5 * g, pan: r.to(-0.3, 0.3), ...(['wind.leaves', 'temple.chimes', 'horn.train'].includes(name) ? { at: 0 } : {}) }); // prettier-ignore
    say(t + 5, first, 0.2);
    if (r.is(0.75)) say(then, r.to(1.5, 2.6), 0.42); // the second thought, amused
    if (river) s.events.push({ inst: 'air', t: then + 2.2, d: 3, m: 60, v: 1, name: i === 4 ? 'applause' : r.pick(['laugh.man', 'laugh.child', 'laugh.woman']), k: r.int(0, 2), g: i === 4 ? 0.9 : 0.6, pan: r.to(-0.6, 0.6) }); // prettier-ignore
    // and then the dulcimer thinks about it as well
    const m = tune(r, { chords: c, form: 'ab', scale, key, lo: 67, hi: 86, cells, span: 1 }),
      inst = river && i % 2 ? 'khlui' : 'khim';
    const shift = ((bar >> 1) % c.bars) * 4;
    for (const q of m) {
      const k = over(c, shift + 4 + Math.floor(q.b / 8) * 4).tones;
      s.note(inst, bar + 3 + (i % 2), q.b * 1.1, q.d, L.reduce((a, b) => (Math.abs(b - q.m) + (k.some((x) => (((b - x) % 12) + 12) % 12 < 0.3) ? 0 : 0.9) < Math.abs(a - q.m) + (k.some((x) => (((a - x) % 12) + 12) % 12 < 0.3) ? 0 : 0.9) ? b : a)), 0.5 + 0.2 * r()); // prettier-ignore
    }
    if (river) s.sing('choir', bar + 4, [0, 2, 4].map((b, j) => ({ b, d: 1.9, m: L[[2, 3, 1][j]] - 12, v: 0.6, line: 0, last: j === 2 })), { words: ['O', 'a', 'O'] }); // prettier-ignore
  });
  // good night, whoever it was
  s.lines.push([34 * 4 + 1, ...(river ? ['ขอบคุณที่เอามาคืน', 'Thank you for bringing them back.'] : ['ถ้าเจออะไร เก็บไว้ให้หน่อยนะ', 'If you find something, do keep it for them.'])]); // prettier-ignore
  say(137.4, 5.4, 0.15);
  if (r.is(0.6)) say(144, 1.3, 0.3);
  sign(36.5);
  s.done(38, 0);
  s.sec = slot;
  return s;
}
