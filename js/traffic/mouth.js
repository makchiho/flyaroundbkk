// Where one street runs into another the kerb and the white line along the edge stop, on both. A ribbon of js/worker.js knows only itself; this
// knows all streets of a square and tells which stretches of an edge lie on the asphalt of another one. No three.js, runs in the worker.
//   const X = new Mouths(lines);   X.gaps(ax, ay, bx, by) -> null or [from, to, from, to ...], shares of the way from a to b, in order
// lines as the worker has them: { x, y, w, c, f, h }; those up on a deck and those for walkers only open nothing.
const G = 40,
  IN = 0.24; // so far inside the other one's edge: its own kerb stones are 0.2 wide and go on round the corner
export class Mouths {
  s = []; // the pieces: ax, ay, unit vector, length, half the width
  at = new Map();
  constructor(lines) {
    for (const L of lines) {
      if (L.c > 6.5 || L.f & 256 || !(L.w > 1.5)) continue;
      const w = L.w / 2 - IN;
      for (let i = 1; i < L.x.length; i++) {
        if (L.h && Math.max(L.h[i - 1], L.h[i]) > 0.9) continue;
        const ax = L.x[i - 1],
          ay = L.y[i - 1],
          l = Math.hypot(L.x[i] - ax, L.y[i] - ay);
        if (l < 0.1) continue;
        const me = this.s.push([ax, ay, (L.x[i] - ax) / l, (L.y[i] - ay) / l, l, w]) - 1;
        this.each(ax, ay, L.x[i], L.y[i], w, (k) => {
          const q = this.at.get(k);
          q ? q.push(me) : this.at.set(k, [me]);
        });
      }
    }
  }
  each(ax, ay, bx, by, w, f) {
    const dx = bx - ax,
      dy = by - ay,
      l = Math.hypot(dx, dy) || 1;
    for (let u = Math.floor((Math.min(ax, bx) - w) / G); u <= (Math.max(ax, bx) + w) / G; u++)
      for (let v = Math.floor((Math.min(ay, by) - w) / G); v <= (Math.max(ay, by) + w) / G; v++)
        // a long slanting piece passes only some of the squares of its box
        if (Math.abs(((u + 0.5) * G - ax) * dy - ((v + 0.5) * G - ay) * dx) / l <= w + G * 0.71) f(u * 65536 + v);
  }
  gaps(ax, ay, bx, by) {
    const dx = bx - ax,
      dy = by - ay,
      out = [],
      seen = new Set();
    this.each(ax, ay, bx, by, 0, (k) => {
      for (const i of this.at.get(k) || []) {
        if (seen.has(i)) continue;
        seen.add(i);
        const [x, y, ux, uy, l, w] = this.s[i],
          // the way from a to b in the measures of the other one, along it and across
          p = (ax - x) * ux + (ay - y) * uy,
          q = (ay - y) * ux - (ax - x) * uy,
          dp = dx * ux + dy * uy,
          dq = dy * ux - dx * uy;
        let t0 = 0,
          t1 = 1;
        for (const [o, d, lo, hi] of [
          [p, dp, 0, l],
          [q, dq, -w, w],
        ])
          // prettier-ignore
          if (Math.abs(d) < 1e-6) {
            if (o < lo || o > hi) t1 = -1;
          } else {
            const a = (lo - o) / d,
              b = (hi - o) / d;
            t0 = Math.max(t0, Math.min(a, b));
            t1 = Math.min(t1, Math.max(a, b));
          }
        if (t1 > t0) out.push([t0, t1]);
      }
    });
    if (!out.length) return null;
    out.sort((a, b) => a[0] - b[0]);
    const all = [...out[0]],
      joint = 0.3 / (Math.hypot(dx, dy) || 1); // two pieces of the other one meet
    for (const [a, b] of out)
      if (a <= all[all.length - 1] + joint) all[all.length - 1] = Math.max(all[all.length - 1], b);
      else all.push(a, b);
    return all;
  }
}
