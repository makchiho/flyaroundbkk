// How shapes are cut into triangles, in short: almost every triangle lies on a side of one that was there before, so one number says it, its third corner.
// The triangles of a shape come in an order of their own, each going round the same way as before. Packed by tools/shore.mjs, read by js/static.js.
//   one byte a step: 0 nothing (more) lies on that side; n: the corner is (n - 1) >> 1 steps, there and back in turns, from the side's one end or its other;
//   255: that number follows, 4 bytes. A side between two corners that follow each other in the ring is the edge of the shape and is passed over in silence
const far = (n) => (n & 1 ? -(n + 1) / 2 : n / 2),
  code = (d) => (d < 0 ? -2 * d - 1 : 2 * d);
/** shapes: [corners of triangles, three by three, ...] -> bytes: how many shapes, steps, long steps and pieces (4 numbers of 4 bytes), triangles to a shape, pieces, long steps, steps */
export function pack(shapes) {
  const steps = [],
    long = [],
    pieces = []; // shape, a, b, c: where a new piece begins; a: on from the last one's
  const counts = shapes.map((t, s) => {
    const n = t.length / 3,
      on = new Map(), // side -> the triangles that have it, going that way
      done = new Uint8Array(n),
      key = (u, v) => u * 4194304 + v;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) (on.get(key(t[i * 3 + k], t[i * 3 + ((k + 1) % 3)])) ?? on.set(key(t[i * 3 + k], t[i * 3 + ((k + 1) % 3)]), []).get(key(t[i * 3 + k], t[i * 3 + ((k + 1) % 3)]))).push(i); // prettier-ignore
    for (let first = 0; first < n; first++) {
      if (done[first]) continue;
      const [a, b, c] = t.subarray(first * 3, first * 3 + 3);
      done[first] = 1;
      pieces.push(s, a, b, c);
      const open = [c, a, b, c, a, b]; // sides still to be asked about, the last first
      while (open.length) {
        const v = open.pop(),
          u = open.pop();
        if (u - v === 1 || v - u === 1) continue;
        // the triangle on the other side goes along it the other way
        const i = on.get(key(v, u))?.find((q) => !done[q]);
        if (i === undefined) {
          steps.push(0);
          continue;
        }
        done[i] = 1;
        const k = [0, 1, 2].find((k) => t[i * 3 + k] === v && t[i * 3 + ((k + 1) % 3)] === u),
          w = t[i * 3 + ((k + 2) % 3)],
          z = Math.min(code(w - u) * 2, code(w - v) * 2 + 1) + 1;
        if (z < 255) steps.push(z);
        else {
          steps.push(255);
          long.push(z);
        }
        open.push(u, w, w, v);
      }
    }
    return n;
  });
  const head = Uint32Array.from([shapes.length, steps.length, long.length, pieces.length, ...counts, ...pieces, ...long]),
    o = new Uint8Array(head.byteLength + steps.length);
  o.set(new Uint8Array(head.buffer));
  o.set(steps, head.byteLength);
  return o;
}
/** -> a function that gives the triangles of one shape after another */
export function unpack(b) {
  const head = new Uint32Array(b.buffer, b.byteOffset, 4),
    [shapes, , many, all] = head,
    w = new Uint32Array(b.buffer, b.byteOffset + 16, shapes + many + all),
    steps = b.subarray(16 + w.byteLength);
  let s = 0,
    p = shapes,
    l = shapes + all,
    q = 0;
  const open = [];
  return () => {
    const n = w[s] * 3,
      t = new Uint32Array(n);
    let i = 0;
    for (; p < shapes + all && w[p] === s; p += 4) {
      const a = (t[i++] = w[p + 1]),
        d = (t[i++] = w[p + 2]),
        c = (t[i++] = w[p + 3]);
      open.push(c, a, d, c, a, d);
      while (open.length) {
        const v = open.pop(),
          u = open.pop();
        if (u - v === 1 || v - u === 1) continue;
        let z = steps[q++];
        if (z === 0) continue;
        if (z === 255) z = w[l++];
        z--;
        const e = (z & 1 ? v : u) + far(z >> 1);
        t[i++] = v;
        t[i++] = u;
        t[i++] = e;
        open.push(u, e, e, v);
      }
    }
    if (i !== n) throw new Error('triangles do not agree');
    s++;
    return t;
  };
}
