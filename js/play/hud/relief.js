// The ground under the map: hills in soft light, woods, fields and sand, in the colours of ink.js. From the files of the land (th/land/,
// js/land/files.js), one picture for each of them. Plain numbers, so that it runs in a worker and in Node.
import { heights, cover, UNIT } from '../../land/files.js';
// by KIND of js/land/index.js
const TINT = [
  [42, 48, 55], // nothing known
  [36, 57, 50], // forest
  [42, 56, 50],
  [46, 55, 51], // grass
  [46, 53, 53], // fields
  [43, 53, 57], // rice
  [47, 53, 60], // town
  [54, 53, 52],
  [84, 78, 66], // sand
  [16, 38, 58], // water
  [36, 53, 56],
  [30, 54, 52], // mangrove
  [40, 58, 50],
  [66, 67, 69], // rock
  [38, 59, 50],
  [38, 59, 50],
  [44, 59, 50],
];
const SEA = TINT[9],
  fade = (t) => (t >= 1 ? 1 : t * t * (3 - 2 * t));
/** T: a file of the land; -> { w, h, data } RGBA, north up. n: how many pixels wide */
export function relief(T, n = 1024) {
  const all = !!T.c.cols,
    H = heights(T),
    K = cover(T),
    cw = T.c.pcols || Math.sqrt(K.length),
    ch = K.length / cw,
    hw = T.c.cols || Math.sqrt(H.length),
    hh = H.length / hw,
    h = Math.round((n * ch) / cw),
    data = new Uint8ClampedArray(n * h * 4),
    // metres between two pixels: how steep the ground looks. From far away the hills are drawn steeper than they are
    side = ((all ? T.c.step * (hw - 1) : hw > 1 ? T.size || 20000 : 1) / n) * 2,
    lift = UNIT * Math.min(3.2, Math.max(1, side / 60)),
    row = (y) => {
      // heights along one line of pixels, evenly between the points of the grid
      const o = new Float32Array(n + 2),
        v = Math.min(hh - 1.001, Math.max(0, ((h - 0.5 - y) / h) * (hh - 1))),
        r = v | 0,
        q = v - r;
      for (let x = -1; x <= n; x++) {
        const u = Math.min(hw - 1.001, Math.max(0, ((x + 0.5) / n) * (hw - 1))),
          c = u | 0,
          p = u - c,
          i = r * hw + c;
        o[x + 1] = (H[i] * (1 - p) + H[i + 1] * p) * (1 - q) + (H[i + hw] * (1 - p) + H[i + hw + 1] * p) * q;
      }
      return o;
    },
    step = cw / n;
  let up = row(-1),
    here = row(0),
    down = row(1);
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < n; x++, i += 4) {
      // the mean of the cover's points under this pixel
      let r = 0,
        g = 0,
        b = 0,
        wet = 0,
        m = 0;
      const cy = Math.floor((h - 1 - y) * step),
        cx = Math.floor(x * step),
        s = Math.max(1, Math.floor(step));
      for (let p = 0; p < s; p++)
        for (let q = 0; q < s; q++) {
          const k = K[(cy + p) * cw + cx + q] || 0,
            c = TINT[k] || TINT[0];
          r += c[0];
          g += c[1];
          b += c[2];
          if (k === 9) wet++;
          m++;
        }
      const dx = ((here[x + 2] - here[x]) * lift) / side,
        dy = ((up[x + 1] - down[x + 1]) * lift) / side,
        // light from the north-west, half as high as it is far
        l = (1 + (dy - dx) * 0.9) / Math.sqrt(1 + dx * dx + dy * dy),
        f = (wet * 2 > m ? 1 : Math.min(1.75, Math.max(0.45, l))) / m,
        // the picture of the whole country ends somewhere in the neighbours' land: it fades into the colour round it
        e = all ? fade(Math.min(x, n - 1 - x, y, h - 1 - y) / (n * 0.045)) : 1;
      data[i] = r * f * e + SEA[0] * (1 - e);
      data[i + 1] = g * f * e + SEA[1] * (1 - e);
      data[i + 2] = b * f * e + SEA[2] * (1 - e);
      data[i + 3] = 255;
    }
    up = here;
    here = down;
    down = row(y + 2);
  }
  return { w: n, h, data };
}
/** The outlines of the water of one file, as { x, y, rings } in country metres; E, N: its south-west corner */
export function shores(T, E, N) {
  const n = T.rx?.length || 0,
    x = new Float32Array(n),
    y = new Float32Array(n),
    rings = [0];
  let X = 0,
    Y = 0,
    p = 0;
  for (const count of T.rn || []) {
    for (let i = 0; i < count; i++, p++) {
      X = (X + (T.rx[p] & 1 ? -((T.rx[p] + 1) >> 1) : T.rx[p] >> 1)) & 65535;
      Y = (Y + (T.ry[p] & 1 ? -((T.ry[p] + 1) >> 1) : T.ry[p] >> 1)) & 65535;
      x[p] = E + X / 3.2 - 240;
      y[p] = N + Y / 3.2 - 240;
    }
    rings.push(p);
  }
  return { x, y, rings, box: [E - 240, N - 240, E + 20240, N + 20240] };
}
