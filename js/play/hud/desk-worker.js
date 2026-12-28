// In the helper: everything that has to be looked up or worked out about the country: the way from one place to another, the name of the street
// and the district somebody stands in, places by name.
import { find } from '../route.js';
import { tileOf, netOf } from './roads.js';
import { base, tile, main, recall, grabJson, borders, bordersAt, outlines, nets, SMALL, HOLD } from './atlas.js';
import { joined, cut, landOf, brief } from './nets.js';
import { districtNames } from './areas.js';
import { bytes } from '../../data.js';
import { Finder } from './finder.js';
import { asPlaces, listed, spared } from './known.js';
const bigNet = brief(async () => (await nets.main()) || netOf((await main(0)).lines), HOLD || 10000),
  // Bangkok's streets from its own map tiles, for as long as the network lacks them
  town = recall(SMALL ? 1 : 3, async (key) => {
    const T = await Promise.all(key.split(' ').map((k) => tile(k).catch(() => []))),
      L = T.flat().flatMap((c) => c.roads);
    return L.length ? netOf(L) : null;
  }),
  streets = recall(SMALL ? 2 : 3, async (key) => {
    const F = await Promise.all(key.split(' ').map((k) => nets.file(k).catch(() => null)));
    return F.every(Boolean) ? joined(F) : null;
  });
