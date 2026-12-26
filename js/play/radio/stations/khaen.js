// One khaen behind a curtain, and nobody else: sixteen bamboo pipes, a ground note held shut with wax, one long breath that goes in and
// out. Four pieces in turn: the wind on the field, the ride home, a train that is late, the rain that has not come. Then people clap, for
// a long time, and somebody says a word. Not more than one.
import { Song } from '../song.js';
import { SCALE, chart, tune, ladder, run, closest } from '../theory.js';
export const slot = 176;
export const names = { titles: [['ลมพัดทุ่ง', 'Wind on the Field']], bands: [['คนเป่าหลังม่าน', 'The one behind the curtain']] };
const PIECES = [
  [field, ['ลมพัดทุ่ง จบแล้ว', 'Wind on the Field, Finished']],
  [ride, ['คนมาส่ง', 'The One Who Drove Me Home']],
  [train, ['รถไฟช้าหนึ่งสถานี', 'One Station Late']],
  [rain, ['ฝนอยู่บ้านโน้น', 'It Is Raining at the Neighbours’']],
];
export function compose(seed, n = seed) {
  const [play, title] = PIECES[((n % 4) + 4) % 4],
    s = new Song({
      seed,
      bpm: 90,
      human: 0.006,
      room: { t60: 2.1, wet: 0.55, dark: 0.4 },
      warm: 1.3,
      low: 2.5,
      mid: -1,
      high: -2.5,
      top: 12000,
      wide: 1.8,
      trim: 0.74,
    });
  s.title = title;
  s.part('khaen', { g: 0.5, pan: 0, room: 0.6 }).part('air', { g: 0.4, room: 0.6 }).part('thud', { g: 0.16, room: 0.3 });
  play(s, s.r);
  // a little slower or quicker, so that there is time to clap
  return s.stretch(Math.max(0.92, Math.min(1.09, (slot - s.r.to(12, 16)) / s.sec)));
}
// a hall that waits a moment, and then does not stop; and one word
export function talk(r, song, long) {
  const s = new Song({ seed: r.int(1, 1e6), bpm: 60 }),
    left = long - song.sec;
  s.over = true;
  s.part('air', { g: 0.5, room: 0.5 }).part('talk', { g: 0.45, room: 0.3, bus: 'voice' });
  const at = 1.1;
  for (let t = at, k = 0; t < left - 3.2; t += 1.7, k++) s.events.push({ inst: 'air', t, d: 4, m: 60, v: 1, name: 'applause', k: k % 3, g: 0.75 * Math.min(1, (k + 1) / 2) * Math.min(1, (left - 2 - t) / 5), pan: [0, -0.5, 0.5][k % 3] }); // prettier-ignore
  s.events.push({
    inst: 'talk',
    t: left - 1.9,
    d: 0.42,
    m: 0,
    v: 1,
    notes: [],
    who: 'man',
    base: 132,
    mood: 0.1,
    soft: 0.6,
    k: 3,
  });
  s.done(1, 0);
  s.sec = left + 1;
  return { at: song.sec, song: s };
}
/** eighths in one breath: every fourth of them is where the breath turns. wax: the pipes that are held shut */
function blow(s, bar, line, step, wax, { v = 0.8, accent = [1, 0.62, 0.8, 0.62] } = {}) {
  line.forEach((m, i) => {
    if (m === null) return;
    s.note('khaen', bar, i * step, step * (i % 4 === 3 ? 0.82 : 0.97), m, v * accent[i % accent.length], { also: wax.filter((w) => Math.abs(w - m) > 0.5).map((w) => w - m), from: i % 8 ? 0 : -0.5 }); // prettier-ignore
  });
}
const chord = (s, bar, beat, d, notes, v, from = 0) => s.note('khaen', bar, beat, d, notes[0], v, { also: notes.slice(1).map((m) => m - notes[0]), from }); // prettier-ignore
// a tune with the ground note going through under it, and the octave above on the long notes
function sing(s, bar, t, wax, { v = 0.85, up = 0 } = {}) {
  for (const n of t) s.note('khaen', bar, n.b, n.d * 0.97, n.m + up, v * (n.b % 1 ? 0.75 : 1), { also: [...wax.map((w) => w - n.m - up), ...(n.d >= 1 ? [12] : [])], from: n.d >= 1 ? -0.7 : 0 }); // prettier-ignore
}
// between the notes of a tune the hands go on: the ground and its fifth, short
function pulse(s, bar, bars, key, step, v) {
  for (let b = 0; b < bars; b++)
    for (let i = 0; i < 4 / step; i++) chord(s, bar + b, i * step, step * 0.6, [key, key + 7, key + 12], v * (i % 2 ? 0.55 : 1));
}
const EIGHTHS = [
  [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 1]],
  [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]],
  [[0, 1], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
], // prettier-ignore
  TAIL = [[[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.9]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1.9]]]; // prettier-ignore

