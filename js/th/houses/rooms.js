// The insides of open shops and ground floors: sixteen trades in the order of ROOMS in js/mod/shopart.js, whose signs hang over the doors.
// The frame: x across the room with 0 in the middle, y up from the floor, the street at z = 0 and the back wall at z = -d.
import { M } from './mason.js';
import * as T from './things.js';
import { pick, dim, mix } from './parts.js';
const L = Math.PI / 2;
const CAN = [0, 0], BOTTLE = [1, 0], BAG = [2, 0], NOODLE = [3, 0], SOAP = [4, 0], DRINKS = [5, 0], RICE = [6, 0], PILLS = [0, 1], SYRUP = [1, 1], CREAM = [2, 1], CASES = [3, 1], PHONES = [4, 1], CABLES = [5, 1], CHAINS = [6, 1], RINGS = [7, 1], TOOLS = [0, 2], PAINTS = [1, 2], DRAWERS = [2, 2], PIPES = [3, 2], BULBS = [4, 2], WIRE = [5, 2], OIL = [6, 2], TYRES = [7, 2], STALL = [0, 3], ROLLS = [1, 3], FOLDED = [2, 3], SHOEBOX = [3, 3], HERBS = [4, 3], SWEETS = [5, 3], FRUIT = [6, 3], GREENS = [7, 3], PAPERS = [0, 4], PLATES = [1, 4], BUCKETS = [2, 4], TOYS = [3, 4], SPIRITS = [4, 4], CAKES = [5, 4], CUPS = [7, 4]; // prettier-ignore

const poster = (m, n, x, y, w, h, z, lit = 0) =>
  m.ink(0xffffff, M.poster, n, lit).wall(x - w / 2, x + w / 2, y, y + h, z + 0.012, true);
// f at the left or right wall (its front `off` metres from it) or at the back wall
const left = (m, R, z, off, f) => m.put(-R.w / 2 + off, 0, z, L, f);
const right = (m, R, z, off, f) => m.put(R.w / 2 - off, 0, z, -L, f);
const back = (m, R, x, off, f) => m.put(x, 0, -R.d + off, 0, f);
const both = (m, R, z, off, f) => (left(m, R, z, off, f), right(m, R, z, off, f));
const rack =
  (h, cells, dep = 0.34, c) =>
  (len) =>
  (m) =>
    T.shelves(m, len, h, cells, dep, c);
// clothes on a rail
const rail = (m, r, w = 1.5) => {
  m.ink(0x9a9d9f, M.steel);
  for (const x of [-w / 2, w / 2]) m.rod([x, 0, 0], [x, 1.45, 0], 0.016, 4).rod([x, 0.03, -0.25], [x, 0.03, 0.25], 0.016, 4);
  m.rod([-w / 2, 1.45, 0], [w / 2, 1.45, 0], 0.016, 4);
  for (let i = 0, n = Math.floor(w / 0.085); i < n; i++) {
    const x = -w / 2 + 0.06 + i * 0.085,
      h = 0.62 + 0.3 * r(i + 3);
    m.ink(
      pick([0xd6d4cc, 0x2b3a5e, 0xb33a4c, 0xd9a53c, 0x3c6f7d, 0xb9788a, 0x26292c, 0x6f9a5a], r(i * 3 + 1)),
      M.cloth,
      i * 9,
      i % 5 ? 0 : 5,
    );
    m.quad([x, 1.4 - h, 0.21], [x + 0.03, 1.4 - h, -0.21], [x, 1.4, -0.18], [x, 1.4, 0.18], null, true);
  }
  return m;
};
const dummy = (m, c) => {
  m.ink(0xcfc6b8, M.plain, 0, 90).lathe([[0.16, 0], [0.02, 0.03], [0.018, 0.75]], 7); // prettier-ignore
  m.ink(c, M.cloth, 30).lathe([[0.27, 0.62], [0.17, 0.98], [0.13, 1.08], [0.19, 1.3], [0.17, 1.42], [0.06, 1.47]], 9); // prettier-ignore
  return m.ink(0xcfc6b8, M.plain, 0, 90).lathe([[0.045, 1.46], [0.045, 1.52], [0.085, 1.58], [0.09, 1.68], [0.05, 1.77], [0.001, 1.78]], 8); // prettier-ignore
};
const sofa = (m, w = 1.8, c = 0x5a2d26) => {
  m.ink(c, M.cloth, 12).block(0, 0.08, -0.35, w, 0.34, 0.7).block(0, 0.42, -0.62, w, 0.42, 0.16).block(-w / 2 + 0.08, 0.42, -0.33, 0.16, 0.2, 0.6).block(w / 2 - 0.08, 0.42, -0.33, 0.16, 0.2, 0.6); // prettier-ignore
  return m;
};
// adjustable chair of a hairdresser or a masseur
const seat = (m, c = 0x1d1e21, lie = false) => {
  m.ink(0x9a9d9f, M.steel).lathe([[0.26, 0], [0.24, 0.05], [0.04, 0.07], [0.04, 0.4]], 10); // prettier-ignore
  m.ink(c, M.cloth, 8).block(0, 0.4, 0, 0.54, 0.13, 0.52, '');
  m.quad(
    [-0.25, 0.5, -0.24],
    [0.25, 0.5, -0.24],
    [0.25, 1.12, lie ? -0.75 : -0.4],
    [-0.25, 1.12, lie ? -0.75 : -0.4],
    null,
    true,
  );
  for (const x of [-0.31, 0.31]) m.block(x, 0.62, 0, 0.07, 0.05, 0.42, '').block(x, 0.42, 0.05, 0.04, 0.2, 0.05, '');
  if (lie) m.block(0, 0.34, 0.5, 0.46, 0.12, 0.44, '');
  return m;
};
const lantern = (m, x, y, z, c = 0xe03a20) => m.ink(c, M.lamp, 60, 1).lathe([[0.05, y - 0.16], [0.13, y - 0.08], [0.13, y + 0.06], [0.05, y + 0.13]], 9, x, 0, z).ink(0xc99a3a, M.plain).rod([x, y + 0.13, z], [x, y + 0.5, z], 0.006, 3); // prettier-ignore
const altar = (m, x, y) => {
  // shelf of the household's altar, high on the back wall: vases, candles, an incense bowl
  m.ink(0x6e3a1c, M.wood, 5, 9)
    .box(x - 0.45, x + 0.45, y, y + 0.03, 0, 0.32, '')
    .box(x - 0.2, x + 0.2, y + 0.03, y + 0.2, 0, 0.16, 'bd');
  m.ink(0xc9962e, M.plain, 0, 200).lathe([[0.03, y + 0.2], [0.05, y + 0.3], [0.02, y + 0.42], [0.001, y + 0.46]], 7, x, 0, 0.09); // prettier-ignore
  for (const q of [-0.32, 0.32]) m.ink(0xe0b040, M.plain, 0, 90).lathe([[0.03, y + 0.03], [0.045, y + 0.12], [0.03, y + 0.16]], 6, x + q, 0, 0.14).ink(0xe08a30, M.leaf, 60, 4).wall(x + q - 0.1, x + q + 0.1, y + 0.13, y + 0.36, 0.14, true); // prettier-ignore
  return m.ink(0xff8a50, M.lamp, 40, 1).lathe([[0.012, y + 0.2], [0.001, y + 0.26]], 4, x - 0.16, 0, 0.2).lathe([[0.012, y + 0.2], [0.001, y + 0.26]], 4, x + 0.16, 0, 0.2); // prettier-ignore
};

