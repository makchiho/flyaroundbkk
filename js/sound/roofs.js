// What the rain lands on round the player: sheets of steel, tiles, a slab, the cloth of an umbrella or of a tuk-tuk, the roof of a car. The
// houses know their roofs already (js/th/houses/rules.js draws them by the same sums), so what drums is what one sees.
//   roofsAt(cells, E, N, y, S)   what lies within REACH: { tin, tile: 0..1 how much of it is near, over: 'tin' | 'tile' | 'slab' | null the
//                                roof right above y, floors: storeys between it and the head }
//   madeRoofs(out, list)         adds the roofs of places made by hand and of stations to that: list of { d: metres outside the edge, y: how far
//                                the eaves are above the head, area, of: 'tin' | 'tile' }; out.hall: 1 under a wide sheet with nothing between
//   outside(dx, dz, turn, w, l)  how far a point is outside a rectangle that is turned by so many degrees, as g.at() of the kit turns
//   stationRoofs(q, apart)       the roofs of a station of the railway as js/th/transit/places.js builds them: [{ m, x0, x1, z0, z1, y, of }],
//                                m: side of the line, x along it, z from the edge of the platform, y above the platform
//   rainOn(rain, wet, cover)     how loud each bed of rain is, 0..1, for ambience() in place.js
//        cover: what roofsAt and madeRoofs gave, and umbrella 0..1, cloth 0..1 (a roof of cloth), car 0..1 (one of steel), speed (m/s)
import { form, read, roofLook, seedOf } from '../th/houses/rules.js';
const { cos, sin, min, max, abs, hypot, exp, floor } = Math;
const REACH = 45,
  STOREY = 3.2,
  GREY = [0.3, 0.3, 0.3],
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const LOW = new Set([0, 1, 2, 5, 6, 7, 8]); // kinds of houses with a roof of their own; the others are towers
/** 'tin', 'tile' or 'slab' for a house of kind k and style st with this seed; f: its form() */
export function madeOf(k, st, seed, f) {
  if (!LOW.has(k)) return 'slab';
  if (k === 7) return 'tile'; // temples
  if (k === 8) return 'tin';
  if (f.hr <= 0) return 'slab';
  return roofLook(k, st, seed, GREY).sheet ? 'tin' : 'tile';
}
// cells: [{ west, north: its corner in country metres, z minus north, D }], S: the side of a cell
export function roofsAt(cells, E, N, y, S) {
  const out = { tin: 0, tile: 0, over: null, floors: 0 };
  let lowest = Infinity;
  for (const { west, north, D } of cells) {
    const { a, b, ag } = D;
    if (!a || !b) continue;
    const px = ((E - west) / S) * 65535,
      pz = ((north + S + N) / S) * 65535,
      far = ((REACH + 40) / S) * 65535;
    for (let i = 0; i < a.length; i += 4) {
      if (abs(a[i] - px) > far || abs(a[i + 1] - pz) > far) continue;
      const dx = ((px - a[i]) / 65535) * S,
        dz = (-(pz - a[i + 1]) / 65535) * S,
        yaw = (b[i] / 65535) * 3.14159265,
        L = a[i + 2] / 50,
        W = a[i + 3] / 50,
        u = abs(dx * cos(yaw) - dz * sin(yaw)) - L / 2,
        v = abs(dx * sin(yaw) + dz * cos(yaw)) - W / 2,
        d = hypot(max(u, 0), max(v, 0));
      if (d > REACH) continue;
      const { k, st } = read(b[i + 3]),
        seed = seedOf(a[i], a[i + 1], b[i]),
        f = form(k, st, seed, L, W, b[i + 1] / 20),
        what = madeOf(k, st, seed, f),
        eaves = (ag ? ag[i / 2] : 0) + f.wt;
      if (what !== 'slab') out[what] += min(1.5, (L * W) / 90) * exp(-d / 14);
      if (max(u, v) < f.ov * 0.8 && eaves > y - 0.5 && eaves < lowest) {
        lowest = eaves;
        out.over = what;
        out.floors = max(0, floor((eaves - y + 0.6) / STOREY));
      }
    }
  }
  for (const k of ['tin', 'tile']) out[k] = 1 - exp(-out[k] * 0.8);
  return out;
}
export const outside = (dx, dz, turn, w, l) => {
  const a = (turn * Math.PI) / 180;
  return hypot(max(abs(dx * cos(a) - dz * sin(a)) - w / 2, 0), max(abs(dx * sin(a) + dz * cos(a)) - l / 2, 0));
};
export function madeRoofs(out, list) {
  out.hall = 0;
  for (const { d, y, area, of } of list) {
    if (d > REACH) continue;
    // what the houses gave is a share already: the two add up like chances
    out[of] = 1 - (1 - out[of]) * exp(-min(1.5, area / 90) * exp(-d / 14) * 0.8);
    if (d < 0.3 && y > -0.5 && y < 14) {
      out.over = of;
      out.floors = 0;
      out.hall = of === 'tin' ? ss(20, 250, area) : 0;
    }
  }
  return out;
}
export function stationRoofs({ rank, front }, two, high) {
  const m = front,
    list = [],
    canopy = (m, L, z0, w) => list.push({ m, x0: -L, x1: L, z0, z1: z0 + w, y: 3.8, of: 'tin' });
  if (high) {
    canopy(m, 52, 0.8, 5.5);
    if (two) canopy(-m, 52, 0.6, 4.2);
  } else if (rank <= 2) {
    canopy(m, rank <= 1 ? 94 : 46, 1.2, 6.7);
    if (two) canopy(-m, rank <= 1 ? 75 : 33, 0.6, 4);
    list.push({ m, x0: -23, x1: 23, z0: 8.2, z1: 19, y: 4.2, of: 'tile' });
  } else if (rank <= 4) {
    list.push({ m, x0: -12, x1: 12, z0: 3.6, z1: 13.3, y: 3.5, of: 'tile' });
    if (two) list.push({ m: -m, x0: 14.3, x1: 21.7, z0: 0.2, z1: 3.2, y: 2.6, of: 'tin' });
  } else list.push({ m, x0: -3.7, x1: 3.7, z0: 0.3, z1: 3.3, y: 2.6, of: 'tin' });
  return list;
}
export function rainOn(
  rain,
  wet,
  { tin = 0, tile = 0, over = null, floors = 0, umbrella = 0, cloth = 0, car = 0, speed = 0, hall = 0 } = {},
) {
  const much = ss(0.12, 0.6, rain), // from single drops to a drumming
    few = rain ** 0.45 * (1 - 0.75 * much),
    many = much * (0.35 + 0.65 * rain),
    under = over ? 1 : 0,
    thick = [1, 0.55, 0.2, 0.08][min(floors, 3)], // storeys in between; under a house on stilts there are only boards
    is = (k) => (over === k ? thick : 0),
    after = max(wet - rain, 0);
  return {
    // a thin sheet over a market hall, with no ceiling under it, is the loudest of all: one has to shout
    'rain.roof': many * is('tin') * (1 + 0.5 * hall),
    'rain.plink': few * is('tin') + 0.12 * after * is('tin'),
    'rain.tile': (many + 0.6 * few) * is('tile'),
    // a street of iron roofs is heard from the street, and through the open front of a house
    'rain.roofs': rain ** 0.8 * tin * (1 - 0.65 * under) * (1 - 0.8 * car),
    'rain.eaves':
      (rain ** 0.7 + 0.3 * after) * (under * (floors > 1 ? 0.4 : 0.8) + 0.4 * (1 - under) * max(tin, tile)) * (1 - car),
    'rain.cloth': max(umbrella, cloth) * (many + 0.75 * few) * (1 - under),
    'rain.car': car * (many + 0.7 * few) * (1 + 0.6 * ss(5, 28, speed)) * (1 - under),
  };
}
