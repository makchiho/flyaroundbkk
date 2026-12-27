// The life beside a road: on the open highway the stands of the season, boards, shrines and rice laid out to dry; between houses the carts,
// tables, scooters and the small things in front of every shop.
import { FRUIT } from './towns.js';
import { dice, from, hash, LINK, UNPAVED, TRACK } from './lines.js';
import { CLOTH, PAINT, BLOOM } from './colours.js';
import { PAVE } from './catalog.js';
// is the land beside the road as high as the road? What is built there would stand in a pit or on a bank
const level = (l, side, s) => !l.left || Math.abs(l.value(side > 0 ? l.left : l.right, s) - l.value(l.g, s)) < 0.7;
const CROP = 4,
  PADDY = 5;
export function highway(C, l) {
  if (l.f & (LINK | TRACK)) return;
  const { ground: g, put } = C,
    big = l.c < 3.5,
    sealed = !(l.f & UNPAVED);
  if (l.c < 5.5 && sealed)
    for (let s = 25; s < l.len - 25; s += 25) {
      const [x, y] = l.at(s),
        D = C.dice(x, y, 25, 51),
        k = g.land(x, y),
        side = D.is(0.5) || l.gap ? 1 : -1;
      if (D.is(k === PADDY || k === CROP || k === 10 ? 0.07 : 0.03) && l.clear(s, 15))
        for (const w of [1, -1]) {
          const [px, py, a] = l.beside(s, w, l.half + 1.25);
          if (!g.free(px, py, 0.8)) continue;
          put('culvert', px, py, a);
          for (const u of [-1.6, 1.6]) put('guide', ...from(px, py, a, u, 0.1), a);
        }
      if (big && D.is(0.035)) {
        const [px, py, , t] = l.beside(s, side, l.half + 15);
        if (g.lot(px, py, t, 10, 6))
          (g.take(px, py, 5), put('billboard', px, py, t - (side * Math.PI) / 2 + side * 0.3, { v: Math.floor(D() * 8) }));
      } else if (D.is(0.012)) {
        const [px, py, , t] = l.beside(s, side, l.half + 5);
        if (g.claim(px, py, 1.6)) put('billSmall', px, py, t - (side * Math.PI) / 2 + side * 0.35, { v: Math.floor(D() * 8) });
      }
      if (D.is(0.008)) {
        const [px, py, a] = l.beside(s, side, l.half + 9);
        if (g.lot(px, py, a, 11, 9)) {
          g.take(px, py, 5);
          put('treeShrine', px, py, a, { size: D.in(0.85, 1.2) });
          put(D.is(0.6) ? 'spirit' : 'spiritOld', ...from(px, py, a, 3.6, -2.4), a);
        }
      }
      // wild beasts, falling stones, slow down
      if (k === 1 && D.is(0.018)) {
        const large = l.c < 4.5 && D.is(0.6);
        C.plate(l, s, side, large ? 'signBig' : 'signWarn', D.is(0.75) ? (large ? 60 : 24) : large ? 62 : 32, 1.7);
      } else if (D.is(0.01)) C.plate(l, s, side, 'signWarn', D.pick([25, 31, 40, 35]), 1.4);
      else if (l.c < 4.5 && D.is(0.03)) C.plate(l, s, side, 'signRound', l.c < 2.5 ? 3 : 2, 1.4);
    }
  if (l.c < 4.5) for (let s = 50; s < l.len - 50; s += 90) trade(C, l, s, big);
  // the harvest: rice on the road's edge, cane on its way to the mill
  if ([11, 12, 1, 4, 5].includes(C.month) && l.c > 3.5 && l.c < 5.5 && sealed)
    for (let s = 12; s < l.len - 12; s += 8) {
      const [x, y] = l.at(s);
      if (g.land(x, y) !== PADDY || !C.dice(x, y, 60, 57).is(0.12) || !l.clear(s, 12)) continue;
      const [px, py, a] = l.beside(s, C.dice(x, y, 200, 3).is(0.5) ? 1 : -1, l.half + 1.35);
      if (!g.free(px, py, 0.9)) continue;
      put('riceDry', px, py, a);
      if (C.dice(x, y, 4, 58).is(0.2)) put('sacks', ...from(px, py, a, 0, 1.9), a);
    }
  if ([12, 1, 2, 3, 4].includes(C.month) && ['west', 'centre', 'isan'].includes(C.where) && l.c < 4.5)
    for (let s = 60; s < l.len - 60; s += 120) {
      const [x, y] = l.at(s),
        D = C.dice(x, y, 120, 59);
      if (g.land(x, y) !== CROP || !D.is(0.12)) continue;
      const [px, py, , t] = l.beside(s, 1, l.half + 2.6);
      if (g.free(px, py, 1.5) && g.free(...from(px, py, t, 4, 0), 1.4))
        (g.take(px, py, 4.5), put('caneTruck', px, py, t, { col: D.pick([0xd8a01c, 0x2f6ea8, 0xc8321e, 0x2f8f5c]) }));
    }
}
// stands of one trade keep together: a row of fruit, of baskets, of rice in bamboo
function trade(C, l, s, big) {
  const { ground: g, put } = C,
    [x, y] = l.at(s),
    D = C.dice(x, y, 90, 53);
  if (!D.is(big ? 0.09 : 0.045) || !l.clear(s, 45)) return;
  const side = D.is(0.5) || l.gap ? 1 : -1,
    name = C.dice(x, y, 6000, 7).pick(FRUIT[C.where]),
    n = 2 + Math.floor(D() * 4);
  for (let i = 0; i < n; i++) {
    const [px, py, a] = l.beside(s + (i - n / 2) * 7, side, l.half + 4.6);
    if (!g.claim(px, py, 1.9, 2.6)) continue;
    C.stand(name, px, py, a, D);
    if (D.is(0.3)) put('jars', ...from(px, py, a, 2.9, 0.7), a);
  }
  const [qx, qy, b] = l.beside(s - (n / 2 + 1.6) * 7, side, l.half + 2.4);
  if (g.claim(qx, qy, 1.3, 2.6)) put(D.is(0.4) ? 'fruitTruck' : 'pickup', qx, qy, b, { col: D.pick(PAINT) });
}

