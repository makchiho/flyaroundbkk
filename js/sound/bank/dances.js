// The music of the khantoke hall: one piece for each of its six dances (js/th/khantoke/dance.js), for salo, sueng, wooden bars, drums and gongs.
// The dancers go by the clock, so these keep strict time: a step of theirs is a whole number of beats, and every piece comes out even where it begins
// again. js/sound/hall.js starts them on a footfall. All tunes are made up here. Entries as in wild.js.
import { add, addLoop, filter, hz, modes, white } from '../dsp.js';
import { BAND } from '../../play/radio/inst.js';
import { CANDLES, GHOSTS, TIME } from './pace.js';
import { pitch, pong, STEPS, tup } from './north.js';
const { floor, exp, pow } = Math;
// [step of the five notes, beats], null is a breath
const LEP = [
    [[4, 3], [3, 1], [2, 2], [3, 2], [5, 3], [4, 1], [3, 3], [null, 1]], // prettier-ignore
    [[5, 2], [6, 2], [7, 3], [6, 1], [5, 2], [4, 2], [5, 3], [null, 1]], // prettier-ignore
  ],
  DAP = [
    [[2, 1], [2, 0.5], [3, 0.5], [5, 1], [4, 1], [3, 1], [2, 1], [0, 2], [2, 1], [3, 1], [5, 1.5], [6, 0.5], [5, 1], [3, 1], [2, 2]], // prettier-ignore
    [[7, 1], [7, 0.5], [6, 0.5], [5, 1], [6, 1], [7, 1], [8, 1], [7, 2], [5, 1], [6, 1], [5, 1], [3, 1], [2, 0.5], [3, 0.5], [2, 1], [0, 1], [null, 1]], // prettier-ignore
  ],
  TIAN = [
    [[2, 4], [3, 2], [4, 5], [3, 1], [2, 3], [null, 1]], // prettier-ignore
    [[5, 4], [4, 2], [3, 2], [1, 2], [2, 5], [null, 1]], // prettier-ignore
  ],
  // three lines of twelve: the thread is wound for six beats and drawn out for four
  MAI = [
    [[4, 1], [5, 1], [4, 1], [3, 1], [4, 1], [5, 1], [7, 4], [6, 1], [5, 1]], // prettier-ignore
    [[3, 1], [4, 1], [3, 1], [2, 1], [3, 1], [4, 1], [6, 4], [5, 1], [4, 1]], // prettier-ignore
    [[5, 1], [4, 1], [3, 1], [4, 1], [2, 1], [3, 1], [4, 4], [null, 2]], // prettier-ignore
  ],
  WONG = [
    [[5, 2], [5, 1], [6, 1], [5, 2], [4, 2], [3, 2], [4, 1], [3, 1], [2, 3], [null, 1]], // prettier-ignore
    [[2, 2], [2, 1], [3, 1], [4, 2], [5, 2], [6, 2], [5, 1], [4, 1], [5, 3], [null, 1]], // prettier-ignore
    [[7, 2], [7, 1], [8, 1], [7, 2], [5, 2], [6, 2], [7, 1], [6, 1], [5, 3], [null, 1]], // prettier-ignore
    [[4, 2], [5, 1], [4, 1], [3, 2], [2, 2], [3, 1], [4, 1], [3, 1], [2, 1], [0, 3], [null, 1]], // prettier-ignore
  ];
const ching = (sr, shut) => modes(shut ? 0.12 : 0.9, sr, [[3180, shut ? 0.04 : 0.45, 1], [3216, shut ? 0.04 : 0.4, 0.8], [5530, 0.12, 0.5], [8100, 0.06, 0.25]], 0.0008), // prettier-ignore
  chap = (sr, r) => {
    const w = white(floor(0.16 * sr), r);
    for (let i = 0; i < w.length; i++) w[i] *= exp(-i / sr / 0.045);
    return filter(w, sr, 'high', 2600, 0.7);
  },
  // a great drum on a stand, hung with ribbons: a blow of the stick, and its rim
  boom = (sr, r, v) => add(modes(1.1, sr, [[66, 0.75, v], [101, 0.4, 0.55 * v], [143, 0.24, 0.35 * v], [58, 0.12, 0.8 * v]], 0.002), tup(sr, r, 150, v), 0, 0.5), // prettier-ignore
  rim = (sr, r, v) => add(modes(0.12, sr, [[820, 0.03, 0.7 * v], [1540, 0.02, 0.5 * v]], 0.0006), tup(sr, r, 420, v), 0, 0.3); // prettier-ignore
