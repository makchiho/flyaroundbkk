// The duel in rhyme from the plains: a man throws a verse, his friends clap and throw the last line back, a woman answers, and she is
// better. Drums, little cymbals, hands and pieces of wood carry it; a fiddle goes along softly. The verses grow shorter and the hands
// quicker, until both sing at once and nobody knows who has won.
import { Song } from '../song.js';
import { chart, tune, ladder, closest, gaps } from '../theory.js';
import { answer } from '../hands.js';
import { bed } from '../air.js';
export const slot = 200;
export const names = {
  titles: [['พัดเล่มนี้ของใคร', 'Whose Fan Is This?'], ['สามคืนไม่มีใครแพ้', 'Three Nights, Nobody Lost'], ['ท่าน้ำยามเย็น', 'The Landing at Dusk'], ['พี่มาช้า', 'You Are Late Again'], ['ขนมหวาน ฟันผุ', 'Sweet Words, Bad Teeth'], ['ถามคำ ตอบสามคำ', 'One Question, Three Answers'], ['ควายพี่หรือควายใคร', 'Your Buffalo or Mine'], ['ไม้ห้องแถวลั่น', 'The Old Boards Creak in Time'], ['ข้าวออกรวง', 'When the Rice Has Ears'], ['แม่ก็ว่าอย่างนี้', 'That Is What My Mother Said']],
  bands: [['วงท่าน้ำร้อยปี', 'The Hundred-Year Landing'], ['คณะพัดสาน', 'The Woven Fans'], ['ลูกคู่ท้ายตลาด', 'The Back of the Market Choir']],
}; // prettier-ignore
export function compose(seed) {
  const s = new Song({ seed, bpm: 112, human: 0.009, room: { t60: 0.9, wet: 0.35, dark: 0.35 }, warm: 1.4, low: 3, mid: -2.5, high: 1.5, wide: 1.7, duck: 0.15 }), // prettier-ignore
    { r } = s,
    // five of seven equal steps, as the singers of the plains tune themselves
    T = 12 / 7,
    scale = [0, T, 2 * T, 4 * T, 5 * T],
    key = 62 + r.int(-2, 2),
    c = chart('I5 | I5 | V5 | I5', key),
    L = ladder(key, scale, 60, 86);
  s.along = { man: 'saw', woman: 'saw', choir: 'thum' };
  /* prettier-ignore */
  for (const [k, g, pan, room] of [['taphon', 0.62, -0.1, 0.2], ['rammana', 0.5, 0.25, 0.2], ['ching', 0.15, -0.5, 0.3], ['chap', 0.15, -0.5, 0.2], ['krap', 0.2, 0.55, 0.2], ['clap', 0.24, 0.1, 0.4], ['saw', 0.26, -0.3, 0.3], ['ranat', 0.24, 0.4, 0.25], ['thum', 0.24, 0.3, 0.25], ['mong', 0.3, 0.2, 0.4], ['air', 0.22, 0, 0.3]]) s.part(k, { g, pan, room });
  s.part('man', { g: 0.56, room: 0.25, bus: 'voice' }).part('woman', { g: 0.56, room: 0.25, bus: 'voice' }).part('choir', { g: 0.42, room: 0.4, bus: 'voice' }); // prettier-ignore
  bed(s, 'crowd.hall', 0, slot - 20, { g: 0.14 });
  const D = { deep: 0, ring: 1, shut: 2 };
  // the drums walk under a verse, and jump when the friends come in
  const hands = (bar, k, big) => {
    const line = big ? 'd-rdd-rd' : k % 4 === 3 ? 'd-r-d-rr' : k % 2 ? 'd--rd-r-' : 'd-r-d-r-';
    [...line].forEach((x, i) => x !== '-' && s.note('taphon', bar, i / 2, 0.4, 60, x === 'd' ? 0.85 : 0.6, { tone: x === 'd' ? D.deep : D.ring })); // prettier-ignore
    s.note('rammana', bar, 0, 0.4, 60, 0.8, { tone: 0 }).note('rammana', bar, 1.5, 0.4, 60, 0.45, { tone: 1 }).note('rammana', bar, 2, 0.4, 60, 0.7, { tone: 0 }).note('rammana', bar, 3, 0.4, 60, 0.6, { tone: 1 }); // prettier-ignore
    for (let i = 0; i < 4; i++) s.note(i % 2 ? 'chap' : 'ching', bar, i, 0.5, 60, i % 2 ? 0.8 : 0.6);
    s.beat('krap', bar, big ? 'x-xxx-xx' : '--x---x-', 0.6);
    if (big)
      for (const b of [1, 3]) s.note('clap', bar, b, 0.3, 60, 0.8).note('clap', bar, b + 0.02, 0.3, 60, 0.5, { pan: -0.4 }); // prettier-ignore
    else s.note('clap', bar, 3, 0.3, 60, 0.45);
  };
  // syllables come in eighths, nearly spoken, and the last one of each line is held: there sits the rhyme
  const cells = [
      [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 1]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
      [[0, 0.5], [0.5, 0.5], [1, 1], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
    ], // prettier-ignore
    tail = [[[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.7]], [[0, 0.5], [0.5, 0.5], [1, 2.2]]]; // prettier-ignore
  const verse = (who, form) => tune(r, { chords: c, form, scale, key, lo: who === 'man' ? 50 : 61, hi: who === 'man' ? 65 : 76, cells, tail }), // prettier-ignore
    // what the friends sing: always the same, so that everybody can
    all = [[0, 1.5, 4], [1.5, 0.5, 5], [2, 1, 4], [3, 1, 3], [4, 1, 2], [5, 0.5, 3], [5.5, 0.5, 2], [6, 1.8, 0]].map(([b, d, k], i, a) => ({ b, d, m: L.filter((m) => m >= key - 0.1)[k] ?? key, v: 0.85, line: 0, last: i === a.length - 1 })); // prettier-ignore
  let bar = 0;
  // before it begins he tries his voice, long and with turns, over one gong
  s.tempo(0, 72);
  s.note('mong', 0, 0, 4, 60, 0.8);
  const first = r.is(0.65) ? 'man' : 'woman',
    second = first === 'man' ? 'woman' : 'man',
    low = (who) => (who === 'man' ? key - 12 : key);
  s.sing(first, 0, [[0.5, 1.2, 4], [1.7, 0.4, 5], [2.1, 2.4, 4], [5, 0.6, 3], [5.6, 0.4, 4], [6, 0.5, 3], [6.5, 0.5, 2], [7, 3, 0]].map(([b, d, k], i) => ({ b, d, m: low(first) + scale[k % 5] + (k > 4 ? 12 : 0), v: 0.85, line: +(i > 2), last: i === 7 })), { turn: 0.8, words: ['a', 'O', 'a', 'o', 'a', 'O', 'a', 'O'] }); // prettier-ignore
  for (const [b, v] of [
    [2, 0.5],
    [2.5, 0.6],
    [3, 0.75],
    [3.25, 0.6],
    [3.5, 0.85],
  ])
    s.note('taphon', 2, b, 0.4, 60, v, { tone: b % 1 ? 1 : 0 });
  bar = 3;
  s.tempo(3, r.int(108, 114));
  const chorus = () => {
      for (let k = 0; k < 4; k++) hands(bar + k, k, true);
      s.sing('choir', bar, all, { words: ['O', 'a', 'O', 'a', 'O', 'a', 'o', 'O'] });
      s.sing('choir', bar + 2, all, { words: ['O', 'a', 'O', 'a', 'O', 'a', 'o', 'O'], v: 0.9 });
      answer(s, 'ranat', bar, [[6.5, 1.5], [14, 2]], c, L, { v: 0.7 }); // prettier-ignore
      if (r.is(0.5)) s.events.push({ inst: 'air', t: s.time((bar + 3) * 4), d: 2.5, m: 60, v: 1, name: r.pick(['laugh.man', 'laugh.woman', 'crowd.cheer']), k: r.int(0, 2), g: 0.55, pan: r.to(-0.6, 0.6) }); // prettier-ignore
      bar += 4;
    },
    turn = (who, form) => {
      const t = verse(who, form),
        n = form.length * 2;
      for (let k = 0; k < n; k++) hands(bar + k, k, false);
      s.sing(who, bar, t, { turn: 0.35 });
      answer(s, 'ranat', bar, gaps(t, n * 4, 1.7), c, L, { v: 0.5, chance: 0.6 });
      // the friends agree with the end of every other line
      for (let k = 3; k < n; k += 4) s.sing('choir', bar + k, [{ b: 3, d: 0.8, m: closest(L, key), v: 0.6, line: 0, last: true }], { words: ['e'] }); // prettier-ignore
      bar += n;
    };
  chorus();
  for (const [who, form] of [[first, 'abac'], [second, 'abaC'], [first, 'dbdc'], [second, 'Dbdc']]) turn(who, form), chorus(); // prettier-ignore
  // shorter now, and no time to breathe
  s.tempo(bar, r.int(126, 132), 4);
  for (const who of [first, second, first, second]) turn(who, r.pick(['ab', 'aC', 'Ab']));
  chorus();
  // both at once, neither listens
  const mine = verse('man', 'abac'),
    hers = verse('woman', 'AbaC');
  for (let k = 0; k < 8; k++) hands(bar + k, k, k > 3);
  s.sing('man', bar, mine, { v: 0.9, turn: 0.3 }).sing('woman', bar, hers, { v: 0.9, turn: 0.3 });
  bar += 8;
  chorus();
  s.tempo(bar, 66, 1);
  s.sing('choir', bar, [{ b: 0, d: 1, m: key + 2 * T, v: 0.9, line: 0 }, { b: 1, d: 1, m: key + T, v: 0.9, line: 0 }, { b: 2, d: 3.2, m: key, v: 0.95, line: 0, last: true }], { words: ['O', 'a', 'O'] }); // prettier-ignore
  s.note('taphon', bar, 0, 0.5, 60, 0.9).note('taphon', bar, 1, 0.5, 60, 0.9).note('taphon', bar, 2, 0.6, 60, 1).note('mong', bar, 2, 4, 60, 0.9).note('ching', bar, 2, 2, 60, 0.8); // prettier-ignore
  s.events.push({ inst: 'air', t: s.time(bar * 4 + 3.4), d: 4, m: 60, v: 1, name: 'applause', k: r.int(0, 2), g: 0.6, pan: 0 });
  return s.done(bar + 1, 2.6);
}
