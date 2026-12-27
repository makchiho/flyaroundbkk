// Worker: everything that has to be looked up or worked out about the country: the way from one place to another, the name of the street
// and the district somebody stands in, places by name.
import { find } from '../route.js';
import { tileOf, netOf } from './roads.js';
import { base, tile, main, recall, grabJson, borders } from './atlas.js';
import { netFiles, joined, landOf } from './nets.js';
import { bytes } from '../../data.js';
import { Finder } from './finder.js';
import { asPlaces, listed, spared } from './known.js';
const nets = netFiles(base + 'th/net/'),
  bigNet = recall(1, async () => (await nets.main()) || netOf((await main(0)).lines)),
  // Bangkok's streets from its own map tiles, for as long as the network lacks them
  town = recall(3, async (key) => {
    const T = await Promise.all(key.split(' ').map((k) => tile(k).catch(() => []))),
      L = T.flat().flatMap((c) => c.roads);
    return L.length ? netOf(L) : null;
  }),
  streets = recall(3, async (key) => {
    const F = await Promise.all(key.split(' ').map((k) => nets.file(k).catch(() => null)));
    return F.every(Boolean) ? joined(F) : null;
  });
// the files of the network round a point: more than one near an edge
const lands = (E, N, r) => {
  const S = new Set();
  for (const x of [-r, r]) for (const y of [-r, r]) S.add(landOf(E + x, N + y).join('_'));
  return [...S].sort().join(' ');
};
const local = async (E, N, r = 60) => (await streets(lands(E, N, r)).catch(() => null)) || town(around(E, N).sort().join(' ')).catch(() => null); // prettier-ignore
// the map tiles round a point: more than one near the edge of a tile
const around = (E, N, r = 700) => {
  const S = new Set();
  for (const x of [-r, 0, r]) for (const y of [-r, 0, r]) S.add(tileOf(E + x, N + y).join('_'));
  return [...S];
};
const doing = {
  async route({ from, to, by, heading, shut }) {
    // the whole network, where it is there: the files round both ends, as one if they share any or lie side by side
    const a = lands(...from, 1500).split(' '),
      b = lands(...to, 1500).split(' '),
      far = Math.max(...a.map((p) => Math.min(...b.map((q) => apart(p, q))))),
      F = await Promise.all((far < 2 ? [[...new Set([...a, ...b])].sort().join(' ')] : [a.join(' '), b.join(' ')]).map((k) => streets(k).catch(() => null))); // prettier-ignore
    if (F.every(Boolean)) {
      const m = far < 2 && Math.hypot(from[0] - to[0], from[1] - to[1]) < 4000 ? null : await bigNet(0).catch(() => null);
      return find({ main: m, fine: F }, from, to, { by, heading, shut });
    }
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
      [m, ...fine] = await Promise.all([bigNet(0).catch(() => null), ...sets.map((k) => town(k).catch(() => null))]);
    const r = find({ main: m, fine: fine.filter(Boolean) }, from, to, { by, heading, shut });
    return r;
  },
  async snap({ E, N, by = 'car' }) {
    const net = await local(E, N, 400),
      q = net?.near(E, N, 400, (c) => (by === 'car' ? c < 6 : c > 0 && c < 8))[0];
    return q ? { E: q.x, N: q.y, dir: q.dir, d: q.d, c: net.c[q.e] } : null;
  },
  async where({ E, N }) {
    const [F, net] = await Promise.all([finder(0), local(E, N)]);
    return { road: roadAt(net, E, N), ...F.area(E, N) };
  },
  async find({ q, E, N, n }) {
    return (await finder(0)).find(q, E, N, n);
  },
  async near({ E, N, r, n }) {
    return (await fuller(E - r, N - r, E + r, N + r)).near(E, N, r, n);
  },
};
// the name of the road one stands on or beside; a nameless lane between the lanes of a large road has the name of that
const roadAt = (net, E, N) => {
  if (!net?.names.length) return null;
  const L = net.near(E, N, 32, (c) => c < 8).slice(0, 6);
  for (const q of L) {
    if (q.d > L[0].d + 12) break;
    const n = net.title(net.name[q.e]) || net.title(net.ref[q.e]);
    if (n) return n;
  }
  return null;
};
const apart = (p, q) => {
  const [a, b] = p.split('_'),
    [c, d] = q.split('_');
  return Math.max(Math.abs(a - c), Math.abs(b - d));
};
doing.inside = async ({ E0, N0, E1, N1, k, n }) =>
  (await (k <= 12 ? fuller(E0, N0, E1, N1) : finder(0))).inside(E0, N0, E1, N1, k, n);
doing.areas = async () => {
  const A = await borders(0);
  return A && { provinces: A.provinces };
};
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
    const [own, all, A] = await Promise.all([
      grabJson('data/places.json'),
      bytes(base + 'th/places.png').then(listed, () => []),
      borders(0),
    ]);
    const mine = asPlaces(),
      list = (own || []).map((p) => [...p.slice(0, 5), OWN[p[5]] || p[5]]).filter((p) => spared(p, p[5])),
      big = mine.filter((p) => p[4] > 60000);
    // what is told of by hand comes first, and once
    const more = all.filter((p) => spared(p, p[5]) && !big.some((q) => Math.hypot(q[2] - p[2], q[3] - p[3]) < 2500 && (q[1] === p[1] || q[0] === p[0] || (p[5] === 'c' && q[5] === 'P')))); // prettier-ignore
    const districts = A ? A.districts.filter((d) => d.en).map((d) => [d.en, d.th, d.E, d.N, 3000, 'D', d.of.id]) : [];
    return new Finder([...mine, ...list, ...more, ...districts], { areas: A });
  }),
  // everything with a name in 20 km, read when somebody looks closely; the squares looked at long ago are let go of all together
  read = new Set(),
  known = recall(1, () => grabJson('th/places/index.json').then((L) => new Set(L || [])));
async function fuller(E0, N0, E1, N1) {
  const F = await finder(0),
    I = await known(0),
    [a0, b0] = landOf(E0, N0),
    [a1, b1] = landOf(E1, N1),
    L = [];
  F.rest ??= F.P.length;
  for (let a = a0; a <= a1 && L.length < 12; a++)
    for (let b = b0; b <= b1; b++) if (I.has(a + '_' + b) && !read.has(a + '_' + b)) L.push(a + '_' + b);
  if (!L.length) return F;
  if (read.size > 30) (read.clear(), F.cut(F.rest));
  for (const k of L) read.add(k);
  const T = await Promise.all(L.map((k) => bytes(`${base}th/places/${k}.png`).then(listed, () => (read.delete(k), []))));
  for (const p of T.flat()) if (spared(p, p[5]) && !F.has(p)) F.add(p);
  return F;
}
self.onmessage = async ({ data: { id, what, ...q } }) => {
  try {
    const a = await doing[what](q);
    self.postMessage({ id, a }, a?.line ? [a.line.buffer] : []);
  } catch (e) {
    self.postMessage({ id, err: String(e?.stack || e) });
  }
};
