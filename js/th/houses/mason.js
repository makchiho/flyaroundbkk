// Writes the walls, stairs, pots and pans of near houses into one buffer: 28 bytes a corner. Plain numbers only, so it runs in a worker.
//
// Everything is placed in the frame set by at(x, y, z, yaw): for a wall, x runs along it (to the right as seen from outside), y up from
// the floor and z out into the open. Colours are screen colours, 0xrrggbb or [r, g, b] in linear light.
//
// What a corner carries: position, normal, `sky` (how much of the sky reaches it, or, below 0, the strength of the lamps of the room it is
// in; above -0.16 they hang under an open roof and burn by night only), two texture coordinates (metres, mostly), colour, material, and four small numbers whose meaning depends on the material.

// The materials, as js/th/houses/shade.js draws them. Behind each: what its four numbers mean (0..255; seed is any number that picks a look).
export const M = {
  wall: 0, //     painted render, stained by rain: seed high, seed low, height of the wall in quarter metres, dirt
  plain: 1, //    paint or plastic: seed, shine
  wood: 2, //     boards along u: seed, width of a board in cm, age (how grey), painted
  tile: 3, //     small glazed tiles: seed, size in cm, how much they differ, joint
  shutter: 4, //  steel shutter: seed, rust, 0 rolling (ribs across) or 1 folding (upright leaves), open share
  sheet: 5, //    corrugated or box-ribbed steel, u across the ribs: seed, rust, distance of the ribs in cm
  rooftile: 6, // roof tiles, u along the eaves, v down the slope: seed, moss, 0 flat 1 rolled 2 small wooden or clay
  pane: 7, //     a window with a room behind it, u and v 0..1: seed high, seed low, tint, 1 frosted 2 louvred
  bars: 8, //     steel bars with nothing between: seed, distance in cm, cross bars every .. cm, pattern
  sign: 9, //     lettering from the sheet of wide signs, u and v 0..1: number, lit by night
  lamp: 10, //    something that glows by night: strength, 1 = by day too
  cloth: 11, //   canvas and washing, sun shining through: seed, stripes
  leaf: 12, //    leaves cut out of a sheet, u and v 0..1: seed, size, kind
  goods: 13, //   the sheet of goods, u and v in cells: column, row
  shop: 14, //    painted inside of a shop, u and v 0..1: number
  steel: 15, //   stainless steel: seed
  thatch: 16, //  palm leaf, grass or woven bamboo: seed, 0 thatch 1 woven
  brick: 17, //   seed, 0 red 1 grey blocks 2 breeze blocks with holes
  yard: 18, //    what lies on the ground: 0 concrete 1 earth 2 gravel 3 lawn 4 paving 5 polished floor
  water: 19,
  poster: 20, //  the sheet of posters, plates and calendars, u and v 0..1: number
  gilt: 21, //    gold leaf and glass mosaic: seed
  mesh: 22, //    chain link and mosquito net: size in mm
  flame: 23,
};
export const lin = (c) =>
  typeof c === 'number' ? [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2] : c;
const FINE = 0.13; // metres: nothing thinner shows in a wide shadow map, whose points are larger than that
const byte = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

