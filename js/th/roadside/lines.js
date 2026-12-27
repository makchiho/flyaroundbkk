// Sums for the rules of the roadside: numbers that chance gives the same way to everybody, and a road as a line one can walk along.
// Runs in a worker and in Node.
export const LINK = 1,
  ONEWAY = 2,
  UNPAVED = 8,
  BRIDGE = 16,
  TUNNEL = 32,
  TRACK = 64,
  UNLIT = 128, // no lamps there: beyond the last houses
  WALKED = 256; // a lane without cars, of blocks, concrete or sand (js/traffic/isles.js)
export function hash(a, b = 0, c = 0) {
  let h =
    Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^
    Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35) ^
    Math.imul((c | 0) + 17, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
// a run of numbers of its own for each thing that is decided
export function dice(...k) {
  let s = Math.floor(hash(...k) * 4294967296) >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (a, b) => a + (b - a) * r();
  r.pick = (l) => l[Math.floor(r() * l.length)];
  r.is = (p) => r() < p;
  return r;
}
const sum = (s) => [...String(s || '')].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
export class Line {
  // l: { x, y (metres), w: width, c: class, f: flags, g: height of the road or null, name: [English, Thai, number] or null, left, right }
  constructor(l, i, ME = 0) {
    Object.assign(this, l);
    this.i = i;
    const n = l.x.length;
    this.d = new Float64Array(n);
    for (let k = 1; k < n; k++) this.d[k] = this.d[k - 1] + Math.hypot(l.x[k] - l.x[k - 1], l.y[k] - l.y[k - 1]);
    this.len = this.d[n - 1];
    this.lit = !(l.f & UNLIT);
    this.half = l.w / 2;
    this.ref = l.name?.[2] || '';
    this.seed = sum(l.name?.[0] || l.name?.[1] || this.ref) ^ Math.round(l.c * 7);
    this.joins = [];
    this.k = 0;
    // the side of its poles, by the same sum as the lamps of js/worker.js
    const first = ME + l.x[0] - ((l.x[1] - l.x[0]) / (this.d[1] || 1)) * Math.min(this.half * 0.7, 3);
    this.side = Math.sin(first * 0.71 + l.w) > 0 ? 1 : -1;
  }
  // place and direction at s metres, off metres to the left -> [x, y, angle]
  at(s, off = 0) {
    const { x, y, d } = this,
      n = x.length;
    let k = this.k;
    if (d[k] > s) k = 0;
    while (k < n - 2 && d[k + 1] < s) k++;
    this.k = k;
    const t = (s - d[k]) / (d[k + 1] - d[k] || 1),
      a = Math.atan2(y[k + 1] - y[k], x[k + 1] - x[k]);
    return [x[k] + (x[k + 1] - x[k]) * t - Math.sin(a) * off, y[k] + (y[k + 1] - y[k]) * t + Math.cos(a) * off, a];
  }
  value(list, s) {
    this.at(s);
    const k = this.k,
      t = (s - this.d[k]) / (this.d[k + 1] - this.d[k] || 1);
    return list[k] + (list[k + 1] - list[k]) * t;
  }
  // how much the road turns, radians a metre, positive to the left, over 24 m
  bend(s) {
    const q = this.at(Math.min(this.len, s + 12))[2] - this.at(Math.max(0, s - 12))[2];
    return Math.atan2(Math.sin(q), Math.cos(q)) / 24;
  }
  // beside the road: side 1 left, -1 right -> [x, y, angle of a thing that looks at the road, angle of the road]
  beside(s, side, off) {
    const [x, y, t] = this.at(s, side * off);
    return [x, y, side > 0 ? t : t + Math.PI, t];
  }
  // a piece of rail from s to e beside the line: its middle, its turn and how long it is, so that one joins the next in a bend
  piece(s, e, side, off) {
    const [ax, ay] = this.at(s, side * off),
      [bx, by] = this.at(e, side * off),
      t = Math.atan2(by - ay, bx - ax);
    return [(ax + bx) / 2, (ay + by) / 2, side > 0 ? t : t + Math.PI, Math.hypot(bx - ax, by - ay)];
  }
  clear(s, r) {
    return this.joins.every((j) => Math.abs(j.s - s) > r);
  }
  // is that place on its asphalt?
  on(x, y) {
    for (let k = 1; k < this.x.length; k++) {
      const ax = this.x[k - 1],
        ay = this.y[k - 1],
        dx = this.x[k] - ax,
        dy = this.y[k] - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < this.half) return true;
    }
    return false;
  }
  // how high the road lies at a point on it, as far as anybody knows
  high(x, y) {
    let best = 1e9,
      up = 0;
    for (let k = 1; k < this.x.length; k++) {
      const ax = this.x[k - 1],
        ay = this.y[k - 1],
        dx = this.x[k] - ax,
        dy = this.y[k] - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(ax + dx * t - x, ay + dy * t - y),
        of = (a) => (a ? a[k - 1] + (a[k] - a[k - 1]) * t : 0);
      if (d < best) ((best = d), (up = of(this.g) + of(this.h)));
    }
    return up;
  }
  // how wide the strip to the other carriageway is there, 0 where there is none
  gapAt(s) {
    return this.gap?.[Math.max(0, Math.min(this.gap.length - 1, Math.round((s - 4) / 8)))] || 0;
  }
}
// from the place of a thing turned by a: u along its front, v behind it
export const from = (x, y, a, u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
