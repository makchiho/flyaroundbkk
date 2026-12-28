// Which house stands where. The map knows a footprint, a height and a rough kind (js/worker.js); this file makes a type of house of it,
// from its size, its neighbours, the street it looks on to, the ground and the part of the country. Always the same one for the same
// house. It runs once per cell in the tile worker, in plain numbers, and the shaders, the near houses and the solids all read its answer.
//
// The kinds of the map (lo & 15):  0 shophouse  1 house  2 small block  5 shed  6 big hall  7 temple hall  8 canopy  (3, 4, 9, 10: towers and
// their parts, not touched here). Each kind comes in up to eight styles:
//   0 shophouse  ROW concrete row with shops   WOODROW old timber row   SINO southern row with arcades   TOWN dwellings with a car port in
//                front   STALL one storey, open to the street   GLASS new, clad in glass and steel   PLAIN a back house with no shop
//   1 house      LOW one storey, concrete   TWO two storeys, concrete   HALF below concrete, above timber   STILT timber on posts, open
//                below   TEAK the northern one with crossed gables   HIP the southern one on short footings   SHACK boards and tin
//                VILLA walled, on an estate      EXTRA (flag set): BUNGALOW of a resort   POLES in the water   GRANARY   CUBE modern
//                HUT on posts by a beach, thatch or tin over a veranda   BAR on the sand, open on all sides
//   2 block      SHOPS   FLATS with open corridors   OFFICE offices, clinics, the authorities   SCHOOL two or three long storeys
//                HOUSE a big dwelling
//   5 shed       STORE warehouse   MILL rice mill   MARKET open hall   DOME arched roof over a court   BARN long, for hens or pigs
//                GARAGE workshop   SHOPS
// How it is told:
//   * A wall looks on to a street if the kerb lies within 14 m in front of it with no other house between. The nearest such wall is the front;
//     walls nearly as near count too (corner houses). Without a street the wall with the most room before it is the front, and nothing is sold.
//   * Rows (kind 0) with a street sell; away from it, or on a lane in the outskirts, some are dwellings (TOWN). Timber rows stand in the old
//     middle of country towns, SINO rows in the old ports of the south.
//   * In the country the map takes most of what stands in a town for plain houses. Where they stand wall to wall along a street, less than
//     5 m from its kerb and among many others, they are rows with shops all the same.
//   * Houses: three neighbours of the same size and direction within 45 m make an estate (VILLA). Under 24 m2: a granary in Isan and the
//     north, elsewhere a shack. Over water, mudflat or mangrove: POLES. The rest is drawn by lot, with odds for each part of the country (ODDS).
//   * Blocks more than 2.6 times as long as deep, over 24 m, in the country: every third is a SCHOOL. Without a street: FLATS or HOUSE.
//   * Sheds: four times as long as wide in open land: BARN; big ones in rice country: MILL by lot; square and big: DOME by lot.
//   * Where the map knows what a building is used for (USE, in the four bits above the kind), that settles it.
// What is written: lo gets style * 16 (and 128 for the second eight). The byte of the foot, which these kinds do not need, gets the fronts
// (bit 0..3: walls 0..3 of js/shade/box.js), the region << 4 and 128 as the sign that all this has been done. Outlines carry
// kind + 16 * style (0..15) + 256 * front + 512 * region + 4096 in the number that was only the kind; in Bangkok (region 0) without the
// 4096, which leaves its seed sixteen times as many steps.
import { CITY } from '../../city.js';
export const S0 = { ROW: 0, WOODROW: 1, SINO: 2, TOWN: 3, STALL: 4, GLASS: 5, PLAIN: 6 };
export const S1 = {LOW: 0, TWO: 1, HALF: 2, STILT: 3, TEAK: 4, HIP: 5, SHACK: 6, VILLA: 7, BUNGALOW: 8, POLES: 9, GRANARY: 10, CUBE: 11, HUT: 12, BAR: 13}; // prettier-ignore
export const S2 = { SHOPS: 0, FLATS: 1, OFFICE: 2, SCHOOL: 3, HOUSE: 4, HOTEL: 5, CLINIC: 6, SEAT: 7, PUBLIC: 8 };
/** long floors behind galleries: schools, hospitals, the authorities, and what nobody has named; the last three stand in the country only */
export const isPublic = (st) => st === 3 || st > 5;
export const S5 = { STORE: 0, MILL: 1, MARKET: 2, DOME: 3, BARN: 4, GARAGE: 5, SHOPS: 6, FRONT: 7 };
export const REGION = { BANGKOK: 0, CENTRAL: 1, NORTH: 2, ISAN: 3, EAST: 4, WEST: 5, SOUTH: 6 };
// What the map knows about the use of a building of these kinds; 0: nothing
export const USE = {SCHOOL: 1, CLINIC: 2, OFFICE: 3, RESORT: 4, WORKS: 5, FARM: 6, GLASS: 7, SHOP: 8, HOME: 9, FUEL: 10, SHRINE: 11, MONKS: 12, SPORT: 13}; // prettier-ignore
const LOW_KINDS = new Set([0, 1, 2, 5, 6, 7, 8]);

// Country metres east and north (js/land/frame.js) to a part of the country
const OLD_PORTS = [
  [-233, -648.5],
  [-235.4, -544],
  [10.25, -724.7],
  [-98.5, -684.6],
  [-205.6, -418.4],
]; // the old quarters by their streets on the map: Phuket, Takua Pa (Si Takua Pa Road), Songkhla (Nakhon Nok Road), Trang, Ranong (Ruangrat Road), in km // prettier-ignore
export function region(E, N) {
  const e = E / 1000,
    n = N / 1000;
  if (Math.hypot(e, n) < 34) return REGION.BANGKOK;
  if (n < -280) return REGION.SOUTH;
  if (n > 185 && e < 55 + (n - 185) * 0.12) return REGION.NORTH;
  if (e > 78 && n > 30 + Math.max(0, 110 - e) * 1.2) return REGION.ISAN;
  if (e > 45 && n < 40) return REGION.EAST;
  if (e < -45 || n < -90) return REGION.WEST;
  return REGION.CENTRAL;
}
const oldPort = (E, N) => Math.min(...OLD_PORTS.map(([a, b]) => Math.hypot(E / 1000 - a, N / 1000 - b))); // km to the nearest

// chances of each style of house by region, in the order of S1 (VILLA to GRANARY come from rules of their own)
const ODDS = [
  //  LOW TWO HALF STILT TEAK HIP SHACK VILLA BUNG POLES GRAN CUBE
  [22, 40, 12, 3, 0, 0, 5, 12, 0, 0, 0, 6], // Bangkok
  [28, 24, 18, 16, 0, 0, 6, 4, 0, 0, 0, 4], // the plain
  [28, 20, 20, 8, 16, 0, 4, 2, 0, 0, 0, 2], // north
  [22, 12, 26, 30, 0, 0, 5, 2, 0, 0, 0, 3], // Isan
  [32, 26, 14, 8, 0, 0, 8, 6, 0, 0, 0, 6], // east
  [30, 22, 18, 16, 0, 0, 7, 3, 0, 0, 0, 4], // west
  [30, 20, 10, 6, 0, 24, 5, 2, 0, 0, 0, 3], // south
];
const lot = (r, odds) => {
  let s = 0;
  for (const o of odds) s += o;
  r *= s;
  for (let i = 0; i < odds.length; i++) if ((r -= odds[i]) < 0) return i;
  return 0;
};
const mix = (a, b, t) => a + (b - a) * t,
  fr = Math.fround;
