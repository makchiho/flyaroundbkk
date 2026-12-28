// Everything that is sold along the road. The customer stands at +z, the keeper at -z. Table tops are about 0.8 m high.
import { M, TINT, stain, tuft, rnd, rect, pick, print, sign, wheel, stool, table, jar, bottle, bowl, pot, tray, basket, heap, umbrella, bulbs, gas, crate, icebox, garland, awning, tube, STEEL } from './parts.js'; // prettier-ignore
const WOOD = 0x9a6b3c,
  DARKWOOD = 0x5f3f22,
  BAMBOO = 0xb9924e,
  TAU = Math.PI * 2;
// ---- frames ----
// push cart: steel box on two bicycle wheels and a leg, handle at -x. Gives the height of the top.
function cart(f, l, w, h, { col = 0xc9cdce, mat = M.steel, big = true, shelf = true, skirt = null } = {}) {
  stain(f, 0.05, 0.12, l * 1.25, w * 2.3);
  f.ink(col, mat).box(0, 0.5, 0, l, h - 0.5, w, { r: 0.012 });
  f.ink(0xd9dddd, M.chrome).box(0, h - 0.004, 0, l + 0.05, 0.022, w + 0.05);
  if (skirt !== null) print(f, 0, (h + 0.5) / 2, w / 2 + 0.006, l * 0.94, (h - 0.5) * 0.86, 2, 'stall', skirt);
  else sign(f, 0, (h + 0.5) / 2, w / 2 + 0.006, l * 0.94, (h - 0.5) * 0.86, 2);
  const r = big ? 0.32 : 0.2;
  for (const s of [-1, 1]) wheel(f, l * 0.24, r, s * (w / 2 + 0.05), r, 0.035, 12);
  f.ink(0x55595b, M.steel).rod([l * 0.24, r, -w / 2 - 0.07], [l * 0.24, r, w / 2 + 0.07], 0.014, undefined, 5).box(l * 0.24, r, 0, 0.05, 0.5 - r, w * 0.8);
  for (const s of [-1, 1]) f.rod([-l * 0.4, 0.5, s * w * 0.4], [-l * 0.4, 0.02, s * w * 0.4], 0.016, undefined, 5);
  if (shelf) f.box(-l * 0.1, 0.26, 0, l * 0.62, 0.015, w * 0.8).rod([l * 0.2, 0.26, w * 0.3], [l * 0.2, 0.5, w * 0.3], 0.01, undefined, 4).rod([l * 0.2, 0.26, -w * 0.3], [l * 0.2, 0.5, -w * 0.3], 0.01, undefined, 4);
  f.ink(STEEL, M.chrome).tube([[-l / 2, h - 0.1, w * 0.36], [-l / 2 - 0.22, h - 0.02, w * 0.36], [-l / 2 - 0.22, h - 0.02, -w * 0.36], [-l / 2, h - 0.1, -w * 0.36]], 0.015, 6);
  return h + 0.018;
} // prettier-ignore
// little roof on four pipes over a cart, with the sign round its edge
function canopy(f, l, w, y0, y1, a, b) {
  f.ink(STEEL, M.steel);
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.rod([s * l * 0.47, y0, t * w * 0.42], [s * l * 0.47, y1, t * w * 0.42], 0.013, undefined, 6);
  for (const t of [-1, 1]) f.rod([-l * 0.47, y1, t * w * 0.42], [l * 0.47, y1, t * w * 0.42], 0.012, undefined, 5);
  awning(f, -l * 0.62, l * 0.62, -w * 0.05, y1 + 0.26, w * 1.05, y1 - 0.02, [a, b], { hem: 0.13, n: 4 });
  f.push().turn(Math.PI);
  awning(f, -l * 0.62, l * 0.62, 0, y1 + 0.26, w * 0.8, y1 + 0.02, [b, a], { hem: 0.11, n: 4 });
  f.pop();
} // prettier-ignore
// glass box: thin metal edges, glass sides, a floor
function glassbox(f, x, y, z, l, h, w, rim = 0xc9cdce) {
  f.ink(rim, M.chrome);
  const e = 0.014;
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(x + (s * l) / 2, y, z + (t * w) / 2, e, h, e);
  for (const v of [0, h - e]) {
    for (const t of [-1, 1]) f.box(x, y + v, z + (t * w) / 2, l, e, e);
    for (const s of [-1, 1]) f.box(x + (s * l) / 2, y + v, z, e, e, w);
  }
  f.box(x, y + h - 0.004, z, l + 0.02, 0.012, w + 0.02).box(x, y, z, l, 0.01, w);
  return f;
}
// a chicken cut open and spread between split bamboo
function chicken(f, x, y, z, s = 1, col = 0xa85a1c, up = false) {
  f.push().move(x, y, z);
  if (up) f.tilt(Math.PI / 2);
  f.ink(BAMBOO, M.wood).rod([0, 0.02, 0.26 * s], [0, 0.015, -0.2 * s], 0.006, undefined, 4);
  f.ink(col, M.crisp);
  f.ball(0, 0.02, -0.03 * s, 0.075 * s, 0.022 * s, 0.1 * s, 9);
  for (const t of [-1, 1]) f.ball(t * 0.075 * s, 0.02, 0.05 * s, 0.045 * s, 0.022 * s, 0.065 * s, 8).rod([t * 0.09 * s, 0.02, 0.1 * s], [t * 0.075 * s, 0.02, 0.17 * s], 0.014 * s, 0.008 * s, 5).ball(t * 0.09 * s, 0.02, -0.07 * s, 0.026 * s, 0.016 * s, 0.055 * s, 7);
  return f.pop();
} // prettier-ignore
// skewers side by side: kind of thing on them
function skewers(f, x, y, z, n, gap, how, col, seed = 1) {
  const R = rnd(seed);
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * gap,
      a = R.in(-0.07, 0.07);
    f.push().move(u, y, z).turn(a);
    f.ink(0xc9a468, M.wood).rod([0, 0.012, 0.15], [0, 0.012, -0.1], 0.0025, undefined, 3);
    f.ink(col, M.crisp);
    if (how === 'meat') f.hull([[-0.1, 0.012, 0.012, 0.006], [-0.05, 0.014, 0.022, 0.011], [0.02, 0.014, 0.019, 0.01], [0.05, 0.012, 0.01, 0.006]].map(([a0, h, b, c]) => [a0, h, b, c]), 5, true);
    else for (let k = 0; k < 4; k++) f.ball(0, 0.014, -0.075 + k * 0.036, 0.017, 0.016, 0.018, 7);
    f.pop();
  }
} // prettier-ignore
const meatOn = (f, x, y, z, n, gap, col, seed) => {
  // the hull runs along x: turn it so that it lies on its stick
  const R = rnd(seed);
  for (let i = 0; i < n; i++) {
    f.push().move(x + (i - (n - 1) / 2) * gap, y, z).turn(Math.PI / 2 + R.in(-0.08, 0.08));
    f.ink(0xc9a468, M.wood).rod([-0.17, 0.012, 0], [0.1, 0.012, 0], 0.0028, undefined, 3);
    f.ink(R.is(0.5) ? col : 0x7d3a14, M.crisp).hull([[-0.06, 0.012, 0.008, 0.004], [-0.03, 0.014, 0.021, 0.01], [0.03, 0.015, 0.023, 0.011], [0.08, 0.013, 0.012, 0.007]], 5);
    f.pop();
  }
}; // prettier-ignore
// charcoal grill: a trough on legs, embers, a grate
function grill(f, x, y, z, l, w, legs = 0) {
  f.ink(0x3a3633, M.paint).box(x, y, z, l, 0.16, w, { top: 1.08 });
  if (legs) for (const s of [-1, 1]) for (const t of [-1, 1]) f.rod([x + s * l * 0.42, 0, z + t * w * 0.4], [x + s * l * 0.42, y, z + t * w * 0.4], 0.015, undefined, 5);
  f.ink(0xffffff, M.ember).box(x, y + 0.161, z, l * 0.98, 0.004, w * 0.94, { sides: 16 });
  if (f.q > 1) return y + 0.2;
  f.ink(0x6d6f70, M.steel);
  for (let i = 0; i < Math.round(w / 0.05); i++) f.rod([x - l * 0.54, y + 0.2, z - w / 2 + 0.025 + i * 0.05], [x + l * 0.54, y + 0.2, z - w / 2 + 0.025 + i * 0.05], 0.003, undefined, 4);
  for (const s of [-1, 0, 1]) f.rod([x + s * l * 0.4, y + 0.196, z - w / 2], [x + s * l * 0.4, y + 0.196, z + w / 2], 0.004, undefined, 4);
  return y + 0.205;
} // prettier-ignore
const bags = (f, x, y, z, n, col = 0xe9e6da) => {
  // plastic bags on a nail
  const R = rnd(x * 9 + 2);
  for (let i = 0; i < n; i++) f.hang((_, py) => (y - py) * 3.4, () => f.ink(R.pick([col, 0xd85a5a, 0x9ad0d8]), M.plastic).sheet([x - 0.07 + i * 0.012, y - 0.26, z + i * 0.012], [x + 0.08, y - 0.27, z + i * 0.014], [x + 0.035, y, z], [x - 0.035, y, z], 2, 3, (u, v) => [0, 0, 0.03 * Math.sin(v * 3 + u * 4 + i)])); // prettier-ignore
};
// a leaf, or many: banana leaves laid out as a cloth
const leafmat = (f, x, y, z, l, w, seed = 1) => {
  const R = rnd(seed);
  f.ink(0x3f7a2c, M.leaf);
  for (let i = 0; i < 3; i++)
    f.push()
      .move(x + R.in(-0.05, 0.05), y + i * 0.002, z + (i - 1) * w * 0.28)
      .turn(R.in(-0.1, 0.1))
      .flat(0, 0, 0, l * R.in(0.92, 1.08), w * 0.42)
      .pop();
};
// ---- shelters ----
// lean-to on rough posts: roof of leaf thatch, blue sheet, or rusty corrugated iron
export function shed(f, l, w, h0, h1, roof = 'thatch', post = DARKWOOD) {
  stain(f, 0, 0.35, l * 1.3, w * 1.9, 0x2a2119);
  for (const s of [-1, 1]) tuft(f, (s * l) / 2, -w / 2, 0.22, 16, 0.2);
  f.ink(post, M.wood);
  for (const s of [-1, 1]) {
    f.rod([(s * l) / 2, 0, w / 2], [(s * l) / 2 + 0.02, h1, w / 2], 0.05, 0.042, 7).rod([(s * l) / 2, 0, -w / 2], [(s * l) / 2 - 0.02, h0, -w / 2], 0.05, 0.042, 7);
    f.rod([(s * l) / 2, h0 - 0.05, -w / 2 - 0.3], [(s * l) / 2, h1 + 0.04, w / 2 + 0.45], 0.036, undefined, 6);
  }
  f.rod([-l / 2 - 0.3, h1 + 0.02, w / 2 + 0.05], [l / 2 + 0.3, h1 + 0.03, w / 2 + 0.05], 0.034, undefined, 6).rod([-l / 2 - 0.3, h0 + 0.02, -w / 2], [l / 2 + 0.3, h0 + 0.02, -w / 2], 0.034, undefined, 6);
  const X = l / 2 + 0.35,
    z0 = -w / 2 - 0.35,
    z1 = w / 2 + 0.55,
    s = (h1 - h0) / w,
    y = (z) => h0 + (z + w / 2) * s + 0.07;
  if (roof === 'thatch') {
    // rows of nipa leaf, the upper over the lower, ragged at the lip
    const n = f.q < 1 ? 9 : f.q < 2 ? 5 : 2,
      m = f.q < 1 ? 22 : f.q < 2 ? 10 : 3,
      R = rnd(7);
    f.ink(0x8d7a52, M.bark).quad([-X, y(z0), z0], [X, y(z0), z0], [X, y(z1), z1], [-X, y(z1), z1]);
    for (let i = 0; i < n; i++) {
      const a = z0 + ((z1 - z0) * i) / n,
        b = a + ((z1 - z0) / n) * 1.35;
      for (let k = 0; k < m; k++) {
        const u0 = -X + (2 * X * k) / m,
          u1 = -X + (2 * X * (k + 1)) / m,
          d = R.in(-0.05, 0.06);
        f.ink(R.pick([0x9c8658, 0x84704a, 0x73623f, 0xa8946a]), M.bark);
        f.quad([u0 - 0.02, y(a) + 0.012, a], [u1 + 0.02, y(a) + 0.012, a], [u1 + R.in(-0.02, 0.05), y(b) + 0.045 + d * 0.3, b + d], [u0 - R.in(-0.02, 0.05), y(b) + 0.045 + d * 0.2, b + d]);
        if (i === n - 1 && f.q < 2) f.quad([u0, y(b) + 0.045, b + d], [u1, y(b) + 0.045, b + d], [u1 - 0.03, y(b) - R.in(0.05, 0.16), b + d + 0.05], [u0 + 0.02, y(b) - R.in(0.05, 0.16), b + d + 0.05]);
      }
    }
  } else if (roof === 'iron') {
    const n = Math.round((2 * X) / 0.76);
    for (let i = 0; i < n; i++) {
      const u0 = -X + (2 * X * i) / n,
        u1 = -X + (2 * X * (i + 1)) / n + 0.04,
        N = f.q < 1 ? 14 : f.q < 2 ? 5 : 1,
        lift = (i % 2) * 0.012;
      f.ink([0x8a5a3c, 0xa7a9a6, 0x7d4a30, 0x9aa09e][i % 4], M.steel);
      for (let k = 0; k < N; k++) {
        const p = (t) => 0.014 * Math.cos(t * TAU * 5.5) * (f.q < 2 ? 1 : 0),
          t0 = k / N,
          t1 = (k + 1) / N,
          a = u0 + (u1 - u0) * t0,
          b = u0 + (u1 - u0) * t1;
        f.quad([a, y(z1) + p(t0) + lift, z1], [b, y(z1) + p(t1) + lift, z1], [b, y(z0) + p(t1) + lift, z0], [a, y(z0) + p(t0) + lift, z0]);
      }
    }
  } else awning(f, -X, X, z0, y(z0), z1, y(z1), [roof], { sag: 0.09, wave: 0.035, n: 8, hem: 0.1 });
} // prettier-ignore
// timber counter with a slope towards the road
function rack(f, l, w, h0, h1, z = 0) {
  f.ink(WOOD, M.wood);
  for (const s of [-1, 1]) f.rod([s * l * 0.47, 0, z + w / 2 - 0.04], [s * l * 0.47, h0, z + w / 2 - 0.04], 0.03, undefined, 5).rod([s * l * 0.47, 0, z - w / 2 + 0.04], [s * l * 0.47, h1, z - w / 2 + 0.04], 0.03, undefined, 5);
  const n = f.q < 1 ? Math.round(w / 0.11) : 1;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    f.push().move(0, h1 + (h0 - h1) * t, z - w / 2 + w * t).tilt(Math.atan2(h1 - h0, w)).box(0, -0.02, 0, l, 0.022, (w / n) * 0.9).pop();
  }
  f.box(0, h0 - 0.02, z + w / 2, l, 0.09, 0.02);
  return (zz) => h1 + (h0 - h1) * ((zz - z + w / 2) / w) + 0.004;
} // prettier-ignore
// pile of long things: bananas in hands, corn, bamboo
function bananas(f, x, y, z, s = 1, col = 0xe2bb2a, a = 0) {
  f.push().move(x, y, z).turn(a);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < (f.q ? 4 : 7); i++) {
      const u = (i - 3) * 0.032 * s,
        k = 0.02 + r * 0.035;
      f.ink(i % 5 === 3 ? 0xb9a02a : col, M.fruit).tube([[u * 0.35, 0.085 * s + k, -0.05 * s], [u * 0.75, 0.05 * s + k, 0.0], [u, 0.03 * s + k * 0.8, 0.055 * s], [u * 1.02, 0.045 * s + k * 0.8, 0.1 * s]], [0.008 * s, 0.017 * s, 0.017 * s, 0.006 * s], 5);
    }
  f.ink(0x6d6a2a, M.wood).rod([0, 0.12 * s, -0.055 * s], [0, 0.07 * s, -0.045 * s], 0.014 * s, undefined, 5);
  return f.pop();
} // prettier-ignore
function pineapple(f, x, y, z, s = 1) {
  f.ink(0xb9822a, M.weave).lathe([[0.03 * s, 0], [0.06 * s, 0.02 * s], [0.07 * s, 0.09 * s], [0.055 * s, 0.17 * s], [0.02 * s, 0.19 * s]], 9, x, y, z);
  f.ink(0x5a7a3a, M.leaf);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      c = Math.cos(a) * s,
      d = Math.sin(a) * s,
      h = 0.13 + (i % 3) * 0.03;
    f.tri([x + d * 0.016 + c * 0.012, y + 0.17 * s, z - c * 0.016 + d * 0.012], [x - d * 0.016 + c * 0.012, y + 0.17 * s, z + c * 0.016 + d * 0.012], [x + c * 0.065, y + (0.17 + h) * s, z + d * 0.065]);
  }
  return f;
} // prettier-ignore
// a durian: a heavy ball full of thorns
function durian(f, x, y, z, s = 1, a = 0) {
  const R = 0.105 * s;
  f.push().move(x, y + R * 0.95, z).turn(a).tilt(1.35);
  f.ink(0x6f7a2c, M.fruit).ball(0, 0, 0, R * 0.92, R * 1.2, R * 0.92, 9);
  if (f.q < 1)
    for (let i = 0; i < 64; i++) {
      const t = 1 - ((i + 0.5) / 64) * 2,
        q = Math.sqrt(1 - t * t),
        g = i * 2.39996,
        n = [Math.cos(g) * q, t * 1.28, Math.sin(g) * q],
        w = 0.019 * s,
        u = [-Math.sin(g), 0, Math.cos(g)],
        v = [-Math.cos(g) * t, q, -Math.sin(g) * t],
        b = n.map((c) => c * R * 0.9),
        tip = n.map((c) => c * R * 1.13),
        c = [0, 2.1, 4.2].map((k) => b.map((e, j) => e + (u[j] * Math.cos(k) + v[j] * Math.sin(k)) * w));
      f.ink(i % 3 ? 0x7d8a34 : 0x8f963e, M.fruit);
      for (let k = 0; k < 3; k++) f.tri(c[k], c[(k + 1) % 3], tip);
    }
  f.ink(0x7a5a30, M.bark).rod([0, R * 1.15, 0], [0, R * 1.6, 0], 0.014 * s, undefined, 5);
  return f.pop();
} // prettier-ignore
const coconut = (f, x, y, z, s = 1, cut = false) => {
  // young coconut, trimmed white with a pointed top
  if (cut) f.ink(0xe9e2c8, M.wood).lathe([[0.05 * s, 0], [0.075 * s, 0.03 * s], [0.08 * s, 0.09 * s], [0.03 * s, 0.14 * s], [0, 0.142 * s]], 10, x, y, z);
  else f.ink(0x5f8a34, M.fruit).ball(x, y + 0.1 * s, z, 0.095 * s, 0.105 * s, 0.095 * s, 9);
}; // prettier-ignore
const clear = (f, x, y, z, h, col, s = 1) => {
  // plastic cup with lid and straw
  f.ink(col, M.liquid).lathe([[0.03 * s, 0], [0.042 * s, h]], 9, x, y, z).ink(0xe9f0f2, M.plastic).lathe([[0.045 * s, h], [0.045 * s, h + 0.008], [0.03 * s, h + 0.022], [0, h + 0.024]], 9, x, y, z);
  f.ink(0xd83a3a, M.plastic).rod([x, y + h, z], [x + 0.02, y + h + 0.09, z], 0.004, undefined, 4);
}; // prettier-ignore

