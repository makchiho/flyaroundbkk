// Everything along the roads where something can be had: stands, carts, shops, pumps, motorbike taxis.
//
//   stalls.near(x, z, r)      -> the ones within r metres of a place of the scene, the nearest first
//   stalls.all()              all that are loaded;  stalls.byKind('pump')
//     a stall: { id (the same for all players), kind (catalog.js), sells: key of GOODS, name: { th, en }, goods: [{ id, th, en, baht, sort }],
//                x, y, z, yaw (scene, as three.js turns),  stand: [x, z, facing], keeper: [x, z, facing], seats: [[x, z, facing], ...],
//                open: [from, to] }          facing: radians, 0 looks north, clockwise, as play.me.yaw
//   stalls.isOpen(s)          by the hour of the sky one sees;   stalls.buy(s, item) -> true when it was paid for
//   play.on('stall', (what, stall, item) => ...)      'near' and 'far' as the player comes within 2.6 m and goes, 'buy' with the item,
//                             'fuel' at a pump, 'taxi' at a stand of motorbike taxis
// "use" offers one ware after the other by itself (play.use); behind each counter stands somebody of js/th/folk/ who can be talked to.
import { toCountry } from '../../land/frame.js';
import { hour, Q } from '../../engine.js'; // what the sky shows: somebody may have picked another time of day than the clock of all players
import { hooks } from '../../hooks.js';
import { play } from '../../play/index.js';
import { STANDS, EARLY, shut } from './stands.js';
import { GOODS, BOARDS } from './goods.js';
import { ROW, turn, print, ready } from './pile.js';
import { watched } from './hours.js';
import * as company from './company.js';
import * as homeward from './homeward.js';
const sets = new Map(), // key of the cell -> stalls
  staffed = new Map(), // id -> who minds it
  told = new Map(), // key -> what to call when a stand there opens or shuts
  SERVED = 150; // metres within which somebody stands behind the counter: nobody comes out of nothing nearer than that
const TAU = Math.PI * 2,
  WARES = Object.fromEntries(Object.entries(GOODS).map(([k, l]) => [k, l.map((g) => ({ ...g, baht: g.price }))]));
