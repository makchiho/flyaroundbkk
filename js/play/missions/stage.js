// The camera of the scenes. A scene knows who stands where; this decides from where one sees them: what the mission asks for (shots in the
// scene's spec), and otherwise by the old rules of the trade: first both of them, then whoever speaks over the shoulder of whoever listens,
// closer when it matters, and never across the line between the two, so that left stays left. The picture keeps breathing a little; walls and
// ground are kept out of it. Everything in country metres (E, N) and metres of height, no page and no three.js in here.
//
//   shots: { line: [kind, ...] }   ['two', a, b]  ['over', a, b] behind a, looking at b  ['close', a]  ['wide', a]  ['by', a] low, as it goes by
//          ['crane', from, a, height, seconds] comes down from high above `from` to a (or the other way when a is a place)
//          ['toward', place] from behind the middle of the scene, between everybody, at that place: slowly closer
//          ['spot', [right, ahead, up], [right, ahead, up], fov, drift] from there to there, metres from the place of the scene
//          ['toward', place, far, up] from that many metres behind, low, looking up by that slope: everybody small before what is great
//          ['after', [right, ahead, up], [right, ahead, up], fov, share] from there: first at that place, then after what flies up (rocket.js); a last number: how much of the way the eye goes with it
//          ['insert', thing] what is in their hands  ['cut', place, a] as seen from there  ['screen', what] the shadow play: what is on its cloth (told, js/th/nang-talung/play.js)
import { readTime } from './steps.js';
const { sin, cos, atan2, hypot, max, min, PI, exp, abs } = Math,
  ss = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x)),
  mix = (a, b, t) => a + (b - a) * t;
