import { scrap } from './row.js';
// The files in data/ are nine tenths of a visit. On HOME they come from FAR, a second host that does not count traffic (wrangler.jsonc),
// and from the page's own host whenever that one is slow to answer or fails. Anywhere else there is only the page's own host.
const HOME = 'flyaroundbkk.vercel.app',
  FAR = 'https://flyaroundbkk.pk-code-pk.workers.dev/';
let far = globalThis.location?.hostname === HOME ? FAR : '',
  misses = 0;
/** Without a connection nothing fails: it waits until there is one again, and is asked for then (a tunnel, a lift, flight mode) */
export async function grab(url, how) {
  for (;;)
    try {
      return await ask(url, how);
    } catch (e) {
      if (globalThis.navigator?.onLine !== false || how?.signal?.aborted) throw e;
      await new Promise((ok) => addEventListener('online', ok, { once: true }));
    }
}
async function ask(url, how) {
  // (what index.html has asked for beforehand is on its way from the page's own host)
  const name = far && /(?:^|\/)data\/([\w.-]+)$/.exec(url)?.[1],
    file = name && !globalThis.document?.querySelector(`link[rel=preload][href="data/${name}"]`) ? name : '';
  if (file) {
    const stop = new AbortController(),
      late = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(far + file, { ...how, signal: stop.signal });
      if (r.ok) return r;
    } catch {
      // the page's own host has it too
    } finally {
      clearTimeout(late);
    }
    misses += stop.signal.aborted ? 2 : 1;
    if (misses > 2) far = '';
  }
  if (how?.signal) return fetch(url, how);
  // A question that gets no answer at all is asked once more: one lost square kept the loading screen up for 45 seconds. What has begun to come
  // may take as long as it likes, for the line may be slow
  const stop = new AbortController(),
    late = setTimeout(() => stop.abort(), 8000);
  try {
    return await fetch(url, { ...how, signal: stop.signal });
  } catch (e) {
    if (!stop.signal.aborted) throw e;
  } finally {
    clearTimeout(late);
  }
  return fetch(url, how);
}
// What does not come, or cannot be unpacked because memory is short for a moment (a telephone), is asked for again, twice.
// What is not there at all (an error that ends in 404) is not.
const pause = [400, 1600];
export const again = (get, n = 0) =>
  Promise.resolve()
    .then(get)
    .catch((e) => {
      if (n >= pause.length || / 404$/.test(e?.message)) throw e;
      return new Promise((ok) => setTimeout(ok, pause[n])).then(() => again(get, n + 1));
    });
/** For what is loaded once for the whole visit: when again() gives up it waits until the line is back, or a while, and asks anew. What a server
 *  says is not there is not asked for again */
export const patient = (get, rest = 10000) =>
  again(get).catch((e) => {
    if (/ 404$/.test(e?.message)) throw e;
    return new Promise((ok) => {
      const go = () => (clearTimeout(late), globalThis.removeEventListener?.('online', go), ok()),
        late = setTimeout(go, rest);
      globalThis.addEventListener?.('online', go);
    }).then(() => patient(get, Math.min(rest * 2, 60000)));
  });
/** a file as a blob. The page a server sends for a file it lacks is no picture, and must not be unpacked as one */
export async function blob(url, how) {
  const r = await grab(url, how);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.blob();
}
// Data tiles are 8-bit greyscale PNGs used as compressed byte containers (like terrain tiles): decode without a canvas so every byte is exact.
// Read piece by piece, and every piece given back as soon as it is copied: left to the browser a file lies in memory three times, ten megabytes each for
// a tile of the land, and nobody can give the pieces back.
// from: an address, or the answer to a request already made. enough(o, n): whether the first n bytes of o will do, then the rest stays packed.
// -> Uint8Array, `packed`: how many came over the line
export async function bytes(from, how, enough) {
  const r = typeof from === 'string' ? await grab(from, how) : from;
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
// layout: u32 header length, JSON header, then the arrays; 16-bit arrays are stored low bytes first, then high bytes
// only: names of the lists that are wanted, else all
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
