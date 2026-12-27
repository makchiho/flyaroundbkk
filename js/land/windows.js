// Square windows on the country that move along with the eye: tables of n x n numbers, each step metres apart. A place always has the same
// spot in the table (its index modulo n), so that when the eye moves only the strips that have come into reach are written.
// This file knows what is still missing; the numbers come from js/land/worker.js.
import { WEST, SOUTH } from './height.js';
export class Window {
  constructor(n, step, chunk = 64) {
    Object.assign(this, { n, step, chunk, i0: 0, i1: 0, j0: 0, j1: 0, asked: null, reach: 0, dirty: [], rest: 0, fails: 0 });
  }
  /** Where the eye is, in places of the table */
  look(E, N) {
    this.ci = (E - WEST) / this.step;
    this.cj = (N - SOUTH) / this.step;
  }
  empty() {
    return this.i1 <= this.i0;
  }
  /** How many metres round the eye are there on every side */
  inside() {
    if (this.empty()) return 0;
    return Math.max(0, Math.min(this.ci - this.i0, this.i1 - 1 - this.ci, this.cj - this.j0, this.j1 - 1 - this.cj)) * this.step;
  }
  /** How much of what a place needs round it is there, 0 to 1. Any place, also one the eye has yet to go to */
  share(E, N) {
    const { step, n } = this,
      i = (E - WEST) / step,
      j = (N - SOUTH) / step;
    if (this.empty()) return 0;
    return Math.max(0, Math.min(1, Math.min(i - this.i0, this.i1 - 1 - i, j - this.j0, this.j1 - 1 - j) / (n * 0.2)));
  }
  clear() {
    this.i0 = this.i1 = this.j0 = this.j1 = 0;
    this.dirty.length = 0;
    this.asked = null;
  }
  /** Something about this box of the country has become better known (metres) */
  spoil(E0, N0, E1, N1) {
    const s = this.step,
      r = [
        Math.max(this.i0, Math.floor((E0 - WEST) / s)),
        Math.max(this.j0, Math.floor((N0 - SOUTH) / s)),
        Math.min(this.i1, Math.ceil((E1 - WEST) / s)),
        Math.min(this.j1, Math.ceil((N1 - SOUTH) / s)),
      ];
    for (let j = r[1]; j < r[3]; j += this.chunk * 2)
      for (let i = r[0]; i < r[2]; i += this.chunk * 2)
        this.dirty.push([i, j, Math.min(this.chunk * 2, r[2] - i), Math.min(this.chunk * 2, r[3] - j)]);
  }
  /** The next piece to fetch: [west, south, wide, high] in places of the table, or null if all is there. most: at most so many metres out */
  next(most = 1e9) {
    if (this.asked || Date.now() < this.rest) return null;
    const { n, chunk } = this,
      half = Math.min(n / 2, Math.ceil(most / this.step / chunk) * chunk),
      ci = Math.round(this.ci / 16) * 16,
      cj = Math.round(this.cj / 16) * 16,
      far = Math.max(this.i0 - ci, ci - this.i1, this.j0 - cj, cj - this.j1);
    if (this.empty() || far > -8) {
      this.clear();
      const s = Math.min(chunk * 2, half * 2);
      return (this.asked = { r: [ci - s / 2, cj - s / 2, s, s], fresh: true });
    }
    const W = ci - this.i0,
      E = this.i1 - ci,
      S = cj - this.j0,
      N = this.j1 - cj,
      least = Math.min(W, E, S, N);
    if (least < half) {
      const t = Math.min(chunk, half - least);
      if (t >= 16 || least < half - 32) {
        const hgt = this.j1 - this.j0,
          wid = this.i1 - this.i0,
          r =
            least === E
              ? [this.i1, this.j0, t, hgt]
              : least === W
                ? [this.i0 - t, this.j0, t, hgt]
                : least === N
                  ? [this.i0, this.j1, wid, t]
                  : [this.i0, this.j0 - t, wid, t];
        return (this.asked = { r });
      }
    }
    while (this.dirty.length) {
      const [i, j, w, h] = this.dirty.shift(),
        i0 = Math.max(i, this.i0),
        j0 = Math.max(j, this.j0),
        i1 = Math.min(i + w, this.i1),
        j1 = Math.min(j + h, this.j1);
      if (i1 > i0 && j1 > j0) return (this.asked = { r: [i0, j0, i1 - i0, j1 - j0] });
    }
    return null;
  }
  /** The piece did not come: it is still missing, and asked for again after a while. Taken as there it would be a hole for good */
  lost(ask) {
    if (this.asked !== ask) return;
    this.asked = null;
    this.rest = Date.now() + 2000 * 2 ** Math.min(4, this.fails++);
    const [i, j, w, h] = ask.r;
    if (!ask.fresh && i >= this.i0 && j >= this.j0 && i + w <= this.i1 && j + h <= this.j1) this.dirty.push(ask.r);
  }
  /** The piece has come: what it takes the place of is let go. Answers whether it is still wanted */
  got(ask) {
    if (this.asked !== ask) return false;
    this.asked = null;
    this.fails = 0;
    const [i, j, w, h] = ask.r,
      n = this.n;
    if (ask.fresh) [this.i0, this.j0, this.i1, this.j1] = [i, j, i + w, j + h];
    else {
      this.i0 = Math.max(Math.min(this.i0, i), i + w - n);
      this.i1 = Math.min(Math.max(this.i1, i + w), i + n);
      this.j0 = Math.max(Math.min(this.j0, j), j + h - n);
      this.j1 = Math.min(Math.max(this.j1, j + h), j + n);
    }
    return true;
  }
  /** The piece in parts that do not run over the edge of the table: f(column, row, wide, high, from column of the piece, from row) */
  parts([i, j, w, h], f) {
    const n = this.n,
      m = (a) => ((a % n) + n) % n;
    for (let y = 0; y < h;) {
      const r = m(j + y),
        hh = Math.min(h - y, n - r);
      for (let x = 0; x < w;) {
        const c = m(i + x),
          ww = Math.min(w - x, n - c);
        f(c, r, ww, hh, x, y);
        x += ww;
      }
      y += hh;
    }
  }
}
