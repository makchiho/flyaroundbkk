// The coffee shop in the old port: a gramophone behind the counter, a violin, an accordion, a clarinet and a guitar that learned to dance
// from sailors. Waltz, foxtrot and a slow beguine in turn, with the crackle of the record and the cups of the shop.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, gaps } from '../theory.js';
import { comp, bass, answer } from '../hands.js';
import { bed } from '../air.js';
export const slot = 148;
export const names = {
  titles: [['กุญแจบ้านเลขที่เจ็ด', 'The Key to Number Seven'], ['กาแฟดำไม่หวาน', 'Black, No Sugar'], ['หน้าต่างบานเกล็ดเขียว', 'Green Shutters'], ['เรือเมล์เที่ยวบ่าย', 'The Afternoon Steamer'], ['กระเบื้องลายดอก', 'Flowers on the Tiles'], ['รองเท้าปักลูกปัด', 'Beaded Slippers'], ['ตรอกหลังโรงหนัง', 'The Lane Behind the Picture House'], ['ฝนเดือนหกที่ท่าเรือ', 'June Rain on the Pier'], ['เก้าอี้ตัวเดิม', 'The Same Chair as Always'], ['พัดลมเพดาน', 'The Ceiling Fan'], ['จดหมายจากปีนัง', 'A Letter Across the Strait'], ['คุณยายเต้นรำ', 'Grandmother Dances']],
  bands: [['วงโคมแดง', 'The Red Lantern Orchestra'], ['สี่สหายท่าเรือ', 'Four Friends of the Harbour'], ['วงร้านโกปี๊', 'The Kopi Shop Players']],
}; // prettier-ignore
export const compose = (seed, n = seed) => [waltz, foxtrot, beguine][((n % 3) + 3) % 3](seed);
// an old record: little below and above, a slow breath in the pitch
const disc = (seed, how) => {
  const s = new Song({ seed, human: 0.013, room: { t60: 0.9, wet: 0.35, dark: 0.45 }, warm: 2, top: 7000, low: -1, mid: 1, high: 1.5, wow: 0.5, wide: 1.1, duck: 0.1, ...how }); // prettier-ignore
  /* prettier-ignore */
  for (const [k, g, pan, room, echo] of [['violin', 0.36, -0.25, 0.4, 0], ['accordion', 0.27, 0.35, 0.25, 0], ['melodica', 0.24, 0.15, 0.4, 0], ['guitar', 0.27, 0.45, 0.2, 0], ['cut', 0.2, 0.45, 0.2, 0], ['epiano', 0.2, -0.45, 0.3, 0], ['shaker', 0.12, -0.3, 0.2, 0], ['dusty', 0.12, 0.1, 0.2, 0], ['rim', 0.08, -0.3, 0.3, 0], ['conga', 0.2, 0.3, 0.2, 0], ['bell', 0.12, 0.3, 0.4, 0], ['cup', 0.2, 0.6, 0.35, 0], ['crackle', 0.035, 0, 0, 0], ['air', 0.2, 0, 0.3, 0]]) s.part(k, { g, pan, room, echo });
  s.part('bass', { g: 0.5, room: 0, bus: 'beat' }).part('choir', { g: 0.24, room: 0.6, bus: 'voice' });
  return s;
};
// the shop around the record, and the needle on it
function shop(s, sec) {
  const { r } = s;
  bed(s, 'crowd.hall', 0, sec, { g: 0.13 });
  for (let t = 0; t < sec; t += 3.9) s.events.push({ inst: 'crackle', t, d: 4, m: 60, v: 0.7, k: r.int(0, 3) });
  for (let t = r.to(4, 9); t < sec - 3; t += r.to(7, 19)) {
    const m = r.pick([60, 62, 63, 65]);
    s.events.push({ inst: 'cup', t, d: 0.4, m, v: 0.5, pan: r.to(-0.7, 0.7) });
    // somebody stirs
    if (r.is(0.4)) for (let i = 1; i < r.int(4, 8); i++) s.events.push({ inst: 'cup', t: t + i * 0.19 + 0.02 * r(), d: 0.3, m: m + (i % 2), v: 0.25, pan: 0.6 }); // prettier-ignore
  }
  s.events.sort((a, b) => a.t - b.t);
  return s;
}
// both hands of a tune: who plays it, who answers in the gaps, a second voice below
function turnOf(s, bar, t, c, lead, other, L, { second, total, step = 0.5 } = {}) {
  const { r } = s,
    soft = lead === 'accordion' ? 0.9 : 1;
  s.play(lead, bar, t, { v: soft, legato: 0.98, ...(lead === 'violin' ? { from: -0.35 } : {}) });
  if (second)
    s.play(
      second,
      bar,
      s.second(t, L, (b) => over(c, b, s.beats)),
      { v: 0.6 },
    );
  else if (other) answer(s, other, bar, gaps(t, total, s.beats * 0.6), c, L, { v: 0.6, step, chance: 0.85 });
  return r;
}

