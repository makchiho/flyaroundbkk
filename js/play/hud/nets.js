// The road network of the country (th/net/, js/land/netfiles.js) in the shape route.js works with. Runs in workers and in Node.
import { net } from '../../land/netfiles.js';
import { Net } from '../route.js';
import { own } from '../../border.js';
export const LAND = 20000; // metres: a file of the network covers this much
export const landOf = (E, N, side = LAND) => [Math.floor((E + 25500) / side), Math.floor((N + 30000) / side)];
// numbers of highways as one says them: "1;32" is two of them, the first will do
const numbered = (r) => ((r = r.split(';')[0]), ['Highway ' + r, (/^\d/.test(r) ? 'ทางหลวง ' : 'ถนน ') + r]);
/** One network from one or more files: they share the junctions along their edges, to the very decimetre */
export function joined(files) {
  const nodes = files.reduce((s, f) => s + f.nodes, 0),
    m = files.reduce((s, f) => s + f.edges, 0),
    p = files.reduce((s, f) => s + f.px.length, 0) + 2 * m,
    x = new Float32Array(nodes),
    y = new Float32Array(nodes),
    known = files.length > 1 ? new Map() : null,
    a = new Uint32Array(m),
    b = new Uint32Array(m),
    c = new Uint8Array(m),
    f = new Uint8Array(m),
    v = new Uint8Array(m),
    name = new Int32Array(m).fill(-1),
    ref = new Int32Array(m).fill(-1),
    at = new Uint32Array(m + 1),
    px = new Float32Array(p),
    py = new Float32Array(p),
    names = [];
  let n = 0,
    e = 0,
    q = 0;
  for (const F of files) {
    const mine = new Uint32Array(F.nodes);
    for (let i = 0; i < F.nodes; i++) {
      const key = known && F.x[i] * 33554432 + F.y[i];
      let k = known?.get(key);
      if (k === undefined) {
        k = n++;
        x[k] = F.x[i] / 10;
        y[k] = F.y[i] / 10;
        known?.set(key, k);
      }
      mine[i] = k;
    }
    // names first, then the numbers of the highways, in one list
    const N = names.length;
    for (let i = 1; i < F.names.length; i++) names.push(F.names[i]);
    const R = names.length;
    for (let i = 1; i < F.refs.length; i++) names.push(numbered(F.refs[i]));
    for (let i = 0; i < F.edges; i++, e++) {
      a[e] = mine[F.from[i]];
      b[e] = mine[F.to[i]];
      // Bangkok's own files have no underpasses: nobody is sent into one, the way leads over the crossing above it (class 9: closed to all)
      const under = F.flags[i] & 32 && own(...landOf(F.x[F.from[i]] / 10, F.y[F.from[i]] / 10, 5000));
      c[e] = under ? 9 : F.cls[i];
      f[e] = F.flags[i] & 3; // link and one-way; bridges and tunnels are plain road here
      v[e] = F.kmh[i];
      if (F.name[i]) name[e] = N + F.name[i] - 1;
      if (F.ref[i]) ref[e] = R + F.ref[i] - 1;
      at[e] = q;
      px[q] = F.x[F.from[i]] / 10;
      py[q++] = F.y[F.from[i]] / 10;
      for (let j = F.first[i]; j < F.first[i + 1]; j++) {
        px[q] = F.px[j] / 10;
        py[q++] = F.py[j] / 10;
      }
      px[q] = F.x[F.to[i]] / 10;
      py[q++] = F.y[F.to[i]] / 10;
    }
  }
  at[m] = q;
  const made = new Net({ x: x.slice(0, n), y: y.slice(0, n), a, b, c, f, v, name, ref, at, px, py, names });
  made.sure = true; // its speeds are what one really drives
  return made;
}
/** Only the roads of a file with an end between two corners, in the same shape: a hundredth of it, with nothing that holds on to the rest */
export function cut(F, [E0, N0, E1, N1]) {
  const inside = (i) => F.x[i] > E0 * 10 && F.x[i] < E1 * 10 && F.y[i] > N0 * 10 && F.y[i] < N1 * 10,
    L = [];
  let p = 0;
  for (let e = 0; e < F.edges; e++) if (inside(F.from[e]) || inside(F.to[e])) (L.push(e), (p += F.first[e + 1] - F.first[e]));
  const m = L.length,
    pick = (v) => v.constructor.from(L, (e) => v[e]),
    // 0 is 'none'; the others are counted anew
    words = (v, W) => {
      const M = new Map([[0, 0]]);
      return [v.constructor.from(L, (e) => M.get(v[e]) ?? (M.set(v[e], M.size), M.size - 1)), [...M.keys()].map((k) => W[k])];
    },
    nodes = new Map(),
    end = (v) => Uint32Array.from(L, (e) => nodes.get(v[e]) ?? (nodes.set(v[e], nodes.size), nodes.size - 1)),
    from = end(F.from),
    to = end(F.to),
    first = new Uint32Array(m + 1),
    px = new Int32Array(p),
    py = new Int32Array(p);
  L.forEach((e, i) => {
    px.set(F.px.subarray(F.first[e], F.first[e + 1]), first[i]);
    py.set(F.py.subarray(F.first[e], F.first[e + 1]), first[i]);
    first[i + 1] = first[i] + F.first[e + 1] - F.first[e];
  });
  const [name, names] = words(F.name, F.names),
    [ref, refs] = words(F.ref, F.refs),
    at = [...nodes.keys()];
  return { nodes: at.length, edges: m, x: Int32Array.from(at, (i) => F.x[i]), y: Int32Array.from(at, (i) => F.y[i]), from, to, cls: pick(F.cls), flags: pick(F.flags), kmh: pick(F.kmh), name, ref, first, px, py, long: pick(F.long), names, refs }; // prettier-ignore
}
/** Read when it is asked for and forgotten a while after: for what is large, and soon worked out into something small */
export function brief(f, ms = 3000) {
  let p = null,
    t = 0;
  return () => {
    clearTimeout(t);
    if (!p) (p = f()).catch(() => (p = null));
    t = setTimeout(() => (p = null), ms);
    t.unref?.();
    return p;
  };
}
/** All that the country has of its network, below `base` (with a slash at the end). Everything is asked for once and may be missing */
export function netFiles(base, keep = 6, ms = 0) {
  let list = null;
  const got = new Map(),
    index = () =>
      (list ??= fetch(base + 'index.json')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null));
  return {
    index,
    /** One file as it is, or null */
    async file(key) {
      const I = await index();
      if (!I?.tiles?.includes(key)) return null;
      let p = got.get(key);
      if (ms) {
        if (!p) got.set(key, (p = brief(() => net(base + key + '.png'), ms)));
        return p();
      }
      if (!p) {
        p = net(base + key + '.png');
        got.set(key, p);
        p.catch(() => got.delete(key));
        if (got.size > keep) got.delete(got.keys().next().value);
      }
      return p;
    },
    /** The main roads of the whole country as one network, or null */
    main: brief(
      () =>
        index()
          .then((I) => (I?.main === false || !I ? null : net(base + 'main.png').then((F) => joined([F]))))
          .catch(() => null),
      ms || 10000,
    ),
  };
}
