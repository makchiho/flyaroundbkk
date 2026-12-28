// Which houses stand in a square of 50 m, and what is known about each of them: the numbers of a cell (js/worker.js, typed by rules.js)
// turned into the objects that the builders of the near houses read (see the head of parts.js). Plain numbers only: it runs in a worker.
import { christen } from './names.js';
import { DINE, S1, S2, isPublic, form, read, readPoly, REAR, rings, seedOf, Streets, Plan } from './rules.js';
export const NEAR_KINDS = new Set([0, 1, 2, 5, 7, 8]); // the rest stays with the shaders
const FAR = 9; // how far we look for the next house
const lin = (v) => v ** 2.2;
// the colour of a roof from the air, as the shaders unpack it
const colour = (q) => [lin(Math.floor(q / 2048) / 31), lin((Math.floor(q / 32) % 64) / 63), lin((q % 32) / 31)];

// The map now and then draws a house twice: a small one that stands whole within a larger and higher one, or a hand's breadth through its front.
// -> (i) => is the box at a[i] such a one?
function swallowed(a, b, S) {
  const at = new Map(), // the large ones by squares of 50 m
    box = (i) => {
      const an = (b[i] / 65535) * 3.14159265;
      return {
        i,
        x: (a[i] / 65535 - 0.5) * S,
        z: (0.5 - a[i + 1] / 65535) * S,
        c: Math.cos(an),
        n: Math.sin(an),
        L: a[i + 2] / 100,
        W: a[i + 3] / 100,
        H: b[i + 1],
      };
    },
    key = (i, j) => i * 4099 + j;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 2] * a[i + 3] < 150 * 2500 || !SHELLS.has(b[i + 3] & 15)) continue;
    const o = box(i),
      r = Math.hypot(o.L, o.W);
    for (let p = Math.floor((o.x - r) / 50); p <= (o.x + r) / 50; p++)
      for (let q = Math.floor((o.z - r) / 50); q <= (o.z + r) / 50; q++)
        (at.get(key(p, q)) || at.set(key(p, q), []).get(key(p, q))).push(o);
  }
  return (i) => {
    const o = box(i);
    return (at.get(key(Math.floor(o.x / 50), Math.floor(o.z / 50))) || []).some((h) => {
      if (h.H < o.H || h.L * h.W < o.L * o.W * 1.5) return false;
      const x = o.x - h.x,
        z = o.z - h.z,
        // the turn between the two
        c = Math.abs(o.c * h.c + o.n * h.n),
        n = Math.abs(o.n * h.c - o.c * h.n);
      return (
        Math.abs(x * h.c - z * h.n) + o.L * c + o.W * n < h.L + 0.6 && Math.abs(x * h.n + z * h.c) + o.L * n + o.W * c < h.W + 0.6
      );
    });
  };
}
const SHELLS = new Set([0, 2, 6]);
export class Survey {
  // D: { a, b, ag, poly: { p, n, a, ag, i }, roads: [{ x, y, w, c, h }] }; S: side of the cell; town(x, z): in Bangkok's old town?
  // dozen: which names its guest houses take
  constructor(D, S, town = () => false, dozen = 0) {
    this.town = town;
    this.dozen = dozen;
    this.D = D;
    this.S = S;
    this.at = new Map(); // square: [boxes, outlines]
    this.roads = new Streets(D.roads || []);
    this.plan = new Plan(S);
    const list = (q) => this.at.get(q) || this.at.set(q, [[], []]).get(q);
    const { a, b, poly } = D;
    let id = 0;
    const within = a && swallowed(a, b, S);
    if (a)
      for (let i = 0; i < a.length; i += 4) {
        const { k } = read(b[i + 3]);
        if (k > 8) continue;
        if (within(i)) {
          this.lost = (this.lost || 0) + 1;
          continue;
        }
        const an = (b[i] / 65535) * 3.14159265,
          x = (a[i] / 65535 - 0.5) * S,
          z = (0.5 - a[i + 1] / 65535) * S;
        if (k !== 8) this.plan.box(x, z, Math.cos(an), Math.sin(an), a[i + 2] / 100, a[i + 3] / 100, 1 + (id++ % 255));
        // the square as the shader works it out, or a house on the line would be drawn twice or not at all
        if (NEAR_KINDS.has(k)) list(Math.floor((a[i] * 25) / 65536) + 25 * Math.floor((a[i + 1] * 25) / 65536))[0].push(i);
      }
    if (poly) {
      const tris = new Map(),
        starts = [];
      for (const o of rings(poly)) {
        const { k } = readPoly(poly.a[o.ring[0] * 5 + 3]);
        for (const [x, z, nx, nz, l] of o.walls) this.plan.box(x - nx * 0.7, z - nz * 0.7, nz, nx, l / 2, 0.7, 1 + (id % 255));
        id++;
        if (!NEAR_KINDS.has(k)) continue;
        starts.push(o.ring[1]);
        tris.set(o.ring[1], []);
        list(Math.floor(poly.ag[o.ring[0] * 2 + 1] / 64))[1].push({ ...o, k, tris: tris.get(o.ring[1]) });
      }
      // the triangles of the roofs, each to the outline whose corners it uses
      for (let t = 0; t < poly.i.length; t += 3) {
        const v = poly.i[t];
        if (poly.n[v * 3 + 1] < 0.5) continue;
        let lo = 0,
          hi = starts.length - 1;
        while (lo < hi) {
          const m = (lo + hi + 1) >> 1;
          starts[m] <= v ? (lo = m) : (hi = m - 1);
        }
        const to = tris.get(starts[lo]);
        if (to) for (let j = 0; j < 3; j++) to.push(poly.p[poly.i[t + j] * 3], poly.p[poly.i[t + j] * 3 + 2]);
      }
    }
  }
  // the names of all guest houses and beach bars of the cell, by where they stand
  names() {
    if (this.called) return this.called;
    const { a, b, poly } = this.D,
      all = [],
      bars = [],
      put = (x, z, s, all) => all.push({ x, z, s, street: Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => this.roads.from(x, z, u, v)[0])) }); // prettier-ignore
    for (const [boxes, polys] of this.at.values()) {
      for (const i of boxes) {
        const { k, st } = read(b[i + 3]);
        if ((k === 2 && st === S2.HOTEL) || (k === 1 && st === S1.BAR))
          put(
            (a[i] / 65535 - 0.5) * this.S,
            (0.5 - a[i + 1] / 65535) * this.S,
            seedOf(a[i], a[i + 1], b[i]),
            k === 1 ? bars : all,
          );
      }
      for (const o of polys) {
        const { k, st, s } = readPoly(poly.a[o.ring[0] * 5 + 3]);
        if (k === 2 && st === S2.HOTEL) put(o.x, o.z, s, all);
      }
    }
    this.called = new Map();
    this.bars = new Set(bars.map((h) => h.x + '_' + h.z));
    for (const [L, alone] of [[all], [bars, 0]]) {
      L.sort((p, q) => p.x - q.x || p.z - q.z);
      const n = christen(L, this.dozen, alone);
      L.forEach((h, i) => this.called.set(h.x + '_' + h.z, n[i]));
    }
    return this.called;
  }
  wall(x, z, nx, nz, l, face, front) {
    const [kerb, cls] = front ? this.roads.from(x, z, nx, nz) : [99, 9];
    // look out from the middle and from both ends
    let free = FAR;
    for (const t of [-0.35, 0, 0.35]) free = Math.min(free, this.plan.free(x + nz * l * t, z - nx * l * t, nx, nz, FAR));
    return {
      x,
      z,
      nx,
      nz,
      l,
      yaw: Math.atan2(nx, nz),
      face,
      front,
      kerb,
      cls,
      free,
      street: front ? kerb : this.roads.from(x, z, nx, nz)[0],
    };
  }
  // the ground before a school or an office: metres from each bay of its main wall to the street, 0 where another house stands in between or no
  // street runs by; and for a school the place of its sports ground, beside a wall with room before it
  court(h, w) {
    const n = Math.max(1, Math.floor(w.l / 4 + 0.5)),
      out = (w, t, far) => {
        const x = w.x + w.nz * t,
          z = w.z - w.nx * t;
        return [this.roads.from(x, z, w.nx, w.nz)[0], this.plan.free(x, z, w.nx, w.nz, far)];
      };
    const edge = Array.from({ length: n }, (_, i) => {
      const [kerb, free] = w.front ? out(w, ((i + 0.5) / n - 0.5) * w.l, 26) : [99, 0];
      return kerb < 24 && free > kerb - 1.5 ? kerb : 0;
    });
    let pitch = null;
    if (h.st === S2.SCHOOL)
      for (const q of h.walls) {
        if (q.l < 20) continue;
        const [X, D] = [15, 24]; // half its length along the wall and how far it reaches
        let clear = true;
        for (let t = -X; t <= X && clear; t += 3) {
          const [kerb, free] = out(q, t, D);
          clear = kerb > D && free >= D;
        }
        if (clear) {
          pitch = q;
          break;
        }
      }
    return { edge, pitch };
  }
  houses(q) {
    const [boxes, polys] = this.at.get(q) || [[], []],
      { S } = this,
      { a, b, ag, poly } = this.D,
      out = [];
    for (const i of boxes) {
      const { k, st, fronts, region } = read(b[i + 3]),
        x = (a[i] / 65535 - 0.5) * S,
        z = (0.5 - a[i + 1] / 65535) * S,
        yaw = (b[i] / 65535) * 3.14159265,
        c = Math.cos(yaw),
        n = Math.sin(yaw),
        L = a[i + 2] / 50,
        W = a[i + 3] / 50,
        s = seedOf(a[i], a[i + 1], b[i]),
        f = form(k, st, s, L, W, b[i + 1] / 20);
      const walls = [[c, -n, L, W], [-c, n, L, W], [n, c, W, L], [-n, -c, W, L]].map(([nx, nz, d, l], face) => this.wall(x + (nx * d) / 2, z + (nz * d) / 2, nx, nz, l, face, fronts < 0 || !!((fronts >> face) & 1))); // prettier-ignore
      for (const w of walls) w.rear = !w.front && (walls[w.face ^ 1].front || w.l > REAR);
      out.push({ id: i, k, st, s, reg: region, H: f.H, f, x, y: ag ? ag[i / 2] : 0, z, yaw, L, W, drop: ag ? ag[i / 2 + 1] : 0, rc: colour(b[i + 2]), walls }); // prettier-ignore
    }
    for (const o of polys) {
      const v = o.ring[0],
        A = poly.a,
        { k, st, region, s } = readPoly(A[v * 5 + 3]),
        H = A[v * 5 + 4],
        walls = o.walls.map(([x, z, nx, nz], i) => this.wall(x, z, nx, nz, A[(v + i * 4) * 5 + 1], 0, !!readPoly(A[(v + i * 4) * 5 + 3]).front)); // prettier-ignore
      for (const w of walls) w.rear = !w.front && w.l > REAR;
      out.push({ id: -1 - v, k, st, s, reg: region, H, f: { hr: 0, rl: 0.5, ov: 0, par: 0, wt: H, H, foot: 0 }, x: o.x, y: poly.ag ? poly.ag[v * 2] : 0, z: o.z, yaw: 0, L: o.L, W: o.W, drop: poly.ag ? poly.ag[v * 2 + 1] % 64 : 0, rc: colour(A[v * 5 + 2]), walls, tris: o.tris }); // prettier-ignore
    }
    const { dine = [] } = this.D;
    for (const h of out) {
      h.town = this.town(h.x, h.z);
      if ((h.k === 2 && h.st === S2.HOTEL) || (h.k === 1 && h.st === S1.BAR)) h.name = this.names().get(h.x + '_' + h.z) ?? -1;
      if (h.name !== undefined) for (let i = 0; i < dine.length; i += DINE) if (dine[i] === h.id) h.dine = h.walls[dine[i + 1]];
      // the wall one comes in by: a front, the nearest to its street; without one the wall with the most room before it
      // how near the street comes to any part of a wall, for all that stands out from it
      const edge = (w) => (w.edge = Math.min(...[-0.45, 0, 0.45].map((t) => this.roads.from(w.x + w.nz * w.l * t, w.z - w.nx * w.l * t, w.nx, w.nz)[0]))), // prettier-ignore
        posts = h.k === 1 && h.f.foot > 0.6;
      if (posts) h.walls.forEach(edge);
      const w = h.walls.filter((w) => w.l > 2.2),
        by = (g) => w.reduce((m, q) => (!m || g(q) > g(m) ? q : m), null);
      h.main =
        by(
          (q) =>
            (q.front ? 100 - Math.min(q.kerb, 60) : q.free) -
            // where the street runs right under a house on posts its stair goes up on the far side, not out into the traffic
            (posts && q.edge < 0.8 ? 200 : 0) +
            (q.front && h.k !== 1 ? Math.min(q.l, 60) * 0.25 : Math.min(q.l, 20) * 0.02),
        ) || h.walls[0];
      edge(h.main);
      if (h.k === 2 && h.reg > 0 && isPublic(h.st)) h.court = this.court(h, h.main);
      // the garden before a guest house ends where the street comes nearest, which may be at a corner of the house
      if ((h.k === 2 && h.st === S2.HOTEL) || (h.k === 1 && (h.st === S1.BUNGALOW || h.st === S1.HUT))) {
        const { x, z, nx, nz, l } = h.main;
        h.garden = Math.min(
          ...[-0.55, -0.3, 0, 0.3, 0.55].map((t) => this.roads.from(x + nz * l * t, z - nx * l * t, nx, nz)[0]),
        );
      }
    }
    return out;
  }
}