function waltz(seed) {
  const s = disc(seed, { bpm: 138, beats: 3 }),
    { r } = s,
    key = 57 + r.int(-2, 3),
    A = chart(r.pick(['Im | Im | IVm | IVm | V7 | V7 | Im | Im', 'Im | IVm | Im | Im | II7 | II7 | V7 | V7']), key, 3),
    home = chart('Im | Im | IVm | Im | V7 | V7 | Im | Im', key, 3),
    B = chart('bIII | bIII | bVII7 | bVII7 | IVm | Im | V7 | Im'.replace('bVII7', 'bVII7'), key, 3), // the sun comes out for eight bars
    minor = [0, 2, 3, 5, 7, 8, 11],
    L = ladder(key, minor, 62, 86),
    cells = [[[0, 2], [2, 1]], [[0, 1], [1, 1], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 1]]], // prettier-ignore
    tail = [
      [[0, 2.8]],
      [
        [0, 1],
        [1, 1.8],
      ],
    ],
    how = { beats: 3, key, cells, tail },
    a = tune(r, { ...how, chords: A, form: 'abab', scale: minor, lo: 64, hi: 82 }),
    a2 = tune(r, { ...how, chords: home, form: 'abac', scale: minor, lo: 64, hi: 82 }),
    b = tune(r, { ...how, chords: B, form: 'DeDc', scale: SCALE.minor, lo: 67, hi: 86 });
  const floor = (bar, c, k, full) => {
    bass(s, 'bass', bar, c, k, [[0, 1.6, k % 2 ? '5' : 0, 0.85]]); // prettier-ignore
    comp(s, 'guitar', bar, c, k, [[1, 0.55, 0.6], [2, 0.5, 0.5]], { lo: 55, hi: 71 }); // prettier-ignore
    if (full) s.note('shaker', bar, 1, 0.3, 60, 0.6).note('shaker', bar, 2, 0.3, 60, 0.5).note('dusty', bar, 1, 0.3, 60, 0.35);
    if (full) comp(s, 'epiano', bar, c, k, [[1, 0.4, 0.4], [2, 0.4, 0.35]], { lo: 62, hi: 79 }); // prettier-ignore
  };
  s.tempo(0, 96);
  comp(s, 'accordion', 0, home, 4, [[0, 2.9, 0.6]], { lo: 57, hi: 76 });
  comp(s, 'accordion', 1, home, 4, [[0, 2.6, 0.7]], { lo: 57, hi: 76 });
  s.tempo(2, r.int(134, 144), 1);
  let bar = 2;
  const part = (t, c, lead, o = {}) => {
    for (let k = 0; k < 8; k++) floor(bar + k, c, k, o.full);
    turnOf(s, bar, t, c, lead, o.other, L, { second: o.second, total: 24 });
    if (o.under) for (let k = 0; k < 8; k++) comp(s, 'accordion', bar + k, c, k, [[0, 2.8, 0.36]], { lo: 57, hi: 74 }); // prettier-ignore
    bar += 8;
  };
  const round = (x, y, o) => (part(a, A, x, o), part(a2, home, x, o), part(b, B, y, { ...o, under: y !== 'accordion' }), part(a2, home, x, o)); // prettier-ignore
  round('violin', 'accordion', { other: 'melodica' });
  round('accordion', 'violin', { full: true, other: 'violin' });
  // the last round: two and two
  part(a, A, 'violin', { full: true, second: 'melodica' });
  part(b, B, 'violin', { full: true, second: 'melodica', under: true });
  s.tempo(bar + 6, 88, 2);
  part(a2, home, 'violin', { full: true, second: 'accordion' });
  comp(s, 'accordion', bar, chart('Im6', key, 3), 0, [[0, 5, 0.6]], { lo: 57, hi: 74 });
  s.note('violin', bar, 0, 5, key + 12, 0.7)
    .note('bass', bar, 0, 4, key - 12, 0.8)
    .note('bell', bar, 2, 2, key + 31, 0.5);
  s.done(bar + 2, 1.5);
  return shop(s, s.sec);
}

