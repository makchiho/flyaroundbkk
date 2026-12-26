// The tape from the forest. Somebody sat under a tree before it was light and let a cassette run: a pair of gibbons sing at dawn, she
// begins and he answers. Under it lies music that waits for them: it takes its notes from theirs, and is still while they sing. Four
// sides in turn: the pair at dawn, the stream after rain, three at night, noon in the tops of the trees.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, voice, closest } from '../theory.js';
import { bed } from '../air.js';
export const slot = 168;
export const names = { titles: [['เทปจากเขาใหญ่', 'The Forest Tape']], bands: [['เทปคาสเซ็ต ปี 2541', 'A cassette, 1998']] };
export const talk = () => null; // whoever holds the microphone keeps quiet
const SIDES = [dawn, stream, night, noon];
const TITLES = [
  ['แม่ทองคำเริ่ม แล้วอีกตัวก็ตอบ', 'She Begins, He Answers'],
  ['ลำธารหลังฝน', 'The Stream After Rain'],
  ['ตีสามในป่า', 'Three in the Morning'],
  ['เที่ยงวันบนยอดไม้', 'Noon in the Treetops'],
];
export function compose(seed, n = seed) {
  const k = ((n % 4) + 4) % 4,
    s = new Song({
      seed,
      bpm: 60,
      human: 0.02,
      room: { t60: 3.4, wet: 0.6, dark: 0.5 },
      echo: { sec: 0.93, back: 0.3, wet: 0.45, dark: 0.55 },
      warm: 1.6,
      top: 11000,
      wow: 0.35,
      low: 2,
      mid: -1.5,
      high: 1,
      wide: 1.5,
      duck: 0,
      trim: 0.95,
    });
  s.title = TITLES[k];
  /* prettier-ignore */
  for (const [p, g, pan, room, echo] of [['gibbon', 0.34, 0, 0.7, 0.5], ['air', 0.3, 0, 0.35, 0.15], ['pad', 0.42, 0, 0.4, 0], ['khlui', 0.24, 0.25, 0.7, 0.35], ['khim', 0.26, -0.3, 0.5, 0.35], ['thum', 0.36, -0.2, 0.45, 0.3], ['bell', 0.12, 0.4, 0.7, 0.4], ['sub', 0.34, 0, 0, 0], ['strings', 0.16, 0, 0.6, 0]]) s.part(p, { g, pan, room, echo });
  s.part('thud', { g: 0.3 }).part('crackle', { g: 0.02, pan: 0 });
  // the key goes down, and comes up again
  s.events.push({ inst: 'thud', t: 0.3, d: 0.3, m: 60, v: 0.8 }, { inst: 'thud', t: slot - 1, d: 0.3, m: 60, v: 0.7 });
  for (let t = 0.4; t < slot - 1; t += 3.9) s.note('crackle', 0, t, 4, 60, 0.6);
  SIDES[k](s, s.r);
  s.done(1, 0);
  s.sec = slot;
  return s;
}
const once = (s, t, name, { g = 1, pan = 0, k = s.r.int(0, 2), d = 7 } = {}) => s.events.push({ inst: 'air', t, d, m: 60, v: 1, name, k, g, pan }); // prettier-ignore
// a chord that rises and sinks like breath
function swell(s, t, d, tones, v = 0.6) {
  const n = Math.max(1, Math.round(d / 5)),
    L = d / n;
  for (let i = 0; i < n; i++) {
    const loud = n > 2 ? v * (0.4 + 0.6 * Math.sin((Math.PI * (i + 0.5)) / n)) : v;
    tones.forEach((m) => s.note('pad', 0, t + i * L, L, m, loud, { a: Math.min(1.6, L * 0.4) }));
  }
}

