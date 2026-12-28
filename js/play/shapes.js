// The shapes that solid.js is made of. Every one answers the same questions, in country metres with z minus north (scene metres plus O):
//   top(x, z, lim)   height of the highest surface of it there that is not above lim, or NONE
//   up(x, z, n)      writes the normal of that surface into n
//   out(P, r, y, h)  moves P.x, P.z so that a cylinder of radius r from y to y + h is clear of it; true when it had to
//   cut(R)           share 0..1 of the way along the ray R at which it is met, or 1
//   box()            [x0, z0, x1, z1] in plan, and near(x0, z0, x1, z1): does it reach into that square?
// No three.js here: this runs in Node as well.
import { len, len3 } from './len.js';
export const NONE = -1e9;
const FLAT = (n) => ((n[0] = 0), (n[1] = 1), (n[2] = 0));
const PARAPET = 0.22; // its thickness
const TOUCH = 1e-6; // touching is not being inside: pushed out once is enough, whatever the rounding
// does the segment a-b, made `wide` to both sides, come into the square? (a little generous)
const reaches = (ax, az, bx, bz, wide, x0, z0, x1, z1) => {
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    dx = bx - ax,
    dz = bz - az,
    l = dx * dx + dz * dz,
    t = l ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / l)) : 0;
  return len(ax + dx * t - cx, az + dz * t - cz) < wide + (x1 - x0) * 0.7072;
};
const span = (X, Z, h = 0) => {
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < X.length; i++) {
    if (X[i] < a) a = X[i];
    if (X[i] > c) c = X[i];
    if (Z[i] < b) b = Z[i];
    if (Z[i] > d) d = Z[i];
  }
  return [a - h, b - h, c + h, d + h];
};
// There are up to ninety thousand of them, and an object of its own for each of their numbers would be most of what they weigh. So those numbers lie one
// after the other in long arrays, exact as before, and a shape knows where its own begin: d[o], d[o + 1] ... A long array goes with the last shape in it
let shelf = new Float64Array(0),
  taken = 0;
function store(shape, n) {
  if (taken + n > shelf.length) ((shelf = new Float64Array(1024)), (taken = 0));
  shape.d = shelf;
  shape.o = taken;
  taken += n;
}
const numbers = (type, names) =>
  names.forEach((name, i) =>
    Object.defineProperty(type.prototype, name, {
      get() {
        return this.d[this.o + i];
      },
      set(v) {
        this.d[this.o + i] = v;
      },
    }),
  );
