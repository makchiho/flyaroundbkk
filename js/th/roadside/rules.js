// What stands along the roads of a cell, worked out from the roads, the houses and the land alone, so that everybody finds the same things
// in the same places. Pure sums: runs in a worker (worker.js) and in Node (tools/test/roadside.mjs).
//
//   furnish(cell)      all in metres from the middle of the cell, x east, y north
//     mid: [E, N] of its middle in the country, half: half its side, old: true in Bangkok's old area, month: 1..12
//     roads: [{ x, y, w, c, f, g, h, name, left, right }]   g: height of the road at each point, or null; h: how high it stands above that,
//        or null; name: [English, Thai, number] or null; left, right: height of the land 7 m beside it
//     boxes: seven numbers a house: x, y, length, width, angle, height, kind;    cover: n x n kinds of land;   points: [[x, y, kind], ...]
//     trees: x, y of each trunk
//     homes: how many houses the cell has in all;   schools: x, y of each
//     walls: four numbers for each wall of a building with a shape of its own: from x, y to x, y
//     shut(x, y): true where somebody else has furnished the ground
//   -> K: kind of each thing (catalog.js);  rows: 16 numbers each as pile.js takes them, the height still missing: [1] is how far above the
//      ground it stands, [14] = n + 1: it stands as high as thing n, [15] = 1: [1] is a height above the sea
//      wires: [{ how: 'town' | 'open' | 'low', pts: [x, y, lean x, lean y, ...] }],  lamps: [x, y, height, strength, ...]
//      lampOf: for each lamp the stall it belongs to, or -1
//      stalls: [{ row, kind, x, y, a, seed }],  signs: [{ row, block, x, y, say }]     words to be painted when somebody comes near
import { yards } from './yards.js';
import { country } from './country.js';
import { KINDS, TOWN } from './catalog.js';
import { ahead, region } from './towns.js';
import { STANDS, boardFor } from './stands.js';
import { CLOTH, PAINT, BLOOM } from './colours.js';
import { Ground } from './ground.js';
import { Line, dice, from, hash, LINK, ONEWAY, BRIDGE, TUNNEL } from './lines.js';
import { poles, bends, edges, grades, stones, stops, bridge } from './along.js';
import { highway, street } from './life.js';
import { corners, entrances } from './corners.js';
import { shapes } from './solids.js';
const NAMES = KINDS.map((k) => k.name),
  NO = Object.fromEntries(NAMES.map((k, i) => [k, i]));
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  rgb = (c) => [lin((c >> 16) / 255), lin(((c >> 8) & 255) / 255), lin((c & 255) / 255)];

const STOOLS = [0xc8321e, 0x2f6ea8, 0xe0a81c, 0x2f8f5c, 0xd8437a, 0xc8321e];

