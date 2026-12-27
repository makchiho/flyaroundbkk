// Chedis and prangs. Each stands with the middle of its foot at 0, 0, 0 of the frame in use; h is the height to its very tip.
// skin: what it is made of: 'gold', 'wash' (lime washed), 'brick' (a ruin), 'china', 'stucco' ... or a function (g, where) that sets the ink,
// where being 'base', 'body', 'ring', 'petal', 'bell', 'neck', 'spire', 'tip', 'niche'. All give back { r: half width of the foot, y: heights }.
import { indented, lion, lotus, octagon, polygon, scaled, square, stack, step } from './outline.js';
const { max, min, sin, cos, PI, round, hypot } = Math;
const inker = (skin, o) =>
  typeof skin === 'function'
    ? skin
    : (g, where) => {
        const c = { glow: 0.9, age: 0.3, ...o };
        if (skin === 'gold') return g.ink(where === 'petal' ? 'petal' : 'gold', undefined, { ...c, age: min(c.age, 0.35) });
        if (skin === 'brick') return where === 'petal' || where === 'spire' ? g.ink('brick', undefined, { p: 0.22, q: 0.25, ...c, age: 0.7 }) : g.ink('brick', undefined, { p: 0.35, q: where === 'base' ? 0.75 : 0.45, ...c, age: 0.8 }); // prettier-ignore
        if (where === 'tip') return g.ink('gold', undefined, c);
        if (where === 'petal' && ['carved', 'sandstone', 'laterite', 'teak'].includes(skin)) return g.ink('carved', o?.colour, c);
        if (where === 'petal') return g.ink('petal', o?.colour ?? 0xf1ece0, { ...c, p: 1 });
        return g.ink(skin, o?.colour, c);
      };