// lines: the tune; salo, sueng, thum: how loud each plays it (salo lower by `down` steps); per: strokes of the sueng to a beat; drums(hit, bar, r) once in
// four beats, hit(sound, beat, loudness)
function piece(sr, r, { beat, beats }, { lines, salo = 0, sueng = 0, thum = 0, per = 2, down = 0, drums }) {
  const d = new Float32Array(Math.round(beats * beat * sr)),
    put = (s, b, late, g) => addLoop(d, s, (((b * beat + late) * sr) % d.length + d.length) % d.length, g), // prettier-ignore
    off = STEPS.map(() => r.to(-12, 12)),
    tone = (n, c) => hz(pitch(n)) * pow(2, (c + off[((n % 5) + 5) % 5]) / 1200),
    tune = [];
  let at = 0;
  for (const l of lines ?? []) for (const [n, len] of l) (n !== null && tune.push({ n, b: at, len }), (at += len));
  if (lines && at !== beats) throw Error(`the tune has ${at} beats, not ${beats}`);
  let was = null;
  for (const { n, b, len } of tune) {
    if (salo) {
      const f = tone(n - down, 8 + r.to(-6, 6)),
        from = was === null ? -1 : was === n ? 0 : (was < n ? -1 : 1) * r.to(0.6, 1.5);
      put(BAND.salo(sr, r, { f, d: len * beat * 0.97, v: r.to(0.65, 0.95), from }), b, r.to(0, 0.05), salo);
    }
    // the bars trill on what is long, both sticks by turns
    if (thum)
      for (let k = 0; k < len * 2; k++)
        put(
          BAND.thum(sr, r, { f: tone(n + (k % 2 && len > 1 ? -5 : 0), 0) / 1, d: 0.4, v: k ? 0.5 : 0.9 }),
          b + k / 2,
          r.to(0, 0.015),
          thum * (k ? 0.55 : 1),
        );
    was = n;
  }
  if (sueng)
    for (let h = 0; h < beats * per; h++) {
      const b = h / per,
        on = tune.findLast((q) => q.b <= b) ?? tune.at(-1),
        first = on.b === b;
      if (!first && r.is(per > 2 ? 0.3 : 0.12)) continue; // the hand rests
      const n = first ? on.n : h % per === 0 ? on.n - 5 : on.n + r.pick([0, 0, 1, -1]);
      put(
        BAND.sueng(sr, r, { f: tone(n, -6 + r.to(-3, 3)), d: 0.6, v: first ? 0.9 : r.to(0.35, 0.65) }),
        b,
        r.to(0, 0.02),
        sueng * (first ? 1 : 0.65),
      );
    }
  for (let bar = 0; bar < beats / 4; bar++) drums?.((s, b, g) => put(s, bar * 4 + b, r.to(0, 0.012), g * r.to(0.85, 1)), bar, r);
  return d;
}
// a cow bell of beaten tin with a wooden clapper: more clank than ring
const tin = (sr, r, v) => {
  const f = r.to(620, 1150);
  return modes(0.35, sr, [[f, 0.16, v], [f * 1.47, 0.11, 0.8 * v], [f * 2.09, 0.08, 0.55 * v], [f * 2.76, 0.05, 0.5 * v], [f * 4.3, 0.025, 0.35 * v]], 0.0006); // prettier-ignore
};
const gong = (sr, r, f = 98) => BAND.khong(sr, r, { f, d: 2, v: 0.6 }),
  all = { loop: true, beat: true, level: -24, ref: 6, reach: 130, sr: 24000 };
