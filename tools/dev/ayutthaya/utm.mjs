// longitude, latitude -> metres east and north of the country's origin (UTM 47)
export default (lon, lat) => {
  const k = Math.PI / 180, a = 6378137, f = 1 / 298.257223563, n = f / (2 - f), e = Math.sqrt(f * (2 - f)); // prettier-ignore
  const l = (lon - 99) * k, s = Math.sin(lat * k), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)); // prettier-ignore
  const x = Math.atan2(t, Math.cos(l)), y = Math.atanh(Math.sin(l) / Math.hypot(1, t)), A = (a / (1 + n)) * (1 + n * n / 4); // prettier-ignore
  const b = [n / 2 - (2 / 3) * n * n, (13 / 48) * n * n];
  let E = y, N = x; // prettier-ignore
  b.forEach((c, j) => ((E += c * Math.cos(2 * (j + 1) * x) * Math.sinh(2 * (j + 1) * y)), (N += c * Math.sin(2 * (j + 1) * x) * Math.cosh(2 * (j + 1) * y))));
  return [500000 + 0.9996 * A * E - 665500, 0.9996 * A * N - 1520000];
};
