// Music for a film of half a minute, played by the band of the radio and written for this: nothing in it belongs to anybody else.
//   node tools/sound/clip.mjs 1 OUT.wav     the train over the lake: flute, dulcimer and strings, 120 beats a minute, D major
//   node tools/sound/clip.mjs 2 OUT.wav     lanterns: lute, mouth organ, violin and long drums, 90 beats a minute, G major
// 35 s, 48 kHz, stereo, -14 LUFS; it opens up at 4.0 s, the last chord falls at 30.0 or 28.0 s and has died away at 32.0 s. Prints where to cut.
import { Player } from '../../js/play/radio/mix.js';
import { Song } from '../../js/play/radio/song.js';
import { chart } from '../../js/play/radio/theory.js';
import { comp, bass, fill } from '../../js/play/radio/hands.js';
import { loudness } from '../../js/sound/dsp.js';
import { wav } from './wav.mjs';
const SR = 48000,
  LONG = 35,
  END = 32;
// a tune: 'beat length pitch' and a comma between the notes, a stroke between the bars
const line = (text, from) =>
  text.split('|').flatMap((bar, i) =>
    bar.split(',').map((n) => {
      const [b, d, m] = n.trim().split(' ').map(Number);
      return { b: (from + i) * 4 + b, d, m, v: b % 2 ? 0.72 : 0.86 };
    }),
  );
// the band: name, loudness, side, room, echo
const seat = (s, list, bus) => list.forEach(([k, g, pan = 0, room = 0.2, echo = 0]) => s.part(k, { g, pan, room, echo, bus }));