export const dances = {
  // the masked ghosts of Dan Sai: three long drums that walk, and call each other at the end of eight steps
  'dance.ghosts': { ...all, level: -23, ref: 7, reach: 260, make: (sr, r) =>
    piece(sr, r, GHOSTS, { drums(hit, bar) {
      hit(boom(sr, r, 1), 0, 0.5);
      hit(pong(sr, 96, 1), 1, 0.42);
      hit(boom(sr, r, 0.8), 2, 0.42);
      hit(pong(sr, 96, 0.9), 3, 0.4);
      for (const b of [0.5, 1.5, 2.5]) hit(tup(sr, r, 168, 0.6), b, 0.24);
      hit(pong(sr, 142, 0.7), bar % 2 ? 2.75 : 1.75, 0.24);
      if (bar % 4 === 3) for (const b of [3, 3.25, 3.5, 3.75]) hit(pong(sr, 142, 0.6 + 0.1 * b), b, 0.3);
      hit(chap(sr, r), 1, 0.08);
      hit(chap(sr, r), 3, 0.1);
    } }) },
  // and the tin bells at the hips of eight of them, shaken with every step, and a little when the hip swings back
  'dance.bells': { ...all, level: -27, ref: 5, reach: 150, make: (sr, r) =>
    piece(sr, r, GHOSTS, { drums(hit) {
      for (let b = 0; b < 4; b++)
        for (let i = 0; i < 8; i++) {
          hit(tin(sr, r, r.to(0.5, 1)), b + r.to(0, 0.13), 0.2);
          if (r.is(0.7)) hit(tin(sr, r, r.to(0.2, 0.6)), b + r.to(0.1, 0.32), 0.16);
          if (r.is(0.35)) hit(tin(sr, r, r.to(0.1, 0.4)), b + r.to(0.4, 0.75), 0.12);
        }
    } }) },
  // a giant's stick comes down once in two steps, the string of old cans swings after it
  'dance.giants': { ...all, level: -28, ref: 5, reach: 150, make: (sr, r) =>
    piece(sr, r, GHOSTS, { drums(hit) {
      const can = (f, v) => modes(0.5, sr, [[f, 0.2, v], [f * 1.32, 0.16, 0.7 * v], [f * 2.3, 0.07, 0.6 * v], [f * 3.7, 0.03, 0.4 * v]], 0.0008);
      for (const b of [0, 2]) {
        hit(can(r.to(250, 320), 1), b, 0.4);
        for (let i = 0; i < 5; i++) hit(can(r.to(360, 620), r.to(0.3, 0.8)), b + r.to(0.1, 1.1), 0.16);
        for (let i = 0; i < 3; i++) hit(tin(sr, r, r.to(0.3, 0.7)), b + r.to(0, 0.2), 0.1);
      }
    } }) },
  // the candles of Ubon: three long drums and the small cymbals before a wagon, slow; the deep one falls with the left foot. Two troupes, so that
  // the next wagon does not play the very same
  'dance.candles': { ...all, n: 2, level: -24, ref: 6, reach: 200, make: (sr, r, k) =>
    piece(sr, r, CANDLES, { drums(hit, bar) {
      const f = k ? 88 : 94, call = bar % 4 === 3;
      hit(pong(sr, f, 1), 0, 0.55);
      if (bar % 2 === 0) hit(gong(sr, r, k ? 110 : 98), 0, 0.26);
      hit(tup(sr, r, 176, 0.8), 1, 0.3);
      hit(pong(sr, f, 0.8), 1.5, 0.34);
      hit(pong(sr, f * 1.5, 0.9), 2, 0.42);
      hit(tup(sr, r, 176, 0.8), 3, 0.3);
      if (bar % 2 !== k) hit(pong(sr, f * 1.5, 0.6), 2.5, 0.26);
      if (call) for (const b of [3, 3.33, 3.67]) hit(pong(sr, f * 1.5, 0.6 + 0.08 * b), b, 0.32);
      else hit(pong(sr, f, 0.6), 3.5, 0.24);
      // the cymbals ring on the one and are held on the other
      for (const b of [0, 2]) hit(ching(sr), b, 0.06);
      for (const b of [1, 3]) hit(ching(sr, true), b, 0.07);
      hit(chap(sr, r), 2, 0.09);
    } }) },
  // fingernails: the long drum and the gongs walk, two and two, and the salo sings over them
  'dance.lep': { ...all, make: (sr, r) =>
    piece(sr, r, TIME.lep, { lines: [LEP[0], LEP[1]], salo: 0.34, sueng: 0.34, drums(hit, bar) {
      hit(pong(sr, 82, 1), 0, 0.5);
      hit(gong(sr, r), 0, bar % 2 ? 0.2 : 0.34);
      hit(pong(sr, 82, 0.7), 1.5, 0.36);
      hit(gong(sr, r, 131), 2, 0.2);
      hit(tup(sr, r, 170, 0.7), 2, 0.3);
      hit(pong(sr, 110, 0.7), 3, 0.32);
      hit(ching(sr), 1, 0.05);
      hit(ching(sr, true), 3, 0.05);
    } }) },
  // swords: quick, on two drums, the bars and the sueng at a run
  'dance.dap': { ...all, level: -23, make: (sr, r) =>
    piece(sr, r, TIME.dap, { lines: [DAP[0], DAP[1]], sueng: 0.44, thum: 0.26, per: 4, drums(hit, bar) {
      for (const [b, f, v] of [[0, 104, 1], [0.75, 160, 0.6], [1, 160, 0.8], [2, 104, 0.9], [2.5, 104, 0.6], [3, 160, 0.9]]) hit(pong(sr, f, v), b, 0.42); // prettier-ignore
      for (const b of [0.5, 1.5, 1.75, 3.5]) hit(tup(sr, r, 190, 0.7), b, 0.3);
      hit(chap(sr, r), 1, 0.1);
      hit(chap(sr, r), 3, 0.12);
      if (bar % 4 === 3) for (const b of [3.25, 3.5, 3.75]) hit(pong(sr, 160, 0.9), b, 0.36);
      if (bar % 4 === 0) hit(gong(sr, r), 0, 0.3);
    } }) },
  // candles: the salo alone, low and slow, a string now and then, and one gong to a breath. In this one the hall is still
  'dance.tian': { ...all, level: -27, make: (sr, r) =>
    piece(sr, r, TIME.tian, { lines: [TIAN[0], TIAN[1]], salo: 0.36, sueng: 0.2, per: 1, drums(hit, bar) {
      if (bar % 2 === 0) hit(gong(sr, r), 0, 0.2);
      hit(ching(sr), 2, 0.025);
    } }) },
  // drums of victory: no tune at all. A question on the skin, an answer on the rim, and a roll before it begins again
  'dance.drum': { ...all, level: -20, make: (sr, r) =>
    piece(sr, r, TIME.drum, { drums(hit, bar) {
      const way = [0, 0, 1, 2, 0, 0, 1, 3][bar];
      const L = [
        [[0, 1], [1, 0.8], [1.5, 0.7], [2, 1], [3, 0, 1], [3.5, 0, 0.8]],
        [[0, 1], [0.5, 0.7], [1, 0.9], [1.5, 0, 0.9], [2, 0, 1], [2.5, 0, 0.8], [3, 1]],
        [[0, 0, 1], [0.5, 0, 0.8], [1, 0, 1], [1.5, 0, 0.8], [2, 1], [2.5, 0.8], [3, 1]],
        Array.from({ length: 16 }, (_, i) => [i / 4, 0.4 + (0.6 * i) / 15]),
      ][way]; // prettier-ignore
      for (const [b, skin, wood] of L) skin ? hit(boom(sr, r, skin), b, 0.6) : hit(rim(sr, r, wood), b, 0.42);
      hit(gong(sr, r), 0, bar % 2 ? 0.16 : 0.3);
      hit(gong(sr, r, 131), 2, 0.16);
      for (const b of [1, 3]) hit(chap(sr, r), b, 0.13);
    } }) },
  // silk: the sueng runs round as the hands do, and the salo draws the thread
  'dance.mai': { ...all, make: (sr, r) =>
    piece(sr, r, TIME.mai, { lines: MAI, salo: 0.24, sueng: 0.5, thum: 0.12, per: 4, drums(hit) {
      hit(pong(sr, 118, 0.8), 0, 0.3);
      hit(tup(sr, r, 176, 0.5), 1.5, 0.22);
      hit(pong(sr, 176, 0.6), 2, 0.26);
      hit(tup(sr, r, 176, 0.6), 3, 0.22);
      hit(ching(sr), 0, 0.03);
    } }) },
  // the round dance: everybody plays, and the drum has the skip that pulls guests off their mats
  'dance.wong': { ...all, level: -23, make: (sr, r) =>
    piece(sr, r, TIME.wong, { lines: WONG, salo: 0.28, sueng: 0.36, thum: 0.2, per: 1, drums(hit, bar) {
      hit(tup(sr, r, 176, 0.9), 0, 0.3);
      hit(pong(sr, 128, 0.7), 1, 0.36);
      hit(tup(sr, r, 176, 0.6), 1.5, 0.24);
      hit(pong(sr, 128, 0.9), 2.5, 0.38);
      hit(pong(sr, 86, 1), 3, 0.5);
      hit(ching(sr), 0, 0.045);
      hit(ching(sr, true), 2, 0.05);
      if (bar % 4 === 3) hit(pong(sr, 176, 0.8), 3.5, 0.32);
    } }) },
}; // prettier-ignore
