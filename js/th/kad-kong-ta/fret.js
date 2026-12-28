// Fretwork as the carpenters of the teak time sawed it: lace under the eaves, spandrels between posts, a fan in the gable, turned balusters.
// Near by every hole is cut; further off the lace is one strip of the kit's pierced carving. Everything hangs from y = 0 or stands on it, in the plane z = 0.
const { sin, cos, PI, round, max, hypot, atan2 } = Math;
const ring = (x, y, r, n, ry = r, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * 2 * PI; return [x + r * cos(a), y + ry * sin(a)]; }); // prettier-ignore
const drop = (x, y, w, h) => [[x, y - h], [x + w * 0.42, y - h * 0.62], [x + w * 0.5, y - h * 0.3], [x, y], [x - w * 0.5, y - h * 0.3], [x - w * 0.42, y - h * 0.62]]; // prettier-ignore
/** lace that hangs w wide and h deep; ink() sets the colour; under: people walk below it and see its back */
export function lace(g, ink, w, h = 0.42, kind = 0, under = false, t = 0.035) {
  if (!g.close) {
    ink(g.fine ? 'lattice' : 'teak');
    g.quad([-w / 2, -h * 0.86, 0], [w / 2, -h * 0.86, 0], [w / 2, 0, 0], [-w / 2, 0, 0]);
    return;
  }
  ink('teak');
  const n = max(2, round(w / (h * 0.95))), b = w / n; // prettier-ignore
  // four teeth to a board, so that a long eave is not one shape of a thousand corners
  for (let k = 0; k < n; k += 4) {
    const m = Math.min(4, n - k), x0 = -w / 2 + k * b, low = [], holes = []; // prettier-ignore
    for (let i = 0; i < m; i++) {
      const c = x0 + (i + 0.5) * b, q = b / 2; // prettier-ignore
      if (kind === 0) low.push([c - q, -h * 0.45], [c - q * 0.62, -h * 0.55], [c - q * 0.5, -h * 0.78], [c - q * 0.18, -h * 0.84], [c, -h], [c + q * 0.18, -h * 0.84], [c + q * 0.5, -h * 0.78], [c + q * 0.62, -h * 0.55]); // prettier-ignore
      else if (kind === 1) for (let j = 0; j < 6; j++) low.push([c - q + (j / 6) * b, -h * (0.5 + 0.42 * sin((j / 6) * PI))]);
      else low.push([c - q, -h * 0.5], [c - q * 0.5, -h * 0.5], [c - q * 0.34, -h * 0.72], [c, -h], [c + q * 0.34, -h * 0.72], [c + q * 0.5, -h * 0.5]); // prettier-ignore
      holes.push(kind === 1 ? ring(c, -h * 0.56, h * 0.17, g.thrift ? 6 : 8) : drop(c, -h * 0.3, h * 0.3, h * 0.44));
      if (kind !== 1) holes.push(ring(c - q * 0.72, -h * 0.26, h * 0.085, 6), ring(c + q * 0.72, -h * 0.26, h * 0.085, 6));
      else holes.push(drop(c - q * 0.66, -h * 0.14, h * 0.13, h * 0.26), drop(c + q * 0.66, -h * 0.14, h * 0.13, h * 0.26)); // prettier-ignore
    }
    // on a phone the face to the street, without the sawn edges: nobody makes out the thickness of the board there
    g.plate([[x0 + m * b, 0], [x0, 0], ...low, [x0 + m * b, -h * (kind ? 0.5 : 0.45)]], 0, g.thrift ? 0.012 : t, { holes, rim: !g.thrift, back: under || !g.thrift }); // prettier-ignore
  }
}
/** the arch of boards between two posts, w apart, its foot h below the beam */
export function spandrel(g, ink, w, h = 0.75, kind = 0) {
  if (!g.fine) return;
  const n = g.sides(12, 6), a = w / 2, thin = 0.11; // prettier-ignore
  const low = Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * PI; return [-a * cos(q), -h + (h - thin) * sin(q) ** 0.75]; }); // prettier-ignore
  ink('teak');
  const holes = [];
  if (g.close)
    for (const s of [-1, 1]) {
      const c = s * (a - h * 0.2), k = h * 0.14; // prettier-ignore
      if (h < 0.4) continue;
      holes.push(ring(c, -h * 0.26, k * 0.8, 8));
      if (kind) holes.push(ring(c - s * h * 0.3, -h * 0.19, k * 0.42, 6), ring(c + s * h * 0.05, -h * 0.55, k * 0.42, 6));
      else holes.push(drop(c - s * h * 0.29, -h * 0.13, k * 0.8, k * 1.1), drop(c + s * h * 0.06, -h * 0.44, k * 0.7, k * 1.9));
    }
  g.plate([[a, 0], [-a, 0], ...low], 0, 0.04, { holes, back: !g.thrift });
  if (g.close) g.box(0, -h * 0.52, 0, 0.05, h * 0.42, 0.05).ball(0, -h * 0.55, 0, 0.055, 0.065, 0.055, 7); // prettier-ignore
}
/** a fan of rays over a half round, for a gable or over a door; r high */
export function fan(g, ink, r, rays = 9) {
  ink('teak');
  const n = g.close ? rays : 5;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * PI, w = (r * PI) / n / 3.4, c = cos(a), s = sin(a), r0 = r * 0.27; // prettier-ignore
    g.plate([[r0 * c + w * 0.35 * s, r0 * s - w * 0.35 * c], [r * 0.86 * c + w * s, r * 0.86 * s - w * c], [r * 0.96 * c, r * 0.96 * s], [r * 0.86 * c - w * s, r * 0.86 * s + w * c], [r0 * c - w * 0.35 * s, r0 * s + w * 0.35 * c]], 0, 0.03); // prettier-ignore
  }
  const bow = (q, t) => g.tube(Array.from({ length: g.sides(14, 7) + 1 }, (_, i, l = g.sides(14, 7)) => [q * cos((i / l) * PI), q * sin((i / l) * PI), 0.02, t]), 4); // prettier-ignore
  bow(r * 0.25, 0.03);
  bow(r, 0.04);
}
/** a rail with turned balusters, w long, standing on y = 0 */
export function rail(g, ink, w, h = 0.86, kind = 0) {
  ink('teak');
  g.box(0, h - 0.07, 0, w, 0.07, 0.1).box(0, 0.08, 0, w, 0.05, 0.07);
  if (!g.fine) return void g.box(0, 0.13, 0, w, h - 0.2, 0.02);
  const n = max(2, round(w / (g.close ? 0.17 : 0.36)));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    if (!g.close) g.box(x, 0.13, 0, 0.07, h - 0.2, 0.04, { no: 'yY' });
    else if (kind === 0)
      g.at(x, 0.13, 0, 0, 1, (g) => g.round([[0.022, 0], [0.034, 0.05], [0.02, 0.1], [0.042, 0.24], [0.036, 0.34], [0.018, 0.48], [0.034, 0.56], [0.022, h - 0.2]].filter((_, i) => !g.thrift || (i !== 4 && i !== 1)), g.thrift ? 3.5 : 6)); // prettier-ignore
    else {
      // flat boards sawn to a waist, with a hole
      const y = 0.13, k = h - 0.2, q = 0.068; // prettier-ignore
      g.plate([[x - q, y], [x + q, y], [x + q, y + k * 0.2], [x + q * 0.42, y + k * 0.34], [x + q, y + k * 0.55], [x + q, y + k * 0.75], [x + q * 0.5, y + k], [x - q * 0.5, y + k], [x - q, y + k * 0.75], [x - q, y + k * 0.55], [x - q * 0.42, y + k * 0.34], [x - q, y + k * 0.2]], 0, g.thrift ? 0.012 : 0.025, { holes: [ring(x, y + k * 0.65, 0.026, 6)], rim: !g.thrift, back: !g.thrift }); // prettier-ignore
    }
  }
}
/** lace along the slope of a gable, from a = [x, y] up to b */
export function barge(g, ink, a, b, z, h = 0.36, kind = 1) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), t = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; // prettier-ignore
  g.push().move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z).roll(t); // prettier-ignore
  ink('teak');
  g.box(0, -0.13, 0, l, 0.16, 0.06);
  g.move(0, -0.12, 0.005);
  lace(g, ink, l, h, kind);
  g.pop();
}