export const inkOf = inker;
// ---- parts ----
/** the bell: r: radius at its mouth, h: height; it narrows to top * r */
export const bellShape = (r, h, top = 0.52, y = 0, flare = 1) => [[r * 1.0, 0], [r * 1.02, 0.03 * h], [r * 0.985, 0.07 * h], [r * (0.93 - 0.02 * flare), 0.16 * h], [r * (0.875 - 0.03 * flare), 0.32 * h], [r * (0.85 - 0.03 * flare), 0.5 * h], [r * 0.81, 0.66 * h], [r * 0.745, 0.8 * h], [r * (0.36 + top * 0.55), 0.91 * h], [r * (0.12 + top * 0.86), 0.97 * h], [r * top, h]].map(([a, b]) => [a, b + y]); // prettier-ignore
/** rings one above another, each a full round moulding: from radius r0 to r1 over the height h */
export const rings = (r0, r1, h, n, y = 0, fat = 0.42) => {
  const P = [];
  for (let i = 0; i < n; i++) {
    const a = r0 + ((r1 - r0) * i) / n, k = h / n, b = min(k * fat, a * 0.3); // prettier-ignore
    P.push([a - b, y + i * k], [a - b * 0.35, y + (i + 0.12) * k], [a, y + (i + 0.42) * k], [a - b * 0.35, y + (i + 0.72) * k], [a - b, y + (i + 0.86) * k, 0.6]); // prettier-ignore
  }
  P.push([r1, y + h]);
  return P;
};
/** a parasol of gilt metal on the tip: n tiers, r: radius of the lowest */
export function chattra(g, r, h, n = 5) {
  g.ink('gold', undefined, { age: 0.2, glow: 0.7 });
  g.tube([[0, 0, 0, r * 0.07], [0, h, 0, 0.004]], 5, { up: [0, 0, 1] }); // prettier-ignore
  if (!g.shows(r * 0.3)) return g;
  for (let i = 0; i < n; i++) {
    const k = 1 - (i / n) * 0.82, y = h * (0.1 + (0.78 * i) / n); // prettier-ignore
    g.round([[r * k, y], [r * k * 1.02, y + h * 0.028], [r * k * 0.8, y + h * 0.05], [r * k * 0.1, y + h * 0.075]], 12); // prettier-ignore
    if (g.close) g.ring(12, (g) => g.at(r * k, y, 0, 0, 1, (g) => g.quad([0, -h * 0.03, r * 0.07], [0, -h * 0.03, -r * 0.07], [0, 0.005, -r * 0.09], [0, 0.005, r * 0.09], { E: false }))); // prettier-ignore
  }
  return g;
}
/** a niche with a pointed gable, standing in front of a wall at z = 0: w wide, h high to the tip, d deep. inside: draws what stands in it (facing +z, floor at 0) */
export function niche(g, w, h, d, { skin = 'wash', o, inside, arch = 'leaf', back = 0x3a3028 } = {}) {
  const ink = inker(skin, o), a = w * 0.33, s = h * 0.56, n = g.sides(7, 3), Q = [], y0 = h * 0.08; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // a leaf-shaped arch: straight jambs, shoulders that round in, a tip
    Q.push([a * (1 - t) ** 0.62, s + (h * 0.72 - s) * (arch === 'round' ? sin((t * PI) / 2) : t ** 0.75)]);
  }
  const hole = [[a, y0], ...Q, ...Q.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-a, y0]]; // prettier-ignore
  const F = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    F.push([w * 0.5 * (1 - t) ** 0.7 + 0.001, h * 0.6 + h * 0.4 * t ** 1.15]);
  }
  const out = [[w * 0.5, 0], ...F, ...F.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-w * 0.5, 0]]; // prettier-ignore
  ink(g, 'niche');
  g.plate(out, d / 2, d, { holes: [hole], back: false });
  const far = min(0.03, d * 0.2); // behind the arch, however shallow or small the frame
  g.ink('plain', back, { age: 0.8 }).quad([-a, y0, far], [a, y0, far], [a, h * 0.74, far], [-a, h * 0.74, far], { ao: 0.5 }); // prettier-ignore
  ink(g, 'niche');
  g.box(0, 0, d * 0.5, w * 1.08, y0, d * 1.25);
  if (g.fine) {
    // columns at the sides and a rib along the gable
    g.both((g) =>
      g.box(w * 0.42, y0, d, w * 0.1, h * 0.5, d * 0.25).box(w * 0.42, y0 + h * 0.5, d, w * 0.15, h * 0.04, d * 0.34),
    );
    ink(g, 'petal');
    g.both((g) => g.tube([[w * 0.5, h * 0.6, d], ...F.map(([x, y]) => [x * 1.02, y, d]), [0, h * 1.0, d]], 5, { r: w * 0.045 })); // prettier-ignore
    ink(g, 'tip');
    g.tube([[0, h * 0.98, d, w * 0.05], [0, h * 1.08, d, w * 0.03], [0, h * 1.2, d, 0]], 5, { up: [0, 0, 1] }); // prettier-ignore
  }
  if (inside && g.fine) g.at(0, y0, d * 0.42, 0, 1, inside);
  return g;
}
// ---- the central plain: bell upon tiers ----
/** The bell chedi of Ayutthaya and Bangkok. terraces: square steps under it; base: 'square' | 'indented' | 'octagon' | 'round'; porch: four niches at the bell, as at Ayutthaya; colonnade round the neck */
export function chedi(
  g,
  h,
  { skin = 'gold', o, terraces = 1, base = 'indented', porch = false, bell = 1, ringCount = 18, tip = true, foot = 0.5 } = {},
) {
  const ink = inker(skin, o), R = (h * foot) / 2; // prettier-ignore
  let y = 0, r = R; // prettier-ignore
  const plan = (r) =>
    base === 'octagon'
      ? octagon(2 * r)
      : base === 'round'
        ? polygon(r, 32)
        : base === 'indented'
          ? indented(2 * r, 2, 0.1)
          : square(2 * r);
  for (let i = 0; i < terraces; i++) {
    const t = h * 0.045;
    ink(g, 'base');
    g.push().move(0, y, 0).courses(square(2 * r * 0.98), lotus(t, r * 0.025)).pop(); // prettier-ignore
    y += t;
    r *= 0.9;
  }
  // two or three lion or lotus bases that draw in
  for (const [k, w, s] of [
    [0.075, 0.94, 0],
    [0.06, 0.8, 1],
    [0.045, 0.71, 1],
  ]) {
    // prettier-ignore
    const t = h * k;
    ink(g, 'base');
    g.push().move(0, y, 0).courses(plan(r * w * 0.94), s ? lotus(t, r * 0.055) : lion(t, r * 0.06)).pop(); // prettier-ignore
    y += t;
  }
  r *= 0.62;
  // three rings, the petals under the bell, the bell itself
  ink(g, 'ring');
  g.round(rings(r * 1.13, r * 1.0, h * 0.062, 3, y, 0.5), 40);
  y += h * 0.062;
  ink(g, 'petal');
  g.round([[r * 0.93, y], [r * 1.0, y + h * 0.017]], 40); // prettier-ignore
  y += h * 0.017;
  const bh = h * 0.165 * bell, br = r * 0.96, neck = 0.56; // prettier-ignore
  ink(g, 'bell');
  g.round(bellShape(br, bh, neck, y), 44);
  if (porch) for (let i = 0; i < 4; i++) g.at(0, y - h * 0.05, 0, i * 90, 1, (g) => g.at(0, 0, br * 0.72, 0, 1, (g) => porchOf(g, br * 0.72, h * 0.15, br * 0.62, ink))); // prettier-ignore
  y += bh;
  // the square throne on the bell, a ring of short columns, the disc above them
  const q = br * neck * 1.26, qh = h * 0.036; // prettier-ignore
  ink(g, 'neck');
  g.push().move(0, y, 0).courses(base === 'round' ? polygon(q * 0.62, 24) : indented(q * 1.35, 1, 0.14), lotus(qh, q * 0.12, { band: 0 })).pop(); // prettier-ignore
  y += qh;
  const nr = q * 0.5, nh = h * 0.03; // prettier-ignore
  g.round([[nr * 0.72, y], [nr * 0.72, y + nh]], 20); // prettier-ignore
  if (g.shows(nr * 0.25)) g.ring(8, (g) => g.at(nr * 0.88, y, 0, 0, 1, (g) => g.round([[nr * 0.12, 0], [nr * 0.1, nh * 0.85], [nr * 0.16, nh]], 6))); // prettier-ignore
  y += nh;
  // the cone of rings, the plain spire, the drop at its end
  const cr = q * 0.56, ch = h * 0.235; // prettier-ignore
  ink(g, 'spire');
  g.round([[cr * 0.8, y], [cr * 1.08, y + h * 0.006], [cr * 1.08, y + h * 0.012], [cr * 0.9, y + h * 0.016]], 24); // prettier-ignore
  g.round(rings(cr, cr * 0.3, ch, ringCount, y + h * 0.014, 0.6), 24);
  y += ch + h * 0.014;
  const left = h - y;
  g.round([[cr * 0.3, y], [cr * 0.36, y + left * 0.03], [cr * 0.2, y + left * 0.07], [cr * 0.26, y + left * 0.13], [cr * 0.245, y + left * 0.3], [cr * 0.15, y + left * 0.62], [cr * 0.075, y + left * 0.86]], 14); // prettier-ignore
  ink(g, tip ? 'tip' : 'spire');
  g.round([[cr * 0.06, y + left * 0.85], [cr * 0.13, y + left * 0.88], [cr * 0.15, y + left * 0.91], [cr * 0.09, y + left * 0.945], [cr * 0.02, y + left * 0.975], [0, h]], 10); // prettier-ignore
  return { r: R, bell: br, y: { bell: y } };
}
// a porch with its own little roof and spire, as on the great chedis of Ayutthaya
function porchOf(g, w, h, d, ink) {
  ink(g, 'niche');
  g.box(0, 0, d / 2, w, h * 0.55, d);
  g.push().move(0, 0, d);
  g.ink('plain', 0x2e2822, { age: 0.8 }).quad([-w * 0.2, h * 0.02, 0.02], [w * 0.2, h * 0.02, 0.02], [w * 0.2, h * 0.42, 0.02], [-w * 0.2, h * 0.42, 0.02], { ao: 0.4 }); // prettier-ignore
  g.pop();
  ink(g, 'niche');
  for (const [k, y] of [[1.12, 0.55], [0.86, 0.68], [0.6, 0.8]]) g.tri([-w * 0.5 * k, h * y, d + 0.03], [w * 0.5 * k, h * y, d + 0.03], [0, h * (y + 0.34 * k), d + 0.03]).quad([w * 0.5 * k, h * y, d], [w * 0.5 * k, h * y, 0], [0, h * (y + 0.34 * k), 0], [0, h * (y + 0.34 * k), d]).quad([-w * 0.5 * k, h * y, 0], [-w * 0.5 * k, h * y, d], [0, h * (y + 0.34 * k), d], [0, h * (y + 0.34 * k), 0]); // prettier-ignore
}
/** The chedi of the north: a tall square base with indented corners, round or eight-sided rings, a small bell, a slender spire with a parasol. terraces: square plinth steps; eight: rings and bell are eight-sided, as at Doi Suthep */
export function lanna(
  g,
  h,
  { skin = 'gold', o, eight = false, foot = 0.46, base = 0.3, rings: n = 3, parasol = true, plinth = 'wash' } = {},
) {
  const ink = inker(skin, o), low = plinth === skin ? ink : inker(plinth, { age: o?.age ?? 0.35 }), R = (h * foot) / 2; // prettier-ignore
  let y = 0;
  low(g, 'base');
  for (const [k, w] of [[0.035, 1], [0.03, 0.93]]) (g.push().move(0, y, 0).courses(square(2 * R * w * 0.99), step(h * k, R * 0.01)).pop(), (y += h * k)); // prettier-ignore
  // the tall body: a lotus base stretched, with two pairs of rounded bands
  const b = h * base, w = R * 0.8; // prettier-ignore
  ink(g, 'body');
  const f = 0.2, W = (k) => k * w * 0.17, P = [[W(1), 0], [W(1), 0.05 * b], [W(0.86), 0.05 * b], [W(0.72), 0.1 * b], [W(0.3), 0.18 * b], [W(0.12), f * b], [0, f * b + 0.01 * b, 0.8]]; // prettier-ignore
  for (const c of [0.34, 0.4, 0.62, 0.68]) P.push([0, (c - 0.02) * b, 0.75], [W(0.24), (c - 0.012) * b], [W(0.32), c * b], [W(0.24), (c + 0.012) * b], [0, (c + 0.02) * b, 0.75]); // prettier-ignore
  P.push([0, 0.8 * b, 0.7], [W(0.12), 0.81 * b], [W(0.34), 0.85 * b], [W(0.8), 0.92 * b], [W(0.94), 0.95 * b], [W(0.94), b]); // prettier-ignore
  g.push().move(0, y, 0).courses(indented(2 * w * 0.82, 2, 0.13), P).pop(); // prettier-ignore
  y += b;
  // rings, each a small lotus base that draws in
  let r = w * 0.78;
  const seg = eight ? 8 : 36, round_ = (Q, s = seg) => (eight && s === 8 ? g.push().turn(22.5).loft(Q, polygon(1, 8)).pop() : g.round(Q, s)); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const t = (h * 0.13) / n;
    ink(g, 'ring');
    round_([[r * 0.97, y], [r, y + t * 0.12], [r, y + t * 0.26], [r * 0.9, y + t * 0.42, 0.8], [r * 0.87, y + t * 0.5, 0.8], [r * 0.93, y + t * 0.58], [r * 0.95, y + t * 0.68], [r * 0.93, y + t * 0.78], [r * 0.86, y + t * 0.84, 0.8], [r * 0.84, y + t, 0.8]]); // prettier-ignore
    y += t;
    r *= 0.86;
  }
  ink(g, 'petal');
  g.round([[r * 0.88, y], [r * 1.02, y + h * 0.018]], 32); // prettier-ignore
  y += h * 0.018;
  const bh = h * 0.12;
  ink(g, 'bell');
  round_(bellShape(r * 0.95, bh, 0.5, y, 0.4));
  if (g.fine && !eight) {
    // a girdle with four flowers
    ink(g, 'ring');
    g.round([[r * 0.845, y + bh * 0.46], [r * 0.87, y + bh * 0.48], [r * 0.87, y + bh * 0.53], [r * 0.83, y + bh * 0.55]], 32); // prettier-ignore
  }
  y += bh;
  const q = r * 0.6;
  ink(g, 'neck');
  g.push().move(0, y, 0).courses(indented(q * 1.35, 1, 0.14), lotus(h * 0.032, q * 0.12, { band: 0 })).pop(); // prettier-ignore
  y += h * 0.032;
  ink(g, 'petal');
  g.round([[q * 0.4, y], [q * 0.52, y + h * 0.014]], 20); // prettier-ignore
  y += h * 0.014;
  const left = h - y, c = q * 0.52, tip = parasol ? 0.2 : 0; // prettier-ignore
  ink(g, 'spire');
  g.round(rings(c, c * 0.42, left * 0.42, 9, y, 0.6), 20);
  g.round([[c * 0.42, y + left * 0.42], [c * 0.5, y + left * 0.44], [c * 0.3, y + left * 0.47], [c * 0.36, y + left * 0.52], [c * 0.28, y + left * 0.66], [c * 0.1, y + left * (0.97 - tip)], [0.012, y + left * (1 - tip)]], 14); // prettier-ignore
  if (parasol) g.at(0, y + left * (0.94 - tip), 0, 0, 1, (g) => chattra(g, max(0.12, c * 0.9), left * (0.06 + tip), 5));
  return { r: R, w: w * 0.82 };
}
/** The lotus bud of Sukhothai: three square steps, a tall indented body, the bud on its cup of petals, a ringed spire */
export function lotusBud(g, h, { skin = 'brick', o, foot = 0.4 } = {}) {
  const ink = inker(skin, o), R = (h * foot) / 2; // prettier-ignore
  let y = 0;
  ink(g, 'base');
  for (const [w, k] of [[1, 0.035], [0.88, 0.035], [0.77, 0.04]]) (g.push().move(0, y, 0).courses(square(2 * R * w), step(h * k, 0)).pop(), (y += h * k)); // prettier-ignore
  g.push().move(0, y, 0).courses(square(2 * R * 0.6), lotus(h * 0.085, R * 0.075, { band: 1 })).pop(); // prettier-ignore
  y += h * 0.085;
  g.push().move(0, y, 0).courses(square(2 * R * 0.52), lotus(h * 0.075, R * 0.06, { band: 0 })).pop(); // prettier-ignore
  y += h * 0.075;
  // the body with its many corners, slightly drawn in upwards
  const b = R * 0.4, bh = h * 0.24, plan = indented(2, 3, 0.13); // prettier-ignore
  ink(g, 'body');
  g.push().move(0, y, 0).loft([[b * 1.12, 0], [b * 1.12, bh * 0.06], [b * 1.04, bh * 0.08], [b, bh * 0.14], [b * 0.93, bh * 0.76], [b * 0.99, bh * 0.8], [b * 0.99, bh * 0.84], [b * 0.94, bh * 0.86], [b * 1.05, bh * 0.92], [b * 1.05, bh]], plan, { lid: true }).pop(); // prettier-ignore
  // small gables at the corners under the bud
  y += bh;
  if (g.fine) {
    ink(g, 'petal');
    for (let i = 0; i < 4; i++) g.at(0, y, 0, i * 90, 1, (g) => { for (const x of [-0.72, 0, 0.72]) g.at(b * x, 0, b * 0.92, 0, 1, (g) => g.plate([[-b * 0.26, 0], [b * 0.26, 0], [b * 0.17, bh * 0.1], [0, bh * 0.2], [-b * 0.17, bh * 0.1]], 0, b * 0.1)); }); // prettier-ignore
  }
  const r = b * 0.84, l = h * 0.17; // prettier-ignore
  ink(g, 'petal');
  g.round([[r * 0.72, y], [r * 0.9, y + l * 0.14]], 24); // prettier-ignore
  ink(g, 'bell');
  g.round([[r * 0.74, y + l * 0.1], [r * 0.93, y + l * 0.2], [r * 1.02, y + l * 0.34], [r * 1.03, y + l * 0.46], [r * 0.96, y + l * 0.6], [r * 0.8, y + l * 0.74], [r * 0.58, y + l * 0.87], [r * 0.4, y + l * 0.96], [r * 0.34, y + l]], 36); // prettier-ignore
  y += l;
  const left = h - y;
  ink(g, 'spire');
  g.round(rings(r * 0.36, r * 0.17, left * 0.52, 8, y, 0.5), 16);
  g.round([[r * 0.17, y + left * 0.52], [r * 0.2, y + left * 0.55], [r * 0.12, y + left * 0.8], [0, h]], 10); // prettier-ignore
  return { r: R, body: b, y: { body: y - l - bh } };
}
/** The prang: a tower like an ear of corn. base: tiers it stands on; porches: how many sides have a porch with a door (the others a blind niche); khmer: broad and squat as at Phimai, else slender as at Bangkok */
export function prang(
  g,
  h,
  { skin = 'brick', o, slim = 0.5, base = 2, porches = 4, tiers = 7, trident = true, niche: fill } = {},
) {
  // slim 0: of Khmer build, 1: of Bangkok
  const ink = inker(skin, o), foot = 0.62 - 0.22 * slim, R = (h * foot) / 2, plan = (n) => indented(2, n, 0.1 + 0.02 * slim); // prettier-ignore
  let y = 0, r = R; // prettier-ignore
  const bh = h * (0.05 + 0.075 * slim);
  for (let i = 0; i < base; i++) {
    ink(g, 'base');
    g.push().move(0, y, 0).courses(scaled(plan(2), r * 0.93), lotus(bh, r * 0.07)).pop(); // prettier-ignore
    y += bh;
    r *= 0.86;
  }
  // the cell
  const w = r * 0.8, ch = h * (0.2 - 0.05 * slim), P3 = plan(3); // prettier-ignore
  ink(g, 'body');
  g.push().move(0, y, 0).loft([[w * 1.1, 0], [w * 1.1, ch * 0.06], [w * 1.03, ch * 0.09], [w * 1.0, ch * 0.16], [w * 0.98, ch * 0.8], [w * 1.04, ch * 0.85], [w * 1.04, ch * 0.9], [w * 1.12, ch * 0.95], [w * 1.12, ch]], P3, { lid: true }).pop(); // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.at(0, y, 0, i * 90, 1, (g) => {
      const d = i < porches ? w * 0.5 : w * 0.14;
      ink(g, 'niche');
      if (i < porches) {
        g.box(0, 0, w + d / 2, w * 0.9, ch * 0.66, d, { no: 'z' });
        porchRoof(g, w * 0.5, ch * 0.66, w * 0.9, w + d, ch * 0.62, ink);
      }
      g.at(0, 0, w + (i < porches ? d : 0), 0, 1, (g) =>
        niche(g, w * 0.72, ch * (i < porches ? 0.92 : 1), w * 0.16, { skin: ink, inside: fill }),
      );
    });
  y += ch;
  // tiers that swell and close, each with leaves standing on its cornice
  const left = h * (trident ? 0.95 : 1) - y, prof = (t) => (slim < 0.35 ? (1 - t ** 1.9) ** 0.72 : (1 - t ** 2.6) ** 0.62), W = w * 1.02; // prettier-ignore
  let at = 0;
  for (let i = 0; i < tiers; i++) {
    const k = 1 / tiers, t = at, th = left * 0.93 * k * (1.28 - 0.56 * (i / (tiers - 1))), a = W * max(0.18, prof(t)), b = W * max(0.14, prof(min(0.985, t + th / left))); // prettier-ignore
    ink(g, 'body');
    g.push().move(0, y, 0);
    g.loft([[a * 0.94, 0], [a * 0.92, th * 0.1], [(a + b) * 0.465, th * 0.6], [b * 0.99, th * 0.7], [b * 1.05, th * 0.78], [b * 1.05, th * 0.88], [b * 1.09, th * 0.92], [b * 1.09, th], [b * 0.9, th]], i > tiers - 3 ? plan(2) : P3, { lid: i === tiers - 1 }); // prettier-ignore
    if (g.shows(th * 0.35)) {
      ink(g, 'petal');
      // leaves: a large one in the middle of each side, smaller ones towards the corners
      for (let s = 0; s < 4; s++)
        g.at(0, 0, 0, s * 90, 1, (g) => {
          for (const [x, z, q] of g.fine ? [[0, 1, 1], [0.42, 0.97, 0.8], [-0.42, 0.97, 0.8], [0.72, 0.86, 0.72], [-0.72, 0.86, 0.72]] : [[0, 1, 1]]) g.at(a * x, 0, a * z * 0.97, 0, 1, (g) => leafOf(g, a * 0.3 * q, th * 0.82 * q, a * 0.07)); // prettier-ignore
        });
    }
    g.pop();
    y += th;
    at += th / left;
  }
  ink(g, 'petal');
  const e = W * 0.24;
  g.round([[e, y], [e * 1.08, y + e * 0.3], [e * 0.8, y + e * 0.75], [e * 0.3, y + e * 1.05], [0.02, y + e * 1.1]], 14); // prettier-ignore
  if (trident) {
    // the trident of many blades
    ink(g, 'tip');
    const s = h - y - e, b = y + e * 0.9; // prettier-ignore
    g.tube([[0, b, 0, s * 0.03], [0, h, 0, 0]], 5, { up: [0, 0, 1] }); // prettier-ignore
    if (g.shows(s * 0.12)) for (const k of [0.25, 0.5]) for (let i = 0; i < 4; i++) g.at(0, b + s * k * 0.8, 0, i * 90, 1, (g) => g.tube([[0, 0, 0, s * 0.022], [0, s * 0.03, s * 0.12, s * 0.022], [0, s * 0.3, s * 0.13, 0]], 4)); // prettier-ignore
  }
  return { r: R, cell: w, y: { cell: y } };
}
const leafOf = (g, w, h, t) => (g.close ? g.plate([[-w / 2, 0], [w / 2, 0], [w * 0.46, h * 0.4], [w * 0.22, h * 0.78], [0, h], [-w * 0.22, h * 0.78], [-w * 0.46, h * 0.4]], 0, t) : g.quad([-w / 2, 0, t], [w / 2, 0, t], [w * 0.05, h, 0], [-w * 0.05, h, 0], { E: false })); // prettier-ignore
export const antefix = leafOf;
// a barrel-like roof over a porch: closed in front, under a thick arch that rises to a point
function porchRoof(g, z0, y, w, z1, h, ink) {
  const n = g.sides(6, 3), a = w * 0.55, A = Array.from({ length: n + 1 }, (_, i) => [a * cos((i / n) * PI * 0.5) ** 0.8, y + h * sin((i / n) * PI * 0.5)]), all = [...A, ...A.slice(0, -1).reverse().map(([x, v]) => [-x, v])]; // prettier-ignore
  ink(g, 'niche');
  g.both((g) => { for (let i = 0; i < n; i++) g.quad([A[i][0], A[i][1], z1], [A[i][0], A[i][1], z0], [A[i + 1][0], A[i + 1][1], z0], [A[i + 1][0], A[i + 1][1], z1]); }); // prettier-ignore
  if (!g.fine) return void g.plate(all, z1 - w * 0.02, w * 0.04, { back: false });
  g.plate(all, z1 - w * 0.08, w * 0.04, { back: false });
  g.both((g) => g.quad([w * 0.45, y, z0], [a, y, z0], [a, y, z1], [w * 0.45, y, z1])); // under the eaves
  const T = w * 0.07, arch = A.map(([x, v], i) => { const c = cos((i / n) * PI * 0.5), q = sin((i / n) * PI * 0.5); return [[x + T * 0.5 * c, v + T * 0.5 * q + (i === n ? T * 1.6 : 0)], [max(0, x - T * c), v - T * q]]; }); // prettier-ignore
  const over = arch.map((q) => q[0]),
    under = arch.map((q) => q[1]),
    turn = (L) => L.map(([x, v]) => [-x, v]).reverse();
  g.plate([...over, ...turn(over.slice(0, -1)), ...turn(under.slice(0, -1)).reverse(), ...under.slice().reverse()], z1 - w * 0.02, w * 0.12); // prettier-ignore
}
/** The That of the north-east: a square base with a blind door on each side, and a tall four-sided body like a slender gourd, gilded flowers on white. */
export function that(g, h, { skin = 'wash', o, foot = 0.26, base = 0.24, flowers = true, parasol = true } = {}) {
  const ink = inker(skin, { age: 0.12, ...o }), R = (h * foot) / 2; // prettier-ignore
  let y = 0;
  ink(g, 'base');
  g.courses(square(2 * R), stack([step(h * 0.012, R * 0.12)], [step(h * 0.012, R * 0.05)])); // prettier-ignore
  y += h * 0.024;
  for (const k of [0.62, 0.38]) {
    const w = R * (k > 0.5 ? 0.92 : 0.8), t = h * base * k; // prettier-ignore
    ink(g, 'base');
    g.push().move(0, y, 0).courses(square(2 * w), [[R * 0.06, 0], [R * 0.06, t * 0.06], [0, t * 0.1], [0, t * 0.8], [R * 0.03, t * 0.84], [R * 0.03, t * 0.88], [R * 0.09, t * 0.95], [R * 0.09, t]]).pop(); // prettier-ignore
    if (g.shows(w * 0.1))
      for (let i = 0; i < 4; i++)
        g.at(0, y, 0, i * 90, 1, (g) => {
          // prettier-ignore
          g.ink(flowers ? 'kanok' : 'carved', undefined, { age: 0.15, glow: 0.9 });
          g.both((g) => g.box(w * 0.84, t * 0.1, w, w * 0.16, t * 0.72, w * 0.05)); // carved corner posts
          g.box(0, t * 0.1, w, w * 0.62, t * 0.62, w * 0.05);
          g.ink('door', undefined, { age: 0.2, glow: 0.8 }).box(0, t * 0.1, w + w * 0.03, w * 0.4, t * 0.52, w * 0.03);
          g.ink(flowers ? 'gold' : 'carved', undefined, { glow: 0.9 }).at(0, t * 0.7, w + 0.02, 0, 1, (g) => leafOf(g, w * 0.7, t * 0.24, w * 0.05)); // prettier-ignore
        });
    y += t;
  }
  // the gourd: narrow foot, a swell, then the long draw up to the shoulder and the spire
  const b = R * 0.66, l = h * 0.5; // prettier-ignore
  const B = [[0.86, 0], [0.98, 0.03], [1.06, 0.075], [1.05, 0.12], [0.93, 0.19], [0.84, 0.25], [0.79, 0.33], [0.73, 0.5], [0.655, 0.7], [0.56, 0.87], [0.5, 0.96], [0.46, 1]]; // prettier-ignore
  ink(g, 'bell');
  g.push().move(0, y, 0).loft(B.map(([a, k]) => [a * b, k * l]), indented(2, 1, 0.1)).pop(); // prettier-ignore
  if (flowers && g.shows(b * 0.15)) {
    // gilded stucco: a climbing plant up each face, and a border along its edges
    const f = (k) => { for (let i = 0; i + 1 < B.length; i++) if (k <= B[i + 1][1]) return B[i][0] + ((B[i + 1][0] - B[i][0]) * (k - B[i][1])) / (B[i + 1][1] - B[i][1]); return B[11][0]; }; // prettier-ignore
    for (let i = 0; i < 4; i++)
      g.at(0, y, 0, i * 90, 1, (g) => {
        // prettier-ignore
        g.ink('kanok', undefined, { age: 0.12, glow: 1 });
        const n = g.sides(12, 5),
          e = b * 0.012;
        for (let j = 0; j < n; j++) {
          const p = 0.03 + (0.93 * j) / n, q = 0.03 + (0.93 * (j + 1)) / n, W = (k) => f(k) * b * 0.34 * (1 - k * 0.55); // prettier-ignore
          g.quad(
            [-W(p), p * l, f(p) * b + e],
            [W(p), p * l, f(p) * b + e],
            [W(q), q * l, f(q) * b + e],
            [-W(q), q * l, f(q) * b + e],
            { E: false },
          );
        }
      });
  }
  y += l;
  const left = h - y;
  g.ink('gold', undefined, { age: 0.15, glow: 1 });
  g.push().move(0, y, 0).courses(square(b * 0.9), lotus(left * 0.12, b * 0.1, { band: 0 })).pop(); // prettier-ignore
  y += left * 0.12;
  const s = h - y;
  g.push().move(0, y, 0).loft([[b * 0.36, 0], [b * 0.44, s * 0.05], [b * 0.42, s * 0.1], [b * 0.3, s * 0.2], [b * 0.22, s * 0.34], [b * 0.12, s * 0.6], [b * 0.05, s * 0.78]], square(2)).pop(); // prettier-ignore
  if (parasol) g.at(0, y + s * 0.68, 0, 0, 1, (g) => chattra(g, b * 0.42, s * 0.32, 5));
  return { r: R };
}
/** The chedi of Srivijaya, as at Chaiya: a square cell with porches, two roofs that draw in with a small chedi on every corner, an eight-sided bell */
export function srivijaya(g, h, { skin = 'wash', o, foot = 0.52 } = {}) {
  const ink = inker(skin, { age: 0.3, ...o }), R = (h * foot) / 2; // prettier-ignore
  let y = 0;
  ink(g, 'base');
  g.courses(indented(2 * R * 0.92, 1, 0.1), lotus(h * 0.09, R * 0.08));
  y += h * 0.09;
  let w = R * 0.62;
  for (const [t, k] of [
    [0.24, 1],
    [0.13, 0.74],
    [0.1, 0.55],
  ]) {
    // prettier-ignore
    const H = h * t, a = w * k; // prettier-ignore
    ink(g, 'body');
    g.push().move(0, y, 0);
    g.courses(k === 1 ? indented(2 * a, 1, 0.14) : square(2 * a), [[a * 0.08, 0], [a * 0.08, H * 0.06], [0, H * 0.1], [0, H * 0.78], [a * 0.05, H * 0.82], [a * 0.05, H * 0.86], [a * 0.14, H * 0.93], [a * 0.14, H]]); // prettier-ignore
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        if (k === 1)
          (ink(g, 'niche'),
            g.box(0, 0, a * 1.2, a * 0.9, H * 0.6, a * 0.45),
            porchRoof(g, a * 0.8, H * 0.6, a * 0.9, a * 1.42, H * 0.34, ink));
        g.at(0, 0, a * (k === 1 ? 1.43 : 1), 0, 1, (g) => niche(g, a * (k === 1 ? 0.8 : 0.5), H * 0.84, a * 0.1, { skin: ink }));
        if (g.fine) g.at(a * 0.98, H, a * 0.98, 0, 1, (g) => chedi(g, h * 0.11 * (0.6 + k * 0.4), { skin: ink, terraces: 0, base: 'square', ringCount: 4 })); // prettier-ignore
      });
    g.pop();
    y += H;
  }
  const r = w * 0.44, bh = h * 0.12; // prettier-ignore
  ink(g, 'petal');
  g.round([[r * 0.86, y], [r, y + h * 0.018]], 24); // prettier-ignore
  y += h * 0.018;
  ink(g, 'bell');
  g.push().move(0, y, 0).turn(22.5).loft(bellShape(r * 0.98, bh, 0.42, 0, 0.2), polygon(1, 8)).pop(); // prettier-ignore
  y += bh;
  const left = h - y;
  g.ink('gold', undefined, { age: 0.2, glow: 0.9 });
  g.round([[r * 0.5, y], [r * 0.6, y + left * 0.04], [r * 0.45, y + left * 0.08], ...rings(r * 0.42, r * 0.16, left * 0.5, 9, y + left * 0.08, 0.55), [r * 0.1, y + left * 0.8]], 18); // prettier-ignore
  g.at(0, y + left * 0.72, 0, 0, 1, (g) => chattra(g, r * 0.34, left * 0.28, 4));
  return { r: R };
}
void [round, hypot];