function field(s, r) {
  const key = 57, // in A: so is the wind there
    wax = [key, key + 7],
    c = chart('Im | Im | bVII | Im', key),
    L = ladder(key, SCALE.lai, key, key + 24),
    a = tune(r, { chords: c, form: 'abac', scale: SCALE.lai, key, lo: key + 5, hi: key + 19, cells: EIGHTHS, tail: TAIL }),
    b = tune(r, { chords: c, form: 'DeDc', scale: SCALE.lai, key, lo: key + 10, hi: key + 24, cells: EIGHTHS, tail: TAIL });
  // freely: in, out, in, out, and the wind goes over
  s.tempo(0, 62);
  chord(s, 0, 0, 2.6, [key, key + 7, key + 12], 0.55, -1);
  chord(s, 0, 2.7, 1.3, [key - 2, key + 5, key + 10], 0.45);
  chord(s, 1, 0, 3, [key, key + 7, key + 12, key + 15], 0.65);
  run(r, L, key + 12, key + 19, 8).forEach((m, i) => s.note('khaen', 1, 3 + i / 8, 0.12, m, 0.6, { also: [key - m] }));
  chord(s, 2, 0, 3.4, [key + 19, key + 12, key + 7, key], 0.75, -0.6);
  run(r, L, key + 19, key + 7, 8).forEach((m, i) => s.note('khaen', 2, 3.4 + i / 13, 0.1, m, 0.55, { also: [key - m] }));
  chord(s, 3, 0.2, 3.7, [key + 7, key, key + 12], 0.6);
  let bar = 4;
  s.tempo(4, 90);
  const under = (n, v = 0.3) => pulse(s, bar, n, key, 0.5, v),
    part = (t, up = 0, v = 0.85) => (under(8), sing(s, bar, t, wax, { up, v }), (bar += 8)),
    gust = (n, step = 0.25, v = 0.75) => {
      // sixteenths that run up the field and lie down again
      let from = key + 12;
      for (let k = 0; k < n; k++, bar++) {
        const goal = closest(L, key + [19, 12, 22, 12][k % 4]);
        blow(s, bar, run(r, L, from, goal, 4 / step), step, [key], { v: v * (0.85 + 0.15 * Math.sin((Math.PI * k) / n)) });
        from = goal;
      }
    };
  part(a);
  part(a);
  part(b);
  gust(8);
  part(a, 0, 0.7);
  gust(4);
  part(b, 0, 0.95);
  // high, and hold: this is what was missing
  s.tempo(bar, 54, 1);
  chord(s, bar, 0, 0.9, [key + 15, key + 7, key], 0.8);
  chord(s, bar, 1, 0.9, [key + 17, key + 10, key], 0.8);
  chord(s, bar, 2, 5.5, [key + 24, key + 19, key + 12, key], 0.9, -0.4);
  chord(s, bar + 2, 0, 1, [key + 19, key + 12, key], 0.6);
  chord(s, bar + 2, 1, 1, [key + 15, key + 7, key], 0.5);
  chord(s, bar + 2, 2, 4.4, [key + 12, key + 7, key], 0.45);
  return s.done(bar + 3, 3);
}
function ride(s, r) {
  const key = 55, // the bright mode, on G
    wax = [key, key + 7],
    c = chart('I | I | IV | I', key),
    d = chart('VIm | IV | V | I', key),
    how = { scale: SCALE.five, key, cells: EIGHTHS, tail: TAIL },
    a = tune(r, { ...how, chords: c, form: 'abac', lo: key + 5, hi: key + 19 }),
    b = tune(r, { ...how, chords: d, form: 'dedf', lo: key + 9, hi: key + 24 });
  s.tempo(0, 96);
  // a small engine starts, and settles
  for (let i = 0; i < 16; i++) chord(s, i >> 2, i % 4, 0.35, [key, key + 7, key + 12], 0.3 + 0.03 * i);
  for (let i = 0; i < 8; i++) chord(s, 2 + (i >> 2), (i % 4) + 0.5, 0.3, [key, key + 7], 0.35);
  let bar = 4;
  const part = (t, { up = 0, v = 0.85, hum = 0.32 } = {}) => {
    pulse(s, bar, 8, key, 0.5, hum);
    for (let k = 0; k < 8; k++) s.note('thud', bar + k, 0, 0.3, 60, 0.7).note('thud', bar + k, 2, 0.3, 60, 0.5); // his foot
    sing(s, bar, t, wax, { up, v });
    bar += 8;
  };
  part(a);
  part(a, { v: 0.9 });
  part(b);
  part(a);
  // a traffic light: it hums along, and thinks
  pulse(s, bar, 4, key, 1, 0.3);
  chord(s, bar, 0, 3.6, [key + 16, key + 12, key + 7], 0.5);
  chord(s, bar + 1, 0, 3.6, [key + 14, key + 9, key + 5], 0.5);
  chord(s, bar + 2, 0, 3.6, [key + 12, key + 9, key + 4], 0.5);
  chord(s, bar + 3, 0, 3.2, [key + 14, key + 7, key + 2], 0.55);
  bar += 4;
  part(b, { v: 0.95 });
  part(a, { v: 0.9 });
  // the light is on
  s.tempo(bar, 60, 2);
  for (const [q, m, d] of [[0, 16, 1], [1, 14, 1], [2, 12, 1], [3, 9, 1], [4, 7, 1.5], [5.5, 9, 0.5], [6, 12, 6]]) chord(s, bar, q, d * 0.97, [key + m, key + (m > 7 ? 7 : 0), key], 0.75 - 0.04 * q, q === 6 ? -0.5 : 0); // prettier-ignore
  return s.done(bar + 3, 2.6);
}
function train(s, r) {
  const key = 57,
    c = chart('Im | Im | bIII | Im', key),
    L = ladder(key, SCALE.lai, key, key + 22),
    puff = [1, 0.45, 0.7, 0.45],
    whistle = (bar, beat, v = 0.9) => chord(s, bar, beat, 1.1, [key + 22, key + 19], v, -1.2) && chord(s, bar, beat + 1.3, 2, [key + 22, key + 19], v, -0.8); // prettier-ignore
  // it stands, breathes, and pulls
  s.tempo(0, 50);
  whistle(0, 0.5);
  let bar = 1;
  s.tempo(1, 58);
  s.tempo(2, 138, 14);
  for (let k = 0; k < 15; k++, bar++)
    for (let i = 0; i < 8; i++) {
      const v = 0.75 * puff[i % 4] * (0.75 + k * 0.018);
      chord(
        s,
        bar,
        i / 2,
        0.5 * (i % 4 === 0 ? 0.7 : 0.45),
        i % 8 === 4 ? [key - 2, key + 5, key + 10] : [key, key + 7, key + 12],
        v,
      );
    }
  // over the points and out: the wheels in sixteenths, a tune in the window
  const wheels = (n, v) => {
      for (let b = 0; b < n; b++)
        for (let i = 0; i < 8; i++)
          chord(s, bar + b, i / 2, i % 4 === 3 ? 0.16 : 0.24, [key, key + (i % 4 === 2 ? 5 : 7)], v * puff[i % 4]);
    },
    t = [0, 1].map((q) => tune(r, { chords: c, form: q ? 'DeDf' : 'abac', scale: SCALE.lai, key, lo: key + (q ? 10 : 5), hi: key + (q ? 22 : 19), cells: EIGHTHS, tail: TAIL })), // prettier-ignore
    go = (q, v) => (wheels(8, 0.5), sing(s, bar, t[q], [key], { v }), (bar += 8)),
    rush = (n) => {
      let from = key + 12;
      for (let k = 0; k < n; k++, bar++) {
        const goal = closest(L, key + r.pick([12, 15, 19, 7]));
        blow(s, bar, run(r, L, from, goal, 16), 0.25, [key], { v: 0.78, accent: [1, 0.55, 0.8, 0.55] });
        from = goal;
      }
    };
  go(0, 0.85);
  go(1, 0.9);
  whistle(bar, 0);
  wheels(1, 0.4);
  bar++;
  rush(8);
  go(0, 0.85);
  rush(4);
  go(1, 0.95);
  whistle(bar, 0);
  wheels(1, 0.4);
  bar++;
  // the brakes; it stands; it lets off steam. One station late
  s.tempo(bar, 46, 9);
  for (let k = 0; k < 9; k++, bar++)
    for (let i = 0; i < 8; i++) chord(s, bar, i / 2, i % 4 === 0 ? 0.36 : 0.22, [key, key + 7, key + 12], 0.6 * puff[i % 4] * (1 - k * 0.055)); // prettier-ignore
  chord(s, bar, 0, 3.5, [key - 2, key, key + 5, key + 7], 0.5);
  chord(s, bar + 1, 0, 3, [key, key + 7, key + 12], 0.35);
  return s.done(bar + 2, 1.5);
}
function rain(s, r) {
  const key = 62, // D, the small mode, over a low A
    wax = [key - 5, key],
    L = ladder(key, SCALE.lai, key - 5, key + 15);
  s.tempo(0, 58);
  // long looks at the sky, each with its own few notes; nothing is counted
  let bar = 0,
    from = key;
  const looks = [[0, 0.5], [7, 0.6], [3, 0.55], [12, 0.75], [10, 0.7], [5, 0.6], [12, 0.8], [15, 0.85], [7, 0.65], [10, 0.7], [5, 0.6], [12, 0.7], [3, 0.55], [0, 0.6], [7, 0.5], [0, 0.45]]; // prettier-ignore
  looks.forEach(([up, v], i) => {
    const goal = closest(L, key + up),
      n = r.pick([4, 8, 8]),
      sec = 0.25 + (n === 4 ? 0.06 : 0);
    run(r, L, from, goal, n).forEach((m, j) => s.note('khaen', bar, j * sec, j === n - 1 ? 0.2 : sec * 0.95, m, v * (0.7 + 0.3 * (j / n)), { also: [wax[0] - m], from: j ? 0 : -0.6 })); // prettier-ignore
    const at = n * sec;
    chord(s, bar, at, 5.6 - at, [goal, ...wax.filter((w) => Math.abs(w - goal) > 0.5), goal + (up < 8 ? 12 : -12)], v, -0.35);
    // the breath runs out and comes back on the same chord
    if (i % 3 !== 1) chord(s, bar, 5.8, 1.9, [goal, ...wax.filter((w) => Math.abs(w - goal) > 0.5)], v * 0.6);
    // far away it already falls: quick soft notes on one pipe
    if (i % 3 === 1) for (let k = 0; k < 12; k++) s.note('khaen', bar, 5.9 + k * 0.16, 0.09, goal, v * (0.3 + 0.35 * Math.sin((Math.PI * k) / 11))); // prettier-ignore
    from = goal;
    bar += 2 + 0.75 * (i % 3 === 1);
  });
  // and one drop: a single short high note
  s.note('khaen', bar, 0.5, 0.12, key + 24, 0.5);
  return s.done(bar + 1, 2);
}
