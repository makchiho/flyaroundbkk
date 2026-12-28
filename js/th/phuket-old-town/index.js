// Phuket's old town: Thalang Road from Yaowarat Road to Thep Krasattri Road, Soi Romanee, and the crossing of Phang Nga and Phuket Road.
// Relied on: plan of the open map (plan.js); Wikipedia "Old Phuket Town"; phuket101.net and thethaiger.com on the bank and the police station.
// Fronts are made up from the vocabulary of the street, not copied from single houses; shops are invented.
import { scooter } from '../patong/grime.js';
import { market } from './market.js';
import { morning } from './morning.js';
import { shrine } from './shrine.js';
import { benchOf, seatsOf } from './cafe.js';
import { bougainvillea } from './vine.js';
import { ROWS } from './plan.js';
import { house, swag, WAY } from './house.js';
import { SHOPS, FRONT, plant, table } from './shops.js';
import { bank, station, tower } from './corner.js';
import { stall } from '../kit/houses.js';
import { worn, SKIN } from './worn.js';
export { place } from './place.js';
const { hypot, atan2, sin, cos, PI, floor, round, max, min, abs } = Math;
const chance = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); }; // prettier-ignore

// ---- colours: wall, trim, wood, stucco flowers ----
const COATS = [
  [0xf0dca0, 0xfbf7ec, 0x2f5a48, 0xffffff], [0xa9cbd8, 0xfbf9f2, 0x2f4f6a, 0xf0d890], [0xe4b4ae, 0xfdf8f0, 0x7a3a3a, 0xffffff], [0xe2b65c, 0xf8f1e0, 0x6a2f22, 0xf8f1e0],
  [0xb4d8c4, 0xfbf9f0, 0x3a7a68, 0xf4e0b0], [0xf4f2ea, 0x8fb4c4, 0x2a6a8a, 0x5a9ab0], [0xe39a7c, 0xf9f1e2, 0x2f5a5a, 0xfdf6e8], [0xc4b2d4, 0xfaf7f4, 0x5a4a78, 0xf0e0f0],
  [0x4f7fae, 0xf4ecda, 0xf0e8d6, 0xf0cf70], [0xf2e8d0, 0xb98a5c, 0x5a3a24, 0xb98a5c], [0x6cbab4, 0xfbf8ee, 0xf4eedc, 0xf8e4b0], [0xc4714e, 0xf6e8cc, 0x3a5a48, 0xf6e8cc],
  [0xcfdc9c, 0xfbfaf0, 0x5a6a34, 0xffffff], [0xb8bcb8, 0xf6f5f0, 0x3a3f42, 0xffffff], [0xf4cfa6, 0xfdf9f0, 0xa8553a, 0xffffff], [0x9c3f34, 0xf2e6cc, 0x2f2a26, 0xe8c070],
  [0xc8dcea, 0xf8f4e4, 0x4a6a9a, 0xf0d890], [0x93b092, 0xf6f1e2, 0x4a3524, 0xf6f1e2], [0xf2d4cc, 0xfaf4ee, 0x8a4a5a, 0xc87a7a], [0xcc9a3a, 0xfaf4e4, 0x3a5a6a, 0xfaf4e4],
  [0xe4dece, 0xf2eee2, 0x6a4a30, 0xd8d0bc], [0x8cc8b0, 0xfdfaf0, 0x7a4a2a, 0xffffff], [0x8aa4b4, 0xf4f2ea, 0x2f3a44, 0xf4f2ea], [0xefe0e8, 0xb8708a, 0x7a4058, 0xb8708a], [0x5a8a70, 0xf4eeda, 0xe8dcc0, 0xf0d890],
  [0xf6e6b8, 0x5a92a0, 0x3a7080, 0x5a92a0],
]; // prettier-ignore
const FLOORS = [[0xd8ccb0, 0x7a2f2a, 0x3f4a50], [0xc4c4bc, 0x2f2f2d, 0xf0ece2], [0xd2b478, 0x3f6a52, 0x9a4a34], [0xe6dcc6, 0x3a5a80, 0xc08a3a], [0xb85a44, 0xe8dcc0, 0x3a3a38], [0xa8bcae, 0x6a3a30, 0xece4d0], [0xe4d6c4, 0x8a5a6a, 0x4a6a6a], [0x8fa8b4, 0xece6d8, 0x7a3a2a]]; // prettier-ignore
// ---- kinds of front. narrow ones for houses of one bay, broad ones from 6.4 m ----
const NARROW = [
  { way: 'arch', up: 'three', round: true, win: 'louvre', rail: 'green', swags: true, top: 'eaves', pil: 'flat' },
  { way: 'beam', up: 'band', win: 'louvre', top: 'eaves' },
  { way: 'arch', up: 'three', win: 'louvre', rail: 'panel', swags: true, top: 'balusters', pil: 'fluted', hood: true },
  { way: 'round', up: 'venetian', win: 'sash', stained: true, top: 'pediment', pil: 'flat', swags: true },
  { way: 'arch', up: 'pairs', win: 'sash', rail: 'white', top: 'scroll', pil: 'fluted' },
  { way: 'beam', up: 'deco', top: 'steps' },
  { way: 'arch', up: 'five', win: 'louvre', rail: 'panel', top: 'eaves', pil: 'flat', swags: true },
  { way: 'round', up: 'three', round: true, win: 'sash', stained: true, rail: 'white', top: 'balusters', pil: 'round', swags: true },
  { way: 'arch', up: 'three', win: 'louvre', rail: 'iron', top: 'eaves', pil: null, hood: true },
  { way: 'twin', up: 'pairs', round: true, win: 'louvre', rail: 'green', top: 'eaves', pil: 'flat' },
  { way: 'beam', up: 'three', win: 'sash', rail: 'panel', top: 'eaves', pil: null },
  { way: 'arch', up: 'loggia', top: 'pediment', pil: 'round', swags: true },
]; // prettier-ignore
const BROAD = [
  { way: 'triple', up: 'three', round: true, win: 'louvre', rail: 'green', swags: true, top: 'pediment', pil: 'fluted' },
  { way: 'columns', up: 'loggia', top: 'balusters', pil: 'round', swags: true },
  { way: 'twin', up: 'three', win: 'louvre', rail: 'panel', swags: true, hood: true, top: 'eaves', pil: 'flat' },
  { way: 'triple', up: 'venetian', win: 'sash', stained: true, top: 'scroll', pil: 'fluted', swags: true },
  { way: 'twin', up: 'five', round: true, win: 'louvre', rail: 'white', top: 'eaves', pil: 'flat' },
  { way: 'beam', up: 'band', win: 'louvre', top: 'eaves' },
  { way: 'columns', up: 'three', round: true, win: 'sash', stained: true, rail: 'green', swags: true, top: 'balusters', pil: 'round' },
  { way: 'twin', up: 'deco', top: 'steps' },
  { way: 'triple', up: 'pairs', win: 'louvre', rail: 'iron', top: 'eaves', pil: 'fluted', hood: true },
  { way: 'arch', up: 'five', win: 'louvre', rail: 'green', swags: true, top: 'balusters', pil: 'flat' },
]; // prettier-ignore
/** all houses, each with its frame, plan and looks */
export function houses() {
  const all = [];
  let n = 0;
  for (const [row, rows] of Object.entries(ROWS)) {
    let was = {};
    rows.forEach(([ax, az, bx, bz, cx, cz, ex, ez, open], i) => {
      const w = hypot(bx - ax, bz - az), r = [(bx - ax) / w, (bz - az) / w], m = [(ax + bx) / 2, (az + bz) / 2], turn = (atan2(-r[1], r[0]) * 180) / PI, f = [-r[1], r[0]]; // prettier-ignore
      const local = (x, z) => [(x - m[0]) * r[0] + (z - m[1]) * r[1], (x - m[0]) * f[0] + (z - m[1]) * f[1]]; // prettier-ignore
      const next = (count, salt, last) => { let k = floor(chance(n + 3.7, salt) * count); if (k === last) k = (k + 1) % count; return k; }; // prettier-ignore
      const L = w > 6.5 ? BROAD : NARROW, kind = next(L.length, 1, was.L === L ? was.kind : -1), coat = next(COATS.length, 2, was.coat), floors = next(FLOORS.length, 4, was.floors); // prettier-ignore
      const [th, zh, en, trade] = SHOPS[(n * 23 + 5) % SHOPS.length], F = FRONT[trade], [colour, trim, shutter, accent] = COATS[coat]; // prettier-ignore
      const live = chance(n, 9) < 0.16; // a house where people only live
      all.push({
        ...L[kind], row, i, n, w, turn, x: m[0], z: m[1], r, f, bl: local(ex, ez), br: local(cx, cz), open, seed: n + 1, colour, trim, shutter, accent,
        within: chance(n, 5) < 0.4 ? [0xf4eedc, 0xe4ecdc, 0xd8e6ea, 0xf0d8c8][n % 4] : undefined,
        tiles: [FLOORS[floors], floor(chance(n, 6) * 4)], roofColour: [0xa8553a, 0x9a4a34, 0xb0644a, 0x8f5a48, 0xa06a50][floor(chance(n, 7) * 5)],
        age: 0.24 + 0.52 * chance(n, 8) ** 1.3, h1: 4.05 + 0.4 * chance(n, 10), h2: 3.45 + 0.5 * chance(n, 11), ceiling: [0xe6ddc8, 0xd8e4dc, 0x6a4a34, 0xf0ead8][floor(chance(n, 12) * 4)],
        shop: { th, zh, en, trade, live, front: live ? (chance(n, 13) < 0.75 ? 'old' : 'shut') : F[floor(chance(n, 14) * F.length)] },
      }); // prettier-ignore
      was = { L, kind, coat, floors };
      n++;
    });
  }
  return all;
}
// Thalang Road as the map has it, and how far a point is from its middle
const ROAD = [[-191.3, 13.7], [-180.7, 14.1], [-7, 24.6], [61.3, 29.5], [169, 37.1], [177.7, 37.7]]; // prettier-ignore
const toRoad = (x, z) => ROAD.slice(1).reduce((least, b, i) => { const a = ROAD[i], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return min(least, hypot(x - a[0] - u * t, z - a[1] - v * t)); }, 1e9); // prettier-ignore
/** z of the middle of Thalang Road at x */
const road = (x) => { let i = 1; while (i < ROAD.length - 1 && ROAD[i][0] < x) i++; const [a, b] = [ROAD[i - 1], ROAD[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }; // prettier-ignore
const KERB = 3.35,
  ROOM = 1.15; // where a foot is off the road; what a round needs: it may drift 0.4 m to either side, and has shoulders // prettier-ignore
/** how far the front of a house is from the middle of Thalang Road, at the nearest */
const strip = (h) => min(...[-0.5, 0, 0.5].map((t) => toRoad(h.x + h.r[0] * h.w * t, h.z + h.r[1] * h.w * t)));
/** the rounds before the houses: [[x, z], [x, z], width], straight pieces as long as the pavement stays wide enough */
export function ways(H) {
  const all = [];
  for (const [row, side] of [
    ['north', -1],
    ['south', 1],
  ]) {
    const L = H.filter((h) => h.row === row).sort((a, b) => a.x - b.x);
    let run = [];
    const close = () => {
      while (run.length) {
        // as many houses as one straight line can pass
        let k = run.length, fit = null; // prettier-ignore
        for (; k && !fit; k--) {
          const some = run.slice(0, k), a = some[0].x - some[0].w / 2, b = some[k - 1].x + some[k - 1].w / 2, far = min(...some.map(strip)) - 0.4, room = far - KERB; // prettier-ignore
          if (room >= ROOM - 0.35 && (k < 2 || b - a < 48))
            fit = { a, b, e: (far + KERB) / 2, width: max(0, min(1.2, room - 0.8)), k };
        }
        if (!fit) return void (run = []);
        if (fit.b - fit.a > 8) all.push([[fit.a, road(fit.a) + side * fit.e], [fit.b, road(fit.b) + side * fit.e], fit.width]); // prettier-ignore
        run = run.slice(fit.k);
      }
    };
    for (const h of L) {
      if (
        strip(h) - 0.4 - KERB < ROOM - 0.35 ||
        (run.length && h.x - h.w / 2 - run[run.length - 1].x - run[run.length - 1].w / 2 > 2)
      )
        close();
      if (strip(h) - 0.4 - KERB >= ROOM - 0.35) run.push(h);
    }
    close();
  }
  return all;
}
const BOARDS = [[0x2a1a12, 0xe8c060], [0xf4ecd8, 0x3a2418], [0x7a1f18, 0xf6e2a8], [0x24483c, 0xf2e6c0], [0x2c4a68, 0xf6f0e0], [0xe8d8b0, 0x7a2f1c]]; // prettier-ignore
// the boards of a shop: over the arch, over the door, or upright at a pillar
function boards(P, H) {
  const { th, zh, en, live } = H.shop, [back, ink] = BOARDS[(H.seed * 5) % BOARDS.length], how = H.seed % 5; // prettier-ignore
  return (g, where, o) => {
    if (live) {
      if (where === 'door') g.at(0, o.y, 0.03, 0, 1, (g) => P.sign(g, [['福星', '和安', '長春', '瑞興', '德源'][H.seed % 5]], 1.15, 0.38, { back: 0x1e1410, ink: 0xe8c060, thick: 0.04 })); // prettier-ignore
      return;
    }
    if (where === 'door') return void g.at(0, o.y, 0.04, 0, 1, (g) => P.sign(g, zh ? [zh] : [en], 1.5, 0.36, { back, ink, thick: 0.04 })); // prettier-ignore
    if (how === 0 && H.way !== 'beam') return void g.at(H.w / 2 - 0.25, 2.25, 0.55, 90, 1, (g) => { P.sign(g, zh ? [zh] : [th], 0.5, zh ? 1.5 : 1.7, { back, ink, night: 0.5, thick: 0.05, upright: !!zh }); g.at(0, 0, 0, 180, 1, (g) => P.sign(g, zh ? [zh] : [th], 0.5, zh ? 1.5 : 1.7, { back, ink, night: 0.5, thick: 0.05, upright: !!zh })); g.ink('metal', 0x2a2c2c).box(0.35, 1.45, 0, 0.7, 0.04, 0.04, { under: true }); }); // prettier-ignore
    const w = min(H.w - 1.1, 1.5 + 0.09 * max(th.length, en.length)), h = 0.5; // prettier-ignore
    g.at(0, o.y, 0.1, 0, 1, (g) => g.tilt(4) && P.sign(g, [th, zh ? `${zh}  ${en}` : en], w, h, { back, ink, night: 0.55, thick: 0.045 })); // prettier-ignore
  };
}

export function build(P) {
  P.skin(SKIN);
  P.flood(0xffd09a, 0.55, 9);
  const H = houses(),
    y = (h) => P.ground(h.x, h.z);
  for (const h of H) h.y = y(h);
  for (const h of H) h.sign = boards(P, h);
  for (const h of H) if (h.shop.trade === 'cafe') h.menu = (g) => P.sign(g, ['โกปี๊ · โอเลี้ยง · เค้ก', 'KOPI · ICED COFFEE · CAKE'], 1.35, 0.62, { back: 0x1c2622, ink: 0xf0ead8, night: 0.4, thick: 0.03 }); // prettier-ignore
  const out = (h, x, z) => [h.x + h.r[0] * x + h.f[0] * z, h.z + h.r[1] * x + h.f[1] * z]; // a point in the frame of a house

  // ---- the houses, those that face each other together in a part; on a phone each side for itself, so that only the one at hand is drawn fine ----
  const facing = { lane: ['west', 'east'], road: ['north', 'south'] }, rest = Object.keys(ROWS).filter((r) => !Object.values(facing).flat().includes(r)); // prettier-ignore
  for (const [name, rows] of P.small
    ? Object.keys(ROWS).map((r) => [r, [r]])
    : [...Object.entries(facing), ...rest.map((r) => [r, [r]])]) {
    const L = H.filter((h) => rows.includes(h.row)).sort(
        rows.some((r) => facing.lane.includes(r)) ? (a, b) => a.z - b.z : (a, b) => a.x - b.x,
      ),
      n = rows.length > 1 ? 5 : P.small ? 4 : 3;
    for (let i = 0; i < L.length; i += n) {
      const some = L.slice(i, i + n);
      P.part(`${name} ${i / n + 1}`, { near: 62, close: 6.5 }, function* (g) {
        const draw = (g, h) =>
          g.at(h.x, h.y, h.z, h.turn, 1, (g) => {
            // each house fine for itself; its neighbours too, or one sees their patterned floors turn plain four metres away
            g.nook((g) => {
              house(g, h);
              g.at(0, h.h1 - 0.34, -1.25, 0, 1, (g) => wayLamp(g, h.shop.live ? 0xffc070 : 0xffd8a0));
              if (g.fine) (before(P, g, h, out), worn(g, h));
            }, 14);
          });
        // on a phone two and two come in full when one stands before them, not the whole row (one and one: more parts than a place may have).
        // On a large screen the plain floors and shelves of the medium model would show
        for (let j = 0; j < some.length; j += 2) {
          const two = (g) => some.slice(j, j + 2).forEach((h) => draw(g, h));
          P.small ? g.nook(two, 9) : two(g);
          yield;
        }
      });
    }
  }

  // ---- Soi Romanee: a floor of small stones from wall to wall ----
  const lane = [[-8.6, 21.5], [-7.2, -14], [-7.4, -18], [-6.6, -34.5], [-5.9, -52], [-4.9, -73], [-4.2, -94], [-4.2, -106], [4.2, -106], [3.7, -91], [3.4, -77], [4.5, -76], [3.5, -62], [1.6, -59], [-0.6, -29], [-0.9, -26.5], [-4.6, 21.5]]; // prettier-ignore
  P.part('lane', { near: 160, solid: false, cast: false }, (g) => {
    P.paving(g, lane, {
      mat: 'setts',
      colour: 0x9a958c,
      lift: 0.05,
      ink: { age: 0.3 },
    });
    // the passage beside the oyster house: worn slabs instead of the lawn of the map
    P.paving(g, [[-0.95, -31.4], [11, -31.4], [11, -24.2], [-1.3, -24.2]], { mat: 'concrete', colour: 0x8f8a80, lift: 0.045, ink: { age: 0.8 }, cell: 2 }); // prettier-ignore
  });

  // ---- the crossing of Phang Nga and Phuket Road ----
  const yb = P.ground(164, 140), ys = P.ground(172, 166); // prettier-ignore
  P.part('old bank', { near: 200, close: 24 }, (g) => (g.move(0, yb, 0), bank(g)));
  P.part('old police station', { near: 200, close: 24 }, (g) => (g.move(0, ys, 0), station(g)));
  P.part('clock tower', { near: 260, close: 30 }, (g) => (g.move(0, ys, 0), tower(g)));

  furnish(P, H, out);
  market(P);
  morning(P, H, out, road);
}
// the lamp that hangs in the covered way
function wayLamp(g, colour) {
  const Q = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // prettier-ignore
  g.solid(false).ink('lamp', colour).loft([[0.1, -0.78], [0.14, -0.42]], Q); // prettier-ignore
  if (g.fine) g.ink('metal', 0x2a2620).box(0, -0.35, 0, 0.02, 0.35, 0.02).loft([[0.17, -0.42], [0.03, -0.32]], Q).box(0, -0.8, 0, 0.2, 0.03, 0.2, { under: true }); // prettier-ignore
  g.solid(true);
}
// what stands before a house, drawn with it: the strip of paving to the road, pots, tables
function before(P, g, h, out) {
  const at = (x, z) => P.ground(...out(h, x, z)) - h.y + 0.045, a = h.w / 2; // prettier-ignore
  g.solid(false);
  if (h.row === 'north' || h.row === 'south') {
    const [d, e] = [-a, a].map((x) => max(0.45, toRoad(...out(h, x, 0)) - 3.1)); // prettier-ignore
    g.ink('slabs', 0x9c958a, { age: 0.4 }).quad(
      [-a, at(-a, d), d],
      [a, at(a, e), e],
      [a, at(a, 0.2), 0.2],
      [-a, at(-a, 0.2), 0.2],
    );
    g.ink('granite', undefined, { age: 0.5 }).beam([-a, at(-a, d) - 0.03, d + 0.06], [a, at(a, e) - 0.03, e + 0.06], 0.14, 0.14, { ends: false }); // prettier-ignore
  }
  g.solid(true);
  const s = h.seed, T = h.shop.trade; // prettier-ignore
  // scooters nose to the kerb before every third house
  if (g.fine && (h.row === 'north' || h.row === 'south') && s % 5 === 0) {
    const n = 2 + (s % 2);
    for (let i = 0; i < n; i++) { const x = (i - n / 2) * 0.72 + 0.4 * (s % 2), z = max(0.45, toRoad(...out(h, x, 0)) - 3.1) + 0.95; g.at(x, at(x, z) - 0.06, z, 188 + 5 * ((s + i * 3) % 4), 1, (g) => scooter(g, [0x8a2a22, 0xd8d4c8, 0x24384e, 0x1e1e20, 0x5a7a72, 0xb8892e][(s + i * 5) % 6])); } // prettier-ignore
  }
  const side = s % 2 ? 1 : -1;
  if (s % 3 !== 1 && !((h.row === 'north' || h.row === 'south') && strip(h) < 5.7)) g.at(side * (a - 0.3), at(side * (a - 0.3), 0.45), 0.48, s * 40, 1, (g) => plant(g, 0.8 + 0.12 * (s % 4), [0x2f5a6a, 0x8a4a2c, 0x3a6a4a, 0xd8d0c0][s % 4], s % 4 === 2 ? 0.8 : 0)); // prettier-ignore
  if (s % 4 === 0) g.at(-side * (a - 0.75), 0.2, -0.75, s * 70, 1, (g) => plant(g, 0.95, [0x8a4a2c, 0x2f5a6a][s % 2]));
  // things in the covered way: tables, a rail of cloth, a bench, a bicycle's worth of clutter
  if ((T === 'cafe' || T === 'food') && !h.shop.live)
    g.at(side * a * 0.42, 0.2, -0.95, 0, 1, (g) => table(g, [0x3a2a1e, 0x8a2a20, 0x2f5a50][s % 3]));
  if (T === 'cloth' && !h.shop.live && g.fine) {
    g.at(-side * a * 0.45, 0.2, -0.95, 0, 1, (g) => {
      g.ink('teak', 0x5a3a24).beam([-0.6, 1.72, 0], [0.6, 1.72, 0], 0.035);
      g.both((g) => g.box(0.6, 0, 0, 0.04, 1.74, 0.04));
      for (let i = 0; i < 5; i++) g.ink('cloth', [0xc8452f, 0x2f6a9a, 0xe0a030, 0x3f8a5a, 0x9a3f7a, 0xe8dcc0][(i + s) % 6]).quad([-0.55 + i * 0.22, 0.55, 0], [-0.34 + i * 0.22, 0.55, 0], [-0.34 + i * 0.22, 1.7, 0], [-0.55 + i * 0.22, 1.7, 0], { p: [0.08, 0.08, 0, 0] }); // prettier-ignore
    });
  }
  if (h.shop.live || T === 'hotel') g.at(side * a * 0.5, 0.2, -WAY + 0.4, 0, 1, (g) => g.ink('teak', 0x5a3a28, { age: 0.3 }).box(0, 0.4, 0, 1.3, 0.05, 0.42, { under: true }).box(0, 0.45, -0.2, 1.3, 0.45, 0.04).both((g) => g.box(0.58, 0, 0, 0.06, 0.4, 0.4))); // prettier-ignore
  // the small red altar of the lord of heaven at a pillar
  if (s % 3 === 0) g.at(-side * (a - 0.24), 1.75, 0.03, 0, 1, (g) => {
    g.ink('lacquer', 0xa81f18).box(0, 0, 0.08, 0.3, 0.36, 0.16, { under: true }).box(0, 0.36, 0.09, 0.4, 0.05, 0.24, { under: true, top: 0.7 }).ink('gold').box(0, 0.05, 0.165, 0.18, 0.24, 0.01); // prettier-ignore
    if (g.close) for (const x of [-0.05, 0, 0.05]) g.ink('teak', 0x8a3a20).box(x, 0.0, 0.2, 0.006, 0.22, 0.006);
  }); // prettier-ignore
}
// lanterns, lamps, stalls, people
function furnish(P, H, out) {
  // red lanterns over the lane and here and there over Thalang Road, on strings from front to front
  const lamps = [], strings = []; // prettier-ignore
  const string = (a, b, y, n) => {
    strings.push([a, b, y]);
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1), sag = 0.55 * 4 * t * (1 - t); // prettier-ignore
      lamps.push([
        a[0] + (b[0] - a[0]) * t,
        y - sag,
        a[1] + (b[1] - a[1]) * t,
        i * 50,
        0.9 + 0.25 * ((i * 3) % 2),
        [0xd8281c, 0xe03a20, 0xe8a020][i % 7 === 3 ? 2 : i % 2],
      ]);
    }
  };
  const across = (h, other) => {
    const o = other.reduce((a, q) => (hypot(q.x - h.x, q.z - h.z) < hypot(a.x - h.x, a.z - h.z) ? q : a));
    return o;
  };
  const W = H.filter((h) => h.row === 'west'), E = H.filter((h) => h.row === 'east'), N = H.filter((h) => h.row === 'north'), S = H.filter((h) => h.row === 'south'); // prettier-ignore
  for (const h of W) { const o = across(h, E); if (hypot(o.x - h.x, o.z - h.z) < 13) string([h.x, h.z], [o.x, o.z], h.y + 6.3 + 0.3 * (h.n % 2), 4); } // prettier-ignore
  N.forEach((h, i) => { if (i % 3 !== 1) return; const o = across(h, S); string([h.x, h.z], [o.x, o.z], h.y + 6.9, 5); }); // prettier-ignore
  // in stretches of seventy metres, so that the far ones hang there with fewer sides
  const hung = new Map(), of = (x, z) => { const k = abs(x) < 14 && z < 20 ? 'l' + floor(z / 70) : 'r' + floor(x / 70); return hung.get(k) || hung.set(k, { lamps: [], strings: [] }).get(k); }; // prettier-ignore
  for (const l of lamps) of(l[0], l[2]).lamps.push(l);
  for (const s of strings) of((s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2).strings.push(s);
  for (const [k, { lamps, strings }] of hung) P.part('lanterns ' + k, { near: 40, ...(P.small && { close: 0 }), solid: false, cast: false }, (g) => {
    for (const [x, y, z, a, k, colour] of lamps) g.at(x, y, z, a, k, (g) => {
      const n = g.fine ? 9 : 4;
      if (!g.fine) return void g.ink('lamp', colour, { glow: 0.5 }).round([[0.1, -0.5], [0.27, -0.28], [0.1, -0.06]], n);
      g.ink('lamp', colour, { glow: 0.5 }).round([[0.1, -0.5], [0.2, -0.44], [0.27, -0.28], [0.2, -0.12], [0.1, -0.06]], n);
      g.ink('gold').round([[0.11, -0.08], [0.11, -0.03], [0, -0.03]], n - 2).round([[0.1, -0.56], [0.11, -0.5]], n - 2).ink('cloth', 0xd8a020, { p: 0.2 }).box(0, -0.86, 0, 0.05, 0.3, 0.05);
    }); // prettier-ignore
    if (!g.fine) return;
    g.ink('metal', 0x2a2a2a);
    for (const [a, b, y] of strings) g.tube(Array.from({ length: 9 }, (_, i) => ((t) => [a[0] + (b[0] - a[0]) * t, y - 0.55 * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t, 0.012])(i / 8)), 3, { caps: false }); // prettier-ignore
  }); // prettier-ignore
  // a lamp in every covered way, brighter where there is a shop
  for (const h of H) {
    const [x, z] = out(h, 0, -1.25);
    P.lamp(x, h.y + 2.9, z, h.shop.live ? 0.16 : 0.32, h.shop.live ? 0xffb060 : 0xffc88a, {
      spark: false,
      r: h.shop.live ? 4 : 6,
    });
  }

  // the lamps that show the corner by night
  for (const [x, z] of [[176.6, 152], [158, 152.4], [176.5, 137], [178.4, 164], [170, 158.4]]) P.lamp(x, P.ground(x, z) + 3.4, z, 0.6, 0xffc890, { spark: false }); // prettier-ignore

  // stalls in the lane and at the mouth of it
  P.part('stalls', { near: 80, close: 18 }, (g) => {
    for (const [x, z, a, goods, cover, colour, s] of [
      [2.0, -68, -90, 'food', 'parasol', 0xd84a3a, 1],
      [2.2, -83, -90, 'fruit', 'awning', 0x3a8a6a, 2],
      [-0.4, -32, -92, 'flowers', 'parasol', 0xe8a030, 3],
      [2.4, -72, -100, 'cloth', 'awning', 0x2f6a9a, 4],
    ])
      // prettier-ignore
      g.nook((g) => g.at(x, P.ground(x, z), z, a, 1, (g) => stall(g, 1.9, { goods, cover, colour, seed: s })), P.small ? 12 : 18);
    // tables of a café out on the stones
    for (const [x, z, a] of [
      [1.6, -64.4, 20],
      [2.0, -73.9, 70],
    ])
      g.at(x, P.ground(x, z), z, a, 1, (g) => table(g, 0x2f5a50));
  });
  // bougainvillea in tubs that has climbed the wall
  for (const [x, z, s] of [
    [-0.55, -37.2, 1],
    [3.9, -61.2, 1.15],
    [-7.0, -16, 0.9],
  ])
    P.part(`vine ${s}`, { near: 45, close: 7 }, (g) => {
      g.at(x, P.ground(x, z), z, s * 90, s, (g) => { g.ink('glaze', 0x3a5a6a, { age: 0.3 }).round([[0.28, 0], [0.4, 0.2], [0.42, 0.6], [0.36, 0.62]], 12); bougainvillea(g, z); }); // prettier-ignore
    });
  // ---- people ----
  // two or three who talk in the covered way, out of the sun and the rain
  for (const h of H) if (h.seed % 6 === 1) { const [x, z] = out(h, -h.w * 0.12, -1.5); P.crowd(x, z, 2 + (h.seed % 2), 0.55, { y: h.y + 0.2 }); } // prettier-ignore
  // guests at the tables in the covered way
  for (const h of H) {
    if (!['cafe', 'food'].includes(h.shop.trade) || h.shop.live) continue;
    const m = h.seed % 2 ? 1 : -1, rows = [], free = []; // prettier-ignore
    for (const a of [80, 260]) {
      const q = (a * Math.PI) / 180, [x, z] = out(h, m * h.w * 0.21 + 0.6 * Math.sin(q), -0.95 + 0.6 * Math.cos(q)); // prettier-ignore
      const row = [x, h.y + 0.2 + 0.45, z, h.turn + a + 180];
      free.push(row);
      if ((h.seed * 7 + a) % 10 >= 3) rows.push(row);
    }
    if (rows.length) P.seat(rows);
    P.chairs(free);
  }
  // and those in the coffee houses, with somebody behind the counter
  for (const h of H) {
    if (h.shop.trade !== 'cafe' || h.shop.live || !['open', 'glass'].includes(h.shop.front)) continue;
    const w = h.w - 0.2, all = seatsOf(h, w).map(([x, y, z, a]) => { const [X, Z] = out(h, x, z - 2.5); return [X, h.y + 0.2 + y, Z, h.turn + a]; }); // prettier-ignore
    P.seat(
      all.filter((_, i) => (h.seed + i) % 4),
      { hours: [8, 22.5] },
    );
    P.chairs(all);
    const [X, Z] = out(h, -benchOf(h) * w * 0.12, -2.5 - 5.2), [lx, lz] = out(h, 0, -5.4); // prettier-ignore
    P.crowd(X, Z, 1, 0.1, { y: h.y + 0.2, turn: h.turn });
    P.lamp(lx, h.y + 2.6, lz, 0.55, 0xffc484, { spark: false });
  }
  shrine(P, [-148.2, 68.5], -94.9);
  // on both pavements, between the kerb and the pillars, and only where there is room for somebody: some fronts stand 2.5 m from the middle of the road
  // The long streets thinner on a phone: what the page holds when one arrives is mostly its people. Once it has been quiet for a while more come, street
  // by street, and none near the eye. The lane is as full as it was from the first moment
  const late = [];
  for (const [a, b, width] of ways(H)) {
    P.walk([a, b], { width, perMetre: P.small ? 0.12 : 0.3 });
    if (!P.small) continue;
    P.walk([a, b], { width, perMetre: 0.08, hours: [0, 0, 'later'] }); // at no hour, for now
    late.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, l: hypot(a[0] - b[0], a[1] - b[1]) / 2 });
  }
  if (late.length) {
    let quiet = 0, last = 0, idle = null; // prettier-ignore
    // the worker has written the rows down: those that count are a copy, in the same order
    const rows = () => P.rows?.people.filter((q) => q.hours?.[2] === 'later'); // prettier-ignore
    P.here?.(() => {
      if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
      import('../../engine.js').then((m) => (idle = m.idle));
    });
    P.tick?.((_, eye) => {
      const now = performance.now() / 1000,
        dt = now - last; // on a slow phone the clock of the game lags behind
      last = now;
      // somebody has just come back: begin anew
      if (dt > 8 || hypot(eye.x, eye.z) > 420) return void ((quiet = 0), rows()?.forEach((q) => (q.hours[1] = 0)));
      if (!idle || (quiet += idle() || quiet > 40 ? dt : 0) < 40) return;
      const R = rows(),
        q = R && late.findIndex((q, i) => R[i] && !R[i].hours[1] && hypot(q.x - eye.x, q.z - eye.z) > q.l + 28);
      if (q >= 0) ((R[q].hours[1] = 24), (quiet = 38)); // one every two seconds
    });
  }
  P.walk(
    [
      [-6.6, 20],
      [-4.2, -14],
      [-3, -40],
      [-1.4, -70],
      [-0.2, -104],
    ],
    { width: 2.6, perMetre: 0.3 },
  );
  P.walk(
    [
      [150, 151.4],
      [170, 152],
      [178.6, 148],
      [179, 120],
    ],
    { width: 1.2, perMetre: 0.05 },
  );
  for (const [x, z, n, turn] of [[-6, -9, 3], [0.4, -60, 4], [1.0, -82, 3, 90], [-2.6, 21, 3], [-90, 19.2, 3], [44, 30.4, 3], [172, 156, 3, 200]]) P.crowd(x, z, n, 1.6, { turn }); // prettier-ignore
  P.sound('market', 0, 2, -50, { r: 45, gain: 0.5 });
  P.sound('market', -90, 2, 18, { r: 60, gain: 0.4 });
  P.point({ id: 'romanee', name: 'Soi Romanee', local: 'ซอยรมณีย์', x: -3, z: -50, r: 6, kind: 'view', about: 'The short lane between Thalang and Dibuk Road, a house to every five metres, each in a colour of its own. The best light comes early.' }); // prettier-ignore
  P.point({ id: 'five-foot-way', name: 'The five-foot way', local: 'หงอคากี่', x: 24, z: 20.5, r: 4, kind: 'view', about: 'The Hokkien name means five feet: a covered way through all the houses of a row, for shade at noon and shelter in the monsoon.' }); // prettier-ignore
  P.point({ id: 'clock-tower', name: 'The clock tower', local: 'หอนาฬิกาเก่า', x: 175.5, z: 162.4, r: 6, kind: 'view', about: 'Built with the police station that watched over the bank across the road. Its roof has the shape of an old police helmet. For decades the tower had no working clock.' }); // prettier-ignore
  P.point({ id: 'old-bank', name: 'The old bank', local: 'ตึกธนาคารเก่า', x: 171, z: 151.4, r: 6, kind: 'door', about: 'The first bank on the island, opened from Penang when tin was at its height. Today a museum of the Peranakan families of Phuket.' }); // prettier-ignore
  P.point({ id: 'lane-stall', name: 'Sweets in the lane', local: 'ขนมในซอย', x: 1.0, z: -68, r: 3, kind: 'food', about: 'O-aew, a jelly of banana and seeds on shaved ice with red beans: you find it nowhere else in Thailand.' }); // prettier-ignore
}
void [round, cos, swag];