// on a phone only the streets between two corners, 'lands E0 N0 E1 N1'
const near = recall(2, async (key) => {
  const [E0, N0, E1, N1, ...K] = key.split(' '),
    F = [];
  for (const k of K) {
    const f = await nets.file(k).catch(() => null);
    if (!f) return null;
    F.push(cut(f, [E0, N0, E1, N1].map(Number)));
  }
  return joined(F);
});
const boxed = (E0, N0, E1, N1) => {
  const [a0, b0] = landOf(E0, N0),
    [a1, b1] = landOf(E1, N1),
    K = [];
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) K.push(a + '_' + b);
  return near([E0, N0, E1, N1, ...K].map(String).join(' '));
};
// the square of 1.5 km somebody is in, and what lies round it
const here = (E, N) => {
  const [a, b] = [Math.floor(E / 1500) * 1500, Math.floor(N / 1500) * 1500];
  return boxed(a - 500, b - 500, a + 2000, b + 2000).catch(() => null);
};
// the files of the network round a point: more than one near an edge
const lands = (E, N, r) => {
  const S = new Set();
  for (const x of [-r, r]) for (const y of [-r, r]) S.add(landOf(E + x, N + y).join('_'));
  return [...S].sort().join(' ');
};
const local = async (E, N, r = 60) => (SMALL && (await here(E, N))) || (await streets(lands(E, N, r)).catch(() => null)) || town(around(E, N).sort().join(' ')).catch(() => null); // prettier-ignore
// the map tiles round a point: more than one near the edge of a tile
const around = (E, N, r = 700) => {
  const S = new Set();
  for (const x of [-r, 0, r]) for (const y of [-r, 0, r]) S.add(tileOf(E + x, N + y).join('_'));
  return [...S];
};
// the way with only the streets round both ends, or between them; null where that is not enough
const narrow = async ({ from, to, by, heading, shut }) => {
  const box = (a, b, r) => [min(a[0], b[0]) - r, min(a[1], b[1]) - r, max(a[0], b[0]) + r, max(a[1], b[1]) + r].map((v, i) => (i < 2 ? floor(v / 1000) : ceil(v / 1000)) * 1000), // prettier-ignore
    d = hypot(from[0] - to[0], from[1] - to[1]);
  if (d < 4000) return find({ main: null, fine: [await boxed(...box(from, to, 2000))] }, from, to, { by, heading, shut });
  const F =
    d < 9000 ? [await boxed(...box(from, to, 1500))] : [await boxed(...box(from, from, 6000)), await boxed(...box(to, to, 6000))];
  return F.every(Boolean) ? find({ main: await bigNet(), fine: F }, from, to, { by, heading, shut }) : null;
};
const { min, max, floor, ceil, hypot } = Math;
const doing = {
  async route({ from, to, by, heading, shut }) {
    if (SMALL) {
      const r = await narrow({ from, to, by, heading, shut }).catch(() => null);
      if (r) return r;
    }
    // the whole network, where it is there: the files round both ends, as one if they share any or lie side by side
    const a = lands(...from, 1500).split(' '),
      b = lands(...to, 1500).split(' '),
      far = Math.max(...a.map((p) => Math.min(...b.map((q) => apart(p, q))))),
      F = await Promise.all((far < 2 ? [[...new Set([...a, ...b])].sort().join(' ')] : [a.join(' '), b.join(' ')]).map((k) => streets(k).catch(() => null))); // prettier-ignore
    if (F.every(Boolean)) {
      const m = far < 2 && Math.hypot(from[0] - to[0], from[1] - to[1]) < 4000 ? null : await bigNet().catch(() => null);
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
      [m, ...fine] = await Promise.all([bigNet().catch(() => null), ...sets.map((k) => town(k).catch(() => null))]);
    const r = find({ main: m, fine: fine.filter(Boolean) }, from, to, { by, heading, shut });
    return r;
  },
  async snap({ E, N, by = 'car' }) {
    const net = await local(E, N, 400),
      q = net?.near(E, N, 400, (c) => (by === 'car' ? c < 6 : c > 0 && c < 8))[0];
    return q ? { E: q.x, N: q.y, dir: q.dir, d: q.d, c: net.c[q.e] } : null;
  },
  async where({ E, N }) {
    const [A, net] = await Promise.all([bordersAt(E, N), local(E, N)]);
    return { road: roadAt(net, E, N), ...(A ? A.at(E, N) : (await whole('')).area(E, N)) };
  },
  async find({ q, E, N, n }) {
    return (await whole(round(E - 5000, N - 5000, E + 5000, N + 5000).join(' '))).find(q, E, N, n);
  },
  async sort({ E, N, like, n }) {
    return (await whole(round(E - 5000, N - 5000, E + 5000, N + 5000).join(' '))).sort(E, N, like, n);
  },
  async near({ E, N, r, n }) {
    return (await ward(round(E - r, N - r, E + r, N + r).join(' '))).near(E, N, r, n);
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
  (await (k <= 12 ? ward(round(E0, N0, E1, N1).slice(0, 12).join(' ')) : whole(''))).inside(E0, N0, E1, N1, k, n);
doing.areas = async () => {
  const A = await borders('p');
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
// every place of the country that is worth a name from afar, as rows for a Finder
const rows = brief(async () => {
    const [own, all, D] = await Promise.all([
      grabJson('data/places.json'),
      bytes(base + 'th/places.png').then(listed, () => []),
      outlines().then(districtNames, () => []),
    ]);
    const mine = asPlaces(),
      list = (own || []).map((p) => [...p.slice(0, 5), OWN[p[5]] || p[5]]).filter((p) => spared(p, p[5])),
      big = mine.filter((p) => p[4] > 60000);
    // what is told of by hand comes first, and once
    const more = all.filter((p) => spared(p, p[5]) && !big.some((q) => Math.hypot(q[2] - p[2], q[3] - p[3]) < 2500 && (q[1] === p[1] || q[0] === p[0] || (p[5] === 'c' && q[5] === 'P')))); // prettier-ignore
    return [...mine, ...list, ...more, ...D.filter((d) => d[0]).map(([en, th, E, N, p]) => [en, th, E, N, 3000, 'D', p])];
  }),
  // everything with a name in the squares of 20 km that are asked for: 'a_b c_d'
  index = recall(1, () => grabJson('th/places/index.json').then((L) => new Set(L || [])), 0),
  filled = async (F, key) => {
    const I = await index(0),
      L = key.split(' ').filter((k) => I.has(k)),
      T = await Promise.all(L.map((k) => bytes(`${base}th/places/${k}.png`).then(listed, () => [])));
    for (const p of T.flat()) if (spared(p, p[5]) && !F.has(p)) F.add(p);
    return F;
  },
  // with the whole country, for whoever types a name; and only what lies there
  whole = recall(1, async (key) => filled(new Finder([...(await rows())]), key)),
  ward = recall(SMALL ? 1 : 3, async (key) => {
    const S = new Set(key.split(' '));
    return filled(new Finder((await rows()).filter((p) => S.has(landOf(p[2], p[3]).join('_')))), key);
  });
const round = (E0, N0, E1, N1) => {
  const [a0, b0] = landOf(E0, N0),
    [a1, b1] = landOf(E1, N1),
    L = [];
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) L.push(a + '_' + b);
  return L;
};
export const answer = async ({ data: { id, what, ...q } }) => {
  try {
    const a = await doing[what](q);
    self.postMessage({ id, a }, a?.line ? [a.line.buffer] : []);
  } catch (e) {
    self.postMessage({ id, err: String(e?.stack || e) });
  }
};
self.onmessage = answer; // for the tests, which ask it alone