// A house, a stall, a parked car: length 2 hl along (c, -s), width 2 hw along (s, c).
// rise: a pitched roof above y1 with its ridge along the length; rail: height of a parapet round the roof; lean: a roof cut at a slant
export class Box {
  constructor(x, z, yaw, hl, hw, y0, y1, kind = 'concrete', rise = 0, rail = 0, lean = 0) {
    store(this, 11);
    this.x = x;
    this.z = z;
    this.c = Math.cos(yaw);
    this.s = Math.sin(yaw);
    this.hl = hl;
    this.hw = hw;
    this.y0 = y0;
    this.y1 = y1;
    this.kind = kind;
    this.rise = rise;
    this.rail = rail;
    this.lean = lean;
    this.mark = 0;
    this.who = null; // moving things: whose it is, so that it does not bump into itself
  }
  box() {
    const a = Math.abs(this.c) * this.hl + Math.abs(this.s) * this.hw,
      b = Math.abs(this.s) * this.hl + Math.abs(this.c) * this.hw;
    return [this.x - a, this.z - b, this.x + a, this.z + b];
  }
  near(x0, z0, x1, z1) {
    const r = (x1 - x0) * 0.7072,
      dx = (x0 + x1) / 2 - this.x,
      dz = (z0 + z1) / 2 - this.z;
    return Math.abs(dx * this.c - dz * this.s) < this.hl + r && Math.abs(dx * this.s + dz * this.c) < this.hw + r;
  }
  top(x, z, lim) {
    const dx = x - this.x,
      dz = z - this.z,
      along = dx * this.c - dz * this.s,
      u = Math.abs(along),
      w = Math.abs(dx * this.s + dz * this.c);
    if (u > this.hl || w > this.hw) return NONE;
    let y = this.y1;
    if (this.rise) y += this.rise * (1 - w / this.hw);
    else if (this.lean) y -= this.lean * (0.5 - along / (2 * this.hl));
    else if (this.rail && (u > this.hl - PARAPET || w > this.hw - PARAPET) && y + this.rail <= lim) return y + this.rail;
    return y <= lim ? y : NONE;
  }
  up(x, z, n) {
    FLAT(n);
    if (this.rise) {
      const w = (x - this.x) * this.s + (z - this.z) * this.c,
        k = (this.rise / this.hw) * Math.sign(w),
        l = 1 / len(1, k);
      n[0] = this.s * k * l;
      n[1] = l;
      n[2] = this.c * k * l;
    } else if (this.lean) {
      const k = -this.lean / (2 * this.hl),
        l = 1 / len(1, k);
      n[0] = this.c * k * l;
      n[1] = l;
      n[2] = -this.s * k * l;
    }
  }
  out(P, r, y, h) {
    if (this.y1 + this.rail <= y || this.y0 >= y + h) return false;
    const dx = P.x - this.x,
      dz = P.z - this.z;
    let u = dx * this.c - dz * this.s,
      w = dx * this.s + dz * this.c;
    const a = this.hl - Math.abs(u),
      b = this.hw - Math.abs(w);
    if (a < TOUCH - r || b < TOUCH - r) return false;
    if (this.lean && this.y1 - this.lean * (0.5 - u / (2 * this.hl)) <= y) return false;
    if (this.rise && a > 0 && b > 0 && y >= this.y1 - 0.05) return false; // on the pitched roof
    if (this.rail && y >= this.y1 - 0.05 && a > PARAPET && b > PARAPET) {
      // on the roof, behind the parapet
      const l = this.hl - PARAPET - r,
        m = this.hw - PARAPET - r;
      let hit = false;
      if (Math.abs(u) > l + TOUCH && l > 0) {
        u = Math.sign(u) * l;
        hit = true;
      }
      if (Math.abs(w) > m + TOUCH && m > 0) {
        w = Math.sign(w) * m;
        hit = true;
      }
      if (!hit) return false;
    } else if (a > 0 && b > 0) {
      if (a < b) u = Math.sign(u || 1) * (this.hl + r);
      else w = Math.sign(w || 1) * (this.hw + r);
    } else if (a <= 0 && b <= 0) {
      // round a corner
      const d = len(a, b);
      if (d >= r - TOUCH) return false;
      const k = d > 1e-6 ? r / d : 1;
      u = Math.sign(u) * (this.hl - a * k);
      w = Math.sign(w) * (this.hw - b * k);
    } else if (a <= 0) u = Math.sign(u) * (this.hl + r);
    else w = Math.sign(w) * (this.hw + r);
    P.x = this.x + u * this.c + w * this.s;
    P.z = this.z - u * this.s + w * this.c;
    return true;
  }
  // height of the roof at u along and w across
  roof(u, w) {
    if (this.rise) return this.y1 + this.rise * Math.max(0, 1 - Math.abs(w) / this.hw);
    if (this.lean) return this.y1 - this.lean * (0.5 - u / (2 * this.hl));
    return this.y1;
  }
  cut(R) {
    const ex = R.ax - this.x,
      ez = R.az - this.z,
      u = ex * this.c - ez * this.s,
      w = ex * this.s + ez * this.c,
      du = R.dx * this.c - R.dz * this.s,
      dw = R.dx * this.s + R.dz * this.c;
    let a = 0,
      b = 1;
    for (let i = 0; i < 2; i++) {
      const q = i ? w : u,
        d = i ? dw : du,
        half = i ? this.hw : this.hl;
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(q) > half) return 1;
        continue;
      }
      const k = half * Math.sign(d);
      a = Math.max(a, (-k - q) / d);
      b = Math.min(b, (k - q) / d);
    }
    if (a >= b) return 1;
    // the roof may be pitched or slanted: look at the height where the ray comes in and where it leaves
    // (no function in here that shares u and w with this one: they would become objects in every call)
    const ya = R.ay + R.dy * a,
      yb = R.ay + R.dy * b,
      ha = ya - this.roof(u + du * a, w + dw * a),
      hb = yb - this.roof(u + du * b, w + dw * b);
    if (ya < this.y0) {
      if (yb <= this.y0) return 1;
      a += ((b - a) * (this.y0 - ya)) / (yb - ya);
    } else if (ha > 0) {
      if (hb >= 0) return 1;
      a += ((b - a) * ha) / (ha - hb);
    }
    return a > 1e-4 ? a : 1; // from the inside it does not count
  }
}
numbers(Box, ['x', 'z', 'c', 's', 'hl', 'hw', 'y0', 'y1', 'rise', 'rail', 'lean']);
// A building with any outline: edges in no particular order, holes included, straight up from y0 to y1
/** Closes a front to wheels alone: who walks goes in through the open door, a car slides along the pillars instead of catching each with its nose */
export class Bar extends Box {
  top() {
    return NONE;
  }
  out(P, r, y, h) {
    if (!Bar.on || y >= this.y1 || y + h <= this.y0) return false;
    const x = P.x - this.x,
      z = P.z - this.z,
      w = x * this.s + z * this.c;
    // always out into the street: a pillar or the joint of two houses would push back along the way one came
    if (w < 0 || w >= this.hw + r - TOUCH || Math.abs(x * this.c - z * this.s) >= this.hl + r) return false;
    const k = this.hw + r - w;
    P.x += this.s * k;
    P.z += this.c * k;
    return true;
  }
  cut() {
    return 1; // nothing in the way
  }
}
Bar.on = false; // while something on wheels asks, see push() in solid.js
export class Outline {
  constructor(E, y0, y1, kind = 'concrete') {
    this.E = E; // Float64Array of ax, az, bx, bz
    this.y0 = y0;
    this.y1 = y1;
    this.kind = kind;
    this.mark = 0;
    const b = (this.b = [Infinity, Infinity, -Infinity, -Infinity]);
    for (let i = 0; i < E.length; i += 2) {
      b[0] = Math.min(b[0], E[i]);
      b[1] = Math.min(b[1], E[i + 1]);
      b[2] = Math.max(b[2], E[i]);
      b[3] = Math.max(b[3], E[i + 1]);
    }
  }
  box() {
    return this.b;
  }
  near(x0, z0, x1, z1) {
    const E = this.E;
    for (let i = 0; i < E.length; i += 4) if (reaches(E[i], E[i + 1], E[i + 2], E[i + 3], 0, x0, z0, x1, z1)) return true;
    return this.holds((x0 + x1) / 2, (z0 + z1) / 2);
  }
  holds(x, z) {
    const E = this.E,
      b = this.b;
    if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return false;
    let q = false;
    for (let i = 0; i < E.length; i += 4) {
      const z0 = E[i + 1],
        z1 = E[i + 3];
      if (z0 > z !== z1 > z && x < ((E[i + 2] - E[i]) * (z - z0)) / (z1 - z0) + E[i]) q = !q;
    }
    return q;
  }
  top(x, z, lim) {
    return this.y1 <= lim && this.holds(x, z) ? this.y1 : NONE;
  }
  up(x, z, n) {
    FLAT(n);
  }
  out(P, r, y, h) {
    if (this.y1 <= y || this.y0 >= y + h) return false;
    const E = this.E,
      b = this.b,
      { x, z } = P;
    if (x < b[0] - r || x > b[2] + r || z < b[1] - r || z > b[3] + r) return false;
    let q = false,
      best = Infinity,
      px = 0,
      pz = 0,
      ex = 0,
      ez = 0;
    for (let i = 0; i < E.length; i += 4) {
      const ax = E[i],
        az = E[i + 1],
        dx = E[i + 2] - ax,
        dz = E[i + 3] - az;
      if (az > z !== az + dz > z && x < (dx * (z - az)) / dz + ax) q = !q;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))),
        u = ax + dx * t - x,
        w = az + dz * t - z,
        d = u * u + w * w;
      if (d < best) {
        best = d;
        px = u;
        pz = w;
        ex = dx;
        ez = dz;
      }
    }
    best = Math.sqrt(best);
    if (!q && best >= r - TOUCH) return false;
    if (best < 1e-6) {
      // exactly on the wall: to the side that is outside
      const l = len(ex, ez) || 1,
        nx = ez / l,
        nz = -ex / l,
        s = this.holds(x + nx * 0.01, z + nz * 0.01) ? -1 : 1;
      P.x += nx * s * r;
      P.z += nz * s * r;
      return true;
    }
    const k = q ? (best + r) / best : -(r - best) / best;
    P.x += px * k;
    P.z += pz * k;
    return true;
  }
  cut(R) {
    const E = this.E;
    let best = 1;
    for (let i = 0; i < E.length; i += 4) {
      const t = crossing(R, E[i], E[i + 1], E[i + 2], E[i + 3]);
      if (t < best && t > 1e-4) {
        const y = R.ay + R.dy * t;
        if (y > this.y0 && y < this.y1) best = t;
      }
    }
    // the roof from above, or a floor from below
    if (Math.abs(R.dy) > 1e-9)
      for (const y of [this.y1, this.y0]) {
        const t = (y - R.ay) / R.dy;
        if (t > 1e-4 && t < best && this.holds(R.ax + R.dx * t, R.az + R.dz * t)) best = t;
      }
    return best;
  }
}
// where along R it crosses the segment a-b in plan, or 1
const ALONG = new Float64Array(1); // and where along the segment (a number of its own would be a new object each time)
function crossing(R, ax, az, bx, bz) {
  const ex = bx - ax,
    ez = bz - az,
    d = R.dx * ez - R.dz * ex;
  if (Math.abs(d) < 1e-9) return 1;
  const fx = ax - R.ax,
    fz = az - R.az,
    t = (fx * ez - fz * ex) / d,
    along = (fx * R.dz - fz * R.dx) / d;
  ALONG[0] = along;
  return t >= 0 && t <= 1 && along >= 0 && along <= 1 ? t : 1;
}
// A thin wall, railing or bank from a to b; bottom and top may differ between its ends. Pushes away on either side.
export class Wall {
  constructor(ax, az, bx, bz, a0, a1, b0 = a0, b1 = a1, half = 0.05, kind = 'concrete') {
    store(this, 9);
    this.ax = ax;
    this.az = az;
    this.bx = bx;
    this.bz = bz;
    this.a0 = a0;
    this.a1 = a1;
    this.b0 = b0;
    this.b1 = b1;
    this.half = half;
    this.kind = kind;
    this.mark = 0;
    this.of = null; // the deck it belongs to: where another deck joins, the wall is open
  }
  box() {
    return span([this.ax, this.bx], [this.az, this.bz], this.half);
  }
  near(x0, z0, x1, z1) {
    return reaches(this.ax, this.az, this.bx, this.bz, this.half, x0, z0, x1, z1);
  }
  top(x, z, lim) {
    if (this.half < 0.1) return NONE; // too thin to stand on
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      l = dx * dx + dz * dz || 1,
      t = ((x - this.ax) * dx + (z - this.az) * dz) / l;
    if (t < 0 || t > 1 || Math.abs((x - this.ax) * dz - (z - this.az) * dx) > this.half * Math.sqrt(l)) return NONE;
    const y = this.a1 + (this.b1 - this.a1) * t;
    return y <= lim && !(this.of && this.of.joined(x, z, y - 1)) ? y : NONE;
  }
  up(x, z, n) {
    FLAT(n);
  }
  out(P, r, y, h) {
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      t = Math.max(0, Math.min(1, ((P.x - this.ax) * dx + (P.z - this.az) * dz) / (dx * dx + dz * dz || 1))),
      top = this.a1 + (this.b1 - this.a1) * t;
    if (top <= y || this.a0 + (this.b0 - this.a0) * t >= y + h) return false;
    let u = P.x - this.ax - dx * t,
      w = P.z - this.az - dz * t,
      d = len(u, w);
    r += this.half;
    if (d >= r - TOUCH) return false;
    if (this.of && this.of.joined(this.ax + dx * t, this.az + dz * t, top - 1)) return false;
    if (d < 1e-6) {
      d = len(dx, dz) || 1;
      u = dz;
      w = -dx;
    }
    P.x = this.ax + dx * t + (u / d) * r;
    P.z = this.az + dz * t + (w / d) * r;
    return true;
  }
  cut(R) {
    const t = crossing(R, this.ax, this.az, this.bx, this.bz);
    if (t >= 1 || t < 1e-4) return 1;
    const y = R.ay + R.dy * t,
      along = ALONG[0];
    return y > this.a0 + (this.b0 - this.a0) * along && y < this.a1 + (this.b1 - this.a1) * along ? t : 1;
  }
}
numbers(Wall, ['ax', 'az', 'bx', 'bz', 'a0', 'a1', 'b0', 'b1', 'half']);
// A round thing that stands upright: trunk, lamp post, pier of a viaduct
export class Post {
  constructor(x, z, r, y0, y1, kind = 'concrete') {
    this.x = x;
    this.z = z;
    this.r = r;
    this.y0 = y0;
    this.y1 = y1;
    this.kind = kind;
    this.mark = 0;
  }
  box() {
    return span([this.x], [this.z], this.r);
  }
  near(x0, z0, x1, z1) {
    const dx = Math.max(x0 - this.x, 0, this.x - x1),
      dz = Math.max(z0 - this.z, 0, this.z - z1);
    return dx * dx + dz * dz <= this.r * this.r;
  }
  top(x, z, lim) {
    return this.r > 0.2 && this.y1 <= lim && len(x - this.x, z - this.z) < this.r ? this.y1 : NONE;
  }
  up(x, z, n) {
    FLAT(n);
  }
  out(P, r, y, h) {
    if (this.y1 <= y || this.y0 >= y + h) return false;
    const u = P.x - this.x,
      w = P.z - this.z,
      d = len(u, w);
    r += this.r;
    if (d >= r - TOUCH) return false;
    if (d < 1e-6) P.x += r;
    else {
      P.x = this.x + (u / d) * r;
      P.z = this.z + (w / d) * r;
    }
    return true;
  }
  cut(R) {
    if (this.r < R.thin) return 1;
    const fx = R.ax - this.x,
      fz = R.az - this.z,
      a = R.dx * R.dx + R.dz * R.dz,
      b = fx * R.dx + fz * R.dz,
      c = fx * fx + fz * fz - this.r * this.r,
      q = b * b - a * c;
    if (q <= 0 || a < 1e-9 || c < 0) return 1;
    const t = (-b - Math.sqrt(q)) / a;
    if (t < 0 || t > 1) return 1;
    const y = R.ay + R.dy * t;
    return y > this.y0 && y < this.y1 ? t : 1;
  }
}
// One stretch of an elevated road, viaduct, ramp or footbridge between two points of its line
export class Deck {
  // q: its corners in plan, left at a, left at b, right at b, right at a; deep: its thickness
  constructor(line, ax, ay, az, bx, by, bz, q, deep, kind) {
    this.line = line; // stretches of one line know each other
    this.ax = ax;
    this.ay = ay;
    this.az = az;
    this.bx = bx;
    this.by = by;
    this.bz = bz;
    this.q = q;
    this.deep = deep;
    this.kind = kind;
    this.mark = 0;
    this.others = null; // decks near by: (deck) => list, set by solid.js
  }
  box() {
    const q = this.q;
    return span([q[0], q[2], q[4], q[6]], [q[1], q[3], q[5], q[7]]);
  }
  near(x0, z0, x1, z1) {
    const q = this.q,
      w = Math.max(len(q[0] - q[6], q[1] - q[7]), len(q[2] - q[4], q[3] - q[5])) / 2;
    return reaches(this.ax, this.az, this.bx, this.bz, w, x0, z0, x1, z1);
  }
  // inside, and at least `inset` from its long sides
  holds(x, z, inset = 0) {
    const q = this.q;
    let sign = 0;
    for (let i = 0; i < 8; i += 2) {
      const j = (i + 2) & 7,
        ex = q[j] - q[i],
        ez = q[j + 1] - q[i + 1],
        c = ex * (z - q[i + 1]) - ez * (x - q[i]);
      if (!sign) sign = (q[4] - q[0]) * (q[7] - q[3]) - (q[5] - q[1]) * (q[6] - q[2]) > 0 ? 1 : -1;
      if (c * sign < (i === 0 || i === 4 ? inset * len(ex, ez) : -1e-6)) return false;
    }
    return true;
  }
  high(x, z) {
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      t = Math.max(0, Math.min(1, ((x - this.ax) * dx + (z - this.az) * dz) / (dx * dx + dz * dz || 1)));
    return this.ay + (this.by - this.ay) * t;
  }
  // is there another deck at about that height, so that one can go across?
  joined(x, z, y) {
    if (!this.others) return false;
    for (const o of this.others(x, z))
      if (o !== this && o.line !== this.line && o.holds(x, z, 0.3) && Math.abs(o.high(x, z) - y) < 1.1) return true;
    return false;
  }
  top(x, z, lim) {
    if (Math.min(this.ay, this.by) > lim || !this.holds(x, z)) return NONE;
    const y = this.high(x, z);
    return y <= lim ? y : NONE;
  }
  up(x, z, n) {
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      k = -(this.by - this.ay) / (dx * dx + dz * dz || 1),
      m = 1 / len3(dx * k, 1, dz * k);
    n[0] = dx * k * m;
    n[1] = m;
    n[2] = dz * k * m;
  }
  // from below, where a ramp comes down on one's head
  out(P, r, y, h) {
    if (!this.deep || !this.holds(P.x, P.z)) return false;
    const top = this.high(P.x, P.z),
      low = top - this.deep;
    if (y > top - 0.5 || y + h <= low) return false;
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      l = len(dx, dz) || 1,
      k = (this.by - this.ay) / l;
    if (Math.abs(k) < 0.004) return false;
    const d = Math.min(r, (y + h - low) / Math.abs(k)) * Math.sign(k);
    P.x += (dx / l) * d;
    P.z += (dz / l) * d;
    return true;
  }
  cut(R) {
    // its upper and its lower side
    let best = 1;
    for (const lift of [0, -this.deep]) {
      const slope = [0, 1, 0];
      this.up(0, 0, slope);
      // the plane goes on beyond both ends, so that the ray may start and end anywhere
      const ha = (R.ax - this.ax) * slope[0] + (R.ay - this.ay - lift) * slope[1] + (R.az - this.az) * slope[2],
        d = R.dx * slope[0] + R.dy * slope[1] + R.dz * slope[2],
        t = Math.abs(d) < 1e-9 ? 1 : -ha / d;
      if (t > 1e-4 && t < best && this.holds(R.ax + R.dx * t, R.az + R.dz * t)) best = t;
    }
    return best;
  }
}
// One triangle of a modelled place: a floor to stand on when it is flat enough, else a wall
const FLOOR = Math.cos((50 * Math.PI) / 180);
const N = new Float64Array([0, 1, 0]); // the normal that was asked for last
export class Tri {
  constructor(ax, ay, az, bx, by, bz, cx, cy, cz, kind = 'concrete') {
    store(this, 9);
    this.ax = ax;
    this.ay = ay;
    this.az = az;
    this.bx = bx;
    this.by = by;
    this.bz = bz;
    this.cx = cx;
    this.cy = cy;
    this.cz = cz;
    this.kind = kind;
    this.mark = 0;
  }
  // its lowest and its highest corner
  get y0() {
    return Math.min(this.ay, this.by, this.cy);
  }
  get y1() {
    return Math.max(this.ay, this.by, this.cy);
  }
  // writes the normal, which looks up, to N: asked only of the few that are met, so it is not kept
  normal() {
    const { ax, ay, az } = this,
      ux = this.bx - ax,
      uy = this.by - ay,
      uz = this.bz - az,
      vx = this.cx - ax,
      vy = this.cy - ay,
      vz = this.cz - az,
      nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx,
      l = (len3(nx, ny, nz) || 1) * (ny < 0 ? -1 : 1);
    N[0] = nx / l;
    N[1] = ny / l;
    N[2] = nz / l;
  }
  box() {
    return span([this.ax, this.bx, this.cx], [this.az, this.bz, this.cz]);
  }
  near(x0, z0, x1, z1) {
    const { ax, az, bx, bz, cx, cz } = this;
    return (
      reaches(ax, az, bx, bz, 0, x0, z0, x1, z1) ||
      reaches(bx, bz, cx, cz, 0, x0, z0, x1, z1) ||
      reaches(cx, cz, ax, az, 0, x0, z0, x1, z1) ||
      this.holds((x0 + x1) / 2, (z0 + z1) / 2)
    );
  }
  // most of them lie nowhere near a ray that crosses their square: seen without a root, and with a little to spare, so that cut() has the last word
  misses(R) {
    const { ay, by, cy } = this,
      y0 = R.dy < 0 ? R.ay + R.dy : R.ay,
      y1 = R.dy < 0 ? R.ay : R.ay + R.dy;
    if ((ay > y1 + 0.01 && by > y1 + 0.01 && cy > y1 + 0.01) || (ay < y0 - 0.01 && by < y0 - 0.01 && cy < y0 - 0.01)) return true;
    const { ax, bx, cx } = this,
      x0 = R.dx < 0 ? R.ax + R.dx : R.ax,
      x1 = R.dx < 0 ? R.ax : R.ax + R.dx;
    if ((ax > x1 + 0.01 && bx > x1 + 0.01 && cx > x1 + 0.01) || (ax < x0 - 0.01 && bx < x0 - 0.01 && cx < x0 - 0.01)) return true;
    const { az, bz, cz } = this,
      z0 = R.dz < 0 ? R.az + R.dz : R.az,
      z1 = R.dz < 0 ? R.az : R.az + R.dz;
    return (az > z1 + 0.01 && bz > z1 + 0.01 && cz > z1 + 0.01) || (az < z0 - 0.01 && bz < z0 - 0.01 && cz < z0 - 0.01);
  }
  holds(x, z) {
    const { ax, az, bx, bz, cx, cz } = this,
      a = (bx - ax) * (z - az) - (bz - az) * (x - ax),
      b = (cx - bx) * (z - bz) - (cz - bz) * (x - bx),
      c = (ax - cx) * (z - cz) - (az - cz) * (x - cx),
      e = 1e-6;
    return (a >= -e && b >= -e && c >= -e) || (a <= e && b <= e && c <= e);
  }
  top(x, z, lim) {
    if (this.y0 > lim || !this.holds(x, z)) return NONE;
    this.normal();
    if (N[1] < 0.2) return NONE;
    const y = this.ay - (N[0] * (x - this.ax) + N[2] * (z - this.az)) / N[1];
    return y <= lim ? y : NONE;
  }
  up(x, z, n) {
    this.normal();
    n[0] = N[0];
    n[1] = N[1];
    n[2] = N[2];
  }
  out(P, r, y, h) {
    if (this.y1 <= y || this.y0 >= y + h) return false;
    this.normal();
    if (N[1] > FLOOR) return false;
    const nx = N[0],
      nz = N[2];
    // the part of it between y and y + h, seen from above: the nearest point of that
    const n = slice(this, y, y + h);
    if (!n) return false;
    let best = Infinity,
      px = 0,
      pz = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        ax = SX[i],
        az = SZ[i],
        dx = SX[j] - ax,
        dz = SZ[j] - az,
        l = dx * dx + dz * dz,
        t = l > 1e-12 ? Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / l)) : 0,
        u = P.x - ax - dx * t,
        w = P.z - az - dz * t,
        d = u * u + w * w;
      if (d < best) {
        best = d;
        px = u;
        pz = w;
      }
    }
    best = Math.sqrt(best);
    if (best >= r - TOUCH && !within(n, P.x, P.z)) return false;
    const l = len(nx, nz);
    if (best < 1e-6 || within(n, P.x, P.z)) {
      if (l < 1e-6) return false;
      P.x += (nx / l) * r;
      P.z += (nz / l) * r;
      return true;
    }
    P.x += (px / best) * (r - best);
    P.z += (pz / best) * (r - best);
    return true;
  }
  cut(R) {
    if (this.misses(R)) return 1;
    this.normal();
    const d = R.dx * N[0] + R.dy * N[1] + R.dz * N[2];
    if (Math.abs(d) < 1e-9) return 1;
    const t = ((this.ax - R.ax) * N[0] + (this.ay - R.ay) * N[1] + (this.az - R.az) * N[2]) / d;
    if (t < 1e-4 || t >= 1) return 1;
    // inside, seen along its widest axis
    const x = R.ax + R.dx * t,
      y = R.ay + R.dy * t,
      z = R.az + R.dz * t,
      p = Math.abs(N[0]),
      q = Math.abs(N[1]),
      s = Math.abs(N[2]);
    if (q >= p && q >= s) return this.holds(x, z) ? t : 1;
    // (written out: a function in here would make an object at every call, for every triangle that a ray passes)
    const { ax, ay, az, bx, by, bz, cx, cy, cz } = this,
      e = 1e-6;
    let a, b, c;
    if (p >= s) {
      a = (by - ay) * (z - az) - (bz - az) * (y - ay);
      b = (cy - by) * (z - bz) - (cz - bz) * (y - by);
      c = (ay - cy) * (z - cz) - (az - cz) * (y - cy);
    } else {
      a = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      b = (cx - bx) * (y - by) - (cy - by) * (x - bx);
      c = (ax - cx) * (y - cy) - (ay - cy) * (x - cx);
    }
    return (a >= -e && b >= -e && c >= -e) || (a <= e && b <= e && c <= e) ? t : 1;
  }
}
const [SX, SZ, VX, VY, VZ] = [0, 0, 0, 0, 0].map(() => new Float64Array(14));
const put = (i, x, y, z) => ((VX[i] = x), (VY[i] = y), (VZ[i] = z));
// cuts a triangle down to what lies between two heights; its corners in plan go to SX, SZ
function slice(T, lo, hi) {
  put(0, T.ax, T.ay, T.az);
  put(1, T.bx, T.by, T.bz);
  put(2, T.cx, T.cy, T.cz);
  let n = 3;
  for (let pass = 0; pass < 2; pass++) {
    const at = pass ? hi : lo,
      s = pass ? -1 : 1;
    let m = 7;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = (VY[i] - at) * s,
        b = (VY[j] - at) * s;
      if (a >= 0) put(m++, VX[i], VY[i], VZ[i]);
      if (a >= 0 !== b >= 0) {
        const t = a / (a - b);
        put(m++, VX[i] + (VX[j] - VX[i]) * t, at, VZ[i] + (VZ[j] - VZ[i]) * t);
      }
    }
    n = m - 7;
    for (let i = 0; i < n; i++) put(i, VX[i + 7], VY[i + 7], VZ[i + 7]);
  }
  for (let i = 0; i < n; i++) {
    SX[i] = VX[i];
    SZ[i] = VZ[i];
  }
  return n;
}
function within(n, x, z) {
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      c = (SX[j] - SX[i]) * (z - SZ[i]) - (SZ[j] - SZ[i]) * (x - SX[i]);
    if (c > 1e-9) a++;
    else if (c < -1e-9) b++;
  }
  return a + b > 2 && (!a || !b);
}
// Lies flat and only says what one stands on: a street with its pavements. Never in the way.
export class Street {
  constructor(ax, az, bx, bz, half, verge, kind, width) {
    this.ax = ax;
    this.az = az;
    this.bx = bx;
    this.bz = bz;
    this.half = half;
    this.verge = verge; // width of the pavement on both sides
    this.kind = kind;
    this.class = width; // of road, see js/shade/road.js
    this.mark = 0;
    this.lies = true;
    this.ya = this.yb = null; // height of the bed at both ends, where the ground is not level
  }
  level(x, z) {
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      t = Math.max(0, Math.min(1, ((x - this.ax) * dx + (z - this.az) * dz) / (dx * dx + dz * dz || 1)));
    return this.ya + (this.yb - this.ya) * t;
  }
  box() {
    return span([this.ax, this.bx], [this.az, this.bz], this.half + this.verge);
  }
  near(x0, z0, x1, z1) {
    return reaches(this.ax, this.az, this.bx, this.bz, this.half + this.verge, x0, z0, x1, z1);
  }
  // how far from its middle line
  off(x, z) {
    const dx = this.bx - this.ax,
      dz = this.bz - this.az,
      t = Math.max(0, Math.min(1, ((x - this.ax) * dx + (z - this.az) * dz) / (dx * dx + dz * dz || 1)));
    return len(this.ax + dx * t - x, this.az + dz * t - z);
  }
}
numbers(Tri, ['ax', 'ay', 'az', 'bx', 'by', 'bz', 'cx', 'cy', 'cz']);
// A roof of thatch, or a ceiling: in the way of the camera, not of feet and shoulders
export class Lid extends Tri {
  top() {
    return NONE;
  }
  out() {
    return false;
  }
}
// Open water in the flat old area of Bangkok, where the land itself knows of none
export class Water extends Tri {
  constructor(ax, az, bx, bz, cx, cz, y) {
    super(ax, y, az, bx, y, bz, cx, y, cz, 'water');
    this.lies = this.wet = true;
  }
}
