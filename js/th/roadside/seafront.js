// What the shops and guest houses behind a beach put before their doors: scooters for rent, a board with trips to the islands, washing by the
// kilo, tables under parasols, swimming rings. One trade a house, and next door another one. Pure sums, as rules.js.
import { BLOOM, CLOTH, PAINT } from './colours.js';
import { dice, from } from './lines.js';
import { shore } from './fishing.js';
import { PAVE } from './catalog.js';
const FACE = [0, 3, 1, 2]; // the order of the walls in the map
const TRADES = ['rent', 'food', 'bar', 'swim', 'tours', 'laundry', 'massage'];
// cells of the block `tour` (TOURS in prints.js)
const SAYS = { rent: [0], laundry: [1], tours: [2, 9], massage: [3], food: [4, 5, 8, 10], bar: [11, 12], room: [6], swim: [7] };
/** P(u, d): u along the wall, d metres from it; long: how long the wall is; deep: metres to the road; D: dice of the house;
 *  own: the house has motorbikes for hire of its own at its right end, see hire() in forecourt.js */
export function seafront(C, D, guests, P, a, long, deep, own = false) {
  const { ground: g, put } = C,
    end = long / 2 - 0.8,
    at = (u, d, r) => {
      const [x, y] = P(u, d);
      return Math.abs(u) <= end + 0.2 && d < deep - 0.3 && g.claim(x, y, r) ? [x, y] : null;
    },
    set = (name, u, d, r, more = {}, turn = 0) => {
      const p = at(u, d, r);
      if (p) put(name, ...p, a + turn, more);
      return p;
    },
    board = (what, u) =>
      set('tourBoard', u, Math.min(deep - 0.7, 3.6), 0.5, { v: D.pick(SAYS[what]) }, Math.PI / 2 + D.in(-0.5, 0.5)),
    // a string of bulbs over u; what hangs there lights the ground
    bulbs = (u, d) => {
      const [x, y] = P(u, d);
      if (Math.abs(u) > end - 2 || d > deep - 0.6 || g.look(x, y) & 3) return;
      put('bulbs', x, y, a);
      for (const s of [-1.6, 0, 1.6]) C.lamps.push(...from(x, y, a, s, 0), 2.4, 0.3);
    },
    box = (what, u, d) => {
      const p = set('lightBox', u, d, 0.4, { v: D.pick(SAYS[what]) }, Math.PI / 2);
      if (p) C.lamps.push(...p, 2.5, what === 'bar' ? -0.6 : 0.3);
    },
    // scooters side by side, noses to the road
    row = (u, n) => {
      for (let i = 0; i < n && deep > 2.7; i++)
        // all of it on the concrete
        set('scooter', u + i * 0.8, Math.min(deep - 1.6, 2.7), 0.38, { col: D.pick(PAINT) }, Math.PI / 2 + D.in(-0.08, 0.08));
    };
  if (guests) {
    // js/th/houses grows a hedge 1.3 to 1.8 m from the kerb: the box stands before it, all else behind
    D.is(0.5) ? box('room', -end + 0.4, deep - 0.6) : board('room', -end + 0.4);
    if (deep > 5) bulbs(0, Math.min(deep - 2.4, 4.2));
    const last = own ? end - 4.2 : end, // where its own begin
      GATE = 2.6, // half the width kept free in the middle: the reception, its little roof and the way to it (guests() of js/th/houses/halls.js)
      room = Math.floor((end - GATE - 0.4) / 0.8);
    if (!own && room > 0) row(-end + 0.4 + D.in(0, 0.4), Math.min(room, 2 + Math.floor(D() * 3)));
    for (let u = own ? -end + 2 : GATE + 0.6; u < last; u += 3.4)
      if (Math.abs(u) > GATE + 0.5 && D.is(0.5)) set(D.is(0.6) ? 'planter' : 'pots', u, 1.9, 0.5, { col: D.pick(BLOOM) });
    if (last - 1.6 > GATE && D.is(0.6)) set('laundry', last - 0.6, 2.1, 0.7);
    if (deep > 6.4 && last - 3.5 > GATE && D.is(0.5) && set('tables', last - 2.6, 3.6, 0.8))
      put('umbrella', ...P(last - 2.6, 3.6), a, { col: D.pick(CLOTH) });
    return;
  }
  // a house of several doors has a trade for each; the first goes by the place, so that neighbours differ
  const [ox, oy] = P(0, 0),
    doors = Math.max(1, Math.min(4, Math.round(long / 5))),
    first = Math.abs(Math.round((C.ME + ox + (C.MN + oy)) / 9));
  for (let i = 0; i < doors; i++) {
    const mid = ((i + 0.5) / doors - 0.5) * long,
      w = long / doors / 2 - 0.5,
      what = TRADES[(first + i) % TRADES.length];
    what === 'bar' ? box(what, mid - w + 0.3, Math.min(deep - 0.8, 4)) : board(what, mid - w + 0.3);
    if (what === 'rent') row(mid - w + 1.4, Math.max(2, Math.floor((2 * w - 1) / 0.8)));
    else if (what === 'food')
      for (const [u, d] of [[0.2, 2.5], [w - 0.4, 3], [0.6, 5]]) { if (set('tables', mid + u, d, 0.75, {}, D.in(-0.3, 0.3)) && d !== 3) put('umbrella', ...P(mid + u, d), a, { col: D.pick(CLOTH) }); } // prettier-ignore
    else if (what === 'bar') {
      for (const u of [-0.4, w - 0.7]) set('tables', mid + u, 2.3, 0.75, {}, D.in(-0.3, 0.3));
      if (deep > 4.6) set('tables', mid + 0.5, 4.1, 0.75, {}, D.in(-0.3, 0.3));
      bulbs(Math.max(-end + 2.1, Math.min(end - 2.1, mid)), Math.min(deep - 0.7, 3.2));
      // what shines out of the door
      for (const u of [-1.2, 1.2]) C.lamps.push(...P(mid + u, 1.4), 2.2, -0.5);
      C.lamps.push(...P(mid, deep - 0.4), 2.6, -0.35);
    } else if (what === 'swim') {
      set('swimRings', mid + 0.5, 2.1, 0.95, { col: D.pick(CLOTH) });
      if (w > 2.4) set('kayaks', mid + w, 3.4, 1.2, { col: D.pick(PAINT) }, Math.PI / 2);
    } else if (what === 'tours') {
      set('bench', mid + 0.5, 1.9, 0.6);
      set('planter', mid + w - 0.3, 2, 0.45, { col: D.pick(BLOOM) });
      if (deep > 4) set('umbrella', mid + 0.6, 3.4, 0.4, { col: D.pick(CLOTH) });
    } else if (what === 'laundry') {
      set('laundry', mid + 0.3, 2.1, 0.8);
      set('laundry', mid + 0.4, 3.3, 0.8);
    } else {
      set('bench', mid + 0.4, 1.9, 0.6);
      for (const u of [w - 0.3, -0.7]) set('potsLotus', mid + u, 2, 0.4);
    }
  }
}
/** Where a street behind the beach has nothing beside it, somebody has hung bulbs between two posts or put up a lit box all the same */
export function evening(C, l, beach) {
  const { ground: g, put } = C,
    off = l.half + (PAVE[Math.round(l.c)] || 0) + 0.7;
  for (const side of [1, -1])
    for (let s = 14; s < l.len - 8; s += 23) {
      const [x, y, a] = l.beside(s, side, off),
        D = dice(C.ME + x, C.MN + y, 117);
      if (!l.clear(s, l.half + 5) || !beach(x, y) || !D.is(0.6)) continue;
      // not before a hall, a school or whatever else has its lot there
      if (![-3, 0, 3].every((u) => [3, 6, 9].every((v) => g.alone(...from(x, y, a, u, v), 1)))) continue;
      const strung = D.is(0.6);
      if (!(strung ? [-2.6, 0, 2.6] : [0]).every((u) => g.free(...from(x, y, a, u, 0), 0.4))) continue;
      if (strung) {
        for (const u of [-2.6, 0, 2.6]) g.take(...from(x, y, a, u, 0), 0.5);
        put('bulbs', x, y, a);
        for (const u of [-1.6, 0, 1.6]) C.lamps.push(...from(x, y, a, u, 0), 2.4, 0.3);
      } else {
        g.take(x, y, 0.5);
        put('lightBox', x, y, a + Math.PI / 2, { v: D.pick([0, 2, 3, 4, 7, 9, 11, 12]) });
        C.lamps.push(x, y, 2.5, 0.3);
      }
    }
}
/** Low tables with cushions and a lantern in the sand before a beach bar, which turns to the sea; bars: numbers of their boxes */
export function sands(C, fronts, bars) {
  const { ground: g } = C,
    salt = shore(C.sea);
  C.bars.forEach(([x, y, L, W, t], n) => {
    const f = fronts[bars[n]],
      D = dice(C.ME + x, C.MN + y, 121);
    if (!(f >= 0)) return;
    for (let i = 0; i < 4; i++) {
      if (!((f >> FACE[i]) & 1)) continue;
      const a = t + (i * Math.PI) / 2,
        [c, s] = [Math.cos(a), Math.sin(a)],
        long = i % 2 ? L : W,
        laid = [],
        paved = (px, py) =>
          C.slabs.some(
            ([u, v, b, l, w]) =>
              Math.abs((px - u) * Math.cos(b) + (py - v) * Math.sin(b)) < l &&
              Math.abs((py - v) * Math.cos(b) - (px - u) * Math.sin(b)) < w,
          ),
        // nobody sits down to look at a wall
        view = (px, py) => [2, 4, 6, 8, 10, 12].every((d) => !(g.look(px + c * d, py + s * d) & 2));
      // behind the steps, two rows deep
      for (let row = 0; row < 2; row++)
        for (let u = -long / 2 + row * 1.2; u <= long / 2 + 0.1; u += 2.9) {
          const d = (i % 2 ? W : L) / 2 + 6.4 + row * 2.7 + D.in(-0.3, 0.3),
            v = u + D.in(-0.25, 0.25),
            [px, py] = [x + c * d - s * v, y + s * d + c * v];
          if (
            !D.is(0.8) ||
            g.wet(px, py) ||
            salt(px, py) < 7 ||
            g.look(px, py) & 4 ||
            paved(px, py) ||
            !view(px, py) ||
            !g.claim(px, py, 1.05, 1.15)
          )
            continue;
          C.put('sandTable', px, py, a + Math.PI / 2 + D.in(-0.15, 0.15), { col: D.pick(CLOTH) });
          C.lamps.push(px, py, 0.55, 0.32);
          laid.push([px, py]);
        }
      // no shrine, bin or washing right beside them
      for (const p of laid) g.take(...p, 2.4);
    }
  });
}
/** A lamp on a post where a lane comes down to the sand: points along its upper edge as terrain.js finds them. Between them hang strings of bulbs, js/th/beach/lay.js */
export function lanterns(C, points, boxes) {
  const { ground: g, put } = C;
  const mouths = [];
  for (const l of C.lines) for (const s of [0, l.len]) mouths.push(l.at(s));
  for (const [x, y, sea] of points) {
    if (!mouths.some(([u, v]) => Math.hypot(u - x, v - y) < 16)) continue;
    const a = sea + Math.PI / 2; // its front looks at the water
    let near = 1e9;
    for (let b = 0; b < boxes.length; b += 7) near = Math.min(near, Math.hypot(boxes[b] - x, boxes[b + 1] - y));
    if (near > 60 || !g.claim(x, y, 0.5)) continue;
    put('beachLamp', x, y, a);
    C.lamps.push(...from(x, y, a, 0, -0.45), 2.3, 0.45);
  }
}