// one trade each. R: { w, d, h, r }; sizes are checked by the caller: at least 2.6 wide and 3 deep
const TRADES = [
  // noodles: the stall by the door, tables along both walls
  (m, R) => {
    const { w, d, r } = R,
      s = r(1) < 0.5 ? -1 : 1;
    m.put(s * (w / 2 - 0.85), 0, -0.25, 0, (m) => {
      m.ink(0xb9bdc0, M.steel)
        .box(-0.7, 0.7, 0.1, 0.85, -0.7, 0)
        .ink(0x9aa0a3, M.steel)
        .box(-0.74, 0.74, 0.85, 0.89, -0.74, 0.04, '');
      m.ink(0xffffff, M.goods, 0, 3, 60, 120)
        .wall(-0.66, 0.1, 0.92, 1.5, -0.08, true)
        .ink(0xc9cdd0, M.steel)
        .box(-0.68, 0.12, 1.5, 1.53, -0.5, -0.04, '');
      for (const x of [-0.67, 0.11]) m.box(x - 0.012, x + 0.012, 0.89, 1.5, -0.07, -0.045, 'du');
      m.lathe([[0.2, 0.89], [0.21, 1.2], [0.22, 1.21], [0.19, 1.14], [0.001, 1.13]], 12, 0.42, 0, -0.33); // prettier-ignore
      m.solid(-0.74, 0.74, -0.74, 0.04, 0, 1.4);
    });
    const n = Math.min(3, Math.floor((d - 1.6) / 1.75));
    for (let i = 0; i < n; i++) {
      const z = -1.75 - i * 1.75;
      m.put(-s * (w / 2 - 0.85), 0, z, 0, (m) => T.eating(m, (q) => r(q + i * 17)));
      if (w > 3.7) m.put(s * (w / 2 - 0.85), 0, z - 0.3, 0, (m) => T.eating(m, (q) => r(q + i * 23 + 5)));
    }
    back(m, R, -w / 2 + 0.5, 0.62, (m) => T.fridge(m, r));
    back(m, R, 0.3, 0, (m) => poster(m, 43, 0, 1.35, 0.9, 0.95, 0));
    left(m, R, -d * 0.55, 0, (m) => poster(m, 44, 0, 1.5, 0.4, 0.5, 0));
    right(m, R, -d * 0.4, 0, (m) => poster(m, 62, 0, 1.45, 0.6, 0.45, 0));
    back(m, R, w / 2 - 0.55, 0, (m) => altar(m, 0, 2.0));
  },
  // pharmacy
  (m, R) => {
    const { w, d, r } = R;
    const s = rack(2.05, [PILLS, CREAM, SYRUP, PILLS, PILLS], 0.32, 0xe9ecec);
    back(m, R, 0, 0.32, s(w - 0.7));
    both(m, R, -d * 0.52, 0.32, s(d * 0.7));
    m.put(0, 0, -d + 1.75, 0, (m) => T.counter(m, w - 1.7, PILLS, 0.98, 0xe9ecec, 50));
    left(m, R, -0.55, 0, (m) => poster(m, 45, 0, 1.3, 0.55, 0.55, 0));
  },
  // gold
  (m, R) => {
    const { w, d } = R;
    m.ink(0x8a0c10, M.plain, 0, 160).wall(-w / 2, w / 2, 0, R.h, -d + 0.03);
    const n = Math.max(2, Math.floor((w - 0.4) / 0.9));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (w - 0.3);
      m.ink(0xffffff, M.goods, 6, 1, 110, 200).wall(x - 0.4, x + 0.4, 1.0, 2.1, -d + 0.08, true);
      m.ink(0xd9a53a, M.plain, 0, 220).box(x - 0.44, x - 0.4, 0.96, 2.14, -d + 0.03, -d + 0.12, 'b').box(x + 0.4, x + 0.44, 0.96, 2.14, -d + 0.03, -d + 0.12, 'b').box(x - 0.44, x + 0.44, 2.1, 2.16, -d + 0.03, -d + 0.13, 'b'); // prettier-ignore
    }
    m.put(0, 0, -d + 1.55, 0, (m) => T.counter(m, w - 0.5, RINGS, 1.02, 0x8a0c10, 110));
    both(m, R, -d * 0.4, 0.45, (m) => T.counter(m, d * 0.5, CHAINS, 1.02, 0x8a0c10, 110));
    for (const x of [-0.35, 0.35]) m.put(x * w * 0.5, 0, -d + 2.3, 0, (m) => T.stool(m, 0x8a0c10));
    back(m, R, 0, 0.04, (m) => altar(m, 0, 2.3));
    lantern(m, -w / 2 + 0.35, R.h - 0.55, -0.5);
    lantern(m, w / 2 - 0.35, R.h - 0.55, -0.5);
  },
  // tailor and cloth
  (m, R) => {
    const { w, d, r } = R;
    left(m, R, -d * 0.55, 0.36, rack(2.1, [ROLLS, ROLLS], 0.36, 0x6e4a2c)(d * 0.7));
    back(m, R, 0.1, 0.36, rack(2.1, [FOLDED, ROLLS, ROLLS, FOLDED], 0.36, 0x6e4a2c)(w * 0.7));
    right(m, R, -d * 0.6, 0, (m) => poster(m, 55, 0, 0.3, 0.8, 1.7, 0));
    m.put(w * 0.12, 0, -d * 0.6, 0, (m) => {
      T.woodTable(m, 1.6, 0.8, 0.88, 0x8a6238);
      m.ink(0x2b3a5e, M.cloth, 40)
        .box(-0.6, 0.1, 0.88, 0.93, -0.3, 0.3, 'd')
        .ink(0xb33a4c, M.cloth, 90)
        .box(0.25, 0.7, 0.88, 0.98, -0.25, 0.2, 'd');
    });
    m.put(-w / 2 + 0.6, 0, -0.65, 0, (m) => dummy(m, pick([0x1b2030, 0x5a1a22, 0x3f4a55], r(4))));
    m.put(w / 2 - 0.5, 0, -0.6, 0, (m) => dummy(m, pick([0xb9a24a, 0x7a1f4a, 0x2a6b6e], r(5))));
  },
  // hardware
  (m, R) => {
    const { w, d, r } = R;
    left(m, R, -d * 0.52, 0.4, rack(2.3, [PAINTS, OIL, WIRE, BULBS, DRAWERS], 0.4)(d * 0.8));
    right(m, R, -d * 0.52, 0.4, rack(2.3, [PAINTS, PIPES, DRAWERS, TOOLS, BULBS], 0.4)(d * 0.8));
    back(m, R, 0, 0.36, rack(2.4, [PIPES, DRAWERS, DRAWERS, TOOLS, WIRE], 0.36)(w - 0.9));
    if (w > 3.4) m.put(0, 0, -d * 0.62, L, rack(1.4, [WIRE, PAINTS, OIL], 0.45)(d * 0.4)).put(0.02, 0, -d * 0.62, -L, rack(1.4, [BULBS, TOOLS, PAINTS], 0.45)(d * 0.4)); // prettier-ignore
    m.put(-w / 2 + 0.75, 0, -0.35, 0, (m) => T.ladder(m, 2.4));
    m.put(w / 2 - 0.7, 0, -0.4, 0, (m) => {
      for (let i = 0; i < 4; i++)
        T.bucket(m.push().move(0, i * 0.07, 0), pick([0x2f6fb5, 0x2f7a4f, 0xb3261c, 0x2a2c2e], r(i + 9))).pop();
      m.move(-0.42, 0, 0);
      T.broom(m);
    });
    m.ink(0x4678ad, M.plain, 0, 90);
    for (let i = 0; i < 7; i++)
      m.rod([w / 2 - 0.5 - i * 0.05, 0, -d * 0.12], [w / 2 - 0.46 - i * 0.06, 2.5, -d * 0.12 - 0.3], 0.02, 5);
  },
  // phones
  (m, R) => {
    const { w, d } = R;
    left(m, R, -d * 0.45, 0.6, (m) => T.counter(m, d * 0.6, PHONES, 0.98, 0xe8e8ea, 90));
    m.put(0.2, 0, -d + 1.4, 0, (m) => T.counter(m, w - 1.6, PHONES, 0.98, 0xe8e8ea, 90));
    m.ink(0xffffff, M.goods, 3, 1, 60, 90);
    left(m, R, -d * 0.45, 0.03, (m) =>
      m.quad([-d * 0.3, 1.2, 0], [d * 0.3, 1.2, 0], [d * 0.3, 2.3, 0], [-d * 0.3, 2.3, 0], [0, 0, 2, 1]),
    );
    back(m, R, -w * 0.12, 0.03, (m) => m.ink(0xffffff, M.goods, 5, 1, 60, 90).quad([-w * 0.3, 1.1, 0], [w * 0.3, 1.1, 0], [w * 0.3, 2.3, 0], [-w * 0.3, 2.3, 0], [0, 0, 2, 1])); // prettier-ignore
    right(m, R, -d * 0.4, 0, (m) => (poster(m, 46, -0.6, 0.9, 0.95, 1.3, 0, 60), poster(m, 46, 0.6, 0.9, 0.95, 1.3, 0, 60)));
    m.put(0.3, 0, -d + 2.1, 0, (m) => T.stool(m, 0xe0218a)).put(-0.4, 0, -d + 2.1, 0, (m) => T.stool(m, 0xe0218a));
  },
  // village and corner grocery
  (m, R) => {
    const { w, d, r } = R;
    left(m, R, -d * 0.5, 0.36, rack(2.1, [RICE, NOODLE, CAN, SOAP, BOTTLE], 0.36)(d * 0.75));
    right(m, R, -d * 0.62, 0.36, rack(2.1, [SPIRITS, SOAP, BAG, CAN, TOYS], 0.36)(d * 0.5));
    back(m, R, 0.1, 0.36, rack(2.2, [BOTTLE, SPIRITS, NOODLE, CAN, BAG], 0.36)(w - 1));
    right(m, R, -0.75, 0.62, (m) => T.fridge(m, r));
    m.put(-w / 2 + 0.75, 0, -0.35, 0, (m) => {
      T.counter(m, 1.1, SWEETS, 0.95, 0x8a6238, 20);
      m.ink(0x5a5d60, M.plain, 0, 90)
        .block(0.3, 0.95, -0.3, 0.3, 0.12, 0.3)
        .ink(0xd5d8d6, M.steel)
        .block(0.3, 1.07, -0.3, 0.24, 0.03, 0.24);
    });
    if (w > 3.2) m.put(0.1, 0, -d * 0.55, 0, (m) => (T.sack(m), m.put(0.6, 0, 0.1, 0.3, (m) => T.sack(m, 0xe5dcc3)), m.put(0.1, 0, -0.6, 0.2, (m) => T.cartonPile(m, r)))); // prettier-ignore
    // bags of crisps hang in strings from the ceiling
    m.ink(0xffffff, M.goods, 2, 0);
    for (let i = 0; i < 5; i++) m.quad([-w / 2 + 0.5 + i * 0.42, R.h - 1.05, -0.3], [-w / 2 + 0.76 + i * 0.42, R.h - 1.05, -0.3], [-w / 2 + 0.76 + i * 0.42, R.h - 0.1, -0.3], [-w / 2 + 0.5 + i * 0.42, R.h - 0.1, -0.3], [i * 0.2, 0, i * 0.2 + 0.2, 1], true); // prettier-ignore
  },
  // massage, or the hairdresser next to it
  (m, R) => {
    const { w, d, r } = R;
    if (R.sign === 2 || R.sign > 6) {
      const n = Math.max(1, Math.min(3, Math.floor((d - 1) / 1.4)));
      for (let i = 0; i < n; i++) {
        const z = -1.1 - i * 1.4;
        left(m, R, z, 0, (m) => (poster(m, 55, 0, 0.95, 0.85, 1.25, 0.02), m.ink(0xe9e4da, M.plain, 0, 150).box(-0.5, 0.5, 0.82, 0.87, 0, 0.3, ''), m.ink(0xffffff, M.goods, 2, 1).wall(-0.42, 0.42, 0.87, 1.05, 0.12))); // prettier-ignore
        m.put(-w / 2 + 1.05, 0, z, -L, (m) => seat(m, pick([0x7a1f2a, 0x1d1e21, 0x2c5fa8], r(8))));
      }
      right(m, R, -d * 0.4, 0.75, (m) => sofa(m, 1.6, 0x8a3a5c));
      right(m, R, -d * 0.4, 0, (m) => (poster(m, 46, 0, 1.2, 0.7, 0.7, 0), poster(m, 44, 0.75, 1.3, 0.35, 0.45, 0)));
      back(m, R, 0.4, 0.3, rack(1.7, [CREAM, SOAP, CREAM], 0.3, 0xf0e4ea)(1.3));
      return;
    }
    const n = Math.max(1, Math.min(4, Math.floor((d - 1.2) / 1.05)));
    for (let i = 0; i < n; i++) left(m, R, -1.1 - i * 1.05, 1.2, (m) => (seat(m, 0x5a3f2a, true), m.ink(0xe9e2d0, M.cloth, 50).box(-0.27, 0.27, 0.53, 0.56, -0.2, 0.24, 'd'))); // prettier-ignore
    m.put(w / 2 - 0.65, 0, -0.9, 0, (m) => T.counter(m, 1, CREAM, 1, 0x5a3a22, 20));
    right(m, R, -d * 0.55, 0, (m) => (poster(m, 47, 0, 1.1, 0.85, 0.85, 0, 20), poster(m, 62, 1.05, 1.2, 0.7, 0.6, 0)));
    back(m, R, 0, 0.12, (m) => m.ink(0x7a4a6a, M.cloth, 9).wall(-w / 2 + 0.2, w / 2 - 0.2, 0.1, 2.2));
    for (const x of [-0.8, 0.8]) lantern(m, x, R.h - 0.6, -d * 0.35, 0xf0a050);
    m.put(w / 2 - 0.4, 0, -0.35, 0, (m) => T.plant(m, r, 1.2));
  },
  // somebody's home
  (m, R) => {
    const { w, d, r } = R;
    left(m, R, -d * 0.55, 0.5, (m) => {
      m.ink(0x6e4a2c, M.wood, 5, 14).block(0, 0, -0.22, 1.5, 0.5, 0.42);
      m.put(0, 0.52, -0.25, 0, (m) => T.tv(m, 0.95));
      T.fan(m.push().move(1.1, 0, 0.05)).pop();
    });
    right(m, R, -d * 0.55, 0.85, (m) =>
      r(3) < 0.5
        ? sofa(m, 1.8, pick([0x5a2d26, 0x3f4a3a, 0x6a5a48], r(4)))
        : m.put(0, 0, -0.45, 0, (m) => T.platform(m, 1.9, 0.8)),
    );
    m.put(0, 0, -d * 0.55, 0, (m) => m.ink(0x7a4a3c, M.cloth, 3, 4).box(-0.7, 0.7, 0, 0.012, -1, 1, 'dlrbf'));
    if (r(5) < 0.7) m.put(w / 2 - 0.6, 0, -1.2, Math.PI, (m) => T.scooter(m, r));
    back(
      m,
      R,
      -w / 4,
      0,
      (m) => (altar(m, 0, 2), poster(m, 61, 1.1, 2.0, 0.34, 0.34, 0), poster(m, 44, 1.6, 1.4, 0.35, 0.45, 0)),
    );
    back(m, R, w / 2 - 0.65, 0.02, (m) => m.ink(0x5a3a22, M.wood, 9, 14, 40, 255).wall(-0.4, 0.4, 0, 2));
    if (r(6) < 0.6) left(m, R, -0.9, 0.37, (m) => T.shrine(m));
  },
  // motorcycle workshop
  (m, R) => {
    const { w, d, r } = R;
    m.put(
      -w * 0.2,
      0,
      -1.5,
      0.35,
      (m) => (m.ink(0xb3261c, M.steel).block(0, 0, 0, 0.7, 0.3, 1.7), m.move(0, 0.3, 0), T.scooter(m, r)),
    );
    if (d > 4.2) m.put(w * 0.18, 0, -3, -0.25, (m) => T.scooter(m, (q) => r(q + 31)));
    left(m, R, -d * 0.6, 0.03, (m) => m.ink(0xffffff, M.goods, 0, 2).quad([-d * 0.25, 1.05, 0], [d * 0.25, 1.05, 0], [d * 0.25, 2.25, 0], [-d * 0.25, 2.25, 0], [0, 0, Math.max(1, Math.round(d * 0.4)), 1])); // prettier-ignore
    left(
      m,
      R,
      -d * 0.6,
      0.55,
      (m) => (T.woodTable(m, d * 0.45, 0.5, 0.86, 0x5a4a38), m.ink(0x54575a, M.steel).block(0.4, 0.86, 0, 0.2, 0.16, 0.14)),
    );
    right(m, R, -d * 0.55, 0.4, rack(2.1, [TYRES, TYRES, OIL, TYRES], 0.4)(d * 0.65));
    back(m, R, 0.2, 0.36, rack(2.2, [OIL, DRAWERS, OIL, SHOEBOX], 0.36)(w * 0.6));
    for (let i = 0; i < 4; i++) T.tyre(m.push().move(w / 2 - 0.45, i * 0.15, -0.55)).pop();
    m.put(-w / 2 + 0.5, 0, -0.45, 0.4, (m) => m.ink(0xc4501c, M.plain, 0, 120).lathe([[0.17, 0.12], [0.17, 0.62], [0.05, 0.7]], 10).ink(0x2a2c2e, M.plain).block(0, 0.68, 0, 0.3, 0.2, 0.22)); // prettier-ignore
  },
  // café
  (m, R) => {
    const { w, d, r } = R;
    m.put(-w * 0.12, 0, -d + 1.6, 0, (m) => {
      m.ink(0x6e4a2c, M.wood, 9, 12)
        .box(-w * 0.36, w * 0.36, 0, 1.02, -0.6, 0)
        .ink(0xe9e4da, M.plain, 0, 190)
        .box(-w * 0.37, w * 0.37, 1.02, 1.06, -0.63, 0.03, '');
      m.ink(0xffffff, M.goods, 7, 4)
        .wall(-w * 0.32, -w * 0.32 + 0.9, 1.06, 1.62, -0.3, true)
        .ink(0xffffff, M.goods, 5, 4, 90)
        .wall(0.05, w * 0.33, 0.3, 0.95, 0.012, true);
      m.solid(-w * 0.37, w * 0.37, -0.63, 0.03, 0, 1.06);
    });
    back(m, R, 0, 0, (m) => (poster(m, 43, -0.6, 1.55, 0.8, 0.8, 0, 20), poster(m, 62, 0.6, 1.6, 0.7, 0.6, 0)));
    back(m, R, w * 0.28, 0.25, rack(1.0, [CUPS, HERBS], 0.25, 0x6e4a2c)(1));
    for (let i = 0; i < Math.min(2, Math.floor((d - 2) / 1.5)); i++)
      for (const s of [-1, 1]) {
        if (s > 0 && w < 3.4) continue;
        m.put(s * (w / 2 - 0.75), 0, -0.95 - i * 1.5, 0, (m) => {
          m.ink(0x2a2c2e, M.plain, 0, 90).lathe([[0.22, 0], [0.03, 0.03], [0.03, 0.72]], 8).ink(0x8a6238, M.wood, 4, 14).lathe([[0.32, 0.72], [0.32, 0.75], [0.001, 0.75]], 12); // prettier-ignore
          for (const q of [-1, 1]) m.put(0, 0, q * 0.55, q > 0 ? Math.PI : 0, (m) => T.chair(m, 0x8a6238));
        });
        T.bulb(m, s * (w / 2 - 0.75), R.h - 0.75, -0.95 - i * 1.5, 110);
      }
    m.put(w / 2 - 0.35, 0, -0.3, 0, (m) => T.plant(m, r, 1.3));
  },
  // convenience store: bright, aisles, fridges all along one side
  (m, R) => {
    const { w, d, r } = R;
    for (let i = 0, n = Math.floor((d - 1.2) / 0.7); i < n; i++)
      right(m, R, -d + 0.45 + i * 0.7, 0.62, (m) => T.fridge(m, () => 0.9));
    back(m, R, -0.3, 0.36, rack(1.9, [SOAP, CREAM, SOAP, PLATES], 0.36, 0xf0f2f2)(w - 1.2));
    for (let x = -w / 2 + 1.35; x < w / 2 - 1.3; x += 1.3) {
      m.put(x + 0.02, 0, -d * 0.55, L, rack(1.35, [NOODLE, BAG, SWEETS], 0.34, 0xf0f2f2)(d * 0.5));
      m.put(x - 0.02, 0, -d * 0.55, -L, rack(1.35, [CAN, SOAP, BAG], 0.34, 0xf0f2f2)(d * 0.5));
      m.put(x, 0, -d * 0.3 + 0.32, 0, rack(1.35, [SWEETS, BAG, SWEETS], 0.3, 0xf0f2f2)(0.72)); // the end that faces the door
    }
    left(m, R, -d * 0.75, 0.3, rack(1.8, [PAPERS, TOYS, CREAM, PAPERS], 0.3, 0xf0f2f2)(d * 0.4));
    left(m, R, -0.95, 0.65, (m) => {
      T.counter(m, 1.5, SWEETS, 0.95, 0xf2f2ee, 60);
      m.ink(0x2a2c2e, M.plain, 0, 130)
        .block(0.2, 0.95, -0.35, 0.34, 0.3, 0.05)
        .ink(0xffffff, M.goods, 5, 4, 100)
        .block(-0.45, 0.95, -0.35, 0.45, 0.42, 0.35);
    });
  },
  // herbs, tea, dried goods
  (m, R) => {
    const { w, d } = R;
    back(m, R, 0, 0.36, rack(2.5, [DRAWERS, DRAWERS, HERBS, HERBS, HERBS, HERBS], 0.36, 0x5a2d18)(w - 0.5));
    left(m, R, -d * 0.55, 0.36, rack(2.4, [DRAWERS, HERBS, HERBS, SWEETS, HERBS], 0.36, 0x5a2d18)(d * 0.7));
    m.put(0.2, 0, -d + 1.6, 0, (m) => T.counter(m, w - 1.2, HERBS, 0.98, 0x5a2d18, 20));
    m.put(w / 2 - 0.75, 0, -0.4, 0, (m) => {
      for (let i = 0; i < 3; i++) m.put(-0.45 + i * 0.5, 0, -i * 0.1, 0.2, (m) => (T.sack(m, 0xd9cdb0), m.ink(pick([0x7a3a1c, 0xb98a3a, 0x4a5a2a], i / 3), M.yard, 2).top(-0.2, 0.2, -0.13, 0.13, 0.27))); // prettier-ignore
    });
    lantern(m, 0, R.h - 0.5, -0.6);
    back(m, R, -w / 2 + 0.5, 0.42, (m) => altar(m, 0.2, 2.5));
  },
  // clothes
  (m, R) => {
    const { w, d, r } = R;
    left(m, R, -d * 0.5, 0.38, rack(2, [SHOEBOX, FOLDED, FOLDED, FOLDED], 0.38, 0xe9e4da)(d * 0.7));
    for (let i = 0; i < Math.min(3, Math.floor((d - 0.8) / 1.5)); i++)
      right(m, R, -1 - i * 1.55, 0.45, (m) => rail(m, (q) => r(q + i * 40), 1.35));
    back(
      m,
      R,
      -0.3,
      0,
      (m) => (poster(m, 55, -0.5, 0.3, 0.8, 1.7, 0), m.ink(0x7a4a6a, M.cloth, 30).wall(0.3, 1.2, 0.05, 2.1, 0.06)),
    );
    if (w > 3.3) m.put(0, 0, -d * 0.55, 0, (m) => rail(m, (q) => r(q + 170), 1.4));
    m.put(-w / 2 + 0.75, 0, -0.45, 0.3, (m) => dummy(m, pick([0xb33a4c, 0x2a6b6e, 0xd9a53c], r(4))));
  },
  // karaoke bar
  (m, R) => {
    const { w, d, r } = R;
    left(m, R, -d * 0.5, 0.85, (m) => sofa(m, d * 0.6, 0x5a1430));
    right(m, R, -d * 0.6, 0.85, (m) => sofa(m, d * 0.45, 0x5a1430));
    m.put(-w * 0.12, 0, -d * 0.5, L, (m) => (T.woodTable(m, 1.2, 0.5, 0.45, 0x2a1a14), m.ink(0x4a2208, M.plain, 0, 220).lathe([[0.035, 0.45], [0.035, 0.62], [0.012, 0.7]], 7).lathe([[0.03, 0.45], [0.035, 0.57]], 7, 0.25, 0, 0.05))); // prettier-ignore
    back(
      m,
      R,
      0,
      0,
      (m) => (
        m.put(0, 1.2, 0, 0, (m) => T.tv(m, 1.4)),
        m.ink(0xff3a9a, M.lamp, 120, 1).box(-w / 2 + 0.2, w / 2 - 0.2, 2.35, 2.38, 0.02, 0.05, 'b')
      ),
    );
    m.ink(0x3a8aff, M.lamp, 100, 1)
      .box(-w / 2 + 0.02, -w / 2 + 0.05, 2.2, 2.23, -d + 0.3, -0.3, 'l')
      .box(w / 2 - 0.05, w / 2 - 0.02, 2.2, 2.23, -d + 0.3, -0.3, 'r');
    m.put(w / 2 - 0.6, 0, -0.8, 0, (m) => T.counter(m, 0.9, SPIRITS, 1.05, 0x2a1a14, 60));
    m.put(-w / 2 + 0.35, 0, -0.35, 0, (m) => T.plant(m, r, 1));
  },
  // clinic
  (m, R) => {
    const { w, d } = R;
    for (let i = 0; i < Math.min(4, Math.floor((d - 1.6) / 0.6)); i++)
      left(m, R, -0.8 - i * 0.6, 0.5, (m) => T.chair(m, 0x2f7a8a));
    m.put(w * 0.12, 0, -d + 1.7, 0, (m) => (m.ink(0xe9ecec, M.plain, 0, 150).box(-w * 0.3, w * 0.3, 0, 1.08, -0.5, 0).ink(0x0b7a3c, M.plain, 0, 100).box(-w * 0.3, w * 0.3, 0.9, 0.98, -0.02, 0.012, 'b').solid(-w * 0.3, w * 0.3, -0.5, 0, 0, 1.08), m.ink(0x2a2c2e, M.plain, 0, 130).block(0.3, 1.08, -0.3, 0.42, 0.3, 0.04))); // prettier-ignore
    back(m, R, w * 0.2, 0.32, rack(1.9, [PILLS, SYRUP, PILLS, PAPERS], 0.32, 0xf0f2f2)(w * 0.5));
    back(m, R, -w / 2 + 0.6, 0.02, (m) => m.ink(0xcfd8d8, M.plain, 0, 140).wall(-0.42, 0.42, 0, 2.05));
    right(m, R, -d * 0.35, 0, (m) => (poster(m, 45, 0, 1.2, 0.7, 0.7, 0), poster(m, 61, 0.8, 1.9, 0.3, 0.3, 0)));
  },
];
// Not every door leads into a shop floor: halls of families who live behind and above their shop, seen through one door in three
const HALLS = [
  // a dark hall, the motorbike brought in, a steep stair to the family's rooms
  (m, R) => {
    const { w, d, h, r } = R,
      up = Math.min(h, 2.75);
    m.put(-w / 2 + 0.52, 0, 0, 0, (m) => {
      const n = 11,
        z = -Math.max(1.3, d - 3.1),
        e = up / n;
      m.ink([0.24, 0.15, 0.09], M.wood, 40, 24, 110);
      for (let i = 0; i < n; i++)
        m.wall(-0.42, 0.42, i * e, (i + 1) * e, z - i * 0.25).top(-0.42, 0.42, z - (i + 1) * 0.25, z - i * 0.25, (i + 1) * e);
      m.face([0.42, 0, z], [0.42, 0, z - n * 0.25], [0.42, up, z - n * 0.25]).face(
        [-0.42, 0, z - n * 0.25],
        [-0.42, 0, z],
        [-0.42, up, z - n * 0.25],
      );
      m.rod([0.42, 0.85, z], [0.42, Math.min(up + 0.6, h - 0.05), z - n * 0.25], 0.025, 4).rod(
        [0.42, 0, z],
        [0.42, 0.87, z],
        0.035,
        4,
      );
      m.solid(-0.42, 0.42, z - n * 0.25, z, 0, up);
    });
    m.put(w * 0.16, 0, -1.25, 0.25 + 0.4 * r(301), (m) => T.scooter(m, r));
    right(m, R, -d * 0.62, 0.5, (m) => (m.ink(0x4a2f1c, M.wood, 7, 16).block(0, 0, -0.24, 1.3, 0.92, 0.44), m.put(-0.2, 0.92, -0.25, 0, (m) => T.tv(m, 0.7)))); // prettier-ignore
    back(m, R, w * 0.2, 0, (m) => altar(m, 0, 1.75));
    right(m, R, -0.75, 0.2, (m) => T.shoes(m, r, 5));
  },
  // a curtain across the shop, a bench and plants before it, the light of the altar in the gap
  (m, R) => {
    const { w, d, r } = R,
      c = pick([0x7a2f35, 0x2c5560, 0xb08a4a, 0x5b6b3a, 0x8a5a78], r(302)),
      gap = 0.55 + 0.35 * r(303),
      z = -Math.min(1.7, d * 0.45);
    m.ink(0x8a8c8c, M.steel).rod([-w / 2, 2.12, z], [w / 2, 2.12, z], 0.014, 4);
    m.put(0, 0, z, 0, (m) => {
      const n = Math.max(6, Math.round((w - gap) / 0.16));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + ((w - gap) * i) / n,
          e = x + (w - gap) / n,
          q = (k) => (k % 2 ? 0.05 : -0.03);
        m.ink(c, M.cloth, 20 + (i % 3), 0).quad([x, 0.14, q(i)], [e, 0.14, q(i + 1)], [e, 2.11, q(i + 1) * 0.5], [x, 2.11, q(i) * 0.5], null, true); // prettier-ignore
      }
    });
    left(m, R, z * 0.55, 0.42, (m) => T.bench(m, Math.min(1.2, -z - 0.3)));
    m.put(w / 2 - 0.35, 0, -0.35, 0, (m) => T.plant(m, r, 0.9 + 0.5 * r(304)));
    m.put(-w * 0.1, 0, -0.35, 0.2, (m) => T.shoes(m, r, 4));
    back(m, R, w / 2 - gap / 2 - 0.1, 0, (m) => altar(m, 0, 1.3));
  },
  // the store of a trader: sacks and cartons up both walls, a hand cart's width between them
  (m, R) => {
    const { w, d, r } = R;
    for (const s of [-1, 1])
      for (let i = 0, n = Math.floor((d - 0.9) / 0.72); i < n; i++) {
        const q = (k) => r(310 + s * 40 + i * 5 + k),
          z = -0.75 - i * 0.72;
        m.put(s * (w / 2 - 0.42), 0, z, s > 0 ? -L : L, (m) => {
          if (q(1) < 0.45) for (let j = 0, k = 3 + Math.floor(q(2) * 4); j < k; j++) m.ink(pick([0xd9cdb0, 0xcfc4ae, 0xe3dcc8], q(3)), M.cloth, 30 + j * 11).block(0.03 * (j % 2), j * 0.2, 0, 0.66, 0.19, 0.5, 'd'); // prettier-ignore
          else for (let j = 0, y = 0; j < 4 && y < 1.7; j++) { const t = 0.34 + 0.16 * q(j + 2); m.put(0, y, 0, (q(j + 3) - 0.5) * 0.12, (m) => T.carton(m, 0.62, t, 0.5, q(j + 1), j < 3 && y + t < 1.7)); y += t; } // prettier-ignore
          m.solid(-0.33, 0.33, -0.25, 0.25, 0, q(1) < 0.45 ? 0.8 : 1.5);
        });
      }
    back(m, R, 0, 0.36, rack(2.1, [CASES, RICE, CASES], 0.36, 0x6e4a2c)(w - 1.9));
    m.put(0, 0, -d + 1.2, 0, (m) => T.woodTable(m, 0.9, 0.55, 0.76, 0x6e4a2c));
    right(m, R, -0.3, 0.05, (m) => T.broom(m));
  },
  (m, R) => TRADES[8](m, R),
];
const OPEN = new Set([0, 3, 4, 6, 7, 9, 12, 13, 14]); // trades without a glass front, whose door may lead into a hall
// a steel lattice that folds, drawn before a part of the door from the left
function lattice(m, w, h, part) {
  const e = -w / 2 + w * part,
    n = Math.max(3, Math.round((w * part) / 0.13)),
    s = (w * part) / n;
  m.ink([0.36, 0.38, 0.38], M.steel);
  for (let i = 0; i <= n; i++) m.block(-w / 2 + i * s, 0.02, -0.06, 0.018, h - 0.06, 0.03, 'du');
  for (let i = 0; i < n; i++)
    for (let y = 0.25, j = 0; y < h - 0.5; y += 0.62, j++) {
      const a = -w / 2 + i * s;
      m.rod([a, y + (i % 2 ? 0.3 : 0), -0.04], [a + s, y + (i % 2 ? 0 : 0.3), -0.04], 0.008, 3);
    }
  m.block(e, 0.02, -0.06, 0.05, h - 0.05, 0.05, 'du').solid(-w / 2, e, -0.09, -0.03, 0, h);
}
// The same room the other way round: what the trade puts down changes sides, each thing itself stays as it is
function mirrored(m, f) {
  const put = m.put;
  let inside = false;
  m.put = function (x, y, z, a, g) {
    if (inside) return put.call(m, x, y, z, a, g);
    inside = true;
    put.call(m, -x, y, z, -a, g);
    inside = false;
    return m;
  };
  f(m);
  delete m.put;
}
// what gathers in every room in twenty years: cartons on top of the shelves, a clock, a calendar, notices, the fuse box and its wires, and by the door
// whatever has just been put down
const RACKS = { 1: 2.05, 3: 2.1, 4: 2.3, 6: 2.1, 9: 2.1, 11: 1.8, 12: 2.4, 13: 2 }; // trades with shelves along the left wall, how high
const BARE = new Set([2, 14]); // gold and karaoke keep up appearances
const DATED = new Set([0, 7, 8]); // have a calendar already
function lived(m, { ty, w, d, h, r }) {
  if (BARE.has(ty)) return;
  const R = { w, d, h, r },
    y = RACKS[ty] && RACKS[ty] + 0.09, // on the topmost board
    pin = (side, z, up, n, a, b) => side(m, R, z, 0, (m) => poster(m, n, 0, up, a, b, 0.004));
  if (y && y + 0.42 < h)
    left(m, R, -d * 0.52, 0.18, (m) => {
      for (let i = 0, x = -d * 0.32; i < 12 && x < d * 0.32; i++) {
        const l = 0.3 + 0.28 * r(i + 200),
          t = Math.min(0.2 + 0.24 * r(i + 215), h - y - 0.12);
        if (r(i + 230) < 0.75) m.put(x + l / 2, y, 0, (r(i + 245) - 0.5) * 0.25, (m) => T.carton(m, l, t, 0.32, r(i + 260)));
        x += l + 0.04 + 0.2 * r(i + 275) ** 2;
      }
    });
  else {
    // a wall without shelves: pictures at the height of the eyes and above
    pin(left, -d * 0.3, 1.75, r(280) < 0.5 ? 62 : 63, 0.62, 0.46);
    if (d > 4) pin(left, -d * 0.72, 1.9, r(280) < 0.5 ? 63 : 62, 0.52, 0.4);
  }
  if (!DATED.has(ty)) pin(right, -d * (0.2 + 0.1 * r(282)), 1.62, 44, 0.34, 0.46);
  if (h > 2.9) (pin(right, -d * 0.62, h - 0.78, 62, 0.6, 0.42), back(m, R, w * (r(283) - 0.5) * 0.4, 0, (m) => poster(m, 61, 0, h - 0.62, 0.34, 0.34, 0.004))); // prettier-ignore
  // fuse box, from it a tube up to the ceiling and along it to the lamp
  left(m, R, -0.42, 0, (m) => {
    m.ink(0xd9d6cb, M.plain, 0, 90).box(-0.17, 0.17, 1.62, 1.98, 0, 0.07, 'b');
    m.ink(0xffffff, M.poster, 60, 0).wall(-0.15, 0.15, 1.64, 1.96, 0.074, true);
    m.ink(0xc9c7bd, M.plain, 0, 60).box(0.02, 0.05, 1.98, h, 0, 0.022, 'bud').box(-0.12, -0.095, 0.9, 1.62, 0, 0.02, 'bud');
    m.box(-0.15, -0.065, 0.82, 0.9, 0, 0.03, 'b');
  });
  m.ink(0xc9c7bd, M.plain, 0, 60).box(-w / 2, 0, h - 0.025, h - 0.003, -0.48, -0.455, 'ul');
  // just inside the door, on the side that the trade leaves free
  const x = (r(284) < 0.5 ? -1 : 1) * (w / 2 - 0.3),
    what = r(285);
  m.put(x, 0, -d * 0.86, (r(286) - 0.5) * 0.6, (m) => T.cartonPile(m, (n) => r(n + 290)));
  if (what < 0.25) m.put(-x, 0, -d * 0.84, 0, (m) => T.broom(m));
  else if (what < 0.5) m.put(-x * 0.9, 0, -d * 0.8, 0, (m) => T.fan(m));
  else if (what < 0.75) m.put(-x, 0, -d * 0.85, 0, (m) => (T.bucket(m), T.broom(m.push().move(0.05, 0, -0.05)).pop()));
}
// floor, walls and ceilings: colour of the walls, dado, floor, light (below 0: cool)
const LOOK = [
  [[0.72, 0.74, 0.68], [0.5, 0.66, 0.6], 0.5, -0.9], // noodles
  [[0.8, 0.82, 0.8], null, 0.8, -1], // pharmacy
  [[0.4, 0.04, 0.03], null, 0.7, 0.49], // gold
  [[0.7, 0.64, 0.52], null, 0.4, 0.42], // tailor
  [[0.62, 0.62, 0.58], null, 0.2, -0.85], // hardware
  [[0.82, 0.82, 0.84], null, 0.9, -1], // phones
  [[0.66, 0.7, 0.62], [0.42, 0.55, 0.5], 0.3, -0.85], // grocery
  [[0.62, 0.46, 0.4], null, 0.35, 0.4], // massage
  [[0.66, 0.7, 0.66], null, 0.6, 0.42], // home
  [[0.5, 0.5, 0.46], [0.16, 0.22, 0.3], 0.1, -0.8], // garage
  [[0.55, 0.45, 0.34], [0.2, 0.12, 0.07], 0.35, 0.46], // cafe
  [[0.86, 0.87, 0.86], null, 0.95, -1], // store
  [[0.5, 0.36, 0.22], null, 0.3, 0.42], // herbs
  [[0.8, 0.74, 0.74], null, 0.75, -0.95], // clothes
  [[0.1, 0.04, 0.1], null, 0.1, 0.22], // karaoke
  [[0.8, 0.84, 0.82], [0.45, 0.66, 0.6], 0.85, -1], // clinic
];
// ty: the trade, w x d x h metres, r(n): its lot, sign: which of the nine names (js/mod/shopart.js) hangs over the door
export function room(m, { ty, w, d, h, r, sign = 0, fine = true }) {
  const [wall, dado, pale, light] = LOOK[ty],
    was = m.sky,
    warm = light > 0 ? light : r(90) < 0.62 ? light : 0.45,
    x = w / 2;
  m.sky = warm;
  // warm lamps between -.5 and 0, cool ones below; see BODY in shade.js
  m.sky = warm > 0 ? -warm : warm;
  const a = pale > 0.55 ? [0.62, 0.6, 0.55] : pale > 0.25 ? [0.44, 0.38, 0.3] : [0.3, 0.29, 0.27];
  if (pale < 0.15) m.ink(a, M.yard, 0).top(-x, x, -d, 0, 0);
  else m.ink(a, M.tile, r(91) * 255, 40, 40, 60 + (r(92) < 0.4 ? 190 : 0)).top(-x, x, -d, 0, 0);
  m.ink([0.6, 0.6, 0.57], M.plain, 0, 20).under(-x, x, -d, 0, h);
  if (!fine) {
    m.ink(0xffffff, M.shop, ty).wall(-x, x, 0, h, -d, true);
    m.ink([0.7, 0.7, 0.7], M.shop, ty).quad([-x, 0, 0], [-x, 0, -d], [-x, h, -d], [-x, h, 0], [0.1, 0, 0.95, 1]).quad([x, 0, -d], [x, 0, 0], [x, h, 0], [x, h, -d], [0.05, 0, 0.9, 1]); // prettier-ignore
    m.ink([1, 1, 0.96], M.lamp, 130, 1).box(-0.03, 0.03, h - 0.06, h - 0.02, -d * 0.7, -d * 0.3, 'u');
    m.sky = was;
    return m;
  }
  const k = dado ? 1.15 : 0.1, // tiles, or a skirting board
    faces = (c, y0, y1, mat) => (
      m.ink(c, ...mat).wall(-x, x, y0, y1, -d),
      m.side(-x, -d, 0, y0, y1, 1).side(x, -d, 0, y0, y1, -1)
    );
  faces(wall, k, h, [M.plain, 9, 30]);
  if (dado) faces(dado, 0, k, [M.tile, 60, 20, 25, 60]);
  else faces(dim(mix(wall, [0.2, 0.18, 0.15], 0.5), 0.7), 0, k, [M.plain, 9, 60]);
  const n = d > 5 ? 2 : 1;
  for (let i = 0; i < n; i++)
    if (warm > 0) for (const q of [-1, 1]) T.bulb(m, (q * w) / 5, h - 0.12, -((i + 0.5) / n) * d, 130, 0xffd9a0);
    else for (const q of w > 3.6 ? [-1, 1] : [0]) T.tube(m, (q * w) / 4, h, -((i + 0.5) / n) * d);
  if (ty !== 1 && ty !== 2 && ty !== 11 && ty !== 15 && r(93) < 0.75)
    // ceiling fan
    m.put(0, 0, -d * 0.45, r(94) * 3, (m) => {
      m.ink(0xe4e2da, M.plain, 0, 90).rod([0, h, 0], [0, h - 0.34, 0], 0.014, 4).lathe([[0.001, h - 0.42], [0.1, h - 0.4], [0.1, h - 0.33], [0.001, h - 0.31]], 8); // prettier-ignore
      m.spun((m) => {
        for (let i = 0; i < 3; i++)
          m.put(0, h - 0.37, 0, i * 2.094, (m) =>
            m.quad([0.1, 0, -0.03], [0.62, 0.01, -0.07], [0.62, -0.02, 0.07], [0.1, -0.01, 0.03], null, true),
          );
      });
    });
  if (w > 2.4 && d > 2.8) {
    const hall = OPEN.has(ty) && r(305) < 0.36 ? HALLS[Math.floor(r(306) * 3.99)] : null,
      all = (m) => {
        (hall ?? TRADES[ty])(m, { w, d, h, r, sign });
        lived(m, { ty: hall ? 2 : ty, w, d, h, r });
      };
    if (ty !== 4 && r(307) < 0.5) mirrored(m, all);
    else all(m);
    if (OPEN.has(ty) && !hall && r(308) < 0.16) lattice(m, w, h, 0.3 + 0.25 * r(309));
  }
  m.sky = was;
  return m;
}
