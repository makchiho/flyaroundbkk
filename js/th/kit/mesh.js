// Modelling clay for places by hand. You draw with solids, sections, tubes and sheets in metres; x runs to the right, y up, z towards you.
// Every corner carries its distance from the four edges of its face, so the shader lays borders, joints and petals by itself.
// All angles are degrees. turn(90) brings what looked at you (+z) to look right (+x).
import { M, TABLE } from './mats.js';
import { planks } from './reliefs.js';
import { hypot as root } from './root.js';
const { cos, sin, hypot, PI, max, min, round, abs, ceil, floor, sqrt } = Math,
  RAD = PI / 180;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : a.map((x, i) => x + (b[i] - x) * t));
const FAR = [99, 99, 99, 99],
  SUM = [];
const away = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz || 1e-12,
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / l2; // prettier-ignore
  return root(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t, p[2] - a[2] - dz * t);
};
const FIT = Object.values(TABLE).map((t) => t.fit);
const MASONRY = Object.keys(TABLE).map((k) => /^(wash|paint|brick|laterite|sandstone|stucco|marble|granite|terrazzo|concrete|slabs|bricks|setts|tiles|rock|ribbed)$/.test(k)); // prettier-ignore
// metres after which the picture of a material begins again: round a column it goes a whole number of times, or it breaks off at the seam
const LONG = Object.values(TABLE).map((t) => (t.fit || !t.u ? 0 : t.u));
// one stick of timber out of the picture of planks (reliefs.js), whose ten columns of two boards are .16 m wide and 1.6 m long: how far each column is shifted
const chance = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 912783421);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const COLS = [['P', Float32Array, 3], ['N', Int8Array, 4], ['C', Uint8Array, 4], ['X', Uint8Array, 4], ['W', Float32Array, 2], ['E', Uint16Array, 4], ['G', Int16Array, 2]]; // prettier-ignore
export const ATTR = { P: 'position', N: 'aN', C: 'aC', X: 'aX', W: 'aW', E: 'aE', G: 'aG' };
// the knots of a bamboo cane, a hand and a half apart
function knots(pts, r, scale) {
  const Q = [], w = 0.011 / scale; // prettier-ignore
  pts.forEach((a, i) => {
    const b = pts[i + 1], q = [a[0], a[1], a[2], a[3] ?? r]; // prettier-ignore
    Q.push(q);
    if (!b) return;
    const l = hypot(...sub(b, a)), n = floor((l * scale) / 0.34), e = b[3] ?? r; // prettier-ignore
    if (q[3] * scale < 0.012) return;
    for (let k = 1; k < n; k++)
      for (const [d, f] of [[-w, 1], [0, 1.16], [w, 1]]) { const t = k / n + d / l; Q.push([0, 1, 2].map((m) => a[m] + (b[m] - a[m]) * t).concat((q[3] + (e - q[3]) * t) * f)); } // prettier-ignore
  });
  return Q;
}
// the buffers of a finished model, for the next one: growing from small ones each time left twice as much behind as the model itself holds
let spare = null;
/** nobody makes anything for a while */
export const forget = () => void (spare = null);
export class Shape {
  // level 0 far, 1 near, 2 very near; small: the size in metres below which detail may be left out at this level
  constructor(level = 1, small = [0.35, 0.035, 0][level], cap = 3000) {
    this.level = level;
    this.small = small;
    this.flames = null; // where candles stand, for the light they throw: [x, y, z, w]; see Smith.far()
    this.real = false; // grow()
    this.nooks = null; // what has asked for a part of its own: see nook()
    this.thrift = false; // on a phone: what is seen from very near may be drawn with half as much
    this.part = 0;
    this.edge = 0;
    this.n = this.i = 0;
    this.cap = 0;
    if (spare?.cap >= cap) {
      Object.assign(this, spare);
      spare = null;
    } else {
      this.I = new Uint32Array(cap * 3);
      this.room(cap);
    }
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; // images of the three axes, then the origin
    this.st = [];
    this.bare = []; // stretches of the index that give no shelter: see figure()
    this.foot = null; // height above which damp and floodlight count; null: the zero of the part
    this.age = 0.35;
    this.glow = 0;
    this.hard = true; // you bump into it
    this.whole = false; // a figure is being drawn
    this.soft = []; // ranges of triangles you do not bump into
    this.tread = []; // ranges that carry feet even where nothing else of the part is solid: paving() and path() of grounds.js
    this.gone = 0; // numbers of the index that draw nothing any more: over()
    this.lids = []; // lids of courses(), [height, plan in the frame of the part, from, to]: a floor laid at the same height takes their place
    this.bars = []; // walls that stop the feet and are not drawn: bar()
    this.ink('plain');
  }
  /** A rail stops whoever walks: solids.js finds no wall in poles of a few centimetres. points: [[x, y, z], ...] along its foot, h: its height. Draws nothing */
  bar(points, h = 1) {
    if (this.level !== 1) return this;
    const p = points.map((q) => this.to(...q));
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]],
        n = max(1, round(abs(b[1] - a[1]) / 0.4)),
        on = (t) => a.map((v, k) => v + (b[k] - v) * t); // on a stair in short pieces // prettier-ignore
      for (let j = 0; j < n; j++) {
        const c = on(j / n),
          d = on((j + 1) / n);
        this.bars.push(c[0], c[2], d[0], d[2], min(c[1], d[1]), max(c[1], d[1]) + h);
      }
    }
    return this;
  }
  get fine() {
    return this.level > 0;
  }
  get close() {
    return this.level > 1;
  }
  // number of sides or steps for this level, from the number that looks right at 20 m
  sides(k, least = 3) {
    return max(least, round(k * [0.45, 1, 1.7][this.level]));
  }
  // the same for a round thing of radius r: no more sides than it takes to look round at the distance this level is seen from
  round_(k, r, least = 5) {
    const m = this.m,
      R = r * sqrt(max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[6] * m[6] + m[7] * m[7] + m[8] * m[8]));
    return max(least, min(this.sides(k), ceil(PI / sqrt((2 * [0.05, 0.006, 0.0015][this.level]) / max(R, 1e-3)))));
  }
  // is something of this size worth drawing at this level?
  shows(size) {
    return size * this.scale >= this.small;
  }
  // by how much the measures of the skin have to grow with the body: see grow()
  get big() {
    return this.real && MASONRY[this.c[3]] ? this.scale : 1;
  }
  // how much larger the frame in use draws things
  get scale() {
    const m = this.m;
    return (
      Math.cbrt(
        abs(m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6])),
      ) || 1
    );
  }
  room(cap) {
    for (const [k, T, w] of COLS) {
      const a = new T(cap * w);
      if (this[k]) a.set(this[k].subarray(0, this.n * w));
      this[k] = a;
    }
    this.cap = cap;
  }
  /** the model has been copied out with arrays() and nobody looks at it any more: its buffers, empty again, go to the next */
  done() {
    const { cap, I } = this,
      kept = { cap, I };
    for (const [k, , w] of COLS) {
      if (this[k]?.length !== cap * w) return;
      kept[k] = this[k];
      this[k] = null;
    }
    this.I = null;
    this.cap = 0;
    if (spare?.cap >= cap) return;
    for (const [k] of COLS) kept[k].fill(0);
    spare = kept;
  }
  /** f draws a figure or another solid thing: what lies beneath its shoulders is not indoors, as it would be under a roof (cover.js) */
  figure(f) {
    const whole = this.whole;
    this.whole = true;
    const from = this.i;
    f(this);
    this.whole = whole;
    this.bare.push([from, this.i]);
    return this;
  }
  /** Something with details to be looked at from near, in a part one may stand far away in: f(g) draws it. At levels 0 and 1 it is drawn like
   *  anything else; its finest model becomes a small part of its own, which comes within reach metres of it. So in a hall with ten images only
   *  the one before the eye is made in full. Whatever f needs of g it sets itself; colours it leaves behind do not reach what comes after.
   *  In copies and moving things there is no such choice, and all comes with the rest. See Smith.part() */
  nook(f, reach = 3) {
    if (!this.nooks || this.nooks.length >= this.nooks.room) return (f(this), this);
    const { m, c, x, g: seed, foot, age, glow, hard, whole, edge, real } = this;
    this.nooks.push({
      reach,
      f: (g) => (
        Object.assign(g, { m: [...m], c: [...c], x: [...x], g: seed, foot, age, glow, hard, whole, edge, real }),
        void f(g)
      ),
    });
    return this;
  }
  // ---- where ----
  push() {
    this.st.push([this.m, this.c, this.x, this.g, this.foot, this.age, this.glow, this.hard, this.real]);
    return this;
  }
  pop() {
    [this.m, this.c, this.x, this.g, this.foot, this.age, this.glow, this.hard, this.real] = this.st.pop();
    return this;
  }
  // draws f in a frame of its own: at(x, y, z, degrees, scale, f)
  at(x, y, z, turn, size, f) {
    this.push().move(x, y, z);
    if (turn) this.turn(turn);
    if (size && size !== 1) typeof size === 'number' ? this.size(size) : this.size(...size);
    f(this);
    return this.pop();
  }
  // the same thing at every place of a list [[x, y, z, degrees, scale], ...]
  each(list, f) {
    list.forEach(([x, y, z, a, s], i) => this.at(x, y, z, a, s, (g) => f(g, i)));
    return this;
  }
  // n copies round the y axis
  ring(n, f, from = 0) {
    for (let i = 0; i < n; i++) this.at(0, 0, 0, from + (i * 360) / n, 1, (g) => f(g, i));
    return this;
  }
  // once as it is and once mirrored left to right
  both(f) {
    f(this, 1);
    this.push().size(-1, 1, 1);
    f(this, -1);
    return this.pop();
  }
  move(x, y, z) {
    const m = (this.m = [...this.m]);
    for (let i = 0; i < 3; i++) m[9 + i] += m[i] * x + m[3 + i] * y + m[6 + i] * z;
    return this;
  }
  spin(a, p, q) {
    const m = this.m,
      c = cos(a * RAD),
      s = sin(a * RAD),
      o = [...m];
    for (let i = 0; i < 3; i++) {
      o[p + i] = m[p + i] * c + m[q + i] * s;
      o[q + i] = m[q + i] * c - m[p + i] * s;
    }
    this.m = o;
    return this;
  }
  turn(a) {
    return this.spin(a, 6, 0); // z goes to x
  }
  // top leans towards you
  tilt(a) {
    return this.spin(a, 3, 6);
  }
  // top leans to the left
  roll(a) {
    return this.spin(a, 0, 3);
  }
  size(x, y = x, z = x) {
    this.m = this.m.map((q, i) => (i < 3 ? q * x : i < 6 ? q * y : i < 9 ? q * z : q));
    return this;
  }
  /** as size(), but masonry keeps its measure: the bricks, the strokes of the trowel and the worn edges of a tall image are no larger than those of
   *  a small one. size() enlarges them along with the body. Everything else (gold, cloth, carving, teak) is as after size() */
  grow(x, y = x, z = x) {
    this.real = true;
    return this.size(x, y, z);
  }
  // a point of the frame in use, in the frame of the part
  to(x, y, z) {
    const m = this.m;
    return [
      m[0] * x + m[3] * y + m[6] * z + m[9],
      m[1] * x + m[4] * y + m[7] * z + m[10],
      m[2] * x + m[5] * y + m[8] * z + m[11],
    ];
  }
  // ---- what ----
  // material by name, colour (or none for its own), { p, q: free numbers 0..1, see mats.js; glow: floodlight at night 0..1; age: 0 new to 1 old; seed }
  ink(mat, c, o = {}) {
    const id = M[mat];
    if (id === undefined) throw new Error('no material called ' + mat);
    c ??= TABLE[mat].ink;
    this.c = [(c >> 16) & 255, (c >> 8) & 255, c & 255, id];
    if (o.glow !== undefined) this.glow = o.glow;
    if (o.age !== undefined) this.age = o.age;
    this.x = [255 * min(1, max(0, o.p ?? 0)), 255 * min(1, max(0, o.q ?? 0))];
    this.g = o.seed ?? 0;
    return this;
  }
  // from here on: how strongly the floodlights reach it; how old it is; where the ground is; whether you bump into it
  lit(glow) {
    this.glow = glow;
    return this;
  }
  old(age) {
    this.age = age;
    return this;
  }
  base(y) {
    this.foot = this.to(0, y, 0)[1];
    return this;
  }
  solid(on) {
    this.hard = on;
    return this;
  }
  // ---- one corner: place, normal, metres along and up, distances from the left, right, lower and upper edge, open sky 0..1, p ----
  v(p, n, u, w, e = FAR, ao = 1, own) {
    if (this.n >= this.cap) this.room(this.cap * 2);
    const big = this.big;
    const m = this.m, k = this.n++, a = k * 3, b = k * 4, x = p[0], y = p[1], z = p[2]; // prettier-ignore
    this.P[a] = m[0] * x + m[3] * y + m[6] * z + m[9];
    const Y = (this.P[a + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]);
    this.P[a + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    // normals: scale is undone by dividing with the squared length of each axis
    const X1 = n[0] / (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]), Y1 = n[1] / (m[3] * m[3] + m[4] * m[4] + m[5] * m[5]), Z1 = n[2] / (m[6] * m[6] + m[7] * m[7] + m[8] * m[8]),
      r = m[0] * X1 + m[3] * Y1 + m[6] * Z1, s = m[1] * X1 + m[4] * Y1 + m[7] * Z1, t = m[2] * X1 + m[5] * Y1 + m[8] * Z1, l = 127 / (sqrt(r * r + s * s + t * t) || 1); // prettier-ignore
    this.N[b] = round(r * l);
    this.N[b + 1] = round(s * l);
    this.N[b + 2] = round(t * l);
    this.N[b + 3] = round(127 * max(0, min(1, ao)));
    const { C, E, c, edge } = this, wide = big * 250; // prettier-ignore
    C[b] = c[0];
    C[b + 1] = c[1];
    C[b + 2] = c[2];
    C[b + 3] = c[3];
    // odd: an edge one could run a finger along
    if (e === FAR && wide > 331) E[b] = E[b + 1] = E[b + 2] = E[b + 3] = 65534 + edge;
    else for (let i = 0; i < 4; i++) E[b + i] = 2 * min(32767, round(max(0, e[i] * wide))) + edge;
    // the second is odd for cloth and where nothing stops anyone: the camera goes through it too, so the shader leaves it out when it hides the
    // player. Never a part of a figure: no image of the Buddha comes apart before anybody
    this.E[b + 1] = (this.E[b + 1] & 65534) + ((this.hard && this.c[3] !== M.cloth) || this.whole ? 0 : 1);
    this.X[b] = own === undefined ? this.x[0] : 255 * own;
    this.X[b + 1] = this.x[1];
    this.X[b + 2] = 255 * max(0, min(1, this.glow));
    this.X[b + 3] = this.part;
    this.W[k * 2] = u * big;
    this.W[k * 2 + 1] = w * big;
    this.G[k * 2] = round(20 * (this.foot ?? 0));
    this.G[k * 2 + 1] = round(max(0, min(1, this.age)) * 127) * 256 + (((this.g * 255) | 0) & 255);
    return k;
  }
  face(a, b, c) {
    if (this.i + 3 > this.I.length) {
      const o = new Uint32Array(this.I.length * 2);
      o.set(this.I);
      this.I = o;
    }
    const m = this.m;
    if (!this.hard) {
      const S = this.soft,
        q = S[S.length - 1];
      if (q && q[1] === this.i) q[1] += 3;
      else S.push([this.i, this.i + 3]);
    }
    // in a mirrored frame the corners run the other way round
    if (m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]) < 0)
      [b, c] = [c, b];
    this.I[this.i++] = a;
    this.I[this.i++] = b;
    this.I[this.i++] = c;
    const N = this.N;
    for (let k = a, i = 0; i < 3; i++, k = i === 1 ? b : c)
      if (!N[k * 4] && !N[k * 4 + 1] && !N[k * 4 + 2]) this.lean(k, a, b, c);
  }
  // a corner that came without a normal would be black in every light: it takes that of the first face it belongs to
  lean(k, a, b, c) {
    const P = this.P, [x, y, z] = [0, 1, 2].map((i) => P[a * 3 + i]), u = [P[b * 3] - x, P[b * 3 + 1] - y, P[b * 3 + 2] - z], v = [P[c * 3] - x, P[c * 3 + 1] - y, P[c * 3 + 2] - z],
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = 127 / (sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1); // prettier-ignore
    for (let i = 0; i < 3; i++) this.N[k * 4 + i] = round(n[i] * l);
  }
  // ---- faces ----
  // corners as seen from outside: lower left, lower right, upper right, upper left. o: N four normals, U four [along, up], E four edge
  // distances or false for none, s: added to the four distances (a face that goes on beyond its edge), ao: one number or four, p: four
  // f draws something thin of bamboo: one cane, for the picture of bamboo is a woven mat
  cane(f) {
    const c = this.c;
    this.c = [c[0], c[1], c[2], M.plain];
    f();
    this.c = c;
    return this;
  }
  quad(a, b, c, d, o = {}) {
    if (this.c[3] === M.bamboo && !o.U) {
      const l = hypot(...sub(b, a)) || hypot(...sub(c, d)), h = hypot(...sub(d, a)) || hypot(...sub(c, b)); // prettier-ignore
      if (min(l, h) * this.scale < 0.12 && max(l, h) > min(l, h) * 2.2) return this.cane(() => this.quad(a, b, c, d, o));
    }
    if (this.c[3] === M.teak && this.level && !o.U && !o.stick && o.u === undefined) {
      // squared timber and single boards are one piece: the grain runs along them and there is no joint in them
      const l = hypot(...sub(b, a)) || hypot(...sub(c, d)), h = hypot(...sub(d, a)), s = this.scale, short = min(l, h), long = max(l, h); // prettier-ignore
      if (short * s < 0.36 && long > short * 2.2) {
        const at = this.to(...a), k = (j) => chance(round(at[0] * 50), round(at[1] * 50) + 977 * j, round(at[2] * 50)), i = floor(k(0) * 10), half = floor(k(1) * 2), run = min(1.46, long * s), free = 1.46 - run, // prettier-ignore
          v = 3.2 * (half / 2 - planks(i)) + 0.07 + free * k(2), r = long * s > 1.46 * 3 ? long * s : run, // a very long one has joints after all
          x0 = 0.16 * i + 0.012, x1 = x0 + 0.136, lies = l > h, keep = this.x, U = lies ? [[x0, v], [x0, v + r], [x1, v + r], [x1, v]] : [[x0, v], [x1, v], [x1, v + r], [x0, v + r]]; // prettier-ignore
        this.x = [keep[0], 0];
        this.quad(a, b, c, d, { ...o, U, N: o.N, stick: true });
        this.x = keep;
        return this;
      }
    }
    const P = [a, b, c, d],
      N = o.N,
      f = N && o.U ? null : unit(cross(sub(c, a), sub(d, b)));
    let U = o.U;
    if (!U) {
      const ab = sub(b, a),
        x = unit(hypot(...ab) > 1e-3 ? ab : sub(c, d)),
        y = cross(f, x);
      U = P.map((p) => {
        const q = sub(p, a);
        return [dot(q, x) + (o.u || 0), dot(q, y) + (o.w || 0)];
      });
    }
    const s = o.s || [0, 0, 0, 0],
      E = o.E === false ? null : o.E || P.map((p) => [away(p, a, d) + s[0], away(p, b, c) + s[1], away(p, a, b) + s[2], away(p, d, c) + s[3]]),
      k = P.map((p, i) => this.v(p, N ? N[i] : f, U[i][0], U[i][1], E ? E[i] : FAR, o.ao?.[i] ?? o.ao ?? 1, o.p?.[i])); // prettier-ignore
    this.face(k[0], k[1], k[2]);
    this.face(k[0], k[2], k[3]);
    return this;
  }
  tri(a, b, c, o = {}) {
    const n = unit(cross(sub(b, a), sub(c, a))),
      x = unit(sub(b, a)),
      y = cross(n, x),
      P = [a, b, c],
      k = P.map((p, i) => {
        const q = sub(p, a),
          u = o.U ? o.U[i] : [dot(q, x) + (o.u || 0), dot(q, y) + (o.w || 0)];
        return this.v(p, o.N ? o.N[i] : n, u[0], u[1], o.E === false ? FAR : [away(p, a, c), away(p, b, c), away(p, a, b), 99], o.ao?.[i] ?? o.ao ?? 1, o.p?.[i]); // prettier-ignore
      });
    this.face(...k);
    return this;
  }
  // level polygon of plan points [x, z], in any order round; holes: more of them. o.down: seen from below
  flat(P, y = 0, o = {}) {
    const H = o.holes || [],
      lift = this.lids.length && !o.down && typeof y === 'number' ? this.over(P, y, H) : 0,
      { points, tris } = fill(P, H),
      n = [0, o.down ? -1 : 1, 0],
      k = points.map((p) =>
        this.v(
          [p[0], typeof y === 'function' ? y(p[0], p[1]) : y + lift, p[1]],
          n,
          p[0],
          -p[1],
          o.edge ? rims(p, P) : FAR,
          o.ao ?? 1,
        ),
      );
    for (const [a, b, c] of tris) o.down ? this.face(k[a], k[c], k[b]) : this.face(k[a], k[b], k[c]);
    return this;
  }
  // Two floors at one height flicker into one another. A lid of courses() that is covered whole by the floor laid on it goes; on any other the floor
  // lies a centimetre higher. -> how much, in units of the frame
  over(P, y, H) {
    const m = this.m, at = P.map(([x, z]) => this.to(x, y, z)), high = at[0][1]; // prettier-ignore
    if (abs(m[1]) + abs(m[7]) > 1e-6 || m[4] <= 0) return 0;
    const Q = at.map((p) => [p[0], p[2]]);
    let lift = 0;
    for (const lid of this.lids) {
      const [h, plan, from, to] = lid;
      if (to < 0 || abs(h - high) > 0.004) continue;
      if (this.hard && MASONRY[this.c[3]] && !H.length && plan.every((p) => around(Q, p, 0.02))) {
        for (let i = from; i < to; i++) this.I[i] = this.I[from]; // arrays() leaves out what has no area
        this.gone += to - from;
        lid[3] = -1;
      } else if (Q.some((p) => around(plan, p, 0)) || plan.some((p) => around(Q, p, 0))) lift = 0.01 / m[4];
    }
    return lift;
  }
  // ---- solids ----
  // box standing on y, centred on x and z: length, height, depth. o.top: size of its upper face (1, or [x, z]); o.no: faces left out, of
  // 'xXyYzZ' (capital: the positive side; y, the underside, is left out unless o.under)
  box(x, y, z, l, h, w, o = {}) {
    if (this.c[3] === M.door && this.level && min(l, w) < 0.12 && max(l, w) > 0.3 && h > 0.3) return this.leaf(x, y, z, l, h, w);
    this.edge = this.level && o.E === undefined && !o.s ? 1 : 0;
    const a = l / 2, b = w / 2, t = o.top ?? 1, A = a * (t[0] ?? t), B = b * (t[1] ?? t), Y = y + h, no = o.no || ''; // prettier-ignore
    if (!no.includes('Z')) this.quad([x - a, y, z + b], [x + a, y, z + b], [x + A, Y, z + B], [x - A, Y, z + B], o);
    if (!no.includes('z')) this.quad([x + a, y, z - b], [x - a, y, z - b], [x - A, Y, z - B], [x + A, Y, z - B], o);
    if (!no.includes('X')) this.quad([x + a, y, z + b], [x + a, y, z - b], [x + A, Y, z - B], [x + A, Y, z + B], o);
    if (!no.includes('x')) this.quad([x - a, y, z - b], [x - a, y, z + b], [x - A, Y, z + B], [x - A, Y, z - B], o);
    if (!no.includes('Y')) this.quad([x - A, Y, z + B], [x + A, Y, z + B], [x + A, Y, z - B], [x - A, Y, z - B], o);
    if (o.under) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], { ...o, ao: 0.5 });
    this.edge = 0;
    return this;
  }
  // a leaf of a door or shutter: its edges plain lacquer; near by carved panels lie in a frame, with a gilt bead round them
  leaf(x, y, z, l, h, w) {
    const [L, T, a] = l > w ? [l, w, 0] : [w, l, 90], c = this.c, plain = () => ((this.c = [c[0], c[1], c[2], M.lacquer]), this); // prettier-ignore
    this.push().move(x, y, z).turn(a);
    plain().box(0, 0, 0, L, h, T, { no: 'zZ', under: true });
    for (const s of [0, 180]) {
      this.push().turn(s);
      const f = min(0.07, L * 0.15), q = T / 2, face = (x0, y0, x1, y1, z) => this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); // prettier-ignore
      if (!this.close || L < 0.3) {
        this.c = c;
        face(-L / 2, 0, L / 2, h, q);
      } else {
        const X = L / 2, x1 = X - f, cuts = h > L * 2.6 ? [[f * 1.3, h * 0.3], [h * 0.3 + f, h - f]] : [[f, h - f]]; // prettier-ignore
        plain();
        face(-X, 0, -x1, h, q);
        face(x1, 0, X, h, q);
        [0, ...cuts.flat(), h].forEach((v, i, V) => i % 2 || face(-x1, v, x1, V[i + 1], q));
        for (const [lo, hi] of cuts) {
          this.c = c;
          face(-x1, lo, x1, hi, q - 0.007);
          this.push().ink('gilt', undefined, { age: 0.25 });
          const b = 0.006, bar = (p, r) => this.beam([...p, q - 0.001], [...r, q - 0.001], b * 2, b * 2, { ends: false }); // prettier-ignore
          (bar([-x1, lo], [x1, lo]), bar([-x1, hi], [x1, hi]), bar([-x1, lo], [-x1, hi]), bar([x1, lo], [x1, hi]));
          this.pop();
        }
      }
      this.pop();
    }
    return this.pop();
  }
  // squared timber from a to b, w wide and h high
  beam(a, b, w = 0.2, h = w, o = {}) {
    this.edge = this.level ? 1 : 0;
    const d = unit(sub(b, a)),
      e = abs(d[1]) > 0.99 ? [1, 0, 0] : unit(cross([0, 1, 0], d)),
      f = cross(d, e),
      P = (p, i, j) => [0, 1, 2].map((k) => p[k] + (e[k] * i * w) / 2 + (f[k] * j * h) / 2),
      s = (i, j, k, l) => this.quad(P(a, i, j), P(b, i, j), P(b, k, l), P(a, k, l), o);
    s(1, 1, 1, -1);
    s(-1, 1, 1, 1);
    s(-1, -1, -1, 1);
    s(1, -1, -1, -1);
    if (o.ends !== false)
      this.quad(P(a, 1, -1), P(a, -1, -1), P(a, -1, 1), P(a, 1, 1), o).quad(
        P(b, -1, -1),
        P(b, 1, -1),
        P(b, 1, 1),
        P(b, -1, 1),
        o,
      );
    this.edge = 0;
    return this;
  }
  // Round body: prof = [[radius, height], ...] from below upwards. seg: sides at 20 m; o.arc: [from, to] degrees (0 looks right, 90 at you);
  // o.sx, o.sz: squash. Gentle bends are shaded smooth, sharp ones stay sharp
  round(prof, seg = 16, o = {}) {
    if (o.at) return this.at(o.at[0], 0, o.at[1], 0, 1, (g) => g.round(prof, seg, { ...o, at: undefined })); // at: [x, z] of its axis
    if (this.c[3] === M.bamboo) {
      const r = max(...prof.map((p) => p[0])), y = prof.map((p) => p[1]); // prettier-ignore
      if (r * this.scale < 0.1 && max(...y) - min(...y) > r * 4) return this.cane(() => this.round(prof, seg, o));
    }
    const n = this.round_(seg, max(...prof.map((p) => p[0])), o.least ?? 5), [t0, t1] = (o.arc || [0, 360]).map((q) => q * RAD), sx = o.sx ?? 1, sz = o.sz ?? 1, full = !o.arc; // prettier-ignore
    let Q = lean(prof, (this.small * (this.level ? 0.12 : 0.6)) / this.scale);
    if (this.close && !o.full && !FIT[this.c[3]] && max(...prof.map((p) => p[0])) * this.scale < 0.8) Q = turned(Q, this.scale);
    const L = [0];
    for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const slope = (k) => {
        const [a, b] = [Q[k], Q[k + 1]];
        return a && b && abs(a[0] - b[0]) + abs(a[1] - b[1]) > 1e-5 ? unit([b[1] - a[1], a[0] - b[0], 0]) : null;
      },
      gentle = (k, o) => {
        const a = slope(k), b = slope(o); // prettier-ignore
        return a && b && dot(a, b) > 0.55 ? unit([a[0] + b[0], a[1] + b[1], 0]) : a;
      };
    // a round post is one trunk: the picture of one board goes there and back round it, and no joint crosses it
    const thick = max(...Q.map((p) => p[0])), tall = L[L.length - 1], trunk = this.level && full && this.c[3] === M.teak && thick * this.scale < 0.3 && tall > thick * 4; // prettier-ignore
    const legs = 2 * max(1, round((PI * thick * this.scale) / 0.136)), at = this.to(0, Q[0][1], 0), col = floor(chance(round(at[0] * 50), round(at[2] * 50)) * 10), v0 = 3.2 * (1 - planks(col)) + 0.07, long = min(1.46, tall * this.scale) / tall, keep = this.x; // prettier-ignore
    if (trunk) this.x = [keep[0], 0];
    for (let k = 0; k + 1 < Q.length; k++) {
      if (!slope(k)) continue;
      const lo = gentle(k, k - 1), hi = gentle(k, k + 1), H = L[k + 1] - L[k], R = max(Q[k][0], Q[k + 1][0]), turns = full ? (((t1 - t0) * R) / (LONG[this.c[3]] || 1e9)) * this.big : 0, T = (t1 - t0) * R * (turns > 0.72 ? round(turns) / turns : 1), base = this.n; // prettier-ignore
      for (const [j, s] of [
        [k, lo],
        [k + 1, hi],
      ])
        // prettier-ignore
        for (let i = 0; i <= n; i++) {
          const t = t0 + ((t1 - t0) * i) / n, c = cos(t), q = sin(t), u = (T * i) / n, r = Q[j][0]; // prettier-ignore
          const tri = trunk ? ((i / n) * legs) % 2 : 0;
          this.v([c * r * sx, Q[j][1], q * r * sz], [(c * s[0]) / sx, s[1], (q * s[0]) / sz], trunk ? 0.16 * col + 0.012 + 0.136 * (tri > 1 ? 2 - tri : tri) : full ? -u : u, trunk ? v0 + L[j] * long : L[j], full ? [T - u, u, j > k ? H : 0, j > k ? 0 : H] : [u, T - u, j > k ? H : 0, j > k ? 0 : H], Q[j][2] ?? 1); // prettier-ignore
        }
      for (let i = 0; i < n; i++) {
        const a = base + i, d = a + n + 1; // prettier-ignore
        if (Q[k][0] > 1e-4) this.face(a, d + 1, a + 1);
        if (Q[k + 1][0] > 1e-4) this.face(a, d, d + 1);
      }
    }
    this.x = keep;
    return this;
  }
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 10) {
    const n = max(3, round(this.round_(seg, max(rx, ry, rz)) * 0.6)),
      P = Array.from({ length: n + 1 }, (_, i) => [max(sin((i / n) * PI), 1e-5), -cos((i / n) * PI)]);
    return this.at(x, y, z, 0, [rx, ry, rz], (g) => g.round(P, seg, { full: true }));
  }
  // Body of flat sides over a plan: plan = [[x, z], ...] in metres (see outline.js), prof = [[out, height], ...]: how far each course stands
  // out from the plan. A third number is the open sky a course sees. o.ink: [[from course, material, colour, options], ...]
  courses(plan, prof, o = {}) {
    const Q = this.level ? prof : lean(prof, (this.small * 0.7) / this.scale),
      S = Q.map(([d]) => swell(plan, d)),
      n = plan.length,
      ccw = area(plan) > 0; // seen with z towards you, x to the right
    let run = [0];
    plan.forEach((a, i) => run.push(run[i] + hypot(a[0] - plan[(i + 1) % n][0], a[1] - plan[(i + 1) % n][1])));
    for (let k = 0; k + 1 < Q.length; k++) {
      const [d0, h0, s0 = 1] = Q[k], [d1, h1, s1 = 1] = Q[k + 1]; // prettier-ignore
      if (abs(d0 - d1) + abs(h0 - h1) < 1e-4) continue;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = S[k][i], b = S[k][j], c = S[k + 1][j], d = S[k + 1][i], A = [a[0], h0, a[1]], B = [b[0], h0, b[1]], C = [c[0], h1, c[1]], D = [d[0], h1, d[1]]; // prettier-ignore
        if (hypot(a[0] - b[0], a[1] - b[1]) + hypot(c[0] - d[0], c[1] - d[1]) < 2e-3) continue;
        ccw ? this.quad(B, A, D, C, { ao: [s0, s0, s1, s1], u: -run[i + 1], w: h0 }) : this.quad(A, B, C, D, { ao: [s0, s0, s1, s1], u: run[i], w: h0 }); // prettier-ignore
      }
    }
    if (o.lid !== false) {
      const t = Q[Q.length - 1], top = S[S.length - 1], from = this.i, m = this.m; // prettier-ignore
      this.flat(top, t[1], { ao: t[2] ?? 1 });
      if (abs(m[1]) + abs(m[7]) < 1e-6 && m[4] > 0) {
        const plan = top.map(([x, z]) => this.to(x, t[1], z));
        this.lids.push([plan[0][1], plan.map((p) => [p[0], p[2]]), from, this.i]);
        if (this.lids.length > 12) this.lids.shift(); // a floor comes soon after its walls
      }
    }
    return this;
  }
  // stack of sections of one outline that shrink towards the middle: prof = [[size, height], ...], outline of unit size
  loft(prof, plan, o = {}) {
    const Q = this.level ? prof : lean(prof, (this.small * 0.7) / this.scale),
      n = plan.length,
      ccw = area(plan) > 0;
    for (let k = 0; k + 1 < Q.length; k++) {
      const [r0, h0, s0 = 1] = Q[k], [r1, h1, s1 = 1] = Q[k + 1]; // prettier-ignore
      if (abs(r0 - r1) + abs(h0 - h1) < 1e-4) continue;
      let run = 0;
      for (let i = 0; i < n; i++) {
        const a = plan[i], b = plan[(i + 1) % n], [p, q] = ccw ? [b, a] : [a, b], len = hypot(a[0] - b[0], a[1] - b[1]) * max(r0, r1),
          P = (s, r, h) => [s[0] * r, h, s[1] * r]; // prettier-ignore
        const opt = { ao: [s0, s0, s1, s1], u: ccw ? -run - len : run, w: h0 };
        if (r1 < 1e-3) this.tri(P(p, r0, h0), P(q, r0, h0), [0, h1, 0], opt);
        else if (r0 < 1e-3) this.tri([0, h0, 0], P(q, r1, h1), P(p, r1, h1), opt);
        else this.quad(P(p, r0, h0), P(q, r0, h0), P(q, r1, h1), P(p, r1, h1), opt);
        run += len;
      }
    }
    const t = Q[Q.length - 1];
    if (o.lid && t[0] > 1e-3) this.flat(plan.map((p) => [p[0] * t[0], p[1] * t[0]]), t[1]); // prettier-ignore
    return this;
  }
  // Rod along points [[x, y, z, radius], ...]. o.smooth: how many steps to round each piece into a curve; o.flat: squash across; o.caps
  tube(pts, seg = 6, o = {}) {
    if (this.c[3] === M.bamboo && max(...pts.map((p) => p[3] ?? o.r ?? 0.05)) * this.scale < 0.1) return this.cane(() => this.tube(this.close && !o.smooth ? knots(pts, o.r ?? 0.05, this.scale) : pts, seg, o)); // prettier-ignore
    let P = pts.map((p) => [p[0], p[1], p[2], p[3] ?? o.r ?? 0.05]);
    if (o.smooth) P = curve(P, max(1, round(o.smooth * [0.5, 1, 1.5][this.level])), o.closed);
    const m = P.length, n = max(3, min(round(seg * [0.6, 1, 1.5][this.level]), this.round_(seg * 2, max(...P.map((p) => p[3])), 3))), base = this.n, sq = o.flat ?? 1; // prettier-ignore
    if (m < 2) return this;
    const dir = (i) => unit(sub(P[min(m - 1, i + 1)], P[max(0, i - 1)]));
    let d = dir(0), e = unit(cross(d, o.up ?? (abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))), len = 0; // prettier-ignore
    for (let i = 0; i < m; i++) {
      const t = dir(i), f = unit(cross(t, e)), a = P[max(0, i - 1)], b = P[min(m - 1, i + 1)], sl = (a[3] - b[3]) / (hypot(...sub(b, a)) || 1), p = P[i]; // prettier-ignore
      e = unit(cross(f, t));
      if (i) len += hypot(...sub(p, P[i - 1]));
      for (let j = 0; j <= n; j++) {
        const q = (j / n) * 2 * PI, c = cos(q), s = sin(q), w = 2 * PI * p[3]; // prettier-ignore
        this.v([0, 1, 2].map((k) => p[k] + (e[k] * c + f[k] * s * sq) * p[3]), [0, 1, 2].map((k) => e[k] * c + (f[k] * s) / sq + t[k] * sl), (w * j) / n, len); // prettier-ignore
      }
    }
    for (let i = 0; i + 1 < m; i++)
      for (let j = 0; j < n; j++) {
        const a = base + i * (n + 1) + j, d = a + n + 1; // prettier-ignore
        if (P[i][3] > 1e-4) this.face(a, a + 1, d + 1);
        if (P[i + 1][3] > 1e-4) this.face(a, d + 1, d);
      }
    if (o.caps !== false)
      for (const [i, s] of [
        [0, -1],
        [m - 1, 1],
      ]) {
        // prettier-ignore
        if (P[i][3] < 1e-4 || !this.shows(P[i][3] * 1.5)) continue;
        const t = dir(i).map((q) => q * s), c = this.v(P[i], t, 0, 0), k = this.n; // prettier-ignore
        for (let j = 0; j <= n; j++) {
          const q = (base + i * (n + 1) + j) * 3;
          // the ring again with the normal of the lid
          this.P.copyWithin(this.n * 3, q, q + 3);
          this.v([0, 0, 0], t, 0.1 * cos(j), 0.1 * sin(j));
          this.P.copyWithin((this.n - 1) * 3, q, q + 3);
        }
        for (let j = 0; j < n; j++) s > 0 ? this.face(c, k + j, k + j + 1) : this.face(c, k + j + 1, k + j);
      }
    return this;
  }
  // Board cut from an outline [[x, y], ...] standing in the plane z, t thick; holes: openings right through it. o.back: false leaves the back off
  plate(P, z = 0, t = 0.06, o = {}) {
    const H = o.holes || [],
      { points, tris } = fill(P, H, true),
      y0 = min(...P.map((p) => p[1]));
    for (const s of t && o.back !== false ? [1, -1] : [1]) {
      const k = points.map((p) =>
        this.v(
          [p[0], p[1], z + (s * t) / 2],
          [0, 0, s],
          (o.u || 0) + p[0],
          p[1] - (o.w ?? y0),
          o.edge ? rims(p, P) : FAR,
          o.ao ?? 1,
        ),
      );
      for (const [a, b, c] of tris) s > 0 ? this.face(k[a], k[b], k[c]) : this.face(k[a], k[c], k[b]);
    }
    if (t && o.rim !== false && (this.fine || t > this.small))
      for (const [r, inner] of [[P, 1], ...H.map((h) => [h, -1])]) {
        // prettier-ignore
        const cw = area(r) * inner < 0;
        for (let i = 0; i < r.length; i++) {
          const j = (i + 1) % r.length, [a, b] = cw ? [r[j], r[i]] : [r[i], r[j]]; // prettier-ignore
          this.quad([a[0], a[1], z + t / 2], [a[0], a[1], z - t / 2], [b[0], b[1], z - t / 2], [b[0], b[1], z + t / 2], {
            E: false,
          });
        }
      }
    return this;
  }
  // Skin over f(u, v) -> [x, y, z], u and v from 0 to 1 (u along, v up, seen from outside). o: U(u, v) -> [metres along, up], ao(u, v), p(u, v),
  // thick: gives it a back so many metres behind, wrap: u closes on itself
  sheet(f, nu, nv, o = {}) {
    const a = max(1, round(nu * [0.5, 1, 1.6][this.level])), b = max(1, round(nv * [0.5, 1, 1.6][this.level])), G = [], N = []; // prettier-ignore
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) G.push(f(i / a, j / b));
    const at = (i, j) => G[j * (a + 1) + (o.wrap ? (i + a) % a : max(0, min(a, i)))];
    for (let j = 0; j <= b; j++)
      for (let i = 0; i <= a; i++) N.push(unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(G[min(b, j + 1) * (a + 1) + i], G[max(0, j - 1) * (a + 1) + i])))); // prettier-ignore
    const run = [], up = []; // prettier-ignore
    for (let j = 0; j <= b; j++)
      for (let i = 0; i <= a; i++) {
        const k = j * (a + 1) + i;
        run.push(i ? run[k - 1] + hypot(...sub(G[k], G[k - 1])) : 0);
        up.push(j ? up[k - a - 1] + hypot(...sub(G[k], G[k - a - 1])) : 0);
      }
    for (const s of o.thick ? [1, -1] : [1]) {
      const base = this.n;
      for (let j = 0; j <= b; j++)
        for (let i = 0; i <= a; i++) {
          const k = j * (a + 1) + i, n = N[k], p = s > 0 ? G[k] : [0, 1, 2].map((q) => G[k][q] - n[q] * o.thick), U = o.U?.(i / a, j / b) ?? [run[k], up[k]],
            e = o.E === false ? FAR : [run[k], run[j * (a + 1) + a] - run[k], up[k], up[b * (a + 1) + i] - up[k]]; // prettier-ignore
          this.v(p, s > 0 ? n : n.map((q) => -q), U[0], U[1], e, o.ao?.(i / a, j / b) ?? 1, o.p?.(i / a, j / b));
        }
      for (let j = 0; j < b; j++)
        for (let i = 0; i < a; i++) {
          const k = base + j * (a + 1) + i, l = k + a + 1; // prettier-ignore
          s > 0 ? (this.face(k, k + 1, l + 1), this.face(k, l + 1, l)) : (this.face(k, l + 1, k + 1), this.face(k, l, l + 1));
        }
    }
    return this;
  }
  // A moulding: the section [[out, up], ...] drawn along a line of points [[x, y, z], ...], mitred at the corners. out is to the right of the way
  sweep(sec, path, o = {}) {
    const n = path.length, D = (i) => unit(sub(path[(i + 1 + n) % n], path[(i + n) % n])), rows = []; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = o.closed || i ? D(i - 1) : D(0), b = o.closed || i < n - 1 ? D(i) : D(n - 2), r = (d) => unit([-d[2], 0, d[0]]), p = r(a), q = r(b), m = unit([p[0] + q[0], 0, p[2] + q[2]]), k = 1 / max(0.3, dot(m, p)); // prettier-ignore
      rows.push(sec.map(([out, up]) => [path[i][0] + m[0] * out * k, path[i][1] + up, path[i][2] + m[2] * out * k]));
    }
    let run = 0;
    for (let i = 0; i < (o.closed ? n : n - 1); i++) {
      const A = rows[i], B = rows[(i + 1) % n], l = hypot(...sub(path[(i + 1) % n], path[i])); // prettier-ignore
      let up = 0;
      for (let j = 0; j + 1 < sec.length; j++) {
        const h = hypot(sec[j + 1][0] - sec[j][0], sec[j + 1][1] - sec[j][1]);
        this.quad(A[j], B[j], B[j + 1], A[j + 1], { ...o, u: run, w: o.w ?? up });
        up += h;
      }
      run += l;
    }
    return this;
  }
  // everything another shape holds, at the frame in use (its corners are copied)
  add(g) {
    const m = this.m, still = m[0] === 1 && m[4] === 1 && m[8] === 1 && !m[9] && !m[10] && !m[11] && !m[1] && !m[2], b = this.n; // prettier-ignore
    while (this.n + g.n > this.cap) this.room(this.cap * 2);
    for (const [k, , w] of COLS) this[k].set(g[k].subarray(0, g.n * w), b * w);
    this.n += g.n;
    if (!still)
      for (let i = b; i < this.n; i++) {
        const q = i * 3, r = i * 4, p = this.to(this.P[q], this.P[q + 1], this.P[q + 2]), n = [this.N[r], this.N[r + 1], this.N[r + 2]],
          l2 = (a) => m[a] * m[a] + m[a + 1] * m[a + 1] + m[a + 2] * m[a + 2], s = [n[0] / l2(0), n[1] / l2(3), n[2] / l2(6)],
          o = unit([0, 1, 2].map((k) => m[k] * s[0] + m[3 + k] * s[1] + m[6 + k] * s[2])); // prettier-ignore
        this.P.set(p, q);
        for (let k = 0; k < 3; k++) this.N[r + k] = round(o[k] * 127);
        this.G[i * 2] += round(20 * m[10]);
      }
    for (let i = b; i < this.n; i++) this.X[i * 4 + 3] = this.part;
    for (const [p, q] of g.tread) this.tread.push([p + this.i, q + this.i]);
    let S = 0;
    for (let i = 0; i < g.i; i += 3) {
      while (g.soft[S] && g.soft[S][1] <= i) S++;
      const was = this.hard;
      if (g.soft[S] && g.soft[S][0] <= i) this.hard = false;
      this.face(g.I[i] + b, g.I[i + 1] + b, g.I[i + 2] + b);
      this.hard = was;
    }
    return this;
  }
  get tris() {
    return (this.i - this.gone) / 3;
  }
  // the arrays as they go to the graphics card
  arrays() {
    let I = this.I.subarray(0, this.i);
    if (this.gone) {
      // lids that a floor has taken the place of: see over()
      const J = new Uint32Array(this.i - this.gone);
      let n = 0;
      for (let i = 0; i < this.i; i += 3)
        if (I[i] !== I[i + 1] || I[i] !== I[i + 2]) for (let k = 0; k < 3; k++) J[n++] = I[i + k];
      I = J.subarray(0, n);
    }
    const o = { index: this.n < 65536 ? new Uint16Array(I) : I.slice() };
    for (const [k, , w] of COLS) o[ATTR[k]] = [this[k].slice(0, this.n * w), w, k === 'N'];
    return o;
  }
  // [x0, y0, z0, x1, y1, z1] of the corners from one on
  bounds(from = 0) {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = from; i < this.n; i++)
      for (let k = 0; k < 3; k++) {
        const x = this.P[i * 3 + k];
        if (x < b[k]) b[k] = x;
        if (x > b[k + 3]) b[k + 3] = x;
      }
    return b;
  }
}
// ---- lines and plans ----
// is p within the plan P, or no further than `by` metres outside of it?
const around = (P, p, by) => {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], u = bx - ax, v = bz - az; // prettier-ignore
    if (az > p[1] !== bz > p[1] && p[0] < ax + ((p[1] - az) / v) * u) odd = !odd;
    if (by) {
      const t = min(1, max(0, ((p[0] - ax) * u + (p[1] - az) * v) / (u * u + v * v || 1)));
      if (root(p[0] - ax - u * t, p[1] - az - v * t) < by) return true;
    }
  }
  return odd;
};
export const area = (P) => {
  let a = 0;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  return a / 2;
};
// a closed plan whose sides have all moved out by d
export function swell(P, d) {
  if (!d) return P;
  const n = P.length, s = area(P) > 0 ? 1 : -1; // prettier-ignore
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u) || 1, lv = hypot(...v) || 1,
      m = [(s * u[1]) / lu, (-s * u[0]) / lu], q = [(s * v[1]) / lv, (-s * v[0]) / lv], k = 1 + m[0] * q[0] + m[1] * q[1]; // prettier-ignore
    if (k < 0.2) return [p[0] + m[0] * d, p[1] + m[1] * d];
    return [p[0] + ((m[0] + q[0]) * d) / k, p[1] + ((m[1] + q[1]) * d) / k];
  });
}
// smooth curve through all points (any number of coordinates), k steps to each piece
// a turned body drawn with few points gets those between where it swells: only where three pieces of like length bend gently
function turned(P, scale) {
  const n = P.length, D = [], len = [], o = [P[0]]; // prettier-ignore
  for (let i = 0; i + 1 < n; i++) {
    const x = P[i + 1][0] - P[i][0], y = P[i + 1][1] - P[i][1], l = hypot(x, y); // prettier-ignore
    len.push(l);
    D.push([x / (l || 1), y / (l || 1)]);
  }
  const bend = (i) => D[i - 1][0] * D[i][0] + D[i - 1][1] * D[i][1],
    soft = (i) => i === 0 || i === n - 1 || (bend(i) > 0.55 && max(len[i - 1], len[i]) < 3 * min(len[i - 1], len[i])),
    dir = (i, j) => {
      if (i === 0 || i === n - 1) return D[j];
      const x = D[i - 1][0] + D[i][0], y = D[i - 1][1] + D[i][1], l = hypot(x, y); // prettier-ignore
      return [x / l, y / l];
    };
  for (let i = 0; i + 1 < n; i++) {
    const [a, b] = [P[i], P[i + 1]];
    if (n > 3 && len[i] > 1e-5 && soft(i) && soft(i + 1)) {
      const s = dir(i, i), t = dir(i + 1, i), sag = (len[i] * scale * hypot(t[0] - s[0], t[1] - s[1])) / 8, m = min(3, ceil(sqrt(sag / 0.005))); // prettier-ignore
      for (let j = 1; j < m; j++) {
        const u = j / m, v = u * u, w = v * u, f = (k) => (2 * w - 3 * v + 1) * a[k] + (w - 2 * v + u) * len[i] * s[k] + (3 * v - 2 * w) * b[k] + (w - v) * len[i] * t[k]; // prettier-ignore
        o.push([max(0, f(0)), f(1)]);
      }
    }
    o.push(b);
  }
  return o;
}
export function curve(P, k = 4, closed = false) {
  if (k < 2 || P.length < 3) return P;
  const n = P.length, o = [], at = (i) => (closed ? P[(i + n) % n] : P[max(0, min(n - 1, i))]); // prettier-ignore
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t; // prettier-ignore
      o.push(
        b.map(
          (q, e) =>
            0.5 * (2 * q + (c[e] - a[e]) * t + (2 * a[e] - 5 * q + 4 * c[e] - d[e]) * t2 + (3 * q - a[e] - 3 * c[e] + d[e]) * t3),
        ),
      );
    }
  }
  o.push(closed ? o[0] : P[n - 1]);
  if (P[0].length > 3) for (const p of o) p[3] = max(0, p[3]);
  return o;
}
// a profile without the points that make less than e of difference
function lean(P, e) {
  if (P.length < 4) return P;
  const keep = new Set([0, P.length - 1]),
    go = (a, b) => {
      let best = 0, k = -1; // prettier-ignore
      const d = [P[b][0] - P[a][0], P[b][1] - P[a][1]], l = hypot(...d) || 1; // prettier-ignore
      for (let i = a + 1; i < b; i++) {
        const q = [P[i][0] - P[a][0], P[i][1] - P[a][1]], h = abs(q[0] * d[1] - q[1] * d[0]) / l; // prettier-ignore
        if (h > best) [best, k] = [h, i];
      }
      if (best > e) (keep.add(k), go(a, k), go(k, b));
    };
  go(0, P.length - 1);
  return P.filter((_, i) => keep.has(i));
}
// distances of a point from the outline it lies in, for borders: all four the same
function rims(p, P) {
  let d = 99;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j], b = P[i], x = b[0] - a[0], y = b[1] - a[1], t = max(0, min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); // prettier-ignore
    d = min(d, hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t));
  }
  return [d, d, d, d];
}
// Triangles of a polygon with holes (ears cut off one by one). up: the points are [x, y] seen from the front, else [x, z] seen from above
export function fill(P, H = [], up = false) {
  const flip = up ? 1 : -1,
    tidy = (Q, s) => (area(Q) * s * flip > 0 ? Q : [...Q].reverse());
  let R = tidy(P, 1).map((p) => p);
  // holes are joined to the outline by a cut, the one furthest right first
  for (const h of H.map((q) => tidy(q, -1)).sort((a, b) => max(...b.map((p) => p[0])) - max(...a.map((p) => p[0])))) {
    let bi = 0, bj = 0, best = 1e18; // prettier-ignore
    for (let i = 0; i < R.length; i++)
      for (let j = 0; j < h.length; j++) {
        const d = hypot(R[i][0] - h[j][0], R[i][1] - h[j][1]);
        if (d < best && clear(R[i], h[j], [R, h])) [best, bi, bj] = [d, i, j];
      }
    R = [...R.slice(0, bi + 1), ...h.slice(bj), ...h.slice(0, bj + 1), ...R.slice(bi)];
  }
  const points = R,
    tris = [],
    L = R.map((_, i) => i), // prettier-ignore
    turn = (a, b, c) => flip * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  let guard = L.length * 3, i = 0; // prettier-ignore
  while (L.length > 3 && guard-- > 0) {
    const n = L.length, ia = L[(i + n - 1) % n], ib = L[i % n], ic = L[(i + 1) % n], [a, b, c] = [R[ia], R[ib], R[ic]], t = turn(a, b, c); // prettier-ignore
    let ear = t > 1e-9;
    if (ear)
      for (const k of L) {
        const q = R[k];
        if (k === ia || k === ib || k === ic || same(q, a) || same(q, b) || same(q, c)) continue;
        if (turn(a, b, q) > -1e-9 && turn(b, c, q) > -1e-9 && turn(c, a, q) > -1e-9) {
          ear = false;
          break;
        }
      }
    if (ear || abs(t) <= 1e-9) {
      if (ear) tris.push([ia, ib, ic]);
      L.splice(i % n, 1);
      guard = L.length * 3;
      i = i % n;
    } else i = (i + 1) % n;
  }
  if (L.length === 3) tris.push(L);
  return { points, tris };
}
const same = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) < 1e-7,
  clear = (a, b, rings) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (const R of rings)
      for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
        const c = R[j], d = R[i]; // prettier-ignore
        if (same(a, c) || same(a, d) || same(b, c) || same(b, d)) continue;
        if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return false;
      }
    return true;
  };
