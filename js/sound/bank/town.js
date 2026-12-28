// People, streets, markets, temples, trains and ships. Nobody says a word anybody could know. Entries as in wild.js.
import { TAU, cl, mix, ss, secs, white, pink, brown, filter, filterLoop, sweep, shape, slow, add, addLoop, seam, modes, harmonics, drive, gain, rms } from '../dsp.js'; // prettier-ignore
import { talk, sing, speak, Tracks, SIZE } from '../voice.js';
import { SPANS } from './pace.js';
import { series, round, cry, whistle } from './tools.js';
const { sin, cos, exp, PI, pow, floor, max, min } = Math,
  VOICE = 24000, // speech needs no more
  both = (f) => [f(0), f(1)];
const noiseLoop = (sr, r, sec, make, ...F) => {
  const d = seam(make((sec + 1) * sr, r), sr);
  for (const [t, f, q, g] of F) filterLoop(d, sr, t, f, q, g);
  return d;
};
// n people round you, each talks for a while and is silent for a while
const chatter = (sr, r, sec, n, who, { mood = 0.5, say = 3, rest = 2, dull = 0 } = {}) =>
  round(sr, sec, n, (k, put) => {
    const w = r.pick(who),
      far = r.to(0.25, 1);
    for (let t = r() * sec, end = t + sec - 0.6; t < end;) {
      const s = min(r.to(0.6, 1.4) * say, end - t);
      if (s < 0.5) break;
      const v = talk(sr, r, { sec: s, who: w, mood: cl(mood + r.to(-0.25, 0.25)), polite: 0.35 });
      // further away: weaker and duller
      filter(v, sr, 'low', 1300 + 5200 * far * (1 - dull), 0.6);
      put(v, t, far * far + 0.06);
      t += s + r.to(0.4, 1.6) * rest;
    }
  });
// a loudspeaker the size of a hand
const small = (d, sr, lo = 420, hi = 3400, k = 1) => {
  filter(filter(filter(d, sr, 'high', lo, 0.8), sr, 'low', hi, 0.9), sr, 'peak', (lo * hi) ** 0.5, 1.2, 5);
  return filter(drive(gain(d, 0.16 / rms(d)), k), sr, 'low', hi * 1.2, 0.7);
};
// a horn of tin on a mast: it rings by itself, hums while it is on, and crackles when it is switched
const tin = (d, sr, r) => {
  const o = small(d, sr, 480, 2700, 2.2),
    n = o.length / sr;
  filter(o, sr, 'peak', 1150, 3, 6);
  for (let i = 0; i < o.length; i++) o[i] += 0.006 * sin(TAU * 300 * (i / sr)) * ss(0, 0.02, i / sr) * ss(n, n - 0.05, i / sr);
  for (const t of [0.004, n - 0.06])
    add(
      o,
      shape(filter(white(0.03 * sr, r), sr, 'band', 1400, 1), (q) => ss(0, 0.001, q) * exp(-q * 160), sr),
      t * sr,
      0.12,
    );
  return o;
};
// bronze: pairs of modes a hair apart, so that the tone swings
const bronze = (sr, r, sec, f, list, swing = 0.7, soft = 0.0006) => {
  const L = [];
  for (const [m, t60, a] of list) {
    const b = swing * r.to(0.4, 1.2);
    L.push([f * m - b, t60, a * 0.55], [f * m + b, t60 * 0.93, a * 0.45]);
  }
  return modes(sec, sr, L, soft);
};
const knock = (sr, r, sec, F, noise = 0.3, bright = 3000) =>
  add(
    modes(sec, sr, F),
    shape(filter(white(sec * sr, r), sr, 'low', bright), (t) => exp(-t * 260) * ss(0, 0.0007, t), sr),
    0,
    noise,
  );
// way: 1 down, -1 up
const slats = (sr, r, way) => {
  const d = secs(2.4, sr),
    long = 1.85,
    n = 33,
    ring = [r.to(430, 500), r.to(1050, 1250), r.to(2300, 2700), r.to(4000, 4800)],
    // no slat is like the next: bent, rusty, oiled; and thin steel hisses as it is struck
    tin = (len, a) =>
      add(
        modes(
          0.14,
          sr,
          [...ring, ...ring].map((f, k) => [f * r.to(0.74, 1.3), len * [1, 0.8, 0.6, 0.4][k % 4], a[k % 4] * r.to(0.3, 0.8)]),
          0.0004,
        ),
        shape(filter(pink(0.03 * sr, r), sr, 'band', r.to(2600, 4600), 0.5), (t) => exp(-t * 170), sr),
        0,
        0.9,
      ),
    due = (q) => (way > 0 ? 1 - (1 - max(0, q)) ** 1.35 : max(0, q) ** 1.1) * long * sr;
  for (let i = 0; i < n; i++) {
    // a slat drops off the drum, and hits the rail left and right, not at the same moment
    const at = due((i + r.to(-0.25, 0.25)) / n);
    add(d, tin(0.05, [0.5, 0.6, 0.45, 0.25]), at, r.to(0.45, 1));
    add(d, tin(0.03, [0.2, 0.5, 0.5, 0.35]), at + r.to(0.008, 0.03) * sr, r.to(0.2, 0.7));
  }
  // in between they chatter in their hinges
  for (let i = 0; i < 90; i++) add(d, tin(0.014, [0.1, 0.4, 0.6, 0.5]), due(r()), r.to(0.05, 0.25));
  // and the drum hums along under it
  add(
    d,
    shape(filter(brown(long * sr, r), sr, 'band', 210, 0.8), (t) => ss(0, 0.1, t) * ss(long, long - 0.2, t), sr),
    0,
    0.3,
  );
  return add(
    d,
    knock(
      sr,
      r,
      0.45,
      [
        [r.to(120, 150), 0.14, 1],
        [ring[0], 0.2, 0.5],
        [ring[1], 0.16, 0.35],
      ],
      0.5,
    ),
    (way > 0 ? long + 0.02 : 0.01) * sr,
    way > 0 ? 1.3 : 0.7,
  );
};
const horn = (sr, F, amps, wob = 0) => {
  // one second; whole hertz, so that it can be held for ever
  const d = secs(1, sr);
  for (const f of F)
    add(
      d,
      harmonics(
        1,
        sr,
        () => f,
        amps,
        (t) => 1 + wob * sin(TAU * 7 * t),
      ).subarray(0, d.length),
    );
  return d;
};
const REED = [1, 0.9, 0.85, 0.7, 0.6, 0.55, 0.4, 0.35, 0.25, 0.2, 0.16, 0.12, 0.1, 0.07];

// one breath of voice: how high at its beginning, its middle and its end (semitones above the talk), and the vowel it goes from and to
const gasp = (sr, r, who, sec, [a, b, c], vowels) => {
  const T = new Tracks(sec + 0.1),
    base = { man: 125, woman: 225 }[who] * r.to(0.92, 1.1),
    [p, q, s] = [a, b, c].map((v) => v + r.to(-1.2, 1.2));
  T.vowel(0, sec * 0.7, vowels[0], vowels[1]).vowel(sec * 0.7, sec + 0.1, vowels[1]);
  T.put('f0', 0, sec + 0.1, (t) => base * pow(2, (t < 0.35 ? mix(p, q, t / 0.35) : mix(q, s, (t - 0.35) / 0.65)) / 12));
  T.put('breath', 0, sec, (t) => 0.35 + 0.5 * exp(-t * 12)).put('voice', 0.02, sec, (t) => ss(0, 0.12, t) * ss(1, 0.55, t));
  for (const [k, l] of [['f0', 0.014], ['f1', 0.014], ['f2', 0.016], ['f3', 0.016], ['voice', 0.008], ['breath', 0.008]]) T.smooth(k, l); // prettier-ignore
  return speak(T, sr, r, { size: SIZE[who] * r.to(0.96, 1.04), soft: 0.3, rough: 0.02, sec: sec + 0.05 });
};