function lake() {
  const s = new Song({ seed: 11, bpm: 120, human: 0.005, room: { t60: 2.2, wet: 0.5, dark: 0.35 }, warm: 1.3, low: 1.5, mid: -2, high: 2, wide: 1.5, pump: 0.18 }); // prettier-ignore
  s.echo = { sec: 0.375, back: 0.35, wet: 0.3, dark: 0.5 };
  seat(s, [['khlui', 0.56, 0.05, 0.5, 0.35], ['violin', 0.36, -0.3, 0.5, 0.1], ['khim', 0.4, 0.35, 0.4, 0.3], ['ranat', 0.28, -0.45, 0.35, 0.2], ['epiano', 0.17, -0.1, 0.3], ['strings', 0.2, 0, 0.6], ['pad', 0.18, 0, 0.5], ['bass', 0.42, 0, 0]], 'music'); // prettier-ignore
  seat(s, [['kick', 0.85, 0, 0.02], ['clap', 0.42, 0.05, 0.4], ['snare', 0.42, 0, 0.3], ['shaker', 0.3, -0.4, 0.1], ['conga', 0.42, 0.4, 0.2], ['tom', 0.55, 0, 0.3], ['crash', 0.5, 0.2, 0.4], ['ching', 0.26, 0.5, 0.4], ['chap', 0.24, 0.5, 0.3], ['whoosh', 0.3, 0, 0.4], ['mong', 0.4, 0, 0.5]], 'beat'); // prettier-ignore
  const c = chart('Iadd | IVM7 | Iadd | V | VIm7 | IVM7 | Iadd | V | IVadd | V7s | IIm7 | V7s | VIm7 | IVM7 | V', 62);
  const tune = line(
    '0 1.5 78, 1.5 .5 76, 2 1 74, 3 1 76 | 0 2.5 76, 2.5 .5 73, 3 1 71 | 0 1.5 74, 1.5 .5 76, 2 1 78, 3 1 81 | 0 3 74, 3 .5 76, 3.5 .5 78 |' +
      '0 1.5 78, 1.5 .5 76, 2 1 74, 3 1 76 | 0 1.5 76, 1.5 .5 78, 2 2 81 | 0 1 83, 1 .5 81, 1.5 1.5 79, 3 1 78 | 0 1 76, 1 3 74 |' +
      '0 1.5 83, 1.5 .5 81, 2 2 79 | 0 1.5 81, 1.5 .5 79, 2 2 76 | 0 1.5 78, 1.5 .5 76, 2 1 74, 3 1 78 | 0 1 81, 1 1 83, 2 2 86 |' +
      '0 2 85, 2 1 83, 3 1 81',
    2,
  );
  // water: the dulcimer runs up and down the chord from the first moment
  const wave = [0, 1, 2, 3, 4, 3, 2, 1];
  for (let bar = 0; bar < 15; bar++) {
    const q = c.find((x) => x.bar === bar),
      up = [...q.tones, ...q.tones.map((m) => m + 12)].sort((a, b) => a - b);
    wave.forEach((k, i) =>
      s.note('khim', bar, i / 2, 0.9, up[k] + (bar > 9 ? 12 : 0), (i % 4 ? 0.5 : 0.72) * (bar === 0 ? 0.6 + i * 0.05 : 1)),
    );
    comp(s, 'pad', bar, c, bar, [[0, 3.9, bar < 2 ? 0.7 : 0.5]], { lo: 54, hi: 74 });
    if (bar < 2) continue;
    comp(s, 'epiano', bar, c, bar, [[0, 1.4, 0.75], [1.5, 1, 0.5], [2.5, 1.4, 0.6]], { lo: 54, hi: 72 }); // prettier-ignore
    comp(s, 'strings', bar, c, bar, [[0, 3.9, bar < 6 ? 0.45 : bar < 10 ? 0.6 : 0.8]], { lo: 62, hi: 83 });
    const still = bar === 14; // a breath before the end
    bass(s, 'bass', bar, c, bar, still ? [[0, 3.8, 0, 0.8]] : [[0, 1.4, 0, 0.9], [1.5, 0.5, 0, 0.6], [2, 1, '5', 0.75], [3, 0.5, 12, 0.55], [3.5, 0.5, 'n', 0.6]]); // prettier-ignore
    if (still) continue;
    s.beat('kick', bar, bar < 10 ? 'x-----x-x-------' : 'x---x---x---x---', 0.85).beat('clap', bar, '----x-------x---', 0.8);
    s.beat('snare', bar, '----x--.----x-.-', 0.6).beat('shaker', bar, 'o.x.o.x.o.x.o.x.', 0.8);
    s.beat('conga', bar, '---o--x---o-x-o-', 0.7)
      .beat('ching', bar, '--x---------x---'.slice(0, 16), 0.6)
      .beat('chap', bar, 'x-------x-------', 0.6);
    // wood under the second half: runs in even steps, as the classical players do
    if (bar >= 6)
      for (let i = 0; i < 16; i++)
        s.note('ranat', bar, i / 4, 0.24, up[[2, 3, 4, 3, 5, 4, 3, 4][i % 8]] + 12, i % 4 ? 0.45 : 0.65);
  }
  s.play('khlui', 0, tune, { v: 0.95 });
  s.play('violin', 0, tune.filter((n) => n.b >= 24 && n.b < 40), { v: 0.6, up: -12 }); // prettier-ignore
  s.play('violin', 0, tune.filter((n) => n.b >= 40), { v: 0.85 }); // prettier-ignore
  s.note('whoosh', 1, 0, 4, 60, 0.7).note('mong', 0, 0, 4, 58, 0.7);
  fill(s, 1, { beats: 1, v: 0.7 });
  fill(s, 5, { beats: 1, v: 0.6, crash: false });
  fill(s, 9, { beats: 2, v: 0.75 });
  fill(s, 14, { beats: 1, v: 0.8 });
  s.note('khlui', 15, 0, 2.6, 86, 0.8)
    .note('violin', 15, 0, 2.6, 78, 0.7)
    .note('bass', 15, 0, 3, 38, 0.9)
    .note('mong', 15, 0, 4, 58, 0.8);
  for (const m of [62, 69, 74, 78, 81]) s.note('khim', 15, (m - 62) / 60, 3, m, 0.8).note('strings', 15, 0, 2.4, m, 0.6).note('epiano', 15, 0, 3, m - 12, 0.6); // prettier-ignore
  return { song: s, name: 'The train over the lake', first: 0, lift: 2, last: 15, parts: [2, 6, 10, 14, 15] };
}

