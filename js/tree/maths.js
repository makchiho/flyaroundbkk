// Small vector arithmetic on [x, y, z], and luck that comes out the same every time.
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a) => Math.hypot(a[0], a[1], a[2]),
  unit = (a) => mul(a, 1 / Math.max(len(a), 1e-6)),
  mix = (a, b, t) => add(mul(a, 1 - t), b, t),
  lerp = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const UP = [0, 1, 0],
  TAU = 2 * Math.PI;
export class Luck {
  constructor(seed) {
    this.s = seed * 7919 + 13;
  }
  /** 0..1 */
  r() {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  u(a, b) {
    return a + (b - a) * this.r();
  }
  /** a direction whose height lies between lo and hi */
  dir(lo = -1, hi = 1) {
    const y = this.u(lo, hi),
      a = this.r() * TAU,
      q = Math.sqrt(Math.max(0, 1 - y * y));
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  }
}