/* prettier-ignore */
export const town = {
  // ---- traffic from afar ----
  'city.wash': { loop: true, whole: true, level: -37, sr: 32000, make: (sr, r) => {
    const sec = 17, o = both(() => noiseLoop(sr, r, sec, pink, ['low', 850, 0.5], ['high', 60], ['peak', 190, 0.7, 3]));
    o.forEach((d) => gain(d, 0.55));
    // one after another somebody goes by, two streets away
    for (let k = 0; k < 26; k++) {
      const d = r.to(3, 6), f = r.pick([r.to(42, 60), r.to(42, 60), r.to(95, 140)]), up = r.to(0.92, 1.12), e = (t) => sin(PI * cl(t / d)) ** 2,
        s = filter(harmonics(d, sr, (t) => f * mix(1, up, t / d), REED, e), sr, 'low', r.to(260, 620), 0.8), w = slow(filter(pink(d * sr, r), sr, 'band', r.to(500, 1100), 0.5), e, sr),
        at = r() * sec * sr, a = r.to(0.03, 0.1), p = r();
      add(s, w, 0, 2.4);
      addLoop(o[0], s, at, a * cos(p * PI / 2)); addLoop(o[1], s, at, a * sin(p * PI / 2));
    }
    return o;
  } },
  // a big town behind the horizon
  'city.far': { loop: true, level: -38, sr: 32000, make: (sr, r) => both(() => { const p = r() * 9; return slow(noiseLoop(sr, r, 14, brown, ['low', 210, 0.6], ['high', 38]), (t) => 1 + 0.2 * sin((TAU * 2 * t) / 14 + p) + 0.12 * sin((TAU * 5 * t) / 14 + p * 3), sr); }) },
  // tyres on the road beside you, for whole streams of cars
  'road.tyres': { loop: true, level: -31, make: (sr, r) => both(() => noiseLoop(sr, r, 9, pink, ['band', 950, 0.42], ['high', 170])) },
  'road.wet': { loop: true, level: -33, make: (sr, r) => both(() => noiseLoop(sr, r, 7, white, ['band', 4200, 0.5], ['high', 1200])) },

  // ---- people ----
  'crowd.market': { loop: true, level: -31, ref: 5, reach: 160, sr: 32000, make: (sr, r) => {
    const o = chatter(sr, r, 15, 15, ['man', 'woman', 'woman', 'woman', 'child'], { mood: 0.65 });
    return o.map((d) => add(gain(d, 1), noiseLoop(sr, r, 15, pink, ['band', 700, 0.6]), 0, 0.012));
  } },
  'crowd.night': { loop: true, level: -32, ref: 5, reach: 160, sr: 32000, make: (sr, r) => chatter(sr, r, 14, 13, ['man', 'woman', 'man', 'woman'], { mood: 0.8, say: 2.2 }) },
  'crowd.hall': { loop: true, level: -34, ref: 6, reach: 120, sr: 32000, make: (sr, r) => chatter(sr, r, 13, 15, ['man', 'woman'], { mood: 0.4, dull: 0.7 }) },
  // the break: everybody shouts at once
  'crowd.school': { loop: true, level: -33, ref: 15, reach: 260, sr: 32000, make: (sr, r) => round(sr, 13, 17, (k, put) => {
    for (let t = r() * 13, end = t + 12; t < end;) {
      const s = r.to(0.3, 1), f = r.to(330, 560), a = r.to(0.2, 1) ** 1.6 + 0.05;
      const v = r.is(0.22)
        ? sing(sr, r, [{ t: 0.03, d: s, f, v: 0.9, vowel: r.pick(['a', 'E', 'i', 'o']), from: f * r.pick([0.7, 0.8, 1.3, 1.45]) }], { who: 'child', soft: 0.3, vibrato: 0, glide: 0.25 })
        : talk(sr, r, { sec: s + 0.5, who: 'child', mood: 1, polite: 0.1, base: f * 0.9 });
      put(filter(v, sr, 'low', r.to(1800, 5000), 0.6), t, a);
      t += s + r.to(0.5, 1.8);
    }
  }) },
  'talk.man': { n: 8, level: -29, ref: 1.6, reach: 30, sr: VOICE, make: (sr, r) => talk(sr, r, { who: 'man', sec: r.to(1.4, 3.8), mood: r.to(0.25, 0.7) }) },
  'talk.woman': { n: 8, level: -29, ref: 1.6, reach: 30, sr: VOICE, make: (sr, r) => talk(sr, r, { who: 'woman', sec: r.to(1.4, 3.8), mood: r.to(0.3, 0.75) }) },
  'talk.child': { n: 5, level: -29, ref: 1.6, reach: 30, sr: VOICE, make: (sr, r) => talk(sr, r, { who: 'child', sec: r.to(1, 2.6), mood: r.to(0.6, 1) }) },
  // whoever speaks to the player: k / 2 is the length (SPANS), two of each
  ...Object.fromEntries(['man', 'woman', 'child'].map((who) => ['say.' + who, { n: SPANS.length * 2, level: -25, ref: 2, reach: 45, sr: VOICE, make: (sr, r, k) => talk(sr, r, { who, sec: SPANS[k >> 1], mood: 0.5, full: true, base: { man: 118, woman: 205, child: 285 }[who] }) }])),
  // somebody who is knocked over is surprised, and somebody who jumps aside squeals: a vowel, no word, no pain
  ...Object.fromEntries(['man', 'woman'].flatMap((who) => [
    ['oh.' + who, { n: 4, level: -26, ref: 2, reach: 45, sr: VOICE, make: (sr, r) => gasp(sr, r, who, r.to(0.32, 0.5), [2, 7, -3], r.pick(['Oo', 'Ao', 'Au'])) }],
    ['yelp.' + who, { n: 4, level: -27, ref: 2, reach: 45, sr: VOICE, make: (sr, r) => gasp(sr, r, who, r.to(0.2, 0.3), [3, 11, 8], r.pick(['ia', 'ua', 'Ea'])) }],
  ])),
  'greet.man': { n: 4, level: -29, ref: 1.6, reach: 25, sr: VOICE, make: (sr, r) => hello(sr, r, 'man') },
  'greet.woman': { n: 4, level: -29, ref: 1.6, reach: 25, sr: VOICE, make: (sr, r) => hello(sr, r, 'woman') },
  'laugh.man': { n: 4, level: -30, ref: 2, reach: 30, sr: VOICE, make: (sr, r) => laugh(sr, r, 'man') },
  'laugh.woman': { n: 4, level: -30, ref: 2, reach: 30, sr: VOICE, make: (sr, r) => laugh(sr, r, 'woman') },
  'laugh.child': { n: 3, level: -30, ref: 2, reach: 30, sr: VOICE, make: (sr, r) => laugh(sr, r, 'child') },
  // startled, or calling across the street
  'shout.man': { n: 4, level: -25, ref: 2.5, reach: 90, sr: VOICE, make: (sr, r) => shout(sr, r, 'man') },
  'shout.woman': { n: 4, level: -25, ref: 2.5, reach: 90, sr: VOICE, make: (sr, r) => shout(sr, r, 'woman') },
  // a seller's call, always the same few notes, the last one long
  'vendor.call': { n: 6, level: -26, ref: 4, reach: 110, sr: VOICE, make: (sr, r) => vendor(sr, r) },
  // the pick-up with fruit that crawls through the soi with a loudspeaker on the roof
  'vendor.truck': { n: 3, level: -27, ref: 6, reach: 200, sr: VOICE, make(sr, r) { const d = small(vendor(sr, r, 2), sr, 480, 3100, 2.2), o = secs(d.length / sr + 0.4, sr); add(o, d); add(o, d, 0.11 * sr, 0.2); return o; } },
  'crowd.cheer': { n: 3, level: -25, ref: 6, reach: 200, sr: VOICE, make(sr, r) {
    const o = [secs(3.2, sr), secs(3.2, sr)];
    for (let k = 0; k < 16; k++) {
      const f = r.pick([r.to(180, 260), r.to(300, 520)]), d = r.to(1, 2.3), v = sing(sr, r, [{ t: 0.03, d, f: f * 1.2, v: 0.8, vowel: r.pick(['e', 'E', 'a', 'o']), from: f * 0.7 }], { who: r.pick(['man', 'woman', 'child']), soft: 0.2, vibrato: 0.4, glide: 0.15 }), p = r();
      add(o[0], v, r.to(0, 0.5) * sr, 1 - p); add(o[1], v, r.to(0, 0.5) * sr, p);
    }
    return o.map((d) => shape(d, (t) => ss(3.2, 1.6, t), sr));
  } },
  applause: { n: 3, level: -27, ref: 5, reach: 120, make(sr, r) {
    return both(() => {
      const d = secs(3.6, sr);
      for (let k = 0; k < 20; k++) {
        const c = shape(filter(white(0.03 * sr, r), sr, 'band', r.to(900, 2300), 1.6), (t) => exp(-t * 230) * ss(0, 0.0008, t), sr), gap = r.to(0.19, 0.28), stop = r.to(2, 3.4), a = r.to(0.2, 1);
        for (let t = r() * 0.5; t < stop; t += gap * r.to(0.93, 1.07)) add(d, c, t * sr, a * r.to(0.7, 1));
      }
      return d;
    });
  } },

  // ---- the soi ----
  // a television behind a shutter: somebody explains something with great feeling
  tv: { n: 3, loop: true, level: -37, ref: 2, reach: 35, sr: 32000, make: (sr, r) => tele(sr, r, 14) },
  // oil in a wok
  fry: { loop: true, level: -34, ref: 2, reach: 32, make: (sr, r) => {
    const g = round(sr, 7, 12, (k, put) => {
      const some = Array.from({ length: 6 }, () => shape(filter(white(0.006 * sr, r), sr, 'band', r.to(1900, 6200), 2.2), (t) => exp(-t * 900) * ss(0, 0.0004, t), sr));
      for (let j = 0; j < 400; j++) put(r.pick(some), r() * 7, r() ** 4 * 1.2 + 0.03);
    });
    return g.map((d) => { const p = r() * 9; return slow(add(gain(d, 0.8), noiseLoop(sr, r, 7, white, ['band', 3900, 0.6]), 0, 0.075), (t) => 1 + 0.25 * sin((TAU * 2 * t) / 7 + p) * sin((TAU * 3 * t) / 7), sr); });
  } },
  // rice soup in a wide pot on a small flame: it does not boil, thick bubbles come up one by one
  'pot.simmer': { loop: true, level: -39, ref: 1.6, reach: 22, make: (sr, r) => round(sr, 9, 10, (k, put) => {
    for (let j = 0; j < 16; j++) {
      const f = r.to(150, 420), n = (0.09 * sr) | 0, d = new Float32Array(n);
      let p = 0;
      for (let i = 0; i < n; i++) { const t = i / sr; p += (f * (1 + 5 * t)) / sr; d[i] = sin(TAU * p) * ss(0, 0.004, t) * exp(-t * 46); }
      put(d, r() * 9, r.to(0.2, 1));
    }
  }) },
  // a ladle of tin that stirs, scrapes along the bottom, and is knocked off on the rim
  'ladle.pot': { n: 5, level: -34, ref: 2, reach: 38, make(sr, r) {
    const f = r.to(620, 820), L = [], rim = [[f, 0.22, 0.5], [f * 2.71, 0.25, 0.3], [f * 5.1, 0.12, 0.16]];
    for (let i = 0; i < 2; i++) L.push([0.1 + 0.62 * i, shape(filter(pink(0.5 * sr, r), sr, 'band', r.to(1500, 2300), 2), (t) => 0.3 * sin(PI * cl(t / 0.5)) ** 2, sr)]);
    for (let i = 0, t = 1.45, k = r.int(2, 3); i < k; i++, t += r.to(0.17, 0.23)) L.push([t, knock(sr, r, 0.4, rim, 0.2, 3600), r.to(0.5, 1)]);
    return series(sr, 2.6, L);
  } },
  // sweet milk is stirred up from the bottom of the glass, quick and even
  'glass.stir': { n: 5, level: -37, ref: 1.6, reach: 28, make(sr, r) {
    const f = r.to(2300, 2900), L = [], k = r.int(7, 12), hz = r.to(6.2, 7.6);
    for (let i = 0; i < k; i++) L.push([i / hz + r.to(0, 0.012), modes(0.2, sr, [[f * r.to(0.985, 1.015), 0.05, 0.6], [f * 1.94, 0.03, 0.35], [f * 3.1, 0.015, 0.15]], 0.0006), r.to(0.35, 1) * (i % 2 ? 0.7 : 1)]);
    return series(sr, 2.2, L);
  } },
  // a table that eats: spoon and fork on china, now a dish pushed over the wood, now one set down on another
  'plates': { n: 6, level: -34, ref: 2, reach: 45, make(sr, r) {
    const L = [], china = r.to(1250, 1700), n = r.int(3, 7);
    let t = 0.02;
    for (let i = 0; i < n; i++) {
      const f = china * r.to(0.97, 1.03), v = r.to(0.35, 1);
      L.push([t, gain(modes(0.3, sr, [[f, 0.045, 0.7], [f * 2.32, 0.035, 0.5], [f * 3.87, 0.02, 0.3], [r.to(5200, 6100), 0.03, 0.22]], 0.0005), v)]);
      t += r() < 0.35 ? r.to(0.07, 0.13) : r.to(0.2, 0.5);
    }
    if (r() < 0.6) L.push([t, gain(modes(0.4, sr, [[china * 0.62, 0.07, 1], [china * 1.49, 0.05, 0.6], [china * 2.4, 0.03, 0.3], [310, 0.03, 0.8]], 0.0008), 1.1)]);
    return series(sr, t + 0.5, L);
  } },
  // the morning's news from a small radio on a shelf: one who reads, one who reports, a signal between; nobody can say what about
  'radio.news': { n: 2, loop: true, whole: true, level: -39, ref: 1.6, reach: 26, sr: VOICE, make(sr, r) {
    const sec = 21, o = secs(sec, sr);
    let t = 0.2;
    for (let i = 0; t < sec - 2.5; i++) {
      const who = i % 3 === 2 ? 'man' : 'woman', len = min(r.to(2.6, 4.4), sec - 0.6 - t);
      add(o, talk(sr, r, { who, sec: len, mood: 0.32, polite: 0.1, pace: 1.12 }), t * sr, 0.9);
      t += len + r.to(0.25, 0.6);
      if (i === 2) { for (const [q, f] of [[0, 784], [0.18, 1047]]) add(o, modes(0.8, sr, [[f, 0.25, 0.25], [2 * f, 0.12, 0.08]], 0.002), (t + q) * sr); t += 1; }
    }
    return small(o, sr, 380, 3300, 1.6);
  } },
  // a kiln fired with wood: the draught roars low in the mouth, the logs crackle, now and then one snaps or slides down
  'fire.kiln': { loop: true, level: -31, ref: 3, reach: 70, make: (sr, r) => {
    const sec = 13, snap = (f, a, q) => shape(filter(white(0.02 * sr, r), sr, 'band', f, 1.1), (t) => a * exp(-t * q) * ss(0, 0.0003, t), sr);
    const g = round(sr, sec, 10, (k, put) => {
      for (let j = 0; j < 26; j++) put(snap(r.to(900, 4200), r.to(0.08, 0.3), r.to(500, 1100)), r() * sec, 1);
      // they come in bursts
      for (let t = r() * sec, i = 0; i < 9; i++, t += r.to(0.01, 0.09)) put(snap(r.to(1200, 3000), r.to(0.2, 0.7), 420), t, 1);
      if (k % 5 === 0) put(modes(0.2, sr, [[r.to(210, 290), 0.05, 0.9], [r.to(560, 700), 0.03, 0.5]], 0.0008), r() * sec, 0.5);
    });
    return g.map((d) => {
      const p = r() * 9, roar = noiseLoop(sr, r, sec, brown, ['low', 340, 0.6], ['high', 55]);
      return add(slow(gain(roar, 0.14 / rms(roar)), (t) => 1 + 0.3 * sin((TAU * 3 * t) / sec + p) + 0.18 * sin((TAU * 17 * t) / sec), sr), gain(d, 1.8));
    });
  } },
  'wok.clank': { n: 6, level: -33, ref: 2, reach: 40, make(sr, r) {
    const L = [], f = r.to(900, 1500);
    for (let i = 0, t = 0, k = r.int(2, 5); i < k; i++, t += r.to(0.11, 0.24)) L.push([t, knock(sr, r, 0.35, [[f, 0.16, 0.5], [f * 2.32, 0.2, 0.35], [f * 3.9, 0.12, 0.22], [f * 5.6, 0.07, 0.12]], 0.25, 5000), r.to(0.4, 1)]);
    return series(sr, 1.5, L);
  } },
  // green papaya in a clay mortar: pok, pok, pok
  'mortar': { n: 5, level: -30, ref: 2, reach: 60, make(sr, r) {
    const L = [], f = r.to(230, 290);
    for (let i = 0, t = 0, k = r.int(4, 9); i < k; i++, t += r.to(0.27, 0.36)) L.push([t, knock(sr, r, 0.2, [[f * r.to(0.96, 1.04), 0.07, 1], [f * 1.9, 0.04, 0.45], [f * 3.4, 0.02, 0.2]], 0.35, 1600), r.to(0.6, 1)]);
    return series(sr, 3.6, L);
  } },
  'knife': { n: 4, level: -34, ref: 2, reach: 35, make(sr, r) {
    const L = [], f = r.to(420, 560);
    for (let i = 0, t = 0, k = r.int(5, 14); i < k; i++, t += r.to(0.1, 0.15)) L.push([t, knock(sr, r, 0.09, [[f, 0.035, 0.8], [f * 2.4, 0.02, 0.4]], 0.5, 4200), r.to(0.5, 1)]);
    return series(sr, 2.2, L);
  } },
  // the noodle boy goes ahead of the cart and beats two pieces of bamboo
  'bamboo.clack': { n: 3, level: -29, ref: 4, reach: 160, make(sr, r) {
    const L = [], f = r.to(980, 1200);
    for (const [i, t] of [0, 0.19, 0.38, 0.76, 0.95, 1.14, 1.52].entries()) L.push([t + r.to(0, 0.012), knock(sr, r, 0.12, [[f, 0.05, 1], [f * 1.52, 0.04, 0.4], [f * 2.7, 0.02, 0.25]], 0.3, 5000), i % 3 ? 0.7 : 1]);
    return series(sr, 1.8, L);
  } },
  // the ice-cream man's hand bell
  'hand.bell': { n: 3, level: -31, ref: 4, reach: 150, make(sr, r) {
    const L = [], f = r.to(1750, 2150);
    for (let i = 0, t = 0; i < 9; i++, t += r.to(0.13, 0.17)) L.push([t, bronze(sr, r, 0.9, f, [[1, 0.7, 0.8], [2.4, 0.4, 0.35], [3.9, 0.2, 0.15]], 2), i % 2 ? 0.6 : 1]);
    return series(sr, 2.4, L);
  } },
  // one stroke of a broom of palm ribs
  'broom.stroke': { n: 6, level: -33, ref: 2, reach: 30, make: (sr, r) =>
    shape(filter(white(0.75 * sr, r), sr, 'band', r.to(2200, 3000), 0.6), (t) => ss(0, 0.28, t) * ss(0.72, 0.4, t) * (0.7 + 0.3 * sin(TAU * r.to(52, 66) * t)), sr) },
  // a stool of plastic pushed back over stone: it stutters, then stands
  'stool.drag': { n: 5, level: -35, ref: 2, reach: 34, make(sr, r) {
    const d = secs(0.9, sr), long = r.to(0.25, 0.5), f = r.to(340, 480);
    for (let t = 0; t < long; t += r.to(0.011, 0.02)) add(d, modes(0.05, sr, [[f, 0.014, 0.7], [f * 2.3, 0.008, 0.5], [f * 4.4, 0.004, 0.3]], 0.0005), t * sr, r.to(0.3, 0.8) * sin(PI * cl((t + 0.03) / (long + 0.06))));
    return add(d, modes(0.12, sr, [[f * 0.7, 0.03, 1], [f * 1.8, 0.015, 0.5]], 0.001), (long + 0.1) * sr, 0.7);
  } },
  // a city bus comes to a stand: the drum brakes groan low, then the air goes out with a sigh
  'bus.sigh': { n: 4, level: -21, ref: 5, reach: 120, make(sr, r) {
    const d = secs(1.7, sr), f = r.to(210, 260);
    add(d, harmonics(0.45, sr, (t) => f * (1 - 0.22 * t), [1, 0.6, 0.5, 0.25, 0.15], (t) => ss(0, 0.12, t) * ss(0.45, 0.3, t) * (0.7 + 0.3 * sin(TAU * 31 * t))), 0, 0.16);
    return add(d, shape(sweep(white(1.2 * sr, r), sr, 'band', (i) => 3400 * 0.35 ** (i / (1.2 * sr)), 0.6), (t) => ss(0, 0.012, t) * exp(-t * 3.4) * ss(1.2, 0.9, t), sr), 0.42 * sr);
  } },
  // two leaves of its door fold by compressed air: a puff, the rubber edges, the stop
  'bus.doors': { n: 4, level: -25, ref: 4, reach: 80, make(sr, r) {
    const d = secs(1.5, sr);
    add(d, shape(filter(white(0.5 * sr, r), sr, 'band', 2300, 0.7), (t) => ss(0, 0.01, t) * exp(-t * 7) * ss(0.5, 0.4, t), sr), 0, 0.8);
    add(d, shape(filter(pink(0.8 * sr, r), sr, 'band', 520, 0.8), (t) => ss(0, 0.2, t) * ss(0.8, 0.6, t), sr), 0.12 * sr, 0.5);
    for (const t of [0.86, 0.95]) add(d, knock(sr, r, 0.25, [[r.to(150, 180), 0.05, 1], [r.to(400, 470), 0.03, 0.6], [1250, 0.012, 0.2]], 0.3, 1500), t * sr, r.to(0.6, 1));
    return d;
  } },
  'broom': { n: 4, level: -37, ref: 2, reach: 30, make(sr, r) {
    const L = [];
    for (let i = 0; i < 4; i++) L.push([i * r.to(0.62, 0.72), shape(filter(white(0.4 * sr, r), sr, 'band', 2600, 0.6), (t) => ss(0, 0.12, t) * ss(0.4, 0.2, t) * (0.7 + 0.3 * sin(TAU * 60 * t)), sr)]);
    return series(sr, 2.9, L);
  } },
  'aircon': { loop: true, level: -38, ref: 2, reach: 25, sr: 32000, make: (sr, r) => {
    const d = noiseLoop(sr, r, 6, pink, ['low', 700, 0.5], ['peak', 230, 2, 6]);
    return add(d, harmonics(6, sr, () => 50, [0.1, 1, 0.12, 0.5, 0.05, 0.22, 0.03, 0.1], (t) => 1 + 0.08 * sin(TAU * t)).subarray(0, d.length), 0, 0.05);
  } },
  'bottles': { n: 4, level: -34, ref: 2, reach: 35, make(sr, r) {
    const L = [];
    for (let i = 0, t = 0; i < r.int(2, 5); i++, t += r.to(0.05, 0.2)) { const f = r.to(1900, 3300); L.push([t, modes(0.5, sr, [[f, 0.28, 0.6], [f * 1.7, 0.18, 0.4], [f * 2.9, 0.1, 0.2]]), r.to(0.4, 1)]); }
    return series(sr, 1.2, L);
  } },
  'shop.door': { n: 1, level: -32, ref: 3, reach: 40, make: (sr) => series(sr, 1.8, [[0, glock(sr, 659)], [0.18, glock(sr, 988)], [0.42, glock(sr, 831)]]) },
  'school.bell': { n: 1, level: -27, ref: 15, reach: 400, make: (sr, r) => { const L = []; for (let i = 0; i < 44; i++) L.push([i * 0.065, modes(0.5, sr, [[1130, 0.3, 0.6], [2710, 0.25, 0.4], [4230, 0.12, 0.2]]), 1 - i * 0.004]); return series(sr, 3.6, L); } },

  // ---- temples ----
  'temple.bell': { n: 5, level: -25, ref: 8, reach: 900, make(sr, r, k) {
    const f = [392, 440, 494, 330, 523][k % 5] * r.to(0.98, 1.02);
    return add(bronze(sr, r, 6, f, [[0.5, 6.5, 0.22], [1, 5, 0.8], [1.21, 3.6, 0.4], [1.52, 2.6, 0.32], [2.02, 2.8, 0.6], [2.67, 1.7, 0.36], [3.1, 1.3, 0.3], [4.3, 0.8, 0.22], [5.6, 0.45, 0.14], [7.1, 0.25, 0.08]]), filter(shape(white(0.05 * sr, r), (t) => exp(-t * 120), sr), sr, 'low', 2400), 0, 0.15);
  } },
  'temple.gong': { n: 3, level: -24, ref: 8, reach: 900, make(sr, r) {
    const f = r.to(112, 140), d = bronze(sr, r, 9, f, [[1, 9, 1], [1.5, 5, 0.18], [2.01, 6, 0.42], [2.98, 3.5, 0.2], [4.1, 2, 0.12], [5.3, 1, 0.07]], 0.4);
    return shape(d, (t) => 1 - 0.55 * exp(-t / 0.05), sr);
  } },
  'temple.drum': { n: 3, level: -22, ref: 8, reach: 900, make(sr, r) {
    const f = r.to(66, 80), d = harmonics(1.8, sr, (t) => f * (1 + 0.35 * exp(-t * 22)), [1, 0.1], (t) => ss(0, 0.004, t) * exp(-t * 3.4));
    add(d, modes(0.8, sr, [[f * 1.59, 0.7, 0.35], [f * 2.14, 0.5, 0.25], [f * 2.65, 0.35, 0.18], [f * 3.6, 0.2, 0.1]]));
    return add(d, filter(shape(white(0.1 * sr, r), (t) => exp(-t * 70), sr), sr, 'low', 900), 0, 0.6);
  } },
  // small bells with a tin leaf under the eaves: the wind plays them
  'temple.chimes': { loop: true, level: -39, ref: 6, reach: 90, make: (sr, r) => round(sr, 17, 9, (k, put) => {
    const f = 2100 * pow(2, r.to(0, 1.1)), b = bronze(sr, r, 1.6, f, [[1, 1.5, 0.8], [2.32, 0.8, 0.25], [3.85, 0.4, 0.1]], 1.6);
    for (let j = 0; j < 4; j++) { let t = r() * 17; for (let i = 0, m = r.int(1, 6); i < m; i++, t += r.to(0.09, 0.4)) put(b, t, r() ** 1.5 * 0.9 + 0.05); }
  }) },
  // the evening chant, all on one note but for small steps, one breathing while the others go on; syllables, never a word
  'temple.chant': { loop: true, beat: true, level: -33, ref: 12, reach: 330, sr: 32000, make(sr, r) {
    const sec = 21, f = 116, beat = 0.27, plan = [];
    // what they sing together: long and short syllables, now and then a tone up or a third down
    for (let t = 0; t < sec - 0.2;) { const long = r.is(0.35), end = plan.length % 13 === 12, d = beat * (end ? 4 : long ? 2 : 1); plan.push([t, min(d, sec - t), end ? 0 : r.weigh([[0, 7], [2, 2.2], [-3, 1.4]]), r.pick('aaaiuoeOA'.split(''))]); t += d; }
    return round(sr, sec, 7, (k, put) => {
      const own = f * pow(2, r.to(-0.14, 0.14) / 12) * (k === 5 ? 2 : 1), size = r.to(0.94, 1.06), a = r.to(0.5, 1), hold = r.int(9, 14);
      let part = [], from = 0;
      const out = () => { if (part.length) put(sing(sr, r, part, { who: k === 5 ? 'child' : 'man', size, soft: 0.65, vibrato: 0.08, glide: 0.09 }), from, a * (k === 5 ? 0.25 : 1)); part = []; };
      plan.forEach(([t, d, st, v], i) => {
        if (!part.length) from = t - 0.05;
        const breath = i % hold === (k * 3) % hold;
        part.push({ t: t - from + r.to(-0.012, 0.012), d: breath ? d * 0.55 : d - 0.004, f: own * pow(2, st / 12), v: 0.7, vowel: v, on: r.is(0.5) ? 'n' : r.is(0.4) ? 'l' : '' });
        if (breath || i === plan.length - 1) out();
      });
    });
  } },

  // ---- horns ----
  'horn.scooter': { loop: true, short: 0.22, level: -25, ref: 3, reach: 160, make: (sr) => filter(horn(sr, [412], REED), sr, 'band', 1700, 0.7) },
  'horn.car': { loop: true, short: 0.32, level: -21, ref: 4, reach: 300, make: (sr) => filterLoop(horn(sr, [415, 522], REED), sr, 'peak', 2300, 0.8, 6) },
  'horn.tuktuk': { loop: true, short: 0.28, level: -23, ref: 4, reach: 220, make: (sr) => filterLoop(horn(sr, [349], REED, 0.12), sr, 'peak', 1900, 1, 7) },
  'horn.truck': { loop: true, short: 0.7, level: -18, ref: 6, reach: 600, make: (sr) => filterLoop(horn(sr, [185, 233, 277], REED), sr, 'peak', 1100, 0.8, 4) },
  'horn.bus': { loop: true, short: 0.5, level: -20, ref: 6, reach: 450, make: (sr) => filterLoop(horn(sr, [262, 330], REED), sr, 'peak', 1300, 0.8, 4) },
  'horn.boat': { loop: true, short: 1.6, level: -19, ref: 12, reach: 1500, make: (sr) => filterLoop(horn(sr, [147, 185], REED, 0.03), sr, 'low', 1400, 0.7) },
  'horn.ship': { loop: true, short: 4, level: -18, ref: 30, reach: 5000, make: (sr) => filterLoop(horn(sr, [74, 111], REED, 0.03), sr, 'low', 800, 0.7) },
  'horn.train': { loop: true, short: 1.5, level: -17, ref: 15, reach: 2500, make: (sr) => filterLoop(horn(sr, [311, 370, 466], REED, 0.04), sr, 'low', 2600, 0.7) },
  'horn.bell': { n: 3, level: -29, ref: 3, reach: 80, make: (sr, r) => { const L = [], f = r.to(1900, 2200); for (let i = 0; i < 4; i++) L.push([i * 0.045 + (i > 1 ? 0.16 : 0), modes(0.9, sr, [[f, 0.8, 0.7], [f * 1.52, 0.5, 0.35], [f * 2.8, 0.25, 0.2]]), i % 2 ? 0.6 : 1]); return series(sr, 1.2, L); } },
  // somewhere in the traffic, streets away: two short, one long
  'horn.far': { n: 6, level: -36, ref: 60, reach: 900, sr: VOICE, make(sr, r) {
    const F = r.pick([[415, 522], [392, 494], [330], [440, 554], [349], [262, 330]]), L = [], h = filter(horn(sr, F, REED), sr, 'low', 1300);
    let t = 0;
    for (let i = 0, k = r.int(1, 3); i < k; i++) { const d = r.pick([0.09, 0.14, 0.3, 0.55]); L.push([t, shape(h.slice(0, d * sr), (q) => ss(0, 0.012, q) * ss(d, d - 0.03, q), sr)]); t += d + r.to(0.07, 0.16); }
    return series(sr, t + 0.1, L);
  } },

  // ---- rails, ships, planes ----
  // wheels over joints, one bogie after the other; play it faster the faster the train
  'rail.joints': { loop: true, level: -27, ref: 6, reach: 500, make(sr, r) {
    const sec = 4.8, d = noiseLoop(sr, r, sec, brown, ['low', 480, 0.5], ['high', 40]), h = noiseLoop(sr, r, sec, pink, ['band', 1500, 0.7]);
    add(gain(d, 0.5), h, 0, 0.35);
    for (let i = 0; i < 4; i++) for (const [q, a] of [[0, 1], [0.085, 0.8], [0.5, 0.55], [0.585, 0.45]]) addLoop(d, knock(sr, r, 0.3, [[88, 0.16, 1], [410, 0.06, 0.35], [1230, 0.05, 0.16], [2870, 0.04, 0.07]], 0.4, 1800), (i + q) * 1.2 * sr, a * r.to(0.85, 1.1) * 0.9);
    return d;
  } },
  // the same from inside, windows open: the joints come up through the floor, everything that is loose answers them
  'rail.aboard': { loop: true, beat: true, level: -26, make(sr, r) {
    const sec = 9.6, o = both(() => { const d = noiseLoop(sr, r, sec, brown, ['low', 300, 0.5], ['high', 45]); return add(gain(d, 0.38), noiseLoop(sr, r, sec, pink, ['band', 1100, 0.5]), 0, 0.17); });
    for (let i = 0; i < 8; i++) for (const [q, a, c] of [[0, 1, 0], [0.09, 0.85, 0], [0.62, 0.5, 1], [0.71, 0.42, 1]]) {
      const t = (i + q) * 1.2, w = r.to(0.6, 0.8) * a;
      const k = knock(sr, r, 0.4, [[78, 0.13, 1], [165, 0.12, 1.1], [390, 0.08, 1], [880, 0.06, 0.7], [2300, 0.05, 0.3]], 0.35, 2200);
      addLoop(o[c], k, t * sr, w); addLoop(o[1 - c], k, (t + 0.0004) * sr, w * 0.72);
      // a shutter, a latch, a table
      for (let j = 0, n = r.int(1, 4); j < n; j++) addLoop(o[r.int(0, 1)], knock(sr, r, 0.12, [[r.to(700, 1500), 0.04, 0.5], [r.to(1900, 3600), 0.025, 0.35]], 0.5, 5200), (t + r.to(0.015, 0.16)) * sr, r.to(0.05, 0.24) * a);
    }
    return o;
  } },
  'rail.fans': { loop: true, level: -40, sr: 32000, make: (sr, r) => {
    const d = noiseLoop(sr, r, 6, pink, ['band', 520, 0.5]);
    return slow(d, (t) => 1 + 0.22 * sin(TAU * (32 / 6) * t) + 0.12 * sin(TAU * (45 / 6) * t), sr);
  } },
  'rail.squeal': { loop: true, level: -32, ref: 8, reach: 260, make: (sr, r) => { const d = noiseLoop(sr, r, 5, white, ['band', 2650, 22]); return add(gain(d, 3), harmonics(5, sr, (t) => 2650 + 12 * sin(TAU * 0.6 * t), [1, 0.2], (t) => 0.6 + 0.3 * sin(TAU * 0.4 * t)).subarray(0, d.length), 0, 0.1); } },
  'rail.diesel': { loop: true, level: -25, ref: 8, reach: 900, sr: 32000, make(sr, r) {
    // twelve slow cylinders and a turbine above them
    const sec = 5, d = noiseLoop(sr, r, sec, brown, ['low', 300, 0.7]);
    add(d, harmonics(sec, sr, () => 48, [1, 0.6, 0.9, 0.35, 0.5, 0.2, 0.25, 0.12, 0.1, 0.06], (t) => 0.8 + 0.2 * sin(TAU * 4 * t)).subarray(0, d.length), 0, 0.22);
    return add(d, harmonics(sec, sr, (t) => 1460 + 8 * sin(TAU * 0.4 * t), [1, 0.15]).subarray(0, d.length), 0, 0.012);
  } },
  'rail.electric': { loop: true, level: -28, ref: 8, reach: 400, make(sr, r) {
    const sec = 4, d = noiseLoop(sr, r, sec, brown, ['low', 420, 0.5]);
    add(gain(d, 0.9), noiseLoop(sr, r, sec, pink, ['band', 1300, 1.1]), 0, 0.3);
    for (const [m, a] of [[1, 1], [2, 0.6], [5, 0.28], [7, 0.1]]) add(d, harmonics(sec, sr, () => 290 * m, [1, 0, 0.11]).subarray(0, d.length), 0, a * 0.05);
    return d;
  } },
  // the trains of the city (js/sound/metro.js): the note of the inverter at 510 hertz, pressed and a little rough, with the hum of the coils
  // under it; and steel on steel over a hollow bridge of concrete, without a joint
  'metro.whine': { loop: true, level: -32, ref: 7, reach: 320, make(sr, r) {
    const sec = 4, d = secs(sec, sr);
    for (const [f, a] of [[510, 1], [507.5, 0.35], [512.5, 0.35], [1020, 0.42], [1530, 0.2], [2040, 0.16], [2550, 0.06], [255, 0.3]]) { const p = r() * TAU; for (let i = 0; i < d.length; i++) d[i] += a * sin((TAU * f * i) / sr + p); }
    return add(gain(d, 0.2), noiseLoop(sr, r, sec, pink, ['band', 510, 9]), 0, 0.25);
  } },
  'metro.wheels': { loop: true, level: -25, ref: 8, reach: 420, make(sr, r) {
    const sec = 7, d = noiseLoop(sr, r, sec, brown, ['low', 260, 0.6], ['high', 38]);
    add(gain(d, 0.9), noiseLoop(sr, r, sec, pink, ['band', 820, 0.8]), 0, 0.55);
    add(d, noiseLoop(sr, r, sec, pink, ['band', 2400, 1.2]), 0, 0.16);
    return slow(d, (t) => 1 + 0.12 * sin(TAU * (9 / 7) * t) + 0.08 * sin(TAU * (16 / 7) * t), sr);
  } },
  // the cold air out of the ceiling, and the hum of what makes it
  'metro.air': { loop: true, level: -35, sr: 32000, make: (sr, r) => both(() => {
    const sec = 6, d = noiseLoop(sr, r, sec, pink, ['band', 640, 0.45], ['low', 3800, 0.6]);
    add(gain(d, 0.6), harmonics(sec, sr, () => 100, [1, 0.7, 0.2, 0.25, 0, 0.1]).subarray(0, d.length), 0, 0.035);
    return slow(d, (t) => 1 + 0.06 * sin(TAU * (2 / 6) * t), sr);
  }) },
  // two notes as the doors open, and a row of short ones before they shut; four notes before a train comes, going down
  'metro.tone': { n: 2, level: -30, ref: 3.5, reach: 70, make(sr, r, k) {
    const beep = (f, sec) => shape(harmonics(sec, sr, () => f, [1, 0.22, 0.12]), (t) => ss(0, 0.008, t) * ss(sec, sec - 0.05, t), sr);
    return k % 2 ? series(sr, 2.4, [0, 1, 2, 3, 4, 5].map((i) => [0.02 + i * 0.38, beep(i % 2 ? 1175 : 1480, 0.17)])) : series(sr, 1.1, [[0.02, beep(1397, 0.36)], [0.44, beep(1047, 0.5)]]);
  } },
  'metro.chime': { n: 1, level: -28, ref: 6, reach: 160, make: (sr) => series(sr, 3.2, [[0, glock(sr, 988)], [0.3, glock(sr, 784)], [0.6, glock(sr, 880)], [0.9, glock(sr, 587)]]) },
  'crossing.bell': { loop: true, level: -26, ref: 6, reach: 350, make: (sr, r) => { const d = secs(1.2, sr), b = [modes(1, sr, [[940, 0.8, 0.8], [2210, 0.5, 0.4], [3900, 0.2, 0.2]]), modes(1, sr, [[890, 0.8, 0.7], [2100, 0.5, 0.35], [3700, 0.2, 0.2]])]; for (let i = 0; i < 4; i++) addLoop(d, b[i % 2], i * 0.3 * sr); return d; } },
  'station.chime': { n: 1, level: -30, ref: 6, reach: 160, make: (sr) => series(sr, 3.4, [[0, glock(sr, 523)], [0.36, glock(sr, 784)], [0.72, glock(sr, 698)], [1.08, glock(sr, 1047)]]) },
  'station.speaker': { n: 4, level: -31, ref: 6, reach: 130, sr: VOICE, make: (sr, r) => small(talk(sr, r, { who: 'woman', sec: 5, mood: 0.35, polite: 1, pace: 0.9 }), sr, 380, 3600, 1) },
  // a train at the platform (js/sound/platform.js): the brakes let go of their air, doors of steel, the guard's whistle with a pea in it, and
  // the pull that runs from coupling to coupling when it leaves
  'rail.hiss': { n: 3, level: -25, ref: 5, reach: 180, make(sr, r) {
    const sec = r.to(1.1, 1.7), d = shape(filter(white(sec * sr, r), sr, 'high', 1500, 0.6), (t) => ss(0, 0.012, t) * (exp(-t * 2.4) + 0.12) * ss(sec, sec - 0.12, t), sr);
    return add(filter(d, sr, 'low', 7600, 0.6), knock(sr, r, 0.12, [[310, 0.05, 0.7], [1150, 0.03, 0.4]], 0.5), (sec - 0.13) * sr, 0.35);
  } },
  'rail.door': { n: 5, level: -25, ref: 3, reach: 120, make(sr, r) {
    const d = secs(1.1, sr), at = r.to(0.22, 0.42);
    add(d, shape(filter(pink(at * sr, r), sr, 'band', r.to(500, 900), 0.8), (t) => ss(0, 0.06, t) * (0.6 + 0.4 * sin(TAU * 23 * t)), sr), 0, 0.5);
    add(d, knock(sr, r, 0.6, [[r.to(84, 104), 0.22, 1], [r.to(205, 240), 0.16, 0.8], [r.to(430, 520), 0.12, 0.45], [r.to(980, 1300), 0.07, 0.25], [r.to(2100, 2700), 0.03, 0.12]], 0.6), at * sr, 1);
    return add(d, knock(sr, r, 0.12, [[1700, 0.04, 0.4], [2900, 0.03, 0.3]], 0.4), (at + r.to(0.05, 0.09)) * sr, 0.3); // the latch
  } },
  'rail.jerk': { n: 4, level: -25, ref: 5, reach: 260, make(sr, r) {
    const d = secs(1, sr);
    for (const [t, g] of [[0, 0.5], [r.to(0.05, 0.1), 1], [r.to(0.2, 0.3), 0.25]])
      add(d, knock(sr, r, 0.7, [[r.to(120, 160), 0.2, 0.9], [r.to(330, 420), 0.24, 0.7], [r.to(760, 960), 0.2, 0.45], [r.to(1500, 1900), 0.12, 0.25], [r.to(2700, 3400), 0.05, 0.1]], 0.6), t * sr, g);
    return d;
  } },
  // a pony before a carriage: a shod hoof on the road, a hollow clop with a click of iron in it
  'hoof.road': { n: 8, level: -29, ref: 4, reach: 140, make(sr, r, k) {
    const f = r.to(620, 760) * (k & 1 ? 1.12 : 1), d = modes(0.16, sr, [[f, 0.02, 1], [f * 1.62, 0.013, 0.6], [f * 2.9, 0.007, 0.35], [165, 0.022, 0.6]], 0.0009);
    add(d, modes(0.12, sr, [[r.to(3300, 4100), 0.012, 0.16], [r.to(5200, 6000), 0.007, 0.08]], 0.0003));
    return add(d, shape(filter(pink(0.05 * sr, r), sr, 'band', 1300, 0.7), (t) => ss(0, 0.001, t) * exp(-t * 120), sr), 0, 0.3);
  } },
  // the small brass bells of the harness, shaken at each step
  'harness.bells': { n: 6, level: -37, ref: 3, reach: 90, make(sr, r) {
    const d = secs(0.6, sr);
    for (const f of [2140, 2480, 2890, 3310]) for (let i = 0, t = r.to(0, 0.03); i < 3; i++, t += r.to(0.035, 0.08)) {
      const q = f * r.to(0.997, 1.003);
      add(d, modes(0.4, sr, [[q, 0.12, 0.5], [q * 1.51, 0.07, 0.3], [q * 2.62, 0.035, 0.14]], 0.0004), t * sr, r.to(0.25, 1) / (1 + i));
    }
    return d;
  } },
  // four wooden wheels with a band of rubber: a low rumble, spokes and springs that tick and creak
  'carriage.wheels': { loop: true, level: -39, ref: 3, reach: 60, make(sr, r) {
    const d = noiseLoop(sr, r, 8, pink, ['band', 240, 0.6], ['low', 1400]);
    for (let i = 0; i < 22; i++) addLoop(d, modes(0.09, sr, [[r.to(380, 460), 0.02, 0.6], [r.to(900, 1150), 0.01, 0.4]], 0.001), ((i + r.to(-0.1, 0.1)) / 22) * 8 * sr, r.to(0.05, 0.3));
    return d;
  } },
  // the volunteer at a school crossing: two short ones, blown softly, so that nobody jumps
  'whistle.school': { n: 4, level: -26, ref: 3, reach: 130, make(sr, r) {
    const f = r.to(2050, 2300), hz = r.to(30, 36), blow = (sec) => {
      const d = whistle(sr, [[0, f * 0.94], [0.05, f], [sec - 0.06, f], [sec, f * 0.93]], { env: [0.03, 0.06], bright: 0.08, trill: [hz, 0.03] });
      return shape(d, (t) => 0.68 + 0.32 * sin(TAU * hz * t), sr);
    };
    return series(sr, 0.9, [[0, blow(0.2), 0.9], [0.33, blow(0.26)]]);
  } },
  'whistle.guard': { n: 3, level: -22, ref: 3, reach: 320, make(sr, r) {
    const f = r.to(2350, 2700), hz = r.to(34, 42), long = r.to(0.75, 1.05), blow = (sec) => {
      const d = whistle(sr, [[0, f * 0.93], [0.05, f], [sec - 0.06, f * 1.01], [sec, f * 0.9]], { env: [0.02, 0.05], bright: 0.16, trill: [hz, 0.035] });
      shape(d, (t) => 0.62 + 0.38 * sin(TAU * hz * t), sr);
      return add(d, shape(filter(white(d.length, r), sr, 'band', f * 1.1, 1.2), (t) => ss(0, 0.02, t) * ss(sec, sec - 0.05, t), sr), 0, 0.12);
    };
    return series(sr, long + 0.45, [[0, blow(0.22), 0.8], [0.34, blow(long)]]);
  } },
  // the voice under the roof: nobody understands it, as everywhere; horns along the platform say the same a little later
  'station.announce': { n: 6, level: -24, ref: 7, reach: 190, sr: VOICE, make(sr, r) {
    const said = series(sr, 8.4, [[0, talk(sr, r, { who: 'woman', sec: r.to(3.4, 4.2), mood: 0.3, polite: 0, pace: 0.88 })], [r.to(4.3, 4.6), talk(sr, r, { who: 'woman', sec: r.to(2.6, 3.4), mood: 0.35, polite: 1, pace: 0.86 })]]),
      horn = small(said, sr, 430, 3500, 1.3), d = secs(9.2, sr);
    for (const [t, g] of [[0, 1], [0.17, 0.4], [0.36, 0.22], [0.58, 0.1]]) add(d, horn, t * sr, g);
    return d;
  } },
  // the masts of the villages (js/sound/masts.js): three short tunes of our own on a cheap electric chime, and the headman, whom nobody
  // understands; what a horn of tin makes of both: no lows, no highs, a rasp in the middle
  'mast.tune': { n: 3, level: -13, ref: 45, reach: 2300, sr: VOICE, make(sr, r, k) {
    const f = (s) => 494 * pow(2, s / 12), T = [[0, 5, 3, 10, 7], [7, 3, 5, 0, -2], [5, 10, 7, 12, 3]][(k ?? 0) % 3], D = [0, 0.42, 0.63, 1.26, 1.68];
    return tin(series(sr, 4.6, T.map((s, i) => [D[i], glock(sr, f(s)), i === 4 ? 1 : 0.8])), sr, r);
  } },
  'mast.murmur': { n: 6, level: -11, ref: 45, reach: 2300, sr: VOICE, make(sr, r) {
    const a = r.to(3.2, 4), b = a + r.to(0.5, 0.9), man = (sec, polite) => talk(sr, r, { who: 'man', sec, mood: 0.22, polite, pace: 0.8 });
    return tin(series(sr, 9, [[0.05, man(a, 0)], [b, man(r.to(2.6, 3.6), 1), 0.92]]), sr, r);
  } },
  // Maeklong: poles knocked out of their feet, cloth gathered up, a cart run back on its little rails; and all of it let down again
  'awning.fold': { n: 6, level: -30, ref: 2.5, reach: 60, make(sr, r) {
    const d = secs(1.7, sr), cloth = (sec, f) => shape(filter(pink(sec * sr, r), sr, 'band', f, 0.6), (t) => ss(0, sec * 0.3, t) * ss(sec, sec * 0.6, t) * (0.6 + 0.4 * sin(TAU * r.to(5, 8) * t)), sr);
    add(d, knock(sr, r, 0.25, [[r.to(380, 620), 0.06, 1], [r.to(1100, 1700), 0.04, 0.5]], 0.5), 0.02 * sr, 0.7);
    add(d, cloth(r.to(0.5, 0.9), r.to(1500, 2600)), 0.12 * sr, 1.1);
    const roll = shape(filter(brown(0.8 * sr, r), sr, 'band', 260, 0.8), (t) => ss(0, 0.1, t) * ss(0.8, 0.6, t) * (0.55 + 0.45 * sin(TAU * 13 * t)), sr);
    add(d, roll, r.to(0.3, 0.6) * sr, 0.9);
    return add(d, knock(sr, r, 0.2, [[r.to(240, 340), 0.07, 1], [r.to(700, 1000), 0.04, 0.4]], 0.4), r.to(1.2, 1.4) * sr, 0.6);
  } },
  'awning.open': { n: 6, level: -30, ref: 2.5, reach: 60, make(sr, r) {
    const d = secs(1.5, sr), flap = (t) => ss(0, 0.02, t) * exp(-t * 9);
    add(d, shape(filter(brown(0.8 * sr, r), sr, 'band', 260, 0.8), (t) => ss(0, 0.1, t) * ss(0.8, 0.6, t) * (0.55 + 0.45 * sin(TAU * 13 * t)), sr), 0, 0.8);
    add(d, shape(filter(pink(0.5 * sr, r), sr, 'low', r.to(1800, 2800), 0.7), flap, sr), r.to(0.5, 0.7) * sr, 1.3);
    return add(d, knock(sr, r, 0.25, [[r.to(380, 620), 0.07, 1], [r.to(1100, 1700), 0.04, 0.5]], 0.5), r.to(0.95, 1.15) * sr, 0.8);
  } },
  // a shutter of steel slats comes down over its drum: each slat knocks on the rail, faster and faster, and the bar strikes the step; and up again
  'shutter.down': { n: 3, level: -20, ref: 3, reach: 100, make: (sr, r) => slats(sr, r, 1) },
  'shutter.up': { n: 3, level: -23, ref: 3, reach: 90, make: (sr, r) => slats(sr, r, -1) },
  // folding leaves of an old front, one pulled out after the other, and the bolt
  'shutter.boards': { n: 3, level: -27, ref: 2.5, reach: 60, make(sr, r) {
    const d = secs(2.4, sr), n = r.int(5, 7);
    add(d, shape(filter(pink(1.8 * sr, r), sr, 'band', 620, 0.8), (t) => ss(0, 0.15, t) * ss(1.8, 1.5, t) * (0.5 + 0.5 * sin(TAU * 5.5 * t)), sr), 0, 0.35);
    for (let i = 0; i < n; i++) add(d, knock(sr, r, 0.2, [[r.to(210, 300), 0.08, 1], [r.to(560, 760), 0.05, 0.5], [r.to(1300, 1700), 0.02, 0.2]], 0.3, 2200), ((i + r.to(0.2, 0.7)) / n) * 1.75 * sr, r.to(0.4, 0.8));
    return add(d, knock(sr, r, 0.3, [[640, 0.05, 0.7], [1900, 0.07, 0.4], [170, 0.1, 0.8]], 0.4), 1.95 * sr, 0.9);
  } },
  // forty bamboo sticks in a tall cup, shaken with both hands until one slides out and falls on the floor
  'sticks.shake': { n: 3, level: -33, ref: 3, reach: 45, make(sr, r) {
    const n = r.int(16, 24), gap = r.to(0.19, 0.23), end = n * gap, d = secs(end + 1, sr);
    const tick = () => modes(0.06, sr, [[r.to(1500, 3400), 0.012, 0.6], [r.to(3800, 6200), 0.007, 0.35]], 0.0006);
    for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) add(d, tick(), (i * gap + 0.02 * r() + k * 0.008 * r.to(0.4, 1.6)) * sr, r.to(0.15, 0.5) * mix(0.6, 1, i / n));
    for (const [t, a] of [[0.12, 1], [0.21, 0.5], [0.27, 0.3], [0.31, 0.18]]) add(d, modes(0.12, sr, [[2100, 0.03, 0.7], [4700, 0.015, 0.3]], 0.0006), (end + t) * sr, a);
    return d;
  } },
  // two halves of wood, round on one side: they fall on tiles, rock and come to rest
  'blocks.fall': { n: 4, level: -32, ref: 3, reach: 45, make(sr, r) {
    const d = secs(1.1, sr);
    for (const [f, from] of [[r.to(880, 960), 0.02], [r.to(1010, 1120), r.to(0.03, 0.09)]])
      for (let t = from, gap = r.to(0.13, 0.17), a = 1; gap > 0.018; t += gap, gap *= 0.62, a *= 0.55) add(d, modes(0.14, sr, [[f, 0.035, 0.8], [f * 2.6, 0.018, 0.4], [f * 5.1, 0.008, 0.2]], 0.0005), t * sr, a);
    return d;
  } },
  // a lift of glass: two notes where it stops, the second up at the top (k 1) and down in the street (k 0); a motor and a rope on the way
  'lift.ding': { n: 2, level: -33, ref: 2, reach: 35, make: (sr, r, k) => { const d = secs(1.6, sr), bell = (f) => modes(1.3, sr, [[f, 0.9, 0.7], [f * 2.01, 0.4, 0.2], [f * 3.02, 0.2, 0.08]], 0.002); add(d, bell(k ? 988 : 1245), 0); return add(d, bell(k ? 1245 : 988), 0.32 * sr); } },
  'lift.hum': { loop: true, level: -38, ref: 2, reach: 35, make(sr, r) {
    const sec = 4, d = secs(sec, sr);
    for (const [f, a] of [[50, 0.5], [100, 1], [200, 0.45], [300, 0.25], [612, 0.12]]) { const p = r() * TAU; for (let i = 0; i < d.length; i++) d[i] += a * sin((TAU * f * i) / sr + p); }
    return add(gain(d, 0.2), noiseLoop(sr, r, sec, pink, ['band', 1400, 0.6]), 0, 0.5);
  } },
  'doors.slide': { n: 2, level: -32, ref: 3, reach: 40, make(sr, r) { const d = shape(filter(pink(1.1 * sr, r), sr, 'band', 900, 0.8), (t) => ss(0, 0.1, t) * ss(1, 0.8, t), sr); return add(d, knock(sr, r, 0.2, [[140, 0.12, 1], [520, 0.05, 0.3]], 0.4), 0.88 * sr, 0.8); } },
  'plane.jet': { loop: true, level: -15, ref: 60, reach: 6000, make(sr, r) {
    return both(() => { const d = noiseLoop(sr, r, 8, pink, ['low', 1500, 0.5], ['peak', 210, 0.7, 6]), p = r() * 9; add(d, noiseLoop(sr, r, 8, white, ['band', 2900, 9]), 0, 0.12); return slow(d, (t) => 1 + 0.16 * sin((TAU * 3 * t) / 8 + p) + 0.1 * sin((TAU * 7 * t) / 8 + p), sr); });
  } },
  'plane.prop': { loop: true, level: -24, ref: 25, reach: 2500, make: (sr, r) => { const d = noiseLoop(sr, r, 5, pink, ['low', 1300]); return add(gain(d, 0.3), harmonics(5, sr, () => 84, REED, (t) => 0.8 + 0.2 * sin(TAU * 1.4 * t)).subarray(0, d.length), 0, 0.2); } },
  'heli': { loop: true, level: -22, ref: 25, reach: 2500, make(sr, r) { const d = noiseLoop(sr, r, 4, pink, ['low', 900]); shape(d, (t) => 0.2 + (0.5 + 0.5 * sin(TAU * 11.5 * t)) ** 6, sr); return add(d, harmonics(4, sr, () => 23, [1, 0.8, 0.7, 0.5, 0.4, 0.3, 0.2, 0.1], (t) => 0.3 + (0.5 + 0.5 * sin(TAU * 11.5 * t)) ** 5).subarray(0, d.length), 0, 0.4); } },

  // ---- fairs ----
  'rocket.rise': { n: 3, level: -28, ref: 15, reach: 700, make: (sr, r) => { const d = r.to(1, 1.5), f = r.to(1500, 2300); return add(whistle(sr, [[0, f * 0.8], [d * 0.5, f * 1.2], [d, f]], { env: [0.05, 0.4], bright: 0.2, trill: [14, 0.02] }), shape(filter(white(d * sr, r), sr, 'high', 2500), (t) => 0.3 * ss(0, 0.05, t) * ss(d, d * 0.5, t), sr)); } },
  'rocket.burst': { n: 4, level: -21, ref: 60, reach: 4000, make: (sr, r) => {
    const d = secs(3, sr);
    add(d, shape(filter(brown(sr, r), sr, 'low', 420), (t) => ss(0, 0.002, t) * exp(-t * 7), sr), 0, 1.4);
    add(d, shape(filter(white(0.4 * sr, r), sr, 'low', 2600), (t) => ss(0, 0.001, t) * exp(-t * 22), sr), 0, 0.5);
    for (let i = 0; i < 70; i++) add(d, shape(filter(white(0.02 * sr, r), sr, 'band', r.to(2000, 6000), 1.5), (t) => exp(-t * 330) * ss(0, 0.0008, t), sr), (0.35 + r() ** 1.4 * 2.2) * sr, 0.14 * r());
    return d;
  } },
  firecrackers: { n: 3, level: -19, ref: 10, reach: 900, make: (sr, r) => { const L = []; for (let i = 0, t = 0; i < 46; i++, t += r.to(0.02, 0.1)) L.push([t, shape(filter(white(0.09 * sr, r), sr, 'low', r.to(2500, 7000)), (q) => ss(0, 0.0006, q) * exp(-q * 75), sr), r.to(0.3, 1)]); return series(sr, 3.6, L); } },
};
function glock(sr, f) {
  return modes(
    1.6,
    sr,
    [
      [f, 1.5, 0.8],
      [f * 2, 0.8, 0.14],
      [f * 3.01, 0.5, 0.1],
      [f * 5.4, 0.12, 0.05],
    ],
    0.002,
  );
}
/* prettier-ignore */
function hello(sr, r, who) {
  // the tune of the greeting: low, low, level, and the polite ending
  const f = { man: 122, woman: 215 }[who] * r.to(0.92, 1.1), st = (s) => f * pow(2, s / 12), m = who === 'man';
  return sing(sr, r, [
    { t: 0.03, d: 0.13, f: st(-1.5), v: 0.7, vowel: 'a', on: 'n' },
    { t: 0.18, d: 0.16, f: st(-2.5), v: 0.8, vowel: 'a' },
    { t: 0.36, d: 0.34, f: st(0.5), v: 0.9, vowel: 'i', on: 'l' },
    { t: 0.76, d: m ? 0.16 : 0.42, f: st(m ? 2.5 : 0), v: 0.75, vowel: 'a', from: st(m ? 1 : 4.5) },
  ], { who, soft: 0.45, vibrato: 0, glide: 0.05 });
}
/* prettier-ignore */
function laugh(sr, r, who) {
  const f = { man: 150, woman: 290, child: 390 }[who] * r.to(0.9, 1.15), v = r.pick(['a', 'a', 'e', 'o']), N = [], k = r.int(4, 8);
  for (let i = 0; i < k; i++) N.push({ t: 0.05 + i * 0.19, d: 0.085, f: f * (1.18 - i * 0.05) * r.to(0.96, 1.04), v: 0.9 - i * 0.08, vowel: v, from: f * 1.35 });
  return sing(sr, r, N, { who, soft: 0.7, vibrato: 0, glide: 0.03 });
}
/* prettier-ignore */
function shout(sr, r, who) {
  const f = { man: 190, woman: 340 }[who] * r.to(0.9, 1.1), two = r.is(0.5);
  return sing(sr, r, two
    ? [{ t: 0.03, d: 0.14, f, v: 0.9, vowel: 'o' }, { t: 0.2, d: 0.4, f: f * 1.25, v: 1, vowel: 'a', to: 'i', from: f }]
    : [{ t: 0.03, d: r.to(0.35, 0.6), f: f * 1.2, v: 1, vowel: r.pick(['e', 'E', 'o']), to: 'i', from: f * 1.5 }], { who, soft: 0.15, vibrato: 0, glide: 0.06 });
}
/* prettier-ignore */
function vendor(sr, r, times = 1) {
  const who = r.pick(['man', 'woman', 'woman']), f = { man: 175, woman: 270 }[who] * r.to(0.92, 1.1), st = [0, 2, 4, 7, 9], k = r.int(3, 6), N = [],
    tune = Array.from({ length: k }, (_, i) => [i === k - 1 ? r.to(0.8, 1.3) : r.pick([0.17, 0.17, 0.3]), i === k - 1 ? r.pick([0, 4]) : r.pick(st), r.pick('aaiueoEO'.split(''))]);
  let t = 0.05;
  for (let q = 0; q < times; q++, t += 0.5) for (const [d, s, v] of tune) { N.push({ t, d: d - 0.02, f: f * pow(2, s / 12), v: 0.9, vowel: v, on: r.is(0.5) ? 'l' : 'n' }); t += d; }
  return sing(sr, r, N, { who, soft: 0.25, vibrato: 0.25, turn: 0.4, glide: 0.06 });
}
/* prettier-ignore */
function tele(sr, r, sec) {
  const d = secs(sec, sr), music = [0, 4, 7, 11, 9, 7, 4, 2];
  for (let t = r.to(0, 1); t < sec - 1.5;) { const s = min(r.to(1.6, 4.2), sec - t - 0.4), v = talk(sr, r, { who: r.pick(['man', 'woman', 'woman']), sec: s, mood: r.to(0.55, 1) }); add(d, v, t * sr, 0.9); t += s + r.to(0.1, 0.9); }
  // under it a cheap keyboard, holding its breath with the story
  for (let i = 0; i < sec; i += 2) for (const m of [0, 4, 7]) add(d, slow(harmonics(2, sr, () => 220 * pow(2, (music[(i / 2 + r.int(0, 1)) % 8] + m) / 12), [1, 0.4, 0.2, 0.1]), (t) => sin(PI * cl(t / 2)), sr), i * sr, 0.035);
  return small(d, sr, 380, 3000, 1.2);
}