function lanterns() {
  const s = new Song({ seed: 5, bpm: 90, swing: 0.55, grid: 0.25, human: 0.007, room: { t60: 1.8, wet: 0.45, dark: 0.4 }, warm: 1.4, low: 1.5, mid: -2, high: 2, wide: 1.5, pump: 0.12 }); // prettier-ignore
  s.echo = { sec: 0.5, back: 0.3, wet: 0.28, dark: 0.55 };
  seat(s, [['phin', 0.42, 0.3, 0.25, 0.2], ['khaen', 0.24, -0.35, 0.35], ['violin', 0.5, 0, 0.5, 0.25], ['khlui', 0.34, 0.15, 0.55, 0.3], ['strings', 0.2, 0, 0.6], ['pad', 0.2, 0, 0.5], ['guitar', 0.26, -0.3, 0.2], ['bass', 0.44, 0, 0]], 'music'); // prettier-ignore
  seat(s, [['kick', 0.85, 0, 0.02], ['long', 0.62, -0.15, 0.25], ['rim', 0.45, 0.1, 0.3], ['snare', 0.42, 0, 0.3], ['shaker', 0.32, 0.4, 0.1], ['tom', 0.55, 0, 0.3], ['crash', 0.5, 0.2, 0.4], ['chab', 0.26, 0.45, 0.3], ['ching', 0.26, 0.5, 0.4], ['whoosh', 0.28, 0, 0.4], ['mong', 0.4, 0, 0.5]], 'beat'); // prettier-ignore
  const c = chart('VIm7 | VIm7 | VIm7 | IVM7 | Iadd | V7s | VIm7 | IVM7 | Iadd | V7s | V', 67);
  const tune = line(
    '0 1 71, 1 .5 74, 1.5 1.5 76, 3 .5 74, 3.5 .5 71 | 0 2 67, 2 .5 69, 2.5 .5 71, 3 1 74 | 0 1.5 71, 1.5 .5 69, 2 2 67 | 0 1 69, 1 1 67, 2 2 69 |' +
      '0 1 76, 1 .5 79, 1.5 1.5 81, 3 .5 79, 3.5 .5 76 | 0 2 79, 2 1 76, 3 1 74 | 0 1 74, 1 .5 76, 1.5 1.5 79, 3 1 83 | 0 3 81, 3 1 79 |' +
      '0 1.5 81, 1.5 .5 79, 2 2 78',
    2,
  );
  // the lute alone, half a bar to begin with, then round and round under everything
  const lute = [[0, 76], [0.5, 79], [0.75, 76], [1, 74], [1.5, 71], [1.75, 74], [2, 76], [2.5, 74], [2.75, 71], [3, 69], [3.5, 71], [3.75, 74]]; // prettier-ignore
  for (let bar = 0; bar < 11; bar++) {
    const from = bar ? 0 : 2,
      still = bar === 10;
    if (!still)
      for (const [b, m] of lute)
        if (b >= from) s.note('phin', bar, b, 0.6, m - (bar > 1 ? 12 : 0), (b % 1 ? 0.6 : 0.85) * (bar > 1 ? 0.75 : 1));
    if (bar) comp(s, 'khaen', bar, c, bar, bar < 2 || still ? [[0, 3.9, 0.6]] : [[0, 0.9, 0.7], [1, 0.45, 0.45], [1.5, 1.4, 0.65], [3, 0.9, 0.5]], { lo: 59, hi: 76, one: true }); // prettier-ignore
    if (bar) comp(s, 'pad', bar, c, bar, [[0, 3.9, 0.5]], { lo: 54, hi: 72 });
    if (bar < 2) continue;
    comp(s, 'strings', bar, c, bar, [[0, 3.9, bar < 6 ? 0.45 : 0.75]], { lo: 60, hi: 81 });
    bass(s, 'bass', bar, c, bar, still ? [[0, 3.8, 0, 0.8]] : [[0, 1.4, 0, 0.9], [1.5, 0.5, 0, 0.65], [2, 1.2, '5', 0.75], [3.5, 0.5, 'n', 0.6]], { lo: 31 }); // prettier-ignore
    if (still) continue;
    comp(s, 'guitar', bar, c, bar, [[0, 0.8, 0.6], [0.5, 0.4, 0.4], [1, 0.8, 0.55], [1.75, 0.6, 0.45], [2.5, 0.8, 0.55], [3.25, 0.6, 0.45]], { lo: 52, hi: 71 }); // prettier-ignore
    s.beat('kick', bar, 'x-----x-x---.---', 0.85)
      .beat('rim', bar, '----x-------x---', 0.8)
      .beat('snare', bar, bar < 6 ? '-'.repeat(16) : '----x-------x-.-', 0.6);
    s.beat('long', bar, 'x--.--x---x-----', 0.75).beat('long', bar, '--o-x--o-.--x-oo', 0.6, { edge: 1 });
    s.beat('shaker', bar, 'o.x.o.x.o.x.o.x.', 0.75)
      .beat('chab', bar, '--x---x---x---x-', 0.6)
      .beat('ching', bar, '----x-------x---', 0.6);
  }
  s.play('violin', 0, tune, { v: 0.95 });
  s.play('khlui', 0, tune.filter((n) => n.b >= 24), { v: 0.7, up: 12 }); // prettier-ignore
  s.note('whoosh', 1, 0, 4, 60, 0.7);
  fill(s, 1, { beats: 1, v: 0.75 });
  fill(s, 5, { beats: 1, v: 0.75 });
  fill(s, 10, { beats: 1, v: 0.8 });
  s.note('violin', 11, 0, 3.4, 79, 0.85)
    .note('khlui', 11, 0, 3.4, 91 - 12, 0.6)
    .note('bass', 11, 0, 3.6, 31, 0.9)
    .note('mong', 11, 0, 4, 63, 0.8);
  for (const m of [55, 62, 67, 71, 74]) s.note('guitar', 11, (m - 55) / 50, 3.5, m, 0.75).note('strings', 11, 0, 3, m + 12, 0.55); // prettier-ignore
  [79, 76, 74, 71, 74, 79].forEach((m, i) => s.note('phin', 11, 1 + i / 4, i > 4 ? 2 : 0.4, m, 0.6)); // the lute has the last word
  // the sheet begins in the middle of its first bar
  const skip = s.time(2);
  for (const e of s.events) e.t = Math.max(0, e.t - skip);
  return { song: s, name: 'Lanterns', first: 0.5, lift: 2, last: 11, parts: [2, 6, 10, 11] };
}

