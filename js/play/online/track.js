// How movement is told and shown. Both ends foretell where somebody goes from their last message, by the same rule: the Teller, on the
// machine of the one who moves, keeps quiet as long as that is right and speaks up when it is wrong by more than can be seen from where the
// nearest other stands. The Track, on everybody else's machine, shows the movement a moment late, so that corrections come before they are
// needed, and hides the ones that come too late in a soft curve. Plain sums, no imports but wire.js: also runs in Node and in the tests.
import { EMPTY, MODE, wrap } from './wire.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const BEND = 1.2; // seconds a curve is taken to go on, then straight ahead
// where somebody will be tau seconds after a message, if nothing else is heard; hold: after so many seconds they are taken to stop
export function ahead(s, tau, hold = 1e9, out = {}) {
  let slow = 1;
  if (tau > hold) {
    slow = Math.exp(hold - tau);
    tau = hold + 1 - slow;
  }
  const w = s.turn,
    b = clamp(tau, -BEND, BEND),
    a = w * b,
    sin = Math.sin(a),
    cos = Math.cos(a),
    vE = s.vE * cos + s.vN * sin,
    vN = s.vN * cos - s.vE * sin;
  if (Math.abs(a) > 1e-3) {
    out.E = s.E + (s.vE * sin + s.vN * (1 - cos)) / w;
    out.N = s.N + (s.vN * sin - s.vE * (1 - cos)) / w;
  } else {
    out.E = s.E + s.vE * b;
    out.N = s.N + s.vN * b;
  }
  out.E += vE * (tau - b);
  out.N += vN * (tau - b);
  out.y = s.y + s.vy * tau;
  out.yaw = s.yaw + a;
  out.vE = vE * slow;
  out.vN = vN * slow;
  out.vy = s.vy * slow;
  return out;
}
// between two known points, with the speeds there: a cubic curve
function between(a, b, t, out = {}) {
  const T = (b.t - a.t) / 1000 || 1e-3,
    u = clamp((t - a.t) / 1000 / T, 0, 1),
    u2 = u * u,
    u3 = u2 * u,
    h0 = 2 * u3 - 3 * u2 + 1,
    h1 = (u3 - 2 * u2 + u) * T,
    h2 = 3 * u2 - 2 * u3,
    h3 = (u3 - u2) * T,
    d0 = (6 * u2 - 6 * u) / T,
    d1 = 3 * u2 - 4 * u + 1,
    d3 = 3 * u2 - 2 * u;
  for (const [p, v] of [
    ['E', 'vE'],
    ['N', 'vN'],
    ['y', 'vy'],
  ]) {
    // prettier-ignore
    out[p] = a[p] * h0 + a[v] * h1 + b[p] * h2 + b[v] * h3;
    out[v] = (a[p] - b[p]) * d0 + a[v] * d1 + b[v] * d3;
  }
  out.yaw = a.yaw + wrap(b.yaw - a.yaw) * u;
  return out;
}
// speeds of the points of a path, from their neighbours
function speeds(L, from) {
  for (let i = Math.max(1, from); i < L.length - 1; i++) {
    const p = L[i];
    if (!p.bare) continue;
    const a = L[i - 1],
      b = L[i + 1],
      A = Math.max(1, p.t - a.t),
      B = Math.max(1, b.t - p.t);
    for (const [q, v] of [['E', 'vE'], ['N', 'vN'], ['y', 'vy']]) // prettier-ignore
      p[v] = (((p[q] - a[q]) / A) * B + ((b[q] - p[q]) / B) * A) / (A + B) * 1000; // prettier-ignore
  }
}

