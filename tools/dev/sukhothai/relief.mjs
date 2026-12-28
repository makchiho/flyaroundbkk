// A map of the land round a point: shaded, with lines every 10 m, water blue. node tools/dev/sukhothai/relief.mjs OUT.ppm lon lat half [step] [pads]
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (url) => {
  const [path] = String(url).split('?'), from = path.search(/(js|th)\/land\//); // prettier-ignore
  try {
    return new Response(readFileSync(new URL(path.slice(from), root)));
  } catch {
    return new Response('', { status: 404 });
  }
};
const H = await import('../../../js/land/height.js'),
  { geo } = await import('../../../js/land/frame.js');
const [out, lon, lat, half, step = 5, own] = process.argv.slice(2),
  [E, N] = geo(+lon, +lat), R = +half, st = +step, n = Math.round((2 * R) / st); // prettier-ignore
await H.need(E - R - 50, N - R - 50, E + R + 50, N + R + 50);
const h = (x, y) => H.sample(x, y, 0, !!own), Y = new Float32Array((n + 1) ** 2), W = new Uint8Array((n + 1) ** 2); // prettier-ignore
for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const e = E - R + i * st, m = N + R - j * st; Y[j * (n + 1) + i] = h(e, m); W[j * (n + 1) + i] = H.water(e, m) !== null; } // prettier-ignore
const buf = Buffer.alloc(n * n * 3);
for (let j = 0; j < n; j++)
  for (let i = 0; i < n; i++) {
    const k = j * (n + 1) + i, a = Y[k], dx = (Y[k + 1] - a) / st, dz = (Y[k + n + 1] - a) / st, l = Math.max(0, (0.8 + dx * 0.6 + dz * 0.6) / Math.hypot(1, dx, dz)) * 200, line = Math.floor(a / 10) !== Math.floor(Y[k + 1] / 10) || Math.floor(a / 10) !== Math.floor(Y[k + n + 1] / 10), fat = line && Math.round(a / 10) % 5 === 0; // prettier-ignore
    const c = W[k] ? [60, 120, 230] : line ? (fat ? [120, 30, 0] : [170, 110, 60]) : [l, l, l];
    if (Math.abs(i - n / 2) + Math.abs(j - n / 2) < 4) c.splice(0, 3, 255, 0, 0);
    c.forEach((v, q) => (buf[(j * n + i) * 3 + q] = Math.min(255, v)));
  }
writeFileSync(out, Buffer.concat([Buffer.from(`P6 ${n} ${n} 255\n`), buf]));
console.log(
  'E',
  E,
  'N',
  N,
  'height',
  h(E, N),
  'lowest',
  Y.reduce((a, b) => Math.min(a, b)),
  'highest',
  Y.reduce((a, b) => Math.max(a, b)),
);
