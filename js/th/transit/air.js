// The airports and who is in the air above them: every airliner comes in, taxies to its stand, waits, and leaves again as the clock says, so
// all players see the same one. Pure sums, runs in Node; pipeline/country/transit_air.mjs has put the turns in an order in which nobody meets.
//
//   const F = readAir(await (await fetch('air.json')).json())
//   F[i].each(t, (no, w) => ...)      w: { E, N, h (wheels, above the runway), a (nose, east to north), pitch, roll, v, stage, kind, gear, run }
//   F[i].where(no, t, w), F[i].arrivals(t, n), F[i].departures(t, n), F[i].top(E, N): height of the field there
import { Course, below } from './course.js';
import { steer } from './water.js';
import { dice } from '../../play/online/clock.js';
const R = Math.PI / 180;
// touch: speed over the threshold; off: speed at which it leaves the ground; up: angle of climb; base: from the main wheels to the nose wheel;
// half: room it needs round its middle; round: how tightly it turns
export const PLANES = {
  j: {
    model: 'jet',
    touch: 66,
    off: 74,
    pull: 2.1,
    up: 8,
    base: 12.6,
    half: 19,
    round: 17,
    push: true,
    th: 'เครื่องบินโดยสาร',
    en: 'Airliner',
  },
  w: { model: 'wide', touch: 70, off: 80, pull: 1.95, up: 7, base: 25, half: 31, round: 24, push: true, th: 'เครื่องบินลำตัวกว้าง', en: 'Wide-body airliner' }, // prettier-ignore
  p: { model: 'prop', touch: 54, off: 58, pull: 1.9, up: 6, base: 10.8, half: 14, round: 13, push: false, th: 'เครื่องบินใบพัด', en: 'Turboprop' }, // prettier-ignore
};
export const FINAL = 330, // seconds before touching down at which it comes in sight
  GONE = 230, // seconds after leaving the ground until it is out of sight
  DOWN = 300; // metres behind the threshold where the wheels touch
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
// a bent line, points 3 m apart, its corners rounded; the ends stay
function smooth(P, step = 3, sigma = 8) {
  const c = Course.fromKnots(...clean(P)),
    n = Math.max(2, Math.round(c.len / step)),
    E = [],
    N = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * c.len,
      k = below(c.s, x),
      j = Math.min(c.n - 1, k + 1),
      t = j > k ? Math.min(1, (x - c.s[k]) / (c.s[j] - c.s[k])) : 0;
    E.push(c.E[k] + (c.E[j] - c.E[k]) * t);
    N.push(c.N[k] + (c.N[j] - c.N[k]) * t);
  }
  const X = [],
    Y = [],
    most = Math.ceil((2.5 * sigma) / step);
  for (let i = 0; i <= n; i++) {
    const r = Math.min(most, i, n - i);
    let e = 0,
      o = 0,
      w = 0;
    for (let k = -r; k <= r; k++) {
      const g = Math.exp(-0.5 * ((k * step) / sigma) ** 2);
      e += g * E[i + k];
      o += g * N[i + k];
      w += g;
    }
    X.push(e / w);
    Y.push(o / w);
  }
  return Course.fromKnots(...clean(X.map((x, i) => [x, Y[i]])));
}
function clean(P) {
  const E = [P[0][0]],
    N = [P[0][1]];
  for (const [e, n] of P)
    if (Math.hypot(e - E[E.length - 1], n - N[N.length - 1]) > 0.4) {
      E.push(e);
      N.push(n);
    }
  return [E, N];
}
// where it points with its main wheels at s and its nose wheel ahead on the same line
function heading(c, s, nose) {
  c.at(s, Q);
  const [e, n] = Q;
  c.at(Math.min(c.len, s + nose), Q);
  return Math.atan2(Q[1] - n, Q[0] - e);
}
// how fast it goes along a course. v0, v1: at its ends; free(s): the limit there -> { S, V, T, total }
function pace(c, v0, v1, free, { side = 0.75, up = 0.7, coast = 0, nose = 0 } = {}) {
  const n = Math.max(2, Math.ceil(c.len / 4)),
    S = new Float64Array(n + 1),
    V = new Float64Array(n + 1),
    T = new Float64Array(n + 1),
    hard = (v) => (v > 14 ? 1.9 : 0.75);
  for (let i = 0; i <= n; i++) {
    S[i] = (i / n) * c.len;
    V[i] = Math.min(free(S[i]), Math.max(1.6, Math.sqrt(side * Math.abs(c.bend(S[i], 5)))));
    // in a tight turn the tail swings round fast: no more than .42 radians a second
    if (nose && S[i] + nose < c.len - 2) {
      const d = heading(c, S[i] + 1, nose) - heading(c, Math.max(0, S[i] - 1), nose),
        turn = Math.abs(d - 2 * Math.PI * Math.round(d / (2 * Math.PI))) / 2;
      V[i] = Math.min(V[i], Math.max(0.8, 0.42 / Math.max(turn, 1e-3)));
    }
  }
  const d = S[1];
  V[0] = v0;
  V[n] = v1;
  for (let i = 1; i < n; i++) {
    const v = V[i - 1];
    V[i] = Math.min(V[i], v > 14 && coast ? Math.sqrt(Math.max(100, v * v - 2 * coast * d)) : Math.sqrt(v * v + 2 * up * d));
  }
  for (let i = n - 1; i > 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * hard(V[i + 1]) * d));
  for (let i = 1; i <= n; i++) T[i] = T[i - 1] + (2 * d) / Math.max(0.6, V[i] + V[i - 1]);
  return { S, V, T, total: T[n] };
}
const now = [0, 0];
function when(p, x) {
  const { S, V, T } = p,
    i = Math.min(below(T, x), T.length - 2),
    d = T[i + 1] - T[i],
    t = Math.max(0, Math.min(1, (x - T[i]) / d)),
    // between two entries the speed changes evenly
    s = S[i] + d * (V[i] * t + ((V[i + 1] - V[i]) * t * t) / 2);
  now[0] = Math.min(S[i + 1], s);
  now[1] = V[i] + (V[i + 1] - V[i]) * t;
  return now;
}
const Q = [0, 0, 0, 0, 0];
export class Field {
  constructor(d) {
    Object.assign(this, {
      id: d.id,
      th: d.th,
      en: d.en,
      E: d.E,
      N: d.N,
      beat: d.beat * 60,
      who: d.who,
      slots: d.slots || [],
      h: d.h || [0, 0, 0],
      unsure: !d.h,
    });
    const pts = (A) => Array.from({ length: A.length / 2 }, (_, i) => [d.E + A[2 * i] / 10, d.N + A[2 * i + 1] / 10]);
    this.runs = d.runs.map((r) => {
      const [a] = pts(r.a),
        [b] = pts(r.b),
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / len,
        uy = (b[1] - a[1]) / len;
      return { a, b, len, ux, uy, w: r.w, dir: Math.atan2(uy, ux), head: r.head };
    });
    this.land = this.runs[d.land];
    this.leave = this.runs[d.leave];
    this.taxi = d.taxi.map(pts);
    this.apron = d.apron.map(pts);
    this.stands = d.stands.map((s) => ({ at: pts(s.at)[0], in: pts(s.in), out: pts(s.out), ways: {} }));
    this.box = [1e9, 1e9, -1e9, -1e9];
    for (const r of this.runs)
      for (const p of [r.a, r.b])
        this.box = [
          Math.min(this.box[0], p[0]),
          Math.min(this.box[1], p[1]),
          Math.max(this.box[2], p[0]),
          Math.max(this.box[3], p[1]),
        ];
    this.round = this.slots.length * this.beat;
  }
  /** its height, slope and bend from what the land says (at: E, N -> metres) at 41 places along the main runway, by least squares */
  survey(at) {
    const r = this.runs[0],
      A = [0, 1, 2].map(() => [0, 0, 0]),
      b = [0, 0, 0];
    for (let n = 0; n <= 40; n++) {
      const s = (n / 40) * r.len,
        E = r.a[0] + r.ux * s,
        N = r.a[1] + r.uy * s,
        u = ((E - this.E) * r.ux + (N - this.N) * r.uy) / 1000,
        w = n < 3 || n > 37 ? 12 : 1, // the ends count for more: there a runway that lies too deep or too high shows
        h = at(E, N);
      for (let i = 0; i < 3; i++) {
        b[i] += w * h * u ** i;
        for (let j = 0; j < 3; j++) A[i][j] += w * u ** (i + j);
      }
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        if (j === i) continue;
        const k = A[j][i] / A[i][i];
        for (let q = 0; q < 3; q++) A[j][q] -= k * A[i][q];
        b[j] -= k * b[i];
      }
    const h = b.map((v, i) => v / A[i][i]);
    // no runway is steeper than one in eighty
    return [h[0], Math.max(-12, Math.min(12, h[1])), Math.max(-3, Math.min(3, h[2]))].map((v) => +v.toFixed(3));
  }
  /** height of the field above the sea: it slopes only along its main runway */
  top(E, N) {
    const r = this.runs[0],
      u = ((E - this.E) * r.ux + (N - this.N) * r.uy) / 1000,
      v = Math.max(-2.2, Math.min(2.2, u));
    return this.h[0] + this.h[1] * v + this.h[2] * v * v;
  }
  // everything about one kind of plane at one stand: the way in, the way back, the way out
  ways(i, kind) {
    const S = this.stands[i];
    return S.ways[kind] || (this.lazy ? null : (S.ways[kind] = this.make(S, PLANES[kind])));
  }
  // To work them out takes a third of a second for a large airport: done in the worker, and taken over by the page
  pack() {
    const c = (q) => q && { E: q.E, N: q.N, s: q.s };
    return this.slots.map((s) => {
      if (!s) return null;
      const w = this.ways(s[0], s[1]);
      return { ...w, come: c(w.come), back: c(w.back), gone: c(w.gone) };
    });
  }
  take(packed) {
    const c = (q) => q && new Course(q.E, q.N, q.s);
    packed.forEach((w, i) => {
      if (w) this.stands[this.slots[i][0]].ways[this.slots[i][1]] = { ...w, come: c(w.come), back: c(w.back), gone: c(w.gone) };
    });
    this.ready = true;
  }
  make(S, P) {
    const L = this.land,
      G = this.leave,
      on = (r, s, left = 0) => [r.a[0] + r.ux * s - r.uy * left, r.a[1] + r.uy * s + r.ux * left],
      along = (r, p) => (p[0] - r.a[0]) * r.ux + (p[1] - r.a[1]) * r.uy,
      round = P.round;
    // ---- in ----
    const slow = DOWN + P.touch ** 2 / 3.3,
      x = along(L, S.in[0]),
      A = [on(L, DOWN)];
    let quick; // metres rolled before it has to be slow
    if (x < slow) {
      const X = Math.min(L.len - 45, Math.max(slow, x + 70)),
        turn = steer([...on(L, X), L.dir], [...on(L, X - 50), L.dir + Math.PI], round);
      A.push(on(L, X), ...turn, on(L, X - 50));
      quick = X - DOWN;
    } else quick = x - DOWN;
    A.push(...S.in);
    const come = smooth(A, 3, round * 0.65),
      comes = pace(come, P.touch, 0, (s) => (s < quick ? 80 : 9), { coast: 1.1, nose: P.base });
    // ---- out ----
    come.at(come.len, Q);
    const nose = Math.atan2(Q[3], Q[2]),
      J = S.out[1],
      after = S.out.slice(2).find((p) => Math.hypot(p[0] - J[0], p[1] - J[1]) > 18) || S.out[S.out.length - 1],
      go = Math.atan2(after[1] - J[1], after[0] - J[0]),
      ahead = Math.cos(Math.atan2(J[1] - S.at[1], J[0] - S.at[0]) - nose) > -0.5;
    let back = null,
      B;
    const rest = S.out.slice(S.out.indexOf(after));
    if (ahead) B = [S.at, ...S.out.slice(1)];
    else if (P.push) {
      const e = [J[0] - Math.cos(go) * 40, J[1] - Math.sin(go) * 40],
        near = [J[0] - Math.cos(go) * 28, J[1] - Math.sin(go) * 28],
        t = [S.at[0] - Math.cos(nose) * 12, S.at[1] - Math.sin(nose) * 12], // straight back first
        w = steer([...t, nose + Math.PI], [...near, go + Math.PI], round * 1.2);
      back = smooth([S.at, t, ...w, near, e], 2, 5);
      B = [e, J, ...rest];
    } else {
      const e = [J[0] + Math.cos(go) * 14, J[1] + Math.sin(go) * 14];
      const t = [S.at[0] + Math.cos(nose) * 10, S.at[1] + Math.sin(nose) * 10];
      B = [S.at, t, ...steer([...t, nose], [...e, go], round), e, ...rest];
    }
    const y = along(G, S.out[S.out.length - 1]);
    let up; // where on the runway it begins to run
    if (y > 200) {
      up = 75;
      B.push(on(G, 125), ...steer([...on(G, 95), G.dir + Math.PI], [...on(G, up - 20), G.dir], round), on(G, up - 20), on(G, up));
    } else {
      up = Math.max(30, y + 60);
      B.push(on(G, up - 25), on(G, up));
    }
    const gone = smooth(B, 3, round * 0.65),
      goes = pace(gone, 0, 0, () => 10, { nose: P.base }),
      backs = back && pace(back, 0, 0, () => 1.7, { side: 0.4, up: 0.2 });
    return {
      come,
      comes,
      quick,
      back,
      backs,
      gone,
      goes,
      up,
      start: back ? 45 : 0,
      out: (backs ? backs.total + 45 : 0) + goes.total,
    };
  }
  // where a plane goes after it has begun to run, by the second: metres along, height, angle of climb, metres to the side, heading
  climb(kind, side) {
    const P = PLANES[kind],
      key = kind + side;
    if ((this.climbs ??= {})[key]) return this.climbs[key];
    const T = [],
      t0 = P.off / P.pull;
    let x = 0,
      y = 0,
      h = 0,
      v = 0,
      a = 0;
    const dt = 0.1;
    for (let i = 0; i <= (t0 + GONE) / dt; i++) {
      const t = i * dt - t0,
        up = P.up * R * ease(t / 7) * (1 - 0.35 * ease((t - 70) / 60)),
        bend = side * 0.024 * ease((t - 42) / 6) * (1 - ease((t - 42 - (side ? 34 : 0)) / 6));
      if (i % 10 === 0) T.push([x, y, h, a, up, bend, v]);
      v = t < 0 ? P.pull * i * dt : Math.min(P.off * 1.45, v + 0.55 * dt);
      a += bend * dt;
      h += v * Math.sin(up) * dt;
      x += v * Math.cos(up) * Math.cos(a) * dt;
      y += v * Math.cos(up) * Math.sin(a) * dt;
    }
    return (this.climbs[key] = { T, t0 });
  }
  // number of the flight that touched down last
  turn(t) {
    return Math.floor(t / this.beat);
  }
  slot(no) {
    const n = this.slots.length;
    return n ? this.slots[((no % n) + n) % n] : null;
  }
  // the flights that can be about at time t: from first(t) down to last(t)
  first(t) {
    return this.slots.length ? Math.floor((t + FINAL) / this.beat) : -1;
  }
  last(t) {
    if (!this.slots.length) return 0;
    this.most ??= Math.max(0, ...this.slots.map((s) => (s ? s[2] : 0))) + 1;
    return this.first(t) - this.most - Math.ceil((GONE + 60 + FINAL) / this.beat);
  }
  each(t, f) {
    for (let no = this.first(t); no >= this.last(t); no--) {
      const w = this.where(no, t);
      if (w) f(no, w);
    }
  }
  // x: seconds since it touched down, or null
  where(no, t, w = {}) {
    const s = this.slot(no);
    if (!s) return null;
    const [stand, kind, beats] = s,
      x = t - no * this.beat,
      P = PLANES[kind];
    if (x < -FINAL) return null;
    const W = this.ways(stand, kind);
    if (!W) return null;
    const off = (beats + 0.5) * this.beat; // it begins to run half way between two landings
    if (x > off + P.off / P.pull + GONE) return null;
    Object.assign(w, { kind, stand, pitch: 0, roll: 0, gear: 1, h: 0, run: 1 });
    const L = this.land;
    if (x < 0) {
      const d = -x * P.touch * 1.04;
      w.stage = 'final';
      w.E = L.a[0] + L.ux * (DOWN - d);
      w.N = L.a[1] + L.uy * (DOWN - d);
      w.h = 0.0524 * (Math.sqrt(d * d + 150 * 150) - 150);
      w.a = L.dir;
      w.pitch = (3 + 2.5 * ease(1 - d / 500)) * R;
      w.v = P.touch * 1.04;
      w.roll = 0.02 * Math.sin(x * 0.7 + no) * ease(d / 900);
      w.gear = d < 6500 ? 1 : 0;
    } else if (x < W.comes.total) {
      const [q, v] = when(W.comes, x);
      this.follow(W.come, q, P, w);
      w.stage = q < W.quick ? 'landed' : 'in';
      w.v = v;
      w.pitch = 5.5 * R * (1 - ease(x / 5));
    } else if (x < off - W.out) {
      this.follow(W.come, W.come.len, P, w);
      w.stage = 'stand';
      w.v = 0;
      w.run = Math.max(1 - ease((x - W.comes.total - 8) / 15), 0);
    } else if (x < off) {
      let q = x - off + W.out;
      if (W.back && q < W.backs.total + 45) {
        const [s0, v] = when(W.backs, Math.min(q, W.backs.total));
        this.tail(W.back, s0, P, w);
        w.stage = 'back';
        w.v = q < W.backs.total ? -v : 0;
        w.run = ease((q - W.backs.total) / 30);
      } else {
        const [s1, v] = when(W.goes, W.back ? q - W.backs.total - 45 : q);
        this.follow(W.gone, s1, P, w);
        w.stage = 'out';
        w.v = v;
      }
    } else {
      const turns = this.id === 'cnx' ? [0, -1] : [0, 1, -1], // west of Chiang Mai stands a mountain
        side = turns[Math.floor(dice(71, no, this.E) * turns.length)],
        C = this.climb(kind, side),
        y = Math.min(C.T.length - 1.001, x - off),
        i = Math.floor(y),
        f = y - i,
        a = C.T[i],
        b = C.T[i + 1],
        G = this.leave,
        m = (k) => a[k] + (b[k] - a[k]) * f,
        X = W.up + m(0),
        Y = m(1),
        air = y - C.t0;
      w.stage = air < 0 ? 'run' : 'climb';
      w.E = G.a[0] + G.ux * X - G.uy * Y;
      w.N = G.a[1] + G.uy * X + G.ux * Y;
      w.h = m(2);
      w.a = G.dir + m(3);
      w.pitch = m(4) + 4.5 * R * ease((air + 2.5) / 3.5) * (1 - 0.4 * ease((air - 20) / 20));
      w.roll = -Math.sign(side) * 0.42 * (Math.abs(m(5)) / 0.024);
      w.v = m(6);
      w.gear = air < 7 ? 1 : 0;
    }
    return w;
  }
  // the main wheels run along the course, the nose a wheelbase further on points the way
  follow(c, s, P, w) {
    c.at(s, Q);
    const e = Q[0],
      n = Q[1],
      dx = Q[2],
      dy = Q[3];
    w.E = e;
    w.N = n;
    if (s + P.base < c.len) {
      c.at(s + P.base, Q);
      w.a = Math.atan2(Q[1] - n, Q[0] - e);
      // the first metres and the last ones flow into what comes before and after
      const k = Math.min(1, (c.len - s - P.base) / 12, s / 14);
      if (k < 1) w.a = dy === 0 && dx === 0 ? w.a : mix(Math.atan2(dy, dx), w.a, k);
    } else w.a = Math.atan2(dy, dx);
  }
  tail(c, s, P, w) {
    c.at(s, Q);
    w.E = Q[0];
    w.N = Q[1];
    w.a = Math.atan2(-Q[3], -Q[2]);
  }
  /** the next to land and to leave: [{ no, in: seconds, kind, to | from: another field }] */
  arrivals(t, n = 4, fields = null) {
    const out = [];
    for (let no = Math.floor(t / this.beat) + 1; out.length < n && no < t / this.beat + this.slots.length + 1; no++)
      if (this.slot(no)) out.push({ no, in: no * this.beat - t, kind: this.slot(no)[1], from: this.partner(no, fields) });
    return out;
  }
  departures(t, n = 4, fields = null) {
    const out = [];
    for (let no = Math.floor(t / this.beat) - (this.most || 40); no < t / this.beat + this.slots.length + 1; no++) {
      const s = this.slot(no),
        at = s && (no + s[2] + 0.5) * this.beat - t;
      if (s && at > 0) out.push({ no, in: at, kind: s[1], to: this.partner(no + s[2], fields) });
    }
    return out.sort((a, b) => a.in - b.in).slice(0, n);
  }
  // the capital flies everywhere, everywhere flies mostly to the capital
  partner(no, fields) {
    if (!fields) return null;
    const big = ['bkk', 'dmk'],
      can = fields.filter((f) => f !== this && f.slots.length && big.includes(f.id) !== big.includes(this.id));
    return can.length ? can[Math.floor(dice(72, no, this.E) * can.length)] : null;
  }
}
const mix = (a, b, k) => {
  const d = b - a - 2 * Math.PI * Math.round((b - a) / (2 * Math.PI));
  return a + d * k;
};
export const readAir = (list) => list.map((d) => new Field(d));
