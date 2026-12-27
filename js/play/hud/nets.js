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
/** All that the country has of its network, below `base` (with a slash at the end). Everything is asked for once and may be missing */
export function netFiles(base) {
  let list = null,
    main = null;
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
      if (!p) {
        p = net(base + key + '.png');
        got.set(key, p);
        p.catch(() => got.delete(key));
        if (got.size > 6) got.delete(got.keys().next().value);
      }
      return p;
    },
    /** The main roads of the whole country as one network, or null */
    main: () =>
      (main ??= index()
        .then((I) => (I?.main === false || !I ? null : net(base + 'main.png').then((F) => joined([F]))))
        .catch(() => null)),
  };
}
