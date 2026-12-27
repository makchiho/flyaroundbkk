// Which trees stand in a square of 625 m, by what covers the ground: jungle, rubber and oil palm in lines, coconuts behind the beach, a few old
// trees left standing among the paddies. Runs in the worker; js/land/forest.js puts them up with the city's own trees (js/trees.js).
import * as H from './height.js';
import { kept } from '../th/pads.js';
import { clear as tracks, clearNear } from '../th/transit/clear.js';
import { slotOf, byBins, pack, GIRTH } from '../species.js';
import { field } from './fields.js';
import { hash, noise, clamp, smooth, fallow, THICKET, GROVE } from './noise.js';
import { built, YARD, VERGE } from './built.js';
export const CELL = 625;
const s = slotOf;
// kinds of tree with their share
const pick = (list, r) => {
  for (const [k, share] of list) if ((r -= share) <= 0) return s[k];
  return s[list[0][0]];
};
// The three great woods. js/shade/land-forest.js deals the same shares to the crowns further out.
// evergreen: the south, the wet hills. mixed: the hills of the west and the north, bare from January to April, with teak in companies.
// high: above a thousand metres in the north pines stand on the ridges
const EVERGREEN = [
    ['jungle2', 0.4],
    ['jungle1', 0.36],
    ['fig', 0.14],
    ['angsana', 0.1],
  ],
  MIXED = [
    ['jungle2', 0.3],
    ['angsana', 0.24],
    ['jungle1', 0.18],
    ['tamarind', 0.16],
    ['teak', 0.12],
  ],
  TEAK = [
    ['teak', 0.72],
    ['angsana', 0.16],
    ['jungle2', 0.12],
  ],
  HIGH = [
    ['pine', 0.8],
    ['jungle2', 0.2],
  ],
  DRY = [
    ['angsana', 0.34],
    ['tamarind', 0.26],
    ['teak', 0.16],
    ['mango', 0.14],
    ['jungle2', 0.1],
  ],
  FIELD = [
    ['rain', 0.3],
    ['tamarind', 0.3],
    ['mango', 0.24],
    ['fig', 0.12],
    ['banyan', 0.04],
  ];
// What people plant round a house: bananas and flowering shrubs beside the wall, fruit trees and coconuts for shade a little further off.
// -> height, kind
const home = (q, r, h, close) => {
  if (close && q < 0.3) return [3 + 1.5 * r, s.banana];
  if (close && q < 0.42) return [1.6 + 1.2 * r, s.shrub];
  if (q < 0.58) return [8 + 7 * h, s.coconut];
  if (q < 0.82) return [5 + 4 * h, s.mango];
  return q < 0.9
    ? [7 + 5 * h, s.tamarind]
    : q < 0.94
      ? [4 + h, s.frangipani]
      : q < 0.97
        ? [6 + 3 * h, s.flame]
        : [10 + 5 * h, s.rain2];
};
// above a thousand metres it is too cold for what comes from the coast
const garden = (E, N, ...how) => {
  const [h, k] = home(...how);
  if (![s.coconut, s.banana, s.frangipani, s.flame].includes(k) || H.sample(E, N, 2) < 1000) return [h, k];
  return k === s.coconut ? [h, s.jungle2] : k === s.banana ? [h * 0.6, s.shrub] : [h, s.mango];
};
const ROUND = [[0, 0], [-4, -4], [4, 4], [4, -4], [-4, 4]]; // prettier-ignore
/** a, b: the square, counted from the corner of land tile 0, 0 */
// bare: the teak has shed its leaves
// The sandstone tables between Phitsanulok and Loei (Phu Kradueng, Phu Luang, Phu Hin Rong Kla): on their flat tops pines stand wide apart over
// grass. Not so on the granite of the north, where the high woods are evergreen. The same in js/shade/land-forest.js
const table = (E, N, y = E > 55000 && N > 200000 && N < 480000 ? H.sample(E, N, 2) : 0) =>
  y > 950 && E > 55000 && N > 200000 && N < 480000 ? smooth(950, 1100, y) * (1 - smooth(0.3, 0.6, H.slope(E, N))) : 0;
