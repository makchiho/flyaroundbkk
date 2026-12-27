// Petrol stations. The map says where they are, and mostly draws the roof over the pumps as well: a canopy of 14 to 40 m. That roof becomes the
// station's own: columns, islands and pumps under it, a coloured band round its edge, concrete out to the road, and shop, coffee and toilets
// where there is room. Where the map has a station but no such roof, or no stations at all, one is built on an empty lot. Pure sums, as rules.js.
import { dice, from, hash, LINK, BRIDGE, TRACK } from './lines.js';
import { boardFor } from './stands.js';
import { CLOTH, PAINT, BLOOM } from './colours.js';
export function stations(C, boxes, floors) {
  const known = C.points.filter((p) => p[2] === 4);
  if (!known.length) {
    if (C.dice(0, 0, 1250, 11).is(C.old ? 0.1 : C.town ? 0.6 : 0.3)) own(C, null);
    return;
  }
  const roofs = [],
    done = [];
  for (let b = 0; b < boxes.length; b += 7) {
    const [x, y, L, W, ang, H, kind] = boxes.subarray(b, b + 7);
    if (kind === 8 && Math.min(L, W) > 6.5 && L * W > 90 && L * W < 1100 && H > 4.2 && H < 10)
      roofs.push({ x, y, L, W, ang, H, floor: floors ? floors[b / 7] : null });
  }
  for (const [x, y] of known) {
    if (done.some((d) => Math.hypot(d[0] - x, d[1] - y) < 60)) continue;
    const near = roofs.map((r) => [Math.hypot(r.x - x, r.y - y), r]).filter((r) => r[0] < 48);
    near.sort((a, b) => a[0] - b[0]);
    const at = near.some(([, r]) => under(C, r, done)) ? near[0][1] : own(C, [x, y]);
    if (at) done.push([x, y]);
  }
}
const roadsFor = (C) => C.lines.filter((l) => l.c < 5.7 && l.c > 0.4 && !(l.f & (BRIDGE | TRACK)));

