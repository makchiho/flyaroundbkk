/** The length of a vector. Math.hypot is exact to the last digit, but takes ten times as long and leaves garbage behind: not for what runs in every picture */
export const len = (a, b) => Math.sqrt(a * a + b * b);
export const len3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
/** Math.hypot to the last digit, but without its garbage: the sum of Chromium's own written out. For what must not change at all: who stands where */
export const exact = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  const m = a > b ? a : b;
  if (m === 0) return 0;
  a /= m;
  b /= m;
  return Math.sqrt(a * a + b * b) * m;
};
export const exact3 = (a, b, c) => {
  a = Math.abs(a);
  b = Math.abs(b);
  c = Math.abs(c);
  let m = a > b ? a : b;
  if (c > m) m = c;
  if (m === 0) return 0;
  a /= m;
  b /= m;
  c /= m;
  const s = a * a,
    t = b * b,
    p = s + t; // what the first sum loses is given back to the second
  return Math.sqrt(p + (c * c - (p - s - t))) * m;
};
export const exact4 = (a, b, c, d) => {
  a = Math.abs(a);
  b = Math.abs(b);
  c = Math.abs(c);
  d = Math.abs(d);
  let m = a > b ? a : b;
  if (c > m) m = c;
  if (d > m) m = d;
  if (m === 0) return 0;
  a /= m;
  b /= m;
  c /= m;
  d /= m;
  const s = a * a,
    t = b * b,
    p = s + t,
    u = c * c - (p - s - t),
    q = p + u;
  return Math.sqrt(q + (d * d - (q - p - u))) * m;
};
