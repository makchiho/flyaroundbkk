// How high the ground lies over the steps of both stairs of Si Satchanalai; it must stay below zero.   node tools/dev/sukhothai/satchanalai-stairs.mjs
const R = new URL('../../../js/th/', import.meta.url).href;
const { place } = await import(R + 'si-satchanalai/place.js'),
  { site } = await import(R + 'site.js'),
  pads = await import(R + 'pads.js'),
  { RISE } = await import(R + 'si-satchanalai/hills.js');
pads.use([place]);
const s = site(place),
  z0 = 71.3,
  raw = () => z0;
for (const { a, b, y0, y1, w, n } of RISE) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = (b[0] - a[0]) / l,
    v = (b[1] - a[1]) / l;
  let lo = 9,
    hi = -9,
    o = [];
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    let row = [];
    for (const q of [-w / 2, 0, w / 2]) {
      const x = a[0] + u * l * t - v * q,
        z = a[1] + v * l * t + u * q;
      const g = pads.level(...s.toCountry(x, z), z0, raw) - z0 - (y0 + ((y1 - y0) * (k + 1)) / n);
      row.push(g);
      lo = Math.min(lo, g);
      hi = Math.max(hi, g);
    }
    if (k % 4 == 0 || k == n - 1) o.push(row[1].toFixed(2));
  }
  console.log('ground above the step: from', lo.toFixed(2), 'to', hi.toFixed(2), o.join(' '));
}