export async function woods({ a, b, thin = 1, bare = false }) {
  const E0 = H.WEST + a * CELL,
    N0 = H.SOUTH + b * CELL;
  await Promise.all([
    H.need(E0, N0, E0 + CELL, N0 + CELL),
    clearNear(E0 - 10, N0 - 10, E0 + CELL + 10, N0 + CELL + 10).catch(console.warn),
  ]);
  const on = await built(E0 - 5, N0 - 5, E0 + CELL + 5, N0 + CELL + 5),
    out = [];
  await H.need(E0, N0, E0 + CELL, N0 + CELL); // others have asked for other tiles meanwhile
  const south = smooth(-160000, -280000, N0),
    isan = smooth(110000, 190000, E0 - 0.15 * N0),
    north = smooth(60000, 200000, N0),
    dry = Math.max(isan, 0.7 * smooth(-330000, -200000, N0) * smooth(260000, 120000, N0)),
    sweet = smooth(30000, 12000, Math.hypot(E0 - -64666, N0 - -77150)); // round Phetchaburi, whose palm sugar the whole country knows
  const put = (E, N, h, kind, wide, seed, mark = 0) => {
    if (bare && kind === s.teak && (seed * 7) % 1 < 0.85) kind = s.teak2;
    const x = E - E0,
      y = N - N0;
    if (x < 0 || y < 0 || x >= CELL || y >= CELL) return;
    if (H.old(E, N) || (on && on(E, N) >= VERGE)) return;
    if (H.shoreAt(E, N) > -2.5 || !kept(E, N, 'tree') || tracks(E, N, h > 16 ? 7 : 3.5, 'tree')) return;
    // right beside a road no trunk is wider than a door
    if (GIRTH[kind] * h > 0.5 && (about(E, N, 6.5, VERGE) || about(E, N, 3.5, VERGE))) h = 0.5 / GIRTH[kind];
    out.push(
      (x / CELL) * 65535,
      (y / CELL) * 65535,
      pack(clamp(h, 0.6, 47), kind, mark / 7),
      Math.floor(seed * 8191) * 8 + clamp(Math.round((wide - 0.6) * 10), 0, 7),
    );
  };
  // is anything built, or a road, r metres from here? (on eight sides)
  const about = (E, N, r, what) => {
    if (on) for (let i = 0; i < 8; i++) if (on(E + r * Math.cos(i * 0.785), N + r * Math.sin(i * 0.785)) >= what) return true;
    return false;
  };
  // which flowering trees line the roads here, if any: about a third of the country, some hundred metres of one kind
  const alley = (E, N) => {
    const w = noise(E / 520, N / 520, 140);
    return w < 0.16
      ? 0
      : [s.shower, s.trumpet, s.flame][Math.floor(2.999 * hash(Math.round(E / 2600), Math.round(N / 2600), 141))];
  };
  // metres of ground between here and the open sand, 99 where there is none near: beaches are 10 to 80 m wide
  const sand = (E, N) => {
    if (H.shoreAt(E, N) < -140) return 99;
    const a = Math.atan2(H.shoreAt(E, N + 6) - H.shoreAt(E, N - 6), H.shoreAt(E + 6, N) - H.shoreAt(E - 6, N));
    for (let d = 0; d < 48; d += 6) if (H.kind(E + d * Math.cos(a), N + d * Math.sin(a)) === 8) return d;
    return 99;
  };
  // what comes up by itself, on a loose grid
  const G = 6 * thin,
    i0 = Math.floor(E0 / G),
    j0 = Math.floor(N0 / G);
  let planted = false;
  for (let j = j0; j <= (N0 + CELL) / G; j++)
    for (let i = i0; i <= (E0 + CELL) / G; i++) {
      const r = hash(i, j, 101),
        E = (i + 0.05 + 0.9 * hash(i, j, 102)) * G,
        N = (j + 0.05 + 0.9 * hash(i, j, 103)) * G,
        q = hash(i, j, 104),
        r2 = hash(i, j, 105),
        k = H.kind(E, N),
        inland = -H.shoreAt(E, N),
        yard = !!on && on(E, N) === YARD;
      if (yard && !(on.trees(E, N) && k === 6)) {
        // round a house people plant for themselves, whatever grows beyond the fence
        if (r < 0.1) put(E, N, ...garden(E, N, q, r2, hash(i, j, 111), true), 0.95, r2);
      } else if (r < 0.6 && k !== 1 && k < 8 && alley(E, N) && about(E, N, 8.5, VERGE) && !about(E, N, 4.5, VERGE)) {
        // a stretch of road under flowering trees of one kind, planted by the district; now and then one of another
        const mine = alley(E, N);
        put(E, N, 6 + 4 * q, r2 < 0.86 ? mine : r2 < 0.93 ? s.rain2 : s.shower, 0.9 + 0.3 * q, hash(i, j, 110));
      } else if (
        (inland < 75 || (inland < 140 && k !== 8 && sand(E, N) < 40)) &&
        k !== 11 &&
        q < 0.75 &&
        H.waterKind(E, N) === 1 &&
        H.slope(E, N) < 0.3
      ) {
        // behind the beach: where the sand ends a thicket of screw pine and sea hibiscus, coconuts leaning out of it, more palms further in
        const near = k === 8 ? 30 : sand(E, N);
        if (
          inland > 7 &&
          r <
            (k === 8 ? 0.05 : 0.42 * smooth(44, 4, near) + 0.3 * smooth(16, 8, near) + 0.12 * smooth(75, 14, inland)) *
              (0.45 + 0.55 * smooth(-0.5, 0.3, noise(E / 130, N / 130, 114)))
        ) {
          if (near < 16 && hash(i, j, 125) < 0.62) {
            if (r2 < 0.5) put(E, N, 3 + 2.6 * q, s.pandan, 0.9 + 0.3 * r2, hash(i, j, 110));
            else put(E, N, 2.6 + 2.8 * q, s.hibiscus, 1 + 0.25 * r2, hash(i, j, 110));
            continue;
          }
          // here and there a grove of casuarinas instead, down to the sand
          if (noise(E / 260, N / 260, 116) > 0.18) {
            put(E, N, q < 0.15 ? 4 + 3 * r2 : 11 + 8 * r2, s.casuarina, 0.9 + 0.2 * r2, hash(i, j, 110));
            continue;
          }
          const palm = q < 0.6,
            sea =
              Math.atan2(H.shoreAt(E, N + 4) - H.shoreAt(E, N - 4), H.shoreAt(E + 4, N) - H.shoreAt(E - 4, N)) + (r2 - 0.5) * 1.6,
            far = Math.floor(9.99 * hash(i, j, 110) * smooth(60, 9, inland)); // those in front lean most (js/shade/tree.js)
          if (palm)
            put(E, N, q < 0.1 ? 5 + 3 * r2 : 9 + 9 * r2, s.beachpalm, 0.9 + 0.2 * r2, (far + ((sea / 6.28318 + 1) % 1)) / 10, 1);
          else if (k === 8 || q < 0.68) put(E, N, 5 + 7 * r2, s.fig, 0.9 + 0.2 * r2, hash(i, j, 110));
          else put(E, N, 3 + 3 * r2, s.hibiscus, 0.9 + 0.2 * r2, hash(i, j, 110));
        }
      } else if (k === 1 && H.slope(E, N) > 1.1) {
        if (r < 0.3) put(E, N, 2.5 + 3 * q, r2 < 0.4 ? s.young : pick(EVERGREEN, r2), 1, r2); // what clings to a wall
      } else if (k === 1) {
        // the edge of a wood along a lake or a river gets light from the side: a thicket down to the water, crowns that reach out over it
        if (inland < 24 && H.waterKind(E, N) !== 1 && hash(i, j, 136) < 1.05 - inland / 32) {
          const [x, y] = [hash(i, j, 137), hash(i, j, 138)],
            low = inland < 9;
          put(
            ...[E - 2.4 + x, N - 1.4 + 2 * y],
            low ? 2 + 3.4 * x : 4 + 5.5 * x,
            y < (low ? 0.45 : 0.15) ? s.hibiscus : y < 0.62 ? s.jungle2 : y < 0.8 ? s.young : pick(EVERGREEN, x),
            ...[1.25, hash(i, j, 139)],
          );
          if (low)
            for (const u of [0, 1])
              put(E + 1.6 - 3.4 * u, N + 1.8 - 3 * y, 1.2 + 1.5 * hash(i, j, 143 + u), u ? s.hibiscus : s.young, 1.3, x);
          if (y > 0.86 && !about(E, N, 22, YARD)) put(E + 1.5 * x, N + 2.8, 6 + 4 * x, s.bamboo, 1.2, y);
        }
        // saplings and bushes between the trunks, in the open spots more than in the dark
        const low = hash(i, j, 133) + 0.42 * table(E, N); // few on the high tops, that is grass
        if (low < 0.34 + 0.24 * smooth(-0.3, 0.4, noise(E / 31, N / 31, 134)) && !about(E, N, 22, YARD))
          put(
            E + 2.1,
            N + 2.6,
            1.4 + 2.6 * hash(i, j, 135) ** 2,
            low < 0.14 ? s.hibiscus : low < 0.36 ? s.young : s.jungle2,
            1.2,
            r2,
          );
        // clumps of bamboo, more of them in the drier hills
        if (H.slope(E, N) < 0.12 && (about(E, N, 22, YARD) || about(E, N, 55, YARD))) {
          // a village under its trees, though the map calls it a wood: what people have planted, a clump of bamboo here and there
          if (r < 0.4)
            put(
              E,
              N,
              ...(q < 0.05 ? [8 + 4 * r2, s.bamboo] : garden(E, N, q, r2, hash(i, j, 111), about(E, N, 14, YARD))),
              0.95,
              hash(i, j, 110),
            );
        } else if (noise(E / 85, N / 85, 108) > (H.slope(E, N) < 0.12 ? 0.78 : 0.5) + south * 0.35) {
          if (r < 0.55) put(E, N, 8 + 5 * q, s.bamboo, 0.8 + 0.3 * r2, r2);
        } else if (r < 0.92 - 0.35 * smooth(0.2, 0.8, noise(E / 60, N / 60, 107))) {
          const y = north > 0.5 ? H.sample(E, N, 2) : 0,
            mesa = table(E, N, y),
            pines = y > 850 && y < 1650 + 200 * r2 && noise(E / 420, N / 420, 117) > 0.45 - (y - 850) / 900 - 1.2 * mesa,
            wet = Math.max(south, smooth(700, 1100, y)),
            list = pines ? HIGH : wet > 0.5 ? EVERGREEN : isan > 0.5 ? DRY : noise(E / 330, N / 330, 118) > 0.22 ? TEAK : MIXED,
            giant = !pines && q > 0.965 - 0.02 * south,
            low = !giant && hash(i, j, 119) < (pines && mesa > 0.5 ? 0.08 : 0.24), // young ones waiting for a gap
            h = giant
              ? 26 + (9 + 8 * south) * r2 // the giants of the southern rainforest stand forty metres high
              : low
                ? 4 + 5 * r2
                : (wet > 0.5 ? 12 : 9.5) + 6 * noise(E / 140, N / 140, 106) + 10 * q * q * q + (pines ? 5 : 0);
          if (pines && r > 0.92 - 0.55 * mesa) continue;
          // in the cloud: trees low and broad, and tree ferns under them (an oil palm of a man's height has just their shape)
          const cloud = pines ? 0 : smooth(1500, 2100, y);
          if (cloud > 0 && hash(i, j, 141) < 0.3 * cloud) put(E + 2.6, N - 2.2, 2.6 + 2.8 * hash(i, j, 142), s.treefern, 0.95, r);
          put(
            ...[
              E,
              N,
              Math.max(4, h * (1 - 0.22 * cloud)),
              giant && cloud < 0.5 ? s.yang : low ? s.young : pines && r2 < 0.94 * mesa ? s.pine : pick(list, r2),
            ],
            ...[giant ? 1 : 0.18 * cloud + (wet > 0.5 ? 1 : 0.88) + 0.3 * hash(i, j, 109), hash(i, j, 110)],
          );
        }
      } else if (k === 11) put(E, N, 5 + 4 * q + 2 * noise(E / 140, N / 140, 106), s.mangrove, 0.95 + 0.3 * r2, r2);
      else if (k === 13) {
        if (r < 0.5 && H.slope(E, N) < 1.1) put(E, N, 2.5 + 4 * q, r2 < 0.3 ? s.young : pick(EVERGREEN, r2), 1, r2);
      } else if ((k === 3 || k === 10 || k === 0) && south > 0.4 && inland < 15 && H.waterKind(E, N) === 3 && r < 0.5) {
        // the bank of a lake between the hills, where the wood begins again
        put(E, N, 1.8 + 4.5 * q * q, r2 < 0.5 ? s.hibiscus : r2 < 0.75 ? s.jungle2 : s.young, 1.25, hash(i, j, 110));
      } else if ((k === 2 || k === 3 || (k === 0 && H.sample(E, N, 2) > 60)) && !about(E, N, 40, YARD)) {
        // fields left to themselves: thickets, and young wood where they have been left longer
        const w = fallow(E, N, k === 2 ? 1 : k ? 0 : 2) + 0.2 * smooth(0.15, 0.5, H.slope(E, N)),
          list = south > 0.5 ? EVERGREEN : isan > 0.5 ? DRY : noise(E / 330, N / 330, 118) > 0.1 ? TEAK : MIXED,
          own = hash(i, j, 110);
        if (w > GROVE) {
          if (r < 0.07) put(E, N, 7 + 4 * q, s.bamboo, 0.8 + 0.3 * r2, own);
          else if (r < 0.8)
            put(E, N, 4 + 4 * q + 5 * smooth(0, 0.5, w - GROVE) * r2, q < 0.3 ? s.young : pick(list, r2), 0.95 + 0.3 * q, own);
        } else if (w > THICKET) {
          if (r < 0.66) put(E, N, 1.7 + 2.2 * q, r2 < 0.4 ? s.hibiscus : r2 < 0.72 ? s.young : s.mango, 1.1 + 0.2 * q, own);
        } else if (r < 0.012) put(E, N, 7 + 5 * q, pick(DRY, r2), 1, own);
        else if (r < 0.05) put(E, N, 1.4 + 1.6 * q, r2 < 0.5 ? s.hibiscus : s.young, 1.1, own);
      } else if (k === 2) {
        if (r < 0.1 + 0.22 * smooth(-0.1, 0.6, noise(E / 60, N / 60, 107)))
          put(E, N, 3 + 5 * q, pick(DRY, r2), 1, hash(i, j, 111));
      } else if (k === 14 || k === 15 || k === 16 || k === 12) planted = true;
      else if (k === 5 || k === 4) {
        // trees left standing in the fields, and palms on the bunds along the lanes
        const few = 0.0035 + 0.011 * isan * smooth(-0.4, 0.4, noise(E / 500, N / 500, 113));
        if (r < few) {
          const kind = pick(FIELD, r2);
          put(E, N, 7 + 7 * q, kind === s.banyan && about(E, N, 13, VERGE) ? s.fig : kind, 1.05, r2);
        }
        // sugar palms, in loose companies: on every plain between Phetchaburi and the Mekong, hardly any in the far south and the north
        else if (r < few + (0.002 + 0.012 * smooth(0.0, 0.5, noise(E / 800, N / 800, 115))) * dry * (1 + 2.5 * sweet))
          put(E, N, 11 + 8 * q, s.sugar, 0.9 + 0.3 * r2, hash(i, j, 111));
        else if (r > 0.72 && noise(E / 1300, N / 1300, 112) > 0.05) {
          const f = field(E, N);
          if (f.lane < 3.2)
            put(E, N, q < 0.3 ? 3 + 1.5 * r2 : 9 + 8 * r2, q < 0.3 ? s.banana : q < 0.85 ? s.coconut : s.tamarind, 0.9, r2);
        }
      } else if (k === 6) {
        // towns bring their own trees with the map (th/map); in a village they are ours, round the houses and between them
        if (yard || r >= (on && !on.trees(E, N) ? 0.05 : 0)) continue;
        put(E, N, ...garden(E, N, q, r2, hash(i, j, 111), false), 0.95, r2);
      } else if (k === 3 || k === 7 || k === 10 || k === 0) {
        if (r < (k === 3 ? 0.03 : 0.012)) put(E, N, 4 + 8 * q, pick(DRY, r2), 1, r2);
      }
    }
  // what was set out in lines
  if (planted) {
    const seen = new Set(),
      P = 2.6 * thin;
    for (let N = N0; N < N0 + CELL; N += P)
      for (let E = E0; E < E0 + CELL; E += P) {
        const k = on && on(E, N) === YARD ? 0 : H.kind(E, N);
        if (k !== 14 && k !== 15 && k !== 16 && k !== 12) continue;
        const f = field(E, N);
        if (f.lane < 2.5) continue;
        const [along, across] = k === 14 ? [3, 7] : k === 15 ? [9, 7.8] : k === 16 ? [8, 8] : [6, 7],
          c = Math.cos(f.turn),
          n = Math.sin(f.turn),
          row = Math.round((N * c - E * n) / across),
          shift = k === 15 ? (row & 1) / 2 : 0,
          spot = Math.round((E * c + N * n) / along - shift),
          id = row * 1048573 + spot;
        if (seen.has(id)) continue;
        seen.add(id);
        const r = hash(row, spot, 121),
          q = hash(row, spot, 122),
          loose = k === 16 ? 3.4 : k === 12 ? 0.8 : 0.35,
          u = (spot + shift) * along + (q - 0.5) * loose,
          v = row * across + (r - 0.5) * loose,
          x = u * c - v * n,
          y = u * n + v * c;
        if (r > 0.94) continue; // one has died here and there
        const age = noise(f.e / 900, f.n / 900, 123);
        if (k === 14) put(x, y, 13 + 4 * age + 1.5 * q, s.rubber, 0.95 + 0.25 * q, q);
        else if (k === 15) put(x, y, 7 + 3.5 * age + q, s.oilpalm, 0.95 + 0.15 * q, q);
        else if (k === 16) put(x, y, 11 + 8 * r, s.coconut, 0.9 + 0.2 * q, q);
        else put(x, y, 4.5 + 1.5 * age + q, age > 0.35 ? s.banana : s.mango, 1.1, q);
      }
  }
  // On the edge of a wall of rock the ground drawn from squares of some metres and the ground itself are not the same: a tree there hangs in the
  // air or is buried. None grows where it is twice as steep as a roof
  for (let i = 0; i < out.length; i += 4) {
    const E = E0 + (out[i] / 65535) * CELL,
      N = N0 + (out[i + 1] / 65535) * CELL;
    let lo = 1e9,
      hi = -1e9;
    for (const [e, n] of ROUND) {
      const h = H.sample(E + e, N + n, 2);
      if (h < lo) lo = h;
      if (h > hi) hi = h;
      if (hi - lo > 11) break;
    }
    if (hi - lo > 11) (out.splice(i, 4), (i -= 4));
  }
  if (!out.length) return { n: 0 };
  const o = byBins(Uint16Array.from(out)),
    rise = (t) => {
      const y = new Float32Array(t.length / 4);
      for (let i = 0; i < y.length; i++)
        y[i] = H.sample(E0 + (t[i * 4] / 65535) * CELL, N0 + (t[i * 4 + 1] / 65535) * CELL, 2) - 0.12;
      return y;
    };
  return { n: out.length / 4, t: o.t, bins: o.bins, show: o.show, yt: rise(o.t), ys: rise(o.show) };
}