// the seed of a low house, as BOX_VS works it out in single precision
export const seedOf = (ax, ay, ab) => {
  const t = fr(fr(fr(ax * fr(0.01371)) + fr(ay * fr(0.02713))) + fr(ab * fr(0.0077)));
  return t - Math.floor(t);
};
const hash = (s, n) => {
  let h = (Math.floor(s * 16777216) ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

// ---- the shape of the roof ----
// for the styles of houses: least and greatest rise as a share of the width, the most it rises, overhang; share with hips; height of the floor
export const HOUSES = [
  [0.24, 0.34, 3.4, 0.75, 0.55, 0.35], // LOW
  [0.26, 0.38, 4.2, 0.7, 0.6, 0.3], // TWO
  [0.26, 0.36, 3.8, 0.75, 0.35, 0.3], // HALF
  [0.32, 0.44, 4.0, 0.9, 0.15, 2.2], // STILT
  [0.46, 0.58, 4.6, 0.9, 0, 1.9], // TEAK
  [0.42, 0.52, 4.4, 0.85, 1, 0.75], // HIP
  [0.14, 0.24, 1.6, 0.4, 0, 0.12], // SHACK
  [0.32, 0.44, 4.6, 0.8, 0.8, 0.45], // VILLA
  [0.42, 0.6, 4.2, 1.1, 0.35, 0.6], // BUNGALOW
  [0.24, 0.34, 2.6, 0.7, 0, 1.6], // POLES
  [0.4, 0.5, 2.0, 0.55, 0, 1.3], // GRANARY
  [0, 0, 0, 0, 0, 0.35], // CUBE
  [0.5, 0.7, 3.4, 0.9, 0.45, 1.15], // HUT
  [0.5, 0.66, 3.2, 1.1, 0.8, 0.15], // BAR
];
// { hr: rise, rl: half length of the ridge as a share, ov: overhang, par: parapet, wt: height of the wall, H, foot: height of the lowest floor }
// The same sums stand in GLSL in js/shade/box.js: roofForm().
export function form(k, st, s, L, W, H) {
  const f = { hr: 0, rl: 0.5, ov: 0, par: 0, wt: H, H, foot: 0 };
  if (k === 0) {
    if (st === S0.WOODROW || st === S0.SINO || st === S0.STALL) {
      f.hr = Math.min(W * (st === S0.STALL ? 0.16 : 0.3), st === S0.STALL ? 1.4 : 2.6);
      f.ov = 0.5;
      f.wt = Math.max(H - f.hr * 0.6, 2.4);
    } else if (st === S0.GLASS) f.par = 0.9;
    else if (s < 0.22) ((f.hr = Math.min(W * 0.22, 1.6)), (f.ov = 0.25));
    else f.par = s > 0.35 ? 0.42 : 0; // higher ones make a tray of every shop, seen from above
    // a single one, deeper than it is wide, slopes down to its street
    if (f.hr > 0 && W < 7.5 && L > 1.3 * W) f.rl = Math.max(0.5 - (W / L) * 0.45, 0.02);
  } else if (k === 1) {
    const [a, b, most, ov, hip, foot] = HOUSES[st];
    if (st === S1.STILT || st === S1.TEAK) f.H = H = Math.max(H, 5.4);
    if (st === S1.POLES || st === S1.GRANARY) f.H = H = Math.max(H, 4.4);
    f.hr = Math.min(W * mix(a, b, s), most);
    f.ov = ov;
    // tall enough for a door below the eaves, which hang the lower the steeper the roof is
    f.wt = Math.max(H - f.hr * 0.55, foot + 2.2 + (1.5 * ov * f.hr) / Math.max(W, 1));
    f.rl = hash8(s) < hip ? Math.max(0.5 - (W / L) * 0.45, 0.02) : 0.5;
    f.foot = foot;
    if (st === S1.CUBE) f.par = 0.6;
  } else if (k === 2) {
    if ((isPublic(st) && W < 20) || st === S2.HOUSE || st === S2.HOTEL || (st === S2.OFFICE && s < 0.4) || (s < 0.18 && W < 16)) {
      f.hr = Math.min(W * (st === S2.SHOPS ? 0.13 : 0.24), 4);
      f.ov = isPublic(st) ? 1.1 : 0.6;
      f.rl = st === S2.HOUSE || st === S2.HOTEL ? Math.max(0.5 - (W / L) * 0.45, 0.02) : 0.5;
      f.wt = Math.max(H - f.hr * 0.5, 3);
    } else f.par = 0.8;
  } else if (k === 5) {
    f.hr = st === S5.DOME ? Math.min(W * 0.3, 7) : st === S5.MILL ? Math.min(W * 0.2, 5) : Math.min(W * 0.13, 4);
    f.ov = st === S5.BARN || st === S5.MARKET ? 1 : 0.45;
    if (st === S5.DOME) f.wt = Math.max(H - f.hr * 0.5, 4);
  } else if (k === 6) f.par = 1.2;
  else if (k === 7) ((f.hr = W * 0.62), (f.ov = 0.9), (f.wt = H * 0.55));
  else if (k === 8) ((f.foot = Math.max(H - 0.22, 2)), (f.hr = s > 0.5 ? Math.min(W * 0.1, 1.2) : 0));
  return f;
}
const hash8 = (s) => {
  const v = s * 13.7;
  return v - Math.floor(v);
};

// ---- what lies on the roof ----
// share of the houses of each style with sheets instead of tiles
export const SHEETS = [0.45, 0.3, 0.5, 0.6, 0.12, 0.2, 1, 0, 0.12, 1, 0.8, 1, 0.38, 0];
export const THATCH = [0.31, 0.235, 0.15]; // palm leaf, on what has no sheets from HUT on
/** how deep the veranda of a hut goes into the house, d: from its front to its back; also in houseWall() of js/shade/low.js */
export const veranda = (d) => Math.min(1.8, d * 0.32);
export const TILE_INK = [[0.36, 0.14, 0.08], [0.36, 0.34, 0.31], [0.25, 0.16, 0.12], [0.1, 0.23, 0.17], [0.11, 0.17, 0.3]]; // prettier-ignore
export const SHEET_INK = [[0.47, 0.47, 0.45], [0.33, 0.21, 0.14], [0.13, 0.25, 0.36], [0.14, 0.29, 0.2], [0.4, 0.16, 0.1], [0.52, 0.49, 0.4]]; // prettier-ignore
const frac = (v) => v - Math.floor(v);
export const h11 = (p) => {
  p = frac(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return frac(p);
};
// { sheet, thatch, kd, ink, rust }: the same sums as roofLook() in js/shade/low.js. rc: the colour seen from the air, linear
export function roofLook(k, st, s, rc, W = 0) {
  const r = h11(s * 71.3 + 0.7),
    kd = h11(s * 33.7 + 0.3),
    sheet = (k > 4 && k < 6) || k === 8 ? true : k === 1 ? r < SHEETS[st] : k === 0 ? (st === S0.SINO ? W > 30 : r < 0.7 || W > 13) : r < 0.5,
    thatch = !sheet && k === 1 && st > 11,
    lum = Math.min(rc[0] * 0.3 + rc[1] * 0.55 + rc[2] * 0.15, 0.75);
  let m = sheet ? SHEET_INK[kd < 0.46 ? 0 : kd < 0.64 ? 1 : kd < 0.74 ? 2 : kd < 0.84 ? 3 : kd < 0.93 ? 4 : 5] : TILE_INK[k === 1 && st === S1.TEAK ? 2 : kd < 0.42 ? 0 : kd < 0.62 ? 1 : kd < 0.76 ? 2 : kd < 0.88 ? 3 : 4]; // prettier-ignore
  if (thatch) m = THATCH.map((v) => v * (0.75 + 0.5 * kd));
  return { sheet, thatch, kd, ink: m.map((v, i) => mix(mix(lum, rc[i], 0.75), v * (0.6 + 1.15 * lum), thatch ? 0.85 : 0.52)) };
}

// ---- the streets round a house ----
const SPOT = new Float64Array(4);
export class Streets {
  // lines: [{ x, y, w, c, h }] in metres from the middle of the cell, y to the north; reach: how far off a street still counts
  constructor(lines, reach = 46) {
    let n = 0;
    for (const o of lines) if (o.c <= 7 && !o.h) n += Math.max(0, o.x.length - 1);
    this.q = new Float64Array(n * 6); // six numbers to a piece of street: from, to, half its width, its class
    // by squares of 32 m: where the chain of its pieces begins; each link: where the piece lies in q, the next link
    this.first = new Map();
    this.piece = [];
    this.next = [];
    this.d = 99;
    this.c = 9;
    const last = new Map(),
      { q, first, piece, next } = this;
    let at = 0;
    for (const o of lines) {
      if (o.c > 7 || o.h) continue;
      for (let i = 1; i < o.x.length; i++, at += 6) {
        const x0 = (q[at] = o.x[i - 1]),
          z0 = (q[at + 1] = -o.y[i - 1]),
          x1 = (q[at + 2] = o.x[i]),
          z1 = (q[at + 3] = -o.y[i]);
        q[at + 4] = o.w / 2;
        q[at + 5] = o.c;
        for (let a = Math.floor((Math.min(x0, x1) - reach) / 32); a <= (Math.max(x0, x1) + reach) / 32; a++)
          for (let b = Math.floor((Math.min(z0, z1) - reach) / 32); b <= (Math.max(z0, z1) + reach) / 32; b++) {
            const k = a * 4099 + b,
              e = piece.push(at) - 1,
              l = last.get(k);
            next.push(-1);
            if (l === undefined) first.set(k, e);
            else next[l] = e;
            last.set(k, e);
          }
      }
    }
  }
  // from a wall looking along nx, nz: metres to the nearest kerb in front of it, and the class of the street
  from(x, z, nx, nz) {
    this.look(x, z, nx, nz);
    return [this.d, this.c];
  }
  // the same without an answer to throw away: it is in this.d and this.c
  look(x, z, nx, nz) {
    SPOT[0] = x;
    SPOT[1] = z;
    SPOT[2] = nx;
    SPOT[3] = nz;
    this.wall(SPOT, 0);
  }
  // ... and of a wall that begins at p in a table: every fraction handed to a function costs a browser a few bytes
  wall(T, p) {
    const x = T[p],
      z = T[p + 1],
      nx = T[p + 2],
      nz = T[p + 3];
    let best = 99,
      cls = 9;
    const S = this.q,
      { piece, next } = this;
    for (let e = this.first.get(Math.floor(x / 32) * 4099 + Math.floor(z / 32)) ?? -1; e >= 0; e = next[e]) {
      const q = piece[e],
        ax = S[q] - x,
        az = S[q + 1] - z,
        ex = S[q + 2] - S[q],
        ez = S[q + 3] - S[q + 1],
        t = Math.max(0, Math.min(1, -(ax * ex + az * ez) / (ex * ex + ez * ez || 1))),
        dx = ax + ex * t,
        dz = az + ez * t,
        d2 = dx * dx + dz * dz,
        far = best + S[q + 4];
      if (d2 >= far * far) continue;
      const d = Math.sqrt(d2);
      if (d > 0.5 && dx * nx + dz * nz < 0.55 * d) continue;
      best = d - S[q + 4];
      cls = S[q + 5];
    }
    this.d = best;
    this.c = cls;
  }
}
// a map of what is built, 1 bit for each 1.25 m, to look along a line of sight
export class Plan {
  constructor(S, bits = null) {
    this.n = 1024;
    this.k = this.n / S;
    this.S = S;
    this.bits = bits?.fill(0) || new Uint8Array(this.n * this.n);
  }
  box(x, z, c, n, hl, hw, id) {
    const e = Math.abs(c) * hl + Math.abs(n) * hw,
      f = Math.abs(n) * hl + Math.abs(c) * hw,
      { k, S } = this;
    for (let i = Math.max(0, Math.ceil((x - e + S / 2) * k)); i <= Math.min(this.n - 1, (x + e + S / 2) * k); i++)
      for (let j = Math.max(0, Math.ceil((z - f + S / 2) * k)); j <= Math.min(this.n - 1, (z + f + S / 2) * k); j++) {
        const dx = i / k - S / 2 - x,
          dz = j / k - S / 2 - z;
        if (Math.abs(dx * c - dz * n) < hl && Math.abs(dx * n + dz * c) < hw) this.bits[j * this.n + i] = id;
      }
  }
  // a wall as far as one sees of it from outside
  line(x, z, nx, nz, l, id) {
    const { k, S, n } = this;
    for (let t = -l / 2 + 0.4; t < l / 2; t += 1) {
      const i = Math.floor((x + nz * t - nx * 0.7 + S / 2) * k),
        j = Math.floor((z - nx * t - nz * 0.7 + S / 2) * k);
      if (i >= 0 && j >= 0 && i < n && j < n) this.bits[j * n + i] = id;
    }
  }
  at(x, z) {
    const i = Math.floor((x + this.S / 2) * this.k),
      j = Math.floor((z + this.S / 2) * this.k);
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? 0 : this.bits[j * this.n + i];
  }
  // free metres in front of a wall, up to far
  free(x, z, nx, nz, far) {
    for (let d = 1.6; d < far; d += 1.2) if (this.at(x + nx * d, z + nz * d)) return d;
    return far;
  }
  // the same for the wall that begins at p in the table T
  before(T, p, far) {
    const { k, n, bits } = this,
      x = T[p] + this.S / 2,
      z = T[p + 1] + this.S / 2,
      nx = T[p + 2],
      nz = T[p + 3];
    for (let d = 1.6; d < far; d += 1.2) {
      const i = Math.floor((x + nx * d) * k),
        j = Math.floor((z + nz * d) * k);
      if (i >= 0 && j >= 0 && i < n && j < n && bits[j * n + i]) return d;
    }
    return far;
  }
}

const named = (use) =>
  use === USE.SCHOOL ? S2.SCHOOL : use === USE.CLINIC ? S2.CLINIC : use === USE.OFFICE ? S2.SEAT : S2.PUBLIC;
// the types of the kinds: r(n) draws numbers for this house; o: what is known about it
function style(k, o, r, E, N) {
  const { L, W, H, reg, near, twins, wet, cls, use } = o,
    A = L * W,
    city = reg === REGION.BANGKOK,
    sells = o.sells && use !== USE.HOME && use !== USE.MONKS;
  if (k === 0) {
    if (!sells) return H < 4.4 ? S0.STALL : r(1) < 0.55 ? S0.TOWN : S0.PLAIN;
    if (H < 4.4) return S0.STALL;
    if (H < 9.5 && reg === REGION.SOUTH && r(2) < 0.08 + 0.72 * Math.min(1, Math.max(0, 1.6 - oldPort(E, N) * 0.6))) return S0.SINO; // all of the old quarter, none 3 km away
    if (H < 8.2 && r(3) < (city ? 0.07 : near > 9 ? 0.3 : 0.14)) return S0.WOODROW;
    if (cls > 5 && r(4) < 0.4) return S0.TOWN;
    return r(5) < 0.06 ? S0.GLASS : S0.ROW;
  }
  if (k === 1) {
    if (wet) return S1.POLES;
    if (use === USE.RESORT && A < 130) return S1.BUNGALOW;
    if (use === USE.MONKS && A > 24) return r(7) < 0.4 ? S1.STILT : r(7) < 0.7 ? S1.HALF : S1.TWO;
    if (A < 24) return (reg === REGION.ISAN || reg === REGION.NORTH) && r(6) < 0.6 ? S1.GRANARY : S1.SHACK;
    if (twins > 3 && H > 4) return S1.VILLA;
    if (reg === REGION.SOUTH && A < 62 && H < 6 && twins > 2 && r(8) < 0.7) return S1.BUNGALOW;
    if (reg === REGION.EAST && A < 50 && twins > 3 && r(8) < 0.5) return S1.BUNGALOW;
    const odds = ODDS[reg].slice();
    if (H > 6.4) ((odds[S1.LOW] = odds[S1.SHACK] = odds[S1.HIP] = 0), (odds[S1.STILT] *= 0.8));
    if (H < 4.6) ((odds[S1.TWO] = odds[S1.HALF] = odds[S1.VILLA] = odds[S1.CUBE] = 0), (odds[S1.STILT] *= 0.7));
    if (A > 220) ((odds[S1.SHACK] = odds[S1.STILT] = 0), (odds[S1.TEAK] *= 0.5));
    if (near > 14) ((odds[S1.STILT] *= 0.6), (odds[S1.TEAK] *= 0.7));
    return lot(r(7), odds);
  }
  if (k === 2) {
    if (use === USE.SCHOOL && L > 18) return S2.SCHOOL;
    if (use === USE.CLINIC || use === USE.OFFICE || use === USE.SCHOOL) return !city && L > 14 && H > 3.6 ? named(use) : S2.OFFICE;
    if (use === USE.RESORT) return !city && H < 13 ? S2.HOTEL : S2.FLATS;
    if (use === USE.SHOP && o.sells) return S2.SHOPS;
    if (use === 0 && L > 24 && L > W * 2.6 && H > 5 && H < 15 && r(9) < (city ? 0.1 : 0.34) && near < 9) return city ? S2.SCHOOL : S2.PUBLIC;
    if (sells && (cls < 6 || r(10) < 0.5)) return r(11) < 0.08 && A > 160 ? S2.OFFICE : S2.SHOPS;
    if (H > 9 && A > 130) return S2.FLATS;
    if (A > 420) return r(12) < 0.5 ? (city ? S2.OFFICE : S2.PUBLIC) : S2.FLATS;
    return S2.HOUSE;
  }
  if (k === 5) {
    if (o.shed >= 0) return o.shed;
    if (use === USE.FARM || use === USE.GLASS) return S5.BARN;
    if (use === USE.SPORT) return S5.DOME;
    if (use === USE.MONKS && !city) return S5.MARKET; // the open sala of a temple
    if (use === USE.SCHOOL) return r(14) < 0.6 ? S5.DOME : S5.MARKET;
    if (use === USE.SHOP) return sells && H > 6 ? S5.SHOPS : S5.MARKET;
    if (use === USE.WORKS) return A > 700 && !city && r(13) < 0.12 ? S5.MILL : S5.STORE;
    if (L > W * 3.6 && L > 34 && !city) return S5.BARN;
    if (A > 700 && !city && (reg === REGION.CENTRAL || reg === REGION.ISAN || reg === REGION.NORTH) && r(13) < 0.16)
      return S5.MILL;
    if (A > 420 && W > 16 && L < W * 2.4 && r(14) < (city ? 0.05 : 0.16)) return S5.DOME;
    if (sells && A > 260 && r(15) < 0.12) return S5.MARKET;
    if (sells && H > 6 && near > 8 && r(16) < 0.5) return S5.SHOPS;
    return A < 420 && r(17) < 0.6 ? S5.GARAGE : S5.STORE;
  }
  return 0;
}

// does a neighbour stand against one of the walls beside the front?
function joined(o, plan) {
  const f = o.w + 5 * F.indexOf(1);
  for (let p = o.w; p < o.w + 5 * o.nw; p += 5) {
    if (WALL[p + 4] < 3 || Math.abs(WALL[p + 2] * WALL[f + 2] + WALL[p + 3] * WALL[f + 3]) > 0.35) continue;
    const at = plan.at(WALL[p] + WALL[p + 2] * 1.4, WALL[p + 1] + WALL[p + 3] * 1.4);
    if (at && at !== o.id) return true;
  }
  return false;
}
// what a building is used for travels to typify() in the bits of the style
export const purpose = (k, use) => (use && LOW_KINDS.has(k) ? 16 * use : 0);
// which side of a box has the windows and the shop, as js/shade/low.js has it: the ends of a single deep house, else the long sides
const wasFront = (i, L, W) => (L < 23 && W < 9 && L > W * 1.35 ? i < 2 : i > 1 || W > 12);
const OLD_TOWN = CITY.oldTown || [0, 0, 0];
// ... and which houses are shophouses there, as isShop() of the same file has it (importing it would go round in a circle)
const wasShop = (k, s, H, town) => k === 0 || (k === 2 && (s < 0.5 || H < 19 || town)) || (k === 1 && town) || (k === 5 && H > 6 && (town || s < 0.5));
// The seed of an outline shares its number with the kind, the style and the region, which leaves it 32,768 steps in Bangkok, and the sums of the painter
// (js/shade/low.js) give a wholly different house for the next step. So that every house of Bangkok keeps the look it has always had this takes
// the nearest step with the same lots for its bays, one paint or many, the same colour and the same windows. Without one the colour gives way
export function grid(s) {
  const bays = Math.floor(s * 61),
    one = h11(s * 19.3 + 4) < 0.45,
    half = h11(s * 5.3) < 0.5,
    ink = Math.floor(h11(s * 31.7 + 2) * 13),
    side = Math.floor(h11(s * 47 + 1) * 13),
    K = 32768,
    at = Math.min(Math.round(s * K), K - 2);
  let best = at,
    most = -1;
  for (let d = 0; d < 540 && most < 19; d++)
    for (let i = at - d; i <= at + d; i += d ? 2 * d : 1) {
      if (i < 0 || i > K - 2) continue;
      const q = i / K;
      if (Math.floor(q * 61) !== bays) continue;
      const n = (h11(q * 19.3 + 4) < 0.45 === one ? 8 : 0) + (h11(q * 5.3) < 0.5 === half ? 4 : 0) + (Math.floor(h11(q * 31.7 + 2) * 13) === ink ? 6 : 0) + (Math.floor(h11(q * 47 + 1) * 13) === side ? 1 : 0);
      if (n > most) ((best = i), (most = n));
    }
  return best / K;
}
// cell: { a, b, poly, cars, lanes } as js/worker.js makes it; E0, N0: its south-west corner in country metres; S: its side;
// landKind(E, N): the cover of the ground (KIND of js/land/index.js) or nothing
const SAND = 8,
  OPEN = new Set([0, 9]); // the sea, for landKind()
// is there a beach within a walk of ten minutes: sand, and the sea right behind it
export function seaside(E, N, landKind, known) {
  const k = Math.floor(E / 100) * 100000 + Math.floor(N / 100);
  if (known.has(k)) return known.get(k);
  let yes = false;
  for (let d = 60; d <= 660 && !yes; d += 40)
    for (let i = 0; i < 12 && !yes; i++) {
      const u = Math.sin((i * Math.PI) / 6),
        v = Math.cos((i * Math.PI) / 6);
      if (landKind(E + u * d, N + v * d) !== SAND) continue;
      let sea = 0;
      for (const q of [80, 160, 240, 320]) if (OPEN.has(landKind(E + u * (d + q), N + v * (d + q)))) sea++;
      yes = sea > 2;
    }
  known.set(k, yes);
  return yes;
}
// ... and is there sand before the door
const SHORE = 7; // metres above the sea: higher up is no beach, however near the sand lies on the map
const TALL = 2.9; // with the floor at 1.15 m that is a post of four metres: on steeper ground nobody sets a hut
function strand(E, N, landKind) {
  for (let d = 0; d <= 70; d += 14)
    for (let i = 0; i < (d ? 8 : 1); i++) if (landKind(E + Math.sin((i * Math.PI) / 4) * d, N + Math.cos((i * Math.PI) / 4) * d) === SAND) return true;
  return false;
}
// how much sea a wall looks at, and sand before it: (E, N) its house, (nx, nz) outwards
function outlook(E, N, nx, nz, landKind) {
  let n = 0;
  for (const t of [-0.6, 0, 0.6])
    for (let d = 14; d < 110; d += 16) {
      const k = landKind(E + (nx - nz * t) * d, N - (nz + nx * t) * d);
      n += OPEN.has(k) ? 1 : k === SAND ? 0.4 : 0;
    }
  return n;
}
// Where guest houses stand side by side behind a beach, every second or third sets tables on the sand in the evening: of those with a wall that
// looks at the sea over sand, low and with nothing between, no two within APART metres. -> [box or outline, number of the wall, x, z, nx, nz, l, ...];
// the first is where the house begins in cell.a, or -1 - its first corner in poly.a. Built by dinner() of beach.js
const APART = 60;
function dine(cell, all, plan, roads, E0, N0, S, landKind) {
  const L = [],
    out = [],
    inns = all.filter((o) => o.guests);
  for (const o of inns) {
    const ag = o.ring ? cell.poly.ag : cell.ag,
      low = ag ? ag[(o.ring ? o.ring[0] : o.i / 4) * 2] : 0;
    if (low > SHORE) continue;
    const E = E0 + S / 2 + o.x,
      N = N0 + S / 2 - o.z;
    let best = null;
    for (let i = 0; i < o.nw; i++) {
      const p = o.w + i * 5,
        x = WALL[p],
        z = WALL[p + 1],
        nx = WALL[p + 2],
        nz = WALL[p + 3],
        l = WALL[p + 4];
      if (l < 6 || plan.free(x, z, nx, nz, 9) < 6) continue;
      roads.look(x, z, nx, nz);
      if (roads.d < 12) continue;
      let sand = false;
      for (let d = 4; d <= 40 && !sand; d += 6) sand = landKind(E + x - o.x + nx * d, N - (z - o.z) - nz * d) === SAND;
      const sea = sand ? outlook(E + x - o.x, N - (z - o.z), nx, nz, landKind) : 0;
      if (sea > 3 && (!best || sea > best.sea)) best = { sea, w: [i, x, z, nx, nz, l] };
    }
    if (best) L.push({ o, w: best.w, r: hash(o.s, 31) });
  }
  for (const c of [...L].sort((p, q) => p.r - q.r)) {
    const d = (q) => Math.hypot(q.w[1] - c.w[1], q.w[2] - c.w[2]);
    if (inns.filter((o) => Math.hypot(o.x - c.w[1], o.z - c.w[2]) < 250).length < 3 || out.some((q) => d(q) < APART)) continue;
    out.push(c);
  }
  return Float32Array.from(out.flatMap(({ o, w }) => [o.ring ? -1 - o.ring[0] : o.i, ...w]));
}
export const DINE = 7; // numbers to a terrace
// the streets of the map as the table of a tile has them, by its 16 cells: enough for the houses of the tile next door
export function mapped(T) {
  const cells = [];
  let r = 0,
    p = 0;
  for (const c of T.c) {
    const L = [];
    for (const end = r + c[5]; r < end; r++) {
      const x = [],
        y = [];
      for (const to = p + T.rn[r]; p < to; p++) (x.push(T.rx[p] / 10), y.push(T.ry[p] / 10));
      if (!(T.rf[r] & 48)) L.push({ x, y, w: T.rw[r] / 10, c: T.rc[r] }); // neither in a tunnel nor on a bridge
    }
    cells.push(L);
  }
  return cells;
}
// the streets just over the edge of cell k of a tile of 4 x 4: a house by the edge often stands on one. Shifted to the middle of the cell.
// round: 'u_v' -> mapped() of the tile u to the east and v to the north
export function beside(roads, k, S, round = null, reach = 48) {
  const out = [],
    R = S / 2 + reach;
  for (let v = -1; v < 2; v++)
    for (let u = -1; u < 2; u++) {
      const i = (k % 4) + u,
        j = (k >> 2) + v;
      if (!u && !v) continue;
      const a = Math.floor(i / 4),
        b = Math.floor(j / 4),
        there = a || b ? round?.get(a + '_' + b) : roads;
      for (const o of there?.[(j & 3) * 4 + (i & 3)] || []) {
        if (o.c > 7 || o.h) continue;
        for (let e = 1; e < o.x.length; e++) {
          const x0 = o.x[e - 1] + u * S,
            x1 = o.x[e] + u * S,
            y0 = o.y[e - 1] + v * S,
            y1 = o.y[e] + v * S;
          // (most are far away: nothing is made for those)
          if ((x0 < R || x1 < R) && (x0 > -R || x1 > -R) && (y0 < R || y1 < R) && (y0 > -R || y1 > -R)) out.push({ x: [x0, x1], y: [y0, y1], w: o.w, c: o.c, f: o.f });
        }
      }
    }
  return out;
}
let sheet = null; // a megabyte, used again for every cell
// A page of the city has sixty thousand houses, and a phone has to clear away whatever is made for one of them and thrown away. So the walls of
// all houses of a cell lie in one table, five numbers each: middle x, z, outwards nx, nz, length; and the lists for the house at hand are used again
let WALL = new Float64Array(5 * 4 * 4096),
  FAR = new Float64Array(64), // metres to the street before each wall
  F = new Uint8Array(64), // 1: a front
  G = new Uint8Array(64); // the next F, while the last one is still asked
// room for so many numbers in WALL
const room = (n) => {
  if (n <= WALL.length) return;
  const more = new Float64Array(Math.max(n, WALL.length * 2));
  more.set(WALL);
  WALL = more;
};
const swap = () => {
  const f = F;
  F = G;
  G = f;
};
// One house, a box (i: where it begins in cell.a) or an outline (ring). Whatever is found out about it later has its place from the beginning:
// where some have a field and others not, browsers throw away what they had made fast and begin again, which took longer than all the rules
class House {
  constructor() {
    this.ring = null;
    this.i = this.k = this.use = 0;
    this.x = this.z = this.L = this.W = this.H = this.s = this.c = this.n = 0.5;
    this.walls = null; // of an outline as rings() gives it
    this.w = this.nw = 0; // where its walls begin in WALL, and how many
    this.next = null; // in the same square of 45 m
    this.id = this.shed = this.st = 0; // st: what broad() has decided, 0: nothing
    this.tiled = this.low = this.guests = false;
    // what dress() finds out, for style()
    this.sells = this.wet = false;
    this.reg = this.near = this.twins = this.cls = 0;
  }
  set(ring, i, k, use, x, z, L, W, H, s) {
    this.ring = ring;
    this.i = i;
    this.k = k;
    this.use = use;
    this.x = x;
    this.z = z;
    this.L = L;
    this.W = W;
    this.H = H;
    this.s = s;
    this.c = this.n = 0.5;
    this.walls = this.next = null;
    this.w = 0;
    this.nw = 4;
    this.id = this.st = 0;
    this.shed = -1;
    this.tiled = this.low = this.guests = false;
    return this;
  }
}
const BOXES = []; // the houses of the last cell, for the next one
// Out in the country what the map calls large and broad is a school, a hospital, an office of the authorities: long floors behind galleries, unless
// it is said to be a shop. The painter knew it for a mall and drew panes five metres high round all its walls. Low towers are flats and offices
// a large plain house on the ground of a temple is one of its halls, under the roof of a hall. (A school with a name of its own often stands there too)
const HALLS = 48; // metres from hall to hall; no more than two follow one that the map knows
function sacred(o, wats) {
  const A = o.L * o.W,
    [L, W] = o.L > o.W ? [o.L, o.W] : [o.W, o.L];
  if (o.ring || o.L < o.W || A < 170 || W < 8 || W > 22 || L > W * 3.2 || (L < W * 1.25 && o.use !== USE.MONKS) || o.H > 15) return false;
  if (o.use) return o.use === USE.MONKS;
  const q = wats.find((q) => q.more > 0 && Math.hypot(q.x - o.x, q.z - o.z) < HALLS);
  if (q) q.more--;
  return !!q;
}
function broad(o, b, poly) {
  if (o.k !== 3 && o.k !== 4 && o.k !== 6) return;
  if (o.ring ? poly.p[o.ring[0] * 3 + 1] > 0 : o.k !== 6 && b[o.i + 3] >> 8) return; // a station that hangs over its street, the upper part of a tower
  if (o.k !== 6) {
    if (o.H < 24) ((o.st = o.k === 4 ? S2.OFFICE : S2.FLATS), (o.k = 2));
  } else if (o.use === USE.FARM || o.use === USE.WORKS || (o.use === USE.MONKS && o.H < 9 && o.L * o.W < 900)) o.k = 5;
  else if (o.use !== USE.SHOP) ((o.k = 2), (o.st = named(o.use)));
}
export function typify(cell, E0, N0, S, landKind = null, more = null) {
  const { a, b, poly } = cell;
  if (!a && !poly) return;
  const roads = new Streets([...(cell.cars || []), ...(cell.lanes || []), ...(more || [])]),
    plan = new Plan(S, (sheet ??= new Uint8Array(1024 * 1024))),
    all = [],
    beach = new Map(),
    first = new Map(), // of the houses in a square of 45 m, and the last
    last = new Map();
  let boxes = 0,
    walls = 0; // numbers in WALL
  const put = (o) => {
    all.push(o);
    o.id = 1 + (all.length % 255);
    const k = Math.floor(o.x / 45) * 4099 + Math.floor(o.z / 45);
    if (last.has(k)) last.get(k).next = o;
    else first.set(k, o);
    last.set(k, o);
  };
  if (a)
    for (let i = 0; i < a.length; i += 4) {
      const lo = b[i + 3] & 255,
        an = (b[i] / 65535) * 3.14159265;
      if ((lo & 15) === 9 || (lo & 15) === 10) continue;
      const o = (BOXES[boxes++] ??= new House()).set(null, i, lo & 15, lo >> 4, (a[i] / 65535 - 0.5) * S, (0.5 - a[i + 1] / 65535) * S, a[i + 2] / 50, a[i + 3] / 50, b[i + 1] / 20, seedOf(a[i], a[i + 1], b[i])); // prettier-ignore
      o.c = Math.cos(an);
      o.n = Math.sin(an);
      if (o.k !== 8) plan.box(o.x, o.z, o.c, o.n, o.L / 2, o.W / 2, 1 + ((all.length + 1) % 255));
      put(o);
      const { x, z, c, n, L, W } = o;
      o.w = walls;
      room(20 + walls);
      for (let q = 0; q < 4; q++, walls += 5) {
        const s = q & 1 ? -1 : 1,
          u = q < 2 ? s * c : s * n, // outwards
          v = q < 2 ? -s * n : s * c,
          far = (q < 2 ? L : W) / 2;
        WALL[walls] = x + u * far;
        WALL[walls + 1] = z + v * far;
        WALL[walls + 2] = u;
        WALL[walls + 3] = v;
        WALL[walls + 4] = q < 2 ? W : L;
      }
    }
  if (poly) {
    // the square of 50 m an outline stands in goes with each of its corners, so that the shader knows which ones real geometry replaces
    const ag = (poly.ag ??= new Float32Array((poly.a.length / 5) * 2));
    for (const o of rings(poly)) {
      put(o);
      o.w = walls;
      o.nw = o.walls.length;
      room(walls + 5 * o.nw);
      for (const w of o.walls) for (let e = 0; e < 5; e++) WALL[walls++] = w[e];
      o.walls = null;
      if (o.nw >= F.length) ((F = new Uint8Array(o.nw * 2)), (G = new Uint8Array(o.nw * 2)), (FAR = new Float64Array(o.nw * 2)));
      const q = square(o.x, o.z, S);
      for (let v = o.ring[0]; v < o.ring[2]; v++) ag[v * 2 + 1] = (ag[v * 2 + 1] % 64) + 64 * q;
    }
  }
  // the outlines of polygons are filled wall by wall: enough for a look across the street
  for (const o of all) if (o.ring) for (let p = o.w; p < o.w + 5 * o.nw; p += 5) plan.line(WALL[p], WALL[p + 1], WALL[p + 2], WALL[p + 3], WALL[p + 4], o.id);
  // (a function of its own and not the body of a loop: a browser makes a running loop fast once and everything that is called once more)
  const seeds = new Float64Array(2), // of the house, of its estate
    r = (n) => hash(seeds[0], n),
    estate = (n) => hash(seeds[1], n);
  const dress = (o) => {
    const E = E0 + S / 2 + o.x,
      N = N0 + S / 2 - o.z,
      reg = region(E, N);
    // the front: nearest street that can be seen from the wall
    let best = 99,
      cls = 9;
    const n = o.nw,
      w0 = o.w;
    F.fill(0);
    for (let i = 0; i < n; i++) {
      const p = w0 + i * 5;
      FAR[i] = 99;
      if (WALL[p + 4] < 2.2) continue;
      roads.wall(WALL, p);
      const { d, c } = roads;
      if (d > 45 || (d > 2 && plan.before(WALL, p, Math.min(d, 14)) < Math.min(d, 14))) continue;
      if (d < best) ((best = d), (cls = c));
      FAR[i] = d;
    }
    const sells = best < 14;
    for (let i = 0; i < n; i++) F[i] = sells ? FAR[i] < Math.max(best * 1.25, best + 1.5) && FAR[i] < 14 : FAR[i] === best && best < 99;
    // an outline steps back from its street here and there: what looks the same way as its front sells too
    if (o.ring && sells) {
      const w = w0 + 5 * FAR.indexOf(best);
      for (let i = 0, p = w0; i < n; i++, p += 5)
        if (FAR[i] < 14 && WALL[p + 4] > 3 && WALL[p + 2] * WALL[w + 2] + WALL[p + 3] * WALL[w + 3] > 0.8) F[i] = 1;
    }
    // the ends of a long row are party walls, a street or not; a single deep house has its front at the end
    if (!o.ring && o.k !== 1 && o.L > 1.35 * o.W && (F[0] || F[1]) && (F[2] || F[3]) && (o.L > 23 || o.W > 9) && o.W <= 12) F[0] = F[1] = 0;
    // out in the country no wall over six metres that looks on a street is blank: corners and sides sell as well
    if (landKind && sells && o.k !== 1 && o.k !== 7) {
      G.fill(0);
      for (let i = 0; i < n; i++)
        G[i] = F[i] || (WALL[w0 + i * 5 + 4] > (o.ring && o.k === 5 ? 2.6 : 6) && FAR[i] < 12 && (!!o.ring || o.k === 5 || !F[i ^ 1]));
      swap();
    }
    // ... and the short walls round a corner are painted with the front they join
    if (landKind && sells && o.ring && o.k === 5)
      for (let q = 0; q < 2; q++) {
        G.fill(0);
        for (let i = 0; i < n; i++) {
          const p = w0 + i * 5;
          G[i] = F[i];
          if (!F[i] && WALL[p + 4] < 11)
            for (let e = 0; e < 2; e++) {
              const s = (i + (e ? n - 1 : 1)) % n;
              if (F[s] && WALL[p + 2] * WALL[w0 + s * 5 + 2] + WALL[p + 3] * WALL[w0 + s * 5 + 3] > 0.2) G[i] = 1;
            }
        }
        swap();
      }
    if (F.indexOf(1) < 0) {
      let most = 0,
        at = 0;
      for (let i = 0, p = w0; i < n; i++, p += 5) {
        const l = WALL[p + 4],
          f = l < 2.2 ? 0 : plan.before(WALL, p, 16) + Math.min(l, 20) * 0.15;
        if (f > most) ((most = f), (at = i));
      }
      F[at] = 1;
    }
    // in the middle of Bangkok nearly every house is a shophouse, and its painter always took small houses and tall sheds for some too
    const old = Math.hypot(E - OLD_TOWN[0], N - OLD_TOWN[1]) < OLD_TOWN[2];
    if (!landKind && o.k !== 0 && o.H > 4.4 && wasShop(o.k, o.s, o.H, old) && ((!o.ring && !o.use) || (old && o.k === 5 && (!o.use || o.use === USE.WORKS || o.use === USE.SHOP)))) {
      if (o.k === 5 && !o.ring && Math.min(o.L, o.W) > 13) o.shed = S5.SHOPS; // a hall with shops along its front keeps its iron roof
      else ((o.tiled = o.k === 1 && !o.ring), (o.k = 0)); // a small one is of the old kind, under a roof of tiles
    }
    // ... and of one storey: a shop under a low roof, where a street passes
    if (!landKind && !o.ring && !o.use && sells && o.H > 2.8 && o.H <= 4.4 && (o.k === 2 || (o.k === 1 && old)) && wasShop(o.k, o.s, o.H, old)) o.k = 0;
    // an outline without a known use stays what it was, a block or a hall with shops along it
    const kept = !landKind && !!o.ring && !o.use && (o.k === 2 || o.k === 5) && o.H > 4.4 && wasShop(o.k, o.s, o.H, old);
    // Bangkok's own houses keep the fronts they always had, street or not: above the roof next door one sees them from afar
    if (!landKind && o.k !== 1) for (let i = 0; i < n; i++) if (WALL[w0 + i * 5 + 4] > 2.2 && (!!o.ring || wasFront(i, o.L, o.W))) F[i] = 1;
    // big and nameless by the beach: no shed but a hotel or a guest house; shops along a street stay
    const area = o.L * o.W;
    if (landKind && !o.use && (o.k === 5 || (o.k === 2 && (!sells || area > 420))) && area > 130 && area < 6000 && o.H > 3 && o.H < 26 && seaside(E, N, landKind, beach)) {
      o.k = 2;
      o.use = USE.RESORT;
      // rooms with a balcony on every side that has air before it
      for (let i = 0, p = w0; i < n; i++, p += 5) if (WALL[p + 4] > 6 && plan.before(WALL, p, 8) > 5) F[i] = 1;
    }
    // who lives next door
    let near = 0,
      twins = 0;
    const I = Math.floor(o.x / 45),
      J = Math.floor(o.z / 45);
    look: for (let i = I - 1; i <= I + 1; i++)
      for (let j = J - 1; j <= J + 1; j++)
        for (let q = first.get(i * 4099 + j); q; q = q.next) {
          if (near > 14 && (twins > 3 || o.k !== 1)) break look; // enough to know
          const dx = q.x - o.x,
            dz = q.z - o.z;
          if (dx * dx + dz * dz > 2025 || q === o) continue;
          near++;
          if (!o.ring && !q.ring && q.k === o.k && Math.abs(q.L - o.L) < o.L * 0.09 && Math.abs(q.W - o.W) < o.W * 0.09) twins++;
        }
    const g = landKind ? landKind(E, N) : -1;
    seeds[0] = o.s;
    if (landKind && near > 8 && best < 5 && cls < 7 && (o.k === 1 || o.k === 2) && (!o.use || o.use === USE.SHOP) && o.H > 3 && o.H < 15 && joined(o, plan) && r(20) < (cls < 5 ? 0.92 : cls < 6 ? 0.75 : 0.4)) o.k = 0; // prettier-ignore
    // in the old quarter of a port such a shed, and any low block nobody has named, is a row of merchants' houses under tiles
    if (landKind && (o.k === 5 || o.k === 2) && (!o.use || o.use === USE.SHOP || o.use === USE.WORKS) && near > 1 && best < 30 && (o.k === 5 || o.H < 9.5) && reg === REGION.SOUTH && oldPort(E, N) < 0.9)
      ((o.k = 0), (o.H = 6.8 + hash(o.s, 25)), (o.tiled = o.low = true));
    // The map calls every large plain outline a shed. In a town most of them are something else, by their size and the street before them:
    // shophouses and workshops up to 400 m2, to 1500 m2 garages, dealers and markets with a painted front, and only the rest halls of sheet
    // metal. Farms and works count too where houses stand close around them, and what somebody lives in is a house
    if (landKind && o.k === 5) {
      const d = hash(o.s, 23),
        e = hash(o.s, 24),
        plain = !o.use || o.use === USE.WORKS || o.use === USE.OFFICE || (o.use === USE.FARM && (near > 5 || (near > 0 && area > 1200))),
        street = best < 40 && cls < 8;
      if (o.use === USE.CLINIC) ((o.k = 2), (o.H = Math.min(o.H, area < 600 ? 4.4 : 7.6))); // nobody is nursed in a hall of sheet metal
      else if (o.use === USE.HOME) ((o.k = area < 320 ? 1 : 2), (o.H = Math.min(o.H, 6.8)));
      else if (plain && street && area < 400) {
        if (best < 14 && d < 0.6) ((o.k = 0), (o.H = e < 0.4 ? 4.6 : 7.4));
        else if (d < 0.8) ((o.k = area < 260 ? 1 : 2), (o.H = Math.min(o.H, 6.8)));
        else ((o.shed = S5.GARAGE), (o.H = Math.min(o.H, 5)));
      } else if (plain && street && (area < 1500 || (best < 14 && d < 0.75))) {
        o.shed = best < 14 && d < 0.18 && area < 1500 ? S5.SHOPS : d < 0.24 ? S5.MARKET : S5.FRONT;
        o.H = Math.min(o.H, o.shed === S5.SHOPS ? 7 : 5.2 + 0.8 * e);
      } else if ((plain || o.use === USE.FARM) && (near > 5 || (near > 0 && area > 1200)) && best < 60 && (o.use === USE.FARM || Math.max(o.L, o.W) > 3.6 * Math.min(o.L, o.W))) o.shed = S5.MARKET; // no cowshed in the middle of a town
      else o.H = Math.min(o.H, (o.use === USE.FARM ? 4.5 : 5.5) + Math.min(area / 900, 3.5) + 0.5 * e);
      if (o.k !== 5 && (o.use === USE.FARM || o.use === USE.WORKS)) o.use = 0;
      o.low = true;
    }
    // a house of thirty metres is none: a row of shops by the street, else flats; and nobody builds a house of timber four floors high
    if (landKind && o.k === 1) {
      if (o.L > 21 || area > 300) ((o.k = sells && o.H > 3.4 ? 0 : 2), (o.H = Math.min(o.H, o.k ? 13 : 10)));
      else o.H = Math.min(o.H, 7.2 + 0.6 * hash(o.s, 25));
      o.low = true;
    }
    // neighbours of the same size share the lot for a type: an estate is built in one go
    if (twins > 3) seeds[1] = fr(((Math.round(o.L * 4) * 31 + Math.round(o.W * 4)) % 977) / 977);
    const q = twins > 3 ? estate : r,
      // ... and a row in an old block of the city stays a row of shops, as it always was, whether the map knows the lane before it or not
      row = !landKind && o.k === 0 && !sells && o.H > 4.4;
    // by the beaches of the south and the east one small low house in three is of wood on posts, and who has sand before the door may sell drinks
    const deep = landKind ? ((o.ring ? poly.ag : cell.ag)?.[(o.ring ? o.ring[0] : o.i / 4) * 2 + 1] ?? 0) : 0; // how far the ground falls away below the floor
    let hut = 0;
    if (landKind && !o.ring && deep < TALL && (reg === REGION.SOUTH || reg === REGION.EAST) && (o.k === 1 || o.k === 2 || o.k === 5) && (!o.use || o.use === USE.HOME || o.use === USE.RESORT || o.use === USE.SHOP) && area > 12 && area < 300 && o.L < 24 && o.H < 6.5 && !(sells && near > 9 && cls < 7) && q(28) < (o.use === USE.RESORT ? 0.5 : 0.34) && seaside(E, N, landKind, beach)) {
      hut = area > 20 && area < 130 && o.L < 2.4 * o.W && r(29) < 0.22 && !(cell.ag?.[o.i / 2] > SHORE) && strand(E, N, landKind) ? S1.BAR : area > 200 && o.L < 14 ? 0 : S1.HUT;
      if (hut) {
        ((o.k = 1), (o.H = hut === S1.BAR ? 3.6 : 4.4), (o.low = true));
        // one veranda, towards the street or where there is most room; a bar turns to the sea
        let most = -Infinity,
          at = 0;
        for (let i = 0, p = w0; i < n; i++, p += 5) {
          const to = Math.min(WALL[p + 4], 9) * 0.4,
            free = hut === S1.BAR || F[i] ? plan.before(WALL, p, hut === S1.BAR ? 12 : 30) : 0,
            air = hut === S1.BAR ? outlook(E, N, WALL[p + 2], WALL[p + 3], landKind) * Math.min(free, 6) + to : F[i] ? free + to : -1;
          if (air > most) ((most = air), (at = i));
        }
        F.fill(0);
        F[at] = 1;
      }
    }
    o.reg = reg;
    o.sells = sells || row;
    o.near = near;
    o.twins = twins;
    o.wet = g === 9 || g === 10 || g === 11;
    o.cls = !landKind && o.k === 0 ? 4 : cls;
    let st = hut || (o.st && o.k === 2 ? o.st : 0) || (o.tiled ? (o.H < 8 && r(27) < 0.3 ? S0.WOODROW : S0.SINO) : kept ? (o.k === 2 ? S2.SHOPS : S5.SHOPS) : style(o.k, o, q, E, N));
    if (landKind && o.k === 2 && st !== S2.HOUSE && st !== S2.SHOPS && (o.use === USE.MONKS || st === S2.PUBLIC) && sacred(o, wats))
      ((o.k = 7), (st = 0), (o.H = Math.min(Math.max(o.H, o.W * 0.68), 13)), (o.low = true));
    o.guests = o.k === 2 && st === S2.HOTEL;
    // two floors under a sloping roof often leave the upper one no room for a window: lay() of bays.js wants 2.2 m above the shop. Such a row is
    // raised until its shutters fit (what the map says of heights is a guess for most of them)
    if (landKind && (o.k === 0 || (o.k === 2 && st === S2.SHOPS) || (o.k === 5 && st === S5.SHOPS))) {
      const wt = o.ring ? o.H : form(o.k, st, o.s, o.L, o.W, o.H).wt;
      if (wt >= 5.2 && wt < 6.3) ((o.H += 6.4 + 0.5 * hash(o.s, 33) - wt), (o.low = true));
    }
    if (o.k === 1 && st === S1.STILT && deep > TALL) st = S1.HALF; // on a cliff walls stand below, not posts
    if (landKind && o.k === 5 && (st === S5.MARKET || st === S5.BARN)) o.H = Math.min(o.H, 4.4 + 0.9 * hash(o.s, 26));
    if (o.ring) {
      const { a: A, p } = poly;
      if (o.low) for (let v = o.ring[0]; v < o.ring[2]; v++) ((A[v * 5 + 4] = o.H), p[v * 3 + 1] > 0 && (p[v * 3 + 1] = o.H));
      const seed = landKind ? Math.min(o.s, 0.999) : grid(o.s);
      for (let v = o.ring[0]; v < o.ring[2]; v++) {
        const w = v < o.ring[1] ? F[(v - o.ring[0]) >> 2] : 0;
        A[v * 5 + 3] = o.k + 16 * st + (w ? 256 : 0) + (landKind ? 512 * reg + 4096 : 0) + seed;
      }
    } else {
      const m = F[0] | (F[1] << 1) | (F[2] << 2) | (F[3] << 3);
      if (o.low) b[o.i + 1] = Math.round(o.H * 20);
      b[o.i + 3] = o.k + 16 * st + 256 * (m + 16 * reg + 128);
    }
  };
  // the halls of the temples: who stands by one and has no name of his own is of the temple too
  const wats = landKind ? all.filter((o) => o.k === 7).map(({ x, z }) => ({ x, z, more: 2 })) : [];
  for (const o of all) {
    if (landKind) broad(o, a ? b : null, poly);
    if (LOW_KINDS.has(o.k)) dress(o);
  }
  if (landKind) cell.dine = dine(cell, all, plan, roads, E0, N0, S, landKind);
}
// a cell has 25 x 25 squares, counted from the south-west; x, z from its middle
export const square = (x, z, S) => {
  const q = (v) => Math.max(0, Math.min(24, Math.floor((v / S + 0.5) * 25)));
  return q(x) + 25 * q(-z);
};
// The outlines of a cell: walls of four corners each, then the corners of the roof. Yields what typify() needs; ring: where its corners
// begin, where the roof begins, where it ends
export function* rings(poly) {
  const { p, n, a } = poly,
    N = p.length / 3;
  for (let v = 0, id = 0; v < N; id++) {
    const from = v,
      walls = [];
    let x = 0,
      z = 0,
      sum = 0;
    while (v < N && n[v * 3 + 1] < 0.5) {
      const [ax, az, bx, bz] = [p[v * 3], p[v * 3 + 2], p[v * 3 + 6], p[v * 3 + 8]],
        l = Math.hypot(bx - ax, bz - az);
      walls.push([(ax + bx) / 2, (az + bz) / 2, n[v * 3], n[v * 3 + 2], l]);
      x += ((ax + bx) / 2) * l;
      z += ((az + bz) / 2) * l;
      sum += l;
      v += 4;
    }
    const roof = v;
    while (v < N && n[v * 3 + 1] > 0.5) v++;
    if (v === from) break;
    if (!walls.length) continue;
    const q = a[from * 5 + 3],
      L = Math.max(...walls.map((w) => w[4])),
      per = sum / 2;
    const o = new House().set([from, roof, v], -1, Math.floor(q) & 15, (Math.floor(q) >> 4) & 15, x / sum, z / sum, L, Math.max(per - L, 4), a[from * 5 + 4], q - Math.floor(q)); // prettier-ignore
    o.id = id;
    o.walls = walls;
    yield o;
  }
}
// what the two bytes of a house say
export const read = (w) => {
  const lo = w & 255,
    foot = w >> 8,
    k = lo & 15,
    low = LOW_KINDS.has(k),
    typed = low && foot > 127;
  return {
    k,
    st: low ? lo >> 4 : 0,
    typed,
    fronts: typed ? foot & 15 : -1,
    region: typed ? (foot >> 4) & 7 : 0,
    base: low ? 0 : foot * 0.25,
  };
};
/** the walls of an outline that are no front but longer than this are the back of a row */
export const REAR = 15;
export const readPoly = (q) => {
  const w = Math.floor(q);
  return { k: w & 15, st: (w >> 4) & 15, typed: LOW_KINDS.has(w & 15), front: (w >> 8) & 1, region: (w >> 9) & 7, s: q - w };
};
// Does a house sell something at the walls of its street?
export const shops = (k, st) =>
  (k === 0 && st !== S0.TOWN && st !== S0.PLAIN) || (k === 2 && st === S2.SHOPS) || (k === 5 && st === S5.SHOPS);
/** Signs of js/mod/shopart.js that suit a shed or a factory: building supplies, electrics, gas and ice, tyres, a garage, motors, boxes */
// the bands over the doors of workshops and dealers
export const SHOWN = [[0.06, 0.13, 0.36], [0.42, 0.05, 0.04], [0.05, 0.24, 0.12], [0.58, 0.36, 0.03], [0.5, 0.5, 0.48]]; // prettier-ignore
export const FIRMS = [36, 37, 38, 56, 81, 82, 83, 100];
