// What stands on the sand of every shore of the country, laid out from the land alone, the same for every visitor: one thing every hundred
// metres or so (boats, loungers under parasols, a bar of bamboo, a palm with a swing), more by a town, on a lonely beach nothing but what
// the sea has brought. No three.js: tools/test/beach.mjs runs it in Node. index.js calls it square by square as the eye comes near.
import { hash } from '../../land/noise.js';
export const SIDE = 96; // of a square
const SAND = 8,
  WATER = 9,
  { min, max, hypot, atan2, sin, cos, round, floor, abs, PI } = Math;
// The coast that looks at the Andaman Sea: west of this line through the peninsula, [north, east] in country metres
const DIVIDE = [[-330000, -165000], [-600000, -140000], [-690000, -95000], [-800000, -35000]]; // prettier-ignore
export function andaman(E, N) {
  if (N > DIVIDE[0][0]) return false;
  for (let i = 1; i < DIVIDE.length; i++) {
    const [n0, e0] = DIVIDE[i - 1],
      [n1, e1] = DIVIDE[i];
    if (N >= n1 || i === DIVIDE.length - 1) return E < e0 + ((e1 - e0) * (n0 - N)) / (n0 - n1);
  }
}
const PAINT = [[0.03, 0.2, 0.42], [0.5, 0.035, 0.025], [0.02, 0.27, 0.13], [0.6, 0.27, 0.015], [0.22, 0.05, 0.25], [0.02, 0.3, 0.34], [0.55, 0.52, 0.44]], // prettier-ignore
  CLOTH = [[0.02, 0.16, 0.42], [0.55, 0.05, 0.035], [0.6, 0.3, 0.02], [0.02, 0.26, 0.24], [0.5, 0.16, 0.02]]; // prettier-ignore
// Where js/land/woods.js may have a tree behind the beach: the same grid and the same dice, without asking what else it asks
export function trunk(E, N, R) {
  const G = 6;
  for (let j = floor((N - R) / G) - 1; j <= (N + R) / G; j++)
    for (let i = floor((E - R) / G) - 1; i <= (E + R) / G; i++)
      if (
        hash(i, j, 101) < 0.16 &&
        hypot((i + 0.05 + 0.9 * hash(i, j, 102)) * G - E, (j + 0.05 + 0.9 * hash(i, j, 103)) * G - N) < R
      )
        return true;
  return false;
}
/** w: the land by country metres: at(E, N) height, kind(E, N) of ground, wet(E, N) height of the water or null, free(E, N, r) nothing built or
 *  laid there. -> the things of square i, j: [{ name, E, N, a (its +z looks that way, 0 north, clockwise), y (set: afloat, else on the ground),
 *  s, paint, turn }], busy: how much of a town lies behind, 0..1; null: no beach here */
