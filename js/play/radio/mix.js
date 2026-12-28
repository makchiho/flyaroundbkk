// The desk of the station: notes fall into rings of a few seconds, and come out half a second at a time with room, echo and the
// level hand of a broadcast engineer.
import { TAU, cl, hz, dice, Biquad, white, hash } from '../../sound/dsp.js';
import { BAND, LEVEL } from './inst.js';
import { DRUMS } from './drums.js';
const { sin, cos, exp, floor, abs, max, min, pow, PI, sqrt } = Math;
// soft clipping: close to tanh and several times as quick
const soft = (x) => (x > 3 ? 1 : x < -3 ? -1 : (x * (27 + x * x)) / (27 + 9 * x * x));
// ---- notes, kept for when they come again ----
export const room = { notes: 5e6 }; // how many samples may be kept: 20 MB; the worker of a phone says less
const kept = new Map();
let held = 0;
export function note(sr, e) {
  const make = BAND[e.inst] || DRUMS[e.inst],
    drum = !BAND[e.inst];
  if (!make) throw Error('nobody plays ' + e.inst);
  const d = min(e.d, 7),
    r0 = e.k ?? 0,
    key = e.notes || e.name ? null : `${e.inst} ${(e.m * 20) | 0} ${drum && e.d < 0.5 ? 0 : (d * 25) | 0} ${(e.v * 5) | 0} ${r0} ${e.also || ''} ${e.from || 0} ${e.tone || 0} ${e.edge || 0} ${e.slap || 0} ${e.pop || 0} ${e.kind || ''} ${e.a || ''} ${e.wide ?? ''} ${sr}`; // prettier-ignore
  let s = key && kept.get(key);
  if (s) {
    kept.delete(key);
    kept.set(key, s);
    return s;
  }
  s = make(sr, dice(hash(key || e.t, r0)), { ...e, d, f: hz(e.m ?? 60) });
  const g = LEVEL[e.inst] ?? 1;
  for (let i = 0; i < s.length; i++) s[i] *= g;
  if (key) {
    kept.set(key, s);
    held += s.length;
    // the oldest go: no more than there is room for
    for (const [k, q] of kept) {
      if (held < room.notes) break;
      kept.delete(k);
      held -= q.length;
    }
  }
  return s;
}
// ---- a room: eight lines of delay that feed each other ----
class Room {
  constructor(sr) {
    this.sr = sr;
    this.n = [1423, 1637, 1811, 1987, 2243, 2473, 2689, 2903].map((k) => floor((k * sr) / 48000));
    this.l = this.n.map((n) => new Float32Array(n));
    this.i = this.n.map(() => 0);
    this.lp = new Float32Array(8);
    this.ap = [0.0047, 0.0113].map((s) => new Float32Array(floor(s * sr)));
    this.ai = [0, 0];
    this.set({});
  }
  set({ t60 = 1.4, dark = 0.35 }) {
    this.g = this.n.map((n) => pow(10, (-3 * n) / this.sr / t60));
    this.dark = dark;
  }
  // written out line by line: it is the busiest place of the station
  run(x, L, R, wet) {
    const { g, lp, dark } = this,
      [a0, a1] = this.ap,
      [l0, l1, l2, l3, l4, l5, l6, l7] = this.l,
      [n0, n1, n2, n3, n4, n5, n6, n7] = this.n,
      [g0, g1, g2, g3, g4, g5, g6, g7] = g,
      k = 1 - dark;
    let [j0, j1] = this.ai,
      [i0, i1, i2, i3, i4, i5, i6, i7] = this.i,
      [p0, p1, p2, p3, p4, p5, p6, p7] = lp;
    for (let t = 0; t < x.length; t++) {
      let y = a0[j0] - 0.6 * x[t];
      a0[j0] = x[t] + 0.6 * y;
      if (++j0 === a0.length) j0 = 0;
      const z = a1[j1] - 0.6 * y;
      a1[j1] = y + 0.6 * z;
      if (++j1 === a1.length) j1 = 0;
      p0 += (l0[i0] - p0) * k;
      p1 += (l1[i1] - p1) * k;
      p2 += (l2[i2] - p2) * k;
      p3 += (l3[i3] - p3) * k;
      p4 += (l4[i4] - p4) * k;
      p5 += (l5[i5] - p5) * k;
      p6 += (l6[i6] - p6) * k;
      p7 += (l7[i7] - p7) * k;
      const o0 = p0 * g0,
        o1 = p1 * g1,
        o2 = p2 * g2,
        o3 = p3 * g3,
        o4 = p4 * g4,
        o5 = p5 * g5,
        o6 = p6 * g6,
        o7 = p7 * g7,
        v = z * 0.5 - (o0 + o1 + o2 + o3 + o4 + o5 + o6 + o7) * 0.25;
      l0[i0] = o0 + v;
      l1[i1] = o1 + v;
      l2[i2] = o2 + v;
      l3[i3] = o3 + v;
      l4[i4] = o4 + v;
      l5[i5] = o5 + v;
      l6[i6] = o6 + v;
      l7[i7] = o7 + v;
      if (++i0 === n0) i0 = 0;
      if (++i1 === n1) i1 = 0;
      if (++i2 === n2) i2 = 0;
      if (++i3 === n3) i3 = 0;
      if (++i4 === n4) i4 = 0;
      if (++i5 === n5) i5 = 0;
      if (++i6 === n6) i6 = 0;
      if (++i7 === n7) i7 = 0;
      L[t] += (o0 - o2 + o4 - o6) * wet;
      R[t] += (o1 - o3 + o5 - o7) * wet;
    }
    this.ai = [j0, j1];
    this.i = [i0, i1, i2, i3, i4, i5, i6, i7];
    // what is nearly silent becomes silence: tiny numbers are slow
    lp.set([p0, p1, p2, p3, p4, p5, p6, p7].map((q) => (abs(q) < 1e-15 ? 0 : q)));
  }
}
const lay = (d, k, s, i, n, g) => {
  for (let j = 0; j < n; j++) d[k + j] += s[i + j] * g;
};
export class Desk {
  constructor(sr) {
    this.sr = sr;
    this.at = 0; // samples given out
    this.long = 2 ** Math.ceil(Math.log2(sr * 10.5)); // of the rings, in samples: no note is longer
    this.b = Object.fromEntries(
      ['mL', 'mR', 'bL', 'bR', 'vL', 'vR', 'room', 'echo'].map((k) => [k, new Float32Array(this.long)]),
    );
    this.space = new Room(sr);
    this.eL = new Float32Array(floor(sr * 1.3));
    this.eR = new Float32Array(floor(sr * 1.3));
    this.ei = 0;
    this.kicks = [];
    this.env = 0;
    this.level = 1;
    this.lowcut = [new Biquad('high', 32, 0.7, sr), new Biquad('high', 32, 0.7, sr)];
    this.top = [new Biquad('low', 16000, 0.6, sr), new Biquad('low', 16000, 0.6, sr)];
    this.ef = [0, 0, 0, 0];
    this.wowL = new Float32Array(2048);
    this.wowR = new Float32Array(2048);
    this.set({});
  }
  // the sound of a song: room { t60, wet, dark }, echo { sec, back, wet, dark }, pump 0..1, warm: tape, top: hertz, wow, gain,
  // low, mid, high: decibels at 110, 800 and from 5000 Hz, wide: of the picture, trim: how loud it is in the end, after the hand on the level
  set({
    room = {},
    echo,
    pump = 0,
    warm = 1.2,
    top = 16000,
    low = 1.5,
    mid = -3,
    high = 0,
    wow = 0,
    gain = 1,
    trim = 1,
    wide = 1.6,
    duck = 0.25,
  }) {
    this.space.set(room);
    Object.assign(this, { wet: room.wet ?? 0.5, echo, pump, warm, wow, gain, trim, wide, duck });
    this.top.forEach((f) => f.set('low', top, 0.6));
    const { sr } = this;
    this.eq = [0, 1].map(() => [
      new Biquad('peak', 110, 0.6, sr, low),
      new Biquad('peak', 800, 0.6, sr, mid),
      new Biquad('highshelf', 5000, 0.7, sr, high),
    ]);
  }
  // put a note into the rings; at: samples on the station's own count, p: its part of the mix
  put(s, at, p, v = 1) {
    let i = 0,
      n = min(s.length, this.long - this.sr);
    if (at < this.at) {
      i = this.at - at;
      if (i >= n) return;
    }
    const { b } = this,
      a = ((p.pan ?? 0) + 1) * PI * 0.25,
      g = p.g * v,
      l = g * cos(a) * 1.414,
      r = g * sin(a) * 1.414,
      room = g * (p.room ?? 0),
      echo = g * (p.echo ?? 0),
      [L, R] = p.bus === 'beat' ? [b.bL, b.bR] : p.bus === 'voice' ? [b.vL, b.vR] : [b.mL, b.mR];
    // cut into a note in the middle: a very short fade
    if (i) {
      s = s.slice(i, n);
      n -= i;
      at += i;
      i = 0;
      for (let k = min(n, 300) - 1; k >= 0; k--) s[k] *= k / 300;
    }
    while (i < n) {
      // as far as the ring goes without turning round
      const k = (at + i) & (this.long - 1),
        m = min(n - i, this.long - k);
      if (l) lay(L, k, s, i, m, l);
      if (r) lay(R, k, s, i, m, r);
      if (room) lay(b.room, k, s, i, m, room);
      if (echo) lay(b.echo, k, s, i, m, echo);
      i += m;
    }
  }
  pull(n) {
    const { b, sr } = this,
      L = new Float32Array(n),
      R = new Float32Array(n),
      room = new Float32Array(n),
      e = this.echo,
      back = e ? e.back : 0.3,
      len = e ? floor(e.sec * sr) : 1000,
      ef = this.ef,
      dk = e ? 1 - (e.dark ?? 0.5) : 0.5;
    const { mL, mR, bL, bR, vL: wL, vR: wR, room: bRoom, echo: bEcho } = b,
      { eL, eR } = this;
    let ki = 0,
      duck = this.voice || 0,
      q = this.ei,
      m = 1;
    while (this.kicks.length > 1 && this.kicks[1] <= this.at) this.kicks.shift();
    const fall = 1 / (0.13 * sr),
      va = 1 - exp(-1 / (0.02 * sr)),
      vr = 1 - exp(-1 / (0.3 * sr));
    for (let i = 0; i < n; i++) {
      const k = (this.at + i) & (this.long - 1);
      // the music makes room for the drum and for the singer
      while (ki + 1 < this.kicks.length && this.kicks[ki + 1] <= this.at + i) ki++;
      const since = this.at + i - (this.kicks[ki] ?? 1e12),
        vL = wL[k],
        vR = wR[k],
        va0 = min(1, abs(vL + vR) * 2.5);
      duck += (va0 - duck) * (va0 > duck ? va : vr);
      if (!(i & 15)) m = (this.pump && since >= 0 ? 1 - this.pump * exp(-since * fall) : 1) * (1 - this.duck * duck);
      let l = mL[k] * m + bL[k] + vL,
        r = mR[k] * m + bR[k] + vR;
      room[i] = bRoom[k];
      if (e) {
        const x = bEcho[k];
        let p = q - len;
        if (p < 0) p += eL.length;
        const yl = eL[p],
          yr = eR[p];
        // it grows duller and thinner each time round
        ef[0] += (yl - ef[0]) * dk;
        ef[1] += (yr - ef[1]) * dk;
        ef[2] += (ef[0] - ef[2]) * 0.02;
        ef[3] += (ef[1] - ef[3]) * 0.02;
        eL[q] = (ef[1] - ef[3]) * back + x;
        eR[q] = (ef[0] - ef[2]) * back + x * 0.15;
        if (++q === eL.length) q = 0;
        l += yl * e.wet;
        r += yr * e.wet;
        room[i] += (yl + yr) * 0.15 * e.wet;
      }
      L[i] = l;
      R[i] = r;
    }
    this.voice = duck;
    this.ei = q;
    const a = this.at & (this.long - 1);
    for (const q in b) {
      b[q].fill(0, a, min(this.long, a + n));
      if (a + n > this.long) b[q].fill(0, 0, a + n - this.long);
    }
    this.space.run(room, L, R, this.wet);
    this.lowcut[0].run(L);
    this.lowcut[1].run(R);
    this.eq[0].forEach((f) => f.run(L));
    this.eq[1].forEach((f) => f.run(R));
    if (this.wow) this.flutter(L, R);
    // a hand on the level: fast for peaks, slow for the song; it looks every 16 samples
    let { env, level, was = 1 } = this;
    const up = 1 - exp(-16 / (0.008 * sr)),
      down = 1 - exp(-16 / (0.22 * sr)),
      slow = 1 - exp(-16 / (4 * sr)),
      w = this.warm,
      wi = this.trim / w,
      mid = (this.gain * (1 + this.wide)) / 2, // less than nothing of the other side makes it wider
      off = (this.gain * (1 - this.wide)) / 2;
    for (let i = 0; i < n; i += 16) {
      const to = min(n, i + 16);
      let p = 0;
      for (let j = i; j < to; j++) {
        const l = L[j] * mid + R[j] * off,
          r = R[j] * mid + L[j] * off;
        L[j] = l;
        R[j] = r;
        p += l * l + r * r;
      }
      p /= 32;
      env += (p - env) * (p > env ? up : down);
      const x = sqrt(env),
        // above -17 dB two and a half to one
        g = x > 0.14 ? pow(x / 0.14, -0.6) : 1;
      if (x > 0.004 && !this.rest) level += (cl(0.135 / (x * g + 0.02), 0.6, 1.9) - level) * slow;
      const k = g * level * w,
        d = (k - was) / 16;
      for (let j = i; j < to; j++) {
        was += d;
        L[j] = soft(L[j] * was) * wi;
        R[j] = soft(R[j] * was) * wi;
      }
    }
    this.was = was;
    this.env = env;
    this.level = level;
    this.top[0].run(L);
    this.top[1].run(R);
    this.at += n;
    return [L, R];
  }
  // a tape that does not run quite evenly
  flutter(L, R) {
    const { wowL, wowR, sr, wow } = this;
    for (let i = 0; i < L.length; i++) {
      const t = (this.at + i) / sr,
        k = (this.at + i) & 2047,
        d = 900 + wow * (sin(TAU * 0.55 * t) * 260 + sin(TAU * 5.3 * t) * 9),
        a = floor(d),
        f = d - a;
      wowL[k] = L[i];
      wowR[k] = R[i];
      L[i] = wowL[(k - a) & 2047] * (1 - f) + wowL[(k - a - 1) & 2047] * f;
      R[i] = wowR[(k - a) & 2047] * (1 - f) + wowR[(k - a - 1) & 2047] * f;
    }
  }
}
// ---- a sheet of music on that desk ----
export class Player {
  constructor(sr) {
    this.sr = sr;
    this.desk = new Desk(sr);
    this.songs = []; // [{ song, at, i }], at: samples on the desk's count where it begins (may be before now)
  }
  // begins at so many samples from now; negative: it is already going on
  add(song, from) {
    const s = { song, at: this.desk.at + from, i: 0, set: false };
    this.songs.push(s);
    return s;
  }
  next(n) {
    const { desk, sr } = this,
      end = desk.at + n;
    for (const s of this.songs) {
      const { song } = s;
      if (!s.set && s.at < end) {
        s.set = true;
        // what is laid over a song does not change its sound, and the hand on the level rests while somebody speaks:
        // else the next song would begin too loud
        desk.rest = !!song.over;
        if (!song.over) desk.set(song);
      }
      const E = song.events;
      while (s.i < E.length && s.at + floor(E[s.i].t * sr) < end) {
        const e = E[s.i++],
          at = s.at + floor(e.t * sr);
        if (at + min(8, e.d + 2.5) * sr < desk.at) continue; // long over
        const p = song.parts[e.inst] || { g: 0.4, room: 0.2 };
        if (e.inst === 'kick' || e.inst === 'thud') desk.kicks.push(at);
        const pan = e.pan ?? p.pan;
        desk.put(note(sr, e), at, pan === p.pan ? p : { ...p, pan }, e.notes ? 1 : 0.35 + 0.65 * e.v);
      }
    }
    this.songs = this.songs.filter((s) => s.i < s.song.events.length || s.at + s.song.sec * sr > desk.at);
    return desk.pull(n);
  }
}
