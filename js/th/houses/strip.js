// The street behind a beach. Of many of them (Khao Lak, Ao Nang, Kata) the map knows the road and a few hotels, and nothing of the shops, massage
// places and guest houses between. Where a road runs within a walk of the sea and the map has at least a few hotels near by, both its sides are
// filled with low houses, in stretches with gaps; what the map knows stays as it is, and nothing is put on roads, water or slopes.
// They join the table of the tile, so for everything after this (streets, trees, floors, solids) they are houses like all others.
import { seaside } from './rules.js';
const S = 1250,
  T5 = 5000,
  CELL = 2, // metres, of the grid of what is taken
  G = T5 / CELL,
  HOTEL = 4,
  WET = new Set([0, 8, 9, 10, 11, 13]), // sea, sand, water, marsh, mangrove, rock: KIND of js/land/index.js
  WALK = 900, // metres to the hotels that make it a resort
  FEW = 3,
  hash = (a, b, c) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
// T: the table of a tile of 5 km, changed in place. west, south: its corner in country metres. land: { at(E, N) height, kind(E, N) cover }
export function strip(T, west, south, land) {
  if (!T.bu && !T.pu) return 0;
  // ---- what is there ----
  const hotels = [],
    polys = [];
  let b = 0,
    p = 0,
    r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const [a0, a1, a2, np] = T.c[k],
      x0 = (k % 4) * S,
      y0 = (k >> 2) * S;
    for (let i = 0; i < a0 + a1 + a2; i++, b++) if (T.bu?.[b] === HOTEL) hotels.push([x0 + (T.bx[b] / 65535) * S, y0 + (T.by[b] / 65535) * S]);
    for (let i = 0; i < np; i++, p++) {
      const ring = [];
      for (let q = 0; q < T.pr[p]; q++) for (let j = 0; j < T.pn[r + q]; j++, v++) if (!q) ring.push([x0 + S / 2 + T.px[v] / 20, y0 + S / 2 + T.py[v] / 20]);
      r += T.pr[p];
      polys.push(ring);
      if (T.pu?.[p] === HOTEL) hotels.push(ring[0]);
    }
  }
  if (hotels.length < FEW) return 0;
  const resort = (x, y) => {
    let n = 0;
    for (const h of hotels) if (Math.hypot(h[0] - x, h[1] - y) < WALK && ++n >= FEW) return true;
    return false;
  };
  // ---- the roads ----
  const lines = [];
  let ri = 0,
    rv = 0;
  for (let k = 0; k < 16; k++)
    for (let i = 0; i < T.c[k][5]; i++, ri++) {
      const x = [],
        y = [];
      for (let j = 0; j < T.rn[ri]; j++, rv++) {
        x.push((k % 4) * S + S / 2 + T.rx[rv] / 10);
        y.push((k >> 2) * S + S / 2 + T.ry[rv] / 10);
      }
      lines.push({ x, y, w: T.rw[ri] / 10, c: T.rc[ri], f: T.rf[ri] });
    }
  // streets with shops: no motorway, no alley, and neither a branch, a track, a bridge nor a tunnel (4, 8, 16, 32, 64)
  const known = new Map(),
    good = lines
      .filter((l) => l.c > 0 && l.c < 6 && !(l.f & 125))
      .map((l) => ({ l, on: l.x.map((x, i) => resort(x, l.y[i]) && seaside(west + x, south + l.y[i], land.kind, known)) }));
  if (!good.some((g) => g.on.some((q) => q))) return 0;
  // ---- what is taken ----
  const taken = new Uint8Array(G * G),
    mark = (x, y) => {
      const i = Math.floor(x / CELL),
        j = Math.floor(y / CELL);
      if (i >= 0 && j >= 0 && i < G && j < G) taken[j * G + i] = 1;
    },
    free = (x, y) => {
      const i = Math.floor(x / CELL),
        j = Math.floor(y / CELL);
      return i >= 0 && j >= 0 && i < G && j < G && !taken[j * G + i];
    },
    over = (x, y, a, l, w, f) => {
      // every point of a rectangle, l along the angle a
      const c = Math.cos(a),
        s = Math.sin(a),
        n = Math.ceil(l / 1.4),
        m = Math.ceil(w / 1.4);
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const u = (i / n - 0.5) * l,
            q = (j / m - 0.5) * w;
          if (f(x + u * c - q * s, y + u * s + q * c) === false) return false;
        }
      return true;
    };
  b = 0;
  for (let k = 0; k < 16; k++)
    for (let i = 0, n = T.c[k][0] + T.c[k][1] + T.c[k][2]; i < n; i++, b++)
      over((k % 4) * S + (T.bx[b] / 65535) * S, (k >> 2) * S + (T.by[b] / 65535) * S, (T.ba[b] / 65535) * Math.PI, T.bl[b] / 50 + 4, T.bw[b] / 50 + 4, mark);
  for (const ring of polys) {
    const xs = ring.map((q) => q[0]),
      ys = ring.map((q) => q[1]);
    for (let y = Math.min(...ys) - 1; y < Math.max(...ys) + CELL; y += CELL) {
      const cut = [];
      ring.forEach(([ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % ring.length];
        if (ay > y !== by > y) cut.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      });
      cut.sort((m, n) => m - n);
      for (let i = 0; i + 1 < cut.length; i += 2) for (let x = cut[i] - 2; x < cut[i + 1] + 2; x += CELL) mark(x, y);
    }
    if (xs.length)
      ring.forEach(([ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % ring.length],
          l = Math.hypot(bx - ax, by - ay);
        for (let t = 0; t <= l; t += 1.5) mark(ax + ((bx - ax) * t) / (l || 1), ay + ((by - ay) * t) / (l || 1));
      });
  }
  for (const { x, y, w, f } of lines)
    if (!(f & 32))
      for (let i = 1; i < x.length; i++) {
        const l = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
        if (l > 0.1) over((x[i] + x[i - 1]) / 2, (y[i] + y[i - 1]) / 2, Math.atan2(y[i] - y[i - 1], x[i] - x[i - 1]), l + 1, w + 5, mark);
      }
  // ---- the new houses, lot by lot along both sides ----
  const made = Array.from({ length: 16 }, () => []);
  let count = 0;
  for (const { l, on } of good)
    for (const side of [-1, 1]) {
      let left = 6; // metres to the next lot
      for (let i = 1; i < l.x.length; i++) {
        const dx = l.x[i] - l.x[i - 1],
          dy = l.y[i] - l.y[i - 1],
          len = Math.hypot(dx, dy);
        if (len < 0.1) continue;
        let t = left;
        for (; t < len;) {
          const x = l.x[i - 1] + (dx * t) / len,
            y = l.y[i - 1] + (dy * t) / len,
            E = Math.round(west + x),
            N = Math.round(south + y),
            q = (n) => hash(E * 0.013, N * 0.017, n + side * 5);
          // stretches: three of four blocks of 90 m have houses
          if (!on[i] || !on[i - 1] || hash(Math.floor(E / 90), Math.floor(N / 90), side) < 0.12) {
            t += 9;
            continue;
          }
          const what = q(1),
            // a row of shops, a guest house of two or three floors, a massage place or a restaurant by itself
            [k, L, W, H, use] =
              what < 0.68 ? [0, 9 + 4 * Math.floor(q(2) * 5), 9 + 3 * q(3), q(4) < 0.45 ? 4.2 : 7.2, 0]
              : what < 0.79 ? [2, 15 + 11 * q(2), 10 + 3 * q(3), 6.8, HOTEL]
              : [1, 8 + 4 * q(2), 6.5 + 2 * q(3), 4.4, 8], // prettier-ignore
            back = l.w / 2 + 3.5 + (k === 2 ? 3 : 0) + 2.5 * q(5) + W / 2,
            mx = x + (dx / len) * (L / 2),
            my = y + (dy / len) * (L / 2),
            hx = mx - (dy / len) * side * back,
            hy = my + (dx / len) * side * back,
            a = Math.atan2(dy, dx);
          let lo = 1e9,
            hi = -1e9;
          const fits =
            hx > 16 && hy > 16 && hx < T5 - 16 && hy < T5 - 16 &&
            over(hx, hy, a, L + 1, W + 1, free) &&
            over(hx, hy, a, L + 2, W + 2, (px, py) => !WET.has(land.kind(west + px, south + py))) &&
            [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every(([e, n]) => {
              const u = (e * L) / 2,
                o = (n * W) / 2,
                h = land.at(west + hx + u * Math.cos(a) - o * Math.sin(a), south + hy + u * Math.sin(a) + o * Math.cos(a));
              lo = Math.min(lo, h);
              hi = Math.max(hi, h);
              return hi - lo < 2.2;
            }); // prettier-ignore
          if (!fits) {
            t += 5;
            continue;
          }
          over(hx, hy, a, L + 3, W + 3, mark);
          if (k === 2) over(hx - (dy / len) * side * 6, hy + (dx / len) * side * 6, a, L, W + 7, mark); // the pool behind it
          const cx = Math.floor(hx / S),
            cy = Math.floor(hy / S),
            turn = (((a % Math.PI) + Math.PI) % Math.PI) / Math.PI,
            c = 0.45 + 0.25 * q(6);
          made[cy * 4 + cx].push({
            bx: Math.round(((hx - cx * S) / S) * 65535),
            by: Math.round(((hy - cy * S) / S) * 65535),
            bl: Math.round(L * 50),
            bw: Math.round(W * 50),
            ba: Math.round(turn * 65535),
            bh: Math.round(H * 20),
            bb: 0,
            bk: k,
            bc: (Math.round(c * 31) << 11) | (Math.round((c - 0.03 * q(7)) * 63) << 5) | Math.round((c - 0.08 * q(7)) * 31),
            bu: use,
          });
          count++;
          t += L + (q(8) < 0.75 ? 1.6 + 2 * q(9) : 5 + 7 * q(9));
        }
        left = t - len;
      }
    }
  if (!count) return 0;
  // ---- into the table, behind the houses of their cell ----
  for (const name of ['bx', 'by', 'bl', 'bw', 'ba', 'bh', 'bb', 'bk', 'bc', 'bu']) {
    const old = T[name];
    if (!old) continue;
    const next = new old.constructor(old.length + count);
    let from = 0,
      to = 0;
    for (let k = 0; k < 16; k++) {
      const n = T.c[k][0] + T.c[k][1] + T.c[k][2];
      next.set(old.subarray(from, from + n), to);
      from += n;
      to += n;
      for (const o of made[k]) next[to++] = o[name];
    }
    T[name] = next;
  }
  T.c = T.c.map((c, k) => c.map((n, i) => (i === 2 ? n + made[k].length : n)));
  return count;
}