// ---- under a roof of the map ----
function under(C, r, done) {
  if (done.some((d) => Math.hypot(d[0] - r.x, d[1] - r.y) < 45)) return false;
  const { ground: g } = C;
  // the road it belongs to, a wide one rather than a lane
  let best = null,
    least = 75;
  for (const l of roadsFor(C))
    for (let s = 3; s < l.len; s += 5) {
      const [x, y] = l.at(s),
        d = Math.hypot(x - r.x, y - r.y) - l.half + (l.c > 4.5 ? 14 : 0);
      if (d < least) [least, best] = [d, [l, s, x, y]];
    }
  if (!best) return false;
  const [l, s, rx, ry] = best,
    way = Math.atan2(ry - r.y, rx - r.x);
  // that long side or end of the roof is its front which looks most towards the road
  let k = 0;
  const looks = (k) => Math.cos(way - (r.ang + (k * Math.PI) / 2 - Math.PI / 2));
  for (let i = 1; i < 4; i++) if (looks(i) > looks(k)) k = i;
  const a = r.ang + (k * Math.PI) / 2,
    [U, V] = k & 1 ? [r.W, r.L] : [r.L, r.W], // along the front, and deep
    P = (u, v) => from(r.x, r.y, a, u, v),
    D = dice(C.ME + r.x, C.MN + r.y, 13);
  // to the kerb, straight ahead of the middle and of both ends
  const reach = (u) => {
    for (let v = -V / 2; v > -V / 2 - 60; v -= 1) {
      const q = g.look(...P(u, v));
      if (q & 1) return -v;
      if (q < 0 || (q & 2 && v < -V / 2 - 1.5)) return 0;
    }
    return 0;
  };
  const kerbs = [0, -U / 2, U / 2].map(reach).filter(Boolean),
    kerb = kerbs.length ? Math.min(...kerbs, V / 2 + 40) : V / 2 + 6;
  // the concrete: whole slabs, and quarters where something is in the way
  const own = (x, y) => {
      const c = Math.cos(a),
        n = Math.sin(a),
        [p, q] = [x - r.x, y - r.y];
      return Math.abs(p * c + q * n) < U / 2 + 1 && Math.abs(q * c - p * n) < V / 2 + 1;
    },
    fits = (u, v, h) =>
      [-1, 0, 1].every((i) =>
        [-1, 0, 1].every((j) => {
          const [x, y] = P(u + i * h, v + j * h),
            q = g.look(x, y);
          return q >= 0 && !(q & 1) && !(q & 2 && !own(x, y)) && !g.trunk(x, y) && !g.wet(x, y) && !g.shut?.(x, y);
        }),
      ),
    slab = (u, v, h) => C.put('slab', ...P(u, v), a, { size: [h / 2, 1, h / 2] });
  const nu = Math.ceil((U + 12) / 4),
    nv = Math.ceil((kerb + V / 2 + 7) / 4);
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const u = (i + 0.5 - nu / 2) * 4,
        v = -kerb + 2 + j * 4;
      if (fits(u, v, 1.95)) slab(u, v, 2);
      else for (const p of [-1, 1]) for (const q of [-1, 1]) if (fits(u + p, v + q, 0.95)) slab(u + p, v + q, 1);
    }
  // and along the edge of every road beside it, so that one can drive in anywhere
  const co = Math.cos(a),
    si = Math.sin(a);
  for (const o of C.lines.filter((l) => l.c > 0.4 && l.c < 6.6 && !(l.f & BRIDGE)))
    for (let q = 2; q < o.len; q += 4)
      for (const side of [1, -1]) {
        const [x, y, t] = o.beside(q, side, o.half + 0.9),
          u = (x - r.x) * co + (y - r.y) * si,
          v = (y - r.y) * co - (x - r.x) * si,
          at = g.look(x, y);
        if (Math.abs(u) > U / 2 + 6 || v < -kerb - 3 || v > V / 2 + 6 || at < 0 || at & 3 || g.trunk(x, y)) continue;
        C.put('slab', x, y, t, { size: [1.01, 1, 0.62] });
      }
  // the band round the roof, as high as the roof itself stands
  const up = r.H - 0.62,
    high = r.floor === null ? { up } : { sea: true, up: r.floor + up };
  for (const [u, v, t, w] of [
    [0, -V / 2, 0, U],
    [0, V / 2, Math.PI, U],
    [-U / 2, 0, -Math.PI / 2, V],
    [U / 2, 0, Math.PI / 2, V],
  ]) {
    C.put('band', ...P(u, v), a + t, { ...high, size: [w + 0.3, 1, 1] });
    if (w > 9) C.put('bandName', ...P(u, v), a + t, { ...high });
  }
  // a white ceiling under the tin
  const [cu, cv] = [Math.round(U / 4), Math.round(V / 4)];
  for (let i = 0; i < cu; i++)
    for (let j = 0; j < cv; j++)
      C.put('ceiling', ...P(((i + 0.5) / cu - 0.5) * U, ((j + 0.5) / cv - 0.5) * V), a, {
        ...high,
        seed: 0.8,
        size: [U / cu / 4, 1, V / cv / 4],
      });
  // the islands stand in line with the front, one row or two, at most eight pumps
  const rows = V > 9.4 ? 2 : 1,
    n = Math.max(1, Math.min(rows > 1 ? 2 : 3, Math.floor((U - 3) / 7.6))),
    step = Math.min(10.5, U / n);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * step,
        v = rows > 1 ? (j ? 1 : -1) * Math.min(V / 4, 3.6) : 0,
        [x, y] = P(u, v);
      if ([-3, 0, 3].some((w) => g.look(...P(u + w, v)) & 1)) continue; // a road of the map runs under the roof
      C.put('island', x, y, a);
      C.put('column', x, y, a, { size: [1, (r.H - 0.1) / 5, 1] });
      for (const p of [-2, 2])
        for (const q of [-1.9, 1.9]) C.put('roofLamp', ...P(u + p, v + q), a, { ...high, up: high.up + 0.17, seed: 0.8 });
      C.lamps.push(...P(u, v), Math.min(4.9, r.H - 0.8), 1);
      for (const w of [-1.7, 1.7]) C.stall(C.put('pump', ...P(u + w, v), a, { up: 0.16 }), 'pump', ...P(u + w, v), a, 0);
      for (const w of [-2.2, 2.2])
        if (D.is(0.6)) C.put('oil', ...P(u + D.in(-3, 3), v + w), a + D() * 6, { size: D.in(0.7, 1.3) });
      if (D.is(0.5)) C.put('pickup', ...P(u + D.in(-0.5, 0.5), v + (j ? 2.1 : -2.1)), a, { col: D.pick(PAINT) });
    }
  // what goes with it, each where there is room: behind the roof first, then beside it
  const lots = [];
  for (let v = V / 2 + 6; v < V / 2 + 26; v += 2)
    for (let u = -U / 2 - 6; u <= U / 2 + 6; u += 3) lots.push([Math.abs(u) * 0.4 + v, u, v, 0]);
  for (const t of [-1, 1])
    for (let u = U / 2 + 7; u < U / 2 + 24; u += 2)
      for (let v = -V / 2; v <= V / 2 + 8; v += 3)
        lots.push([u + Math.abs(v) * 0.4, t * u, v, t > 0 ? Math.PI / 2 : -Math.PI / 2]);
  lots.sort((p, q) => p[0] - q[0]);
  const place = (long, deep, keep) => {
    for (const [, u, v, t] of lots) {
      const [x, y] = P(u, v);
      if (!g.lot(x, y, a + t, long, deep)) continue;
      g.take(x, y, keep);
      return [x, y, a + t];
    }
    return null;
  };
  for (const [name, long, deep, keep, seed] of [
    ['shop', 14.6, 11, 7, 1],
    ['coffee', 5.6, 5, 2.8, 2],
    ['toilets', 8, 4.6, 3.6, 0],
  ]) {
    const q = place(long, deep, keep);
    if (!q) continue;
    if (seed) C.stall(C.put(name, ...q), name, ...q, seed);
    else C.put(name, ...q);
    const by = (kind, u, v, more) => C.put(kind, ...from(...q, u, v), q[2], more);
    if (name === 'shop') {
      by('waterBox', 7.6, -4.4);
      by('bench', -7.6, -4.6);
      by('bin', -8.9, -4.6, { col: 0xf2c21c });
      for (let i = 0; i < 3; i++)
        C.put('scooter', ...from(...q, 1.2 + i * 0.85, -6.6), q[2] + Math.PI / 2 + D.in(-0.12, 0.12), { col: D.pick(PAINT) });
    }
    if (name === 'coffee') by('tables', 0.8, -2.6);
  }
  // to the road: the sign with the prices, flags, clipped bushes, somebody with a cart
  const edge = -kerb + 2.4;
  let sign = false;
  for (const u of [U / 2 + 3, -U / 2 - 3, U / 2 + 7, -U / 2 - 7, U / 2 - 1, 1 - U / 2]) {
    const [x, y] = P(u, edge);
    if (sign || !g.claim(x, y, 1.5, 2)) continue;
    sign = true;
    C.put('totem', x, y, a + Math.PI / 2);
    C.lamps.push(x, y, 6, 0.4);
    for (const w of [-2.6, 2.6]) if (g.claim(...P(u + w, edge), 0.5)) C.put('topiary', ...P(u + w, edge), a, { size: 0.9 });
  }
  for (const u of [-U / 2 - 1, U / 2 + 1, -U / 4, U / 4])
    if (g.claim(...P(u, edge - 1), 0.4)) C.put('whips', ...P(u, edge - 1), a, { col: D.pick(CLOTH) });
  for (const t of [-1, 1]) {
    const [x, y] = P(t * (U / 2 + 4), -V / 2 - 1),
      b = a + (t * Math.PI) / 2,
      kind = D.pick(['cartGrill', 'cartBalls', 'cartFruit', 'cartDrinks']);
    if (D.is(0.6) && g.claim(x, y, 1.4)) C.stand(kind, x, y, b, D);
  }
  for (const [u, v] of [
    [-U / 2 - 1.6, V / 2 + 1],
    [U / 2 + 1.6, V / 2 + 1],
  ])
    if (g.claim(...P(u, v), 0.6)) C.put('planter', ...P(u, v), a, { col: BLOOM[0] });
  // nobody else sets anything down between the pumps and the road
  for (let u = -U / 2; u <= U / 2; u += 5) for (let v = -kerb + 3; v <= V / 2 + 2; v += 5) g.take(...P(u, v), 2.6);
  if (l.c < 4.5) for (const w of [1, -1]) C.plate(l, s - w * 120, w, 'signSquare', 51);
  return true;
}

