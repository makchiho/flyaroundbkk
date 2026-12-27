// Where the piers of an elevated road or railway stand: one every 34 m (28 under rails), moved along the bridge when a street, a track or a lower
// deck is in the way; where that does not help, beside it with an arm, and at last two legs with a beam across whatever runs there. Pure sums, for the picture (js/worker.js)
// and for what one bumps into (js/play/cells.js). No three.js.
const ALONG = [0, 3, -3, 6, -6, 9, -9, 12, -12], // metres it may move
  REACH = 13, // metres from the edge of the deck to a leg beside it
  ARM = [2, -2, 3.5, -3.5, 5, -5, 6.5, -6.5], // metres a single leg may stand off the middle
  ROOM = 3.5; // what is less than this below the deck is another level of the same bridge
export const PART = 8; // numbers for each part: x, y north, angle of its first side, half its sides, from, to (heights), 1: only near
const G = 30, // side of the squares in which streets are looked up
  NEAR = 2, // a leg and the gap beside it at most
  NONE = [];
/** The streets a leg must keep off, sorted by place. add(line, x, y): a line whose 0, 0 lies at x, y; at(x, y) -> its pieces near there */
export class Field {
  map = new Map();
  add(M, x = 0, y = 0) {
    if ((M.c > 6.5 && M.c < 8) || !(M.w > 0)) return this;
    const w = M.c >= 8 ? Math.max(M.w / 2, 1.9) : M.w / 2,
      q = w + NEAR;
    for (let i = 1; i < M.x.length; i++) {
      const [ax, ay, bx, by] = [M.x[i - 1] + x, M.y[i - 1] + y, M.x[i] + x, M.y[i] + y],
        s = [ax, ay, bx - ax, by - ay, w, M.h ? M.h[i - 1] : 0, M.h ? M.h[i] : 0],
        l = Math.hypot(s[2], s[3]) || 1,
        reach = q + G * 0.71;
      for (let u = Math.floor((Math.min(ax, bx) - q) / G); u <= (Math.max(ax, bx) + q) / G; u++)
        for (let v = Math.floor((Math.min(ay, by) - q) / G); v <= (Math.max(ay, by) + q) / G; v++) {
          // a long slanting piece passes only some of the squares of its box
          if (Math.abs(((u + 0.5) * G - ax) * s[3] - ((v + 0.5) * G - ay) * s[2]) / l > reach) continue;
          const k = u * 65536 + v,
            b = this.map.get(k);
          b ? b.push(s) : this.map.set(k, [s]);
        }
    }
    return this;
  }
  at(x, y) {
    return this.map.get(Math.floor(x / G) * 65536 + Math.floor(y / G)) || NONE;
  }
}
/** L: a line with heights h above the ground (js/worker.js); all: the lines around it, or a Field of them in which the 0, 0 of L lies at X, Y
 *  -> Float32Array of parts */
export function piers(L, all, X = 0, Y = 0) {
  const n = L.x.length,
    D = new Float32Array(n),
    rail = L.c >= 8,
    every = rail ? 28 : 34,
    th = rail ? 1.7 : 1.5,
    half = rail ? Math.max(L.w / 2, 2.35) : L.w / 2,
    r = rail ? 0.95 : Math.min(1.5, 0.7 + L.w * 0.05),
    out = [];
  for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
  const field = all instanceof Field ? all : all.reduce((f, M) => f.add(M), new Field());
  const at = (s) => {
      let i = 1;
      while (i < n - 1 && D[i] < s) i++;
      const t = (s - D[i - 1]) / Math.max(D[i] - D[i - 1], 0.01),
        mix = (a) => (a ? a[i - 1] * (1 - t) + a[i] * t : 0),
        l = Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) || 1;
      return {
        x: mix(L.x),
        y: mix(L.y),
        up: mix(L.h),
        foot: mix(L.g),
        nx: -(L.y[i] - L.y[i - 1]) / l,
        ny: (L.x[i] - L.x[i - 1]) / l,
      };
    },
    free = (x, y, up, gap) => {
      ((x += X), (y += Y));
      for (const [ax, ay, dx, dy, w, h0, h1] of field.at(x, y)) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < w + gap && h0 + (h1 - h0) * t < up - ROOM) return false;
      }
      return true;
    },
    part = (p, o, hx, hz, y0, y1, fine = 0) =>
      out.push(p.x + p.nx * o, p.y + p.ny * o, Math.atan2(-p.ny, p.nx), hx, hz, y0, y1, fine);
  for (let s = every / 2; s < D[n - 1]; s += every) {
    const tries = ALONG.map((d) => s + d)
        .filter((v) => v > 0 && v < D[n - 1])
        .map(at)
        .filter((p) => p.up >= 4.2),
      low = L.g ? -2 : 0,
      one = tries.find((p) => free(p.x, p.y, p.up, r + 0.4));
    if (one) {
      const top = one.foot + one.up;
      part(one, 0, r, r * 0.8, one.foot + low, top - th);
      if (L.w > 8) part(one, 0, Math.min(half * 0.85, 5), r * 0.7, top - th - 1.3, top - th * 0.5, 1);
      continue;
    }
    // one leg a little to the side, on the strip between two carriageways, and an arm that carries the bridge
    const arm = tries
      .slice(0, 5)
      .flatMap((p) => ARM.map((o) => [p, o]))
      .sort((p, q) => Math.abs(p[1]) - Math.abs(q[1]))
      .find(([p, o]) => free(p.x + p.nx * o, p.y + p.ny * o, p.up, r + 0.3));
    if (arm) {
      const [p, o] = arm,
        top = p.foot + p.up,
        end = o - Math.sign(o) * (Math.abs(o) + half * 0.8); // from beyond the leg to the far side of the bridge
      part(p, o, r, r * 0.8, p.foot + low, top - th - 0.2);
      part(
        p,
        (o + Math.sign(o) * r + end) / 2,
        Math.abs(o + Math.sign(o) * r - end) / 2,
        r * 0.75,
        top - th - 1.5,
        top - th * 0.55,
      );
      continue;
    }
    // two legs, as close to the bridge as there is room for them
    for (const p of tries) {
      const side = (k) => {
          for (let o = Math.max(half - r, 2); o < half + REACH; o += 0.75)
            if (free(p.x + p.nx * o * k, p.y + p.ny * o * k, p.up, r * 0.8 + 0.4)) return o;
          return 0;
        },
        [a, b] = [side(1), side(-1)];
      if (!a || !b) continue;
      const top = p.foot + p.up;
      part(p, a, r * 0.8, r * 0.8, p.foot + low, top - th - 0.2);
      part(p, -b, r * 0.8, r * 0.8, p.foot + low, top - th - 0.2);
      part(p, (a - b) / 2, (a + b) / 2 + r * 0.8, r * 0.75, top - th - 1.5, top - th * 0.55);
      break;
    }
  }
  return Float32Array.from(out);
}
