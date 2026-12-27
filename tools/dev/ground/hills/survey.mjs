// node tools/dev/ground/hills/survey.mjs TH WORK A_B ... : what hills.py must know about a land tile, from the files of the country in the folder
// TH (or an address): WORK/A_B.h (heights, u16, 513 x 513), .k (cover, u8, 512 x 512), .m (houses: E, N, half their size; f32), .r (roads: E0, N0,
// E1, N1, half their width). Tiles that are there already are left alone.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const [, , TH, WORK, ...names] = process.argv,
  root = /^https?:/.test(TH) ? TH.replace(/\/*$/, '/') : 'file://' + TH.replace(/\/*$/, '/');
const net = globalThis.fetch;
globalThis.fetch = async (u, how) => {
  if (!String(u).startsWith('file:')) return net(u, how);
  try {
    return new Response(fs.readFileSync(fileURLToPath(String(u).split('?')[0])));
  } catch {
    return new Response(null, { status: 404 });
  }
};
const F = await import('../../../../js/land/files.js'),
  M = await import('../../../../js/land/mapfiles.js');
F.setRoot(root + 'land/');
await M.mapIndex(root + 'map/');
const CELL = 1250;
for (const name of names) {
  if (fs.existsSync(`${WORK}/${name}.r`)) continue;
  const [A, B] = name.split('_').map(Number),
    T = await F.tile(A, B);
  if (!T) continue;
  const put = (end, a) => fs.writeFileSync(`${WORK}/${name}.${end}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength)),
    k = F.cover(T),
    n = Math.sqrt(k.length),
    small = new Uint8Array(512 * 512);
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 512; i++)
      small[j * 512 + i] = k[Math.floor(((j + 0.5) * n) / 512) * n + Math.floor(((i + 0.5) * n) / 512)];
  const houses = [],
    roads = [];
  for (let b = 4 * B; b < 4 * B + 4; b++)
    for (let a = 4 * A; a < 4 * A + 4; a++) {
      const t = await M.mapTile(a, b);
      if (!t) continue;
      let q = 0,
        s = 0,
        ring = 0,
        v = 0,
        r = 0,
        p = 0;
      for (let c = 0; c < 16; c++) {
        const [tall, mid, low, outlines, , lines] = t.c[c],
          X = F.WEST + a * 5000 + (c % 4) * CELL,
          Y = F.SOUTH + b * 5000 + (c >> 2) * CELL;
        for (let i = tall + mid + low; i--; q++)
          houses.push(X + (t.bx[q] / 65535) * CELL, Y + (t.by[q] / 65535) * CELL, Math.hypot(t.bl[q], t.bw[q]) / 100);
        for (let i = outlines; i--; s++) {
          let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
          for (let l = t.pr[s]; l--; ring++)
            for (let m = t.pn[ring]; m--; v++) {
              const x = t.px[v] / 20 + CELL / 2,
                y = t.py[v] / 20 + CELL / 2;
              [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
            }
          houses.push(X + (x0 + x1) / 2, Y + (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2);
        }
        for (let i = lines; i--; r++) {
          for (let m = 0; m < t.rn[r] - 1; m++) {
            // tunnels go through the hill
            if (!(t.rf[r] & 32))
              roads.push(
                ...[0, 1].flatMap((d) => [X + t.rx[p + m + d] / 10 + CELL / 2, Y + t.ry[p + m + d] / 10 + CELL / 2]),
                t.rw[r] / 20,
              );
          }
          p += t.rn[r];
        }
      }
    }
  put('h', F.heights(T, 513));
  put('k', small);
  put('m', new Float32Array(houses));
  put('r', new Float32Array(roads));
}
