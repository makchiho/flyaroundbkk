// Engines: every firing is a push into the exhaust, the pipe rings, the silencer dulls it; beside it the intake breathes, valves tick,
// tyres sing on the road and the wind rushes. Plain arithmetic, run by the audio worklet (worklet.js) and by Node for tests.
import { dice, design } from './dsp.js';
const { exp, max, min, PI, tan, floor, abs, tanh } = Math;
// cyl, stroke: how often it fires; uneven: how different the cylinders are (what makes a tuk-tuk hobble); push: milliseconds a firing lasts;
// pipe: metres of exhaust, ring: how strongly it rings; dull: hertz the silencer lets through at idle and flat out; body: [hz, sharpness,
// loudness] of what hums along; breath: rushing with each firing; tick: valves and chain; knock: diesel; churn: a screw in the water;
// loud: level; tyre: how much of the road one hears; whine: gears and motors, times the turns
/* prettier-ignore */
export const KINDS = {
  scooter:   { cyl: 1, stroke: 4, uneven: 0.05, push: 2.6, pipe: 0.85, ring: 0.5, dull: [900, 3600], body: [[190, 1.6, 0.55], [950, 1.1, 1.3]], breath: 0.4, tick: 0.12, loud: 0.55, tyre: 0.35 },
  bigbike:   { cyl: 4, stroke: 4, uneven: 0.07, push: 1.3, pipe: 0.5, ring: 0.45, dull: [800, 5200], body: [[240, 1.4, 0.7], [1100, 1.3, 0.6]], breath: 0.35, tick: 0.12, loud: 0.55, tyre: 0.45 },
  tuktuk:    { cyl: 3, stroke: 2, uneven: 0.42, push: 1.7, pipe: 0.75, ring: 0.68, dull: [1300, 3400], body: [[165, 1.6, 0.5], [760, 1.2, 1.6]], breath: 0.5, tick: 0.1, loud: 0.52, tyre: 0.35 },
  car:       { cyl: 4, stroke: 4, uneven: 0.09, push: 3.2, pipe: 2.6, ring: 0.45, dull: [320, 1500], body: [[88, 1.4, 0.8], [330, 1.2, 0.6]], breath: 0.16, tick: 0.04, loud: 0.5, tyre: 0.8 },
  taxi:      { cyl: 4, stroke: 4, uneven: 0.12, push: 3.2, pipe: 2.4, ring: 0.45, dull: [360, 1500], body: [[96, 1.4, 0.8], [360, 1.2, 0.6]], breath: 0.16, tick: 0.06, loud: 0.5, tyre: 0.8 },
  sports:    { cyl: 6, stroke: 4, uneven: 0.13, push: 1.5, pipe: 1.9, ring: 0.62, dull: [520, 4200], body: [[130, 1.3, 0.7], [620, 1.2, 0.8]], breath: 0.3, tick: 0.05, loud: 0.55, tyre: 0.9 },
  suv:       { cyl: 4, stroke: 4, uneven: 0.1, push: 3, pipe: 2.8, ring: 0.42, dull: [320, 1300], body: [[78, 1.3, 0.8], [280, 1.2, 0.6]], breath: 0.18, tick: 0.05, knock: 0.2, loud: 0.52, tyre: 0.9 },
  pickup:    { cyl: 4, stroke: 4, uneven: 0.14, push: 2.6, pipe: 2.8, ring: 0.48, dull: [520, 1700], body: [[84, 1.4, 0.8], [330, 1.2, 0.8]], breath: 0.22, tick: 0.08, knock: 0.6, loud: 0.55, tyre: 0.9 },
  songthaew: { cyl: 4, stroke: 4, uneven: 0.18, push: 2.6, pipe: 2.2, ring: 0.5, dull: [650, 2000], body: [[92, 1.4, 0.8], [420, 1.2, 0.9]], breath: 0.28, tick: 0.1, knock: 0.7, loud: 0.58, tyre: 0.9 },
  van:       { cyl: 4, stroke: 4, uneven: 0.12, push: 3, pipe: 3, ring: 0.42, dull: [420, 1500], body: [[76, 1.3, 0.8], [280, 1.2, 0.7]], breath: 0.2, tick: 0.07, knock: 0.5, loud: 0.55, tyre: 0.95 },
  bus:       { cyl: 6, stroke: 4, uneven: 0.1, push: 3.8, pipe: 4, ring: 0.45, dull: [380, 1300], body: [[62, 1.3, 0.9], [220, 1.2, 0.9]], breath: 0.3, tick: 0.05, knock: 0.45, loud: 0.68, tyre: 1.1, whine: [9.2, 0.035] },
  truck:     { cyl: 6, stroke: 4, uneven: 0.13, push: 3.6, pipe: 3.4, ring: 0.5, dull: [480, 1600], body: [[58, 1.3, 0.9], [240, 1.2, 0.9]], breath: 0.35, tick: 0.06, knock: 0.6, loud: 0.75, tyre: 1.25, whine: [31, 0.02] },
  etan:      { cyl: 1, stroke: 4, uneven: 0.1, push: 6.5, pipe: 0.7, ring: 0.5, dull: [900, 1900], body: [[74, 1.4, 1], [310, 1.2, 1.2]], breath: 0.35, tick: 0.12, knock: 0.7, loud: 0.62, tyre: 0.7, whine: [14, 0.02] },
  longtail:  { cyl: 6, stroke: 4, uneven: 0.24, push: 1.7, pipe: 1.1, ring: 0.6, dull: [2000, 4200], body: [[125, 1.3, 0.6], [640, 1.1, 1.7]], breath: 0.65, tick: 0.05, knock: 0.35, loud: 0.95, tyre: 0, churn: 0.8 },
  speedboat: { cyl: 6, stroke: 4, uneven: 0.08, push: 2.4, pipe: 1.6, ring: 0.45, dull: [420, 1900], body: [[95, 1.4, 0.8], [420, 1.2, 0.8]], breath: 0.35, tick: 0.03, loud: 0.6, tyre: 0, churn: 1 },
  jetski:    { cyl: 3, stroke: 4, uneven: 0.12, push: 1.6, pipe: 0.9, ring: 0.58, dull: [700, 3200], body: [[170, 1.5, 0.6], [760, 1.2, 0.9]], breath: 0.45, tick: 0.04, loud: 0.55, tyre: 0, churn: 0.9 },
  ferry:     { cyl: 8, stroke: 4, uneven: 0.14, push: 6, pipe: 6, ring: 0.4, dull: [260, 700], body: [[42, 1.3, 1], [130, 1.2, 1]], breath: 0.2, tick: 0.03, knock: 0.3, loud: 0.75, tyre: 0, churn: 0.7 },
  loco:      { cyl: 12, stroke: 4, uneven: 0.16, push: 4.5, pipe: 3, ring: 0.42, dull: [420, 1200], body: [[48, 1.3, 1], [190, 1.2, 1.2]], breath: 0.4, tick: 0.02, knock: 0.35, loud: 0.8, tyre: 0, whine: [96, 0.009] },
  electric:  { cyl: 0, push: 3, pipe: 1, ring: 0, dull: [900, 900], body: [[88, 1.4, 0.3], [310, 1.2, 0.2]], breath: 0, tick: 0, loud: 0.6, tyre: 0.9, whine: [24, 0.05] },
  bicycle:   { cyl: 0, push: 3, pipe: 1, ring: 0, dull: [900, 900], body: [[400, 1.4, 0.2], [900, 1.2, 0.2]], breath: 0, tick: 0.5, loud: 0.42, tyre: 0.3 },
};
KINDS.samlor = KINDS.bicycle;
KINDS.rowboat = { ...KINDS.bicycle, tick: 0, loud: 0.3, tyre: 0, churn: 0.12 }; // no engine: only the water along the planks
// what the wheels run on: [loudness, middle of the band, rattle of loose stones]
const ROAD = {
  asphalt: [1, 820, 0],
  concrete: [1.15, 1050, 0],
  paving: [1.35, 560, 0.05],
  wood: [1.3, 330, 0.1],
  earth: [1.1, 420, 0.25],
  gravel: [1.5, 760, 0.9],
  rock: [1.3, 520, 0.6],
  sand: [0.9, 640, 0.15],
  mud: [1, 360, 0.1],
  grass: [0.75, 700, 0.12],
  water: [1.6, 1500, 0],
};
export const surfaces = Object.keys(ROAD);