export function furnish({
  mid,
  half,
  old = false,
  month = 1,
  roads,
  boxes,
  fronts = [],
  homes = boxes.length / 7,
  schools = [],
  walls = [],
  trees = [],
  cover,
  points = [],
  shut,
}) {
  const [ME, MN] = mid,
    K = [],
    R = [],
    C = {
      ME,
      MN,
      half,
      old,
      month,
      points,
      where: region(ME, MN),
      wires: [],
      stalls: [],
      signs: [],
      lamps: [],
      lampOf: [], // lamp -> which of the stalls it belongs to
      temples: [],
      ground: new Ground(half, cover, shut),
      lines: roads.map((l, i) => new Line(l, i, ME)).filter((l) => l.len > 1 && !(l.f & TUNNEL)),
    },
    g = C.ground;
  C.spans = C.lines.filter((l) => l.f & BRIDGE);
  C.decks = C.lines.filter((l) => l.h);
  C.lines = C.lines.filter((l) => !l.h);
  for (const l of C.lines) for (let k = 1; k < l.x.length; k++) g.road(l.x[k - 1], l.y[k - 1], l.x[k], l.y[k], l.half);
  for (let b = 0; b < boxes.length; b += 7) {
    // a house that stands alone has its fence 1.1 m from the road, at most 5.5 m from its walls (js/mod/signs.js)
    g.house(boxes[b], boxes[b + 1], boxes[b + 2], boxes[b + 3], boxes[b + 4], boxes[b + 6] === 1 ? 5 : 0);
    if (boxes[b + 6] === 7) C.temples.push([boxes[b], boxes[b + 1]]);
  }
  for (let k = 0; k < walls.length; k += 4) g.wall(walls[k], walls[k + 1], walls[k + 2], walls[k + 3]);
  for (let k = 0; k < trees.length; k += 2) g.tree(trees[k], trees[k + 1]);
  C.houses = homes;
  C.town = old || C.houses >= TOWN; // or a village
  C.seat = hash(Math.floor(ME / 9000), Math.floor(MN / 9000)); // one number for a whole town
  // chance for a place: the same for all who look, whatever cell it is reckoned from
  C.dice = (x, y, size, what) => dice(Math.floor((ME + x) / size), Math.floor((MN + y) / size), what);
  C.put = (name, x, y, a, { size = 1, v = 0, col = 0xffffff, lean = null, up = 0, level = -1, sea = false } = {}) => {
    const s = Array.isArray(size) ? size : [size, size, size],
      h = hash(x * 10, y * 10, 9);
    if (name === 'bin' && !C.town && h < 0.7) name = 'tyreBin';
    // every third scooter carries something, every second table has stools of its own colour
    if (name === 'scooter' && h < 0.4) name = h < 0.18 ? 'scooterBox' : 'scooterBasket';
    if (name === 'tables' && col === 0xffffff) col = STOOLS[Math.floor(h * STOOLS.length)];
    K.push(NO[name]);
    R.push(
      x,
      up,
      -y,
      a,
      s[0],
      lean ? -s[1] : s[1],
      s[2],
      v,
      ...rgb(col),
      hash(x * 10, y * 10, 5),
      lean ? lean[0] : 0,
      lean ? lean[1] : 0,
      level + 1,
      sea ? 1 : 0,
    );
    return K.length - 1;
  };
  // a sign with words of its own
  C.say = (name, block, x, y, a, say, more) => C.signs.push({ row: C.put(name, x, y, a, more), block, x, y, say });
  // a plate for drivers going along the line (way 1) or against it (-1), at their left hand
  C.plate = (l, s, way, name, v, off = 1.1, more = {}) => {
    if (s < 3 || s > l.len - 3) return false;
    const [x, y, t] = l.at(s, way * (l.half + off));
    if (!g.claim(x, y, 0.35, 0.5)) return false;
    C.put(name, x, y, t - (way * Math.PI) / 2, { v, ...more });
    return true;
  };
  C.stall = (row, kind, x, y, a, seed) => {
    C.stalls.push({ row, kind, x, y, a, seed });
    for (const [u, w, h, p] of STANDS[kind].lamps) {
      C.lampOf[C.lamps.length / 4] = C.stalls.length - 1;
      C.lamps.push(...from(x, y, a, u, -w), h, p);
    }
  };
  C.stand = (name, x, y, a, D, more = {}) => {
    const n = C.put(name, x, y, a, { v: boardFor(name, D), col: D.pick(CLOTH), ...more });
    C.stall(n, name, x, y, a, Math.floor(D() * 1e6));
    return n;
  };
  C.ahead = (x, y, a) => ahead(ME + x, MN + y, Math.cos(a), Math.sin(a));

  join(C);
  medians(C);
  station(C);
  market(C);
  temples(C);
  if (!old) country(C, boxes, schools);
  for (const l of C.decks) bridge(C, l);
  for (const l of C.lines) {
    if (l.f & BRIDGE) {
      bridge(C, l);
      continue;
    }
    poles(C, l);
    if (l.c > 6.5) continue;
    if (!old) {
      bends(C, l);
      edges(C, l);
      grades(C, l);
      stones(C, l);
    }
    if (l.c < 0.5) continue;
    stops(C, l);
    if (l.lit) street(C, l);
    else highway(C, l);
  }
  corners(C);
  if (!old) (entrances(C), yards(C, boxes, fronts));
  return {
    K: Uint16Array.from(K),
    rows: Float32Array.from(R),
    wires: C.wires,
    stalls: C.stalls,
    signs: C.signs,
    lamps: Float32Array.from(C.lamps),
    lampOf: Int32Array.from({ length: C.lamps.length / 4 }, (_, i) => C.lampOf[i] ?? -1),
  };
}
/** For worker.js. shut(E, N): true where a place made by hand has furnished the ground */
export function answer({ cell }, shut) {
  const [E, N] = cell.mid,
    reply = inSquares(furnish({ ...cell, shut: shut && ((x, y) => shut(E + x, N + y)) }));
  reply.solid = shapes(NAMES, reply.K, reply.rows, 16);
  return { reply, move: [reply.K, reply.rows, reply.lamps, ...Object.values(reply.solid)].map((a) => a.buffer) };
}

