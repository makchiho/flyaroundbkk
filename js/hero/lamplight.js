// The lamplight on the ground of Siam and the shade at the foot of its walls, in one picture seen from above: red, green, blue, and how much of the
// sky the ground sees. Worked out by lamplight-worker.js, on the page only where that is not to be had. No three.js here.
import { scrap } from '../row.js';
// the piece of the plan it covers: metres east and north of its corner, and how large
export const MX = -264,
  MY = -496,
  MW = 2160,
  MH = 1088;
const LK = 1 / 1.5; // dots to a metre
export const LW = Math.round(MW * LK),
  LH = Math.round(MH * LK);
// (in a worker there is no page to ask for one)
const canvas = (w, h) =>
  globalThis.document ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h);
function trace(c, rings, k) {
  c.beginPath();
  for (const r of rings) {
    r.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - MX) * k, (y - MY) * k));
    c.closePath();
  }
}
function sprite(col, f) {
  const cv = canvas(64, 64),
    c = cv.getContext('2d'),
    d = c.createImageData(64, 64);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const k = f((i - 31.5) / 32, (j - 31.5) / 32),
        o = (j * 64 + i) * 4;
      for (let q = 0; q < 3; q++) d.data[o + q] = Math.min(255, col[q] * 255);
      d.data[o + 3] = Math.max(0, Math.min(1, k)) * 255;
    }
  c.putImageData(d, 0, 0);
  return cv;
}
/** pools: [x, y, radius, colour] of every lamp; front: lit shop fronts, x0, y0, x1, y1, how bright; walk: what the walkway covers; track: the middle of
 *  the tracks; foot: outlines of the houses. All in plan metres -> LW x LH dots of four bytes, north first */
export function lamplight({ pools, front: f, walk, track, foot }) {
  const cv = canvas(LW, LH),
    c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000';
  c.fillRect(0, 0, LW, LH);
  c.globalCompositeOperation = 'lighter';
  const cache = new Map(),
    pool = (r, r2) => Math.max(0, (1 - r2) ** 2) * (0.35 + 0.65 * Math.exp(-r2 * 5));
  // the plan is drawn with north up as it lies in memory: row 0 is the south edge
  for (const [x, y, r, col] of pools) {
    const k = Math.max(...col),
      key = col.map((q) => Math.round((q / k) * 12)).join();
    if (!cache.has(key))
      cache.set(
        key,
        sprite(
          col.map((q) => q / k),
          (a, b) => pool(0, a * a + b * b),
        ),
      );
    c.globalAlpha = Math.min(1, k / 8);
    c.drawImage(cache.get(key), (x - r - MX) * LK, (y - r - MY) * LK, 2 * r * LK, 2 * r * LK);
  }
  const SHOP = [
    [1, 0.84, 0.62],
    [0.9, 0.95, 1],
    [1, 0.72, 0.42],
    [0.75, 0.95, 1],
    [1, 0.62, 0.78],
  ].map((q) =>
    sprite(
      q,
      (a, b) => Math.min(1, (1 - Math.abs(a)) * 6) * Math.max(0, 1 - Math.max(0, b + 0.6) / 1.6) ** 2 * (b < -0.6 ? 0 : 1),
    ),
  );
  for (let i = 0; i < f.length; i += 5) {
    const [ax, ay, bx, by, k] = f.slice(i, i + 5),
      l = Math.hypot(bx - ax, by - ay),
      t = Math.atan2(by - ay, bx - ax);
    c.save();
    c.translate((ax - MX) * LK, (ay - MY) * LK);
    c.rotate(t);
    // outside is to the right of the wall
    for (let s = 0; s < l; s += 9) {
      const n = Math.min(9, l - s),
        q = (Math.imul(i + s, 2654435761) >>> 24) / 255;
      c.globalAlpha = Math.min(1, (0.06 + 0.1 * k) * (0.3 + 1.1 * q));
      c.save();
      c.scale(1, -1);
      c.drawImage(SHOP[Math.floor(q * 4.99)], s * LK, -2 * LK, n * LK, (7 + 2 * k) * LK);
      c.restore();
    }
    c.restore();
  }
  c.globalAlpha = 0.16;
  c.fillStyle = '#ffd9a8';
  for (const w of walk) {
    trace(c, w, LK);
    c.fill('evenodd');
  }
  const light = c.getImageData(0, 0, LW, LH).data;
  // shade: walls hide half the sky from the ground at their feet, the railway and the walkway most of it from what lies below
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.fillStyle = '#000';
  c.fillRect(0, 0, LW, LH);
  c.fillStyle = c.strokeStyle = '#f00';
  for (const r of foot) {
    trace(c, [r], LK);
    c.fill();
  }
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = c.strokeStyle = '#0f0';
  for (const w of walk) {
    trace(c, w, LK);
    c.fill('evenodd');
  }
  c.lineWidth = 9 * LK;
  for (const l of track) {
    c.beginPath();
    l.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - MX) * LK, (y - MY) * LK));
    c.stroke();
  }
  const s = c.getImageData(0, 0, LW, LH).data,
    blur = (ch, r) => {
      let a = new Float32Array(LW * LH),
        b = new Float32Array(LW * LH);
      for (let i = 0; i < a.length; i++) a[i] = s[i * 4 + ch] / 255;
      for (let k = 0; k < 2; k++) {
        for (const [n, m, sn, sm] of [
          [LH, LW, LW, 1],
          [LW, LH, 1, LW],
        ]) {
          for (let j = 0; j < n; j++) {
            let q = 0;
            const o = j * sn;
            for (let i = -r; i < m; i++) {
              if (i + r < m) q += a[o + (i + r) * sm];
              if (i - r - 1 >= 0) q -= a[o + (i - r - 1) * sm];
              if (i >= 0) b[o + i * sm] = q / (2 * r + 1);
            }
          }
          [a, b] = [b, a];
        }
      }
      scrap(b);
      return a;
    };
  const wall = blur(0, 4),
    roof = blur(1, 1),
    o = new Uint8Array(LW * LH * 4);
  // written north edge first, so that v runs with z
  for (let j = 0; j < LH; j++)
    for (let i = 0; i < LW; i++) {
      const a = (j * LW + i) * 4,
        b = ((LH - 1 - j) * LW + i) * 4;
      o[b] = light[a];
      o[b + 1] = light[a + 1];
      o[b + 2] = light[a + 2];
      o[b + 3] = 255 * (1 - 0.72 * wall[a / 4]) * (1 - 0.62 * roof[a / 4]);
    }
  [s, wall, roof].forEach(scrap);
  return o;
}