// The echo of the pipe comes back in step with the firing at some speeds and against it at others: that colours the sound, but it also swallows it
// or swells it by 6 to 9 dB, and a loudness that falls while the foot goes down feels broken. So: by how much the whole is to be raised at hz
// firings a second, reckoned from the first harmonics with the pipe and without. fa, fb: the push, twice smoothed; fc: the silencer, twice
const EVEN = 7; // harmonics
const smooth = (k, w) => (k * k) / (1 + (1 - k) ** 2 - 2 * (1 - k) * Math.cos(w)); // power that a one-pole filter lets through
export function evens(hz, sr, D, ring, fa, fb, fc, open) {
  let bare = 0,
    piped = 0;
  for (let n = 1; n <= EVEN; n++) {
    const w = (2 * PI * hz * n) / sr;
    if (w > 2.5) break;
    const c = Math.cos(w),
      s = Math.sin(w),
      // the pipe's far end dulls: 0.42 / (1 - 0.58 z^-1), then D samples of way
      re = 1 - 0.58 * c,
      im = 0.58 * s,
      m = (ring * 0.42) / (re * re + im * im),
      x = Math.cos(w * D),
      y = -Math.sin(w * D),
      a = 1 + m * (re * x + im * y),
      b = m * (re * y - im * x),
      // what the body hums is louder than what the silencer lets out: it never falls to nothing
      p = smooth(fa, w) * smooth(fb, w) * (open * open * smooth(fc, w) ** 2 + 0.05);
    bare += p;
    piped += p / (a * a + b * b);
  }
  return bare ? Math.sqrt(bare / piped) : 1;
}
export class Engine {
  constructor(kind, sr, seed = 1) {
    const k = (this.k = KINDS[kind] || KINDS.car),
      r = dice(seed);
    this.sr = sr;
    this.unlike = Array.from({ length: max(1, k.cyl) }, () => 1 + (r() * 2 - 1) * k.uneven * 1.4); // how hard each cylinder pushes
    this.late = this.unlike.map(() => (r() * 2 - 1) * k.uneven * 0.12);
    // a two-stroke of three: one of them is always the weak one
    if (k.uneven > 0.3) [this.unlike[0], this.unlike[1]] = [1 + k.uneven, 1 - k.uneven];
    this.phase = r();
    this.which = 0;
    this.seed = (seed * 7919) | 1;
    this.a = this.b = 0; // the push, twice smoothed
    this.hum = this.hum2 = 0;
    this.pipe = new Float32Array(1024);
    this.at = 0;
    this.back = 0;
    this.m1 = this.m2 = this.m3 = 0;
    this.f = k.body.map(([hz, q]) => [...design('band', hz, q, sr), 0, 0]);
    this.knock = [...design('band', 2300, 2.2, sr), 0, 0];
    this.breathF = [...design('band', 1050, 0.6, sr), 0, 0];
    this.tyreF = [...design('band', 820, 0.55, sr), 0, 0];
    this.airF = [...design('band', 520, 0.4, sr), 0, 0];
    this.churnF = [...design('band', 420, 0.5, sr), 0, 0];
    this.surface = '';
    this.kn = 0;
    this.spin = 0;
    this.was = { rpm: 0, load: 0, speed: 0, slip: 0, inside: 0 };
    this.dc = this.dcx = 0;
    this.sing = 0;
    this.squeal = r();
  }
  // fills o[0..n) ; p = { rpm, load, speed, slip, inside, surface }
  run(o, n, p) {
    const { k, sr, was, pipe, unlike, late, f } = this,
      step = 1 / n,
      road = ROAD[p.surface] || ROAD.asphalt;
    if (p.surface !== this.surface) {
      this.surface = p.surface;
      this.tyreF.splice(0, 5, ...design('band', road[1], 0.55, sr));
    }
    let { phase, which, seed: s, a, b, at, back, m1, m2, m3, kn, spin, hum, hum2, dc, dcx, sing } = this;
    const per = k.cyl ? k.cyl / (k.stroke / 2) : 0, // firings a turn
      rpm0 = was.rpm,
      rpm1 = p.rpm,
      load0 = was.load,
      load = p.load,
      rev = min(1, rpm1 / 7000),
      alive = min(1, max(0, (rpm1 - 120) / 380)),
      pull = max(0, load),
      over = max(0, -load), // overrun: it pops and burbles
      fall = 1000 / (k.push * (1 - 0.45 * rev)) / sr, // the push comes fast and goes slowly
      ka = 1 - exp(-6.5 * fall),
      kb = 1 - exp(-1.7 * fall),
      D = min(1000, max(8, floor(((2 * k.pipe) / 390) * sr))),
      cut =
        (k.dull[0] + (k.dull[1] - k.dull[0]) * (0.25 * rev + 0.75 * pull * (0.4 + 0.6 * rev))) *
        (1 - 0.72 * p.inside) *
        (1 - 0.35 * min(1, over * 2)),
      kc = 1 - exp((-2 * PI * cut) / sr),
      even = per ? evens(max(8, (rpm1 / 60) * per), sr, D, k.ring, ka, kb, kc, 1.25) : 1,
      even0 = this.even ?? even,
      str = alive * (0.34 + 0.66 * pull + 0.12 * over) * (0.75 + 0.5 * rev),
      breath = k.breath * alive * (0.25 + 0.75 * pull) * (1 - 0.6 * min(1, over * 2)), // the flap is shut
      tick = k.tick * (k.cyl ? alive : min(1, p.speed / 3)),
      knock = (k.knock || 0) * alive * (0.75 - 0.35 * rev) * (1 - 0.9 * min(1, over * 3)), // no fuel, no knock
      // a two-stroke that is not asked for anything fires only when enough fresh gas has come together: it stutters
      stutter = k.stroke === 2 && pull < 0.2 ? 1 - pull * 5 : 0,
      v = p.speed,
      tyre = k.tyre * road[0] * min(1, v / 32) ** 1.25 * 0.34 * (1 - 0.45 * p.inside),
      stones = k.tyre * road[2] * min(1, v / 9),
      air = min(1, v / 55) ** 2 * 0.55 * (1 - 0.6 * p.inside),
      churn = (k.churn || 0) * (0.12 * alive + 0.6 * min(1, v / 14)) * 0.5,
      whine = k.whine ? k.whine[1] * (0.4 + 0.6 * pull) * min(1, rpm1 / 900) : 0,
      slip = p.slip * (road === ROAD.asphalt || road === ROAD.concrete || road === ROAD.paving ? 1 : 0),
      [F1, F2] = f,
      T = this.tyreF,
      A = this.airF,
      B = this.breathF,
      K = this.knock,
      C = this.churnF,
      bodyL = k.body[0][2] * (1 + 0.6 * p.inside),
      bodyM = k.body[1][2] * (1 - 0.5 * p.inside),
      open = 1.25 * (1 - 0.7 * p.inside);
    for (let i = 0; i < n; i++) {
      const rpm = rpm0 + (rpm1 - rpm0) * i * step,
        turn = rpm / 60 / sr;
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      const w = s / 2147483648;
      let hit = 0;
      if (per) {
        phase += turn * per;
        const due = 1 + late[which];
        if (phase >= due) {
          phase -= 1;
          // no two firings are alike, least of all at idle; pushing it, they even out
          hit = unlike[which] * (1 + w * (0.1 + 0.16 * (1 - rev) * (1 - pull)));
          if (over > 0.3 && w > 0.93 && rev > 0.35 && !k.knock) hit *= 2.2;
          if (stutter) hit *= 1 + stutter * (w > 0.15 ? 0.7 : w > -0.3 ? -0.35 : -0.85);
          if (++which >= unlike.length) which = 0;
          kn = knock * hit;
        }
      }
      a += (hit / kb - a) * ka;
      b += (a - b) * kb;
      // down the pipe and back, losing its edge
      const ret = pipe[(at - D + 1024) & 1023];
      back += (ret - back) * 0.42;
      const x = b * str + back * -k.ring;
      pipe[at] = x;
      at = (at + 1) & 1023;
      m1 += (x - m1) * kc;
      m2 += (m1 - m2) * kc;
      let y = m2 * open;
      // the body hums along
      let q = F1[0] * x + F1[5];
      F1[5] = F1[1] * x - F1[3] * q + F1[6];
      F1[6] = F1[2] * x - F1[4] * q;
      y += q * bodyL;
      q = F2[0] * m1 + F2[5];
      F2[5] = F2[1] * m1 - F2[3] * q + F2[6];
      F2[6] = F2[2] * m1 - F2[4] * q;
      y += q * bodyM;
      y *= even0 + (even - even0) * i * step;
      if (breath) {
        const g = w * (0.12 + min(1.4, b)) * breath;
        q = B[0] * g + B[5];
        B[5] = B[1] * g - B[3] * q + B[6];
        B[6] = B[2] * g - B[4] * q;
        y += q * (1 - 0.8 * p.inside);
      }
      if (kn > 0.001 || tick) {
        spin += turn * (k.cyl ? 0.5 * k.cyl : 14);
        let g = kn * w * 1.6;
        kn *= 0.985;
        if (spin >= 1) {
          spin -= 1;
          g += tick * (1 + w) * 5;
        }
        q = K[0] * g + K[5];
        K[5] = K[1] * g - K[3] * q + K[6];
        K[6] = K[2] * g - K[4] * q;
        y += q * (1 - 0.7 * p.inside);
      }
      if (tyre > 0.001 || stones) {
        const g = w * tyre + (w > 0.992 ? stones * 5 * (w - 0.992) * 125 : 0) * (1 - 0.5 * p.inside);
        q = T[0] * g + T[5];
        T[5] = T[1] * g - T[3] * q + T[6];
        T[6] = T[2] * g - T[4] * q;
        y += q;
      }
      if (air > 0.001) {
        const g = w * air;
        q = A[0] * g + A[5];
        A[5] = A[1] * g - A[3] * q + A[6];
        A[6] = A[2] * g - A[4] * q;
        y += q;
      }
      if (churn) {
        m3 += (w - m3) * 0.02;
        const g = w * churn * (0.6 + 9 * abs(m3));
        q = C[0] * g + C[5];
        C[5] = C[1] * g - C[3] * q + C[6];
        C[6] = C[2] * g - C[4] * q;
        y += q;
      }
      if (whine) {
        hum += turn * k.whine[0];
        if (hum >= 1) hum -= 1;
        y += (4 * abs(hum - 0.5) - 1) * whine;
      }
      if (slip > 0.02) {
        // rubber: sticks and lets go some nine hundred times a second, never quite evenly
        hum2 += (w - hum2) * 0.004;
        sing += (930 + 240 * hum2 * 12 + 90 * slip) / sr;
        if (sing >= 1) sing -= 1;
        const z = 4 * abs(sing - 0.5) - 1;
        y += (z * z * z * 0.55 + w * 0.12) * slip * slip * 0.32;
      }
      dc = 0.9965 * (dc + y - dcx);
      dcx = y;
      o[i] = tanh(dc * k.loud * 0.9);
    }
    Object.assign(this, { phase, which, seed: s, a, b, at, back, m1, m2, m3, kn, spin, hum, hum2, dc, dcx, sing });
    this.even = even;
    was.rpm = rpm1;
    was.load = load;
  }
}