// What people set down before their shops, up against the wall or by the kerb, and what lies about under it. Things of one trade keep
// company: where somebody cooks there are stools, jugs and a corner to wash up in.
const TRADES = [
  ['washing', 'stools', 'jugs', 'puddle', 'crates', 'icebox', 'charcoal'],
  ['pots', 'potsHerbs', 'corner', 'pots', 'laundry', 'waterBox'],
  ['sundries', 'crates', 'jugs', 'icebox', 'aboard', 'topUp'],
  ['pots', 'potsLotus', 'whips', 'aboard', 'pots', 'bench'],
  ['potsHerbs', 'laundry', 'corner', 'jars', 'pots', 'trash'],
];
const WIDTH = {
    pots: 1,
    potsHerbs: 0.8,
    potsLotus: 0.75,
    washing: 1.1,
    stools: 0.95,
    laundry: 1.05,
    sundries: 1,
    jugs: 1.1,
    corner: 0.95,
    jars: 0.95,
    bench: 0.85,
    whips: 0.9,
  }, // half as long as they are, with room to pass
  DEEP = { washing: 0.55, corner: 0.42, laundry: 0.4, puddle: 0.5 };
// What the people of a house set out before their fence, on the metre that is left beside the lane. Every nine metres somebody else lives, with
// habits of their own: one gardens, one hangs out washing, one has scooters, one sits outside in the evening
const HOMES = [
  ['pots', 'bougain', 'potsHerbs', 'planter', 'pots'],
  ['laundry', 'jars', 'pots', 'jugs'],
  ['scooter', 'scooter', 'pots', 'scooter', 'bin', 'potsHerbs'],
  ['corner', 'pots', 'scooter', 'potsLotus'],
  ['bougain', 'planter', 'bougain', 'trash'],
  ['jars', 'potsHerbs', 'crates', 'laundry'],
  [], // nobody at home
];
// returns how far along the lane it is taken now
function household(C, l, at, side) {
  const { ground: g, put } = C,
    [x, y] = l.at(at, side * (l.half + 3)),
    home = C.dice(x, y, 9, 77),
    D = dice(C.ME + x, C.MN + y, 78),
    habit = HOMES[Math.floor(home() * HOMES.length)],
    kind = habit[Math.floor(D() * habit.length)];
  if (!kind || !D.is(0.85)) return at;
  const size = { bougain: 0.62, jars: 0.72, corner: 0.85, planter: 0.75, laundry: 0.9 }[kind] || 0.85,
    half = (WIDTH[kind] || { scooter: 0.95, bougain: 1.1 }[kind] || 0.45) * size,
    // where there is a pavement, on its far side: nobody hangs washing on a kerb
    walk = C.old || l.f & 460 || !(C.town || l.c < 3.5) ? 0 : PAVE[Math.round(l.c)] || 0,
    [px, py, a] = l.beside(at + half, side, l.half + (walk ? walk + 0.75 : 0.52));
  // the metre is narrower than the squares of the plan, so only its middle is asked, from end to end
  if (at + half * 2 > l.len - 4 || g.trunk(px, py) || g.shut?.(px, py)) return at;
  if (
    ![-half, 0, half].every(
      (u) => !(g.look(...from(px, py, a, u, 0)) & (walk ? 7 : 3)) && g.alone(...from(px, py, a, u, 0), 0.32),
    )
  )
    return at;
  for (const u of [-half * 0.6, half * 0.6]) g.take(...from(px, py, a, u, 0), Math.max(0.35, half * 0.5));
  const col = kind === 'scooter' ? D.pick(PAINT) : kind === 'bin' ? D.pick([0x2f8f5c, 0xf2c21c, 0x2f6ea8]) : D.pick(BLOOM);
  put(kind, px, py, a + (kind === 'scooter' && D.is(0.5) ? Math.PI : D.in(-0.05, 0.05)), { size: size * D.in(0.92, 1.05), col });
  return at + half * 2 + D.in(0.3, 1.6);
}
function fronts(C, l) {
  const { ground: g, put, town } = C;
  for (const side of [1, -1])
    for (let s = 5; s < l.len - 4;) {
      const [x, y] = l.at(s, side * (l.half + 1)),
        D = dice(C.ME + x, C.MN + y, 69),
        at = s;
      s += D.in(2.6, town ? 6 : 9);
      if (!l.clear(at, l.half + 5) || (side < 0 && l.gapAt(at))) continue;
      // how far off is the wall? A fence before a garden leaves half a metre
      let wall = 0,
        yard = false;
      for (let d = 0.9; d < 7 && !wall && !yard; d += 0.35) {
        const p = g.look(...l.at(at, side * (l.half + d)));
        if (p & 2) wall = d;
        else if (p & 4) yard = true;
        else if (p) break;
      }
      // dead leaves gather along a fence, weeds in the joint below a wall
      const low = wall ? Math.min(wall - 0.15, 2.2) : 0.9,
        [lx, ly, la] = l.beside(at + 1.2, side, l.half + low);
      if ((wall || yard) && D.is(yard ? 0.5 : 0.35) && g.look(lx, ly) === 0 && !g.shut?.(lx, ly))
        put(yard ? (D.is(0.6) ? 'leaves' : 'weeds') : D.pick(['weeds', 'weeds', 'litter', 'leaves']), lx, ly, la, {
          size: D.in(0.7, 1.15),
        });
      if (!wall) {
        const back = l.beside(at, side, l.half + 0.55);
        if (yard || g.home(back[0], back[1], back[2], 12)) s = Math.max(s, household(C, l, at, side));
        continue;
      }
      if (wall < 0.95) continue;
      // one trade for some eight metres of wall: the same shop
      const [bx, by] = l.at(at, side * (l.half + wall)),
        trade = TRADES[Math.floor(C.dice(bx, by, 9, 73)() * TRADES.length)],
        kind = D.pick(trade),
        half = WIDTH[kind] || 0.5,
        deep = DEEP[kind] || 0.3,
        off = Math.min(wall - deep - 0.12, 2.3 - deep),
        [px, py, a] = l.beside(at, side, l.half + Math.max(deep + 0.15, off));
      if (!D.is(town ? 0.72 : 0.5)) {
        if (D.is(0.4)) {
          const [ox, oy, t] = l.beside(at, side, l.half + D.in(-1.3, 0.8));
          if (!g.shut?.(ox, oy))
            put(D.pick(['oil', 'oil', 'litter', 'puddle']), ox, oy, t + D.in(-0.4, 0.4), { size: D.in(0.7, 1.2) });
        }
        continue;
      }
      if (kind === 'puddle') {
        put('puddle', px, py, a, { size: D.in(0.6, 1) });
        continue;
      }
      // long and thin: it wants its ends free, but not a circle
      const thin = Math.min(0.35, deep);
      if (g.trunk(px, py) || g.shut?.(px, py)) continue;
      // the plan knows walls to the metre only: a hand's breadth nearer to the road is asked, along the whole length
      const open = (u) => {
        const [ex, ey] = from(px, py, a, u, 0);
        return g.alone(ex, ey, thin) && !(g.look(ex, ey) & 5) && !(g.look(...from(px, py, a, u, -0.55)) & 6);
      };
      if (![0, -half * 0.9, half * 0.9].every(open)) continue;
      for (const u of [-half * 0.6, half * 0.6]) g.take(...from(px, py, a, u, 0), half * 0.5);
      put(kind, px, py, a + D.in(-0.06, 0.06), { col: D.pick(CLOTH), size: D.in(0.9, 1.06), v: Math.floor(D() * 14) });
      if (D.is(0.3)) s = Math.max(s, at + half + 1.4);
    }
}
const CARTS = ['cartGrill', 'cartBalls', 'cartNoodle', 'cartFruit', 'cartDrinks', 'cartRoti', 'cartSweets', 'cartFried', 'cartSquid', 'garlandStand', 'lottery', 'cartInsects'], // prettier-ignore
  YARD = ['somtam', 'tyreShop', 'curryStand', 'somtam', 'spirit', 'spirit', 'fruitStand', 'coconutStand', 'treeShrine'];