// where roads meet: C.junctions = [{ x, y, best: class of the widest, arms: [{ l, s, way: 1 along the line, -1 back, end }] }]
function join(C) {
  const meet = new Map();
  for (const l of C.lines)
    for (let k = 0; k < l.x.length; k++) {
      const q = Math.round(l.x[k] * 2) + ',' + Math.round(l.y[k] * 2),
        end = k === 0 || k === l.x.length - 1;
      if (!meet.has(q)) meet.set(q, { x: l.x[k], y: l.y[k], arms: [] });
      const { arms } = meet.get(q);
      if (k > 0) arms.push({ l, s: l.d[k], way: -1, end });
      if (k < l.x.length - 1) arms.push({ l, s: l.d[k], way: 1, end });
    }
  C.junctions = [...meet.values()].filter((m) => m.arms.length > 2 && Math.max(Math.abs(m.x), Math.abs(m.y)) < C.half - 2);
  for (const m of C.junctions) {
    m.best = Math.min(...m.arms.map((a) => a.l.c));
    for (const a of m.arms) if (!a.l.joins.some((j) => j.m === m)) a.l.joins.push({ s: a.s, m });
  }
}

// the strip between two carriageways: barriers where it is narrow, flowers and clipped trees where it is wide, now and then a gap to turn
function medians(C) {
  const { ground: g, put } = C;
  for (const l of C.lines) {
    if (!(l.f & ONEWAY) || l.f & (LINK | BRIDGE) || l.c > 4.5) continue;
    l.gap = [];
    for (let s = 4; s < l.len; s += 8) {
      let w = 0;
      for (let q = 0.8; q < 24 && !w; q += 0.8) {
        const p = g.look(...l.at(s, -(l.half + q)));
        if (p < 0 || p & 2) break;
        if (p & 1) w = q;
      }
      l.gap.push(w > 1 ? w : 0);
    }
  }
  for (const l of C.lines) {
    if (!l.gap || Math.cos(l.at(l.len / 2)[2]) <= 0) continue; // one of the two does the planting
    let bar = -9;
    for (let s = 3; s < l.len - 3; s += 2) {
      const w = l.gapAt(s),
        [x, y, t] = l.at(s, -(l.half + w / 2)),
        D = C.dice(x, y, 1, 3),
        n = Math.floor(s / 2);
      if (!w || !l.clear(s, 9)) continue;
      const turn = s % 1300;
      if (turn > 600 && turn < 640) {
        if (turn < 602) C.plate(l, s - 60, 1, 'signSquare', 45);
        continue;
      }
      if (w < 1.9) {
        if (s - bar >= 4) {
          const [jx, jy, a, long] = l.piece(s - 2, s + 2, -1, l.half + w / 2);
          put('jersey', jx, jy, a, { size: [long / 3, 1, 1] });
          bar = s;
        }
        continue;
      }
      if (w < 9)
        for (const q of [0.12, w - 0.12]) {
          const [kx, ky, a, long] = l.piece(s - 1, s + 1, -1, l.half + q);
          put('kerb', kx, ky, q < 1 ? a : a + Math.PI, { size: [long / 2, 1, 1], col: l.lit ? 0xd8301c : 0x1b1c1e });
        }
      const style = Math.floor(C.dice(x, y, 700, l.seed)() * 4);
      if (style === 0)
        n % 2 ||
          put('bougain', x, y, t + D.in(-0.3, 0.3), { size: D.in(0.8, 1.15), col: BLOOM[Math.floor(hash(l.seed, 1) * 3)] });
      else if (style === 1)
        n % 5 || put(n % 10 ? 'topiary' : 'bougain', x, y, t + D() * 6, { size: D.in(0.85, 1.15), col: BLOOM[1] });
      else if (style === 2 && w < 7) put('hedge', x, y, t, { size: [1, D.in(0.9, 1.05), Math.min(1.8, w / 2.4)] });
      else n % 4 || put('bougain', x, y, t + D() * 6, { size: D.in(0.7, 1.3), col: BLOOM[Math.floor(D() * 6)] });
    }
  }
}