// the whole on the desk of the station, without its slow hand on the level: that would iron the opening flat
function play(song) {
  const p = new Player(SR),
    n = SR / 2,
    ch = [0, 1].map(() => new Float32Array(LONG * SR));
  p.desk.set(song);
  p.desk.rest = true;
  song.over = true;
  p.add(song, 0);
  for (let i = 0; i < LONG * 2; i++) p.next(n).forEach((d, c) => ch[c].set(d, i * n));
  return ch;
}
/** as those measure who play it: what is far softer than the rest does not count (EBU R128) */
function loud(ch) {
  const power = [];
  for (let t = 0; t + 0.4 <= END; t += 0.1) power.push(10 ** (loudness(ch.map((d) => d.subarray(Math.round(t * SR), Math.round((t + 0.4) * SR))), SR) / 10)); // prettier-ignore
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length,
    heard = power.filter((x) => x > 1e-7);
  return 10 * Math.log10(mean(heard.filter((x) => x > mean(heard) / 10)));
}
/** so loud, and no peak over `top`: whatever stands out is taken back a little before it comes */
function master(ch, lufs, top) {
  const n = ch[0].length,
    ahead = Math.round(0.004 * SR),
    back = Math.exp(-1 / (0.12 * SR));
  let g = 1,
    out;
  for (let round = 0; round < 8; round++) {
    const want = new Float32Array(n).fill(1);
    for (let i = 0; i < n; i++) {
      const p = Math.max(Math.abs(ch[0][i]), Math.abs(ch[1][i])) * g;
      if (p > top) for (let k = Math.max(0, i - ahead), w = top / p; k <= i; k++) want[k] = Math.min(want[k], w);
    }
    let q = 1,
      sum = 0;
    const ease = new Float32Array(ahead).fill(1),
      held = want.map((w) => (q = Math.min(w, 1 - (1 - q) * back)));
    sum = ahead;
    // the mean of the last milliseconds: no corner in the hand's way
    const hand = held.map((w, i) => {
      sum += w - ease[i % ahead];
      ease[i % ahead] = w;
      return sum / ahead;
    });
    out = ch.map((d) => d.map((x, i) => x * g * hand[i]));
    const now = loud(out);
    if (Math.abs(now - lufs) < 0.03) break;
    g *= 10 ** ((lufs - now) / 20);
  }
  return out;
}
const [which = '1', file = 'clip.wav'] = process.argv.slice(2),
  { song, name, first, lift, last, parts } = (which === '2' ? lanterns : lake)();
song.done(last + 1, 4);
const ch = play(song),
  bar = 240 / song.bpm,
  at = (b) => (b - first) * bar;
// dies away and is nothing at all from END on
const from = at(last) + 0.35 * (END - at(last));
for (const d of ch) for (let i = Math.floor(from * SR); i < d.length; i++) d[i] *= i < END * SR ? Math.cos((Math.PI / 2) * ((i / SR - from) / (END - from))) ** 2 : 0; // prettier-ignore
const out = master(ch, -14, 0.83);
wav(file, out, SR);
const sec = (t) => t.toFixed(2);
console.log(`${name}: ${song.bpm} beats a minute, a beat every ${(60 / song.bpm).toFixed(3)} s; ${loud(out).toFixed(1)} LUFS`);
console.log('  opens up at', sec(at(lift)), ' last chord', sec(at(last)), ' silent from', sec(END));
console.log('  new parts:', parts.map((b) => sec(at(b))).join('  '));
console.log('  first beat of every bar:', Array.from({ length: last + 1 }, (_, b) => at(b)).filter((t) => t >= 0).map(sec).join('  ')); // prettier-ignore