export function lay(i, j, w) {
  const E0 = i * SIDE,
    N0 = j * SIDE,
    r = (k) => hash(i, j, 700 + k),
    sea = (E, N) => {
      const y = w.wet(E, N);
      return y !== null && y < 1;
    };
  // does the edge of the sea run through here?
  let wet = 0,
    dry = 0;
  const g = 12;
  for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) sea(E0 + (u + 0.5) * g, N0 + (v + 0.5) * g) ? wet++ : dry++; // prettier-ignore
  if (!wet || !dry) return null;
  // Points of the waterline, found from dry ground towards the water: [E, N, unit vector to the land, width of the sand]
  const edge = [];
  for (let v = 0; v < 8; v++)
    for (let u = 0; u < 8; u++) {
      let E = E0 + (u + 0.5) * g,
        N = N0 + (v + 0.5) * g;
      if (sea(E, N)) continue;
      const d = [[g, 0], [-g, 0], [0, g], [0, -g]].find(([a, b]) => sea(E + a, N + b)); // prettier-ignore
      if (!d) continue;
      let lo = 0,
        hi = 1;
      for (let k = 0; k < 5; k++) {
        const m = (lo + hi) / 2;
        sea(E + d[0] * m, N + d[1] * m) ? (hi = m) : (lo = m);
      }
      E += d[0] * lo;
      N += d[1] * lo;
      // which way is the land: where the dry ground lies round about
      let x = 0,
        y = 0;
      for (let k = 0; k < 16; k++) {
        const a = (k * PI) / 8,
          s = sea(E + 16 * cos(a), N + 16 * sin(a)) ? -1 : 1;
        x += s * cos(a);
        y += s * sin(a);
      }
      const l = hypot(x, y);
      if (l < 4) continue; // a spit, a creek
      x /= l;
      y /= l;
      // the open sea, not a pond or a river; and no wall of rock behind
      if (![40, 110, 220].every((q) => sea(E - x * q, N - y * q))) continue;
      let wide = 0;
      while (wide < 60 && w.kind(E + x * (wide + 2), N + y * (wide + 2)) === SAND) wide += 2;
      if (wide < 6 || w.at(E + x * 10, N + y * 10) > 4.5) continue;
      edge.push([E, N, x, y, wide]);
    }
  if (edge.length < 2) return null;
  const list = [];
  const put = (name, E, N, a, more = {}) => list.push({ name, E, N, a, s: 1, paint: [1, 1, 1], turn: 0, seed: hash(round(E * 4), round(N * 4), 771), ...more }); // prettier-ignore
  // a spot by an edge: q metres up the beach (below 0: out in the water), t along it
  const spot = ([E, N, x, y], q, t = 0) => [E + x * q - y * t, N + y * q + x * t],
    dryish = (E, N) => !sea(E, N) && w.kind(E, N) === SAND,
    out = ([, , x, y]) => atan2(-x, -y); // the way to the sea
  // how much of a town is behind
  let built = 0,
    asked = 0;
  for (const e of edge)
    for (const q of [50, 90, 140, 200])
      for (const t of [-40, 0, 40]) {
        const [E, N] = spot(e, q, t);
        asked++;
        if (w.town(E, N)) built++;
      }
  const busy = min(1, (built / asked) * 2.2),
    west = andaman(E0, N0),
    at = edge[floor(r(0) * edge.length)],
    q = r(1),
    colour = (l, k) => l[floor(hash(i, j, 730 + k) * l.length)],
    clear = (E, N, R) => w.free(E, N, R),
    steep = (E, N) => hypot(w.at(E + 1.5, N) - w.at(E - 1.5, N), w.at(E, N + 1.5) - w.at(E, N - 1.5)) / 3;
  // the first level spot without a tree for something R metres round: q metres up the beach, else a little along it or nearer to the sea
  const level = (e, q, R, most = 0.17) => {
    for (const nearer of [0, 3, 6])
      for (const t of [0, 5, -5, 10, -10, 15, -15]) {
        const [E, N] = spot(e, max(R + 2, q - nearer), t),
          y = w.at(E, N);
        if (!dryish(E, N) || y < 0.35 || !clear(E, N, R) || trunk(E, N, R + 0.6)) continue;
        if ([[R, 0], [-R, 0], [0, R], [0, -R]].every(([a, b]) => dryish(E + a, N + b) && abs(w.at(E + a, N + b) - y) < R * most)) return [E, N]; // prettier-ignore
      }
    return null;
  };
  const boat = (e, k) => {
    // pulled up with the bow to the land, or at anchor before the beach
    const name = west ? 'longtail' : 'gulfBoat',
      t = (r(k) - 0.5) * 14,
      paint = colour(PAINT, k);
    if (r(k + 1) < 0.55) {
      const [E, N] = spot(e, west ? 5 : 4.5, t);
      if (dryish(E, N) && clear(E, N, 4) && !trunk(E, N, 2))
        put(name, E, N, out(e) + PI / 2 + PI + (r(k + 2) - 0.5) * 0.7, { paint, sink: 0.1, bow: true });
    } else {
      const far = 14 + 22 * r(k + 3),
        [E, N] = spot(e, -far, t),
        y = w.wet(E, N);
      if (y !== null && y - w.at(E, N) > 0.45)
        put(name, E, N, r(k + 2) * 0.6 - 0.3 + (west ? 2.4 : 0.6), { y: y - (west ? 0.24 : 0.2), paint });
    }
  };
  const theme = busy > 0.3 ? 'town' : busy > 0.05 ? 'village' : 'lonely';
  if (theme === 'town' && q < 0.42 && at[4] > 13) {
    // loungers in a row along the beach, all of one colour, looking at the sea
    const n = 4 + floor(r(3) * 5),
      paint = colour(CLOTH, 4),
      up = min(at[4] - 5, 10 + 6 * r(5));
    for (let k = 0; k < n; k++) {
      const [E, N] = spot(at, up + 0.5 * (hash(i, j, 740 + k) - 0.5), (k - (n - 1) / 2) * 3.9);
      if (dryish(E, N) && clear(E, N, 1.6) && !trunk(E, N, 1.7) && steep(E, N) < 0.22)
        put('loungers', E, N, out(at) + 0.12 * (hash(i, j, 750 + k) - 0.5), { paint, night: 'loungersShut' });
    }
  } else if ((theme === 'town' && q < 0.62) || (theme === 'village' && q < 0.14)) {
    const p = level(at, max(8, min(at[4] - 4, 18)), 3);
    if (p) {
      put('beachBar', ...p, out(at));
      const [a, b] = [p[0] - at[3] * 7 - at[2] * 2, p[1] + at[2] * 7 - at[3] * 2];
      if (r(6) < 0.5 && dryish(a, b) && clear(a, b, 2) && !trunk(a, b, 2))
        put('kayaks', a, b, out(at) + 0.2, { paint: colour(PAINT, 6) });
    }
  } else if ((theme === 'town' && q < 0.72) || (theme === 'village' && q < 0.3)) {
    const [E, N] = spot(at, max(7, min(at[4] - 1, 16)));
    if (dryish(E, N) && clear(E, N, 1.5) && !trunk(E, N, 1.5) && steep(E, N) < 0.3)
      put('swingPalm', E, N, out(at) + 0.5 * (r(7) - 0.5), { s: 0.9 + 0.25 * r(8) });
  } else if (theme === 'town' && q < 0.8 && at[4] > 20) {
    const p = level(at, 13, 6, 0.09);
    if (p) put('volley', ...p, out(at));
  } else if (theme !== 'lonely' && q < 0.92) {
    for (let k = 0; k < 1 + floor(r(9) * 2.6); k++) boat(edge[floor(hash(i, j, 760 + k) * edge.length)], 10 + 5 * k);
  } else if (theme === 'lonely' && q < 0.07) boat(at, 10);
  if (theme === 'town' && r(31) < 0.3) {
    const [E, N] = spot(edge[floor(r(32) * edge.length)], 7);
    if (dryish(E, N) && clear(E, N, 1)) put('beachFlag', E, N, out(at));
  }
  if (!west && theme !== 'lonely' && r(33) < 0.2) {
    const [E, N] = spot(at, -70 - 90 * r(34)),
      y = w.wet(E, N);
    if (y !== null && y - w.at(E, N) > 1) put('squidBoat', E, N, 0.6 + 0.5 * r(35), { y, paint: colour(PAINT, 36) });
  }
  // what the sea has brought: a line of weed and shells along the last tide, trunks now and then, more where nobody clears them away
  edge.forEach((e, k) => {
    const h = (n) => hash(i * 64 + k, j, 780 + n),
      along = atan2(-e[3], e[2]) + PI; // +x along the edge
    const [E, N] = spot(e, 3.4 + 0.8 * h(0), 0);
    if (h(1) < 0.8 - 0.35 * busy && dryish(E, N))
      put('tideLine', E, N, out(e) + 0.1 * (h(2) - 0.5) + (h(4) < 0.5 ? PI : 0), { s: 0.95 + 0.3 * h(3) });
    if (h(5) < 0.13 * (1 - busy)) {
      const [a, b] = spot(e, 4.5 + 3 * h(6), 4);
      if (dryish(a, b) && clear(a, b, 2)) put('driftwood', a, b, out(e) + (h(7) - 0.5) * 1.6, { s: 0.6 + 0.8 * h(8) ** 2 });
    }
    if (h(10) < 0.05 + 0.6 * busy) {
      const [a, b] = spot(e, 2 + min(e[4] - 3, 9) * h(11), 3);
      if (dryish(a, b)) put('footprints', a, b, along + PI / 2 + (h(12) - 0.5) * (h(13) < 0.3 ? 3 : 0.7));
    }
  });
  return { list, busy, theme, edge };
}
export { SAND, WATER };