function foxtrot(seed) {
  const s = disc(seed, { bpm: 124, swing: 0.62, grid: 0.5 }),
    { r } = s,
    key = 60 + r.int(-3, 3),
    A = chart(r.pick(['I6 | VI7 | II7 | V7', 'I6 | bIII | IIm7 | V7', 'I6 | IV6 | II7 | V7']), key),
    end = chart('I6 | VI7 | II7 V7 | I6', key),
    B = chart('IV6 | IVm6 | I6 | II7 V7', key),
    L = ladder(key, SCALE.major, 62, 86),
    cells = [
      [[0, 1.5], [1.5, 0.5], [2, 1], [3, 1]],
      [[0, 0.5], [0.5, 1], [1.5, 1], [2.5, 0.5], [3, 1]],
      [[0.5, 0.5], [1, 0.5], [1.5, 1], [2.5, 1.5]],
      [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]],
    ], // prettier-ignore
    tail = [
      [
        [0, 0.5],
        [0.5, 1],
        [1.5, 2.3],
      ],
      [
        [0, 1],
        [1, 2.6],
      ],
    ],
    how = { key, scale: SCALE.major, cells, tail, chromatic: 0.12 },
    a = tune(r, { ...how, chords: A, form: 'abab', lo: 64, hi: 82 }),
    z = tune(r, { ...how, chords: end, form: 'abac', lo: 64, hi: 82 }),
    b = tune(r, { ...how, chords: B, form: 'DeDf', lo: 67, hi: 86 });
  let bar = 0;
  const floor = (n, c, full) => {
      for (let k = 0; k < n; k++) {
        bass(s, 'bass', bar + k, c, k % 4, k % 4 === 3 ? [[0, 0.9, 0, 0.9], [1, 0.9, 4, 0.7], [2, 0.9, 7, 0.8], [3, 0.9, 'n', 0.75]] : [[0, 1.5, 0, 0.9], [2, 1.5, '5', 0.8]]); // prettier-ignore
        comp(s, 'guitar', bar + k, c, k % 4, [[1, 0.4, 0.75], [3, 0.4, 0.75]], { lo: 55, hi: 72 }); // prettier-ignore
        comp(s, 'epiano', bar + k, c, k % 4, full ? [[1, 0.3, 0.45], [1.5, 0.3, 0.3], [3, 0.3, 0.45]] : [[0, 3.6, 0.3]], { lo: 60, hi: 77 }); // prettier-ignore
        // brushes: round and round, and two and four
        s.beat('shaker', bar + k, 'o-x.o-x.', 0.7);
        if (full) s.note('dusty', bar + k, 1, 0.3, 60, 0.4).note('dusty', bar + k, 3, 0.3, 60, 0.45);
      }
    },
    part = (t, c, lead, o = {}) => {
      floor(8, c, o.full);
      turnOf(s, bar, t, c, lead, o.other, L, { second: o.second, total: 32 });
      if (o.under) for (let k = 0; k < 8; k++) comp(s, 'accordion', bar + k, c, k % 4, [[0, 3.7, 0.34]], { lo: 57, hi: 74 }); // prettier-ignore
      if (o.hum) s.sing('choir', bar, t.filter((n) => n.d >= 1), { v: 0.7, words: ['O', 'a', 'o', 'a'] }); // prettier-ignore
      bar += 8;
    };
  // four bars to find one's partner
  floor(4, end, false);
  s.play('melodica', 0, z.filter((n) => n.b >= 16).map((n) => ({ ...n, b: n.b - 16 })), { v: 0.8 }); // prettier-ignore
  bar = 4;
  part(a, A, 'violin', { other: 'melodica' });
  part(z, end, 'violin', { other: 'melodica' });
  part(b, B, 'accordion', { other: 'violin' });
  part(z, end, 'violin', { other: 'melodica', full: true });
  part(a, A, 'melodica', { full: true, other: 'violin', under: true });
  part(z, end, 'melodica', { full: true, second: 'violin' });
  part(b, B, 'violin', { full: true, under: true, hum: true });
  s.tempo(bar + 7, 92, 1);
  part(z, end, 'violin', { full: true, second: 'accordion' });
  // the tag everybody knows how to end on, in notes of its own
  comp(s, 'accordion', bar, chart('I6', key), 0, [[0, 0.4, 0.7], [2, 3.6, 0.65]], { lo: 57, hi: 74 }); // prettier-ignore
  s.note('violin', bar, 0, 0.5, key + 16, 0.7).note('violin', bar, 1, 0.8, key + 14, 0.6).note('violin', bar, 2, 4, key + 19, 0.75).note('bass', bar, 0, 0.6, key - 24 + 12, 0.8).note('bass', bar, 2, 3, key - 12, 0.85).note('bell', bar, 2.5, 2, key + 31, 0.5); // prettier-ignore
  s.done(bar + 1.5, 1.8);
  return shop(s, s.sec);
}