// How often to speak at most (ms), how wrong the others may be before it is worth a message (metres), and when to speak anyway while moving
// d: metres to the nearest who sees me, n: how many stand close, pace: 1 as good as can be, less when the day's messages run short
export function pulse(d, n = 0, pace = 1) {
  const slow = (1 + n / 10) / clamp(pace, 0.1, 1);
  if (d > 14000) return { gap: 30000 / clamp(pace, 0.3, 1), slip: 200, most: 60000 };
  if (d > 2500) return { gap: 8000 * slow, slip: 40, most: 20000 };
  const gap = clamp(85 + d * 4, 120, 4000) * slow;
  return { gap, slip: clamp(d * 0.005, 0.06, 12), most: Math.max(3000, gap * 3) };
}
const SEEN = 0xffff & ~256; // the bits that show at once; not whether the feet touch the ground
export class Teller {
  last = null; // what the others know
  trail = []; // where I have really been since
  still = 0; // since when I stand still
  reset() {
    this.last = null;
    this.trail.length = 0;
  }
  // me: a state (wire.js) at the time now. Returns what is to be sent, or null
  step(now, me, { d = Infinity, n = 0, pace = 1 } = {}) {
    const L = this.last,
      speed = Math.hypot(me.vE, me.vN, me.vy);
    if (speed > 0.05) this.still = 0;
    else this.still ||= now;
    const rest = !!this.still && now - this.still > 120;
    if (!L || me.jump) return this.send(now, me, rest);
    const T = this.trail,
      since = now - L.t;
    if (!T.length || now - T[T.length - 1].t >= 33) {
      T.push({ t: now, E: me.E, N: me.N, y: me.y, yaw: me.yaw });
      if (now - T[0].t > 2500) T.shift();
    }
    const p = pulse(d, n, pace);
    if (me.on) p.gap = Math.max(p.gap, 200); // nobody runs in there
    // things that happen at a moment: heard and seen from near, so they go at once
    if (since > 60 && d < 400 && (me.act !== L.act || me.mode !== L.mode || (me.bits ^ L.bits) & SEEN || !!me.seat !== !!L.seat || (me.on?.id !== L.on?.id))) return this.send(now, me, rest); // prettier-ignore
    if (me.seat) return since > p.gap * 2 && Math.abs(wrap(me.yaw - L.yaw)) > 0.5 && d < 100 ? this.send(now, me, true) : null;
    if (rest) {
      if (!L.rest) return since > Math.min(p.gap, 5000) * 0.5 ? this.send(now, me, true) : null;
      const moved = me.on ? this.off(me, L) : Math.hypot(me.E - L.E, me.N - L.N, me.y - L.y);
      return since > p.gap && (moved > p.slip || (d < 120 && Math.abs(wrap(me.yaw - L.yaw)) > 0.3))
        ? this.send(now, me, true)
        : null;
    }
    if (since < p.gap) return null;
    if (since > p.most) return this.send(now, me, false);
    const w = ahead(L, L.rest ? 0 : since / 1000),
      wrong = me.on && L.on ? this.off(me, L) : Math.hypot(w.E - me.E, w.N - me.N, w.y - me.y);
    return wrong > p.slip || (d < 60 && Math.abs(wrap(w.yaw - me.yaw)) > 0.25) ? this.send(now, me, false) : null;
  }
  off = (a, b) => Math.hypot(a.on.x - b.on.x, a.on.y - b.on.y, a.on.z - b.on.z);
  send(now, me, rest) {
    const s = { ...EMPTY, ...me, t: now, rest, path: [] },
      L = this.last;
    if (L && !me.jump && !me.seat && !me.on) {
      // the few points of the way that matter: where I set off, then again and again the one the curve misses by most
      let T = this.trail.filter((p) => p.t > now - 2500 && p.t > L.t + 20 && p.t < now - 20),
        from = L;
      if (L.rest && T.length) {
        let i = 0;
        while (i < T.length - 1 && Math.hypot(T[i + 1].E - L.E, T[i + 1].N - L.N, T[i + 1].y - L.y) < 0.03) i++;
        from = { ...T[i], vE: 0, vN: 0, vy: 0 };
        T = T.slice(i + 1);
      }
      const near = clamp(speedOf(me) * 0.01, 0.03, 1),
        mine = [];
      while (mine.length < (from === L ? 3 : 2)) {
        const nodes = [from, ...mine.map((p) => ({ ...p, bare: true })), s];
        speeds(nodes, 1);
        let worst = near,
          who = null;
        for (const p of T) {
          let i = 0;
          while (i < nodes.length - 2 && nodes[i + 1].t < p.t) i++;
          const q = between(nodes[i], nodes[i + 1], p.t),
            e = Math.hypot(q.E - p.E, q.N - p.N, q.y - p.y);
          if (e > worst) [worst, who] = [e, p];
        }
        if (!who) break;
        mine.push(who);
        mine.sort((a, b) => a.t - b.t);
      }
      s.path = from === L ? mine : [from, ...mine];
      s.path = s.path.filter((p) => Math.abs(p.E - s.E) < 320 && Math.abs(p.N - s.N) < 320 && Math.abs(p.y - s.y) < 320);
    }
    this.last = s;
    this.trail.length = 0;
    return s;
  }
}
const speedOf = (s) => Math.hypot(s.vE, s.vN);

