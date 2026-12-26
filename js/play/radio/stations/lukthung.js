// Country songs of the plains: a singer with a tremble and a catch in the throat, brass that calls and an accordion that sighs, congas
// under a slow kit. Two verses, a middle that opens up, the verse again; the band plays a verse alone; middle and verse to the end.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, gaps } from '../theory.js';
import { comp, bass, fill, answer } from '../hands.js';
export const slot = 202;
export const names = {
  titles: [['จดหมายถึงคนไกล', 'Letter to Someone Far'], ['สะพานไม้เก่า', 'The Old Wooden Bridge'], ['รอรถเที่ยวสุดท้าย', 'Waiting for the Last Bus'], ['ดอกจานริมทาง', 'Flame Trees by the Road'], ['หนุ่มโรงสี', 'The Rice Mill Boy'], ['น้ำตาแม่ค้า', 'Tears of a Market Seller'], ['คืนเดือนหงาย', 'Night of the Full Moon'], ['เรือจ้างกลางสาย', 'Ferry in Midstream'], ['กลับบ้านเรา', 'Home Again'], ['สัญญาหน้าแล้ง', 'A Dry Season Promise'], ['ผ้าขาวม้าผืนเดียว', 'One Checkered Cloth']],
  bands: [['วงรวงข้าว', 'The Ears of Rice'], ['วงคันนา', 'The Paddy Dykes'], ['ดุริยางค์ริมคลอง', 'Canalside Orchestra'], ['วงโคมไฟงานวัด', 'The Fairground Lanterns']],
}; // prettier-ignore
export function compose(seed) {
  const sad = seed % 3 !== 0,
    s = new Song({
      seed,
      bpm: 96,
      human: 0.008,
      room: { t60: 1.7, wet: 0.5, dark: 0.3 },
      echo: { sec: 0.36, back: 0.28, wet: 0.35, dark: 0.55 },
      warm: 1.35,
      high: 1,
    }),
    { r } = s,
    bpm = sad ? r.int(82, 96) : r.int(100, 114),
    key = sad ? 57 + r.int(-3, 2) : 60 + r.int(-3, 2),
    scale = sad ? SCALE.lai : SCALE.five,
    A = chart(
      sad
        ? r.pick(['Im | Im | bVII | Im | bIII | bVII | Im | Im', 'Im | IVm | Im | bVII | Im | bVI | bVII | Im'])
        : r.pick(['I | I | VIm | V | I | VIm | V | I', 'I | VIm | IIm | V | I | IV | V | I']),
      key,
    ),
    B = chart(
      sad
        ? r.pick(['bIII | bIII | bVII | bVII | bVI | bVI | V7 | V7', 'IVm | IVm | bIII | bIII | bVI | bVII | V7 | V7'])
        : r.pick(['IV | IV | I | I | IIm | IIm | V | V7', 'VIm | VIm | IIIm | IIIm | IV | II7 | V | V7']),
      key,
    ),
    who = r.pick(['woman', 'woman', 'man']),
    lo = who === 'woman' ? 59 : 48,
    L = ladder(key, scale, 60, 82),
    cells = [
      [[0, 0.5], [0.5, 0.5], [1, 1], [2, 0.5], [2.5, 0.5], [3, 1]],
      [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]],
      [[0, 0.75], [0.75, 0.25], [1, 1], [2, 0.75], [2.75, 0.25], [3, 1]],
    ], // prettier-ignore
    tail = [[[0, 0.5], [0.5, 0.5], [1, 2.4]], [[0, 1], [1, 2.4]], [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 1.9]]], // prettier-ignore
    a = tune(r, { chords: A, form: 'abac', scale, key, lo, hi: lo + 17, cells, tail }),
    b = tune(r, { chords: B, form: 'dede', scale, key, lo: lo + 2, hi: lo + 20, cells, tail, wide: 1.1 });
  s.along = { woman: 'violin', man: 'strings' };
  s.part('violin', { g: 0.24, pan: 0.1, room: 0.5 });
  s.part(who, { g: 0.6, room: 0.42, echo: 0.24, bus: 'voice' }).part('choir', { g: 0.22, room: 0.6, bus: 'voice' });
  for (const [k, g, pan, room] of [['brass', 0.34, 0.25, 0.4], ['accordion', 0.28, -0.35, 0.3], ['strings', 0.17, 0, 0.5], ['guitar', 0.26, 0.4, 0.2], ['saw', 0.34, -0.2, 0.45]]) s.part(k, { g, pan, room, echo: 0.08 }); // prettier-ignore
  for (const [k, g, pan] of [['bass', 0.62, 0], ['kick', 0.62, 0], ['snare', 0.3, 0], ['rim', 0.24, 0.1], ['hat', 0.14, 0.3], ['crash', 0.2, -0.4], ['tom', 0.4, 0], ['conga', 0.3, -0.45], ['shaker', 0.13, 0.55], ['tambourine', 0.13, 0.5], ['ching', 0.1, -0.6]]) s.part(k, { g, pan, room: 0.14, bus: 'beat' }); // prettier-ignore

  const band = (bar, c, k, big) => {
    if (sad) {
      s.beat('kick', bar, 'x-----x-x-------', 0.8).beat(big ? 'snare' : 'rim', bar, '----x-------x---', 0.8);
      s.beat('hat', bar, 'o.o.o.o.o.o.o.o.', 0.6);
      for (const [q, tone, v] of [[0.5, 0, 0.5], [1.5, 1, 0.8], [2.5, 0, 0.5], [3, 0, 0.75], [3.5, 0, 0.8]]) s.note('conga', bar, q, 0.4, tone ? 64 : 58, v, { slap: tone }); // prettier-ignore
      bass(s, 'bass', bar, c, k, [
        [0, 1.4, 0, 0.9],
        [1.5, 0.45, '5', 0.7],
        [2, 1.4, 0, 0.8],
        [3.5, 0.45, 'n', 0.65],
      ]);
    } else {
      // the round dance of the villages, and nearly a cha-cha
      s.beat('kick', bar, 'x-----x-x-----o-', 0.8).beat('snare', bar, big ? '----x-------x-o-' : '------------x---', 0.7);
      s.beat('rim', bar, '--x---x-----x-x-', 0.6).beat('shaker', bar, 'o.x.o.x.o.x.o.x.', 0.7);
      for (const [q, tone, v] of [[0, 0, 0.6], [1, 1, 0.9], [1.5, 0, 0.4], [2, 0, 0.6], [3, 0, 0.85], [3.5, 0, 0.9]]) s.note('conga', bar, q, 0.4, q < 3 ? 63 : 57, v, { slap: tone }); // prettier-ignore
      bass(s, 'bass', bar, c, k, [
        [0, 0.9, 0, 0.9],
        [1, 0.45, 0, 0.6],
        [1.5, 0.45, '5', 0.75],
        [2, 0.9, 0, 0.85],
        [3, 0.45, '5', 0.7],
        [3.5, 0.45, 'n', 0.6],
      ]);
    }
    if (big) s.beat('tambourine', bar, '----x---o---x-o-', 0.7);
    s.beat('ching', bar, '--------x-------', 0.5);
    comp(s, 'guitar', bar, c, k, sad ? [[0.5, 0.4, 0.5], [1, 0.4, 0.6], [1.5, 0.4, 0.5], [2.5, 0.4, 0.5], [3, 0.4, 0.6], [3.5, 0.4, 0.5]] : [[0.5, 0.25, 0.7], [1.5, 0.25, 0.7], [2.5, 0.25, 0.7], [3.5, 0.25, 0.7]], { lo: 52, hi: 69 }); // prettier-ignore
  };
  const pads = (bar, c, v) =>
    c.forEach((q) => comp(s, 'strings', bar + q.bar, c, q.bar, [[q.beat, q.len * 0.98, v]], { lo: 55, hi: 74 }));
  // stabs of the brass between the lines
  const stabs = (bar, c, k) => comp(s, 'brass', bar, c, k, r.pick([[[2.5, 0.3, 0.8], [3, 0.8, 0.9]], [[2, 0.3, 0.7], [2.5, 0.3, 0.8], [3.5, 0.4, 0.9]], [[3, 0.9, 0.85]]]), { lo: 58, hi: 75 }); // prettier-ignore
  let bar = 0;
  // the band alone with the tune of the verse, shared out between the trumpets and the accordion
  const alone = (first, second, up) => {
    for (let k = 0; k < 8; k++) band(bar + k, A, k, true);
    pads(bar, A, 0.5);
    const t = a.map((n) => ({ ...n, m: n.m + up }));
    s.play(
      first,
      bar,
      t.filter((n) => n.b < 16),
      { v: 1 },
    );
    if (first === 'brass') s.play('brass', bar, s.second(t.filter((n) => n.b < 16), L.map((m) => m), (q) => over(A, q), 2), { v: 0.8 }); // prettier-ignore
    s.play(
      second,
      bar,
      t.filter((n) => n.b >= 16),
    );
    comp(
      s,
      'brass',
      bar,
      A,
      7,
      [
        [28, 0.4, 0.9],
        [28.5, 0.4, 0.8],
        [29, 1.5, 1],
      ],
      { lo: 58, hi: 75 },
    );
    fill(s, bar + 7);
    bar += 8;
  };
  const verse = (n, first) => {
    for (let k = 0; k < 8; k++) band(bar + k, A, k, n > 1);
    if (!first) pads(bar, A, 0.4);
    s.sing(who, bar, a, { turn: 0.6 });
    answer(s, r.pick(['accordion', 'saw', 'accordion']), bar, gaps(a, 32, 1.4), A, L, { v: 0.75, step: 0.5, chance: 0.9 });
    if (n > 1) stabs(bar + 3, A, 3);
    fill(s, bar + 7, { beats: r.pick([1, 2]), crash: n > 1 });
    bar += 8;
  };
  const middle = () => {
    for (let k = 0; k < 8; k++) band(bar + k, B, k, true);
    pads(bar, B, 0.65);
    s.sing(who, bar, b, { turn: 0.5, v: 1.05 });
    // others hum the chords behind
    for (let k = 0; k < 8; k += 2) s.sing('choir', bar + k, over(B, k * 4).tones.slice(0, 1).map((m) => ({ b: 0, d: 7.4, m: m > 66 ? m - 12 : m < 57 ? m + 12 : m, v: 0.6, line: 0, last: true })), { words: ['O'] }); // prettier-ignore
    for (const k of [1, 3, 5]) stabs(bar + k, B, k);
    fill(s, bar + 7);
    bar += 8;
  };
  const up = who === 'man' ? 12 : 0;
  s.tempo(0, bpm);
  alone('brass', 'accordion', up);
  verse(1, true);
  verse(1);
  middle();
  verse(2);
  alone(r.pick(['saw', 'accordion']), 'brass', up);
  middle();
  verse(2);
  if (!sad) {
    alone('accordion', 'brass', up);
    verse(2);
  }
  // the last line once more, slower and slower
  s.tempo(bar, bpm * 0.6, 2);
  const end = a.filter((n) => n.b >= 24).map((n) => ({ ...n, b: n.b - 24, d: n.last ? 5 : n.d }));
  for (const k of [0, 1]) bass(s, 'bass', bar + k, A, 6 + k, [[0, 3.6, 0, 0.85]]);
  s.sing(who, bar, end, { turn: 0.8 });
  comp(s, 'strings', bar, A, 6, [[0, 3.9, 0.6]], { lo: 55, hi: 74 });
  comp(s, 'strings', bar + 1, A, 7, [[0, 7, 0.6]], { lo: 55, hi: 74 });
  comp(s, 'accordion', bar + 1, A, 7, [[1, 5, 0.5]], { lo: 60, hi: 79 });
  s.note('kick', bar + 1, 0, 0.5, 60, 0.7).note('crash', bar + 1, 0, 4, 60, 0.5);
  return s.done(bar + 3, 2.5);
}
