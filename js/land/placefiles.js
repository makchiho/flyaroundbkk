// Provinces, districts and places by name (th/areas.png, th/places.png, th/places/A_B.png, layout in th/FORMAT.md) for the page, workers
// and Node.
import { bytes } from '../data.js';
import { unpack } from './mapfiles.js';
import { ints } from './netfiles.js';

let base = 'th/';
// url: where th/ lies, with a slash at the end, for workers and tests
export const placesAt = (url) => (base = url);

// -> { provinces: [{ en, th, box, rings }], districts: [{ en, th, province, x, y, box, rings }], where(x, y) }
//   rings: Float32Arrays x0, y0, x1, y1 ... in country metres, the largest first, holes among them (even-odd rule), not closed
//   box: [west, south, east, north]; x, y: the district's main town. where(x, y): number of the district at a place, or -1
export async function areas() {
  const t = unpack(await bytes(base + 'areas.png')),
    provinces = t.provinces.map(([en, th]) => ({ en, th })),
    districts = t.districts.map(([en, th, province, x, y]) => ({ en, th, province, x, y }));
  for (const [k, list] of [
    ['d', districts],
    ['p', provinces],
  ]) {
    const many = ints(t[k + 'r'], list.length, false),
      size = ints(
        t[k + 'n'],
        many.reduce((n, v) => n + v, 0),
        false,
      ),
      n = size.reduce((n, v) => n + v, 0),
      dx = ints(t[k + 'x'], n, true),
      dy = ints(t[k + 'y'], n, true);
    let r = 0,
      p = 0,
      x = 0,
      y = 0;
    for (const [i, a] of list.entries()) {
      a.rings = [];
      a.box = [1e9, 1e9, -1e9, -1e9];
      for (let j = 0; j < many[i]; j++, r++) {
        const q = new Float32Array(size[r] * 2);
        for (let m = 0; m < size[r]; m++, p++) {
          const u = (q[m * 2] = (x += dx[p]) * t.step),
            v = (q[m * 2 + 1] = (y += dy[p]) * t.step);
          if (u < a.box[0]) a.box[0] = u;
          if (v < a.box[1]) a.box[1] = v;
          if (u > a.box[2]) a.box[2] = u;
          if (v > a.box[3]) a.box[3] = v;
        }
        a.rings.push(q);
      }
    }
  }
  return { provinces, districts, where: (x, y) => districts.findIndex((d) => within(d, x, y)) };
}
export function within({ box, rings }, x, y) {
  if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return false;
  let odd = false;
  for (const q of rings)
    for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2)
      if (q[i + 1] > y !== q[j + 1] > y && x < ((q[j] - q[i]) * (y - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) odd = !odd;
  return odd;
}

const list = async (file) => {
  const b = await bytes(base + file),
    end = b.lastIndexOf(125) + 1, // the last }: after it the picture is filled up with zeros
    { kinds, rows } = JSON.parse(new TextDecoder().decode(b.subarray(0, end)));
  for (const r of rows) r[4] = kinds[r[4]];
  return rows; // [English, Thai, E, N, kind, rank 0 to 9, number of the province]
};
// what is worth knowing in the whole country, and everything with a name in one land tile (null: nothing there)
export const places = () => list('places.png');
let have;
export async function placesOf(A, B) {
  have ??= fetch(base + 'places/index.json').then((r) => r.json());
  return (await have).includes(`${A}_${B}`) ? list(`places/${A}_${B}.png`) : null;
}
