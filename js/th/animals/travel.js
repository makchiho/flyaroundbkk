// The way of one macaque from a place where it sits to another while somebody watches: over ground and steps, up on low things with a leap, and
// at either end straight up or down a wall. Looked for in small pieces, so that no frame waits for it. Pure logic, the world comes in through w.
//   const r = new Route(w, a, b)     a, b: [x, y, z] of the scene, y the exact height of the seat
//   r.search(200)                    looks at so many places; true once it is over: r.path, or null when there is no way
// path: [[x, y, z, how], ...], how: 'walk' | 'leap' | 'climb', the way it comes to that point
import { hypot } from './sum.js';
const { abs, min, max, round, ceil } = Math;
const CELL = 0.6,
  LEAP = 1.15, // it gets on what is no higher with one leap
  WALL = 9, // and climbs walls so high
  EAGER = 1.7, // how much it prefers what brings it nearer: a good way soon, not the best one late
  MOST = 5200; // places looked at before it gives up
const KEEP = 0.32, // so far from walls it walks
  REACH = 0.55, // so near a wall has to be for climbing
  SPRING = 2.6, // so high it leaps from the ground, and so deep it lets itself drop
  EAVE = 1.1; // and so much of the height may be without one: it pulls itself up
class Heap {
  constructor() {
    this.a = [];
  }
  push(k, v) {
    const { a } = this;
    let i = a.length;
    a.push([k, v]);
    while (i) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const { a } = this,
      top = a[0],
      last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++;
        if (a[i][0] <= a[c][0]) break;
        [a[i], a[c]] = [a[c], a[i]];
        i = c;
      }
    }
    return top?.[1];
  }
}
const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // prettier-ignore
export class Route {
  constructor(w, a, b) {
    this.w = w;
    this.path = null;
    this.over = false;
    this.n = 0;
    // the firm ground under either seat
    this.a = a;
    this.b = b;
    const A = (this.A = [a[0], w.ground(a[0], a[2], a[1] + 0.35), a[2]]),
      B = (this.B = [b[0], w.ground(b[0], b[2], b[1] + 0.35), b[2]]);
    if (a[1] - A[1] > LEAP || b[1] - B[1] > LEAP) return void (this.over = true);
    this.open = new Heap();
    this.seen = new Map();
    this.box = [min(A[0], B[0]) - 14, max(A[0], B[0]) + 14, min(A[2], B[2]) - 14, max(A[2], B[2]) + 14];
    this.add(null, 0, 0, A[0], A[1], A[2], 0, null);
  }
  add(from, i, j, x, y, z, c, by) {
    const k = `${i},${j},${round(y)}`,
      o = this.seen.get(k);
    if (o && (o.done || o.c <= c)) return;
    const e = { i, j, x, y, z, c, from, by },
      { B } = this;
    this.seen.set(k, e);
    this.open.push(c + EAGER * (hypot(x - B[0], z - B[2]) + 1.2 * abs(y - B[1])), e);
  }
  search(most) {
    if (this.over) return true;
    const { w, open, B, box } = this;
    for (let q = 0; q < most; q++) {
      const s = open.pop();
      if (!s || ++this.n > MOST) return (this.over = true);
      if (s.done) continue;
      s.done = true;
      if (hypot(s.x - B[0], s.z - B[2]) < CELL * 1.5 && abs(s.y - B[1]) < LEAP && this.goes(s.x, s.y, s.z, ...B))
        return this.end(s);
      for (const [i, j] of around) {
        const x = s.x + i * CELL,
          z = s.z + j * CELL;
        if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue;
        const y = w.ground(x, z, s.y + LEAP),
          step = CELL * hypot(i, j);
        this.step(s, i, j, x, y, z, step);
        // what is higher than a leap there
        if (i && j) continue;
        const top = w.ground(x, z, s.y + WALL);
        if (top > s.y + LEAP) this.step(s, i, j, x, top, z, step);
      }
    }
    return false;
  }
  // on the ground it keeps away from walls; up on roofs and ledges a lip does not matter
  room(x, y, z) {
    const { w } = this;
    return w.room(x, y, z, KEEP) || (y - w.bare(x, z) > 0.8 && w.room(x, y + 0.4, z, 0.1));
  }
  step(s, i, j, x, y, z, step) {
    const { w } = this,
      dy = y - s.y,
      wall = dy > LEAP || dy < -1.6;
    // known already, and by a way no longer than this one can be
    const o = this.seen.get(`${s.i + i},${s.j + j},${round(y)}`);
    if (o && (o.done || o.c <= s.c + step + (wall ? 2 + 2.2 * abs(dy) : 0))) return;
    if ((wall && ((i && j) || abs(dy) > WALL)) || !w.dry(x, z) || !this.room(x, y, z)) return;
    if (!this.goes(s.x, s.y, s.z, x, y, z)) return;
    if (!wall) return this.add(s, s.i + i, s.j + j, x, y, z, s.c + step + (abs(dy) > 0.4 ? 1.6 : abs(dy) * 0.6), null);
    // where the wall stands between the two: it keeps a hand's breadth before it
    let lo = dy > 0 ? 0 : 1,
      hi = 1 - lo;
    const low = min(y, s.y);
    for (let k = 0; k < 6; k++) {
      const m = (lo + hi) / 2;
      if (w.ground(s.x + (x - s.x) * m, s.z + (z - s.z) * m, max(y, s.y) + 0.3) > low + 0.7 * abs(dy)) hi = m;
      else lo = m;
    }
    const m = lo + (lo < hi ? -1 : 1) * (0.14 / CELL),
      u = s.x + (x - s.x) * m,
      v = s.z + (z - s.z) * m;
    const foot = [u, w.ground(u, v, low + 0.5), v],
      edge = [u, max(y, s.y) - 0.1, v];
    const by = this.holds(foot, edge, dy > 0 ? i : -i, dy > 0 ? j : -j, dy > 0);
    if (by) this.add(s, s.i + i, s.j + j, x, y, z, s.c + step + 2 + 2.2 * abs(dy), by);
  }
  // the points of a climb between foot and edge, or null where there is nothing to climb on: a roof overhead, or no wall within reach for more than
  // a short piece (an eave). From the ground it leaps onto what hangs free, a doorway's lintel or a low roof, and down from there likewise
  holds(foot, edge, i, j, up) {
    const { w } = this,
      [x, y, z] = foot,
      top = edge[1];
    if (top - y > 0.6 && w.clear(x, y + 0.35, z, x, top, z) < 0.98) return null;
    let gap = 0,
      from = 0; // where the wall begins
    for (let h = y + 0.3; h < top; h += 0.35) {
      if (w.clear(x, h, z, x + i * REACH, h, z + j * REACH) < 0.98) ((from ||= h), (gap = 0));
      else gap += 0.35;
      if (gap > (from ? EAVE : SPRING)) return null;
    }
    if (!from) return up ? [[...foot, 'walk']] : [[...foot, 'leap']];
    const mid = from - y > EAVE ? [x, from, z] : null;
    return up
      ? [[...foot, 'walk'], ...(mid ? [[...mid, 'leap']] : []), [...edge, 'climb']]
      : [[...edge, 'leap'], ...(mid ? [[...mid, 'climb']] : []), [...foot, mid ? 'leap' : 'climb']];
  }
  // from a point to one a step away, or in a straight line further off where the ground is even
  goes(x, y, z, u, h, v) {
    const { w } = this,
      up = abs(h - y) > 0.4 ? max(y, h) + 0.2 : null;
    return w.clear(x, up ?? y + 0.25, z, u, up ?? h + 0.25, v) > 0.98;
  }
  end(s) {
    const L = [];
    for (let q = s; q; q = q.from) {
      L.unshift([q.x, q.y, q.z, abs(q.y - (q.from?.y ?? q.y)) > 0.4 ? 'leap' : 'walk']);
      // up: to the foot, climbing to the edge, a hop onto the top; down: a hop over the edge, climbing to the foot
      if (q.by) ((L[0][3] = q.y > q.from.y ? 'leap' : 'walk'), L.unshift(...q.by.map((p) => [...p])));
    }
    L.push([...this.B, abs(this.B[1] - s.y) > 0.4 ? 'leap' : 'walk']);
    // straighten: leave out what lies between two points that see one another over even ground
    const out = [L[0]];
    for (let i = 0; i < L.length - 1;) {
      let j = i + 1;
      if (L[j][3] === 'walk')
        for (let k = i + 2; k < min(L.length, i + 16) && L[k][3] === 'walk'; k++) if (this.even(L[i], L[k])) j = k;
      out.push(L[j]);
      i = j;
    }
    // the seats themselves, where they are not just that ground
    if (abs(this.a[1] - this.A[1]) > 0.3) out.unshift([...this.a, 'walk']), (out[1][3] = 'leap'); // prettier-ignore
    if (abs(this.b[1] - this.B[1]) > 0.3) out.push([...this.b, 'leap']);
    this.path = out;
    return (this.over = true);
  }
  even(a, b) {
    const { w } = this,
      d = hypot(b[0] - a[0], b[2] - a[2]),
      n = ceil(d / 0.4);
    let y = a[1];
    for (let k = 1; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n,
        z = a[2] + ((b[2] - a[2]) * k) / n,
        g = w.ground(x, z, y + 0.4);
      if (abs(g - y) > 0.3 || !this.room(x, g, z) || !w.dry(x, z)) return false;
      y = g;
    }
    return abs(y - b[1]) < 0.3 && w.clear(a[0], a[1] + 0.25, a[2], b[0], b[1] + 0.25, b[2]) > 0.98;
  }
}