// a direction in the plan (0 east, against the clock) as play.me.yaw has it
const facing = (a) => (((Math.PI / 2 - a) % TAU) + TAU) % TAU;
// change(): called when one of them has opened or shut
export function set(key, list, rows, change = null) {
  if (change) told.set(key, change);
  sets.set(
    key,
    list.map(({ row, kind, seed }) => {
      const s = STANDS[kind],
        o = row * ROW,
        [x, y, z, yaw] = rows.subarray(o, o + 4),
        [E, N] = toCountry(x, z);
      const it = { id: `${Math.round(E)}_${Math.round(N)}`, row, shown: true /* drawn as open */, seed, x, y, z, yaw };
      it.trades = [[kind, rows[o + 7]]];
      if (EARLY[kind]) it.trades.push([EARLY[kind], STANDS[EARLY[kind]].boards[0]]);
      return trade(it, 0);
    }),
  );
  dress(key, sets.get(key));
}
// what a stand is while it follows trade n of its own: the day's, or the one of the morning
function trade(it, n) {
  const [kind, print] = it.trades[n],
    s = STANDS[kind],
    { seed, x, z, yaw } = it,
    c = Math.cos(yaw),
    q = Math.sin(yaw),
    at = ([u, w], look) => [x + u * c + w * q, z - u * q + w * c, look],
    out = facing(yaw - Math.PI / 2); // the way its front looks
  return Object.assign(it, {
    n,
    kind,
    sells: s.goods,
    name: { th: BOARDS[print]?.[0] || '', en: ENGLISH[s.goods] || s.goods },
    goods: WARES[s.goods],
    stand: at(s.stand, (out + Math.PI) % TAU),
    keeper: at(s.keeper, out),
    seats: s.seats.map((p) => at(p, (out + Math.PI) % TAU)),
    open: s.open[1] - s.open[0] >= 24 ? s.open : [s.open[0] + ((seed % 7) - 3) * 0.2, s.open[1] - (seed % 5) * 0.3],
    next: seed % GOODS[s.goods].length,
  });
}
const ENGLISH = { grill: 'Grill', balls: 'Meatballs', noodle: 'Noodles', fruitcart: 'Cut fruit', drinks: 'Iced drinks', roti: 'Roti', sweets: 'Thai sweets', fried: 'Fried snacks', porridge: 'Rice porridge', dough: 'Fried dough and soy milk', oldcoffee: 'Old-style coffee', squid: 'Grilled squid', insects: 'Fried insects', somtam: 'Papaya salad', fruit: 'Fruit', coconut: 'Young coconuts', curry: 'Curry and rice', garland: 'Garlands', lottery: 'Lottery tickets', bottles: 'Petrol in bottles', handpump: 'Petrol by hand', tyres: 'Tyre repair', grocer: 'Village shop', khaolam: 'Rice in bamboo', crafts: 'Basketry', pots: 'Jars and pots', veg: 'Vegetables', fish: 'Fish', clothes: 'Clothes', trinkets: 'Souvenirs', coffee: 'Coffee', shop: 'Shop', pump: 'Petrol', taxi: 'Motorbike taxi' }; // prettier-ignore
// what people of js/th/folk/ call the work at such a stand
const WORK = { grill: 'grill', balls: 'wok', noodle: 'noodle', fruitcart: 'fruit', roti: 'wok', sweets: 'sweet', fried: 'wok', porridge: 'noodle', dough: 'wok', squid: 'grill', insects: 'wok', somtam: 'salad', fruit: 'fruit', coconut: 'fruit', curry: 'noodle', garland: 'flower', lottery: 'lottery', crafts: 'craft' }; // prettier-ignore
export function drop(key) {
  for (const s of sets.get(key) || []) dismiss(s);
  sets.delete(key);
  told.delete(key);
}
function dismiss(s) {
  staffed.get(s.id)?.remove?.();
  staffed.delete(s.id);
  if (s === close) leave();
}
export function shift(dx, dz) {
  for (const s of all()) {
    s.x += dx;
    s.z += dz;
    for (const p of [s.stand, s.keeper, ...s.seats]) ((p[0] += dx), (p[1] += dz));
  }
}
export function* all() {
  for (const l of sets.values()) yield* l;
}
export const at = (key) => sets.get(key);
export const byKind = (kind) => [...all()].filter((s) => s.kind === kind);
export function near(x, z, r = 30) {
  const found = [];
  for (const list of sets.values())
    for (const s of list) {
      const dx = s.x - x,
        dz = s.z - z;
      if (dx * dx + dz * dz < r * r) found.push([Math.hypot(dx, dz), s]);
    }
  return found.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
}
/** what copy `row` of a set is by day: under its sheet it is drawn as another kind, but it is as solid as ever */
export const kindOf = (key, row) => sets.get(key)?.find((q) => q.row === row)?.kind;
/** A car has driven into copy `row` of a set (loose.js), or it stands again: nothing is sold there, and whoever minds it goes */
export function fell(key, row, down) {
  const s = sets.get(key)?.find((q) => q.row === row);
  if (!s) return;
  s.down = down;
  due = 0;
  told.get(key)?.(sets.get(key));
}
const timely = (s) => hour >= s.open[0] && hour < s.open[1];
export const isOpen = (s) => !s.down && (s.late ? s.shown : timely(s)); // late: its hour has come, but somebody is looking
// Carts change their goods while nobody looks, and go under their sheets when the hour has come; each change costs a new list for the card
const CLOSING = 8000, // ms
  KEEPERS = Q.slim ? 18 : 45; // so many at once
let looked = 0,
  waiting = false;
function hours() {
  const d = Math.abs(hour - looked);
  if (d < 0.02 && !waiting) return;
  looked = hour;
  if (d >= 0.2 && d < 23.8) homeward.leap();
  waiting = false;
  for (const [key, list] of sets) dress(key, list, d < 0.2); // whoever picks another time of day sees it at once
}
function dress(key, list, shy = false) {
  let n = 0;
  for (const s of list) {
    // the first trade of the day goes on until its hour is over
    const early = s.trades.length > 1 && hour < STANDS[s.trades[1][0]].open[1] ? 1 : 0,
      other = early !== s.n;
    s.late = false;
    if (!other && timely(s) === s.shown) continue;
    // nor before its cart is here: ready() asks for it
    const seen = shy && watched(s.x, s.z);
    // before somebody's eyes: the guests get up, a moment later the sheet goes over it and the keeper leaves
    if (seen && !other && s.shown && (staffed.has(s.id) || Math.hypot(s.x - play.me.x, s.z - play.me.z) > 15)) {
      s.closing ??= performance.now();
      if (performance.now() - s.closing < CLOSING) {
        s.late = waiting = true;
        continue;
      }
    } else if (seen || (shy && other && !ready(s.trades[early][0]))) {
      s.late = waiting = true;
      continue;
    }
    s.closing = undefined;
    if (other) {
      dismiss(s);
      trade(s, early);
      print(key, s.row, s.trades[early][1]);
    }
    const now = timely(s),
      sheet = shut(s.kind);
    if (now === s.shown && !other) continue;
    s.shown = now;
    n++;
    if (sheet) turn(key, s.row, now ? s.kind : sheet);
  }
  if (n) told.get(key)?.(list);
}
// ---- buying ----
let paid = null; // eaten() of js/play/hud/todo.js: takes the money and remembers the dish
export function buy(s, item) {
  if (paid && !paid({ id: item.id, th: item.th, en: item.en }, item.baht)) return false;
  play.tell(
    'stall',
    s.kind === 'pump' || s.sells === 'bottles' || s.sells === 'handpump' ? 'fuel' : s.sells === 'taxi' ? 'taxi' : 'buy',
    s,
    item,
  );
  if (item.sort === 'food' || item.sort === 'drink') play.act(item.sort === 'food' ? 'eat' : 'drink', 4);
  return true;
}
let close = null; // the one the player stands at
function leave() {
  if (close) play.tell('stall', 'far', close);
  close = null;
}
let round = [], // the ones in the neighbourhood, looked up again every half second
  due = 0;