// ---- the pair ----
// her call: long notes that rise, each a little sooner after the last and a little higher, then she lets herself fall. m: her low note
function she(s, t, m, { v = 1, pan = -0.35, size = 1 } = {}) {
  const at = t,
    put = (d, up, kind, loud) => (s.events.push({ inst: 'gibbon', t, d, m: m + up, v: loud * v, kind, pan }), (t += d + 0.11 + 0.05 * s.r())); // prettier-ignore
  for (let i = 0; i < 3 * size; i++) put(0.34, 0, 'oo', 0.4 + 0.1 * i);
  for (let i = 0; i < 4 * size; i++) put(1.55 - 0.08 * i, i * 0.6, 'wa', 0.6 + 0.07 * i);
  const n = Math.round(9 * size);
  for (let i = 0; i < n; i++) put(1.35 - 0.95 * (i / n), 2.5 + 2.4 * Math.sin((Math.PI * (i + 1)) / (n + 1)), 'whoop', 0.8 + 0.2 * Math.sin((Math.PI * i) / n)); // prettier-ignore
  for (let i = 0; i < 3; i++) put(1.1 + 0.25 * i, 2 - 1.4 * i, 'sigh', 0.7 - 0.17 * i);
  return t - at;
}
// his: soft hoots that turn into quick trembling leaps
function he(s, t, m, { v = 1, pan = 0.4, turns = 4 } = {}) {
  const at = t,
    put = (d, up, kind, loud, rest = 0.12) => (s.events.push({ inst: 'gibbon', t, d, m: m + up, v: loud * v, kind, pan }), (t += d + rest)); // prettier-ignore
  put(0.28, 0, 'oo', 0.5);
  put(0.3, 0.6, 'oo', 0.55, 0.3);
  for (let i = 0; i < turns; i++) {
    put(0.62 + 0.1 * s.r(), 0.8 * i, 'he', 0.75 + 0.06 * i, 0.16);
    if (i % 2) put(0.26, 0.5, 'oo', 0.5, 0.35);
  }
  put(0.9, 1, 'sigh', 0.55);
  return t - at;
}
function dawn(s, r) {
  const m = 72 + r.int(-1, 2), // about 520 Hz
    key = m - 24, // the music stands on her low note
    L = ladder(key, SCALE.five, 60, 84);
  bed(s, 'cricket', 0, 60, { g: 0.13, rise: (q) => 1 - q });
  bed(s, 'water.stream', 0, slot, { g: 0.12 });
  bed(s, 'cicada.forest', 60, slot, { g: 0.12, rise: (q) => q });
  bed(s, 'wind.leaves', 0, slot, { g: 0.16 });
  swell(s, 2, 14, [key, key + 7, key + 14], 0.45);
  let t = 11;
  t += she(s, t, m);
  t += 1.2 + he(s, t + 1.2, m + 2);
  // the flute has listened, and says the end of it again
  const say = (at, idea, inst = 'khlui') => idea.forEach(([b, d, k]) => s.note(inst, 0, at + b, d, closest(L, m + k), 0.75, inst === 'khlui' ? { from: -0.8 } : {})); // prettier-ignore
  swell(s, t, 24, [key, key + 7, key + 12, key + 16], 0.6);
  s.note('sub', 0, t, 6, key - 12, 0.6);
  say(t + 1.5, [[0, 0.8, 0], [0.8, 0.8, 4], [1.6, 2.6, 7], [5, 0.8, 9], [5.8, 0.8, 7], [6.6, 3, 4]]); // prettier-ignore
  t += 13;
  const second = t;
  t += she(s, t, m + 0.5, { v: 0.95 });
  he(s, second + 12, m + 2, { v: 0.6, turns: 2 });
  t += 0.8 + he(s, t + 0.8, m + 2, { turns: 5 });
  // now the whole valley: strings, dulcimer, and the family on the next hill
  const c = chart('Iadd | IVadd | VIm7 | IVadd', key);
  let hand = null;
  const room = slot - 6 - t,
    bars = Math.max(3, Math.floor(room / 4));
  for (let b = 0; b < bars; b++) {
    const q = over(c, b * 4);
    hand = voice(q.tones, hand, 57, 76);
    hand.forEach((x) => s.note('strings', 0, t + b * 4, 4.2, x, 0.25 + 0.45 * Math.sin((Math.PI * (b + 0.5)) / bars), { a: 1 }));
    s.note('sub', 0, t + b * 4, 3.8, q.root - 12, 0.6);
    for (let i = 0; i < 8; i++) if (r.is(0.7)) s.note('khim', 0, t + b * 4 + i / 2, 1, hand[(i * 3) % hand.length] + 12, 0.4 + 0.2 * r()); // prettier-ignore
  }
  say(t + 2, [[0, 1.4, 7], [1.5, 0.5, 9], [2, 3, 12], [6, 0.9, 9], [7, 0.9, 7], [8, 3.6, 4], [13, 0.9, 2], [14, 4, 0]]); // prettier-ignore
  she(s, t + 5, m - 2.5, { v: 0.3, pan: 0.75, size: 0.7 });
  once(s, t + 3, 'bird.hornbill', { g: 0.35, pan: -0.6 });
  for (const q of [6, 34, 66, 97, 126, 150]) once(s, q + 6 * r(), r.pick(['bird.barbet', 'bird.forest', 'bird.hill']), { g: 0.35, pan: r.to(-0.8, 0.8) }); // prettier-ignore
}