export class Mason {
  constructor(corners = 4096) {
    this.n = this.i = 0;
    this.room(corners);
    this.st = [];
    this.at(0, 0, 0, 0);
    this.ink(0xffffff, 0);
    this.sky = 1;
    this.solids = []; // see box(), walls and floors for js/play/solid.js: [kind, x, z, half length, half width, yaw, bottom, top]
    this.keepers = []; // see keeper()
    this.bare = []; // see tread()
    this.lamps = []; // see lamp()
    this.rolls = []; // see roll()
    this.fine = []; // first and last index of what is thinner than FINE, one after the other: see done()
  }
  room(cap) {
    const g = (T, k, old) => {
      const a = new T(cap * k);
      if (old) a.set(old);
      return a;
    };
    this.cap = cap;
    this.p = g(Float32Array, 3, this.p);
    this.q = g(Int8Array, 4, this.q);
    this.u = g(Int16Array, 2, this.u);
    this.c = g(Uint8Array, 4, this.c);
    this.d = g(Uint8Array, 4, this.d);
    this.ix = g(Uint32Array, 2, this.ix);
  }
  // ---- where ----
  at(x, y, z, yaw = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.yaw = yaw;
    this.cs = Math.cos(yaw);
    this.sn = Math.sin(yaw);
    return this;
  }
  push() {
    this.st.push([this.x, this.y, this.z, this.yaw]);
    return this;
  }
  pop() {
    return this.at(...this.st.pop());
  }
  move(x, y, z) {
    return this.at(this.x + x * this.cs + z * this.sn, this.y + y, this.z - x * this.sn + z * this.cs, this.yaw);
  }
  turn(a) {
    return this.at(this.x, this.y, this.z, this.yaw + a);
  }
  // f(this) at a place of its own
  put(x, y, z, yaw, f) {
    this.push().move(x, y, z).turn(yaw);
    f(this);
    return this.pop();
  }
  world(x, z) {
    return [this.x + x * this.cs + z * this.sn, this.z - x * this.sn + z * this.cs];
  }
  // ---- with what ----
  ink(c, mat = M.plain, a = 0, b = 0, e = 0, f = 0) {
    const l = lin(c);
    this.r = byte(Math.max(l[0], 0) ** (1 / 2.2) * 255);
    this.g = byte(Math.max(l[1], 0) ** (1 / 2.2) * 255);
    this.b = byte(Math.max(l[2], 0) ** (1 / 2.2) * 255);
    this.m = mat;
    this.d0 = byte(a);
    this.d1 = byte(b);
    this.d2 = byte(e);
    this.d3 = byte(f);
    return this;
  }
  // ---- one corner, x y z in the frame, normal in the frame ----
  v(x, y, z, nx, ny, nz, u, w) {
    if (this.n >= this.cap) this.room(this.cap * 2);
    const n = this.n++,
      { cs, sn } = this,
      a = n * 3,
      b = n * 4,
      l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    this.p[a] = this.x + x * cs + z * sn;
    this.p[a + 1] = this.y + y;
    this.p[a + 2] = this.z - x * sn + z * cs;
    this.q[b] = (nx * cs + nz * sn) * l;
    this.q[b + 1] = ny * l;
    this.q[b + 2] = (nz * cs - nx * sn) * l;
    this.q[b + 3] = this.sky * 127;
    this.u[n * 2] = Math.max(-32768, Math.min(32767, Math.round(u * 256)));
    this.u[n * 2 + 1] = Math.max(-32768, Math.min(32767, Math.round(w * 256)));
    this.c[b] = this.r;
    this.c[b + 1] = this.g;
    this.c[b + 2] = this.b;
    this.c[b + 3] = this.m;
    this.d[b] = this.d0;
    this.d[b + 1] = this.d1;
    this.d[b + 2] = this.d2;
    this.d[b + 3] = this.d3;
    return n;
  }
  // everything since index i is a thing so and so thick
  thin(i, size) {
    if (size > FINE) return this;
    const { fine } = this;
    if (fine.at(-1) === i) fine[fine.length - 1] = this.i;
    else fine.push(i, this.i);
    return this;
  }
  tri(a, b, c) {
    if (this.i + 3 > this.ix.length) this.room(this.cap * 2);
    this.ix[this.i++] = a;
    this.ix[this.i++] = b;
    this.ix[this.i++] = c;
  }
  // four corners [x, y, z], counter-clockwise as seen from the front; U: [u0, v0, u1, v1] runs from the first to the third
  quad(a, b, c, d, U, two = false) {
    const ex = c[0] - a[0],
      ey = c[1] - a[1],
      ez = c[2] - a[2],
      fx = d[0] - b[0],
      fy = d[1] - b[1],
      fz = d[2] - b[2],
      nx = ey * fz - ez * fy,
      ny = ez * fx - ex * fz,
      nz = ex * fy - ey * fx;
    let T = U;
    if (!T) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
      T = [0, 0, l, h];
    }
    const i = this.v(...a, nx, ny, nz, T[0], T[1]);
    this.v(...b, nx, ny, nz, T[2], T[1]);
    this.v(...c, nx, ny, nz, T[2], T[3]);
    this.v(...d, nx, ny, nz, T[0], T[3]);
    this.tri(i, i + 1, i + 2);
    this.tri(i, i + 2, i + 3);
    if (two) this.quad(b, a, d, c, [T[2], T[1], T[0], T[3]]);
    return this;
  }
  // cloth that hangs from its upper edge (c, d): the lower corners are free to swing, k of 255
  hung(a, b, c, d, k = 255) {
    const n = this.n;
    this.quad(a, b, c, d, null, true);
    for (const i of [0, 1, 4, 5]) this.d[(n + i) * 4 + 3] = k;
    return this;
  }
  // everything f draws turns round the origin of this frame, no wider than 1.2 m (plain material)
  spun(f) {
    const n = this.n;
    f(this);
    for (let i = n; i < this.n; i++) {
      this.d[i * 4 + 2] = Math.max(1, Math.min(255, 128 + Math.round((this.p[i * 3] - this.x) * 100)));
      this.d[i * 4 + 3] = Math.max(1, Math.min(255, 128 + Math.round((this.p[i * 3 + 2] - this.z) * 100)));
    }
    return this;
  }
  // three corners, each with its own [u, v] if given
  face(a, b, c, U) {
    const ex = b[0] - a[0],
      ey = b[1] - a[1],
      ez = b[2] - a[2],
      fx = c[0] - a[0],
      fy = c[1] - a[1],
      fz = c[2] - a[2],
      nx = ey * fz - ez * fy,
      ny = ez * fx - ex * fz,
      nz = ex * fy - ey * fx,
      w = U || [
        [a[0], a[1]],
        [b[0], b[1]],
        [c[0], c[1]],
      ];
    const i = this.v(...a, nx, ny, nz, ...w[0]);
    this.v(...b, nx, ny, nz, ...w[1]);
    this.v(...c, nx, ny, nz, ...w[2]);
    this.tri(i, i + 1, i + 2);
    return this;
  }
  // ---- pieces ----
  // upright rectangle facing out (+z). Its texture is in metres along and up the wall, or 0..1 with one = true
  wall(x0, x1, y0, y1, z = 0, one = false) {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return this;
    const i = this.v(x0, y0, z, 0, 0, 1, one ? 0 : x0, one ? 0 : y0);
    this.v(x1, y0, z, 0, 0, 1, one ? 1 : x1, one ? 0 : y0);
    this.v(x1, y1, z, 0, 0, 1, one ? 1 : x1, one ? 1 : y1);
    this.v(x0, y1, z, 0, 0, 1, one ? 0 : x0, one ? 1 : y1);
    this.tri(i, i + 1, i + 2);
    this.tri(i, i + 2, i + 3);
    return this;
  }
  // the same facing in (-z)
  back(x0, x1, y0, y1, z = 0, one = false) {
    return this.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], one ? [0, 0, 1, 1] : [x1, y0, x0, y1]);
  }
  // upright rectangle across the wall, at x, from z0 to z1; side 1 faces +x, -1 faces -x
  side(x, z0, z1, y0, y1, side = 1) {
    if (Math.abs(z1 - z0) < 1e-3 || y1 - y0 < 1e-3) return this;
    return side > 0
      ? this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], [z1, y0, z0, y1])
      : this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [z0, y0, z1, y1]);
  }
  // level rectangle, facing up or down
  top(x0, x1, z0, z1, y) {
    return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0, z1, x1, z0]);
  }
  under(x0, x1, z0, z1, y) {
    return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, z0, x1, z1]);
  }
  // a block from corner to corner. leave: letters of the faces that nobody sees: l r (-x, +x), d u (below, above), b f (-z, +z)
  box(x0, x1, y0, y1, z0, z1, leave = 'd') {
    const s = this.n,
      from = this.i;
    if (!leave.includes('f')) this.wall(x0, x1, y0, y1, z1);
    if (!leave.includes('b')) this.back(x0, x1, y0, y1, z0);
    if (!leave.includes('r')) this.side(x1, z0, z1, y0, y1, 1);
    if (!leave.includes('l')) this.side(x0, z0, z1, y0, y1, -1);
    if (!leave.includes('u')) this.top(x0, x1, z0, z1, y1);
    if (!leave.includes('d')) this.under(x0, x1, z0, z1, y0);
    // the grain of a post runs up it
    if (this.m === M.wood && x1 - x0 < 0.3 && z1 - z0 < 0.3 && y1 - y0 > 1.6 * Math.max(x1 - x0, z1 - z0)) this.along(s);
    const [a, b, c] = [x1 - x0, y1 - y0, z1 - z0];
    return this.thin(from, a + b + c - Math.max(a, b, c) - Math.min(a, b, c));
  }
  // turns the texture of all corners from s on by a quarter
  along(s) {
    for (let i = s * 2; i < this.n * 2; i += 2) [this.u[i], this.u[i + 1]] = [this.u[i + 1], this.u[i]];
    return this;
  }
  // the same by its middle and size, standing on y
  block(x, y, z, l, h, w, leave = 'd') {
    return this.box(x - l / 2, x + l / 2, y, y + h, z - w / 2, z + w / 2, leave);
  }
  // round bar from a to b
  rod(a, b, r, seg = 5, r2 = r) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const l = Math.hypot(dx, dy, dz) || 1e-6;
    dx /= l;
    dy /= l;
    dz /= l;
    let ex = dy,
      ey = -dx,
      ez = 0;
    if (Math.abs(dy) < 0.9) [ex, ey, ez] = [dz, 0, -dx];
    const e = Math.hypot(ex, ey, ez) || 1;
    ex /= e;
    ey /= e;
    ez /= e;
    const fx = dy * ez - dz * ey,
      fy = dz * ex - dx * ez,
      fz = dx * ey - dy * ex,
      s = this.n,
      from = this.i;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2,
        c = Math.cos(t),
        q = Math.sin(t),
        nx = ex * c + fx * q,
        ny = ey * c + fy * q,
        nz = ez * c + fz * q,
        w = t * r;
      this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, w, 0);
      this.v(b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz, w, l);
      if (i) {
        const k = s + i * 2;
        this.tri(k - 2, k, k + 1);
        this.tri(k - 2, k + 1, k - 1);
      }
    }
    if (this.m === M.wood) this.along(s);
    return this.thin(from, 2 * Math.max(r, r2));
  }
  // a bent bar through several points
  pipe(pts, r, seg = 5) {
    for (let i = 1; i < pts.length; i++) this.rod(pts[i - 1], pts[i], r, seg);
    return this;
  }
  // turned on a lathe: prof = [[radius, height], ...] from below; round normals, sharp: true keeps the edges
  lathe(prof, seg = 10, x = 0, y = 0, z = 0, sharp = false) {
    // which way the outline faces between two of its points; at a gentle bend both sides share the middle, so that it looks round
    const way = [],
      from = this.i;
    for (let k = 1; k < prof.length; k++) {
      const e = prof[k][1] - prof[k - 1][1],
        f = prof[k - 1][0] - prof[k][0],
        l = Math.hypot(e, f) || 1;
      way.push([e / l, f / l]);
    }
    const soft = (a, b) => (!sharp && b && a[0] * b[0] + a[1] * b[1] > 0.55 ? [a[0] + b[0], a[1] + b[1]] : a);
    for (let k = 1; k < prof.length; k++) {
      const [r0, h0] = prof[k - 1],
        [r1, h1] = prof[k],
        e = h1 - h0,
        f = r0 - r1,
        [e0, f0] = soft(way[k - 1], way[k - 2]),
        [e1, f1] = soft(way[k - 1], way[k]),
        s = this.n;
      if (Math.abs(e) + Math.abs(f) < 1e-5) continue;
      for (let i = 0; i <= seg; i++) {
        const t = ((i + (sharp ? 0.5 : 0)) / seg) * Math.PI * 2,
          c = Math.cos(t),
          q = -Math.sin(t);
        this.v(x + c * r0, y + h0, z + q * r0, c * e0, f0, q * e0, t * Math.max(r0, r1), h0);
        this.v(x + c * r1, y + h1, z + q * r1, c * e1, f1, q * e1, t * Math.max(r0, r1), h1);
        if (i) {
          const o = s + i * 2;
          // where it ends in a point one of the two is nothing
          if (r0 > 0.002) this.tri(o - 2, o, o + 1);
          if (r1 > 0.002) this.tri(o - 2, o + 1, o - 1);
        }
      }
    }
    return this.thin(from, 2 * Math.max(...prof.map((q) => q[0])));
  }
  // a wall from x0 to x1, y0 to y1 at z, with openings [x0, x1, y0, y1], and the reveals of the openings, `deep` metres inwards
  pierced(x0, x1, y0, y1, z, holes, deep = 0, reveal = null) {
    const H = holes.filter((h) => h[1] > x0 && h[0] < x1 && h[3] > y0 && h[2] < y1),
      // cut into upright strips or into level ones, whichever makes fewer pieces; o: 0 along x, 2 along y
      strips = (o, a0, a1, b0, b1) => {
        const X = [...new Set([a0, a1, ...H.flatMap((h) => [Math.max(h[o], a0), Math.min(h[o + 1], a1)])])].sort((a, b) => a - b),
          out = [];
        for (let i = 1; i < X.length; i++) {
          const m = (X[i - 1] + X[i]) / 2;
          let b = b0;
          const add = (to) => to - b > 1e-3 && out.push([X[i - 1], X[i], b, to]);
          for (const h of H.filter((h) => h[o] < m && h[o + 1] > m).sort((p, q) => p[2 - o] - q[2 - o])) {
            add(Math.min(h[2 - o], b1));
            b = Math.max(b, h[3 - o]);
          }
          add(b1);
        }
        return out;
      },
      up = strips(0, x0, x1, y0, y1),
      level = H.length ? strips(2, y0, y1, x0, x1) : up;
    if (up.length <= level.length) for (const [a, b, c, d] of up) this.wall(a, b, c, d, z);
    else for (const [c, d, a, b] of level) this.wall(a, b, c, d, z);
    return deep > 0 ? this.reveals(H, y0, z, deep, reveal) : this;
  }
  // the thickness of a wall round its openings H; y0: where the wall begins
  reveals(H, y0, z, deep, reveal = null) {
    const was = [this.r, this.g, this.b, this.m, this.d0, this.d1, this.d2, this.d3],
      sky = this.sky;
    if (reveal) this.ink(...reveal);
    this.sky = sky * 0.8;
    for (const h of H) {
      this.side(h[0], z - deep, z, h[2], h[3], 1);
      this.side(h[1], z - deep, z, h[2], h[3], -1);
      this.under(h[0], h[1], z - deep, z, h[3]);
      if (h[2] > y0 + 0.02 || (y0 > 0.5 && h[2] > y0 - 0.01)) this.top(h[0], h[1], z - deep, z, h[2]);
    }
    this.sky = sky;
    [this.r, this.g, this.b, this.m, this.d0, this.d1, this.d2, this.d3] = was;
    return this;
  }
  // ---- what one bumps into: a block of the frame, or a floor to stand on (kind 1) ----
  solid(x0, x1, z0, z1, y0, y1, kind = 0) {
    const [x, z] = this.world((x0 + x1) / 2, (z0 + z1) / 2);
    this.solids.push(kind, x, z, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, this.yaw, this.y + y0, this.y + y1);
    return this;
  }
  // where somebody stands who looks out (+z)
  keeper(x, z) {
    this.keepers.push(...this.world(x, z), this.y, this.yaw);
    return this;
  }
  // a shutter in front of x, z, u to each side, from its lower end y0 up to y1, in the ink of the moment: ROLL numbers for roll.js.
  // kind: 0 it rolls, 1 leaves of steel that fold to the sides, 2 boards that do
  roll(x, z, u, y0, y1, kind = 0) {
    this.rolls.push(...this.world(x, z), this.y, this.yaw, u, y0, y1, this.r, this.g, this.b, this.d0, this.d1, kind);
    return this;
  }
  // a lamp y above the origin that lights the ground under x, z: a pool of js/th/roadside/glow.js, five numbers as there
  lamp(x, y, z, strength) {
    const [X, Z] = this.world(x, z);
    this.lamps.push(X, this.y + y, Z, strength, this.y + this.ground(x, z));
    return this;
  }
  // how high the ground lies at x, z of the frame, above its origin; or, where nobody has told, or: what the caller thinks
  ground(x, z, or = 0) {
    return this.land ? this.land(...this.world(x, z)) - this.y : or;
  }
  // as put(), but on the ground there: nothing where that lies further down than one would step from the door
  place(x, z, yaw, f, deep = 1.2) {
    const y = this.ground(x, z);
    return y < -deep ? this : this.put(x, y, z, yaw, f);
  }
  // where no grass grows: the four corners of a block of the frame, x and z in turn
  tread(x0, x1, z0, z1) {
    for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) this.bare.push(...this.world(x, z)); // prettier-ignore
    return this;
  }
  // buffers cut to size, positions moved so that ox, oy, oz is 0
  done(ox = 0, oy = 0, oz = 0) {
    const n = this.n,
      p = this.p.slice(0, n * 3);
    for (let i = 0; i < p.length; i += 3) {
      p[i] -= ox;
      p[i + 1] -= oy;
      p[i + 2] -= oz;
    }
    // what casts a shadow that shows from further away comes first, `bulk` of the indices: neither thin things nor what stands in a room
    const { ix, fine } = this,
      i = n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i),
      rest = [];
    let bulk = 0;
    for (let t = 0, k = 0; t < this.i; t += 3) {
      while (fine[k + 1] <= t) k += 2;
      if (t >= fine[k] || this.q[ix[t] * 4 + 3] < 0) rest.push(t);
      else ((i[bulk++] = ix[t]), (i[bulk++] = ix[t + 1]), (i[bulk++] = ix[t + 2]));
    }
    let at = bulk;
    for (const t of rest) ((i[at++] = ix[t]), (i[at++] = ix[t + 1]), (i[at++] = ix[t + 2]));
    return {
      bulk,
      p,
      q: this.q.slice(0, n * 4),
      u: this.u.slice(0, n * 2),
      c: this.c.slice(0, n * 4),
      d: this.d.slice(0, n * 4),
      i,
      solids: Float32Array.from(this.solids),
      keepers: this.keepers,
      bare: this.bare,
      lamps: this.lamps,
      rolls: this.rolls,
    };
  }
}