// Before rows of shops somebody always cooks: from first light porridge, fried dough and coffee, later the day's or the night's trade of the same spot.
// One such place every eighty metres or so on each side: one or two carts at the kerb, tables along the pavement beside them
const COOKS = ['cartNoodle', 'cartNoodle', 'cartRoti', 'cartSquid', 'cartNoodle', 'cartInsects'];
export function cooks(C, l) {
  if (!C.town || l.f & (LINK | TRACK) || l.c < 1.5 || l.c > 5.6) return;
  const g = C.ground,
    off = l.half + (l.c < 4.5 ? 1.35 : 1.1);
  for (const side of [1, -1]) {
    const D = dice(C.ME + l.at(0, side * off)[0], C.MN + l.at(0, side * off)[1], 89);
    for (let s = D.in(9, 45); s < l.len - 12; s += D.in(62, 112)) {
      // the first free spot from here on, before a wall
      let spot = null;
      for (let t = s; t < Math.min(s + 34, l.len - 12) && !spot; t += 2.1) {
        const [x, y, a] = l.beside(t, side, off);
        if (l.clear(t, l.half + 7) && !(side < 0 && l.gapAt(t)) && g.home(x, y, a, 10) && g.claim(x, y, 0.72, 1.25))
          spot = [t, x, y, a];
      }
      if (!spot) continue;
      const [t, x, y, a] = spot,
        first = D.pick(COOKS);
      C.stand(first, x, y, a, D);
      let u = t + 3;
      if (D.is(0.6)) {
        const [px, py, b] = l.beside(u, side, off);
        if (g.claim(px, py, 0.72, 1.25)) (C.stand(D.pick(COOKS.filter((k) => k !== first)), px, py, b, D), (u += 3));
      }
      for (let k = 0, n = 2 + Math.floor(D() * 2); k < n; k++, u += 2.1) {
        const [px, py, b] = l.beside(u, side, off + 0.15);
        if (g.claim(px, py, 0.62, 0.95)) C.put('tables', px, py, b + D.in(-0.12, 0.12));
      }
      // somebody only stopped for a bag to take along
      const [mx, my, ma] = l.beside(t - 3.4, side, off + 0.1);
      if (D.is(0.7) && g.claim(mx, my, 0.6, 0.8))
        C.put(D.pick(['scooter', 'scooterBasket']), mx, my, ma + D.in(-0.2, 0.2), { col: D.pick(PAINT) });
      const [wx, wy, wa] = l.beside(t - 2, side, off + 0.3);
      if (g.claim(wx, wy, 0.5, 0.6)) C.put(D.pick(['stools', 'icebox', 'jugs']), wx, wy, wa, { col: D.pick(CLOTH) });
      s = u;
    }
  }
}
// What is brought to the shops of a town: one thing about every hundred and fifty metres of a street, and the hours it is there are in catalog.js
export function deliveries(C, l) {
  if (!C.town || l.f & (LINK | TRACK) || l.c < 1.5 || l.c > 5.6) return;
  const { ground: g, put } = C;
  for (const side of [1, -1]) {
    const D = dice(C.ME + l.at(0, side * l.half)[0], C.MN + l.at(0, side * l.half)[1], 95);
    for (let s = D.in(6, 90); s < l.len - 14; s += D.in(90, 190)) {
      const what = D.pick(['iceTruck', 'greenTruck', 'gasRider', 'iceTruck', 'greenTruck']),
        half = what === 'gasRider' ? 0.5 : 2.1,
        off = l.half + (what === 'gasRider' ? 0.7 : 1.3),
        col = D.pick(PAINT);
      for (let t = s; t < Math.min(s + 45, l.len - 10); t += 2.3) {
        const [x, y, a] = l.beside(t, side, off),
          at = [-half, 0, half].map((u) => from(x, y, a, u, 0));
        if (!l.clear(t, l.half + 9) || (side < 0 && l.gapAt(t)) || !g.home(x, y, a, 14)) continue;
        if (!at.every((p) => g.free(...p, half > 1 ? 1.1 : 0.55))) continue;
        for (const p of at) g.take(...p, half > 1 ? 1.25 : 0.5);
        put(what, x, y, a, { col });
        if (what === 'iceTruck') {
          // at the shop's side of it, or behind
          for (const [u, v] of [
            [-1.6, -2.1],
            [0.2, -2.1],
            [-4.1, 0],
            [-4.1, -1],
          ]) {
            const [px, py] = from(x, y, a, u, -v);
            if (!g.claim(px, py, 0.55, 0.6)) continue;
            put('iceSacks', px, py, a + D.in(-0.3, 0.3));
            break;
          }
        }
        s = t;
        break;
      }
    }
    // the papers lie before shutters that are still down
    for (let s = D.in(4, 40); s < l.len - 6; s += D.in(35, 95))
      for (let d = 1; d < 5; d += 0.4) {
        const [x, y, a] = l.beside(s, side, l.half + d);
        if (!(g.look(...from(x, y, a, 0, 0.8)) & 2)) continue;
        if (l.clear(s, l.half + 5) && !(g.look(x, y) & 4) && g.claim(x, y, 0.25, 0.35)) put('papers', x, y, a + D.in(-0.5, 0.5));
        break;
      }
  }
}
// what is put out in the early morning before a house, close to its wall, for the monks who come by on their round
export function morning(C, l) {
  if (l.f & (LINK | TRACK) || l.c < 1.5) return;
  const g = C.ground;
  for (const side of [1, -1])
    for (let s = 11; s < l.len - 9;) {
      const at = l.at(s, side * l.half),
        D = dice(C.ME + at[0], C.MN + at[1], 87);
      s += D.in(26, 80) / (C.town ? 1 : 0.6);
      if (!l.clear(s, l.half + 6) || s > l.len - 9 || (side < 0 && l.gapAt(s))) continue;
      for (let off = l.half + 1; off < l.half + 11; off += 0.7) {
        const [x, y, a] = l.beside(s, side, off),
          wall = [1.1, 1.7].some((d) => g.look(...from(x, y, a, 0, d)) & 2);
        if (!wall) continue;
        // the way to it must be open, too: nobody sets it down behind a fence
        if (!(g.look(...from(x, y, a, 0, -1.2)) & 4) && g.claim(x, y, 0.5, 0.7)) C.put('alms', x, y, a);
        break;
      }
    }
}
export function street(C, l) {
  if (l.f & (LINK | TRACK)) return;
  const { ground: g, put, town, old } = C,
    big = l.c < 3.5,
    food = l.c > 4.5 ? 0.06 : 0.19, // the share of carts: few in the lanes
    off = l.half + (big ? 1.9 : l.c < 4.5 ? 1.5 : 1.15),
    busy = town ? 1 : 0.45; // each side by itself
  for (const side of [1, -1])
    for (let s = 6; s < l.len - 5;) {
      const [x, y] = l.at(s, side * off),
        D = dice(C.ME + x, C.MN + y, 61);
      s += D.in(5, big ? 26 : 25) / busy;
      if (!l.clear(s, l.half + 7) || s > l.len - 5 || (side < 0 && l.gapAt(s))) continue;
      const q = D(),
        [px, py, a] = l.beside(s, side, off);
      // what belongs to a house or a shop needs one behind it
      if (!g.home(px, py, a, 17) && !D.is(q < food ? 0.4 : 0.06)) continue;
      if ([1.4, 2.2].some((d) => g.look(...l.at(s, side * (l.half + d))) & 4)) {
        // the fence of a house: a narrow strip is left before it
        const [nx, ny, b] = l.beside(s, side, l.half + 0.55);
        if (q > 0.62) continue;
        if (q < 0.3) g.claim(nx, ny, 0.4, 0.8) && put('scooter', nx, ny, b + (D.is(0.5) ? Math.PI : 0), { col: D.pick(PAINT) });
        else if (!g.claim(nx, ny, 0.4)) continue;
        else if (q < 0.42) put('bin', nx, ny, b, { col: D.pick([0x2f8f5c, 0x2f8f5c, 0xf2c21c, 0x2f6ea8]) });
        else if (q < 0.5) put('trash', nx, ny, b);
        else put('planter', nx, ny, D() * 6, { col: D.pick(BLOOM), size: D.in(0.6, 0.85) });
        continue;
      }
      if (q < food) {
        // carts come in twos and threes, a table beside them
        const n = 1 + Math.floor(D() * 3.2);
        for (let i = 0; i < n; i++, s += 3.3) {
          const [cx, cy, b] = l.beside(s, side, off + 0.1),
            name = D.pick(i ? CARTS.slice(0, 8) : CARTS);
          if (!g.claim(cx, cy, 0.85, 1.3)) break;
          C.stand(name, cx, cy, b, D);
          if (name !== 'cartNoodle' && !D.is(0.2)) continue;
          s += 2.6;
          const [tx, ty, e] = l.beside(s, side, off);
          if (g.claim(tx, ty, 0.7, 1.1)) put('tables', tx, ty, e);
        }
        // room behind them: more tables under a string of bulbs, the washing up out of sight, a stack of stools
        const mid = s - 3.3 * (n / 2) - 1,
          back = (u, w, r) => {
            const [bx, by, b] = l.beside(mid + u, side, off + w);
            return g.claim(bx, by, r, r + 0.25) ? [bx, by, b] : null;
          };
        let set = 0;
        for (const [u, w] of [
          [-1.1, 2.7],
          [1.3, 2.9],
          [0.1, 4.8],
        ]) {
          const p = (n > 1 || D.is(0.4)) && back(u, w, 0.75);
          if (p) (set++, put('tables', p[0], p[1], p[2] + D.in(-0.3, 0.3)));
        }
        if (set === 1 || (set > 1 && D.is(0.35))) {
          const [ux, uy, ua] = l.beside(mid + 0.1, side, off + 3.7);
          if (g.look(ux, uy) === 0) put('umbrella', ux, uy, ua, { col: D.pick(CLOTH) });
        } else if (set > 1) {
          const [bx, by, b] = l.beside(mid, side, off + 3.6);
          put('bulbs', bx, by, b);
          for (const u of [-1.3, 1.3]) C.lamps.push(...from(bx, by, b, u, 0), 2.3, 0.35);
        }
        const w = back(-3.4, 1.9, 0.6);
        if (w) put('washing', ...w);
        const q2 = back(3.1, 1.7, 0.5);
        if (q2) put(D.pick(['stools', 'icebox', 'jugs', 'crates']), ...q2, { col: D.pick(CLOTH) });
        continue;
      }
      if (q < 0.42) {
        const n = 2 + Math.floor(D() * 5);
        for (let i = 0; i < n; i++) {
          const [mx, my, b] = l.beside(s + i * 0.78, side, off);
          if (!g.claim(mx, my, 0.5, 0.35)) break;
          put('scooter', mx, my, b + Math.PI / 2 + D.in(-0.12, 0.12), { col: D.pick(PAINT) });
        }
        continue;
      }
      if (!g.claim(px, py, 0.55, 0.7)) continue;
      if (q < 0.5) put('planter', px, py, D() * 6, { col: D.pick(BLOOM), size: D.in(0.7, 1) });
      else if (q < 0.58) put('bin', px, py, a, { col: D.pick([0x2f8f5c, 0x2f8f5c, 0xf2c21c, 0x2f6ea8]) });
      else if (q < 0.64) put('trash', px, py, a);
      else if (q < 0.71) put('aboard', px, py, a + Math.PI / 2 + D.in(-0.3, 0.3), { v: Math.floor(D() * 14) });
      else if (q < 0.75) C.stand('lottery', px, py, a, D);
      else if (q < 0.79) put('crates', px, py, a, { col: D.pick(CLOTH) });
      else if (q < 0.82) put('cone', px, py, 0);
      else if (q < 0.85) put(D.is(0.5) ? 'waterBox' : 'topUp', px, py, a);
      else if (q < 0.88) put('bench', px, py, a);
      else if (q < 0.9) put('charcoal', px, py, a);
      else if (q < 0.93) big || put('jars', px, py, a);
      else if (q < 0.95) old && put('hydrant', px, py, a);
      else if (q < 0.98 && !town) C.stand(D.is(0.7) ? 'bottleRack' : 'handPump', px, py, a, D);
    }
  fronts(C, l);
  // iron covers in the gutter and the lane
  if (l.c < 5.5 && (town || big))
    for (let s = 9; s < l.len - 12; s += 27) {
      const [x, y, t] = l.at(s, l.half - 0.32),
        D = dice(C.ME + x, C.MN + y, 65);
      if (!l.clear(s, l.half + 3) || g.look(...l.at(s, l.half + 0.8)) & 1) continue; // another road joins here
      put('drain', x, y, t, { up: 0.03 });
      if (town && D.is(0.4)) put('manhole', ...l.at(s + 9, l.half * D.in(-0.5, 0.5)).slice(0, 2), 0, { up: 0.03 });
    }
  // the shop of the village, one to every few hundred metres: petrol in bottles beside it, a scooter or two before it
  if (!town && !old && l.c > 2.5)
    for (let s = 40, last = -1e9; s < l.len - 30; s += 20) {
      const [x, y] = l.at(s),
        D = C.dice(x, y, 20, 71);
      if (s - last < 260 || !D.is(0.3) || !l.clear(s, 14)) continue;
      const side = D.is(0.5) || l.gapAt(s) ? 1 : -1,
        [px, py, a] = l.beside(s, side, l.half + 4.1);
      if (!level(l, side, s) || g.wood(px, py) || !g.lot(px, py, a, 7.4, 5.4)) continue;
      last = s;
      g.take(px, py, 3.4);
      C.stand('grocer', px, py, a, D);
      const [bx, by, b] = l.beside(s + 4.1, side, l.half + 1.9);
      if (g.claim(bx, by, 0.8, 0.9)) C.stand(D.is(0.5) ? 'coinPump' : 'bottleRack', bx, by, b, D);
      for (let i = 0; i < 1 + Math.floor(D() * 3); i++) {
        const [mx, my, m] = l.beside(s - 0.6 + i * 0.85, side, l.half + 0.95);
        if (g.look(mx, my) === 0) put('scooter', mx, my, m + Math.PI / 2 + D.in(-0.2, 0.2), { col: D.pick(PAINT) });
      }
      if (D.is(0.5)) put('leaves', ...l.beside(s - 3.2, side, l.half + 1.4));
    }
  // on an empty lot: a table of papaya salad under its own roof, a shop for tyres, a shrine
  for (let s = 30; s < l.len - 20; s += 60) {
    const [x, y] = l.at(s),
      D = C.dice(x, y, 60, 67);
    if (!D.is(old ? 0.05 : 0.16) || !l.clear(s, 12)) continue;
    const side = D.is(0.5) || l.gapAt(s) ? 1 : -1,
      name = D.pick(YARD),
      deep = name === 'treeShrine' ? 6 : name === 'spirit' ? 1.6 : 2.4,
      [px, py, a] = l.beside(s, side, l.half + 0.8 + deep);
    if (!level(l, side, s) || g.wood(px, py) || !g.lot(px, py, a, deep * 2, deep * 1.6)) continue;
    g.take(px, py, deep);
    if (name === 'spirit' || name === 'treeShrine') {
      put(name, px, py, a);
      continue;
    }
    C.stand(name, px, py, a, D);
    const [tx, ty] = from(px, py, a, -3.4, -0.2);
    if (name !== 'tyreShop' && g.claim(tx, ty, 0.8, 1))
      put(C.where === 'isan' && name === 'somtam' ? 'mats' : 'tables', tx, ty, a);
  }
}