// ---- the stream: rain lets go of the leaves, a dulcimer goes with the water ----
function stream(s, r) {
  const key = 50 + r.int(-2, 3),
    c = chart('Iadd | VIm7 | IVM9 | V7s', key),
    L = ladder(key, SCALE.five, 62, 88);
  bed(s, 'water.stream', 0, slot, { g: 0.42 });
  bed(s, 'rain.leaves', 0, 70, { g: 0.4, rise: (q) => (1 - q) ** 1.5 });
  bed(s, 'frog.paddy', 40, slot, { g: 0.09, rise: (q) => Math.min(1, q * 4) });
  for (let t = 10; t < slot - 6; t += r.to(3, 8)) once(s, t, 'drip', { g: 0.4, pan: r.to(-0.8, 0.8), k: r.int(0, 4) });
  for (let t = 48; t < slot - 8; t += r.to(12, 24)) once(s, t, r.pick(['frog.tree', 'bird.bulbul', 'bird.forest']), { g: 0.4, pan: r.to(-0.8, 0.8) }); // prettier-ignore
  let hand = null,
    from = key + 24;
  const cells = [[[0, 1], [1, 1], [2, 1.8]], [[0, 1.5], [1.5, 0.5], [2, 1.8]], [[1, 1], [2, 0.5], [2.5, 1.4]]], // prettier-ignore
    song = tune(r, { chords: c, form: 'abac', scale: SCALE.five, key, lo: 67, hi: 84, cells });
  for (let b = 2; b < 40; b++) {
    const q = over(c, b * 4),
      full = b > 9 && b < 35;
    hand = voice(q.tones, hand, 58, 76);
    swell(s, b * 4, 4, hand.slice(0, 3), 0.42);
    if (full || b % 4 === 0) s.note('sub', b, 0, 3.4, q.root - 12, 0.55);
    // the water: eighths that run through the chord and never quite the same way
    for (let i = 0; i < 8; i++) {
      if (!r.is(full ? 0.86 : 0.45)) continue;
      const near = L.filter((m) => Math.abs(m - from) < 6 && (i % 4 || q.tones.some((x) => (((m - x) % 12) + 12) % 12 < 0.3)));
      from = r.pick(near.length ? near : L);
      s.note('khim', b, i / 2, 1.2, from, (i % 4 ? 0.42 : 0.6) + 0.12 * r());
    }
  }
  s.play('khlui', 12, song, { v: 0.8, from: -0.5 });
  s.play('thum', 22, song, { v: 0.7, up: -12 });
  s.play('khlui', 30, song.slice(0, Math.ceil(song.length / 2)), { v: 0.7, from: -0.5 });
}

