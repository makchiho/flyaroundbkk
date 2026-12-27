// The evening of Loy Krathong in the old city of Sukhothai: little clay lamps in rows on kerbs and terraces. It is the full moon of the twelfth month, the
// same as Yi Peng in the north, so js/th/lanna/yipeng.js lights them (P.festival) and says how much of a festival it is.
const { hypot, max, round } = Math;
/** rows [x, y, z] for P.festival, about `every` metres apart along a closed line, moved inwards by `inset` for a ring that runs as in shapes of the map */
export function row(line, y, { every = 0.8, inset = 0, closed = true, skip = () => false } = {}) {
  const out = [],
    n = line.length,
    way = closed ? line.reduce((s, [x, z], i) => s + x * line[(i + 1) % n][1] - line[(i + 1) % n][0] * z, 0) : 1;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, az] = line[i], [bx, bz] = line[(i + 1) % n], l = hypot(bx - ax, bz - az), m = max(1, round(l / every)); // prettier-ignore
    if (l < 0.01) continue;
    const u = ((az - bz) / l) * inset * (way > 0 ? 1 : -1), v = ((bx - ax) / l) * inset * (way > 0 ? 1 : -1); // prettier-ignore
    for (let k = 0; k < m; k++) {
      const x = ax + ((bx - ax) * k) / m + u, z = az + ((bz - az) * k) / m + v; // prettier-ignore
      if (!skip(x, z)) out.push([x, y, z]);
    }
  }
  return out;
}
export const rect = (x, z, w, l) => [[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]]; // prettier-ignore
let sky = null;
/** 0..1: how much of the festival is on at this moment; for P.tick only, which runs in the page (a worker has neither sky nor calendar) */
export function tonight() {
  if (sky === null) {
    sky = 0;
    import('../lanna/yipeng.js').then((m) => (sky = m), (e) => console.warn('loy krathong', e)); // prettier-ignore
  }
  return sky ? sky.tonight() || 0 : 0; // tests have no clock
}
