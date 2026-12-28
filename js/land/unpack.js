// The packed files of the land (js/data.js says how they are made) read piece by piece. bytes() and table() of js/data.js let the browser gather a file
// first: the pieces, the whole of it with the rows' first bytes, and a copy without them, three times ten megabytes for a tile, and only the last two can
// be given back by hand. Here every piece goes as soon as it is copied, and reading ends where the last list that is wanted ends.
import { grab } from '../data.js';
import { scrap } from '../row.js';
/** from: address. enough(o, n): whether the first n bytes of o will do. -> Uint8Array, `packed`: how many came over the line */
export async function bytes(from, how, enough) {
  const r = await grab(from, how);
  if (!r.ok) throw new Error(r.url + ' ' + r.status);
  const b = new Uint8Array(await r.arrayBuffer()),
    d = new DataView(b.buffer),
    parts = [];
  let w = 0,
    h = 0;
  for (let p = 8; p < b.length;) {
    const n = d.getUint32(p),
      t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (t === 'IHDR') {
      w = d.getUint32(p + 8);
      h = d.getUint32(p + 12);
    } else if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const o = new Uint8Array(w * h),
    pull = new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  o.packed = b.length;
  scrap(b);
  // every row has a byte in front that is not wanted
  let col = 0,
    n = 0,
    all = false;
  for (;;) {
    const { done, value } = await pull.read();
    if (done) break;
    for (let i = 0; i < value.length;) {
      if (!col) {
        i++;
        col = 1;
        continue;
      }
      const m = Math.min(value.length - i, w + 1 - col);
      o.set(value.subarray(i, i + m), n);
      i += m;
      n += m;
      col = (col + m) % (w + 1);
    }
    scrap(value);
    if (enough?.(o, n)) {
      all = true;
      pull.cancel().catch(() => 0);
      break;
    }
  }
  if (!all && n !== o.length) throw new Error(`${r.url} is cut off`);
  return o;
}
const head = (b) => {
  const n = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24);
  return [4 + n, n];
};
/** The same as table() of js/data.js. only: names of the lists that are wanted, else all */
export async function table(url, how, only) {
  let end = 0;
  const wanted = (k) => !only || only.includes(k),
    read = (b) => JSON.parse(new TextDecoder().decode(b.subarray(4, head(b)[0]))),
    size = { B: 1, f: 4 },
    b = await bytes(
      url,
      how,
      only &&
        ((o, n) => {
          if (!end && n > 4 && n >= head(o)[0]) {
            const H = read(o);
            for (const k in H.n) if (wanted(k)) end = Math.max(end, head(o)[0] + H.n[k][1] + H.n[k][2] * (size[H.n[k][0]] || 2));
          }
          return end && n >= end;
        }),
    ),
    H = read(b),
    s = head(b)[0],
    o = { c: H.c, bytes: b.packed };
  for (const k in H.n) {
    if (!wanted(k)) continue;
    const [t, off, len] = H.n[k],
      q = s + off;
    if (t === 'B') o[k] = b.slice(q, q + len);
    else if (t === 'f') o[k] = new Float32Array(b.slice(q, q + len * 4).buffer);
    else {
      const a = new Uint16Array(len);
      for (let i = 0; i < len; i++) a[i] = b[q + i] | (b[q + len + i] << 8);
      o[k] = t === 'H' ? a : new Int16Array(a.buffer);
    }
  }
  scrap(b);
  return o;
}
