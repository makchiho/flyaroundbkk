// The plan of a pier made of rectangles [x0, x1, z0, z1] that touch but do not overlap. Without three.js, for place.js.
/** its edges, each once: x, z, x, z, the open side towards the land (z 0) left out; gaps: [x0, x1, z0, z1] where nothing stands, for steps */
export function edges(FLOORS, land = 0, gaps = []) {
  const inside = (x, z) => FLOORS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d),
    out = [];
  for (const [a, b, c, d] of FLOORS)
    for (const [x0, z0, x1, z1, nx, nz] of [
      [a, c, a, d, -1, 0],
      [b, d, b, c, 1, 0],
      [a, d, b, d, 0, 1],
      [b, c, a, c, 0, -1],
    ]) {
      // prettier-ignore
      const up = nx !== 0,
        cuts = [...new Set([up ? z0 : x0, up ? z1 : x1, ...FLOORS.flatMap((f) => (up ? [f[2], f[3]] : [f[0], f[1]]))])]
          .filter((v) => v >= Math.min(up ? z0 : x0, up ? z1 : x1) && v <= Math.max(up ? z0 : x0, up ? z1 : x1))
          .sort((p, q) => p - q);
      if (up ? z0 > z1 : x0 > x1) cuts.reverse();
      let from = cuts[0];
      for (let i = 0; i + 1 < cuts.length; i++) {
        const m = (cuts[i] + cuts[i + 1]) / 2,
          shut = up ? inside(x0 + nx * 0.2, m) || inside(x0 + nx * 0.2, m) : inside(m, z0 + nz * 0.2);
        if (shut || (z0 === land && z1 === land)) from = cuts[i + 1];
        else if (
          i + 2 === cuts.length ||
          (up ? inside(x0 + nx * 0.2, (cuts[i + 1] + cuts[i + 2]) / 2) : inside((cuts[i + 1] + cuts[i + 2]) / 2, z0 + nz * 0.2))
        )
          // prettier-ignore
          (out.push(up ? [x0, from, x0, cuts[i + 1]] : [from, z0, cuts[i + 1], z0]), (from = cuts[i + 1]));
      }
    }
  return gaps.reduce((all, g) => all.flatMap((e) => cut(e, g)), out);
}
// an edge without what lies in the gap
function cut(e, [a, b, c, d]) {
  const [x0, z0, x1, z1] = e,
    up = x0 === x1,
    [lo, hi] = up ? [c, d] : [a, b];
  if (up ? x0 < a || x0 > b : z0 < c || z0 > d) return [e];
  const [p, q] = up ? [z0, z1] : [x0, x1],
    on = p < q ? [[p, Math.min(q, lo)], [Math.max(p, hi), q]] : [[p, Math.max(q, hi)], [Math.min(p, lo), q]]; // prettier-ignore
  return on.filter(([m, n]) => (p < q ? n - m > 0.05 : m - n > 0.05)).map(([m, n]) => (up ? [x0, m, x1, n] : [m, z0, n, z1]));
}
