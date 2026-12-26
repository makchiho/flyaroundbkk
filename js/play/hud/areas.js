// The 77 provinces and 928 districts with their outlines (th/areas.png): where somebody is, and the borders on the map. Neighbours share
// their points, so that nobody is ever between two of them. For workers and Node.
import { bytes } from '../../data.js';
import { unpack } from '../../land/mapfiles.js';
import { ints, sum } from '../../land/netfiles.js';
import { PROVINCES } from './thailand.js';

/** from: an address, or the bytes themselves -> { provinces, districts, at(E, N) }; each { id, en, th, E, N, box, rings: [[E, N, ...], ...] } */
export async function areas(from) {
  const t = unpack(typeof from === 'string' ? await bytes(from) : from),
    // both lists are in the order of the numbers every province has
    ids = [...PROVINCES].sort((a, b) => a[0] - b[0]),
    provinces = shapes(t, 'p').map((q, i) => ({ id: ids[i][0], en: ids[i][1], th: ids[i][2], ...q })),
    districts = shapes(t, 'd').map((q, i) => {
      const [en, th, p, E, N] = t.districts[i];
      return { id: i, en, th: th === 'เมือง' ? th + ids[p][2] : th, of: provinces[p], E, N, ...q };
    });
  let last = null;
  return {
    provinces,
    districts,
    /** { district, province, id } of a point, names as [English, Thai]; null each at sea and abroad */
    at(E, N) {
      if (!last || !inside(last, E, N)) last = districts.find((d) => inside(d, E, N)) || null;
      if (!last) return { district: null, province: null, id: null };
      return { district: last.en ? [last.en, last.th] : null, province: [last.of.en, last.of.th], id: last.of.id };
    },
  };
}
function shapes(t, k) {
  const R = ints(t[k + 'r'], count(t[k + 'r']), false),
    n = ints(t[k + 'n'], count(t[k + 'n']), false),
    m = n.reduce((a, b) => a + b, 0),
    x = sum(ints(t[k + 'x'], m, true)),
    y = sum(ints(t[k + 'y'], m, true)),
    out = [];
  let r = 0,
    p = 0;
  for (const rings of R) {
    const o = { box: [1e12, 1e12, -1e12, -1e12], rings: [] };
    for (let i = 0; i < rings; i++, r++) {
      const L = new Float32Array(n[r] * 2);
      for (let j = 0; j < n[r]; j++, p++) {
        const E = (L[j * 2] = x[p] * t.step),
          N = (L[j * 2 + 1] = y[p] * t.step);
        if (E < o.box[0]) o.box[0] = E;
        if (N < o.box[1]) o.box[1] = N;
        if (E > o.box[2]) o.box[2] = E;
        if (N > o.box[3]) o.box[3] = N;
      }
      o.rings.push(L);
    }
    out.push(o);
  }
  return out;
}
// how many numbers there are in bytes of seven bits
const count = (b) => b.reduce((n, v) => n + (v < 128), 0);
export function inside({ box, rings }, E, N) {
  if (E < box[0] || E > box[2] || N < box[1] || N > box[3]) return false;
  let odd = false;
  for (const L of rings)
    for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) {
      const a = L[i + 1],
        b = L[j + 1];
      if (a > N !== b > N && E < L[i] + ((N - a) / (b - a)) * (L[j] - L[i])) odd = !odd;
    }
  return odd;
}
