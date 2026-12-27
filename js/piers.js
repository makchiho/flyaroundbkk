// Where the piers of an elevated road or railway stand: one every 34 m (28 under rails), moved along the bridge when a street, a track or a lower
// deck is in the way, and where that does not help, two legs with a beam across whatever runs there. Pure sums, for the picture (js/worker.js)
// and for what one bumps into (js/play/cells.js). No three.js.
const ALONG = [0, 3, -3, 6, -6, 9, -9, 12, -12], // metres it may move
  REACH = 13, // metres from the edge of the deck to a leg beside it
  ROOM = 3.5; // what is less than this below the deck is another level of the same bridge
export const PART = 8; // numbers for each part: x, y north, angle of its first side, half its sides, from, to (heights), 1: only near
/** L: a line with heights h above the ground (js/worker.js); all: the lines of its cell, itself among them -> Float32Array of parts */
export function piers(L, all) {
  const n = L.x.length,
    D = new Float32Array(n),
    rail = L.c >= 8,
    every = rail ? 28 : 34,
    th = rail ? 1.7 : 1.5,
    half = rail ? Math.max(L.w / 2, 2.35) : L.w / 2,
    r = rail ? 0.95 : Math.min(1.5, 0.7 + L.w * 0.05),
    out = [];
  let box = [1e9, -1e9, 1e9, -1e9];
  for (let i = 0; i < n; i++) {
    if (i) D[i] = D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
    box = [Math.min(box[0], L.x[i]), Math.max(box[1], L.x[i]), Math.min(box[2], L.y[i]), Math.max(box[3], L.y[i])];
  }
  // the pieces of road near it: from, along, width, heights
  const near = [];
  for (const M of all) {
    if (M === L || (M.c > 6.5 && M.c < 8) || !(M.w > 0)) continue;
    const w = M.c >= 8 ? Math.max(M.w / 2, 1.9) : M.w / 2;
    for (let i = 1; i < M.x.length; i++) {
      const [ax, ay, bx, by] = [M.x[i - 1], M.y[i - 1], M.x[i], M.y[i]],
        q = w + half + REACH + 4;
      if (
        Math.max(ax, bx) < box[0] - q ||
        Math.min(ax, bx) > box[1] + q ||
        Math.max(ay, by) < box[2] - q ||
        Math.min(ay, by) > box[3] + q
      )
        continue;
      near.push([ax, ay, bx - ax, by - ay, w, M.h ? M.h[i - 1] : 0, M.h ? M.h[i] : 0]);
    }
  }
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
      for (const [ax, ay, dx, dy, w, h0, h1] of near) {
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
