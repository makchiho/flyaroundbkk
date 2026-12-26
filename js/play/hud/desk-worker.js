// Worker: everything that has to be looked up or worked out about the country: the way from one place to another, the name of the street
// and the district somebody stands in, places by name.
import { find } from '../route.js';
import { tileOf, netOf } from './roads.js';
import { tile, main, recall, grabJson } from './atlas.js';
import { Finder } from './finder.js';
import { asPlaces } from './known.js';
const bigNet = recall(1, async () => netOf((await main(0)).lines)),
  streets = recall(4, async (key) => {
    const T = await Promise.all(key.split(' ').map((k) => tile(k).catch(() => []))),
      L = T.flat().flatMap((c) => c.roads);
    return L.length ? netOf(L) : null;
  });
// the map tiles round a point: more than one near the edge of a tile
const around = (E, N, r = 700) => {
  const S = new Set();
  for (const x of [-r, 0, r]) for (const y of [-r, 0, r]) S.add(tileOf(E + x, N + y).join('_'));
  return [...S];
};
const doing = {
  async route({ from, to, by, heading }) {
    const keys = [...new Set([...around(...from), ...around(...to)])].sort(),
      close = Math.hypot(from[0] - to[0], from[1] - to[1]) < 6000,
      // near each other the streets of both ends are one net; far apart they are two, joined by the main roads
      sets = close
        ? [between(from, to, keys).join(' ')]
        : [
            around(...from)
              .sort()
              .join(' '),
            around(...to)
              .sort()
              .join(' '),
          ],
      [m, ...fine] = await Promise.all([bigNet(0).catch(() => null), ...sets.map((k) => streets(k).catch(() => null))]);
    const r = find({ main: m, fine: fine.filter(Boolean) }, from, to, { by, heading });
    return r;
  },
  async snap({ E, N, by = 'car' }) {
    const net = await streets(around(E, N).sort().join(' ')).catch(() => null),
      q = net?.near(E, N, 400, (c) => (by === 'car' ? c < 6 : c > 0 && c < 8))[0];
    return q ? { E: q.x, N: q.y, dir: q.dir, d: q.d, c: net.c[q.e] } : null;
  },
  async where({ E, N }) {
    const F = await finder(0);
    return { road: null, ...F.area(E, N) };
  },
  async find({ q, E, N, n }) {
    return (await finder(0)).find(q, E, N, n);
  },
  async near({ E, N, r, n }) {
    return (await finder(0)).near(E, N, r, n);
  },
};
doing.inside = async ({ E0, N0, E1, N1, k, n }) => (await finder(0)).inside(E0, N0, E1, N1, k, n);
doing.areas = async () => null;
const between = (a, b, keys) => {
  const S = new Set(keys),
    [a0, b0] = tileOf(Math.min(a[0], b[0]) - 700, Math.min(a[1], b[1]) - 700),
    [a1, b1] = tileOf(Math.max(a[0], b[0]) + 700, Math.max(a[1], b[1]) + 700);
  for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) S.add(i + '_' + j);
  return [...S].sort();
};
// kinds in Bangkok's own list (data/places.json) that mean something else elsewhere
const OWN = { b: 'h' };
const finder = recall(1, async () => {
  const town = ((await grabJson('data/places.json')) || []).map((p) => [...p.slice(0, 5), OWN[p[5]] || p[5]]);
  return new Finder([...asPlaces(), ...town]);
});
self.onmessage = async ({ data: { id, what, ...q } }) => {
  try {
    const a = await doing[what](q);
    self.postMessage({ id, a }, a?.line ? [a.line.buffer] : []);
  } catch (e) {
    self.postMessage({ id, err: String(e?.stack || e) });
  }
};