// ---- on a lot of its own, 46 x 36 m ----
function own(C, where) {
  const { ground: g } = C,
    wish = [];
  for (const l of C.lines) {
    if (l.c > 4.5 || l.c < 0.5 || l.f & (LINK | BRIDGE)) continue;
    for (let s = 40; s < l.len - 40; s += 16) {
      const [x, y] = l.at(s),
        near = where ? Math.hypot(where[0] - x, where[1] - y) : 0;
      if (where) near < 90 && wish.push([near, l, s]);
      else if (l.c < 3.5) wish.push([hash(C.ME + x, C.MN + y, 12), l, s]);
    }
  }
  wish.sort((a, b) => a[0] - b[0]);
  for (const [, l, s] of wish.slice(0, 60)) {
    if (!l.clear(s, 40)) continue;
    for (const side of [1, -1]) {
      if (side < 0 && l.gapAt(s)) continue;
      const [cx, cy, a] = l.beside(s, side, l.half + 4.5 + 18);
      if (!g.lot(cx, cy, a, 46, 36) || (l.left && Math.abs(l.value(side > 0 ? l.left : l.right, s) - l.value(l.g, s)) > 1.6))
        continue;
      build(C, l, s, side, cx, cy, a);
      return true;
    }
  }
  return false;
}
function build(C, l, s, side, cx, cy, a) {
  const { ground: g } = C;
  const D = dice(C.ME + cx, C.MN + cy, 13),
    P = (u, v) => from(cx, cy, a, u, v - 18), // v from the edge towards the road
    level = C.put('apron', ...P(0, 18), a),
    go = (name, u, v, more = {}) => C.put(name, ...P(u, v), a, { level, ...more }),
    use = (name, u, v, seed) => C.stall(go(name, u, v), name, ...P(u, v), a, seed);
  g.take(cx, cy, 26);
  go('forecourt', 0, 11);
  for (const u of [-6, -2, 2, 6]) for (const v of [8.4, 13.6]) use('pump', u, v, 0);
  use('shop', 1, 29.5, 1);
  use('coffee', -16.5, 26, 2);
  go('toilets', 17.8, 30);
  go('totem', side * -19, 2.6);
  go('spirit', 20.5, 5);
  for (const u of [-9.5, 9.5]) go('planter', u, 23.2, { col: BLOOM[0] });
  go('pickup', 11, 20.6, { col: D.pick(PAINT) });
  go('bin', -10.5, 23.6, { col: 0xf2c21c });
  // a green edge to the road, flags that call from afar, and the life of a place where everybody stops
  for (const u of [-13.4, -9.8, -6.2, 6.2, 9.8, 13.4]) go('hedge', u, 1.0, { size: [1.7, 0.75, 0.9] });
  for (const u of [-12, -8, 8, 12]) go('topiary', u, 1.0, { size: 0.9 });
  for (const [u, v] of [
    [-15.6, 1.5],
    [15.6, 1.5],
    [-4.2, 22.9],
  ])
    go('whips', u, v, { col: D.pick(CLOTH) });
  for (const u of [-6.6, -1.5, 2.6, 5.7])
    for (const v of [6.9, 11.1, 15]) if (D.is(0.6)) go('oil', u + D.in(-0.6, 0.6), v, { size: D.in(0.7, 1.3) });
  for (const [u, v, k] of [
    [-20.6, 16, 0],
    [-20.6, 12.6, 0],
    [16.4, 24.2, 1],
  ]) {
    const [x, y] = P(u, v),
      b = k ? a : a + Math.PI / 2,
      kind = D.pick(k ? ['lottery', 'cartDrinks'] : ['cartGrill', 'cartBalls', 'cartFruit', 'cartFried']);
    C.stall(C.put(kind, x, y, b, { level, v: boardFor(kind, D), col: D.pick(CLOTH) }), kind, x, y, b, Math.floor(D() * 1e6));
  }
  for (const [k, u, v] of [
    ['tables', -13, 21.4],
    ['tables', -17.4, 20.9],
    ['waterBox', 9.2, 24.3],
    ['topUp', 10.3, 24.4],
    ['jugs', 7, 24.2],
    ['potsLotus', -6.6, 24.2],
    ['bench', 13.6, 24.4],
    ['pots', 17.8, 27.4],
    ['stools', -20.8, 19.4],
    ['trash', 21.4, 27],
    ['litter', 14, 19],
    ['leaves', -11, 3.4],
  ])
    go(k, u, v);
  for (let i = 0; i < 4; i++)
    C.put('scooter', ...P(-3.2 + i * 0.85, 21.8), a + Math.PI / 2 + D.in(-0.12, 0.12), { level, col: D.pick(PAINT) });
  for (const u of [-5, 5]) C.lamps.push(...P(u, 11), 4.9, 0.9);
  C.lamps.push(...P(side * -19, 0), 6, 0.4);
  for (const w of [1, -1]) C.plate(l, s - w * 120, w, 'signSquare', 51);
}
