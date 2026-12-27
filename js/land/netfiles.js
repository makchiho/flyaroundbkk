// The road network for finding the way (th/net/, layout in th/FORMAT.md) as plain arrays, for the page, workers and Node.
import { bytes } from '../data.js';
import { unpack } from './mapfiles.js';
import { branded, plain } from './brands.js';

// url of a file of th/net/ -> { nodes, edges, x, y, from, to, cls, flags, kmh, name, ref, first, px, py, long, names, refs }
//   x, y       places of the nodes in whole decimetres of country metres (Int32Array): the same numbers in every file
//   from, to   nodes of each edge; an edge with flag 2 may only be driven that way
//   cls        0 motorway, 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 street, 6 service, 7 track
//   flags      1 link, 2 one-way, 8 unpaved, 16 bridge, 32 tunnel
//   name, ref  0 or a number into names ([English, Thai]) and refs (numbers of highways)
//   first      where the points between the ends begin in px, py (decimetres); first[e + 1] is where they end
//   long       metres along the line
export async function net(url, how) {
  return graph(unpack(await bytes(url, how)));
}
export function graph(t) {
  const n = t.nodes,
    m = t.edges,
    x = sum(ints(t.nx, n, true)),
    y = sum(ints(t.ny, n, true)),
    from = sum(ints(t.ea, m, false)),
    to = ints(t.eb, m, true),
    count = ints(t.en, m, false),
    first = new Uint32Array(m + 1);
  for (let e = 0; e < m; e++) {
    to[e] += from[e];
    first[e + 1] = first[e] + count[e];
  }
  const p = first[m],
    px = ints(t.px, p, true),
    py = ints(t.py, p, true),
    long = new Float32Array(m);
  for (let e = 0; e < m; e++) {
    // from the node where the edge begins and on from point to point, in steps of t.unit
    let a = Math.round(x[from[e]] / t.unit),
      b = Math.round(y[from[e]] / t.unit);
    for (let i = first[e]; i < first[e + 1]; i++) {
      px[i] = (a += px[i]) * t.unit;
      py[i] = (b += py[i]) * t.unit;
    }
  }
  for (let e = 0; e < m; e++) {
    let a = x[from[e]],
      b = y[from[e]],
      l = 0;
    for (let i = first[e]; i <= first[e + 1]; i++) {
      const last = i === first[e + 1],
        c = last ? x[to[e]] : px[i],
        d = last ? y[to[e]] : py[i];
      l += Math.hypot(c - a, d - b);
      a = c;
      b = d;
    }
    long[e] = l / 10;
  }
  const lines = (b) => ['', ...(b?.length ? new TextDecoder().decode(b).split('\n') : [])];
  const names = lines(t.names8).map((s) => (s ? s.split('|') : ['', ''])),
    name = ints(t.ek, m, false),
    bare = names.map((s) => branded(...s));
  for (let e = 0; e < m; e++) if (bare[name[e]]) name[e] = 0;
  return {
    nodes: n,
    edges: m,
    x,
    y,
    from,
    to,
    cls: t.ec,
    flags: t.ef,
    kmh: t.ev,
    name,
    ref: ints(t.er, m, false),
    first,
    px,
    py,
    long,
    names: names.map(plain),
    refs: lines(t.refs8),
  };
}
// whole numbers, seven bits to a byte, the eighth says that more follow; signed ones as 0, -1, 1, -2 ...
export function ints(b, n, signed) {
  const o = new Int32Array(n);
  for (let i = 0, p = 0; i < n; i++) {
    let v = 0,
      k = 0,
      c;
    do {
      c = b[p++];
      v += (c & 127) * 2 ** k;
      k += 7;
    } while (c & 128);
    o[i] = signed ? (v % 2 ? -(v + 1) / 2 : v / 2) : v;
  }
  return o;
}
export function sum(a) {
  for (let i = 1; i < a.length; i++) a[i] += a[i - 1];
  return a;
}