const SOFT = 8; // how quickly a mistake is made good at most, 1/s
const latest = (d) => (d < 60 ? 500 : 900); // the longest delay, ms: what is near is played with
export class Track {
  L = []; // what is known, in order of time
  delay = 180; // ms behind the shared clock at which this one is shown
  want = 180;
  drift = 0; // ms of delay gained in a second
  gap = 3000; // usual time between messages
  off = { E: 0, N: 0, y: 0, yaw: 0, vE: 0, vN: 0, vy: 0, vyaw: 0 }; // what is still to be made good, and how fast it changes
  heard = 0;
  seen = 0; // the time shown last
  s = { ...EMPTY }; // where it was shown last
  // s: a state as read from the wire, now: the shared clock on arrival, d: how far from me
  add(s, now, d = 10) {
    const L = this.L,
      last = L[L.length - 1],
      slip = pulse(d).slip * 0.7 + 0.02;
    if (last && s.t <= last.t && !s.jump) return;
    const gap = last ? s.t - last.t : 0;
    this.heard = now;
    const T = this.seen,
      was = T && last && !s.jump ? this.raw(T, {}) : null;
    if (last && !last.rest) this.gap += (clamp(gap, 200, 30000) - this.gap) * 0.2;
    // since when was the last message no longer right? That long ago this one was needed
    if (last && !s.jump && gap < 6000) {
      const wrong = [...s.path, s].find((p) => {
        const q = ahead(last, last.rest ? 0 : Math.max(0, p.t - last.t) / 1000);
        return Math.hypot(q.E - p.E, q.N - p.N) > slip;
      });
      // in a train the place in there is told, without a speed: shown so late that the next one is known already
      const need = s.on ? (gap < 600 ? now - last.t : 0) : wrong ? now - Math.max(wrong.t, s.t - 600) : 0;
      if (need > this.want) this.want += (Math.min(need, latest(d)) - this.want) * 0.6;
    }
    const from = L.length;
    if (last && !s.jump)
      s.path.forEach((p, i) => {
        if (p.t <= L[L.length - 1].t) return;
        // who stood still did so until the first of these points
        L.push({ ...(last.rest && !i ? last : s), ...p, bare: !(last.rest && !i), vE: 0, vN: 0, vy: 0 });
      });
    L.push(s);
    speeds(L, from);
    if (L.length > 40) L.splice(0, L.length - 40);
    if (was) {
      const is = this.raw(T, {}),
        o = this.off,
        far = Math.hypot(was.E - is.E, was.N - is.N, was.y - is.y);
      if (far > 12 + speedOf(s) * 1.5) this.off = { E: 0, N: 0, y: 0, yaw: 0, vE: 0, vN: 0, vy: 0, vyaw: 0 };
      else {
        for (const k of ['E', 'N', 'y', 'vE', 'vN', 'vy']) o[k] += was[k] - is[k];
        o.yaw += wrap(was.yaw - is.yaw);
      }
    } else if (s.jump) this.off = { E: 0, N: 0, y: 0, yaw: 0, vE: 0, vN: 0, vy: 0, vyaw: 0 };
  }
  // without the making good
  raw(t, out) {
    const L = this.L,
      n = L.length;
    let i = n - 1;
    while (i > 0 && L[i].t > t) i--;
    const a = L[i],
      b = L[i + 1];
    out.of = a;
    if (!b || a.t > t) return ahead(a, a.rest ? 0 : Math.max(0, t - a.t) / 1000, clamp((this.gap * 1.6) / 1000, 4, 45), out); // prettier-ignore
    if (b.jump) return ahead(a, 0, 1, out);
    return between(a, b, t, out);
  }
  // where to show it now. dt: seconds since the last time
  step(now, dt, d = 10) {
    const L = this.L;
    if (!L.length) return null;
    this.want = Math.max(90, Math.min(this.want, latest(d)) - dt * 12);
    const more = this.want - this.delay;
    // time runs a little slower or faster until it fits, and changes its pace gently
    this.drift += (clamp(more * 1.5, -60, 140) - this.drift) * Math.min(1, dt * 3);
    this.delay += this.drift * dt;
    let t = now - this.delay;
    if (t < this.seen) t = this.seen;
    // after a pause of the page there is nothing to make up for
    if (dt > 1) this.off = { E: 0, N: 0, y: 0, yaw: 0, vE: 0, vN: 0, vy: 0, vyaw: 0 };
    this.seen = t;
    while (L.length > 2 && L[1].t < t - 3000) L.shift();
    const s = this.raw(t, this.s),
      of = s.of,
      o = this.off,
      // gently enough that nobody walks backwards or is thrown about for it
      far = Math.hypot(o.E, o.N) || 1e-3,
      speed = Math.max(1, speedOf(s)),
      soft = clamp(Math.min((1.3 * speed) / far, Math.sqrt((8 + speed) / far)), 1.2, SOFT),
      e = Math.exp(-soft * dt);
    for (const [p, v] of [
      ['E', 'vE'],
      ['N', 'vN'],
      ['y', 'vy'],
      ['yaw', 'vyaw'],
    ]) {
      // prettier-ignore
      const c = o[v] + soft * o[p];
      o[p] = (o[p] + c * dt) * e;
      o[v] = c * e - soft * o[p]; // critically damped: without a kink and without swinging
      s[p] += o[p];
      if (p !== 'yaw') s[v] += o[v];
    }
    s.t = t;
    for (const k of ['mode', 'bits', 'act', 'seat', 'rest']) s[k] = of[k];
    s.on = of.on ? this.inside(t, dt, of) : (this.in = null);
    s.turn = of.turn;
    s.pitch += (of.pitch - s.pitch) * Math.min(1, dt * 8);
    s.roll += (of.roll - s.roll) * Math.min(1, dt * 8);
    s.age = of.act ? of.age + Math.max(0, t - of.t) / 1000 : 0;
    s.yaw = wrap(s.yaw);
    return s;
  }
  // the place in a train at that time, in its own axes, and how fast one walks there
  inside(t, dt, a) {
    const b = this.L[this.L.indexOf(a) + 1],
      p = a.on,
      q = b?.on?.id === p.id && b.t > t ? b.on : p,
      // who has stood there for long set off just before the message
      from = q === p ? 0 : Math.max(a.t, b.t - 350),
      u = q === p ? 0 : clamp((t - from) / Math.max(1, b.t - from), 0, 1),
      was = this.in?.id === p.id ? this.in : null,
      I = was ?? (this.in = { ...p, vx: 0, vz: 0 });
    if (!dt) return I;
    const k = was ? 1 - Math.exp(-14 * dt) : 1,
      { x, z } = I;
    const to = (c) => p[c] + (q[c] - p[c]) * u - I[c],
      far = Math.hypot(to('x'), to('z')) * k,
      // late news are made good at a brisk walk, not with a leap
      slow = far > 2.4 * dt && far < 4 * k ? (2.4 * dt) / far : 1;
    for (const c of ['x', 'y', 'z']) I[c] += to(c) * k * slow;
    I.yaw = wrap(I.yaw + wrap(p.yaw + wrap(q.yaw - p.yaw) * u - I.yaw) * k);
    const e = 1 - Math.exp(-10 * dt);
    I.vx += ((I.x - x) / dt - I.vx) * e;
    I.vz += ((I.z - z) / dt - I.vz) * e;
    return I;
  }
  // the latest place known, as good as can be told: for the map and for distances
  place(now, out = {}) {
    const a = this.L[this.L.length - 1];
    return a ? ahead(a, a.rest ? 0 : clamp((now - a.t) / 1000, 0, 30), 6, out) : null;
  }
}
export { MODE };