// roof of a market pitch, 2.6 m square; its cloth in the colour of the copy. s: how bright its two bulbs are
function tent(f, s) {
  f.ink(0xd8d8d4, M.steel);
  const a = 1.28;
  for (const r of [-1, 1]) for (const t of [-1, 1]) f.box(r * a, 0, t * a, 0.035, 2.15, 0.035).rod([r * a, 1.75, t * a], [r * a * 0.7, 2.13, t * a], 0.01, undefined, 4).box(r * a, 0, t * a, 0.12, 0.01, 0.12);
  for (const t of [-1, 1]) f.box(0, 2.12, t * a, 2 * a, 0.03, 0.025).box(t * a, 2.12, 0, 0.025, 0.03, 2 * a);
  const P = [0, 2.86, 0],
    e = 1.34,
    n = f.q < 1 ? 5 : f.q < 2 ? 3 : 1;
  f.ink(TINT, M.cloth);
  for (let k = 0; k < 4; k++) {
    f.push().turn((k * Math.PI) / 2);
    // each side sinks a little between its poles
    f.sheet([-e, 2.14, e], [e, 2.14, e], [0.001, P[1], 0], [-0.001, P[1], 0], n, n, (u, v) => [0, -0.09 * Math.sin(v * Math.PI) - 0.05 * Math.sin(u * Math.PI) * (1 - v), 0]);
    f.hang((_, py) => (py < 2 ? 0.8 : 0), () => f.sheet([-e, 1.92, e + 0.01], [e, 1.92, e + 0.01], [e, 2.14, e], [-e, 2.14, e], n * 2, 1, (u, v) => [0, -0.05 * Math.sin(u * Math.PI) * v, 0.02 * Math.sin(u * 19) * (1 - v)]));
    f.pop();
  }
  bulbs(f, [-1.2, 2.08, 0.55], [1.2, 2.08, 0.55], 2, 0.05, s);
} // prettier-ignore
export const STALLS = {
  // grilled chicken and pork skewers over charcoal
  cartGrill: (f) => {
    const y = cart(f, 1.5, 0.62, 0.82);
    const g = grill(f, -0.28, y, 0.02, 0.86, 0.42);
    [-0.6, -0.37, -0.14, 0.09].forEach((x, i) => chicken(f, x, g, -0.02, 0.86, [0xa85a1c, 0x9c4c14, 0xb56a22, 0x8f4210][i]));
    tray(f, 0.5, y, 0.05, 0.42, 0.34, 0x7d3a14);
    f.ink(0x3f7a2c, M.leaf).flat(0.5, y + 0.045, 0.05, 0.38, 0.3);
    meatOn(f, 0.5, y + 0.05, 0.02, 7, 0.05, 0x9c4c18, 3);
    basket(f, 0.5, y, -0.22, 0.1, 0.13);
    f.ink(0xf4f2e6, M.grain).ball(0.5, y + 0.12, -0.22, 0.09, 0.04, 0.09, 9);
    for (const [x, c] of [[0.2, 0xa3200f], [0.29, 0x5a2a10]]) jar(f, x, y, -0.24, 0.035, 0.12, c);
    canopy(f, 1.5, 0.62, y, 2.02, 0xc8261c, 0xf4efe0);
    sign(f, 0, 2.12, 0.71, 1.4, 0.26, 2);
    bags(f, -0.72, 1.8, 0.3, 4);
    bulbs(f, [-0.7, 1.98, 0.26], [0.7, 1.98, 0.26], 2, 0.03, 0.9);
    print(f, 0.62, y + 0.12, 0.27, 0.16, 0.06, 2, 'tag', 5);
    f.ink(0x3a3633, M.paint).box(-0.95, 0, 0.1, 0.3, 0.32, 0.3, { r: 0.01 }).ink(0x1a1816, M.earth).box(-0.95, 0.32, 0.1, 0.25, 0.04, 0.25, { top: 0.5 });
  }, // prettier-ignore
  // meatballs and sausages: fried in a wok, kept warm, dipped in sauce
  cartBalls: (f) => {
    const y = cart(f, 1.35, 0.6, 0.84);
    const g = grill(f, 0.32, y, 0.02, 0.6, 0.36);
    skewers(f, 0.2, g, 0.0, 6, 0.05, 'ball', 0xb5672c, 4);
    skewers(f, 0.47, g, 0.0, 4, 0.05, 'ball', 0xa23a1c, 5);
    glassbox(f, -0.38, y, 0, 0.5, 0.42, 0.42);
    for (const h of [0.02, 0.21]) tray(f, -0.38, y + h, 0, 0.44, 0.36, h > 0.1 ? 0xc9853c : 0xb0381c);
    skewers(f, -0.38, y + 0.06, 0.03, 8, 0.05, 'ball', 0xc98a48, 6);
    skewers(f, -0.38, y + 0.25, 0.03, 8, 0.05, 'ball', 0xc0482a, 7);
    for (const [x, c] of [[-0.06, 0xb01c10], [0.02, 0xc97a18]]) pot(f, x, y, 0.2, 0.045, 0.14, c, M.liquid);
    umbrella(f, -0.1, -0.42, 2.3, 1.15, 0xf2b21b, 0xd8301c, { foot: false });
    bags(f, 0.68, 1.12, 0.24, 3);
    bulbs(f, [-0.4, 1.9, -0.3], [0.35, 1.9, -0.3], 1, 0.02, 1.2);
    gas(f, -0.3, -0.48, 0x2f6ea8);
  }, // prettier-ignore
  // noodles: glass case with noodles and hanging meat, a pot with two compartments, bowls
  cartNoodle: (f) => {
    const y = cart(f, 1.7, 0.7, 0.86);
    glassbox(f, 0.42, y, 0.08, 0.76, 0.58, 0.46);
    f.ink(0xc6cbcd, M.steel).box(0.42, y + 0.27, 0.08, 0.72, 0.01, 0.42);
    f.ink(STEEL, M.chrome).rod([0.08, y + 0.52, 0.1], [0.76, y + 0.52, 0.1], 0.006, undefined, 5);
    for (const [x, c] of [[0.17, 0xa32a18], [0.27, 0x8f2414], [0.37, 0xb03a20]]) f.ink(c, M.crisp).lathe([[0.008, -0.23], [0.03, -0.2], [0.034, -0.08], [0.012, -0.02]], 7, x, y + 0.52, 0.1, { ry: 0.6 });
    f.ink(0xc9853c, M.crisp).ball(0.56, y + 0.4, 0.1, 0.055, 0.09, 0.05, 8).rod([0.56, y + 0.47, 0.1], [0.56, y + 0.52, 0.1], 0.012, undefined, 5);
    heap(f, 0.24, y + 0.015, 0.1, 0.32, 0.32, 0.04, [0xf2e6b0, 0xe8d48a, 0xf6f0d8], { rows: 2, mat: M.grain, sy: 0.7 });
    heap(f, 0.6, y + 0.015, 0.1, 0.3, 0.32, 0.03, [0x5f9a3a, 0x7ab04a, 0xe9f0d4], { rows: 2, mat: M.leaf, sy: 0.8 });
    heap(f, 0.6, y + 0.28, 0.12, 0.28, 0.24, 0.022, [0xc9a88a, 0xb58f70], { rows: 2 });
    f.ink(0xc6cbcd, M.chrome).lathe([[0.25, 0], [0.26, 0.02], [0.26, 0.36], [0.275, 0.38], [0.25, 0.385]], 20, -0.42, y - 0.02, 0);
    f.ink(0x8a5a30, M.liquid).lathe([[0.25, 0.33], [0, 0.335]], 14, -0.42, y - 0.02, 0).ink(0xc6cbcd, M.chrome).box(-0.42, y + 0.2, 0, 0.012, 0.17, 0.49);
    for (const a of [0.4, 1.3]) f.ink(0xb9924e, M.wood).rod([-0.42 + 0.1 * Math.cos(a), y + 0.34, 0.1 * Math.sin(a)], [-0.42 + 0.3 * Math.cos(a), y + 0.56, 0.3 * Math.sin(a)], 0.01, undefined, 5);
    for (let i = 0; i < 5; i++) bowl(f, -0.05 + (i > 2 ? 0.01 : 0), y + (i % 5) * 0.026, -0.2, 0.09, [0xf0eee6, 0xe9e2d0][i % 2]);
    [0xb3170f, 0xd9a01c, 0x3b1a10, 0xe9e6da].forEach((c, i) => jar(f, -0.02 + (i % 2) * 0.08, y, 0.12 + (i >> 1) * 0.085, 0.034, 0.08, c));
    canopy(f, 1.7, 0.7, y, 2.05, 0x1f5b8f, 0xf4efe0);
    sign(f, 0, 2.15, 0.79, 1.5, 0.28, 2);
    tube(f, 0.1, 2.02, 0.1, 0.9, 1.3);
    gas(f, -0.55, -0.5);
  }, // prettier-ignore
  // cut fruit on ice behind glass
  cartFruit: (f) => {
    const y = cart(f, 1.3, 0.64, 0.8, { col: 0xd8dcdc });
    glassbox(f, -0.05, y, 0.02, 1.05, 0.4, 0.5);
    f.ink(0xdfeef4, M.ice).box(-0.05, y + 0.01, 0.02, 1.0, 0.06, 0.46);
    const R = rnd(4);
    if (f.q < 2) for (let i = 0; i < 26; i++) f.push().move(-0.05 + R.in(-0.48, 0.48), y + 0.065, R.in(-0.18, 0.22)).turn(R() * 6).tilt(R(), R()).box(0, 0, 0, 0.045, 0.035, 0.045).pop();
    // melon in wedges, pineapple, papaya, green mango
    for (let i = 0; i < 6; i++) f.push().move(-0.45 + i * 0.05, y + 0.08, 0.08).turn(1.57).tilt(0, 0.15).ink(0xd8243a, M.fruit).plate([[-0.08, 0], [0.08, 0], [0.055, 0.075], [0, 0.1], [-0.055, 0.075]], 0, 0.026).ink(0x2f7a3a, M.fruit).box(0, -0.012, 0, 0.17, 0.014, 0.027).pop();
    for (let i = 0; i < 5; i++) f.ink(0xf4cf3a, M.fruit).push().move(-0.12 + i * 0.052, y + 0.08, 0.06).tilt(0.2).box(0, 0, 0, 0.04, 0.09, 0.16, { r: 0.012 }).pop();
    for (let i = 0; i < 4; i++) f.ink(0xf08a3a, M.fruit).push().move(0.16 + i * 0.05, y + 0.08, 0.06).tilt(0.2).box(0, 0, 0, 0.038, 0.06, 0.2, { r: 0.012 }).pop();
    heap(f, 0.38, y + 0.08, 0.06, 0.18, 0.26, 0.036, [0x8ab84a, 0x9ac45a], { rows: 2, sx: 1.2 });
    f.ink(0xe9e2c8, M.wood).box(-0.05, y + 0.41, -0.05, 0.4, 0.03, 0.26);
    f.ink(0xc6cbcd, M.chrome).box(0.02, y + 0.443, -0.03, 0.2, 0.004, 0.05).ink(0x3a2a1c, M.wood).box(-0.13, y + 0.44, -0.03, 0.11, 0.02, 0.03);
    pineapple(f, 0.32, y + 0.42, 0.02).ink(0x2f7a3a, M.fruit).ball(-0.38, y + 0.52, -0.02, 0.12, 0.11, 0.11, 10);
    print(f, -0.05, y + 0.46, 0.29, 0.3, 0.09, 2, 'tag', 0);
    umbrella(f, 0.45, -0.38, 2.25, 1.1, 0x2f9a4a, 0xf4efe0, { foot: false });
    bags(f, 0.66, 1.05, 0.2, 4, 0xf4f4f0);
  }, // prettier-ignore
  // iced tea and coffee
  cartDrinks: (f) => {
    const y = cart(f, 1.45, 0.62, 0.86);
    f.ink(0xc6cbcd, M.chrome).lathe([[0.15, 0], [0.16, 0.02], [0.16, 0.3], [0.09, 0.34], [0.09, 0.4], [0, 0.41]], 16, -0.5, y, -0.02);
    [0xd8741c, 0x2a140a, 0xc0243a, 0x7ab03a, 0xe9c04a].forEach((c, i) => {
      const x = -0.22 + i * 0.155;
      f.ink(c, M.liquid).lathe([[0.058, 0], [0.062, 0.02], [0.062, 0.2], [0.04, 0.24]], 12, x, y, 0.16).ink(0xd83a3a, M.plastic).lathe([[0.045, 0.235], [0.045, 0.262], [0, 0.264]], 9, x, y, 0.16);
    });
    for (let i = 0; i < 8; i++) f.ink(i % 3 === 1 ? 0xd8a01c : 0x3a6fb5, M.card).lathe([[0.037, 0], [0.037, 0.085], [0, 0.086]], 9, -0.25 + (i % 4) * 0.08, y + (i >> 2) * 0.087, -0.17);
    clear(f, 0.62, y, 0.2, 0.13, 0xd8741c);
    clear(f, 0.53, y, 0.22, 0.13, 0x3a1c0e);
    for (let i = 0; i < 7; i++) f.ink(0xe9f0f2, M.plastic).lathe([[0.03, 0], [0.042, 0.11], [0.038, 0.11]], 8, 0.28 + (i % 2) * 0.09, y + i * 0.016, -0.17);
    pot(f, 0.55, y, -0.12, 0.1, 0.16, 0xd8741c, M.liquid);
    canopy(f, 1.45, 0.62, y, 2.0, 0xe8741c, 0xf4efe0);
    sign(f, 0, 2.1, 0.71, 1.3, 0.26, 2);
    print(f, -0.6, y + 0.5, 0.3, 0.24, 0.36, 2, 'menu', 2);
    bulbs(f, [-0.5, 1.96, 0.2], [0.6, 1.96, 0.2], 2, 0.03, 0.9);
    icebox(f, 0.95, 0.0, 0xc8321e, false, 0.5, 0.4, 0.4);
  }, // prettier-ignore
  // roti: a wide hot plate, bananas, tins of milk
  cartRoti: (f) => {
    const y = cart(f, 1.25, 0.64, 0.84);
    f.ink(0x23211f, M.steel).lathe([[0.27, 0], [0.31, 0.03], [0.3, 0.035], [0, 0.02]], 22, 0.24, y + 0.06, 0.02).ink(0x3a3633, M.paint).lathe([[0.24, 0], [0.26, 0.06]], 16, 0.24, y, 0.02);
    f.ink(0xe0a850, M.crisp).push().move(0.2, y + 0.09, 0.04).turn(0.3).box(0, 0, 0, 0.2, 0.012, 0.2, { r: 0.005 }).pop().ink(0xf0dca8, M.crisp).ball(0.4, y + 0.1, -0.06, 0.05, 0.02, 0.05, 8);
    bananas(f, -0.3, y, 0.1, 1, 0xe2bb2a, 0.4);
    bananas(f, -0.46, y, 0.02, 1, 0xd8b52a, -0.3);
    heap(f, -0.36, y, -0.18, 0.28, 0.16, 0.028, [0xd8a070, 0xe0b088], { rows: 2, sy: 1.1 });
    for (let i = 0; i < 5; i++) f.ink(i % 2 ? 0x3a6fb5 : 0xf0eee6, M.card).lathe([[0.037, 0], [0.037, 0.085], [0, 0.086]], 9, -0.08 + (i % 2) * 0.08, y + (i >> 1) * 0.087 * (i < 4 ? 1 : 1), -0.2 + (i > 3 ? 0.08 : 0));
    f.ink(0xf4e8c8, M.crisp);
    for (let i = 0; i < 6; i++) f.ball(-0.12 + (i % 3) * 0.065, y + 0.025, 0.12 + (i > 2 ? 0.07 : 0), 0.028, 0.024, 0.028, 7);
    canopy(f, 1.25, 0.64, y, 2.0, 0xe9437a, 0xfff4d0);
    sign(f, 0, 2.1, 0.73, 1.15, 0.24, 2);
    print(f, 0.52, y + 0.28, 0.31, 0.2, 0.3, 2, 'menu', 12);
    tube(f, 0, 1.97, 0.1, 0.6, 1.2);
    gas(f, 0.3, -0.5, 0xd8741c);
  }, // prettier-ignore
  // coconut puddings in an iron pan with round holes; sweets in banana leaf
  cartSweets: (f) => {
    const y = cart(f, 1.3, 0.64, 0.82, { col: 0x9a6b3c, mat: M.wood });
    f.ink(0x3a3633, M.earth).lathe([[0.2, 0], [0.24, 0.12]], 16, -0.32, y, 0.02).ink(0x2a2826, M.steel).lathe([[0.25, 0.12], [0.27, 0.15], [0.26, 0.155], [0, 0.15]], 20, -0.32, y, 0.02);
    f.ink(0xf4ecd4, M.crisp);
    for (let i = 0; i < 19; i++) {
      const r = i ? (i < 7 ? 0.1 : 0.195) : 0,
        a = i < 7 ? i * 1.047 : i * 0.5236;
      f.lathe([[0.034, 0], [0.026, 0.014], [0, 0.017]], 8, -0.32 + Math.cos(a) * r, y + 0.154, 0.02 + Math.sin(a) * r);
    }
    leafmat(f, 0.26, y + 0.004, 0.02, 0.62, 0.52, 5);
    const c = [0x4f9a5a, 0xd8729a, 0xe9c04a, 0x7a5ab0, 0xf0eee6];
    for (let i = 0; i < 20; i++) f.ink(c[(i >> 2) % 5], M.fruit).box(0.0 + (i % 5) * 0.115, y + 0.01, -0.16 + (i / 5 | 0) * 0.115, 0.085, 0.042, 0.075, { r: 0.008 });
    canopy(f, 1.3, 0.64, y, 2.0, 0x6b2f86, 0xffe9a8);
    sign(f, 0, 2.1, 0.73, 1.2, 0.24, 2);
    bulbs(f, [-0.5, 1.96, 0.2], [0.5, 1.96, 0.2], 2, 0.03, 0.8);
  }, // prettier-ignore
  // fried bananas and dough in a big wok
  cartFried: (f) => {
    const y = cart(f, 1.4, 0.64, 0.78);
    f.ink(0x2a2826, M.steel).lathe([[0.1, 0.02], [0.24, 0.08], [0.33, 0.19], [0.34, 0.19], [0.24, 0.1]], 20, -0.34, y, 0.02).ink(0xb9822a, M.liquid).lathe([[0.27, 0.13], [0, 0.132]], 14, -0.34, y, 0.02);
    const R = rnd(8);
    f.ink(0xd89a3c, M.crisp);
    for (let i = 0; i < 9; i++) f.push().move(-0.34 + R.in(-0.17, 0.17), y + 0.14, 0.02 + R.in(-0.17, 0.17)).turn(R() * 6).ball(0, 0, 0, 0.05, 0.016, 0.02, 7).pop();
    tray(f, 0.32, y, 0.02, 0.62, 0.48, 0xc98a34);
    for (let i = 0; i < 34; i++) f.ink(R.pick([0xd89a3c, 0xc9822a, 0xe0ac50]), M.crisp).push().move(0.32 + R.in(-0.26, 0.26), y + 0.05 + R() * 0.07, 0.02 + R.in(-0.18, 0.18)).turn(R() * 6).tilt(R.in(-0.3, 0.3)).ball(0, 0, 0, 0.058, 0.018, 0.022, 7).pop();
    umbrella(f, 0.1, -0.44, 2.3, 1.2, 0xf4efe0, 0xe8741c, { foot: false });
    print(f, 0.32, y + 0.2, 0.3, 0.3, 0.1, 2, 'tag', 0);
    gas(f, -0.3, -0.5, 0x3f8a46);
    bags(f, 0.7, 1.05, 0.2, 4, 0xc9b08a);
  }, // prettier-ignore
  // rice porridge: the big pot at a simmer, eggs, ginger and spring onions, bowls
  cartPorridge: (f) => {
    const y = cart(f, 1.6, 0.68, 0.84);
    f.ink(0xb4babc, M.sheen).lathe([[0.25, 0], [0.265, 0.02], [0.265, 0.4], [0.285, 0.42], [0.26, 0.425]], 22, -0.4, y - 0.02, 0).ink(0xf3ecdc, M.liquid).lathe([[0.26, 0.37], [0, 0.375]], 16, -0.4, y - 0.02, 0);
    f.ink(STEEL, M.chrome).rod([-0.34, y + 0.32, 0.06], [-0.16, y + 0.72, 0.16], 0.008, undefined, 5).ball(-0.35, y + 0.36, 0.05, 0.05, 0.025, 0.05, 8);
    heap(f, 0.2, y + 0.02, -0.14, 0.34, 0.24, 0.029, [0xd8a070, 0xe0b088, 0xcf9260], { rows: 2, sy: 1.15 });
    basket(f, 0.56, y, -0.16, 0.15, 0.09);
    heap(f, 0.56, y + 0.05, -0.16, 0.18, 0.18, 0.029, [0xf2ead8, 0xe9e0cc], { rows: 1, sy: 1.1 });
    [[0.08, 0x7ab04a], [0.24, 0xe9d08a], [0.4, 0xc98a4a], [0.56, 0xb58f70]].forEach(([x, c]) => {
      pot(f, x, y, 0.16, 0.066, 0.06);
      heap(f, x, y + 0.035, 0.16, 0.09, 0.09, 0.012, [c, c], { rows: 1, mat: M.grain, sy: 0.7 });
    });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) bowl(f, -0.02 + k * 0.01, y + i * 0.024, -0.2 + k * 0.2, 0.082, i % 2 ? 0xe9e2d0 : 0x9ab8c8);
    [0xe9e6da, 0x3b1a10, 0xb3170f].forEach((c, i) => jar(f, 0.72, y, -0.02 + i * 0.09, 0.03, 0.09, c));
    canopy(f, 1.6, 0.68, y, 2.05, 0xa3201a, 0xf6ecd4);
    sign(f, 0, 2.15, 0.77, 1.45, 0.28, 2);
    tube(f, 0.1, 2.02, 0.1, 0.9, 1.3);
    gas(f, -0.5, -0.52, 0xd8741c);
    f.ink(0x3a6fb5, M.plastic).lathe([[0.2, 0], [0.26, 0.24], [0.27, 0.25], [0.24, 0.25], [0.19, 0.04]], 14, 0.45, 0, -0.62);
  }, // prettier-ignore
  // dough fried in pairs, golden, heaped behind glass; soy milk in its pot, and by the bag
  cartDough: (f) => {
    const y = cart(f, 1.55, 0.66, 0.8, { col: 0xd8dcdc });
    f.ink(0x2a2826, M.steel).lathe([[0.1, 0.02], [0.26, 0.08], [0.34, 0.2], [0.35, 0.2], [0.26, 0.1]], 20, -0.38, y, 0.02).ink(0xc08a2a, M.liquid).lathe([[0.29, 0.14], [0, 0.142]], 14, -0.38, y, 0.02);
    const R = rnd(17),
      pair = (x, h, z, a, c) => {
        f.push().move(x, h, z).turn(a).ink(c, M.crisp);
        for (const s of [-1, 1]) f.tube([[-0.075, 0, s * 0.024], [-0.03, 0.004, s * 0.013], [0.03, 0.004, s * 0.013], [0.075, 0, s * 0.024]], 0.0165, f.q ? 5 : 7);
        f.pop();
      };
    for (let i = 0; i < 6; i++) pair(-0.38 + R.in(-0.18, 0.18), y + 0.15, 0.02 + R.in(-0.16, 0.16), R() * 6, 0xe0ac50);
    tray(f, 0.13, y, 0.03, 0.44, 0.44, 0xc98a34);
    for (let i = 0; i < (f.q > 1 ? 8 : 24); i++) pair(0.13 + R.in(-0.13, 0.13), y + 0.055 + (i / 24) * 0.13, 0.03 + R.in(-0.12, 0.12), R() * 6, R.pick([0xd89a3c, 0xc9822a, 0xe0ac50]));
    f.ink(0xb4babc, M.sheen).lathe([[0.17, 0], [0.18, 0.02], [0.18, 0.3], [0.195, 0.31], [0.175, 0.315]], 18, 0.56, y, -0.04).ink(0xf6f0de, M.liquid).lathe([[0.176, 0.27], [0, 0.274]], 12, 0.56, y, -0.04);
    f.ink(STEEL, M.chrome).rod([0.6, y + 0.22, 0], [0.68, y + 0.52, 0.06], 0.007, undefined, 5);
    // little bags of it, tied, on a tray
    for (let i = 0; i < 7; i++) f.ink([0xfaf8f0, 0xfaf8f0, 0xd8e4a8][i % 3], M.plastic).lathe([[0.02, 0], [0.032, 0.02], [0.03, 0.065], [0.009, 0.092]], 7, -0.02 + i * 0.066, y, 0.285).ink(0xe8f0f2, M.plastic).lathe([[0.009, 0.097], [0.024, 0.13]], 6, -0.02 + i * 0.066, y, 0.285).ink(0xe0402a, M.plastic).lathe([[0.011, 0.09], [0.011, 0.099]], 6, -0.02 + i * 0.066, y, 0.285);
    f.ink(0x9a9d9f, M.steel).rod([-0.62, y + 0.24, -0.2], [-0.12, y + 0.24, -0.2], 0.005, undefined, 4).rod([-0.56, y + 0.25, -0.2], [-0.3, y + 0.17, 0.06], 0.006, undefined, 4);
    umbrella(f, 0.12, -0.46, 2.3, 1.25, 0xd8362a, 0xf6ecd4, { foot: false });
    print(f, 0.13, y + 0.27, 0.27, 0.3, 0.1, 2, 'tag', 0);
    gas(f, -0.32, -0.52, 0x3f8a46);
    bags(f, 0.76, 1.08, 0.2, 5, 0xf4f4f0);
  }, // prettier-ignore
  // coffee as of old: a brass boiler, cloth filters on their rings, tins of milk, glasses, soft eggs
  cartCoffee: (f) => {
    const y = cart(f, 1.45, 0.64, 0.84, { col: 0x8a5a34, mat: M.wood });
    f.ink(0xb98a3a, M.sheen).lathe([[0.2, 0], [0.21, 0.02], [0.21, 0.38], [0.17, 0.44], [0, 0.45]], 22, -0.38, y, -0.02).box(-0.38, y + 0.24, 0.19, 0.012, 0.03, 0.05);
    for (const [x, z] of [[-0.45, -0.07], [-0.31, 0.03]]) f.ink(0x3a2a1c, M.dark).lathe([[0.055, 0.451], [0, 0.452]], 10, x, y, z).ink(0xc6cbcd, M.chrome).lathe([[0.05, 0.45], [0.05, 0.6], [0.056, 0.6]], 10, x, y, z);
    // the filters: a bag of cloth, brown with years, on a ring with a handle
    for (const [x, z, h] of [[-0.02, -0.12, 0.36], [0.14, -0.14, 0.4]]) {
      f.ink(0x6a4326, M.cloth).lathe([[0, -0.17], [0.026, -0.13], [0.05, 0]], 10, x, y + h, z).ink(STEEL, M.chrome).lathe([[0.05, -0.004], [0.055, 0], [0.05, 0.004]], 12, x, y + h, z).rod([x, y + h, z + 0.05], [x + 0.03, y + h + 0.01, z + 0.2], 0.005, undefined, 4);
      f.ink(0xc6cbcd, M.chrome).lathe([[0.05, 0], [0.055, 0.02], [0.05, 0.15], [0.056, 0.155]], 12, x, y, z).ink(0x24120a, M.liquid).lathe([[0.049, 0.12], [0, 0.121]], 9, x, y, z);
    }
    for (let i = 0; i < 6; i++) f.ink(i % 2 ? 0x3a6fb5 : 0xd8a01c, M.card).lathe([[0.037, 0], [0.037, 0.085], [0, 0.086]], 9, 0.32 + (i % 3) * 0.08, y + ((i / 3) | 0) * 0.087, -0.2);
    // coffee over sweet milk
    for (let i = 0; i < 4; i++) f.ink(0xf0dfc0, M.liquid).lathe([[0.026, 0], [0.028, 0.025]], 9, 0.0 + i * 0.085, y, 0.19).ink(0x3a1c0e, M.liquid).lathe([[0.028, 0.025], [0.033, 0.085], [0, 0.086]], 9, 0.0 + i * 0.085, y, 0.19);
    for (let i = 0; i < 2; i++) f.ink(0xf4ead0, M.liquid).lathe([[0.03, 0], [0.038, 0.06], [0, 0.061]], 9, 0.42 + i * 0.1, y, 0.18).ink(0xf0a020, M.fruit).ball(0.42 + i * 0.1, y + 0.06, 0.18, 0.018, 0.008, 0.018, 7);
    f.ink(0x7a3a1a, M.earth).lathe([[0.03, 0], [0.062, 0.03], [0.062, 0.08], [0.03, 0.105], [0, 0.11]], 12, 0.6, y, -0.02).tube([[0.655, y + 0.05, -0.02], [0.7, y + 0.07, -0.02], [0.715, y + 0.1, -0.02]], 0.009, 5);
    canopy(f, 1.45, 0.64, y, 2.02, 0x5a3420, 0xf0e2c0);
    sign(f, 0, 2.12, 0.73, 1.3, 0.26, 2);
    print(f, 0.52, y + 0.4, 0.3, 0.22, 0.32, 2, 'menu', 2);
    bulbs(f, [-0.5, 1.98, 0.2], [0.6, 1.98, 0.2], 2, 0.03, 0.9);
    gas(f, -0.4, -0.5);
    stool(f, 0.35, 0.95, 0xc8321e);
    stool(f, -0.75, 0.98, 0x3a6fb5);
  }, // prettier-ignore
  // dried squid pegged on lines, a small grill, the press
  cartSquid: (f) => {
    const y = cart(f, 1.0, 0.56, 0.84);
    grill(f, 0.24, y, 0.04, 0.38, 0.3);
    f.ink(0x55595b, M.steel).rod([-0.42, y, -0.2], [-0.42, y + 1.0, -0.2], 0.012, undefined, 5).rod([0.42, y, -0.2], [0.42, y + 1.0, -0.2], 0.012, undefined, 5);
    for (let r = 0; r < 4; r++) {
      f.ink(0x55595b, M.steel).rod([-0.42, y + 0.32 + r * 0.22, -0.2], [0.42, y + 0.32 + r * 0.22, -0.2], 0.004, undefined, 4);
      for (let i = 0; i < 7; i++) {
        const x = -0.36 + i * 0.12,
          t = y + 0.31 + r * 0.22;
        f.ink([0xd89a6a, 0xc9855a, 0xe0ac80][(i + r) % 3], M.card).plate([[x - 0.012, t], [x - 0.045, t - 0.05], [x - 0.036, t - 0.13], [x + 0.036, t - 0.13], [x + 0.045, t - 0.05], [x + 0.012, t]].reverse(), -0.195, 0.004);
        for (const u of [-0.02, 0, 0.02]) f.tri([x + u - 0.006, t - 0.13, -0.195], [x + u + 0.006, t - 0.13, -0.195], [x + u * 1.6, t - 0.19, -0.19]);
      }
    }
    f.ink(0x3a4042, M.paint).box(-0.25, y, 0.06, 0.2, 0.16, 0.14).ink(0xc6cbcd, M.chrome).rod([-0.36, y + 0.12, 0.14], [-0.14, y + 0.12, 0.14], 0.025, undefined, 8);
    bulbs(f, [-0.42, y + 1.02, -0.18], [0.42, y + 1.02, -0.18], 2, 0.02, 0.8);
    umbrella(f, 0, -0.42, 2.25, 0.95, 0x1a5c9c, 0xf4efe0, { foot: false });
  }, // prettier-ignore
  // fried insects under a lamp
  cartInsects: (f) => {
    const y = cart(f, 1.2, 0.62, 0.82, { col: 0x2f6ea8, mat: M.paint });
    const c = [0x5a3418, 0x8a5a24, 0xc9a45a, 0x3a2414, 0x9c6a30, 0xb58a44];
    for (let i = 0; i < 6; i++) {
      const x = -0.38 + (i % 3) * 0.38,
        z = i < 3 ? 0.13 : -0.13;
      tray(f, x, y, z, 0.34, 0.23, c[i]);
      const R = rnd(i + 2);
      f.ink(c[i], M.crisp);
      if (f.q === 0) for (let k = 0; k < 30; k++) f.push().move(x + R.in(-0.13, 0.13), y + 0.048 + R() * 0.02, z + R.in(-0.08, 0.08)).turn(R() * 6).hull([[-0.022, 0, 0.003, 0.003], [0, 0.002, 0.007, 0.006], [0.02, 0, 0.003, 0.003]], 4).pop();
    }
    canopy(f, 1.2, 0.62, y, 1.95, 0x17191b, 0xffcf3a);
    sign(f, 0, 2.05, 0.71, 1.1, 0.22, 2);
    tube(f, 0, 1.92, 0.05, 0.8, 1.6);
    print(f, 0.45, y + 0.16, 0.3, 0.16, 0.06, 2, 'tag', 0);
  }, // prettier-ignore
  // papaya salad: the mortar in the middle of a table full of bowls, a glass case, chickens over the coals beside it
  somtam: (f) => {
    shed(f, 2.9, 1.7, 2.45, 2.2, 'thatch');
    table(f, 0.25, 0.25, 1.9, 0.75, 0.78, false, 0xc9b48a);
    leafmat(f, 0.25, 0.785, 0.25, 1.8, 0.68, 2);
    const y = 0.79;
    // clay mortar and its wooden pestle
    f.ink(0x8a5a3a, M.earth).lathe([[0.09, 0], [0.1, 0.03], [0.07, 0.06], [0.14, 0.24], [0.15, 0.25], [0.125, 0.25], [0.07, 0.1]], 18, 0.2, y, 0.1).ink(0xb9924e, M.wood).rod([0.22, y + 0.12, 0.1], [0.36, y + 0.5, 0.0], 0.028, 0.02, 8);
    f.ink(0xc9d8a0, M.grain).ball(0.2, y + 0.2, 0.1, 0.11, 0.045, 0.11, 9);
    heap(f, -0.42, y, 0.2, 0.36, 0.42, 0.07, [0x5f8a34, 0x6f9a3e, 0x4f7a2c], { rows: 2, sx: 1.6 });
    heap(f, 0.62, y, 0.38, 0.28, 0.26, 0.026, [0xc8301c, 0xd8481c, 0xb8240f], { rows: 3 });
    heap(f, 0.94, y, 0.38, 0.24, 0.26, 0.022, [0x5f9a3a, 0x7ab04a], { rows: 3 });
    [0xb3170f, 0xe0b070, 0x6a4a2a, 0xc9d0a0, 0x8a2a14].forEach((c, i) => bowl(f, 0.55 + i * 0.13, y, 0.05 - (i % 2) * 0.03, 0.062, 0xe9e6da, c));
    for (let i = 0; i < 4; i++) bottle(f, 0.98 + (i % 2) * 0.09, y, -0.0 + (i >> 1) * 0.09, 0.032, 0.27, [0x4a2410, 0x6a3a14][i % 2], 0xd83a1c, 0xe9c04a);
    f.ink(0xe9e2c8, M.wood).lathe([[0.16, 0], [0.16, 0.06], [0, 0.062]], 16, -0.1, y, 0.42).ink(0xc6cbcd, M.chrome).box(-0.1, y + 0.064, 0.42, 0.16, 0.004, 0.06);
    // the grill at the side
    const g = grill(f, -1.05, 0.5, 0.45, 0.62, 0.5, 1);
    chicken(f, -1.2, g, 0.42, 0.9);
    chicken(f, -0.95, g, 0.42, 0.9, 0x96480f);
    meatOn(f, -1.05, g, 0.6, 5, 0.06, 0x9c4c18, 8);
    // sticky rice: steamer on its pot
    f.ink(0x9aa0a2, M.steel).lathe([[0.11, 0], [0.14, 0.05], [0.1, 0.2], [0.13, 0.27]], 14, -1.1, 0.42, -0.4).ink(0xb58a4a, M.weave).lathe([[0.05, 0.24], [0.17, 0.52], [0.16, 0.52]], 14, -1.1, 0.42, -0.4).ink(0x3a3633, M.earth).lathe([[0.16, 0], [0.18, 0.42]], 12, -1.1, 0, -0.4);
    sign(f, 0, 2.0, 1.49, 1.9, 0.42, 2);
    print(f, 1.42, 1.3, 0.93, 0.42, 0.62, 2, 'menu', 0);
    icebox(f, 0.9, -0.45, 0x1f5aa8);
    bulbs(f, [-1.3, 2.1, 0.4], [1.3, 2.1, 0.4], 3, 0.08, 1.1);
    bags(f, 1.35, 1.5, 0.75, 3);
  }, // prettier-ignore
  // fruit in season on a slope of boards, right by the highway
  fruitStand: (f) => {
    shed(f, 3.6, 1.8, 2.5, 2.25, 0x2f6ea8);
    const y = rack(f, 3.4, 1.0, 0.62, 1.0, 0.3);
    const lots = [
      [[0x6a1f3a, 0x5a1a30, 0x7a2a44], 0.036], // mangosteen
      [[0xc8301c, 0xd8481c, 0xb01c14], 0.034], // rambutan
      [[0xf08a1c, 0xe87a14, 0xf59a2c], 0.042], // oranges
      [[0xc9b04a, 0xd8bf5a, 0xb99c3c], 0.03], // longkong
      [[0x7ab04a, 0x8abf55, 0x6a9a3e], 0.05], // guava
      [[0xe2b02a, 0xeabf3a, 0xd8a01c], 0.05], // mango
      [[0xd86a7a, 0xe07a86, 0xc95a6a], 0.05], // rose apple
      [[0x4a2a5a, 0x3a1f4a, 0x5a3468], 0.02], // grapes
    ];
    for (let i = 0; i < 8; i++) {
      const x = -1.35 + (i % 4) * 0.9,
        z = i < 4 ? 0.02 : 0.55,
        [c, r] = lots[i];
      basket(f, x, y(z) - 0.05, z, 0.27, 0.17);
      f.push().move(x, y(z) + 0.05, z).tilt(0.18);
      heap(f, 0, 0, 0, 0.42, 0.42, r, c, { rows: r < 0.035 ? 4 : 3, seed: i + 1, sx: i === 5 ? 1.5 : 1 });
      f.pop();
      print(f, x + 0.05, y(z) + 0.22, z + 0.24, 0.24, 0.09, 2, 'tag', [1, 2, 3, 4, 6, 3, 7, 1][i]);
      if (f.q < 2) f.ink(0xe9e2c8, M.wood).rod([x + 0.05, y(z), z + 0.2], [x + 0.05, y(z) + 0.2, z + 0.235], 0.004, undefined, 3);
    }
    // bananas on strings, coconuts and melons on the ground
    f.ink(BAMBOO, M.wood).rod([-1.8, 2.05, 0.9], [1.8, 2.05, 0.9], 0.022, undefined, 6);
    for (let i = 0; i < 6; i++) {
      const x = -1.5 + i * 0.6;
      f.ink(0xd83a3a, M.plastic).rod([x, 2.05, 0.9], [x, 1.86, 0.9], 0.003, undefined, 3);
      f.push().move(x, 1.68, 0.88).turn(i * 1.3).tilt(-1.1);
      bananas(f, 0, 0, 0, 1.15, i % 3 ? 0xe2bb2a : 0x8aa83a);
      f.pop();
    }
    for (let i = 0; i < 5; i++) f.ink(i % 2 ? 0x2f7a3a : 0x3f8a42, M.fruit).ball(-1.4 + i * 0.27, 0.12, 1.12 + (i % 2) * 0.1, 0.14, 0.12, 0.12, 11);
    for (let i = 0; i < 6; i++) pineapple(f, 0.3 + (i % 3) * 0.2, 0, 1.05 + (i > 2 ? 0.2 : 0), 1.1);
    crate(f, 1.35, 0, 1.12, 0x2f8f5c, 0.2);
    heap(f, 1.35, 0.06, 1.12, 0.42, 0.26, 0.042, [0xf08a1c, 0xe87a14], { rows: 3 });
    sign(f, 0, 2.05, 1.55, 2.2, 0.5, 2);
    print(f, -1.72, 1.35, 1.0, 0.4, 0.6, 2, 'menu', 8);
    f.ink(0xe9e6da, M.plastic).box(0.9, 0.98, -0.32, 0.26, 0.1, 0.22, { r: 0.01 }).ink(0xc6cbcd, M.chrome).lathe([[0.12, 0.12], [0.13, 0.14], [0, 0.13]], 14, 0.9, 0.98, -0.32);
    bulbs(f, [-1.6, 2.1, 0.5], [1.6, 2.1, 0.5], 4, 0.06, 1);
  }, // prettier-ignore
  // durian: a heap on the bed, scales, gloves, opened ones in trays
  durianStand: (f) => {
    shed(f, 3.0, 1.7, 2.5, 2.25, 0x2f8f5c);
    f.ink(WOOD, M.wood).box(-0.35, 0.36, 0.35, 2.0, 0.05, 1.1);
    for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(-0.35 + s * 0.9, 0, 0.35 + t * 0.45, 0.07, 0.36, 0.07);
    const R = rnd(11);
    for (let k = 0; k < 3; k++) {
      const nx = 7 - k,
        nz = 4 - k;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (k < 2 && i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
        if (f.q > 1 && (i + j) % 2) continue;
        durian(f, -0.35 + (i - (nx - 1) / 2) * 0.27, 0.41 + k * 0.19, 0.35 + (j - (nz - 1) / 2) * 0.27, R.in(0.95, 1.25), R() * 6);
      }
    }
    f.ink(0x55602a, M.dark).box(-0.35, 0.41, 0.35, 1.5, 0.36, 0.75, { top: 0.6 });
    table(f, 1.1, 0.35, 0.75, 0.6, 0.74, false);
    for (let i = 0; i < 4; i++) {
      const x = 0.93 + (i % 2) * 0.32,
        z = 0.22 + (i >> 1) * 0.26;
      f.ink(0xf4f4f0, M.card).box(x, 0.74, z, 0.26, 0.02, 0.18, { topZ: 1.08 });
      for (let k = 0; k < 3; k++) f.ink(0xf2cf5a, M.fruit).ball(x - 0.07 + k * 0.07, 0.785, z, 0.036, 0.03, 0.07, 8);
    }
    sign(f, 0, 2.06, 1.5, 2.0, 0.46, 2);
    print(f, -1.42, 1.2, 0.92, 0.36, 0.14, 2, 'tag', 2);
    bulbs(f, [-1.3, 2.12, 0.5], [1.3, 2.12, 0.5], 3, 0.06, 1.2);
    stool(f, 0.9, -0.5, 0x3a6fb5);
  }, // prettier-ignore
  coconutStand: (f) => {
    umbrella(f, -0.55, -0.25, 2.45, 1.5, 0x2f9a4a, 0xf2d21c);
    table(f, 0.1, 0.1, 1.2, 0.6, 0.76, false, 0xe9e6da);
    const R = rnd(5);
    for (let i = 0; i < 7; i++) coconut(f, -0.35 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0), 0.765, 0.18 - (i > 3 ? 0.2 : 0), 1, true);
    f.ink(0xe9e2c8, M.wood).lathe([[0.15, 0], [0.15, 0.09], [0, 0.092]], 14, 0.52, 0.765, 0.02);
    f.ink(0xc6cbcd, M.chrome).push().move(0.5, 0.86, 0.02).turn(0.5).box(0.08, 0, 0, 0.26, 0.006, 0.08).pop().ink(0x3a2a1c, M.wood).push().move(0.5, 0.86, 0.02).turn(0.5).box(-0.12, 0, 0, 0.14, 0.022, 0.028).pop();
    for (let i = 0; i < 17; i++) coconut(f, 0.95 + ((i * 0.19) % 0.62) - 0.1, i > 11 ? 0.15 : 0, -0.1 + ((i * 0.31) % 0.75), R.in(0.95, 1.1));
    icebox(f, -0.35, -0.5, 0xf0eee6, true, 0.8, 0.5, 0.5);
    for (let i = 0; i < 3; i++) coconut(f, -0.55 + i * 0.2, 0.5, -0.5, 1, true);
    sign(f, 0.1, 0.52, 0.42, 1.15, 0.4, 2);
  }, // prettier-ignore
  // rice and curry: a row of steel trays under a tin roof
  curryStand: (f) => {
    shed(f, 3.2, 1.9, 2.55, 2.3, 'iron');
    table(f, 0, 0.35, 2.6, 0.75, 0.8, false);
    const c = [0xb8481c, 0x6f8a3a, 0xd8962a, 0x8a3a14, 0xc9621c, 0x4f7a34, 0xa82a14, 0xe0b24a, 0x7a4a24, 0xb87a34];
    for (let i = 0; i < 10; i++) {
      const x = -1.08 + (i % 5) * 0.54,
        z = i < 5 ? 0.2 : 0.52;
      tray(f, x, 0.8, z, 0.48, 0.28, c[i], i % 3 ? M.crisp : M.liquid);
      const R = rnd(i + 3);
      for (let k = 0; k < 13; k++) f.ink(R.pick([c[i], 0xb0301c, 0x4f8a34, 0xd8a45a, c[(i + 3) % 10]]), M.crisp).push().move(x + R.in(-0.2, 0.2), 0.845, z + R.in(-0.1, 0.1)).turn(R() * 6).ball(0, 0, 0, R.in(0.02, 0.045), 0.014, 0.02, 6).pop();
      f.ink(0xc6cbcd, M.chrome).rod([x + 0.12, 0.86, z], [x + 0.26, 0.98, z + 0.1], 0.007, undefined, 4);
    }
    glassbox(f, 0, 0.8, 0.36, 2.5, 0.4, 0.72);
    f.ink(0xc6cbcd, M.chrome).lathe([[0.2, 0], [0.22, 0.02], [0.22, 0.28], [0.18, 0.34], [0, 0.36]], 18, -1.15, 0.8, -0.35);
    table(f, -0.9, -0.35, 1.2, 0.5, 0.8, false);
    for (let i = 0; i < 9; i++) f.ink(i % 2 ? 0xe9e6da : 0xd8e6ea, M.sheen).lathe([[0.06, 0], [0.12, 0.014], [0.115, 0.016]], 14, -0.6, 0.8 + i * 0.012, -0.35);
    sign(f, 0, 2.15, 1.55, 2.5, 0.52, 2);
    print(f, 1.62, 1.5, 0.9, 0.46, 0.7, 2, 'menu', 3);
    tube(f, -0.7, 2.18, 0.4, 1.1, 1.4);
    tube(f, 0.7, 2.18, 0.4, 1.1, 1.4);
    gas(f, 1.3, -0.5);
    stool(f, 0.8, -0.45, 0xc8321e);
  }, // prettier-ignore
  // garlands: threaded jasmine and marigold hung from a frame, bowls of petals
  garlandStand: (f) => {
    table(f, 0, 0, 1.3, 0.6, 0.76, false, 0x2f8f5c);
    f.ink(0xd8d8d4, M.steel);
    for (const s of [-1, 1]) f.rod([s * 0.62, 0.76, -0.2], [s * 0.62, 1.72, -0.2], 0.012, undefined, 5);
    for (const y of [1.7, 1.28]) f.rod([-0.64, y, -0.2], [0.64, y, -0.2], 0.01, undefined, 5);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 8; i++) garland(f, -0.54 + i * 0.154, 1.69 - r * 0.42, -0.19, 0.1, 0.22, { col: [0xf4f1e4, 0xf0a412, 0xf4f1e4, 0xe8781c][(i + r) % 4], r: 0.015 });
    for (const [x, c] of [[-0.45, 0xf0a412], [-0.15, 0xf4f1e4], [0.15, 0xc8285a], [0.45, 0xf2c21c]]) {
      f.ink(0x3a6fb5, M.plastic).lathe([[0.1, 0], [0.14, 0.08], [0.13, 0.08]], 14, x, 0.765, 0.12);
      f.ink(c, M.flower).lathe([[0.13, 0.06], [0.1, 0.11], [0, 0.135]], 12, x, 0.765, 0.12);
    }
    f.ink(0x3f7a2c, M.leaf);
    for (let i = 0; i < 7; i++) f.push().move(0.62, 0.77, 0.1 - i * 0.01).turn(i * 0.9).tilt(0.35).flat(0, 0.01 * i, 0.06, 0.05, 0.16).pop();
    umbrella(f, 0, -0.42, 2.3, 1.15, 0xe07aa0, 0xf4efe0);
    sign(f, 0, 0.52, 0.32, 1.2, 0.36, 2);
    bulbs(f, [-0.6, 1.8, -0.1], [0.6, 1.8, -0.1], 2, 0.02, 0.8);
  }, // prettier-ignore
  // lottery: an open case of tickets on a stand
  lottery: (f) => {
    f.ink(0x55595b, M.steel);
    for (const s of [-1, 1]) f.rod([s * 0.4, 0, 0.18], [s * 0.36, 0.74, -0.12], 0.01, undefined, 5).rod([s * 0.4, 0, -0.2], [s * 0.36, 0.74, 0.12], 0.01, undefined, 5);
    f.push().move(0, 0.75, 0).tilt(0.42);
    f.ink(0x7a4a20, M.wood).box(0, 0, 0, 0.98, 0.05, 0.62).ink(0x7a1c24, M.cloth).box(0, 0.05, 0, 0.94, 0.004, 0.58);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        f.push().move(-0.385 + i * 0.154, 0.057, -0.235 + j * 0.094).tilt(-Math.PI / 2);
        f.ink(0xffffff, M.print).face(0, 0, 0, 0.145, 0.078, 2, rect('tag', (i + j) % 3 ? 14 : 15));
        f.pop();
      }
    f.pop();
    umbrella(f, -0.55, -0.3, 2.1, 0.95, 0xc01a2a, 0xf4efe0);
    print(f, 0.62, 0.62, 0.12, 0.34, 0.5, 2, 'menu', 10);
    f.ink(0x55595b, M.steel).box(0.62, 0.33, 0.1, 0.36, 0.58, 0.012);
  }, // prettier-ignore
  // petrol for motorbikes in old bottles
  bottleRack: (f) => {
    f.ink(0x7a5a34, M.wood);
    for (const s of [-1, 1]) f.box(s * 0.46, 0, -0.1, 0.05, 1.25, 0.05).box(s * 0.46, 0, 0.18, 0.05, 0.62, 0.05);
    for (const [y, z] of [[0.3, 0.05], [0.62, 0.05], [0.95, -0.06]]) f.box(0, y, z, 0.98, 0.025, y > 0.8 ? 0.16 : 0.34);
    const c = [0xd83a24, 0xe0901c, 0xd83a24, 0x4fa05a];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) if ((i * 5 + r * 3) % 8) bottle(f, -0.39 + i * 0.13, 0.325 + r * 0.32 + (r > 1 ? 0.01 : 0), r > 1 ? -0.06 : 0.1, 0.042, 0.29, c[(i + r) % 4], 0xe9e6da);
    f.ink(0x9aa0a2, M.steel).lathe([[0.012, 0], [0.012, 0.1], [0.08, 0.2]], 10, 0.36, 0.97, 0.05);
    f.ink(0x2f6ea8, M.paint).push().tilt(-0.08).box(0, 1.28, -0.02, 1.3, 0.02, 0.6).pop();
    for (const s of [-1, 1]) f.ink(0x7a5a34, M.wood).box(s * 0.46, 1.2, -0.1, 0.05, 0.12, 0.05);
    sign(f, 0, 1.12, 0.12, 0.92, 0.24, 2);
    print(f, -0.3, 0.52, 0.225, 0.26, 0.1, 2, 'tag', 26);
  }, // prettier-ignore
  // a drum with a hand pump and a measuring glass
  handPump: (f) => {
    for (const x of [-0.32, 0.32]) {
      f.ink(x < 0 ? 0xb3301c : 0x2f7a4a, M.paint).lathe([[0.28, 0], [0.29, 0.02], [0.28, 0.04], [0.28, 0.28], [0.295, 0.3], [0.28, 0.32], [0.28, 0.58], [0.295, 0.6], [0.28, 0.62], [0.28, 0.86], [0.29, 0.88], [0.27, 0.88], [0, 0.875]], 20, x, 0, 0);
      f.ink(0x3a4042, M.paint).rod([x, 0.87, 0], [x, 1.12, 0], 0.03, undefined, 8).box(x, 1.1, 0, 0.2, 0.06, 0.2);
      f.ink(x < 0 ? 0xe0301c : 0x5fbf6a, M.liquid).lathe([[0.07, 1.16], [0.07, 1.5]], 12, x, 0, 0).ink(0xdfe6e8, M.glass).lathe([[0.075, 1.5], [0.075, 1.72]], 12, x, 0, 0);
      f.ink(0x3a4042, M.paint).lathe([[0.1, 1.72], [0.1, 1.76], [0, 1.8]], 12, x, 0, 0).rod([x + 0.08, 1.1, 0.0], [x + 0.08, 1.74, 0.0], 0.008, undefined, 4).rod([x - 0.08, 1.1, 0.0], [x - 0.08, 1.74, 0.0], 0.008, undefined, 4);
      f.ink(0x17181b, M.rubber).tube([[x, 1.1, 0.1], [x + 0.06, 0.7, 0.34], [x + 0.14, 0.4, 0.33], [x + 0.2, 0.9, 0.3]], 0.014, 6);
      f.ink(0x9aa0a2, M.steel).rod([x - 0.1, 1.13, 0], [x - 0.22, 1.32, 0], 0.012, undefined, 5);
    }
    sign(f, 0, 2.05, 0.0, 1.1, 0.36, 2);
    f.ink(0x9aa0a2, M.steel).box(0, 1.86, -0.015, 1.12, 0.38, 0.015).rod([-0.5, 0, -0.32], [-0.5, 2.2, -0.05], 0.018, undefined, 5).rod([0.5, 0, -0.32], [0.5, 2.2, -0.05], 0.018, undefined, 5);
  }, // prettier-ignore
  // mending tyres
  tyreShop: (f) => {
    shed(f, 2.8, 1.9, 2.5, 2.3, 'iron', 0x55595b);
    const flat = (x, y, z, r, w) => f.ink(0x15161a, M.rubber).lathe([[r * 0.62, 0.02], [r * 0.9, 0], [r, w * 0.25], [r, w * 0.75], [r * 0.9, w], [r * 0.62, w - 0.02], [r * 0.6, w / 2]], 20, x, y, z);
    for (let i = 0; i < 5; i++) flat(-0.95, i * 0.2, 0.7, 0.33, 0.2);
    for (let i = 0; i < 3; i++) flat(-0.25, i * 0.2, 0.75, 0.31, 0.2);
    for (let i = 0; i < 6; i++) wheel(f, -1.05 + i * 0.27, 1.95, -0.7, 0.29, 0.07, 0, false);
    // compressor
    f.push().move(0.75, 0.32, 0.45).tilt(0, Math.PI / 2);
    f.ink(0xc8321e, M.paint).lathe([[0.05, -0.42], [0.17, -0.36], [0.17, 0.36], [0.05, 0.42]], 16);
    f.pop();
    f.ink(0x3a4042, M.paint).box(0.65, 0.5, 0.45, 0.28, 0.24, 0.22, { r: 0.02 }).ink(0xc8321e, M.paint).disc(0.96, 0.62, 0.56, 0.15, 0.02, 14);
    wheel(f, 0.5, 0.1, 0.62, 0.1, 0.04, 0, false);
    wheel(f, 1.0, 0.1, 0.62, 0.1, 0.04, 0, false);
    f.ink(0xe0a01c, M.rubber).tube([[0.4, 0.5, 0.5], [0.1, 0.1, 0.8], [0.3, 0.02, 1.1], [0.7, 0.02, 1.05], [0.5, 0.02, 0.85], [0.2, 0.02, 1.0]], 0.012, 5);
    // water trough for finding the hole, tool board
    f.ink(0x3a6fb5, M.plastic).lathe([[0.24, 0], [0.3, 0.2], [0.28, 0.2], [0.26, 0.14]], 16, 0.15, 0, 0.35).ink(0x2a3a40, M.liquid).lathe([[0.27, 0.15], [0, 0.15]], 12, 0.15, 0, 0.35);
    f.ink(0x55595b, M.steel).box(0.95, 0.9, -0.85, 0.9, 0.9, 0.02);
    for (let i = 0; i < 7; i++) f.ink(0xc6cbcd, M.chrome).rod([0.62 + i * 0.11, 1.7, -0.82], [0.62 + i * 0.11, 1.5 - (i % 3) * 0.1, -0.82], 0.011, undefined, 5);
    sign(f, 0, 2.12, 1.52, 2.1, 0.46, 2);
    print(f, -1.5, 1.0, 0.96, 0.44, 0.66, 2, 'menu', 11);
    tube(f, 0, 2.25, 0, 1.1, 1.8);
    stool(f, 0.2, -0.1, 0x3a6fb5, 0.26);
  }, // prettier-ignore
  // rice in bamboo, boiled corn
  bambooRice: (f) => {
    umbrella(f, 0.1, -0.5, 2.4, 1.4, 0x2f6ea8, 0xf4efe0);
    table(f, -0.35, 0, 1.1, 0.6, 0.74, false, WOOD);
    const R = rnd(3);
    for (let i = 0; i < 26; i++) {
      const x = -0.8 + (i % 13) * 0.075,
        z = i < 13 ? 0.14 : -0.1;
      f.ink(R.pick([0x8a9a4a, 0x6a5a30, 0x9aa858, 0x4a3a20]), M.wood).rod([x, 0.75, z], [x + R.in(-0.02, 0.02), 1.1 + R.in(-0.03, 0.05), z - 0.1], 0.027, 0.026, 8).ink(0xd8c48a, M.leaf).rod([x, 1.1, z - 0.1], [x, 1.15, z - 0.105], 0.026, 0.02, 6);
    }
    // the fire they lean against
    for (let i = 0; i < 9; i++) f.ink(R.pick([0x5a4a28, 0x3a2f1c, 0x7a8a40]), M.wood).rod([0.55 + i * 0.09, 0.0, 0.42], [0.55 + i * 0.09, 0.5, 0.18], 0.027, undefined, 7);
    f.ink(0xffffff, M.ember).box(0.9, 0.0, 0.62, 0.9, 0.03, 0.18, { sides: 31 }).ink(0x55595b, M.steel).rod([0.45, 0.36, 0.22], [1.4, 0.36, 0.22], 0.012, undefined, 5).rod([0.45, 0, 0.22], [0.45, 0.36, 0.22], 0.012, undefined, 5).rod([1.4, 0, 0.22], [1.4, 0.36, 0.22], 0.012, undefined, 5);
    pot(f, 0.95, 0.4, -0.35, 0.24, 0.3);
    f.ink(0x3a3633, M.earth).lathe([[0.2, 0], [0.23, 0.4]], 14, 0.95, 0, -0.35);
    for (let i = 0; i < 9; i++) f.push().move(0.95 + R.in(-0.12, 0.12), 0.68, -0.35 + R.in(-0.12, 0.12)).turn(R() * 6).tilt(0, 0.3).ink(0xf0c83a, M.fruit).ball(0, 0, 0, 0.09, 0.024, 0.024, 7).pop();
    sign(f, -0.35, 0.5, 0.33, 1.05, 0.36, 2);
  }, // prettier-ignore
  // baskets, brooms, hammocks
  crafts: (f) => {
    shed(f, 3.0, 1.8, 2.5, 2.3, 'thatch');
    f.ink(BAMBOO, M.wood).rod([-1.5, 1.95, 0.9], [1.5, 1.95, 0.9], 0.022, undefined, 6).rod([-1.5, 1.95, -0.2], [1.5, 1.95, -0.2], 0.022, undefined, 6);
    const c = [0xc9a45a, 0xb58a4a, 0xd8bc7a, 0x8a5a2c, 0xc0482a];
    for (let i = 0; i < 9; i++) basket(f, -1.3 + (i % 5) * 0.52, i > 4 ? 0.3 : 0, i > 4 ? 0.3 : 0.75, 0.22 - (i % 3) * 0.03, 0.3, c[i % 5]);
    for (let i = 0; i < 6; i++) {
      const x = -1.25 + i * 0.5;
      f.push().move(x, 1.55, 0.88);
      basket(f, 0, 0, 0, 0.13, 0.17, c[(i + 2) % 5]);
      f.ink(0xb58a4a, M.wood).tube([[-0.12, 0.17, 0], [-0.08, 0.33, 0], [0.08, 0.33, 0], [0.12, 0.17, 0]], 0.007, 5);
      f.pop();
    }
    for (let i = 0; i < 9; i++) {
      const x = -1.3 + i * 0.12;
      f.ink(BAMBOO, M.wood).rod([x, 0.65, 0.2], [x - 0.02, 1.75, -0.18], 0.012, undefined, 5);
      f.ink(0xc9a86a, M.bark).lathe([[0.075, 0.18], [0.06, 0.4], [0.018, 0.68]], 7, x, 0, 0.24, { ry: 0.4 });
    }
    for (let i = 0; i < 3; i++) f.ink([0xc8321e, 0x2f8f5c, 0x3a6fb5][i], M.weave).sheet([0.35, 1.9, -0.2 + i * 0.16], [1.35, 1.9, -0.2 + i * 0.16], [1.35, 1.82, 0.0 + i * 0.16], [0.35, 1.82, 0.0 + i * 0.16], 10, 3, (u, v) => [0, -0.75 * Math.sin(u * Math.PI) - 0.12 * Math.sin(v * Math.PI), 0]);
    sign(f, 0, 2.18, 1.42, 2.2, 0.46, 2);
    stool(f, 1.1, -0.6, 0x7a4a20);
  }, // prettier-ignore
  // clay pots and big water jars
  potteryYard: (f) => {
    const jarOf = (x, z, s, c) => f.ink(c, M.sheen).lathe([[0.16, 0], [0.3, 0.16], [0.36, 0.36], [0.33, 0.55], [0.22, 0.68], [0.23, 0.74], [0.2, 0.74], [0.19, 0.66]].map(([a, b]) => [a * s, b * s]), 20, x, 0, z);
    jarOf(-1.2, -0.4, 1.15, 0x5a2c14);
    jarOf(-0.4, -0.45, 1.1, 0x6a3418);
    jarOf(0.42, -0.4, 1.2, 0x4a2410);
    jarOf(1.25, -0.42, 1.05, 0x6a3418);
    f.ink(0xd8a03a, M.gold);
    const R = rnd(9);
    for (let i = 0; i < 16; i++) {
      const x = -1.45 + (i % 8) * 0.41,
        z = i < 8 ? 0.35 : 0.78,
        r = R.in(0.1, 0.18),
        c = R.pick([0xb5542a, 0xa8481e, 0xc0643a, 0x8a3a18]);
      for (let k = 0; k < (r < 0.15 ? 3 : 1); k++) f.ink(c, M.earth).lathe([[r * 0.68, 0], [r * 0.95, r * 1.35], [r * 1.05, r * 1.36], [r * 1.05, r * 1.6], [r * 0.92, r * 1.6], [r * 0.85, r]], 14, x, k * r * 0.45, z);
    }
    f.ink(DARKWOOD, M.wood).box(1.75, 0, 0.6, 0.06, 1.5, 0.06).box(1.75, 0, -0.2, 0.06, 1.5, 0.06);
    sign(f, 0, 1.3, -0.95, 2.0, 0.5, 2);
    f.ink(DARKWOOD, M.wood).box(0, 1.05, -0.98, 2.05, 0.55, 0.03).box(-0.9, 0, -1.0, 0.06, 1.6, 0.06).box(0.9, 0, -1.0, 0.06, 1.6, 0.06);
  }, // prettier-ignore
  // vegetables on a mat of leaves
  vegStand: (f) => {
    table(f, 0, 0.1, 2.1, 0.9, 0.55, false, WOOD);
    leafmat(f, 0, 0.555, 0.1, 2.05, 0.86, 4);
    const R = rnd(6);
    const bunch = (x, z, c, w) => {
      for (let i = 0; i < 9; i++) f.ink(c, M.leaf).push().move(x + R.in(-0.1, 0.1), 0.56 + (i % 3) * 0.03, z).turn(1.57 + R.in(-0.12, 0.12)).tilt(R.in(-0.2, 0.2)).box(0, 0, 0, 0.36, 0.02, 0.035).flat(0.15, 0.025, 0, 0.2, 0.12).pop();
      f.ink(0xc9b04a, M.plastic).box(x, 0.56, z + 0.08, w, 0.09, 0.015);
    };
    bunch(-0.85, 0.1, 0x3f7a2c, 0.24);
    bunch(-0.55, 0.1, 0x5f9a3a, 0.24);
    bunch(-0.25, 0.1, 0x2f6a34, 0.24);
    heap(f, 0.1, 0.56, 0.28, 0.32, 0.36, 0.03, [0xc8301c, 0xd8481c], { rows: 3 });
    heap(f, 0.1, 0.56, -0.15, 0.32, 0.34, 0.025, [0x7ab04a, 0x8abf55], { rows: 3 });
    heap(f, 0.48, 0.56, 0.28, 0.3, 0.36, 0.022, [0xb01c14, 0xc8301c, 0x3f8a34], { rows: 3, sx: 1.8 });
    heap(f, 0.48, 0.56, -0.15, 0.3, 0.34, 0.024, [0xf0e9da, 0xe0d4c4], { rows: 3 });
    heap(f, 0.86, 0.56, 0.05, 0.28, 0.75, 0.05, [0x5a2a6a, 0x6a3478], { rows: 2, sx: 1.7 });
    basket(f, -0.75, 0, 0.75, 0.22, 0.22);
    heap(f, -0.75, 0.14, 0.75, 0.3, 0.3, 0.045, [0xc9853c, 0xb87a34], { rows: 3 });
    basket(f, -0.2, 0, 0.78, 0.22, 0.22);
    heap(f, -0.2, 0.14, 0.78, 0.3, 0.3, 0.04, [0x8a3a5a, 0x9a4a68], { rows: 3 });
    print(f, 0.3, 0.72, 0.56, 0.2, 0.075, 2, 'tag', 5);
    print(f, -0.55, 0.72, 0.56, 0.2, 0.075, 2, 'tag', 5);
    f.ink(0xe9e6da, M.plastic).box(0.95, 0, 0.78, 0.3, 0.1, 0.26).ink(0xc6cbcd, M.chrome).lathe([[0.14, 0.13], [0.15, 0.15], [0, 0.14]], 14, 0.95, 0, 0.78);
  }, // prettier-ignore
  // fish and prawns on ice
  fishStand: (f) => {
    table(f, 0, 0.1, 2.1, 0.85, 0.72, false);
    f.ink(0xc6cbcd, M.steel).box(0, 0.72, 0.1, 2.06, 0.08, 0.82, { topZ: 1.03 }).ink(0xdfeef4, M.ice).box(0, 0.8, 0.1, 2.0, 0.025, 0.76);
    const R = rnd(2);
    if (f.q < 2) for (let i = 0; i < 50; i++) f.ink(0xdfeef4, M.ice).push().move(R.in(-0.98, 0.98), 0.82, 0.1 + R.in(-0.36, 0.36)).turn(R() * 6).tilt(R(), R()).box(0, 0, 0, 0.04, 0.03, 0.04).pop();
    for (let i = 0; i < 12; i++) {
      f.push().move(-0.92 + i * 0.105, 0.85, 0.08).turn(1.45 + R.in(-0.1, 0.1));
      f.ink([0x8a9aa0, 0x7a8a94, 0xb0603c][i > 7 ? 2 : i % 2], M.sheen).hull([[-0.19, 0, 0.003, 0.045], [-0.15, 0, 0.008, 0.016], [-0.05, 0, 0.022, 0.042], [0.07, 0, 0.026, 0.045], [0.15, 0, 0.016, 0.028], [0.18, 0, 0.004, 0.008]], 8);
      f.pop();
    }
    for (let k = 0; k < 2; k++) {
      f.ink(0xb58a4a, M.weave).lathe([[0.17, 0], [0.18, 0.05], [0.17, 0.05], [0, 0.015]], 16, 0.52 + k * 0.32, 0.82, 0.24 - k * 0.2);
      for (let i = 0; i < 3; i++) f.ink(0xb9b4a0, M.sheen).push().move(0.44 + k * 0.32 + i * 0.075, 0.86, 0.24 - k * 0.2).turn(1.4).hull([[-0.12, 0, 0.003, 0.03], [-0.08, 0, 0.008, 0.012], [0.03, 0, 0.022, 0.036], [0.1, 0, 0.014, 0.022]], 7).pop();
    }
    for (let i = 0; i < 26; i++) f.ink(0xd8a088, M.sheen).push().move(0.72 + R.in(-0.2, 0.2), 0.84 + R() * 0.03, 0.36 + R.in(-0.08, 0.08)).turn(R() * 6).tube([[-0.05, 0, 0], [-0.02, 0.012, 0.01], [0.02, 0.008, 0.012], [0.045, 0, 0]], [0.004, 0.011, 0.011, 0.005], 5).pop();
    print(f, -0.5, 0.95, 0.5, 0.24, 0.09, 2, 'tag', 1);
    print(f, 0.6, 0.95, 0.5, 0.24, 0.09, 2, 'tag', 2);
    for (const x of [-0.8, 0.0, 0.7]) f.ink(x ? 0xc8321e : 0x3a6fb5, M.plastic).lathe([[0.2, 0], [0.26, 0.24], [0.24, 0.24], [0.22, 0.16]], 16, x, 0, 0.75).ink(0x3a4a50, M.liquid).lathe([[0.23, 0.17], [0, 0.17]], 12, x, 0, 0.75);
    f.ink(0xe9e2c8, M.wood).lathe([[0.17, 0], [0.17, 0.08], [0, 0.082]], 16, -0.85, 0.82, -0.2);
  }, // prettier-ignore
  // shirts and trousers on rails
  clothStand: (f) => {
    const R = rnd(12);
    f.ink(STEEL, M.chrome);
    for (const z of [-0.45, 0.45]) {
      for (const s of [-1, 1]) f.rod([s * 1.05, 0, z], [s * 1.05, z > 0 ? 1.5 : 2.0, z], 0.014, undefined, 6);
      f.rod([-1.05, z > 0 ? 1.5 : 2.0, z], [1.05, z > 0 ? 1.5 : 2.0, z], 0.014, undefined, 6);
      const y = z > 0 ? 1.48 : 1.97;
      for (let i = 0; i < (f.q > 1 ? 9 : 17); i++) {
        const x = -0.98 + i * (f.q > 1 ? 0.23 : 0.12),
          a = R.in(-0.35, 0.35),
          c = R.pick([0xd81b4a, 0x1f5b8f, 0xf2c21c, 0x17191b, 0xf0eee6, 0x2f8f5c, 0x8a3ab0, 0xe8741c, 0x5a7ab0]);
        f.push().move(x, y, z).turn(Math.PI / 2 + a);
        f.ink(c, M.cloth);
        f.hang((_, py) => -py * 1.1, () => f.sheet([-0.21, -0.62, 0], [0.21, -0.62, 0], [0.19, -0.05, 0], [-0.19, -0.05, 0], 3, 4, (u, v) => [0, 0, 0.022 * Math.sin(u * 7 + i) * (1 - v * 0.6)]));
        f.quad([-0.19, -0.05, 0], [-0.13, 0, 0], [-0.22, -0.2, 0.01], [-0.3, -0.18, 0.01]).quad([0.19, -0.05, 0], [0.3, -0.18, 0.01], [0.22, -0.2, 0.01], [0.13, 0, 0]).quad([-0.19, -0.05, 0], [0.19, -0.05, 0], [0.07, 0.0, 0], [-0.07, 0.0, 0]);
        f.ink(0xd8d8d4, M.steel).rod([0, 0, 0], [0, 0.04, 0], 0.003, undefined, 3);
        f.pop();
      }
    }
    print(f, 0, 1.7, 0.45, 0.5, 0.18, 2, 'tag', 26);
  }, // prettier-ignore
  // phone cases, soaps, toys: small bright things in rows on a black cloth
  trinkets: (f) => {
    f.ink(0x1b1d22, M.cloth).box(0, 0, 0.1, 2.0, 0.76, 0.8, { r: 0.01 });
    f.ink(0x1b1d22, M.cloth).push().move(0, 1.35, -0.32).tilt(-0.12).box(0, -0.55, 0, 2.0, 1.1, 0.02).pop();
    const R = rnd(21),
      c = [0xe9437a, 0x2f9fd6, 0xf2c21c, 0x38a852, 0x8a3ab0, 0xf0eee6, 0xe8741c, 0x7ef2e0];
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 5; j++) f.ink(R.pick(c), M.plastic).push().move(-0.9 + i * 0.15, 0.762, -0.18 + j * 0.15).turn(R.in(-0.1, 0.1)).box(0, 0, 0, 0.08, 0.016 + (j % 2) * 0.03, 0.11, { r: 0.008 }).pop();
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 4; j++) f.ink(R.pick(c), M.plastic).box(-0.9 + i * 0.15, 0.95 + j * 0.22, -0.3 - j * 0.025, 0.075, 0.15, 0.012, { r: 0.005 });
    bulbs(f, [-0.9, 2.0, 0], [0.9, 2.0, 0], 3, 0.05, 1.2);
    f.ink(STEEL, M.steel).rod([-0.98, 0.76, -0.3], [-0.98, 2.0, -0.3], 0.012, undefined, 5).rod([0.98, 0.76, -0.3], [0.98, 2.0, -0.3], 0.012, undefined, 5);
  }, // prettier-ignore
  tent: (f) => tent(f, 1.5),
  tentOut: (f) => tent(f, 0), // strings.js
  // plain umbrellas, stools and tables for whatever stands by the road
  umbrella: (f) => umbrella(f, 0, 0, 2.4, 1.45, TINT, 0xf4efe0),
  parasol: (f) => umbrella(f, 0, 0, 2.4, 1.45, TINT, TINT), // of one colour, as in Bangkok's hand-made streets
  stool: (f) => stool(f, 0, 0, TINT),
  tables: (f) => {
    table(f, 0, 0);
    f.lamp(0, 1.8, 0.1, 0.35); // of the stand it belongs to
    for (const [x, z, c] of [[-0.28, 0.58, TINT], [0.28, 0.6, 0xc8321e], [-0.26, -0.6, TINT], [0.3, -0.57, 0x3a6fb5]]) stool(f, x, z, c);
    bowl(f, -0.22, 0.73, 0.16, 0.09, 0xf0eee6, 0x9c5a24);
    f.ink(BAMBOO, M.wood).rod([-0.3, 0.8, 0.2], [-0.12, 0.81, 0.1], 0.0035, undefined, 3).rod([-0.3, 0.8, 0.19], [-0.12, 0.81, 0.085], 0.0035, undefined, 3);
    clear(f, 0.3, 0.73, 0.18, 0.13, 0x5a2a10);
  }, // prettier-ignore
  mats: (f) => {
    // a low table on a woven mat, as in the north-east
    f.ink(0x3a6fb5, M.weave).box(0, 0.002, 0, 1.9, 0.008, 1.5).ink(0xc8321e, M.weave).box(0, 0.011, 0, 1.5, 0.002, 1.1);
    f.ink(BAMBOO, M.weave).lathe([[0.2, 0], [0.24, 0.24], [0.4, 0.27], [0.42, 0.29], [0.4, 0.29], [0, 0.275]], 20);
    basket(f, 0.18, 0.28, 0.12, 0.06, 0.09);
    bowl(f, -0.12, 0.28, 0.1, 0.1, 0xf0eee6, 0x9cb04a);
    chicken(f, -0.05, 0.285, -0.14, 0.7);
  }, // prettier-ignore
  icebox: (f) => icebox(f, 0, 0, TINT),
  crates: (f) => {
    crate(f, 0, 0, 0, TINT);
    crate(f, 0.02, 0.31, 0.01, 0x3a6fb5, 0.06);
    crate(f, -0.55, 0, 0.05, 0xf2c21c, 0.2);
    for (let i = 0; i < 12; i++) bottle(f, -0.18 + (i % 4) * 0.12, 0.34, -0.09 + (i >> 2) * 0.1, 0.034, 0.24, 0x2a3a24, 0xc8321e);
  }, // prettier-ignore
  aboard: (f) => {
    for (const s of [-1, 1]) {
      f.push().move(0, 0, s * 0.18).tilt(-s * 0.19);
      f.ink(0x6a4526, M.wood).box(0, 0.06, 0, 0.62, 0.92, 0.024);
      f.ink(0xffffff, pick('menu')).face(0, 0.55, s * 0.016, 0.55, 0.8, s > 0 ? 2 : 3);
      f.pop();
    }
  }, // prettier-ignore
  // festoon between two poles of a night market, 6 m
  festoon: (f) => {
    bulbs(f, [-3, 0, 0], [3, 0, 0], 9, 0.28, 1.2);
  },
  // the same, switched off: strings.js
  festoonOut: (f) => {
    bulbs(f, [-3, 0, 0], [3, 0, 0], 9, 0.28, 0);
  },
};
