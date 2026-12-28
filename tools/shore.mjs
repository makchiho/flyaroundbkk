// node tools/shore.mjs [--check] [data folder] : what the page needs of Bangkok before its first picture, in short, for js/shore.js. Anew whenever data/water.png,
// data/watercut.png or data/major.png is new; --check writes nothing and says whether the three files go with the data.
//   js/land/shore.bin   the shores of data/water.png in steps of 5 cm instead of fractions of a millimetre. data/watercut.png counts its corners, which keep their order
//   js/land/cut.bin     the very same triangles as in data/watercut.png, in another order: js/triangles.js
//   js/land/mains.bin   the main roads and railways of data/major.png in steps of 5 cm
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { bytes, table } from '../js/data.js';
import { pack, unpack } from '../js/triangles.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  CHECK = process.argv.includes('--check'),
  data = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(root, 'data'),
  file = (f) => new Response(fs.readFileSync(path.join(data, f))),
  STEP = 20, // to a metre
  raw = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
// each corner as the way from the one before in its line, x and y, sorted by weight of the bytes: lowest first. on: the first corner of a line on from the
// first of the line before, not from 0
function planes(T, on) {
  const N = T.x.length,
    o = new Uint8Array(N * 6);
  [T.x, T.y].forEach((a, c) => {
    let v = 0,
      first = 0;
    for (const n of T.n)
      for (let j = 0, was = on ? first : 0; j < n; j++, v++) {
        const at = Math.round(a[v] * STEP),
          d = at - was,
          z = d < 0 ? -2 * d - 1 : 2 * d;
        was = at;
        if (!j) first = at;
        if (z >= 1 << 24) throw new Error('too far');
        for (let b = 0; b < 3; b++) o[(c * 3 + b) * N + v] = (z >>> (8 * b)) & 255;
      }
    if (v !== N) throw new Error('lines and corners do not agree');
  });
  return o;
}
let bad = 0;
function write(name, parts, note) {
  const o = Buffer.concat(parts.map(raw)),
    to = path.join(root, 'js/land', name);
  if (CHECK) {
    const same = fs.existsSync(to) && zlib.inflateSync(fs.readFileSync(to)).equals(o);
    bad += !same;
    return console.log(name, same ? 'goes with the data' : 'is OLD: run this without --check');
  }
  const p = zlib.deflateSync(o, { level: 9 });
  fs.writeFileSync(to, p);
  console.log(name, note, p.length, 'bytes');
}
const T = await table(file('water.png')),
  N = T.x.length;
write(
  'shore.bin',
  [new Uint32Array([STEP, T.r.length, T.n.length, N]), Uint16Array.from(T.r), Uint16Array.from(T.n), planes(T, false)],
  N + ' corners,',
);

const b = await bytes(file('watercut.png')),
  at = new Uint32Array(b.slice(0, 16).buffer),
  p = [16, 16 + at[0], 16 + at[0] + at[1], 16 + at[0] + at[1] + at[2]],
  next = (k) => {
    for (let x = 0, s = 1; ; s *= 128) {
      const c = b[p[k]++];
      x += (c & 127) * s;
      if (c < 128) return x;
    }
  },
  shapes = Array.from(T.r, () => {
    const t = new Uint32Array(next(0) * 3);
    for (let i = 0, a = 0; i < t.length; i += 3) {
      a += next(1);
      t[i] = a;
      t[i + 1] = a + next(2);
      t[i + 2] = a + next(3);
    }
    return t;
  }),
  short = pack(shapes);
// what comes out again are the same triangles, each the same way round
const sorted = (t) => {
    const l = [];
    for (let i = 0; i < t.length; i += 3) {
      const q = [...t.subarray(i, i + 3)],
        k = q.indexOf(Math.min(...q));
      l.push([q[k], q[(k + 1) % 3], q[(k + 2) % 3]].join());
    }
    return l.sort().join(' ');
  },
  again = unpack(short);
for (const t of shapes) if (sorted(t) !== sorted(again())) throw new Error('other triangles than before');
write('cut.bin', [short], shapes.reduce((s, t) => s + t.length / 3, 0) + ' triangles,');

const M = await table(file('major.png'));
write(
  'mains.bin',
  [new Uint32Array([STEP, M.n.length, M.x.length]), Uint16Array.from(M.n), M.c, M.f, M.w, M.h, planes(M, true)],
  M.n.length + ' lines,',
);
process.exitCode = bad ? 1 : 0;
