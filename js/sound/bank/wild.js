// Animals of the air, the grass and the forest. Each entry makes one sound out of chance numbers r and the sample rate sr.
//   n: how many different ones there are, loop: goes on without a seam, level: how loud (LUFS) at `ref` metres, reach: metres
import { TAU, cl, mix, ss, white, filter, shape, add, harmonics, drive } from '../dsp.js';
import { whistle, cry, series, round } from './tools.js';
const { sin, exp, PI, pow, min, max, abs, floor } = Math;
// a voice among trees: the air takes the high notes, trunks and leaves send the rest back late and in pieces
function smear(d, sr, r, far) {
  const o = new Float32Array(d.length + sr * 0.9);
  filter(d, sr, 'low', mix(7000, 2600, far), 0.6);
  add(o, d, 0, mix(1, 0.45, far));
  for (let i = 0; i < 16; i++) {
    const t = 0.03 + 0.75 * r() ** 1.6;
    add(o, d, t * sr, r.sign() * mix(0.12, 0.34, far) * exp(-t * 4.2));
  }
  return o;
}
// all equally loud to begin with
function level(d) {
  let p = 0;
  for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i]));
  for (let i = 0; i < d.length; i++) d[i] *= 0.5 / (p || 1);
  return d;
}
/* prettier-ignore */
export const wild = {
  // ---- birds ----
  // the koel of every hot-season dawn: ko-EL, ko-EL, higher and louder until it breaks off
  'bird.koel': { n: 4, level: -28, ref: 25, reach: 500, make(sr, r) {
    const k = r.int(6, 9), L = [];
    let t = 0, f = r.to(860, 960);
    for (let i = 0; i < k; i++) {
      const q = i / k;
      L.push([t, whistle(sr, [[0, f * 0.98], [0.1, f], [0.14, f * 0.93]], { env: [0.03, 0.05], bright: 0.06 }), 0.45 + 0.3 * q]);
      L.push([t + 0.17, whistle(sr, [[0, f * 1.02], [0.13, f * 1.3], [0.3, f * 1.36], [0.4, f * 1.22]], { env: [0.04, 0.12], bright: 0.1 }), 0.5 + 0.5 * q]);
      t += mix(1.05, 0.72, q);
      f *= r.to(1.035, 1.065);
    }
    return series(sr, t + 0.2, L);
  } },
  'bird.bulbul': { n: 6, level: -31, ref: 8, reach: 130, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(3, 6); i < k; i++) {
      const f = r.to(1900, 3100), d = r.to(0.07, 0.16);
      L.push([t, whistle(sr, [[0, f * r.to(0.85, 1.2)], [d * 0.4, f * r.to(1, 1.3)], [d, f * r.to(0.75, 1.05)]], { bright: 0.16 }), r.to(0.5, 1)]);
      t += d + r.to(0.03, 0.09);
    }
    return series(sr, t + 0.1, L);
  } },
  'bird.myna': { n: 5, level: -31, ref: 8, reach: 120, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(4, 8); i < k; i++) {
      const w = r();
      if (w < 0.35) {
        const f = r.to(700, 1200);
        L.push([t, cry(sr, r, [[0, f], [0.05, f * 1.25], [0.13, f * 0.8]], { form: [[2100, 2, 1], [3400, 3, 0.6]], rough: [140, 0.6], noise: 0.3 }), 0.6]);
        t += 0.2;
      } else if (w < 0.75) {
        const f = r.to(1500, 2700);
        L.push([t, whistle(sr, [[0, f], [0.12, f * r.to(0.7, 1.4)]], { bright: 0.25 }), 0.6]);
        t += 0.17;
      } else {
        for (let j = 0; j < 4; j++) L.push([t + j * 0.045, whistle(sr, [[0, 3300], [0.02, 2200]], { env: [0.002, 0.012] }), 0.4]);
        t += 0.24;
      }
      t += r.to(0, 0.12);
    }
    return series(sr, t + 0.1, L);
  } },
  // the black-winged stilt over its water: sharp, quick, like a small dog of glass
  'bird.stilt': { n: 5, level: -31, ref: 10, reach: 220, make(sr, r) {
    const L = [], f = r.to(1950, 2350);
    let t = 0;
    for (let i = 0, k = r.int(3, 11); i < k; i++, t += r.to(0.17, 0.26))
      L.push([t, cry(sr, r, [[0, f * 0.82], [0.02, f * 1.12], [0.08, f * 0.9]], { form: [[2300, 2, 1], [4400, 2, 0.5]], rough: [90, 0.25], noise: 0.12 }), r.to(0.6, 1)]);
    return series(sr, t + 0.2, L);
  } },
  // plovers and sandpipers on the mud: two thin notes, the second higher, or a trill
  'bird.wader': { n: 5, level: -35, ref: 8, reach: 160, make(sr, r) {
    const f = r.to(2500, 3100), L = [];
    if (r.is(0.45)) for (let i = 0, k = r.int(5, 9); i < k; i++) L.push([i * 0.075, whistle(sr, [[0, f * 1.12], [0.045, f * 0.94]], { env: [0.006, 0.02], bright: 0.1 }), 1 - i / (k + 4)]);
    else for (let i = 0, k = r.int(1, 3); i < k; i++) L.push([i * 0.7, whistle(sr, [[0, f * 0.8], [0.09, f * 0.84]], { env: [0.01, 0.03], bright: 0.08 }), 0.7], [i * 0.7 + 0.13, whistle(sr, [[0, f * 0.95], [0.16, f * 1.15]], { env: [0.01, 0.06], bright: 0.08 }), 1]);
    return series(sr, 2.6, L);
  } },
  'bird.sparrow': { n: 6, level: -36, ref: 6, reach: 70, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(1, 5); i < k; i++) {
      const f = r.to(3300, 4300);
      L.push([t, whistle(sr, [[0, f * 1.35], [0.025, f], [0.07, f * 1.25], [0.095, f * 0.95]], { env: [0.006, 0.03], bright: 0.18 }), r.to(0.5, 1)]);
      t += r.to(0.16, 0.42);
    }
    return series(sr, t + 0.12, L);
  } },
  // zebra dove, kept in a cage at many a front door
  'bird.dove': { n: 4, level: -32, ref: 8, reach: 140, make(sr, r) {
    const f = r.to(820, 980),
      L = [[0, whistle(sr, [[0, f * 1.05], [0.2, f * 0.96]], { env: [0.03, 0.05], trill: [38, 0.05], bright: 0.05 }), 0.6]];
    let t = 0.27;
    for (let i = 0, k = r.int(4, 7); i < k; i++, t += 0.125)
      L.push([t, whistle(sr, [[0, f * 0.94], [0.03, f * 1.03], [0.085, f * 0.95]], { env: [0.012, 0.04], bright: 0.05 }), 1 - i * 0.08]);
    return series(sr, t + 0.1, L);
  } },
  'bird.spotted': { n: 3, level: -31, ref: 10, reach: 200, make(sr, r) {
    const f = r.to(480, 560), L = [];
    let t = 0;
    for (let i = 0, k = r.int(3, 4); i < k; i++, t += 1.02) {
      L.push([t, whistle(sr, [[0, f], [0.1, f * 1.04]], { env: [0.03, 0.04], bright: 0.1 }), 0.5]);
      L.push([t + 0.16, whistle(sr, [[0, f * 1.04], [0.12, f * 1.16], [0.36, f * 1.08]], { env: [0.04, 0.08], bright: 0.12, trill: [24, 0.025] }), 1]);
      L.push([t + 0.56, whistle(sr, [[0, f * 1.02], [0.2, f * 0.94]], { env: [0.04, 0.09], bright: 0.08 }), 0.6]);
    }
    return series(sr, t, L);
  } },
  // the coppersmith: a small hammer, twice a second, for minutes on end
  'bird.barbet': { n: 3, level: -34, ref: 15, reach: 260, make(sr, r) {
    const f = r.to(700, 860), gap = r.to(0.46, 0.56), k = r.int(12, 20), L = [];
    for (let i = 0; i < k; i++)
      L.push([i * gap, whistle(sr, [[0, f * 0.97], [0.03, f], [0.13, f * 0.985]], { env: [0.014, 0.07], bright: 0.14 }), min(1, 0.4 + i * 0.2)]);
    return series(sr, k * gap, L);
  } },
  // a green barbet of the hills: tu-ka-ruk, tu-ka-ruk
  'bird.hill': { n: 4, level: -31, ref: 20, reach: 350, make(sr, r) {
    const f = r.to(880, 1080), L = [], k = r.int(5, 11), gap = r.to(0.5, 0.62);
    for (let i = 0; i < k; i++) {
      L.push([i * gap, whistle(sr, [[0, f * 0.95], [0.07, f]], { env: [0.012, 0.03], bright: 0.1 }), 0.6]);
      L.push([i * gap + 0.12, whistle(sr, [[0, f * 1.02], [0.05, f * 0.98]], { env: [0.01, 0.02], bright: 0.1 }), 0.5]);
      L.push([i * gap + 0.21, whistle(sr, [[0, f * 1.1], [0.05, f * 1.2], [0.15, f * 1.1]], { env: [0.015, 0.05], bright: 0.14 }), 1]);
    }
    return series(sr, k * gap, L);
  } },
  // something hidden in the forest that sings a slow phrase
  'bird.forest': { n: 7, level: -33, ref: 12, reach: 240, make(sr, r) {
    const L = [], k = r.int(3, 6), f = r.to(1400, 3200), down = r.to(0.84, 1.08);
    let t = 0;
    for (let i = 0; i < k; i++) {
      const d = r.to(0.12, 0.38), g = f * pow(down, i) * r.to(0.97, 1.03);
      L.push([t, whistle(sr, [[0, g * r.to(0.9, 1.05)], [d * 0.3, g], [d, g * r.to(0.86, 1.06)]], { env: [0.025, 0.08], bright: 0.05, trill: r.is(0.3) ? [r.to(18, 34), 0.03] : null }), r.to(0.6, 1)]);
      t += d + r.to(0.05, 0.22);
    }
    return series(sr, t + 0.1, L);
  } },
  'bird.nightjar': { n: 3, level: -34, ref: 14, reach: 260, make(sr, r) {
    const f = r.to(620, 760), gap = r.to(0.62, 0.95), k = r.int(8, 18), L = [];
    for (let i = 0; i < k; i++)
      L.push([i * gap, cry(sr, r, [[0, f * 1.12], [0.03, f], [0.1, f * 0.82]], { form: [[f, 4, 1], [f * 2.1, 5, 0.4]], env: [0.004, 0.07], noise: 0.15, top: 8 })]);
    return series(sr, k * gap, L);
  } },
  'bird.owl': { n: 3, level: -35, ref: 15, reach: 260, make(sr, r) {
    const f = r.to(560, 700);
    return whistle(sr, [[0, f * 1.04], [0.08, f * 1.03], [0.28, f * 0.9]], { env: [0.04, 0.12], bright: 0.04 });
  } },
  'bird.hornbill': { n: 3, level: -28, ref: 25, reach: 500, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(4, 8); i < k; i++, t += r.to(0.35, 0.6))
      L.push([t, cry(sr, r, [[0, 390], [0.06, 520], [0.25, 430]], { form: [[900, 3, 1], [1700, 3, 0.8], [2900, 4, 0.3]], rough: [60, 0.35], noise: 0.12 }), r.to(0.6, 1)]);
    return series(sr, t + 0.1, L);
  } },
  // the flame in the mouth of a paper lantern: a soft flutter of hot air, and the paper that fills
  'flame.breath': { n: 5, level: -36, ref: 1.2, reach: 14, make(sr, r) {
    const sec = r.to(2.8, 3.8), n = sr * sec, w = r.to(7, 11), a = r.to(0, TAU), b = r.to(0, TAU);
    const low = filter(filter(white(n, r), sr, 'low', 420, 0.6), sr, 'high', 70, 0.7),
      d = shape(low, (t) => (0.6 + 0.4 * sin(TAU * w * t + a + 2 * sin(TAU * 1.3 * t + b))) * sin(PI * cl(t / sec)) ** 0.8, sr);
    for (let i = 0; i < 9; i++) {
      const s = r.to(0.03, 0.09);
      add(d, shape(filter(white(sr * s, r), sr, 'band', r.to(1800, 4200), 0.9), (t) => sin(PI * cl(t / s)), sr), sr * r.to(0.2, sec - 0.3), r.to(0.03, 0.12));
    }
    return d;
  } },
  // the wings of a great hornbill that crosses overhead: no other bird is heard so far by its feathers alone, a slow heavy breath like a steam engine
  // a million bats on their way out: leathery wings, each a flutter, all together a rushing that swells and thins
  'bats.wings': { loop: true, level: -29, ref: 32, reach: 420, make(sr, r) {
    const sec = 9, n = sec * sr, d = new Float32Array(n), far = filter(white(n, r), sr, 'band', 900, 0.5);
    const p = [r() * TAU, r() * TAU, r() * TAU];
    for (let i = 0; i < n; i++) {
      const u = (TAU * i) / n;
      d[i] = far[i] * (0.55 + 0.2 * sin(3 * u + p[0]) + 0.15 * sin(7 * u + p[1]) + 0.1 * sin(17 * u + p[2]));
    }
    for (let k = 0; k < 520; k++) { // single ones near by, some eleven strokes a second
      const at = floor(r() * n), rate = r.to(9, 13), f = r.to(700, 1900), len = floor(r.to(0.25, 0.6) * sr), a = r.to(0.15, 0.6), b = filter(white(len, r), sr, 'band', f, 1.1);
      for (let i = 0; i < len; i++) d[(at + i) % n] += a * b[i] * sin((PI * i) / len) * max(0, sin((TAU * rate * i) / sr)) ** 3;
    }
    const edge = floor(0.2 * sr); // the seam of the noise underneath
    for (let i = 0; i < edge; i++) { const q = i / edge; d[i] = d[i] * q + d[n - edge + i] * (1 - q); }
    return d.subarray(0, n - edge);
  } },
  // what of their calls people hear: dry, high, over at once, two or three in a row
  'bats.call': { n: 6, level: -43, ref: 10, reach: 80, make: (sr, r) => series(sr, 0.3, Array.from({ length: r.int(1, 3) }, (_, i) => [0.05 * i + 0.01 * r(), harmonics(0.02, sr, ((f) => (t) => f - 90000 * t)(r.to(8200, 10500)), [1, 0.1], (t) => ss(0, 0.002, t) * ss(0.02, 0.008, t)), r.to(0.4, 1)])) },
  'bird.wings': { n: 2, level: -28, ref: 12, reach: 320, make(sr, r) {
    const L = [], every = r.to(0.4, 0.46), n = 17;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), near = exp(-(((q - 0.5) / 0.23) ** 2)), // it comes and goes
        f = mix(760, 560, q) * r.to(0.95, 1.05);
      const down = add(filter(white(sr * 0.34, r), sr, 'band', f, 1.1), filter(white(sr * 0.34, r), sr, 'band', f * 2.3, 1.4), 0, 0.35);
      L.push([i * every, shape(down, (t) => sin(PI * cl(t / 0.3)) ** 1.6, sr), 0.08 + 0.92 * near]);
      // the feathers close again on the way up: shorter, higher, softer
      const up = filter(white(sr * 0.14, r), sr, 'band', f * 1.9, 1.2);
      L.push([i * every + 0.25, shape(up, (t) => sin(PI * cl(t / 0.13)) ** 2, sr), (0.08 + 0.92 * near) * 0.28]);
    }
    return series(sr, n * every + 0.4, L);
  } },
  'bird.rooster': { n: 5, level: -24, ref: 12, reach: 420, make(sr, r) {
    const f = r.to(430, 540), end = r.to(0.75, 1.25),
      o = { form: [[1150, 2.2, 1], [2300, 3, 0.8], [3500, 4, 0.3]], noise: 0.05, top: 24, tilt: 0.9, env: [0.02, 0.03] };
    return series(sr, 0.8 + end, [
      [0, cry(sr, r, [[0, f * 0.9], [0.1, f * 1.15], [0.17, f]], o), 0.55],
      [0.22, cry(sr, r, [[0, f * 1.25], [0.12, f * 1.5], [0.17, f * 1.4]], o), 0.8],
      [0.43, cry(sr, r, [[0, f * 1.5], [0.12, f * 1.95], [0.3, f * 1.85]], o), 1],
      [0.76, cry(sr, r, [[0, f * 1.9], [0.2, f * 1.8], [end * 0.6, f * 1.45], [end, f * 0.95]], { ...o, env: [0.03, end * 0.5], rough: [27, 0.12] }), 0.95],
    ]);
  } },
  'bird.hen': { n: 5, level: -35, ref: 4, reach: 40, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(2, 6); i < k; i++, t += r.to(0.16, 0.5)) {
      const f = r.to(330, 430);
      L.push([t, cry(sr, r, [[0, f], [0.04, f * 1.2], [0.1, f * 0.8]], { form: [[900, 3, 1], [1900, 3, 0.6]], env: [0.008, 0.05], noise: 0.25 }), r.to(0.5, 1)]);
    }
    return series(sr, t + 0.12, L);
  } },
  'bird.duck': { n: 4, level: -31, ref: 6, reach: 90, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(2, 6); i < k; i++, t += r.to(0.2, 0.3))
      L.push([t, cry(sr, r, [[0, 260], [0.04, 300], [0.15, 230]], { form: [[1100, 3, 1], [2300, 3, 0.7]], env: [0.01, 0.06], rough: [75, 0.6], noise: 0.25 }), 1 - i * 0.1]);
    return series(sr, t + 0.1, L);
  } },
  // wings of a flock going up
  'bird.flap': { n: 4, level: -33, ref: 4, reach: 50, make(sr, r) {
    const L = [];
    for (let i = 0; i < 26; i++) {
      const w = filter(white(sr * 0.05, r), sr, 'band', r.to(500, 1500), 0.8);
      L.push([0.02 + i * 0.045 * r.to(0.7, 1.3), shape(w, (t) => sin(PI * cl(t / 0.05)) ** 2, sr), (1 - i / 28) * r.to(0.4, 1)]);
    }
    return series(sr, 1.5, L);
  } },

  // ---- reptiles, frogs, beasts ----
  // to-KAY, to-KAY: it winds itself up with a rattle, calls five to eight times, and runs down
  'gecko.tokay': { n: 4, level: -27, ref: 6, reach: 160, make(sr, r) {
    const L = [], p = r.to(0.92, 1.08), k = r.int(5, 8);
    let t = 0;
    for (let i = 0; i < 9; i++, t += 0.075)
      L.push([t, cry(sr, r, [[0, 150 * p], [0.03, 120 * p]], { form: [[700, 3, 1], [1900, 4, 0.5]], env: [0.003, 0.02], noise: 0.5 }), 0.1 + i * 0.03]);
    t += 0.35;
    for (let i = 0; i < k; i++) {
      const tired = i / k, g = p * (1 - 0.08 * tired);
      L.push([t, cry(sr, r, [[0, 330 * g], [0.05, 520 * g], [0.13, 470 * g]], { form: [[980, 4, 1], [2100, 4, 0.5]], env: [0.008, 0.04], noise: 0.08 }), 0.8]);
      L.push([t + 0.2, cry(sr, r, [[0, 420 * g], [0.06, 470 * g], [0.34, 230 * g]], { form: [[850, 3, 1], [1600, 4, 0.6], [2700, 5, 0.25]], env: [0.012, 0.12], rough: [85, 0.35], noise: 0.14 }), 1 - 0.35 * tired]);
      t += mix(0.86, 1.25, tired);
    }
    return series(sr, t, L);
  } },
  'gecko.house': { n: 5, level: -36, ref: 3, reach: 40, make(sr, r) {
    const L = [], k = r.int(5, 9), f = r.to(2300, 2900);
    for (let i = 0; i < k; i++) {
      const c = whistle(sr, [[0, f * 1.5], [0.008, f], [0.03, f * 0.8]], { env: [0.0015, 0.022], bright: 0.4 });
      L.push([i * 0.17 * (1 + i * 0.015), c, 0.6 + 0.4 * sin((PI * (i + 1)) / (k + 1))]);
    }
    return series(sr, k * 0.2, L);
  } },
  'dog.bark': { n: 8, level: -26, ref: 6, reach: 260, make(sr, r) {
    const f = r.to(260, 520), L = [];
    let t = 0;
    for (let i = 0, k = r.int(1, 4); i < k; i++, t += r.to(0.26, 0.42)) {
      const d = r.to(0.11, 0.17);
      L.push([t, cry(sr, r, [[0, f * 0.8], [d * 0.3, f * 1.25], [d, f * 0.7]], { form: [[f * 2.2, 2, 1], [1500, 2.5, 0.8], [2800, 4, 0.3]], env: [0.008, d * 0.5], rough: [70, 0.35], noise: 0.35, tilt: 0.8 }), r.to(0.7, 1)]);
    }
    return series(sr, t + 0.1, L);
  } },
  // when one begins, the whole soi howls
  'dog.howl': { n: 3, level: -30, ref: 10, reach: 420, make(sr, r) {
    const f = r.to(330, 480), d = r.to(1.8, 3.2);
    return cry(sr, r, [[0, f * 0.7], [0.35, f * 1.25], [d * 0.6, f * 1.2], [d, f * 0.8]], { form: [[f * 1.2, 2, 1], [f * 2.5, 3, 0.4], [2200, 5, 0.08]], env: [0.15, 0.6], noise: 0.05, shaky: 0.02 });
  } },
  'dog.whine': { n: 3, level: -36, ref: 3, reach: 40, make: (sr, r) =>
    whistle(sr, [[0, 700], [0.2, r.to(900, 1200)], [0.55, 640]], { env: [0.05, 0.15], bright: 0.35, trill: [9, 0.03] }) },
  // mi - a - ow: the mouth opens and closes again, the pitch goes with it
  'cat.meow': { n: 6, level: -32, ref: 4, reach: 60, make(sr, r) {
    const f = r.to(430, 640), d = r.to(0.42, 0.95), o = r.to(0.35, 0.55) * d, top = r.to(1.12, 1.4), ask = r.is(0.3) ? 1.15 : 0.72;
    return cry(sr, r, [[0, f * 0.85], [d * 0.22, f * top], [d * 0.6, f * top * 0.94], [d, f * ask]], {
      form: [[[[0, 520], [o * 0.5, 800], [o, 1250], [d * 0.75, 980], [d, 560]], 2.6, 1], [[[0, 2500], [o * 0.5, 2300], [o, 1900], [d, 1000]], 3.5, 0.75], [3700, 5, 0.3], [5600, 4, 0.14]],
      amp: [[0, 0.35], [o, 1], [d, 0.35]], env: [0.04, 0.18], noise: 0.05, tilt: 0.95, shaky: 0.014 });
  } },
  'monkey.chatter': { n: 4, level: -30, ref: 7, reach: 130, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(4, 11); i < k; i++, t += r.to(0.08, 0.19)) {
      const f = r.to(620, 980);
      L.push([t, cry(sr, r, [[0, f * 1.2], [0.03, f * 1.5], [0.09, f]], { form: [[1900, 2, 1], [3300, 3, 0.6]], env: [0.006, 0.04], rough: [110, 0.5], noise: 0.25 }), r.to(0.4, 1)]);
    }
    return series(sr, t + 0.1, L);
  } },
  // the white-handed gibbon greets the morning: long rising whoops that quicken and fall away, heard over kilometres
  gibbon: { n: 3, level: -27, ref: 90, reach: 1800, make(sr, r) {
    const L = [], f = r.to(520, 600);
    let t = 0;
    for (let i = 0; i < 3; i++, t += 1.5) L.push([t, whistle(sr, [[0, f * 0.95], [0.5, f * 1.12], [1, f * 1.3]], { env: [0.12, 0.25], bright: 0.14 }), 0.5 + i * 0.1]);
    for (let i = 0; i < 7; i++) {
      const q = i / 6, d = mix(1.5, 0.8, q);
      L.push([t, whistle(sr, [[0, f * mix(1.05, 1.3, q)], [d * 0.6, f * mix(1.6, 2.1, q)], [d, f * mix(1.75, 2, q)]], { env: [0.1, 0.2], bright: 0.12 }), 0.75 + 0.25 * sin(PI * q)]);
      t += d + 0.12;
    }
    for (let i = 0; i < 3; i++, t += 1.1) L.push([t, whistle(sr, [[0, f * 1.8], [0.9, f * (1.2 - 0.1 * i)]], { env: [0.08, 0.35], bright: 0.1 }), 0.6 - 0.15 * i]);
    return series(sr, t, L);
  } },
  buffalo: { n: 3, level: -28, ref: 6, reach: 260, make(sr, r) {
    const f = r.to(88, 120), d = r.to(1, 1.9);
    return cry(sr, r, [[0, f * 0.8], [d * 0.3, f * 1.2], [d, f * 0.85]], { form: [[380, 3, 1], [820, 4, 0.5], [2100, 5, 0.08]], env: [0.12, 0.4], rough: [23, 0.25], noise: 0.12, top: 26, tilt: 0.7 });
  } },
  cow: { n: 3, level: -27, ref: 7, reach: 380, make(sr, r) {
    const f = r.to(120, 165), d = r.to(1.3, 2.3);
    return cry(sr, r, [[0, f * 0.75], [d * 0.4, f * 1.15], [d * 0.8, f * 1.2], [d, f * 0.9]], { form: [[420, 3, 0.8], [900, 3, 0.8], [2300, 5, 0.12]], env: [0.18, 0.35], noise: 0.06, top: 26, tilt: 0.7 });
  } },
  goat: { n: 3, level: -30, ref: 6, reach: 160, make(sr, r) {
    const f = r.to(300, 420), d = r.to(0.6, 1);
    return cry(sr, r, [[0, f], [d * 0.3, f * 1.1], [d, f * 0.85]], { form: [[900, 2, 1], [1900, 3, 0.8], [3100, 4, 0.3]], env: [0.04, 0.2], rough: [r.to(8, 11), 0.7], noise: 0.06, tilt: 0.7 });
  } },
  // air forced through two metres of trunk: brassy, torn at the edges, breaking into a scream and falling out of it
  'elephant.trumpet': { n: 4, level: -19, ref: 12, reach: 900, make(sr, r) {
    const f = r.to(300, 390), d = r.to(1.1, 2), up = r.to(1.45, 1.75);
    const o = cry(sr, r, [[0, f * 0.7], [0.1, f * 1.15], [0.2, f * up], [d * 0.5, f * up * 1.06], [d * 0.72, f * up * 0.93], [d, f * 0.8]], {
      form: [[[[0, 700], [0.2, 1150], [d * 0.7, 1300], [d, 750]], 1.4, 1], [2300, 1.8, 0.9], [3900, 2.4, 0.5], [5800, 3, 0.2]],
      amp: [[0, 0.4], [0.16, 1], [d * 0.6, 0.9], [d, 0.3]], env: [0.03, 0.3], rough: [r.to(58, 84), 0.55], noise: 0.4, tilt: 0.6, shaky: 0.03 });
    // half the pitch shows through where the folds lose their hold
    add(o, cry(sr, r, [[0, f * 0.4], [0.2, f * up * 0.5], [d * 0.6, f * up * 0.5], [d, f * 0.4]], { form: [[900, 1.2, 1], [2100, 2, 0.5]], amp: [[0, 1], [0.25, 0.25], [d * 0.6, 0.35], [d, 1]], env: [0.03, 0.3], rough: [41, 0.4], noise: 0.2, tilt: 0.6, shaky: 0.03 }), 0, 0.5);
    return drive(o, 2.2);
  } },
  'elephant.rumble': { n: 3, level: -28, ref: 6, reach: 260, make(sr, r) {
    const f = r.to(24, 32), d = r.to(2, 3.4);
    return cry(sr, r, [[0, f], [d * 0.4, f * 1.25], [d, f * 0.9]], { form: [[95, 2, 1], [190, 3, 0.7], [420, 4, 0.2]], env: [0.4, 0.8], rough: [13, 0.3], noise: 0.12, top: 30, tilt: 0.35, shaky: 0.03 });
  } },
  // one tree frog on the bathroom wall: a loud quack, then a few smaller
  'frog.tree': { n: 4, level: -31, ref: 5, reach: 90, make(sr, r) {
    const L = [];
    let t = 0;
    for (let i = 0, k = r.int(1, 4); i < k; i++, t += r.to(0.3, 0.7))
      L.push([t, cry(sr, r, [[0, 190], [0.03, 230], [0.12, 180]], { form: [[1150, 3, 1], [2500, 3, 0.7]], env: [0.004, 0.06], rough: [95, 0.7], noise: 0.45 }), 1 - i * 0.2]);
    return series(sr, t + 0.1, L);
  } },
  // at the very end of the light, in the forest: a trumpet no larger than a thumb
  'cicada.dusk': { n: 4, level: -32, ref: 15, reach: 320, make(sr, r) {
    const f = r.to(1150, 1500), d = r.to(4.5, 7);
    return harmonics(d, sr, (t) => f * (1 + 0.55 * ss(0, d * 0.75, t)) * (1 + 0.008 * sin(TAU * 21 * t)), [1, 0.45, 0.22, 0.1, 0.05],
      (t) => ss(0, 0.8, t) * ss(d, d - 1.6, t) * (0.7 + 0.3 * sin(TAU * (18 + (14 * t) / d) * t)));
  } },

  // ---- choirs that go on: insects and frogs ----
  // the cicadas of the hot hours in town: a band of buzzing between 4 and 9 kHz; each swells and dies by itself, together they shimmer
  'cicada.noon': { loop: true, level: -33, make: (sr, r) => round(sr, 14, 8, (k, put) => {
    const f = r.to(4300, 6100), beat = r.to(95, 150);
    for (let j = 0, n = r.int(1, 2); j < n; j++) {
      const d = r.to(6, 9), p = r() * 9, w = filter(filter(white(d * sr, r), sr, 'band', f, 4), sr, 'high', 3000);
      // the click of the ribs, some hundred times a second, and slower waves of effort
      shape(w, (t) => (0.35 + 0.65 * (0.5 + 0.5 * sin(TAU * beat * t + p)) ** 2) * ss(0, 2.2, t) * ss(d, d - 1.8, t) * (0.8 + 0.2 * sin(TAU * 0.7 * t + p)), sr);
      put(w, r() * 14, r.to(0.5, 1));
    }
  }) },
  // one tree of them, near: a dozen that saw at nearly the same height and never quite in step. fields.js lets it swell and stop
  'cicada.tree': { loop: true, n: 4, level: -30, ref: 9, reach: 230, make(sr, r) {
    const base = r.to(3100, 5200), beat = r.to(70, 130);
    return round(sr, 7, 12, (k, put) => {
      const f = base * r.to(0.96, 1.05), b = beat * r.to(0.94, 1.06), p = r() * 9, d = 7, turns = Math.round(b * d) / d,
        w = filter(filter(white(d * sr, r), sr, 'band', f, 9), sr, 'high', 1800);
      shape(w, (t) => (0.3 + 0.7 * (0.5 + 0.5 * sin(TAU * turns * t + p)) ** 2) * sin(PI * t / d) ** 0.5 * (0.85 + 0.15 * sin(TAU * 1.3 * t + p)), sr);
      put(w, r() * 7, r.to(0.4, 1));
    });
  } },
  // in the forest they ring like glass: nearly a tone round 3 kHz, in long swells
  'cicada.forest': { loop: true, level: -35, make: (sr, r) => round(sr, 16, 11, (k, put) => {
    const f = r.to(2550, 3900), d = r.to(4.5, 9), beat = r.to(28, 62), p = r() * 9,
      e = (t) => ss(0, 1.8, t) * ss(d, d - 1.6, t),
      s = harmonics(d, sr, (t) => f * (1 + 0.012 * sin(TAU * 0.31 * t + p) - 0.05 * ss(d - 1.2, d, t)), [1, 0.22, 0.07], (t) => e(t) * (0.45 + 0.55 * (0.5 + 0.5 * sin(TAU * beat * t)) ** 1.5)),
      w = shape(filter(white(s.length, r), sr, 'band', f * 1.05, 6), (t) => e(t) * (0.5 + 0.5 * sin(TAU * beat * t)), sr);
    put(add(s, w, 0, 1.6), r() * 16, r.to(0.35, 1));
  }) },
  // What a forest is at six in the morning: some forty singers of a dozen kinds, none of them near. Each has its own phrase and comes back to
  // it every few seconds; the further away the duller, the softer and the more the trees have smeared it.
  'chorus.forest': { loop: true, whole: true, level: -39, sr: 32000, make: (sr, r) => round(sr, 23, 26, (k, put) => {
    const far = r() ** 0.7, kind = ['bird.forest', 'bird.forest', 'bird.bulbul', 'bird.forest', 'bird.hill', 'bird.barbet', 'bird.bulbul', 'bird.forest'][k % 8],
      d = smear(wild[kind].make(sr, r), sr, r, far), a = mix(1, 0.16, far) * r.to(0.7, 1) * (kind === 'bird.bulbul' || kind === 'bird.forest' ? 1 : 0.6);
    level(d);
    for (let t = r() * 9, end = t + 21 - d.length / sr; t < end; t += d.length / sr + r.to(1.2, 6)) put(d, t, a * r.to(0.6, 1));
  }) },
  // and the edge of a village: bulbuls, sparrows, doves, mynas, a cock three farms away
  'chorus.village': { loop: true, whole: true, level: -37, sr: 32000, make: (sr, r) => round(sr, 21, 20, (k, put) => {
    const far = r() ** 0.8, kind = ['bird.sparrow', 'bird.bulbul', 'bird.dove', 'bird.myna', 'bird.bulbul', 'bird.sparrow', 'bird.spotted', 'bird.rooster', 'bird.dove', 'bird.sparrow'][k % 10],
      d = smear(wild[kind].make(sr, r), sr, r, kind === 'bird.rooster' ? 1 : far), a = mix(1, 0.18, far) * (kind === 'bird.rooster' ? 0.5 : 1);
    level(d);
    for (let t = r() * 8, end = t + 19 - d.length / sr; t < end; t += d.length / sr + r.to(1, kind === 'bird.rooster' ? 13 : 5)) put(d, t, a * r.to(0.6, 1));
  }) },
  // tree crickets and bush crickets in the wet dark under the leaves: thin steady threads, each at its own height, that swell and stop
  'insect.forest': { loop: true, level: -44, make: (sr, r) => round(sr, 23, 25, (k, put) => {
    // no wing is a tuning fork: the pitch trembles, and half of them are more rasp than tone
    const f = r.pick([r.to(3000, 4200), r.to(4600, 6200), r.to(6300, 8600)]), beat = r.to(34, 88), slowly = r.to(0.35, 1.1), d = r.to(4, 10), p = r() * 9, deep = r.is(0.5) ? 0.9 : 0.4, rasp = r.to(0.5, 1),
      e = (t) => ss(0, 1.3, t) * ss(d, d - 1.1, t) * (0.25 + 0.75 * (0.5 + 0.5 * sin(TAU * beat * t)) ** 2) * (1 - deep * ss(-0.2, 0.6, sin(TAU * slowly * t + p))),
      w = shape(filter(filter(white(d * sr, r), sr, 'band', f, mix(26, 9, rasp)), sr, 'band', f * 1.03, 6), e, sr);
    if (rasp < 0.75) add(w, harmonics(d, sr, (t) => f * (1 + 0.004 * sin(TAU * 0.4 * t + p) + 0.006 * sin(TAU * 7.3 * t)), [1, 0.08], e), 0, 0.07);
    put(w, r() * 23, (r.to(0.2, 1) * 3600) / f);
  }) },
  // field crickets: three or four quick pulses to a chirp, each singer at its own pitch and pace; and the steady trill of the small ones
  cricket: { loop: true, level: -41, make: (sr, r) => round(sr, 11, 17, (k, put) => {
    if (k % 4 === 3) {
      const f = r.to(5600, 7100), q = Math.round(11 * r.to(34, 52)), n = floor(sr * 0.012), g = r.to(0.02, 0.05), p = new Float32Array(n);
      for (let i = 0; i < n; i++) p[i] = sin((PI * i) / n) * sin((TAU * f * i) / sr);
      for (let j = 0; j < q; j++) put(p, (j * 11) / q, g);
      return;
    }
    const f = r.to(4100, 5200), times = Math.round(11 * r.to(1.5, 2.9)), gap = 11 / times, n = floor(r.to(0.014, 0.019) * sr),
      m = r.int(2, 5), a = r() * 0.55 + 0.16, off = r() * gap, p = new Float32Array(n),
      // no metronome: each hurries and tires in its own time, and now and then falls silent for a while
      w = r.int(1, 3), at = r() * 6, late = r.to(0.12, 0.35) * gap * 2, hush = r() * 11, still = r.to(0.4, 2.2);
    for (let i = 0; i < n; i++) p[i] = sin((PI * i) / n) ** 1.3 * sin(TAU * f * (i / sr) * (1 - 0.0012 * (i / n)));
    for (let j = 0; j < times; j++) {
      const t = (off + j * gap + late * sin((TAU * w * j) / times + at) + r.to(-0.02, 0.02) + 11) % 11;
      if (!r.is(0.09) && abs(((t - hush + 16.5) % 11) - 5.5) > still / 2) for (let q = 0; q < m; q++) put(p, t + (q * n * 1.75) / sr, a * (0.75 + 0.08 * q + 0.15 * sin((TAU * 2 * j) / times + at)));
    }
  }) },
  // after the rain: the painted bullfrog's long hollow moan, one answering another
  'frog.bull': { loop: true, level: -32, make: (sr, r) => round(sr, 13, 9, (k, put) => {
    const f = r.to(185, 260), times = Math.round(13 * r.to(0.5, 0.95)), a = r.to(0.3, 1);
    for (let j = 0; j < times; j++) {
      if (r.is(0.12)) continue;
      const d = r.to(0.4, 0.58);
      put(harmonics(d, sr, (t) => f * (1 + 0.1 * (t / d)), [1, 0.55, 0.3, 0.12, 0.05], (t) => sin(PI * cl(t / d)) ** 0.6 * (0.74 + 0.26 * sin(TAU * 31 * t))), ((j + r.to(-0.08, 0.08)) * 13) / times, a);
    }
  }) },
  // paddy frogs: creaking trains of clicks between one and three kilohertz, a whole field of them
  'frog.paddy': { loop: true, level: -34, make: (sr, r) => round(sr, 12, 16, (k, put) => {
    const f = r.to(900, 2700), q = r.to(4, 8), rate = r.to(16, 42), a = r() ** 1.3 + 0.12,
      click = shape(filter(white(sr * 0.022, r), sr, 'band', f, q), (t) => exp(-t * 190) * ss(0, 0.0015, t), sr),
      low = shape(filter(white(sr * 0.022, r), sr, 'band', f * 0.55, q), (t) => exp(-t * 170) * ss(0, 0.0015, t), sr);
    add(click, low, 0, 0.5);
    for (let t = r() * 12, end = t + 11; t < end;) {
      const m = r.int(5, 15);
      for (let j = 0; j < m; j++) put(click, t + j / rate, a * (0.5 + 0.5 * sin((PI * (j + 0.6)) / m)));
      t += m / rate + r.to(0.25, 1.6);
    }
  }) },
};