// a petrol station with its shop, coffee and toilets: where the map has one, else by chance every few kilometres
function station(C) {
  const { ground: g } = C,
    lucky = C.dice(0, 0, 1250, 11).is(C.old ? 0.1 : C.town ? 0.6 : 0.3),
    known = C.points.filter((p) => p[2] === 4),
    wish = [];
  for (const l of C.lines) {
    if (l.c > 4.5 || l.c < 0.5 || l.f & (LINK | BRIDGE)) continue;
    for (let s = 40; s < l.len - 40; s += 16) {
      const [x, y] = l.at(s),
        near = Math.min(...known.map((p) => Math.hypot(p[0] - x, p[1] - y)));
      if (known.length) near < 90 && wish.push([near, l, s]);
      else if (l.c < 3.5 && lucky) wish.push([hash(C.ME + x, C.MN + y, 12), l, s]);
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
      C.station = [cx, cy];
      return;
    }
  }
}

// a market: two rows of tents with an aisle between them and strings of bulbs over it
const WARES = ['vegStand', 'fishStand', 'vegStand', 'clothStand', 'trinkets', 'cartGrill', 'cartSweets', 'cartFried', 'cartRoti', 'cartBalls', 'vegStand', 'cartDrinks']; // prettier-ignore
function market(C) {
  const { ground: g, put } = C,
    known = C.points.filter((p) => p[2] === 5),
    n = 7;
  if (!known.length && (C.houses < 160 || !C.dice(0, 0, 1250, 19).is(C.town ? 0.4 : 0.65))) return;
  const wish = [];
  for (const l of C.lines) {
    if (l.c < 2.5 || l.c > 6.5 || !l.lit || l.f & (LINK | BRIDGE)) continue;
    for (let s = 20; s < l.len - 20; s += 9) {
      const [x, y] = l.at(s);
      wish.push([
        known.length ? Math.min(...known.map((p) => Math.hypot(p[0] - x, p[1] - y))) : hash(C.ME + x, C.MN + y, 20),
        l,
        s,
      ]);
    }
  }
  wish.sort((a, b) => a[0] - b[0]);
  for (const [, l, s] of wish.slice(0, 240)) {
    if (!l.clear(s, 18)) continue;
    for (const side of [1, -1]) {
      const [cx, cy, a] = l.beside(s, side, l.half + 2.2 + 5);
      if (!g.lot(cx, cy, a, n * 2.8, 9.6)) continue;
      const D = dice(C.ME + cx, C.MN + cy, 21);
      g.take(cx, cy, 11);
      for (let i = 0; i < n; i++)
        for (const r of [-1, 1]) {
          const b = r > 0 ? a : a + Math.PI, // the fronts look at the aisle
            [x, y] = from(cx, cy, a, (i - (n - 1) / 2) * 2.72, r * 3);
          put('tent', x, y, a, { col: D.pick(CLOTH) });
          C.stand(D.pick(WARES), ...from(x, y, b, 0, 0.1), b, D);
        }
      // strings of bulbs from tent to tent across the aisle, a little askew
      for (let i = -3; i < 4; i++) {
        const [x, y] = from(cx, cy, a, i * 2.72 + 1.36, 0);
        if (i < 3) put('festoon', x, y, a + Math.PI / 2 + (i % 2 ? 0.32 : -0.32), { up: 2.75, size: 0.62 });
        if (i % 2 === 0) C.lamps.push(x, y, 2.5, 0.2);
      }
      // what stands about between the stands, and where one sits down with what one has bought
      for (let i = -3; i < 3; i++)
        for (const r of [-1, 1]) {
          const kind = D.pick(['crates', 'icebox', 'jugs', 'stools', 'trash', 'crates', '', '']);
          if (kind)
            put(kind, ...from(cx, cy, a, i * 2.72 + 1.36, r * 1.95), a + (r > 0 ? 0 : Math.PI), {
              col: D.pick(CLOTH),
              size: 0.7,
            });
        }
      for (const i of [-2, 0, 2])
        if (D.is(0.75))
          put('tables', ...from(cx, cy, a, i * 2.72 + D.in(-0.5, 0.5), D.in(-0.3, 0.3)), a + D.in(-0.2, 0.2), { size: 0.92 });
      for (let i = 0; i < 9; i++)
        put(i % 3 ? 'litter' : 'leaves', ...from(cx, cy, a, D.in(-9, 9), D.in(-1.6, 1.6)), D() * 6, { size: D.in(0.6, 1) });
      put('spirit', ...from(cx, cy, a, n * 1.36 + 2.4, -3), a);
      for (let i = 0; i < 6; i++)
        put('scooter', ...from(cx, cy, a, -n * 1.36 - 1 - i * 0.75, -3.4), a + Math.PI / 2 + D.in(-0.1, 0.1), {
          col: D.pick(PAINT),
        });
      put('trash', ...from(cx, cy, a, n * 1.36 + 2, 3), a);
      C.market = [cx, cy];
      return;
    }
  }
}

