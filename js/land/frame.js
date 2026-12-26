// The country is far wider than the numbers on a graphics card can hold exactly, so the scene is measured from a frame: O is the point of
// the country, a multiple of 80 km, that the scene calls 0, 0. Country metres are UTM zone 47N minus (665500, 1520000), E east and N north;
// scene metres have x east and z minus north. In the frame of Bangkok (0, 0) both are the same.
export const SIDE = 80000; // how far apart the frames are
export const SLACK = 8000; // how far beyond its edge a frame is kept
export const O = { x: 0, z: 0 };
export const home = () => !O.x && !O.z; // in Bangkok's own frame, the only one in which its hand-made parts stand
export const toScene = (E, N) => [E - O.x, -N - O.z];
export const toCountry = (x, z) => [x + O.x, -(z + O.z)];
const a = 6378137,
  f = 1 / 298.257223563,
  e2 = f * (2 - f),
  k0 = 0.9996,
  RAD = Math.PI / 180;
// longitude and latitude to country metres. Good to a few centimetres as far as the border with Laos, 6.6 degrees off the middle of the zone
export function geo(lon, lat) {
  const p = lat * RAD,
    n = f / (2 - f),
    A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64),
    al = [n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3, (13 / 48) * n ** 2 - (3 / 5) * n ** 3, (61 / 240) * n ** 3],
    e = Math.sqrt(e2),
    s = Math.sin(p),
    t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)),
    l = (lon - 99) * RAD,
    xi = Math.atan2(t, Math.cos(l)),
    et = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
  let E = et,
    N = xi;
  al.forEach((q, i) => {
    const j = 2 * (i + 1);
    E += q * Math.cos(j * xi) * Math.sinh(j * et);
    N += q * Math.sin(j * xi) * Math.cosh(j * et);
  });
  return [500000 + k0 * A * E - 665500, k0 * A * N - 1520000];
}
// the frame a point of the country belongs to; stay: keep the one in use while it is no further than SLACK beyond its edge
export function frameOf(E, N, stay = false) {
  if (stay && Math.max(Math.abs(E - O.x), Math.abs(-N - O.z)) < SIDE / 2 + SLACK) return [O.x, O.z];
  return [Math.round(E / SIDE) * SIDE, Math.round(-N / SIDE) * SIDE];
}
// Whether the frame should change, and to which: null, or the new O. hard: the point is so far out that it cannot wait for a quiet moment
export function leaving(x, z) {
  const out = Math.max(Math.abs(x), Math.abs(z)) - SIDE / 2 - SLACK;
  if (out < 0) return null;
  const [ox, oz] = frameOf(...toCountry(x, z));
  return { x: ox, z: oz, hard: out > SLACK / 2 };
}
// The parts keep lists of things under the key of a cell ('12_7', also '12_7_c', 'paths 12_7', '@12_7' or anything else that begins with @)
// or of a place of the country ('th:...'), in metres of the scene at that moment. Under any other name they were made by hand for Bangkok,
// in Bangkok's metres. Gives the frame such a list is measured from.
export const frameFor = (key) => (/^@|^th:|^(paths )?-?\d+_-?\d+(_c)?$/.test(key) ? [O.x, O.z] : [0, 0]);