function offer(me, reach) {
  let best = null,
    d = reach;
  for (const s of round) {
    const q = Math.hypot(s.stand[0] - me.x, s.stand[1] - me.z);
    if (q < d && Math.abs(s.y - me.y) < 2 && isOpen(s)) [d, best] = [q, s];
  }
  if (best !== close) {
    leave();
    close = best;
    if (best) play.tell('stall', 'near', best);
  }
  if (!best) return null;
  const item = best.goods[best.next % best.goods.length];
  return {
    id: 'order',
    en: `${item.en}, ${item.baht} baht`,
    th: `${item.th} ${item.baht} บาท`,
    d: d + 0.3, // whoever stands nearer to talk to goes first
    go() {
      const [x, z, yaw] = best.stand;
      play.walkTo(x, z, yaw, () => {
        if (buy(best, item)) best.next++;
      });
    },
  };
}
/** who minds a stand now and where: { x, z, yaw, kind, sit, role }, or null; sit: height of their seat, 0 for those who stand */
export function minder(s) {
  if (!isOpen(s) || s.sells === 'pump') return null;
  const [x, z, yaw] = s.keeper;
  const { sit = 0, role = null } = STANDS[s.kind];
  return { x, z, yaw, kind: WORK[s.sells] || 'market', sit, role };
}
function staff() {
  const { folk, me } = play;
  if (!folk?.stall) return;
  // whoever has covered the cart goes home
  for (const [id, who] of staffed)
    if (!round.some((s) => s.id === id && isOpen(s))) {
      if (round.some((s) => s.id === id)) homeward.goHome(who, id.length + id.charCodeAt(id.length - 1));
      else who.remove?.();
      staffed.delete(id);
    }
  // the nearest ones have somebody: whoever was there first makes room when the player has walked on, while nobody looks
  const first = round.filter((s) => isOpen(s) && ready(s.kind) && minder(s) && Math.hypot(s.x - me.x, s.z - me.z) < SERVED);
  if (first.length > KEEPERS) {
    first.length = KEEPERS;
    for (const [id, who] of staffed) {
      if (staffed.size < KEEPERS) break;
      const s = !first.some((q) => q.id === id) && round.find((q) => q.id === id);
      if (s && Math.hypot(s.x - me.x, s.z - me.z) > 15 && !watched(s.x, s.z)) (who.remove?.(), staffed.delete(id));
    }
  }
  for (const s of first) {
    if (staffed.size >= KEEPERS) break;
    if (staffed.has(s.id)) continue;
    const who = minder(s);
    if (!who) continue;
    const { x, z, yaw, kind, sit, role } = who,
      [E, N] = toCountry(x, z);
    if (sit) {
      // y is given, or they would be put on top of whatever stands there
      const act = [null, 'phone', 'talk'][s.seed % 3];
      staffed.set(s.id, folk.put({ id: 'stall ' + s.id, E, N, y: s.y, yaw, role, sit, act, goods: s.goods }) || {});
      continue;
    }
    // they put the keeper three quarters of a metre behind the place they are given
    staffed.set(
      s.id,
      folk.stall({
        id: s.id,
        E: E + Math.sin(yaw) * 0.75,
        N: N + Math.cos(yaw) * 0.75,
        yaw,
        kind,
        goods: s.goods,
        open: s.open,
      }) || {},
    );
  }
}
export function init() {
  play.use('order', offer);
  import('../../play/hud/todo.js').then((m) => (paid = m.eaten)).catch(() => {});
}
export function update() {
  const t = performance.now();
  if (t < due) return;
  due = t + 500;
  hours();
  const { me } = play;
  round = play.mode === 'map' ? [] : near(me.x, me.z, SERVED + 12);
  staff();
  company.update(round.filter((s) => isOpen(s) && !s.closing));
  homeward.update();
}
hooks.stalls = { tables: company.tables, near, all, byKind, isOpen, buy };