// flags lead to a temple that lies near the road, and now and then there is a fair
function temples(C) {
  const { ground: g, put } = C,
    done = [];
  for (const [tx, ty] of C.temples) {
    if (done.length > 5 || done.some((d) => Math.hypot(d[0] - tx, d[1] - ty) < 200)) continue;
    let best = null,
      near = 130;
    for (const l of C.lines)
      if (l.c > 1.5 && l.c < 6.5 && !(l.f & BRIDGE))
        for (let s = 5; s < l.len; s += 10) {
          const [x, y] = l.at(s),
            d = Math.hypot(x - tx, y - ty);
          if (d < near) [near, best] = [d, [l, s]];
        }
    if (!best) continue;
    done.push([tx, ty]);
    const [l, s] = best,
      D = dice(C.ME + tx, C.MN + ty, 31),
      fair = D.is(0.3),
      nation = D.is(0.5);
    for (let q = -54; q <= 54; q += 6)
      for (const side of [1, -1]) {
        if (s + q < 2 || s + q > l.len - 2) continue;
        const [x, y, a] = l.beside(s + q, side, l.half + 1);
        if (g.claim(x, y, 0.3)) put('flag', x, y, a, { v: fair ? 14 : nation && (q / 6) & 1 ? 13 : 12 });
        if (fair && s + q + 6 < l.len) put('pennants', ...l.at(s + q + 3, side * (l.half + 1)).slice(0, 2), a, { up: 3.5 });
      }
    if (fair && l.half < 3.4 && s - 50 > 5) {
      const [x, y, t] = l.at(s - 50);
      put('fairArch', x, y, t - Math.PI / 2);
    }
  }
}

// All things in the order of the squares they stand in, as pile.js wants to look through them
const SQUARE = 160; // metres
function inSquares(o) {
  const n = o.K.length,
    by = new Map();
  for (let i = 0; i < n; i++) {
    const q = Math.floor(o.rows[i * 16] / SQUARE) * 1000 + Math.floor(o.rows[i * 16 + 2] / SQUARE);
    by.has(q) ? by.get(q).push(i) : by.set(q, [i]);
  }
  const K = new Uint16Array(n),
    rows = new Float32Array(n * 16),
    place = new Uint32Array(n),
    blocks = [];
  let k = 0;
  for (const l of by.values()) {
    let [x0, x1, z0, z1, range] = [1e9, -1e9, 1e9, -1e9, 0];
    const from = k;
    for (const i of l) {
      const x = o.rows[i * 16],
        z = o.rows[i * 16 + 2];
      rows.set(o.rows.subarray(i * 16, i * 16 + 16), k * 16);
      K[k] = o.K[i];
      place[i] = k++;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
      range = Math.max(range, KINDS[o.K[i]].range);
    }
    blocks.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, from, to: k, range });
  }
  // what stands on another thing, and the lists that name a row, follow
  for (let i = 0; i < n; i++) if (rows[i * 16 + 14]) rows[i * 16 + 14] = place[rows[i * 16 + 14] - 1] + 1;
  for (const l of [o.stalls, o.signs]) for (const s of l) s.row = place[s.row];
  return { ...o, K, rows, blocks };
}
