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
// Where js/land/woods.js may have a tree on or behind the beach: the same grid and the same dice. How likely one is changes with the distance
// to the sand; here the highest it can be: 0.84 behind the sand, 0.05 on it (onSand(E, N))
export function trunk(E, N, R, onSand = () => false) {
  const G = 6;
  for (let j = floor((N - R) / G) - 1; j <= (N + R) / G; j++)
    for (let i = floor((E - R) / G) - 1; i <= (E + R) / G; i++) {
      const h = hash(i, j, 101);
      if (h >= 0.84) continue;
      const e = (i + 0.05 + 0.9 * hash(i, j, 102)) * G,
        n = (j + 0.05 + 0.9 * hash(i, j, 103)) * G;
      if (hypot(e - E, n - N) < R && (h < 0.05 || !onSand(e, n))) return true;
    }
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
    tree = (E, N, R) => trunk(E, N, R, (e, n) => w.kind(e, n) === SAND),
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
  // a place made by hand has its own boats, bars and loungers: only its guests are laid here, as many as it says
  const own = edge.map((e) => w.own?.(...spot(e, 8))).find(Boolean) ?? null,
    busy = own ? own.guests : min(1, (built / asked) * 2.2),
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
        if (!dryish(E, N) || y < 0.35 || !clear(E, N, R) || tree(E, N, R + 0.6)) continue;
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
      if (dryish(E, N) && clear(E, N, 4) && !tree(E, N, 2))
        put(name, E, N, out(e) + PI / 2 + PI + (r(k + 2) - 0.5) * 0.7, { paint, sink: 0.1, bow: true });
    } else {
      const far = 14 + 22 * r(k + 3),
        [E, N] = spot(e, -far, t),
        y = w.wet(E, N);
      if (y !== null && y - w.at(E, N) > 0.45)
        put(name, E, N, r(k + 2) * 0.6 - 0.3 + (west ? 2.4 : 0.6), { y: y - (west ? 0.24 : 0.2), paint });
    }
  };
  const theme = own ? 'place' : busy > 0.3 ? 'town' : busy > 0.05 ? 'village' : 'lonely';
  if (theme === 'town' && q < 0.42 && at[4] > 13) {
    // loungers in a row along the beach, all of one colour, looking at the sea
    const n = 4 + floor(r(3) * 5),
      paint = colour(CLOTH, 4),
      up = min(at[4] - 5, 10 + 6 * r(5));
    for (let k = 0; k < n; k++) {
      const [E, N] = spot(at, up + 0.5 * (hash(i, j, 740 + k) - 0.5), (k - (n - 1) / 2) * 3.9);
      if (dryish(E, N) && clear(E, N, 1.6) && !tree(E, N, 1.7) && steep(E, N) < 0.22)
        put('loungers', E, N, out(at) + 0.12 * (hash(i, j, 750 + k) - 0.5), { paint, night: 'loungersShut' });
    }
  } else if ((theme === 'town' && q < 0.62) || (theme === 'village' && q < 0.14)) {
    const p = level(at, max(8, min(at[4] - 4, 18)), 3);
    if (p) {
      put('beachBar', ...p, out(at));
      const [a, b] = [p[0] - at[3] * 7 - at[2] * 2, p[1] + at[2] * 7 - at[3] * 2];
      if (r(6) < 0.5 && dryish(a, b) && clear(a, b, 2) && !tree(a, b, 2))
        put('kayaks', a, b, out(at) + 0.2, { paint: colour(PAINT, 6) });
    }
  } else if ((theme === 'town' && q < 0.72) || (theme === 'village' && q < 0.3)) {
    const [E, N] = spot(at, max(7, min(at[4] - 1, 16)));
    if (dryish(E, N) && clear(E, N, 1.5) && !tree(E, N, 1.5) && steep(E, N) < 0.3)
      put('swingPalm', E, N, out(at) + 0.5 * (r(7) - 0.5), { s: 0.9 + 0.25 * r(8) });
  } else if (theme === 'town' && q < 0.8 && at[4] > 20) {
    const p = level(at, 13, 6, 0.09);
    if (p) put('volley', ...p, out(at));
  } else if (!own && theme !== 'lonely' && q < 0.92) {
    for (let k = 0; k < 1 + floor(r(9) * 2.6); k++) boat(edge[floor(hash(i, j, 760 + k) * edge.length)], 10 + 5 * k);
  } else if (theme === 'lonely' && q < 0.07) boat(at, 10);
  if (theme === 'town' && r(31) < 0.3) {
    const [E, N] = spot(edge[floor(r(32) * edge.length)], 7);
    if (dryish(E, N) && clear(E, N, 1)) put('beachFlag', E, N, out(at));
  }
  if (!own && !west && theme !== 'lonely' && r(33) < 0.2) {
    const [E, N] = spot(at, -70 - 90 * r(34)),
      y = w.wet(E, N);
    if (y !== null && y - w.at(E, N) > 1) put('squidBoat', E, N, 0.6 + 0.5 * r(35), { y, paint: colour(PAINT, 36) });
  }
  // where houses stand behind, bulbs between two bamboo poles along the foot of the beach, so that one reads the way after dark
  if (!own && (theme === 'town' || theme === 'village'))
    for (const e of edge) {
      const [E, N] = spot(e, max(5.5, min(e[4] - 1.5, 15)));
      if (list.some((t) => t.name === 'bulbs' && hypot(t.E - E, t.N - N) < 21)) continue;
      if (
        list.some((t) => hypot(t.E - E, t.N - N) < ({ volley: 12, beachBar: 7, loungers: 5 }[t.name] ?? 4)) ||
        !clear(E, N, 2.8) ||
        tree(E, N, 2.2) ||
        w.at(E, N) < 0.6 ||
        steep(E, N) > 0.25
      )
        continue;
      put('bulbs', E, N, out(e));
    }
  // guests who have brought their own towel, some with a parasol, scattered over the dry sand
  if (theme !== 'lonely')
    for (let k = 0, n = round((own ? 18 : 12) * busy * (0.35 + 0.65 * r(50))); k < n; k++) {
      const h = (m) => hash(i * 64 + k, j, 850 + m),
        e = edge[floor(h(0) * edge.length)],
        two = h(1) < 0.55,
        [E, N] = spot(e, 6 + max(0, min(e[4] - 8, own ? 26 : 15)) * h(2), (h(3) - 0.5) * 11),
        room = { loungers: 3.4, beachBar: 6, volley: 9, swingPalm: 5, towels: 3.6, towel: 3 };
      if (!dryish(E, N) || !clear(E, N, 1.6) || tree(E, N, 1.7) || steep(E, N) > 0.16 || w.at(E, N) < 0.45) continue;
      if (list.some((t) => hypot(t.E - E, t.N - N) < (room[t.name] ?? 4))) continue;
      put(two ? 'towels' : 'towel', E, N, out(e) + 0.5 * (h(4) - 0.5), { paint: colour(CLOTH, 60 + k) });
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
  return { list, busy, theme, edge, folk: guests(list) };
  // Who is there by day: [{ as, E, N, y (height of the feet, or of the water), a }]. Bathers up to the chest and a swimmer before a beach with
  // people behind it, somebody on every third lounger, football on the wet sand towards evening
  function guests(list) {
    const all = [];
    if (theme === 'lonely') return all;
    for (const t of list) if (t.name === 'loungers') for (const side of [-1, 1]) if (hash(round(t.E * 4), round(t.N * 4), 790 + side) < 0.36) all.push({ as: 'lounge', E: t.E, N: t.N, a: t.a, side }); // prettier-ignore
    for (const t of list)
      if (t.name === 'towels' || t.name === 'towel')
        for (const side of t.name === 'towel' ? [0] : [-1, 1])
          if (hash(round(t.E * 4), round(t.N * 4), 792 + side) < 0.8) {
            const x = side * 0.62;
            all.push({ as: hash(round(t.E * 4), round(t.N * 4), 795 + side) < 0.6 ? 'sun' : 'perch', E: t.E + cos(t.a) * x, N: t.N - sin(t.a) * x, a: t.a }); // prettier-ignore
          }
    // where the waves run out one stands, alone or two and two, up to the ankles or the knees
    for (let k = 0, m = round(4 * busy * r(47)); k < m; k++) {
      const h = (n) => hash(i * 64 + k, j, 870 + n),
        e = edge[floor(h(0) * edge.length)],
        q = 1.6 - 5 * h(1),
        a = h(2) * 2 * PI;
      for (const s of h(3) < 0.5 ? [0] : [-1, 1]) {
        const [E, N] = spot(e, q, (h(4) - 0.5) * 9),
          X = E + 0.45 * s * sin(a), Z = N + 0.45 * s * cos(a), y = w.wet(X, Z); // prettier-ignore
        if (list.some((t) => hypot(t.E - X, t.N - Z) < 3 && !/Line|foot/.test(t.name))) continue;
        if (y === null ? dryish(X, Z) : y - w.at(X, Z) < 0.55)
          all.push({
            as: s ? 'talk' : 'stand',
            deep: y === null ? 0 : y - w.at(X, Z),
            E: X,
            N: Z,
            a: s ? a + (s > 0 ? PI : 0) : out(e) + (h(5) - 0.5) * 1.4,
          });
      }
    }
    const n = own?.shallow ? 0 : round(1 + 6 * busy * r(41));
    for (let k = 0; k < n; k++) {
      const e = edge[floor(hash(i, j, 800 + k) * edge.length)];
      // out from the edge until the water reaches the chest
      for (let q = 3; q < 34; q += 1) {
        const [E, N] = spot(e, -q, 3 * hash(i, j, 810 + k)),
          y = w.wet(E, N),
          deep = y === null ? 0 : y - w.at(E, N);
        if (list.some((t) => t.y !== undefined && hypot(t.E - E, t.N - N) < 7)) break;
        if (deep > 0.85 + 0.35 * hash(i, j, 820 + k)) {
          if (deep < 1.35) all.push({ as: 'wade', E, N, y: y - deep, deep, a: hash(i, j, 830 + k) * 2 * PI });
          break;
        }
      }
    }
    if (busy > 0.15 && !own?.shallow && r(42) < 0.5) {
      const e = edge[floor(r(43) * edge.length)],
        [E, N] = spot(e, -26 - 14 * r(44)),
        y = w.wet(E, N),
        // the whole round in deep water
        round_ = [0, 1, 2, 3, 4, 5, 6, 7].every((k) =>
          ((e, n) =>
            w.wet(e, n) !== null && y - w.at(e, n) > 1.1 && !list.some((t) => t.y !== undefined && hypot(t.E - e, t.N - n) < 6))(
            E + 9 * cos((k * PI) / 4),
            N + 9 * sin((k * PI) / 4),
          ),
        );
      if (y !== null && round_) all.push({ as: 'swim', E, N, y, a: 0 });
    }
    if (busy > 0.15 && r(45) < 0.3) {
      // the long side along the water, where the sand is firm
      const e = edge.reduce((b, q) => (q[4] > b[4] ? q : b)),
        [E, N] = spot(e, 7.5),
        h = w.at(E, N);
      let good = e[4] > 13;
      for (const u of [-5, 0, 5]) for (const v of [-8, -4, 0, 4, 8]) { const [a, b] = spot(e, 7.5 + u, v); good &&= dryish(a, b) && abs(w.at(a, b) - h) < 0.9 && clear(a, b, 0.5) && !list.some((t) => /towel/.test(t.name) && hypot(t.E - a, t.N - b) < 5) && !tree(a, b, 0.6) && !list.some((t) => !/Line|foot/.test(t.name) && hypot(t.E - a, t.N - b) < 3); } // prettier-ignore
      if (good) all.push({ as: 'ball', E, N, a: out(e) });
    }
    return all;
  }
}
export { SAND, WATER };