// shots in which the camera itself goes somewhere
const MOVES = new Set(['crane', 'after', 'by']);
/** whom a line is spoken to: the one named; who hands something over, the player; else whoever spoke before */
export const spokenTo = (who, o = {}, before) => o.look ?? (o.act !== 'give' && before && before !== who ? before : 'you');
export class Stage {
  /** w: { who(id) -> { E, N, y, yaw, tall } | null, place(name) -> { E, N, y } | null, high(E, N, y) -> ground, clear([E,N,y], [E,N,y]) -> 0..1, aspect() -> width to height of the screen } */
  constructor(w, spec = {}, lines = []) {
    this.w = w;
    this.spec = spec;
    this.lines = lines;
    this.t = 0;
    this.shot = null;
    this.eye = null;
    this.side = 0; // which side of the line the camera stays on
    this.cast = Object.keys(spec.cast ?? {});
    this.last = null;
  }
  /** a line begins: another picture, or the same one a little longer */
  line(n, [who, th, en, o = {}] = []) {
    // (the first line is told twice: when the scene is set, and when it is spoken)
    if (this.says !== who) this.before = this.says ?? this.spec.said;
    this.says = who;
    const to_ = spokenTo(who, o, this.before);
    const asked = (Array.isArray(o.shot) ? o.shot : null) ?? this.spec.shots?.[n];
    // a face is seen from where it looks
    if (asked?.[0] === 'close' && !asked[2] && asked[1] === who && to_ !== who && this.w.who(to_)) return ((this.last = null), this.cut(['close', who, to_], n)); // prettier-ignore
    if (asked) return ((this.last = null), this.cut(asked, n));
    const here = this.w.who(who),
      // from beside whoever is spoken to: there the face looks, and with three of them that is not just anybody else
      off = (id) => {
        const q = id !== who && this.w.who(id);
        return q ? Math.acos(cos(atan2(q.E - here.E, q.N - here.N) - (here.yaw ?? 0))) : 9;
      },
      near = to_ !== who && this.w.who(to_) ? to_ : this.other(who),
      // but nobody is filmed from behind for that: who sits or kneels does not turn round for everybody
      to = here && !o.look && off(near) > 1.6 && off('you') < 1.2 ? 'you' : near;
    if (!here) return this.shot || this.cut(['wide', this.cast[0] ?? 'you'], n);
    if (this.last === who && this.shot && this.t < 6.5) return; // the same person goes on
    this.last = who;
    const long = readTime(th ?? '', en ?? '');
    // short words come close, long ones over the shoulder; every now and then all of them again
    if (!this.shot || (n % 7 === 6 && this.cast.length > 1)) return this.cut(['two', who, to], n);
    this.cut(long < 2.6 || n % 3 === 2 ? ['close', who, to] : ['over', to, who], n);
  }
  other(who) {
    if (this.last && this.last !== who && this.w.who(this.last)) return this.last;
    return this.cast.find((c) => c !== who && this.w.who(c)) ?? 'you';
  }
  cut(shot, n = 0) {
    // what lies on the table stays there; what was held up is put away
    if (this.thing && !this.thing.lies) this.thing = null;
    this.shot = shot;
    this.t = 0;
    this.n = n;
    this.from = null;
  }
  /** Before the curtain goes up: a shot that was set while the land was still coming in stood where there was room then, thirty metres up
   *  over a hill that was not there yet. It is set once more, now that everything stands */
  anew() {
    this.side = this.t = 0;
    this.sided = false;
    this.room = this.beside = this.kept = this.shut = this.from = null;
  }
  // the head of somebody, or a place as if somebody stood there
  head(id, up = 0.93) {
    const p = this.w.who(id);
    if (p?.eyes) return [p.E, p.N, p.y + (p.eyes * up) / 0.93, p.yaw ?? 0];
    if (p) return [p.E, p.N, p.y + (p.tall ?? 1.65) * (p.sits ? (p.sits < 0.2 ? 0.52 : 0.76) : 1) * up, p.yaw ?? 0];
    const q = this.w.place(id);
    return q ? [q.E, q.N, (q.y ?? 0) + 1.5, q.yaw ?? 0] : null;
  }
  // on which side of the line from a to b the camera stands: settled once in a scene, by where there is more room
  across(a, b) {
    const yaw = atan2(b[0] - a[0], b[1] - a[1]);
    if (!this.side) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
        room = (s) => this.w.clear(m, [m[0] + sin(yaw + (s * PI) / 2) * 6, m[1] + cos(yaw + (s * PI) / 2) * 6, m[2] + 0.4]);
      // two who sit side by side and look the same way are seen from where they look to
      const faces = cos((a[3] ?? 0) - yaw - PI / 2) + cos((b[3] ?? 0) - yaw - PI / 2);
      this.side = room(1) + 0.4 * (faces > 0.6) >= room(-1) + 0.4 * (faces < -0.6) ? 1 : -1;
      this.first = yaw;
    }
    // the line may turn as people do: stay on the side of the first one
    return cos(yaw - this.first) >= 0 ? this.side : -this.side;
  }
  /** -> { eye: [E, N, y], at: [E, N, y], fov } */
  frame(dt) {
    this.t += dt;
    const [kind, a = 'you', b, c, d, e] = this.shot ?? ['wide', this.cast[0]],
      t = this.t,
      A = this.head(a) ?? this.head(this.cast[0]) ?? this.head('you');
    if (!A) return null;
    const B = (b && this.head(b)) || this.head(this.other(a)) || A,
      f = { two: this.two, over: this.over, close: this.close, wide: this.wide, crane: this.crane, by: this.by, insert: this.insert, toward: this.toward, spot: this.spot, after: this.after, cut: this.cutTo, screen: this.screen }[kind] ?? this.wide; // prettier-ignore
    const o = f.call(this, A, B, t, { a, b, c, d, e });
    // somebody else stands where the camera would: from in front, then
    // (and it stays there until the next shot: people sway, and the picture would leap to and fro with them)
    if (
      kind === 'over' &&
      this.shut !== this.shot &&
      (this.cast.some((id) => id !== a && this.near(id, o.eye)) || (t < 0.2 && this.w.clear(o.at, o.eye) < 0.75))
    )
      // prettier-ignore
      this.shut = this.shot;
    if (kind === 'over' && this.shut === this.shot) return this.fit(this.settle(this.close(B, A, t)), 'over', a, b);
    if (o.whole) return this.settle(o);
    return this.fit(this.settle(o), kind, a, b);
  }
  get upright() {
    return (this.w.aspect?.() ?? 1.78) < 1.25;
  }
  /** On an upright screen a picture is a third as wide: whoever would be in it on a wide one is kept in it, by turning the lens a little and, where
   *  that is not enough, by a wider one. Who that is, is settled as the shot begins */
  fit(o, kind, a, b) {
    if (!o || !this.upright) return o;
    const q = this.w.aspect(),
      { eye, at } = o,
      w = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]],
      flat = hypot(w[0], w[1]) || 1e-6,
      half = Math.tan((o.fov * PI) / 360),
      // to the right of the middle, as an angle, and how much of it a head and its shoulder take
      seen = (id) => {
        const h = this.head(id);
        if (!h) return null;
        const v = [h[0] - eye[0], h[1] - eye[1], h[2] - eye[2]],
          deep = (v[0] * w[0] + v[1] * w[1]) / flat,
          right = (v[0] * w[1] - v[1] * w[0]) / flat;
        return { id, deep, x: atan2(right, deep), m: atan2(0.3, max(0.3, deep)), up: abs(v[2] / deep - w[2] / flat) };
      },
      hold = kind === 'close' ? [a] : kind === 'over' ? [b] : kind === 'two' ? [a, b] : null;
    if (this.kept?.shot !== this.shot || this.kept.n !== this.n || this.t < 0.3) {
      const all = (hold ?? (kind === 'insert' ? [] : ['you', ...this.cast]))
        .map(seen)
        .filter((h) => h && h.deep > 0.5 && (hold || (h.deep < 16 && abs(Math.tan(h.x)) < half * 1.7 && h.up < half)));
      // too far apart for any lens: whoever speaks, and who is closest to them
      const lead = all.find((h) => h.id === this.says) ?? all.toSorted((h, k) => abs(h.x) - abs(k.x))[0];
      all.sort((h, k) => abs(h.x - lead.x) - abs(k.x - lead.x));
      const span = () => max(...all.map((h) => h.x + h.m)) - min(...all.map((h) => h.x - h.m));
      while (all.length > 1 && 2 * atan2(Math.tan(span() / 2) / q, 1) > (62 * PI) / 180) all.pop();
      this.kept = { shot: this.shot, n: this.n, ids: all.map((h) => h.id) };
    }
    const is = this.kept.ids.map(seen).filter((h) => h && h.deep > 0.3);
    if (!is.length) return kind === 'insert' ? o : { ...o, fov: min(max(o.fov, 60), o.fov * 1.25) };
    const lo = min(...is.map((h) => h.x - h.m)),
      hi = max(...is.map((h) => h.x + h.m)),
      need = (2 * atan2(Math.tan(min(1.2, (hi - lo) / 2)) / q, 1) * 180) / PI,
      fov = min(66, max(o.fov, need)),
      room = atan2(Math.tan((fov * PI) / 360) * q, 1),
      turn = hi - lo >= 2 * room ? (lo + hi) / 2 : hi > room ? hi - room : lo < -room ? lo + room : 0,
      c = cos(turn),
      n = sin(turn);
    return { ...o, fov, at: [eye[0] + w[0] * c + w[1] * n, eye[1] + w[1] * c - w[0] * n, at[2]] };
  }
  near(id, eye) {
    const p = this.w.who(id);
    return p && hypot(p.E - eye[0], p.N - eye[1]) < 0.45;
  }
  two(A, B, t) {
    const far = max(1.1, hypot(A[0] - B[0], A[1] - B[1])),
      yaw = atan2(B[0] - A[0], B[1] - A[1]),
      s = this.across(A, B),
      m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 - 0.22],
      tall = this.upright,
      r = max(2.3, far * 1.15 + 1.1) * (tall ? 1.35 : 1) + 0.05 * t;
    // where nothing is in the way and nobody's head covers the other's: looked for once a shot
    if (this.pair?.n !== this.n || this.pair.shot !== this.shot) {
      const from = (o) => [m[0] + sin(yaw + s * o) * r, m[1] + cos(yaw + s * o) * r, m[2] + 0.2],
        worth = (o, i) => {
          const e = from(o),
            [p, q] = [A, B].map((h) => atan2(h[0] - e[0], h[1] - e[1])),
            apart = A === B ? 1 : min(1, abs(sin(p - q)) / 0.22);
          // a third one before either of them
          const hides = ['you', ...this.cast].some((id) => {
            const h = this.head(id);
            if (!h || [A, B].some((q) => hypot(q[0] - h[0], q[1] - h[1]) < 0.3)) return false;
            return [A, B].some((q) => {
              const dx = q[0] - e[0],
                dy = q[1] - e[1],
                k = ((h[0] - e[0]) * dx + (h[1] - e[1]) * dy) / (dx * dx + dy * dy || 1);
              return k > 0 && k < 1 && hypot(e[0] + dx * k - h[0], e[1] + dy * k - h[1]) < 0.42;
            });
          });
          // the other side of the line only for a good reason once one of the two has been seen from this one
          return min(1, this.w.clear(m, e)) + apart - (hides ? 0.8 : 0) - 0.02 * i - (o < 0 && this.sided ? 0.5 : 0);
        },
        // on an upright screen more along the line than across it: one behind the other, not side by side
        all = tall ? [0.72, 0.95, 0.5, 1.22, -0.72, -0.95, -0.5, -1.22] : [1.22, 1.6, 0.95, 1.95, -1.22, -1.6, -0.95, -1.95],
        score = all.map(worth);
      let o = all[score.indexOf(max(...score))];
      // a picture of two picks the side, and the others after it keep to it
      if (o < 0) ((this.side = -this.side), (o = -o));
      this.pair = { n: this.n, shot: this.shot, o };
    }
    const w = yaw + this.across(A, B) * (this.pair.o + 0.012 * t);
    this.sided = true;
    return { eye: [m[0] + sin(w) * r, m[1] + cos(w) * r, m[2] + 0.2], at: m, fov: 34 };
  }
  over(A, B, t) {
    if (A === B || hypot(A[0] - B[0], A[1] - B[1]) < 0.4) return this.close(B, A, t);
    this.sided = true;
    const yaw = atan2(B[0] - A[0], B[1] - A[1]),
      s = this.across(A, B),
      // over whoever stands before somebody who sits: from higher up and further to the side
      low = min(1, max(0, (A[2] - B[2] - 0.25) / 0.4)),
      back = 0.95 - 0.02 * t + 0.15 * low,
      out = 0.42 + 0.4 * low;
    return {
      eye: [
        A[0] - sin(yaw) * back + sin(yaw + (s * PI) / 2) * out,
        A[1] - cos(yaw) * back + cos(yaw + (s * PI) / 2) * out,
        A[2] + 0.12 + 0.1 * low,
      ],
      at: [B[0] - sin(yaw + (s * PI) / 2) * 0.12, B[1] - cos(yaw + (s * PI) / 2) * 0.12, B[2] - 0.06],
      fov: 32,
    };
  }
  close(A, B, t) {
    // whoever sits in a boat or a car looks ahead, and does not turn round to those behind
    const rides = this.w.who(this.shot?.[1])?.rides,
      // the head turns so far and no further: from beyond that one would see the back of it
      far = !rides && hypot(A[0] - B[0], A[1] - B[1]) > 0.4 ? atan2(B[0] - A[0], B[1] - A[1]) - A[3] : 0,
      to = A[3] + max(-1.1, min(1.1, far - 2 * PI * Math.round(far / (2 * PI)))),
      s = A === B ? 1 : this.across(A, B),
      full = 1.75;
    if (A !== B) this.sided = true;
    // from beside whoever listens, not out of their head: settled as the shot begins
    if (this.beside?.shot !== this.shot || this.beside.n !== this.n) {
      const others = ['you', ...this.cast].filter((id) => id !== this.shot?.[1]).map((id) => this.head(id)).filter((h) => h && hypot(h[0] - A[0], h[1] - A[1]) > 0.3), // prettier-ignore
        free = (o, r) => {
          const e = [sin(to + s * o), cos(to + s * o)];
          // nobody between the lens and the face, nor right beside the lens
          return others.every((h) => { const d = [h[0] - A[0], h[1] - A[1]], k = max(0, min(r + 0.3, d[0] * e[0] + d[1] * e[1])); return hypot(d[0] - e[0] * k, d[1] - e[1] * k) > 0.48; }); // prettier-ignore
        };
      // (where there is no room to one side, nearer; only then from across the line)
      const all = [full, 1.35, 1.1].flatMap((r) => [0.55, 0.8, 0.3, 1.05, 0].map((o) => [o, r])).concat([-0.3, -0.55, -0.85].map((o) => [o, full])), // prettier-ignore
        line = atan2(B[0] - A[0], B[1] - A[1]),
        same = ([o]) => A === B || sin(to + s * o - line) * s > 0.02,
        [o, r] = all.find((q) => same(q) && free(...q)) ?? all.find((q) => free(...q)) ?? [0.55, full];
      this.beside = { shot: this.shot, n: this.n, o, r };
    }
    const w = to + s * this.beside.o;
    const r = this.beside.r - 0.03 * min(t, 6);
    // an animal: from its own height, all of it above the words
    const small = (this.w.who(this.shot?.[1])?.tall ?? 1) < 0.8,
      u = to + s * (hypot(A[0] - B[0], A[1] - B[1]) < 2.8 ? 0.75 : 0.16); // not between the legs of whoever stands before it
    if (small) return { eye: [A[0] + sin(u) * r, A[1] + cos(u) * r, A[2] + 0.06], at: [A[0], A[1], A[2] - 0.17], fov: 24 };
    return { eye: [A[0] + sin(w) * r, A[1] + cos(w) * r, A[2] + 0.02], at: [A[0], A[1], A[2] - 0.08], fov: 27 };
  }
  wide(A, B, t) {
    const s = this.across(A, B),
      yaw = A === B ? A[3] : atan2(B[0] - A[0], B[1] - A[1]),
      w = yaw + s * (1.05 + 0.01 * t),
      r = 7.5 - 0.12 * min(t, 8);
    return { eye: [A[0] + sin(w) * r, A[1] + cos(w) * r, A[2] + 1.1], at: [A[0], A[1], A[2] - 0.2], fov: 40 };
  }
  crane(A, B, t, { a, b, c = 14, d = 5 }) {
    // one of the two is a person: the camera ends with them, or leaves them behind and rises
    const down = !this.w.who(a),
      P = down ? B : A,
      Q = down ? A : B,
      sec = max(3, min(9, d > 9 ? 7 : d)),
      high = max(c, d > 9 ? d : 0, 8),
      k = ss(t / sec),
      u = down ? k : 1 - k,
      to = atan2(Q[0] - P[0], Q[1] - P[1]),
      yaw = hypot(Q[0] - P[0], Q[1] - P[1]) > 1 ? to + PI : P[3],
      r = mix(high * 1.1, 4.2, u),
      w = yaw + 0.35 * (1 - u);
    return {
      eye: [P[0] + sin(w) * r, P[1] + cos(w) * r, P[2] + mix(high, 0.35, u)],
      at: [mix(Q[0], P[0], mix(0.75, 1, u)), mix(Q[1], P[1], mix(0.75, 1, u)), mix(P[2] + 2, P[2] - 0.15, u)],
      fov: mix(50, 36, u),
    };
  }
  // [right, ahead, up] of the place of the scene, from where to what, and how far the camera drifts ahead in a second
  spot(A, B, t, { a: from, b: to, c: fov = 40, d: drift = 0.04, e: aside }) {
    if (aside && this.w.passing?.()) from = aside;
    const p = this.w.place(this.spec.at) ?? this.w.who('you'), // a meeting has no place of its own: from where one stands
      put = ([r, f, u], more = 0) => [
        p.E + sin(p.yaw) * (f + more) + cos(p.yaw) * r,
        p.N + cos(p.yaw) * (f + more) - sin(p.yaw) * r,
        p.y + u,
      ];
    return { eye: put(from, drift * min(t, 20)), at: put(to), fov, dof: 0.3, set: true };
  }
  toward(A, B, t, { b: far, c: up = 0.2 }) {
    const S = this.head(this.spec.at) ?? B,
      w = atan2(A[0] - S[0], A[1] - S[1]),
      wide = (r) => ({ eye: [S[0] - sin(w) * r, S[1] - cos(w) * r, S[2] - 0.35], at: [S[0], S[1], S[2] - 0.35 + up * r], fov: 46, dof: 0.15 }), // prettier-ignore
      r = 3.1 - 0.9 * ss(t / 9);
    if (far) return wide(far + 0.12 * t);
    return { eye: [S[0] - sin(w) * r, S[1] - cos(w) * r, S[2] + 0.12], at: [S[0] + sin(w), S[1] + cos(w), S[2] + 0.1], fov: 36 };
  }
  by(A, B, t) {
    // stands still beside the way and turns after whatever passes
    this.from ??= [A[0] + sin(A[3] + 0.5) * 9, A[1] + cos(A[3] + 0.5) * 9, A[2] - 0.7];
    return { eye: this.from, at: [A[0], A[1], A[2] - 0.5], fov: 38 };
  }
  // the thing itself, close, on the counter between two people or held up between them
  after(A, B, t, o) {
    const f = this.spot(A, B, t, { ...o, d: 0 }),
      up = this.w.up?.();
    // the camera is a person's: a little late, and it does not get closer than the eye does
    if (up) this.up = this.up ? this.up.map((v, k) => v + ([up.E, up.N, up.y][k] - v) * 0.2) : [up.E, up.N, up.y];
    const k = this.up ? ss(((this.up[2] - f.at[2]) / 14)) : 0; // prettier-ignore
    return { ...f, at: f.at.map((v, i) => mix(v, this.up?.[i] ?? v, k)) };
  }
  insert(A, B, t, { a: id }) {
    const size = this.w.size?.(id);
    if (!size) {
      // a vehicle: the camera goes slowly round it
      const p = this.w.who(id);
      if (!p) return this.wide(this.head(this.cast[0]) ?? A, B, t);
      const w = (p.yaw ?? 0) + 0.65 + 0.04 * t;
      return { eye: [p.E + sin(w) * 4.6, p.N + cos(w) * 4.6, p.y + 1.25], at: [p.E, p.N, p.y + 0.75], fov: 36 };
    }
    const it = this.thing?.id === id && this.thing.n === this.n ? this.thing : (this.thing = this.lay(id, size)),
      { r, mid } = size;
    // the counter may still be on its way when the scene begins
    if (!it.table && t < 3 && r < 0.45 && (it.look = (it.look ?? 0) + 1) % 10 === 0) {
      const again = this.lay(id, size);
      if (again.table) Object.assign(it, again);
    }
    const far = max(0.42, r * 4.4) * (1 - 0.02 * min(t, 6)),
      w = it.from + 0.035 * t;
    return {
      eye: [it.E + sin(w) * far, it.N + cos(w) * far, it.y + mid + far * 0.4],
      at: [it.E, it.N, it.y + mid * 0.95 - r * 0.12],
      fov: min(
        this.upright ? 62 : 44,
        (2 * atan2((r * 1.32) / (this.upright ? min(1, this.w.aspect() * 1.45) : 1), far) * 180) / PI,
      ),
    };
  }
  lay(id, { r, mid }) {
    const who = this.cast.find((c) => this.w.who(c)),
      p = this.w.who(who) ?? this.w.who('you'),
      you = this.w.who('you') ?? p,
      gap = hypot(you.E - p.E, you.N - p.N),
      to = gap > 0.4 && gap < 6 ? atan2(you.E - p.E, you.N - p.N) : (p.yaw ?? 0),
      out = gap > 0.4 && gap < 2.4 ? gap * 0.5 : r > 0.25 ? 0.7 + r : 0.5;
    // a counter may be deep: whatever is highest and still a table
    let best = null;
    for (const k of [0, -0.25, 0.25, 0.45]) {
      const E = p.E + sin(to) * (out + k), N = p.N + cos(to) * (out + k), y = this.w.high(E, N, p.y + 1.25); // prettier-ignore
      if (y > p.y + 0.4 && y < p.y + 1.25 && r < 0.45) {
        // what is large goes to one side, so that they still see each other
        const s = r > 0.2 ? -(this.side ?? this.across(this.head('you') ?? [you.E, you.N, 0], [p.E, p.N, 0])) * 0.62 : 0,
          e = [E - cos(to) * s, N + sin(to) * s],
          there = s && abs(this.w.high(e[0], e[1], p.y + 1.25) - y) < 0.05;
        best = { E: there ? e[0] : E, N: there ? e[1] : N, y, lies: true, table: true };
        break;
      }
    }
    best ??= { E: p.E + sin(to) * out, N: p.N + cos(to) * out, y: r > 0.25 ? p.y : p.y + 1.18 - mid, lies: r > 0.25 };
    // from the side of the player, past everybody
    const far = max(0.42, r * 4.4),
      free = (w) => {
        const e = [best.E + sin(w) * far, best.N + cos(w) * far, best.y + mid + far * 0.4];
        return (
          !['you', ...this.cast].some((c) => this.near(c, e)) && this.w.clear([best.E, best.N, best.y + mid + 0.05], e) > 0.98
        );
      },
      off = [0.5, -0.5, 0.85, -0.85, 1.2, -1.2, 1.6, -1.6, 0].find((o) => free(to + o)) ?? 0.5;
    return { ...best, id, n: this.n, from: to + off, yaw: to + off - 0.12 };
  }
  cutTo(A, B, t) {
    return { eye: [A[0], A[1], A[2] + 0.6 + 0.03 * t], at: [B[0], B[1], B[2] - 0.2], fov: 36 };
  }
  /** the cloth of the shadow theatre, filled, with whoever tells the story small below it; the world has seen to what plays on it */
  screen(A, B, t) {
    const S = this.w.cloth?.();
    if (!S) return this.close(A, B, t);
    const u = this.upright,
      r = u ? 8.4 : 5.9 - 0.1 * min(t, 8),
      [x, y] = [sin(S.yaw), cos(S.yaw)];
    return {
      eye: [S.E + x * r + y * 0.5, S.N + y * r - x * 0.5, S.y - 0.3],
      at: [S.E, S.N, S.y - (u ? 0.7 : 0.62)],
      fov: 40,
      whole: true,
    };
  }
  // not through a wall, not under the ground, and a hand that holds the camera
  settle({ eye, at, fov, dof, set }) {
    let k = this.w.clear(at, eye);
    // aimed at the middle of a drum, a jar, a post: from in there everything is shut, and the camera would stand with its nose on it
    if (set && k < 0.25 && this.w.clear(eye, at) > 0.6) k = 1;
    const want = k < 0.98 ? max(0.22, k * 0.92) : 1,
      // the room there is, found as the shot begins. What comes in the way later is given way to, but the camera does not go back again: a
      // twig or somebody's shoulder at the edge of its way would shake it
      cut = this.room?.shot !== this.shot || this.room.n !== this.n,
      R = cut ? (this.room = { shot: this.shot, n: this.n, q: want, t: this.t, up: null }) : this.room,
      dt = max(0, this.t - R.t),
      moves = MOVES.has(this.shot?.[0]);
    R.t = this.t;
    if (want < R.q || moves) {
      const most = (2.5 * dt) / max(1, hypot(eye[0] - at[0], eye[1] - at[1])); // and nowhere faster than somebody jumps aside
      R.q += max(-most, min(most, (want - R.q) * (1 - exp(-dt * (want < R.q ? 5 : 1.2)))));
    }
    const q = R.q,
      e = [mix(at[0], eye[0], q), mix(at[1], eye[1], q), mix(at[2], eye[2], q)],
      // what one could step up to counts as ground (solid.js), and that must not be the eave overhead
      g = max(0, this.w.high(e[0], e[1], e[2] - 1.1) + 0.25 - e[2]);
    // up over a step slowly as well
    R.up = R.up === null ? g : g > R.up || moves ? R.up + (g - R.up) * (1 - exp(-dt * 6)) : R.up;
    e[2] += R.up;
    const s = this.t,
      sway = 0.006;
    e[0] += sway * sin(s * 0.9);
    e[2] += sway * sin(s * 1.3 + 1);
    return { eye: e, at, dof, fov: q < 1 ? min(62, fov / max(0.45, q ** 0.6)) : fov };
  }
}