// ---- three at night: hardly anything, and everything listens ----
function night(s, r) {
  const key = 45 + r.int(-2, 3),
    L = ladder(key, SCALE.lai, 60, 80);
  bed(s, 'cricket', 0, slot, { g: 0.2 });
  bed(s, 'frog.paddy', 0, slot, { g: 0.07 });
  bed(s, 'wind.leaves', 0, slot, { g: 0.2, rise: (q) => 0.6 + 0.4 * Math.sin(q * 11) });
  const who = [['bird.owl', 0.6], ['bird.nightjar', 0.5], ['elephant.rumble', 1.1], ['bird.owl', 0.4], ['gecko.tokay', 0.7], ['bird.nightjar', 0.4], ['elephant.rumble', 0.8], ['bird.owl', 0.5]]; // prettier-ignore
  who.forEach(([name, g], i) => once(s, 8 + i * 19 + 5 * r(), name, { g, pan: (i % 2 ? 1 : -1) * r.to(0.2, 0.8) }));
  const c = chart('Im9 | bVIM7 | IVm9 | Im9', key + 12);
  let hand = null;
  for (let i = 0; i < 13; i++) {
    const t = 5 + i * 12,
      q = over(c, i * 4);
    hand = voice(q.tones, hand, 55, 72);
    swell(s, t, 11, hand, 0.55);
    s.note('sub', 0, t, 6.5, q.root - 12 - (q.root > key + 16 ? 12 : 0), 0.7);
    // three notes on low wooden bars, like steps that stop to listen
    const a = L.indexOf(closest(L, hand[1] + 12));
    [0, r.pick([1, 2]), r.pick([-1, 1])].forEach((k, j) => s.note('thum', 0, t + 3 + j * r.to(0.9, 1.3), 1.4, L[Math.max(0, Math.min(L.length - 1, a + k))] - 12, 0.75 - 0.12 * j)); // prettier-ignore
    if (i % 3 === 2) s.note('khlui', 0, t + 7, 3.6, closest(L, hand[2] + 12), 0.5, { from: -1.6 });
    if (i % 4 === 1) s.note('bell', 0, t + 8.5, 2, closest(L, hand[0] + 24), 0.5);
  }
}

// ---- noon: the cicadas swell, a barbet knocks, and wood answers in its time ----
function noon(s, r) {
  const key = 57 + r.int(-2, 2),
    L = ladder(key, SCALE.five, 57, 81),
    // two patterns of unequal length that walk past each other
    one = Array.from({ length: 6 }, (_, i) => (i % 3 === 0 ? 3 : r.int(0, 6))),
    two = Array.from({ length: 5 }, (_, i) => (i % 2 ? null : r.int(4, 9))),
    T = 0.375;
  bed(s, 'cicada.noon', 0, slot, { g: 0.13, rise: (q) => 0.35 + 0.65 * Math.sin(Math.PI * q * 3) ** 2 });
  bed(s, 'cicada.forest', 0, slot, { g: 0.12 });
  bed(s, 'wind.leaves', 0, slot, { g: 0.24 });
  for (let t = 3; t < slot - 8; t += r.to(9, 17)) once(s, t, r.pick(['bird.barbet', 'bird.barbet', 'bird.hornbill', 'bird.hill', 'bird.forest', 'monkey.chatter']), { g: 0.42, pan: r.to(-0.8, 0.8) }); // prettier-ignore
  const c = chart('Iadd | Iadd | VIm7 | IVadd', key);
  let hand = null;
  for (let i = 0; i * T < slot - 20; i++) {
    const t = 12 + i * T,
      q = t / slot,
      move = Math.floor(i / 48) % 3; // every eighteen seconds the pattern moves up a step
    const a = one[i % 6],
      b = two[i % 5];
    if (t < slot - 10) s.note('thum', 0, t, 0.4, L[a + move], (i % 6 ? 0.5 : 0.75) * Math.min(1, (t - 8) / 10));
    if (b !== null && t > 34 && t < slot - 16) s.note('khim', 0, t, 0.6, L[Math.min(L.length - 1, b + move)] + 0, 0.42);
    if (i % 16 === 0 && t < slot - 8) {
      const h = over(c, (i / 16) * 4);
      hand = voice(h.tones, hand, 57, 74);
      swell(s, t, 6.2, hand, 0.4 + 0.2 * Math.sin(Math.PI * q));
      if (t > 30) s.note('sub', 0, t, 5, h.root - 24 + (h.root < key + 3 ? 12 : 0), 0.6);
      if (t > 60 && t < 140 && i % 32 === 0) s.note('khlui', 0, t + 0.75, 2.2, closest(L, hand[2]) + 12, 0.6, { from: -1 }).note('khlui', 0, t + 3, 2.6, closest(L, hand[1]) + 12, 0.55); // prettier-ignore
    }
  }
}
