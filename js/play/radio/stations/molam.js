// Isan: the khaen breathes chords without end, the phin answers, and over a fast kit a man and a woman sing at each other. One mode, the
// ground note under everything; what changes is who has the word.
import { Song } from '../song.js';
import { SCALE, chart, tune, ladder, gaps, run, closest } from '../theory.js';
import { bass, fill, answer } from '../hands.js';
export const slot = 214;
export const names = {
  titles: [['ฮักบ่ลืมคำ', 'Love Keeps Its Word'], ['สาวตลาดนัดเย็น', 'Girl of the Evening Market'], ['รถไถคันเก่า', 'The Old Tractor'], ['ฝนแรกเดือนหก', 'First Rain of the Sixth Month'], ['ม่วนซื่นหน้าฮ้าน', 'Joy Before the Stage'], ['คิดฮอดทุ่งข้าว', 'Missing the Rice Fields'], ['บั้งไฟขึ้นฟ้า', 'Rockets to the Sky'], ['ส้มตำสามครก', 'Three Mortars of Papaya'], ['ไปบ่กลับ', 'Gone and Not Back'], ['ลมหนาวพัดผ่าน', 'The Cool Wind Passes']],
  bands: [['คณะแมงปอทอง', 'The Golden Dragonflies'], ['วงไหปลาแดก', 'The Fish-Sauce Jars'], ['คณะลำแสงตะวัน', 'Sunbeam Troupe'], ['พิณสามสาย', 'Three-String Company']],
}; // prettier-ignore
export function compose(seed) {
  const s = new Song({
      seed,
      bpm: 120,
      human: 0.007,
      room: { t60: 1.1, wet: 0.35, dark: 0.3 },
      echo: { sec: 0.25, back: 0.25, wet: 0.35, dark: 0.5 },
      warm: 1.5,
      high: 1.5,
    }),
    { r } = s,
    fast = r.is(0.6),
    bpm = fast ? r.int(126, 140) : r.int(100, 114),
    key = 57 + r.int(-3, 3),
    c = chart(r.pick(['Im | Im | bIII | Im', 'Im | bVII | Im | Im', 'Im | bIII | bVII | Im', 'Im | Im | Im | bVII']), key),
    low = ladder(key, SCALE.lai, 50, 69),
    high = ladder(key, SCALE.lai, 59, 80),
    lead = r.pick(['woman', 'man']),
    cells = [
      [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
      [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.75], [2.75, 0.25], [3, 0.5], [3.5, 0.5]],
      [[0, 0.5], [0.5, 0.25], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]],
    ], // prettier-ignore
    tail = [[[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.6]], [[0, 0.75], [0.75, 0.25], [1, 1.9]], [[0, 0.5], [0.5, 0.5], [1, 2]]], // prettier-ignore
    riffCells = [
      [[0, 0.5], [0.5, 0.25], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 0.25], [2.25, 0.25], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
      [[0, 0.25], [0.25, 0.25], [0.5, 0.5], [1, 0.25], [1.25, 0.25], [1.5, 0.5], [2, 0.5], [2.5, 0.25], [2.75, 0.25], [3, 1]],
      [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.25], [1.75, 0.25], [2, 0.5], [2.5, 0.5], [3, 0.25], [3.25, 0.25], [3.5, 0.5]],
    ], // prettier-ignore
    riff = tune(r, { chords: c, form: 'aaab', scale: SCALE.lai, key, lo: 62, hi: 79, cells: riffCells, span: 1 }),
    songs = {
      woman: tune(r, { chords: c, form: 'abac', scale: SCALE.lai, key, lo: 60, hi: 76, cells, tail }),
      man: tune(r, { chords: c, form: 'abab', scale: SCALE.lai, key, lo: 50, hi: 65, cells, tail }),
    };
  s.along = { woman: 'violin', man: 'saw' };
  s.part('violin', { g: 0.2, pan: -0.15, room: 0.4 }).part('saw', { g: 0.2, pan: -0.15, room: 0.4 });
  s.part('phin', { g: 0.4, pan: 0.45, room: 0.2, echo: 0.22 })
    .part('khaen', { g: 0.32, pan: -0.5, room: 0.25 })
    .part('bass', { g: 0.62, room: 0, bus: 'beat' });
  s.part('woman', { g: 0.6, room: 0.3, echo: 0.22, bus: 'voice' }).part('man', { g: 0.6, room: 0.3, echo: 0.2, bus: 'voice' });
  for (const [k, g, pan] of [['kick', 0.8, 0], ['snare', 0.4, 0.05], ['hat', 0.17, 0.35], ['open', 0.16, 0.35], ['crash', 0.24, -0.4], ['tom', 0.42, 0.1], ['cowbell', 0.16, -0.5], ['ching', 0.13, 0.55], ['timbale', 0.26, -0.4], ['tambourine', 0.15, 0.6]]) s.part(k, { g, pan, room: 0.12, bus: 'beat' }); // prettier-ignore

  // ---- parts ----
  const groove = (bar, k, busy = 1) => {
    s.beat('kick', bar, fast ? 'x---x---x---x-o-' : 'x--ox---x-o-x---', 0.9);
    s.beat('snare', bar, k % 4 === 3 ? '----x--.----x.oo' : '----x--.-.--x---', 0.85);
    s.beat('hat', bar, 'x.o.x.o.x.o.x.o.', 0.7);
    s.beat('open', bar, '--o---o---o---o-', fast ? 0.7 : 0);
    if (busy)
      s.beat('cowbell', bar, fast ? 'x-x-x-xxx-x-x-xx' : 'x---x-x---x-x---', 0.55).beat('ching', bar, '--x---x---x---x-', 0.6);
    bass(s, 'bass', bar, c, k % 4, fast ? [[0, 0.45, 0, 0.95], [0.5, 0.45, 12, 0.7], [1, 0.45, 0], [1.5, 0.45, 12, 0.7], [2, 0.45, 0, 0.9], [2.5, 0.45, 7, 0.7], [3, 0.45, 10, 0.75], [3.5, 0.45, 12, 0.7]] : [[0, 0.7, 0, 0.95], [0.75, 0.25, 0, 0.6], [1.5, 0.45, 7, 0.75], [2, 0.7, 0, 0.9], [2.75, 0.25, 12, 0.6], [3, 0.45, 10], [3.5, 0.45, 7, 0.7]]); // prettier-ignore
  };
  // the khaen: a line in its middle pipes, ground note and fifth held closed with wax
  let mouth = key;
  const L = ladder(key, SCALE.lai, key - 1, key + 15);
  const blow = (bar, bars, v, step = 0.5) => {
    for (let b = 0; b < bars; b++) {
      const n = 4 / step,
        goal = closest(L, key + r.pick([0, 0, 7, 12, 3])),
        line = run(r, L, mouth, goal, n);
      line.forEach((m, i) => s.note('khaen', bar + b, i * step, step * (i % 4 === 3 ? 0.8 : 0.96), m, v * (i % 2 ? 0.72 : 1), { also: [key + 12 - m, ...(m > key + 6 ? [key - m] : [])], from: i % 8 ? 0 : -0.8 })); // prettier-ignore
      mouth = goal;
    }
  };
  // ---- the way through ----
  // freely, before the beat: the khaen runs, and the singer calls out one long ornamented line
  s.tempo(0, 74);
  blow(0, 2, 0.8, 0.25);
  s.note('khaen', 2, 0, 3.6, key, 0.75, { also: [7, 12] }).note('khaen', 3, 0, 3.8, key - 2, 0.7, { also: [7, 12] }).note('khaen', 4, 0, 3.2, key, 0.75, { also: [7, 12] }); // prettier-ignore
  const top = lead === 'woman' ? key + 12 : key + 0,
    call = [[0, 0.5, 0], [0.5, 1.9, 7], [2.4, 0.3, 5], [2.7, 0.3, 7], [3, 0.4, 5], [3.4, 2.1, 3], [5.6, 0.35, 5], [5.95, 0.35, 3], [6.3, 0.35, 0], [6.65, 0.35, -2], [7, 2.8, 0]]; // prettier-ignore
  s.sing(lead, 2, call.map(([b, d, m], i) => ({ b, d, m: top + m, v: 0.9, line: 0, last: i === 10 })), { turn: 0.7, words: ['o', 'a', 'a', 'o', 'a', 'O', 'a', 'i', 'a', 'a', 'O'] }); // prettier-ignore
  s.note('phin', 4, 2.5, 0.25, key + 12, 0.7)
    .note('phin', 4, 2.75, 0.25, key + 15, 0.7)
    .note('phin', 4, 3, 1, key + 17, 0.8);
  let bar = 5;
  s.tempo(5, bpm);
  s.note('crash', 5, 0, 3, 60, 0.8);
  const riffs = (n, up = 0, all = true) => {
      for (let k = 0; k < n; k++) groove(bar + k, k);
      for (let k = 0; k < n; k += 4) {
        s.play('phin', bar + k, riff, { v: 0.95, up });
        if (all) blow(bar + k, 4, 0.62);
      }
      fill(s, bar + n - 1, { beats: r.pick([1, 2, 2]) });
      bar += n;
    },
    verse = (who, up = 0) => {
      const t = songs[who];
      for (let k = 0; k < 8; k++) groove(bar + k, k, k > 3);
      s.sing(who, bar, t, { turn: 0.5, up });
      blow(bar, 8, 0.36);
      answer(s, 'phin', bar, gaps(t, 32, 1.4), c, high, { v: 0.8, chance: 0.9 });
      fill(s, bar + 7, { beats: r.pick([1, 1, 2]), snare: r.pick(['snare', 'timbale']) });
      bar += 8;
    },
    solo = (inst) => {
      for (let k = 0; k < 8; k++) groove(bar + k, k);
      if (inst === 'phin') {
        const t = tune(r, { chords: c, form: 'aBac', scale: SCALE.lai, key, lo: 62, hi: 84, cells: riffCells, wide: 1.2 });
        // ornaments: the note above struck and pulled off
        for (const n of t) if (n.d >= 0.5 && r.is(0.35)) s.note('phin', bar, n.b - 0.09, 0.09, closest(high, n.m + 2.5), 0.6);
        s.play('phin', bar, t);
        blow(bar, 8, 0.4);
      } else blow(bar, 8, 0.95, 0.25);
      fill(s, bar + 7);
      bar += 8;
    },
    other = lead === 'woman' ? 'man' : 'woman';
  s.r = r;
  riffs(8);
  verse(lead);
  riffs(4, 0, false);
  verse(lead);
  solo('phin');
  verse(other);
  riffs(4);
  verse(other);
  solo('khaen');
  if (fast) {
    verse(lead);
    verse(other);
    solo('phin');
    verse(lead);
  } else verse(r.pick([lead, other]));
  riffs(4);
  // out: the riff once more, all together on the last note, and the khaen lets go of its breath
  s.tempo(bar, bpm * 0.72, 1);
  for (const [b, m] of [[0, 7], [0.5, 5], [1, 3], [1.5, -2], [2, 0]]) s.note('phin', bar, b, b === 2 ? 2 : 0.5, key + 12 + m, 0.9).note('bass', bar, b, b === 2 ? 2 : 0.45, key - 24 + 12 + m - 12 * (m > 4), 0.8); // prettier-ignore
  s.note('khaen', bar, 0, 1.9, key + 7, 0.8, { also: [-7, 5] }).note('khaen', bar, 2, 4.5, key, 0.85, { also: [7, 12] });
  s.note('kick', bar, 2, 0.5, 60, 1).note('crash', bar, 2, 4, 60, 0.9).note('snare', bar, 2, 0.5, 60, 0.9);
  return s.done(bar + 1, 4);
}
