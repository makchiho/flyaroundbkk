// The ensemble of the temples: everybody plays the same tune at once, each in the way of the own instrument. The gong circle has the bare
// tune, the ranat fills it with even runs in octaves, the low ranat jokes across the beat, the oboe floats over all of it, and the small
// cymbals count: 'ching' weak, 'chap' strong. The octave has seven equal steps. A piece comes three times, each time half as long
// and faster, and on the last time it stops as one.
import { Song } from '../song.js';
import { SCALE, ladder, run, closest } from '../theory.js';
export const slot = 260;
export const names = {
  titles: [['สายน้ำผ่านลาน', 'Water Through the Court'], ['นกเขาคู่', 'Two Doves'], ['แสงเทียนยามค่ำ', 'Candles at Dusk'], ['ลมโชยใบโพธิ์', 'Wind in the Bodhi Leaves'], ['ดอกบัวบาน', 'Lotus Opening'], ['เดินทางไกล', 'The Long Walk'], ['ฝนพรำบนหลังคา', 'Soft Rain on the Roof'], ['ระฆังเช้า', 'Morning Bell']],
  bands: [['วงลานหิน', 'Ensemble of the Stone Court'], ['วงใต้ร่มจามจุรี', 'Under the Rain Tree'], ['วงไม้แข็งบ้านสวน', 'Hard Mallets of the Orchard']],
}; // prettier-ignore
export function compose(seed) {
  const s = new Song({
      seed,
      bpm: 66,
      human: 0.008,
      room: { t60: 2.1, wet: 0.55, dark: 0.35 },
      warm: 1.15,
      duck: 0,
      low: 2,
      mid: -1.5,
      wide: 1.2,
    }),
    { r } = s,
    key = 67 + r.pick([-24 / 7, -12 / 7, 0, 12 / 7]),
    wide = ladder(key, SCALE.thai, 52, 96),
    at = (m) => wide.indexOf(closest(wide, m));
  for (const [k, g, pan, room] of [['ranat', 0.44, -0.3, 0.35], ['thum', 0.34, 0.4, 0.35], ['khong', 0.36, 0.1, 0.4], ['pi', 0.26, 0, 0.5], ['ching', 0.22, 0.25, 0.4], ['chap', 0.2, 0.25, 0.3], ['taphon', 0.42, -0.15, 0.35], ['mong', 0.36, 0.55, 0.5], ['krap', 0.14, -0.5, 0.3]]) s.part(k, { g, pan, room }); // prettier-ignore
  // the bones: two halves of eight tones each, the tone on which every measure comes to rest. The halves end alike.
  const bones = (goals) => {
    let p = at(goals[0]);
    const out = [];
    for (let i = 0; i < 8; i++) {
      const goal = at(goals[1 + (i >> 2)]),
        left = 3 - (i % 4);
      if (left === 0) p = goal;
      else {
        const d = goal - p,
          step = Math.round(d / (left + 1)) || r.pick([-1, 1, 1, -2, 2]);
        p = Math.max(at(key - 9), Math.min(at(key + 15), p + step));
      }
      out.push(wide[p]);
    }
    return out;
  };
  const T = (i) => key + ([0, 1, 2, 4, 5][((i % 5) + 5) % 5] * 12) / 7 + 12 * Math.floor(i / 5),
    first = bones([T(0), T(r.pick([2, 3, 4])), T(r.pick([1, 3]))]),
    second = bones([T(r.pick([3, 4])), T(r.pick([5, 4, 3])), T(0)]),
    halves = [
      [...first.slice(0, 4), ...first.slice(4)],
      [...first.slice(0, 4), ...second.slice(4)],
      [...second.slice(0, 4), ...second.slice(4)],
    ];
  let bar = 0,
    line = key + 12;
  // one half at a density: bars for each tone of the bones
  const half = (tones, per, how) => {
    const n = tones.length * per;
    for (let i = 0; i < n; i++) {
      const b = bar + i,
        whole = (i + 1) % per === 0,
        goal = tones[Math.min(tones.length - 1, Math.floor(i / per))],
        before = tones[Math.max(0, Math.floor(i / per) - 1)],
        // between the resting points of the slow version the tune goes by way of a neighbour
        aim = whole || per < 1 ? goal : wide[Math.max(0, at(goal) + (i % 2 ? 1 : -1) * (1 + (i % 3 ? 0 : 1)))];
      // ranat ek: sixteen to the bar, last one on the first beat of the next bar
      const top = ladder(key, SCALE.thai, 70, 95),
        run16 = run(r, top, line, closest(top, aim + 12), 16);
      run16.forEach((m, k) => s.note('ranat', b, (k + 1) * 0.25, 0.25, m, 0.62 + 0.2 * (k % 4 === 3) + 0.1 * how.v));
      line = run16[15];
      // gongs: the tune itself, on the quarters, the last one with its octave below
      const low = ladder(key, SCALE.thai, 58, 80),
        g = run(r, low, closest(low, before), closest(low, aim), 4),
        skip = r.int(0, 2);
      g.forEach((m, k) => k !== skip && s.note('khong', b, k + 1, 1, m, k === 3 ? 0.85 : 0.6));
      s.note('khong', b, 4, 1, closest(low, aim) - 12, 0.6);
      // the low ranat: late, in pairs, across the beat, and home with the others
      const deep = ladder(key, SCALE.thai, 50, 72),
        h = run(r, deep, closest(deep, before - 12), closest(deep, aim - 12), 8),
        when = r.pick([[0.75, 1.25, 1.5, 2.25, 2.75, 3, 3.5, 4], [0.5, 1, 1.75, 2, 2.75, 3.25, 3.75, 4], [1, 1.5, 1.75, 2.5, 3, 3.25, 3.75, 4]]); // prettier-ignore
      h.forEach((m, k) => s.note('thum', b, when[k], 0.5, m, k === 7 ? 0.85 : 0.65));
      // the oboe: long tones that slide into each other, a turn before each goal
      if (how.pi) {
        const hi = ladder(key, SCALE.thai, 68, 89),
          to = closest(hi, goal + 12),
          near = hi[Math.max(0, hi.indexOf(to) + r.pick([1, -1]))];
        if (whole || per < 1)
          s.note('pi', b, 0.1, 2.3, near, 0.7, { from: r.pick([-1.7, 1.7, 0]) }).note('pi', b, 2.5, 0.5, hi[Math.min(hi.length - 1, hi.indexOf(to) + 1)], 0.65).note('pi', b, 3, 0.45, near, 0.65).note('pi', b, 3.5, 1.5, to, 0.75, { from: 1.7 }); // prettier-ignore
        else s.note('pi', b, 0.6, 3.3, near, 0.62, { from: -1.7 });
      }
      // cymbals: the slower the tune the further apart
      if (per >= 2) s.note(i % 2 ? 'chap' : 'ching', b, 4, 1, 60, 0.8);
      else if (per >= 1) s.note('ching', b, 2, 1, 60, 0.7).note('chap', b, 4, 1, 60, 0.85);
      else
        for (const [q, k] of [
          [1, 'ching'],
          [2, 'chap'],
          [3, 'ching'],
          [4, 'chap'],
        ])
          s.note(k, b, q, 1, 60, k === 'chap' ? 0.8 : 0.65);
      // the drum on its stand goes round in cycles of four bars
      const D = [[[1, 1, 0.5], [2.5, 0, 0.6], [4, 0, 0.8]], [[1.5, 1, 0.5], [2, 1, 0.6], [3, 2, 0.6], [4, 1, 0.7]], [[1, 0, 0.6], [2.5, 1, 0.5], [3, 1, 0.6], [4, 0, 0.8]], [[1, 1, 0.6], [1.5, 2, 0.5], [2, 1, 0.6], [2.5, 0, 0.6], [3, 1, 0.6], [3.5, 0, 0.7], [4, 0, 0.95]]][i % 4]; // prettier-ignore
      for (const [q, tone, v] of D) s.note('taphon', b, q, 0.5, 60, v, { tone });
      if (i % 4 === 3) s.note('mong', b, 4, 2, 60, 0.6);
    }
    bar += n;
  };
  // the ranat alone calls the others in
  s.tempo(0, 60);
  const call = ladder(key, SCALE.thai, 70, 95);
  run(r, call, key + 24, key + 12, 16).forEach((m, k) => s.note('ranat', 0, k * 0.25, 0.25, m, 0.6 + k * 0.015));
  s.note('taphon', 0, 3, 0.5, 60, 0.7, { tone: 1 }).note('taphon', 0, 3.5, 0.5, 60, 0.8, { tone: 0 });
  bar = 1;
  s.tempo(1, r.int(66, 70));
  half(halves[0], 2, { pi: true, v: 0.3 });
  half(halves[2], 2, { pi: true, v: 0.4 });
  s.tempo(bar, r.int(82, 88), 2);
  half(halves[1], 1, { pi: true, v: 0.6 });
  half(halves[2], 1, { pi: false, v: 0.6 });
  half(halves[1], 1, { pi: true, v: 0.7 });
  s.tempo(bar, r.int(112, 120), 3);
  // the fast one: two tones of the bones to a bar
  const pairs = (h) => h.filter((_, i) => i % 2);
  for (const h of [0, 2, 1, 2]) half(pairs(halves[h]), 1, { pi: h !== 0, v: 1 });
  s.tempo(bar, 128, 3);
  for (const h of [1, 2]) half(pairs(halves[h]), 0.999, { pi: true, v: 1 });
  // they lean back together, a last roll on the ground tone
  s.tempo(bar, 52, 1.5);
  run(r, call, line, key + 12, 8).forEach((m, k) => s.note('ranat', bar, (k + 1) * 0.5, 0.5, m, 0.7));
  s.note('khong', bar, 2, 1, key + 12 / 7, 0.7)
    .note('khong', bar, 4, 4, key, 0.9)
    .note('khong', bar, 4, 4, key - 12, 0.8);
  s.note('pi', bar, 0.2, 3.6, key + 12 + 24 / 7, 0.7, { from: 1.7 }).note('pi', bar, 4, 4, key + 12, 0.75, { from: 1.7 });
  for (let k = 0; k < 20; k++) s.note('ranat', bar + 1, k * 0.1 + 0.02 * k ** 0.5, 0.1, key + 12, 0.75 - k * 0.028);
  s.note('ching', bar, 4, 2, 60, 0.7).note('mong', bar, 4, 3, 60, 0.8).note('taphon', bar, 4, 1, 60, 0.9, { tone: 0 });
  return s.done(bar + 2, 2.5);
}
