// What is free ground in a cell: a plan of its roads and houses in square metres, and a list of what has been put there already.
const G = 8;
export class Ground {
  // half: half the side of the cell; cover: n x n kinds of land; shut(x, y): somebody else furnishes that place
  constructor(half, cover, shut) {
    this.half = half;
    this.N = Math.round(half * 2);
    this.plan = new Uint8Array(this.N * this.N); // 1 road, 2 house, 4 yard, 8 the edge of a road, a metre wide, 16 a trunk, 32 a bridge overhead, 64 pavement, 128 the yard of a school or a hospital
    this.cover = cover;
    this.n = cover ? Math.sqrt(cover.length) : 0;
    this.shut = shut;
    this.taken = new Map();
  }
  each(x0, y0, x1, y1, f) {
    const { half, N } = this;
    for (let j = Math.max(0, Math.floor(y0 + half)); j <= Math.min(N - 1, Math.ceil(y1 + half)); j++)
      for (let i = Math.max(0, Math.floor(x0 + half)); i <= Math.min(N - 1, Math.ceil(x1 + half)); i++)
        f(j * N + i, i + 0.5 - half, j + 0.5 - half);
  }
  road(ax, ay, bx, by, half) {
    const r = half + 1,
      l = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / l,
      uy = (by - ay) / l;
    this.each(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (k, x, y) => {
      const t = Math.max(0, Math.min(l, (x - ax) * ux + (y - ay) * uy));
      const q = (x - ax - ux * t) ** 2 + (y - ay - uy * t) ** 2;
      if (q < r * r) this.plan[k] |= q < half * half ? 1 : 8;
    });
  }
  // a bridge overhead: nothing tall below it, and in the country nothing at all
  deck(ax, ay, bx, by, r, bit = 32) {
    const l = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / l,
      uy = (by - ay) / l;
    this.each(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (k, x, y) => {
      const t = Math.max(0, Math.min(l, (x - ax) * ux + (y - ay) * uy));
      if ((x - ax - ux * t) ** 2 + (y - ay - uy * t) ** 2 < r * r) this.plan[k] |= bit;
    });
  }
  // the pavement beside a road: metres from its middle to the far edge
  pave(ax, ay, bx, by, r) {
    this.deck(ax, ay, bx, by, r, 64);
  }
  walk(x, y) {
    const i = Math.floor(x + this.half),
      j = Math.floor(y + this.half);
    return i >= 0 && j >= 0 && i < this.N && j < this.N && (this.plan[j * this.N + i] & 64) > 0;
  }
  below(x, y) {
    const i = Math.floor(x + this.half),
      j = Math.floor(y + this.half);
    return i >= 0 && j >= 0 && i < this.N && j < this.N && (this.plan[j * this.N + i] & 32) > 0;
  }
  // yard: as far out from its walls the ground is the house's own, up to the edge of a road
  house(x, y, L, W, a, yard = 0) {
    const c = Math.cos(a),
      s = Math.sin(a),
      r = Math.hypot(L, W) / 2 + 1 + yard;
    this.each(x - r, y - r, x + r, y + r, (k, px, py) => {
      const u = px - x,
        v = py - y;
      const out = Math.max(Math.abs(u * c + v * s) - L / 2, Math.abs(v * c - u * s) - W / 2);
      if (out < 0.4) this.plan[k] |= 2;
      else if (out < yard && !(this.plan[k] & 9)) this.plan[k] |= 4;
    });
  }
  // nothing within r metres of these walls either: steps, chairs, a board (the road keeps what belongs to it)
  apart(x, y, L, W, a, r) {
    const c = Math.cos(a),
      s = Math.sin(a),
      far = Math.hypot(L, W) / 2 + r;
    this.each(x - far, y - far, x + far, y + far, (k, px, py) => {
      const u = px - x,
        v = py - y;
      if (Math.max(Math.abs(u * c + v * s) - L / 2, Math.abs(v * c - u * s) - W / 2) < r && !(this.plan[k] & 9))
        this.plan[k] |= 2;
    });
  }
  wall(ax, ay, bx, by) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay));
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / (n || 1),
        y = ay + ((by - ay) * i) / (n || 1);
      this.each(x - 0.5, y - 0.5, x + 0.2, y + 0.2, (k) => (this.plan[k] |= 2));
    }
  }
  // The ground before a school, a hospital or an office of the authorities is theirs up to the street, but for the verge: behind their wall nobody
  // sells anything, nor before their gate. From the middle x, y of the wall along a; long: half the wall. As court() in js/th/houses/plot.js has it
  yard(x, y, a, long, school, streets) {
    const c = Math.cos(a),
      s = Math.sin(a),
      // metres to the kerb, as js/th/houses reckons them (paths do not count); 0: none, or another house stands in between
      far = (v) => {
        const px = x - s * v,
          py = y + c * v,
          d = streets.from(px, -py, c, -s)[0];
        if (!(d < 24)) return 0;
        for (let q = 1; q < d - 1.5; q++) if (this.look(px + c * q, py + s * q) & 2) return 0;
        return d;
      };
    let any = false;
    for (let v = -long; v <= long; v += 0.7) {
      const d = far(v),
        gate = Math.abs(v) < 3.4;
      if (d) any = true;
      // a school with nothing before a wall for 24 m may have its sports ground there
      const end = d ? d - (gate ? 0 : 2) : school && !any && long >= 10 && Math.abs(v) < 16 ? 24 : 0;
      for (let q = 0; q < end; q += 0.7) {
        const i = Math.floor(x + c * q - s * v + this.half),
          j = Math.floor(y + s * q + c * v + this.half);
        if (i >= 0 && j >= 0 && i < this.N && j < this.N) this.plan[j * this.N + i] |= 128;
      }
    }
  }
  // the trunk of a tree and what it wants round it
  tree(x, y) {
    this.each(x - 1.1, y - 1.1, x + 0.1, y + 0.1, (k) => (this.plan[k] |= 16));
  }
  trunk(x, y) {
    const i = Math.floor(x + this.half),
      j = Math.floor(y + this.half);
    return i >= 0 && j >= 0 && i < this.N && j < this.N && (this.plan[j * this.N + i] & 16) > 0;
  }
  // 0 nothing, 1 road, 2 house or the yard of a school, 4 yard, -1 outside the cell. In Bangkok's old tiles (no cover) the road of the next cell may
  // reach over the border, which this plan does not know: that strip counts as road
  look(x, y) {
    const i = Math.floor(x + this.half),
      j = Math.floor(y + this.half);
    if (i < 0 || j < 0 || i >= this.N || j >= this.N) return -1;
    const k = this.plan[j * this.N + i];
    return (k & 7) | (k > 127 ? 2 : 0) | (!this.cover && Math.min(i, j, this.N - 1 - i, this.N - 1 - j) < 7 ? 1 : 0);
  }
  land(x, y) {
    if (!this.n) return 6;
    const q = (v) => Math.max(0, Math.min(this.n - 1, Math.floor(((v + this.half) / this.N) * this.n)));
    return this.cover[q(y) * this.n + q(x)];
  }
  // among trees: forest, mangrove, orchards and plantations
  wood(x, y) {
    const k = this.land(x, y);
    return k === 1 || k > 10;
  }
  wet(x, y) {
    const k = this.land(x, y);
    return k === 9 || k === 11;
  }
  // nothing else within reach? Every thing keeps a circle of its own
  alone(x, y, r) {
    const q = Math.floor(x / G),
      p = Math.floor(y / G);
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const [a, b, c] of this.taken.get((q + i) * 4096 + p + j) || [])
          if ((a - x) ** 2 + (b - y) ** 2 < (r + c) ** 2) return false;
    return true;
  }
  take(x, y, r) {
    const n = Math.ceil(Math.max(0, r - 1) / G),
      q = Math.floor(x / G),
      p = Math.floor(y / G);
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const k = (q + i) * 4096 + p + j;
        this.taken.has(k) ? this.taken.get(k).push([x, y, r]) : this.taken.set(k, [[x, y, r]]);
      }
  }
  // does a house stand within d metres behind a thing whose front looks away from it? a: the plan angle of the thing's own x axis
  home(x, y, a, d) {
    const u = -Math.sin(a),
      v = Math.cos(a); // its back
    for (let t = 1.5; t <= d; t += 2.5)
      for (const w of [0, -4, 4]) if (this.look(x + u * t + v * w, y + v * t - u * w) & 2) return true;
    return false;
  }
  // room for something of radius r: no road, no house, nothing else
  free(x, y, r = 0.4) {
    if (this.look(x, y) !== 0 || this.trunk(x, y) || (this.cover && this.below(x, y))) return false;
    if (r > 0.6) for (const s of [-1, 1]) if (this.trunk(x + s * r * 0.8, y) || this.trunk(x, y + s * r * 0.8)) return false;
    for (let i = 0; i < 8; i++) if (this.look(x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r) > 0) return false;
    // nor may it reach over the edge of a place made by hand: often there is a wall
    if (this.shut)
      for (let i = 0; i < 8; i++) if (this.shut(x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r)) return false;
    return this.alone(x, y, r) && !this.shut?.(x, y);
  }
  // free() and taken at once
  claim(x, y, r, keep = r) {
    if (!this.free(x, y, r)) return false;
    this.take(x, y, keep);
    return true;
  }
  // a whole lot l long and w deep round x, y, turned by a: all of it empty, dry ground
  lot(x, y, a, l, w) {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let u = -l / 2; u <= l / 2 + 0.01; u += Math.min(2, l / 2))
      for (let v = -w / 2; v <= w / 2 + 0.01; v += Math.min(2, w / 2)) {
        const px = x + u * c - v * s,
          py = y + u * s + v * c;
        if (this.look(px, py) !== 0 || this.trunk(px, py) || this.below(px, py) || this.wet(px, py) || this.shut?.(px, py))
          return false;
      }
    return this.alone(x, y, Math.min(l, w) / 2);
  }
}
