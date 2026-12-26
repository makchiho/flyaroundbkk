// Where roads cross the railway on the ground, for the workers that lay the map's roads: they come up to the rails and meet them level.
//   await pins(E0, N0, E1, N1, H)   [[east, north, height of the asphalt, half the length that is level], ...]; H: js/land/height.js
import { readLines } from './lines.js';
import { KNOT, ready, knot, railTop } from './grade.js';
const files = new URL('./data/', import.meta.url),
  read = (n) =>
    fetch(new URL(n, files)).then((r) => {
      if (!r.ok) throw new Error(n + ' ' + r.status);
      return r.arrayBuffer();
    });
export const UNDER = 0.03; // the asphalt below the top of the rails
let all = null;
export async function pins(E0, N0, E1, N1, H) {
  const lines = await (all ??= readLines(read)),
    out = [],
    P = [0, 0, 0, 0, 0];
  for (const l of lines) {
    const [a, b, c, d] = l.box;
    if (l.city || !l.cross.length || E1 < a || E0 > c || N1 < b || N0 > d) continue;
    await l.load(read);
    const knots = (l.knots ??= new Map());
    for (const [s, deg, w] of l.cross) {
      if (l.shares && s < l.shares[1]) continue;
      l.course.at(s, P);
      const [E, N] = P;
      if (E < E0 || E > E1 || N < N0 || N > N1) continue;
      const k = Math.floor(s / KNOT);
      for (const i of [k, k + 1])
        if (!knots.has(i)) {
          await ready(l, i, H);
          knots.set(i, knot(l, i, H));
        }
      const h = (i) => knots.get(i);
      // whoever wants the land itself (the end of the line to Nam Tok) is far from any road
      h.land = (line, x) => (line.course.at(x, P), H.at(P[0], P[1]));
      const turn = (Math.max(28, Math.min(152, deg)) * Math.PI) / 180;
      out.push([E, N, railTop(l, s, h) - UNDER, (l.apart(s) + 1.7) / Math.sin(turn) + (w / 2) * Math.abs(1 / Math.tan(turn))]);
    }
  }
  return out;
}
