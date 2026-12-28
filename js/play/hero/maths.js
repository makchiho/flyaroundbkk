// Small maths on plain arrays, shared by the body, its clothes and its movements. Everything here also runs outside a browser.
export const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, abs, sqrt, min, max, atan2, exp, floor } = Math;
/** the root of the sum of squares: the browser's own is ten times slower, and bodies ask for it some ten million times */
export const hypot = (a, b = 0, c = 0, d = 0) => sqrt(a * a + b * b + c * c + d * d);
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const acos_ = (x) => Math.acos(clamp(x, -1, 1));
export const mix = (a, b, t) => a + (b - a) * t;
/** 0 below a, 1 above b, smooth in between (a may be larger than b) */
export const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const bell = (x, m, w) => exp(-(((x - m) / w) ** 2));
/** the share of the way to go in dt when something follows with this many e-foldings a second */
export const ease = (rate, dt) => 1 - exp(-rate * dt);
export const wrap = (a) => a - TAU * Math.round(a / TAU);
/** repeatable random numbers */
export const dice = (seed = 1) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** a smooth curve through [x, ...values], looked up in a table */
export function curve(keys, n = 160) {
  const x0 = keys[0][0],
    x1 = keys[keys.length - 1][0],
    w = keys[0].length - 1,
    T = new Float32Array((n + 1) * w);
  for (let k = 0; k < w; k++) {
    // monotone where the keys are, so that nothing swells between them
    const X = keys.map((q) => q[0]),
      Y = keys.map((q) => q[k + 1]),
      d = X.slice(1).map((x, i) => (Y[i + 1] - Y[i]) / (x - X[i])),
      m = X.map((_, i) => {
        if (!i || i === X.length - 1) return d[i ? i - 1 : 0];
        return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
      });
    for (let i = 0, s = 0; i <= n; i++) {
      const x = mix(x0, x1, i / n);
      while (s < X.length - 2 && x > X[s + 1]) s++;
      const h = X[s + 1] - X[s],
        t = (x - X[s]) / h,
        a = 1 - t;
      T[i * w + k] =
        Y[s] * (1 + 2 * t) * a * a + h * m[s] * t * a * a + Y[s + 1] * t * t * (3 - 2 * t) - h * m[s + 1] * t * t * a;
    }
  }
  const at = (x, k = 0) => {
    const u = clamp((x - x0) / (x1 - x0)) * n,
      i = min(u | 0, n - 1);
    return mix(T[i * w + k], T[(i + 1) * w + k], u - i);
  };
  return at;
}

// ---- vectors ----
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a) => sqrt(dot(a, a)),
  lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
  dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const unit = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** the part of a that is square to the unit vector n, made a unit vector */
export const square = (a, n) => {
  const s = -dot(a, n),
    x = a[0] + n[0] * s,
    y = a[1] + n[1] * s,
    z = a[2] + n[2] * s,
    l = sqrt(x * x + y * y + z * z) || 1;
  return [x / l, y / l, z / l];
};

// ---- turns: quaternions [x, y, z, w] ----
export const ONE = [0, 0, 0, 1];
export const spin = (axis, angle) => {
  const s = sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, cos(angle / 2)];
};
export const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const turn = (q, v) => {
  const x = q[0],
    y = q[1],
    z = q[2],
    w = q[3],
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
export const slerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
    s = 1;
  if (d < 0) ((d = -d), (s = -1));
  let u = 1 - t,
    v = t;
  if (d < 0.9995) {
    const o = Math.acos(d),
      k = 1 / sin(o);
    u = sin(u * o) * k;
    v = sin(t * o) * k;
  }
  const q = [a[0] * u + b[0] * v * s, a[1] * u + b[1] * v * s, a[2] * u + b[2] * v * s, a[3] * u + b[3] * v * s],
    l = 1 / hypot(q[0], q[1], q[2], q[3]);
  return [q[0] * l, q[1] * l, q[2] * l, q[3] * l];
};
/** the shortest turn that takes unit vector a to unit vector b */
export const between = (a, b) => {
  const d = dot(a, b);
  if (d < -0.9999) return spin(square(abs(a[0]) < 0.7 ? [1, 0, 0] : [0, 1, 0], a), PI);
  const c = cross(a, b),
    l = 1 / sqrt((1 + d) * 2);
  return [c[0] * l, c[1] * l, c[2] * l, 0.5 / l];
};
/** the turn whose axes are the columns x, y, z */
export const fromAxes = (x, y, z) => axes(x, y, z, [0.5, 0.5, 0.5, 0.5]);
const axes = (x, y, z, out) => {
  const t = x[0] + y[1] + z[2];
  if (t > 0) {
    const s = 0.5 / sqrt(t + 1);
    return to4(out, (y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s);
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = 2 * sqrt(1 + x[0] - y[1] - z[2]);
    return to4(out, 0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s);
  }
  if (y[1] > z[2]) {
    const s = 2 * sqrt(1 + y[1] - x[0] - z[2]);
    return to4(out, (y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s);
  }
  const s = 2 * sqrt(1 + z[2] - x[0] - y[1]);
  return to4(out, (z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s);
};
const to4 = (out, a, b, c, d) => {
  out[0] = a;
  out[1] = b;
  out[2] = c;
  out[3] = d;
  return out;
};
/** the turn that carries the pair (main direction, second direction) to another such pair */
export const carry = (d0, s0, d1, s1) => {
  const a = pair(d1, s1, A4),
    b = pair(d0, s0, B4),
    x = -b[0],
    y = -b[1],
    z = -b[2],
    w = b[3];
  return [
    a[3] * x + a[0] * w + a[1] * z - a[2] * y,
    a[3] * y - a[0] * z + a[1] * w + a[2] * x,
    a[3] * z + a[0] * y - a[1] * x + a[2] * w,
    a[3] * w - a[0] * x - a[1] * y - a[2] * z,
  ];
};
// lists that carry() writes its steps into, so that it leaves nothing behind but what it was asked for
const [A4, B4, Y3, Z3] = [4, 4, 3, 3].map((n) => new Array(n).fill(0.5));
function pair(d, s, out) {
  const k = -dot(s, d),
    x = s[0] + d[0] * k,
    y = s[1] + d[1] * k,
    z = s[2] + d[2] * k,
    l = sqrt(x * x + y * y + z * z) || 1;
  Y3[0] = x / l;
  Y3[1] = y / l;
  Y3[2] = z / l;
  Z3[0] = d[1] * Y3[2] - d[2] * Y3[1];
  Z3[1] = d[2] * Y3[0] - d[0] * Y3[2];
  Z3[2] = d[0] * Y3[1] - d[1] * Y3[0];
  return axes(d, Y3, Z3, out);
}
