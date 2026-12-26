// The truck that never stops: lam sing from the wall of loudspeakers behind a lorry that rolls through the village. One tempo all night;
// where one piece ends the next has already begun, so the beat goes through from slot to slot. One woman sings into her mother's
// microphone, lute and mouth organ take turns, the drummer never rests, and everybody who walks along shouts when it is time to shout.
import { Song } from '../song.js';
import { SCALE, chart, tune, ladder, gaps, run, closest } from '../theory.js';
import { bass, fill, answer } from '../hands.js';
import { bed } from '../air.js';
const BPM = 135,
  BARS = 126;
export const slot = (BARS * 4 * 60) / BPM; // 224 seconds, and not one of them empty
export const names = {
  titles: [['รถแห่ผ่านหน้าวัด', 'Past the Temple Gate'], ['รถแห่เลี้ยวตลาด', 'Round the Market Corner'], ['ยายก็ลุก', 'Even Grandmother Got Up'], ['สะพานไม้ไหวไหม', 'Will the Wooden Bridge Hold?'], ['ไมค์ของแม่', 'My Mother’s Microphone'], ['ฝุ่นตลบหลังรถ', 'Dust Behind the Truck'], ['ตีสองยังบ่เลิก', 'Two in the Morning, Still Here'], ['แดดออกแล้วเด้อ', 'The Sun Is Up, You Know'], ['หมาก็เต้น', 'The Dog Is Dancing'], ['อีกเพลงเดียว', 'Just One More'], ['อีกเพลงเดียว (รอบที่สาม)', 'Just One More (Third Time)']],
  bands: [['รถแห่แม่เอื้อย', 'Big Sister’s Truck'], ['คณะลำโพงสิบสองใบ', 'The Twelve Loudspeakers']],
}; // prettier-ignore
export const talk = () => null;
export function compose(seed, n = seed) {
  const s = new Song({ seed, bpm: BPM, human: 0.005, room: { t60: 0.8, wet: 0.3, dark: 0.4 }, echo: { sec: 60 / BPM / 2, back: 0.3, wet: 0.4, dark: 0.45 }, warm: 1.9, low: 2.5, mid: -2.5, high: 2.5, wide: 1.7, pump: 0.12, duck: 0.22, trim: 0.97 }), // prettier-ignore
    { r } = s,
    // every piece a step further, and after a while back again
    key = 57 + [0, 3, -2, 1, 5, 2][((n % 6) + 6) % 6] - 2,
    c = chart(r.pick(['Im | Im | bIII | Im', 'Im | bVII | Im | Im', 'Im | Im | bVII | Im', 'Im | bIII | bVII | Im']), key),
    low = ladder(key, SCALE.lai, key - 1, key + 15),
    high = ladder(key, SCALE.lai, 60, 84),
    vocal = [
      [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
      [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.75], [2.75, 0.25], [3, 0.5], [3.5, 0.5]],
      [[0, 0.5], [0.5, 0.25], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]],
    ], // prettier-ignore
    tail = [[[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.7]], [[0, 0.75], [0.75, 0.25], [1, 1.9]]], // prettier-ignore
    lute = [
      [[0, 0.5], [0.5, 0.25], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 0.25], [2.25, 0.25], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
      [[0, 0.25], [0.25, 0.25], [0.5, 0.5], [1, 0.25], [1.25, 0.25], [1.5, 0.5], [2, 0.5], [2.5, 0.25], [2.75, 0.25], [3, 1]],
      [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.25], [1.75, 0.25], [2, 0.5], [2.5, 0.5], [3, 0.25], [3.25, 0.25], [3.5, 0.5]],
    ], // prettier-ignore
    own = { chords: c, scale: SCALE.lai, key },
    riff = tune(r, { ...own, form: 'aaab', lo: 62, hi: 79, cells: lute, span: 1 }),
    hook = tune(r, { ...own, form: 'aaab', lo: 64, hi: 81, cells: lute, span: 1 }),
    verses = ['abac', 'abaC', 'DbDc'].map((form) => tune(r, { ...own, form, lo: 60, hi: 77, cells: vocal, tail }));
  s.along = { woman: 'violin' };
  /* prettier-ignore */
  for (const [k, g, pan, room, echo] of [['phin', 0.42, 0.45, 0.2, 0.2], ['khaen', 0.3, -0.5, 0.2, 0], ['violin', 0.16, -0.2, 0.4, 0.1], ['cut', 0.2, -0.6, 0.15, 0], ['air', 0.3, 0, 0.3, 0.1]]) s.part(k, { g, pan, room, echo });
  s.part('bass', { g: 0.62, room: 0, bus: 'beat' }).part('woman', { g: 0.6, room: 0.25, echo: 0.3, bus: 'voice' }).part('choir', { g: 0.4, room: 0.4, bus: 'voice' }).part('talk', { g: 0.4, room: 0.15, echo: 0.35, bus: 'voice' }); // prettier-ignore
  /* prettier-ignore */
  for (const [k, g, pan] of [['kick', 0.82, 0], ['snare', 0.42, 0.05], ['hat', 0.17, 0.35], ['open', 0.16, 0.35], ['crash', 0.22, -0.4], ['tom', 0.42, 0.1], ['cowbell', 0.16, -0.5], ['timbale', 0.24, -0.4], ['clap', 0.3, 0], ['ching', 0.12, 0.55], ['long', 0.34, 0.2], ['chab', 0.12, 0.5]]) s.part(k, { g, pan, room: 0.12, bus: 'beat' });
  // the village walks along on both sides
  bed(s, 'crowd.night', 0, slot, { g: 0.2 });
  const sec = (b, q = 0) => ((b * 4 + q) * 60) / BPM,
    people = (b, q, name = 'crowd.cheer', g = 0.6) => s.events.push({ inst: 'air', t: sec(b, q), d: 3, m: 60, v: 1, name, k: r.int(0, 2), g, pan: r.to(-0.7, 0.7) }), // prettier-ignore
    hey = (b, q) => s.sing('choir', b, [{ b: q, d: 0.42, m: key + 7, v: 1, line: 0, last: true }], { words: ['e'] }), // prettier-ignore
    shout = (b, d) => s.events.push({ inst: 'talk', t: sec(b), d, m: 0, v: 1, notes: [], who: 'woman', mood: 1, pace: 1.12, k: r.int(1, 1e6) }); // prettier-ignore
  // ---- the machine ----
  const groove = (b, k, { kit = 'full', low: down = true } = {}) => {
    s.beat('kick', b, 'x---x---x---x-o-', 0.92);
    if (kit !== 'walk') {
      s.beat('snare', b, k % 4 === 3 ? '----x--.----x.oo' : '----x--.-.--x---', 0.85);
      s.beat('hat', b, 'x.o.x.o.x.o.x.o.', 0.7).beat('open', b, '--o---o---o---o-', 0.65);
    }
    if (kit !== 'thin') s.beat('cowbell', b, 'x-x-x-xxx-x-x-xx', 0.5).beat('ching', b, '--x---x---x---x-', 0.6);
    // the long drums of the people who walk in front
    if (kit === 'walk') s.beat('long', b, 'x--x--x-x-x-x---', 0.8, { edge: 0 }).beat('long', b, '--x--x-----x--xx', 0.6, { edge: 1 }).beat('chab', b, '--x---x---x---x-', 0.7).beat('clap', b, '----x-------x---', 0.7); // prettier-ignore
    if (down) bass(s, 'bass', b, c, k % 4, [[0, 0.45, 0, 0.95], [0.5, 0.45, 12, 0.7], [1, 0.45, 0], [1.5, 0.45, 12, 0.7], [2, 0.45, 0, 0.9], [2.5, 0.45, 7, 0.7], [3, 0.45, 10, 0.75], [3.5, 0.45, 12, 0.7]]); // prettier-ignore
  };
  let bar = 0,
    mouth = key;
  const blow = (b, bars, v, step = 0.5) => {
      for (let k = 0; k < bars; k++) {
        const goal = closest(low, key + r.pick([0, 0, 7, 12, 3]));
        run(r, low, mouth, goal, 4 / step).forEach((m, i) => s.note('khaen', b + k, i * step, step * (i % 4 === 3 ? 0.8 : 0.96), m, v * (i % 2 ? 0.72 : 1), { also: [key + 12 - m, ...(m > key + 6 ? [key - m] : [])] })); // prettier-ignore
        mouth = goal;
      }
    },
    drive = (len, how) => Array.from({ length: len }, (_, k) => groove(bar + k, k, how)),
    out = (len, beats = r.pick([1, 2, 2])) => ((bar += len), bar < BARS && fill(s, bar - 1, { beats, snare: r.pick(['snare', 'timbale']) })), // prettier-ignore
    riffs = (len, t = riff) => {
      drive(len);
      for (let k = 0; k < len; k += 4) s.play('phin', bar + k, t, { v: 0.95 });
      blow(bar, len, 0.5);
      hey(bar + len - 1, 1), hey(bar + len - 1, 3); // prettier-ignore
      out(len);
    },
    verse = (i) => {
      drive(8, { kit: 'thin' });
      s.sing('woman', bar, verses[i], { turn: 0.5 });
      blow(bar, 8, 0.34);
      answer(s, 'phin', bar, gaps(verses[i], 32, 1.4), c, high, { v: 0.8, chance: 0.9 });
      for (const k of [3, 7]) if (r.is(0.7)) hey(bar + k, 3.5);
      out(8);
    },
    solo = (inst, len) => {
      drive(len);
      if (inst !== 'khaen')
        for (let k = 0; k < len; k += 8) {
          const t = tune(r, { ...own, form: k ? 'dede' : 'aBac', lo: 64, hi: 86, cells: lute, wide: 1.25 });
          for (const q of t)
            if (q.d >= 0.5 && r.is(0.35)) s.note('phin', bar + k, q.b - 0.09, 0.09, closest(high, q.m + 2.5), 0.6); // struck and pulled off
          s.play('phin', bar + k, t);
        }
      blow(bar, len, inst === 'phin' ? 0.36 : 0.95, inst === 'phin' ? 0.5 : 0.25);
      people(bar, 0, 'crowd.cheer', 0.5);
      out(len);
    },
    // the band drops out: drums, feet and voices. She calls, they answer
    street = () => {
      drive(8, { kit: 'walk', low: false });
      const call = verses[0].filter((q) => q.b < 8);
      for (const k of [0, 4]) {
        s.sing('woman', bar + k, call.filter((q) => q.b < 7), { up: k ? 3 : 0, turn: 0.6 }); // prettier-ignore
        s.sing('choir', bar + k + 2, call.filter((q) => q.b < 7), { up: k ? 3 : 0, words: ['o', 'a', 'o', 'e'] }); // prettier-ignore
      }
      people(bar + 7, 2, 'crowd.cheer', 0.7);
      out(8, 4);
    };
  s.note('crash', 0, 0, 3, 60, 0.8);
  people(0, 1);
  riffs(8);
  shout(4, 3.2); // over the lute, to those who are just coming out of their houses
  verse(0);
  riffs(4);
  verse(1);
  solo('khaen', 8);
  street();
  verse(0);
  riffs(4, hook);
  solo('phin', 16);
  verse(2);
  street();
  riffs(8, hook);
  shout(bar - 5, 3.6);
  solo('both', 8);
  verse(1);
  riffs(8);
  // six bars that lead over: the bass holds, the drums climb, and the next piece falls into them
  for (let k = 0; k < 6; k++) {
    s.beat('kick', bar + k, k < 4 ? 'x---x---x---x---' : 'x-x-x-x-xxxxxxxx', 0.6 + 0.06 * k);
    s.beat('snare', bar + k, k < 2 ? 'x---x---x---x---' : k < 4 ? 'x-x-x-x-x-x-x-x-' : 'xxxxxxxxxxxxxxxx', 0.35 + 0.09 * k);
    s.beat('clap', bar + k, '----x-------x---', 0.8);
    for (let i = 0; i < 8; i++) s.note('bass', bar + k, i / 2, 0.42, key - 24 + 12 - (key > 60 ? 12 : 0), 0.6 + 0.03 * k);
    for (let i = 0; i < 16; i++) s.note('khaen', bar + k, i / 4, 0.2, key + (k > 3 ? 12 : 0), 0.4 + 0.08 * k, { also: [7, 12] });
  }
  hey(bar + 5, 0), hey(bar + 5, 1), hey(bar + 5, 2), hey(bar + 5, 3); // prettier-ignore
  people(bar + 4, 0, 'crowd.cheer', 0.8);
  bar += 6;
  if (bar !== BARS) throw Error(`the truck has ${bar} bars instead of ${BARS}`);
  s.done(BARS, 0);
  s.sec = slot;
  return s;
}