function beguine(seed) {
  const s = disc(seed, { bpm: 104 }),
    { r } = s,
    key = 57 + r.int(-3, 2),
    minor = [0, 2, 3, 5, 7, 8, 11],
    A = chart(r.pick(['Im6 | Im6 | IVm6 | V7', 'Im6 | IVm6 | V7 | Im6']), key),
    B = chart('bIII | bVII7 | bIII | V7'.replace('bVII7', 'bVII7'), key),
    L = ladder(key, minor, 60, 86),
    cells = [
      [[0, 1.5], [1.5, 0.5], [2, 2]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]],
      [[0, 0.667], [0.667, 0.667], [1.333, 0.667], [2, 2]],
      [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1], [3, 1]],
    ], // prettier-ignore
    tail = [
      [[0, 3.6]],
      [
        [0, 0.5],
        [0.5, 0.5],
        [1, 2.7],
      ],
    ],
    how = { key, cells, tail },
    a = tune(r, { ...how, chords: A, form: 'abac', scale: minor, lo: 62, hi: 80 }),
    b = tune(r, { ...how, chords: B, form: 'DeDf', scale: SCALE.minor, lo: 67, hi: 86 });
  let bar = 0;
  const floor = (n, c, full) => {
      for (let k = 0; k < n; k++) {
        bass(s, 'bass', bar + k, c, k % 4, [[0, 1.4, 0, 0.9], [1.5, 0.45, 0, 0.55], [2, 0.9, '5', 0.75], [3, 0.9, 0, 0.65]]); // prettier-ignore
        // the guitar rocks: short, long, short-short
        comp(s, 'guitar', bar + k, c, k % 4, [[0.5, 0.4, 0.55], [1, 0.4, 0.7], [1.5, 0.4, 0.5], [2.5, 0.4, 0.6], [3, 0.4, 0.55], [3.5, 0.4, 0.45]], { lo: 55, hi: 72 }); // prettier-ignore
        s.beat('shaker', bar + k, 'o.x.o.x.', 0.6);
        s.note('conga', bar + k, 1.5, 0.3, 62, 0.45)
          .note('conga', bar + k, 3, 0.3, 57, 0.6)
          .note('conga', bar + k, 3.5, 0.3, 57, 0.5);
        if (full) s.beat('rim', bar + k, 'x--x--x---x-x---', 0.7);
      }
    },
    part = (t, c, lead, o = {}) => {
      floor(8, c, o.full);
      turnOf(s, bar, t, c, lead, o.other, L, { second: o.second, total: 32 });
      if (o.under) for (let k = 0; k < 8; k++) comp(s, 'accordion', bar + k, c, k % 4, [[0, 3.7, 0.36]], { lo: 57, hi: 74 }); // prettier-ignore
      bar += 8;
    };
  floor(4, A, false);
  s.play('violin', 1, [[0, 1.5, 7], [1.5, 0.5, 8], [2, 2, 7], [4, 1, 5], [5, 1, 3], [6, 0.7, 2], [6.7, 0.6, 3], [7.3, 0.7, 2], [8, 3, 0]].map(([b, d, m]) => ({ b, d, m: key + 12 + m, v: 0.75 })), { from: -0.5 }); // prettier-ignore
  bar = 4;
  part(a, A, 'violin', { other: 'accordion' });
  part(a, A, 'melodica', { under: true, full: true });
  part(b, B, 'violin', { under: true, full: true });
  part(a, A, 'accordion', { other: 'violin', full: true });
  part(b, B, 'melodica', { second: 'violin', under: true, full: true });
  s.tempo(bar + 7, 80, 1);
  part(a, A, 'violin', { second: 'melodica', full: true });
  comp(s, 'guitar', bar, chart('Im6', key), 0, [[0, 0.3, 0.6], [0.33, 0.3, 0.6], [0.67, 0.3, 0.6], [1, 3, 0.7]], { lo: 55, hi: 74 }); // prettier-ignore
  s.note('violin', bar, 1, 4, key + 12, 0.7).note('bass', bar, 1, 3, key - 12, 0.8).note('accordion', bar, 1, 4, key + 3, 0.4).note('accordion', bar, 1, 4, key + 7, 0.4); // prettier-ignore
  s.done(bar + 1.5, 1.8);
  return shop(s, s.sec);
}
