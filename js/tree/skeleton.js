// How a tree grows: leaves want light, so points are strewn where the crown will be, and the wood grows toward them (space colonisation: every
// point pulls at the nearest bit of wood, which puts out a step toward all that pull at it; a point that has been reached pulls no more).
// Then the wood gets its thickness from what it carries (da Vinci's rule: the sections of all branches together are the section of the stem).
import { add, mul, len, unit, mix, clamp, smooth, lerp, UP, TAU } from './maths.js';
/**
 * stem:   [{ p, up }] wood that is there before the growth begins: the trunk, the first limbs. up: index of the node it stands on, -1 for the first
 * points: where the leaves want to be. o: step (metres), keep (0..1 how much a shoot holds its direction), rise (pull upward), reach, kill (metres)
 * -> nodes [{ p, up, kids, r, d }]
 */
export function colonise(stem, points, o) {
  const N = stem.map((n) => ({ p: n.p, up: n.up, kids: [], d: n.up < 0 ? UP : unit(add(n.p, stem[n.up].p, -1)), shy: n.shy }));
  N.forEach((n, i) => n.up >= 0 && N[n.up].kids.push(i));
  const m = points.length,
    near = new Int32Array(m).fill(-1),
    dist = new Float32Array(m).fill(1e9),
    pull = [];
  let fresh = 0;
  const { step, keep = 0.6, rise = 0, reach = 1e9, kill = step * 1.3, turns = 200 } = o;
  const look = (from) => {
    for (let i = 0; i < m; i++) {
      if (dist[i] < 0) continue;
      const p = points[i];
      let d = dist[i],
        b = near[i];
      for (let j = from; j < N.length; j++) {
        const q = N[j].p,
          x = p[0] - q[0],
          y = p[1] - q[1],
          z = p[2] - q[2];
        let e = Math.sqrt(x * x + y * y + z * z);
        if (N[j].shy) e *= N[j].shy; // the trunk below the crown lets others go first
        if (e < d) {
          d = e;
          b = j;
        }
      }
      near[i] = b;
      dist[i] = d < kill ? -1 : d;
    }
  };
  look(0);
  for (let t = 0; t < turns; t++) {
    fresh = N.length;
    pull.length = 0;
    const at = new Map();
    for (let i = 0; i < m; i++) {
      if (dist[i] < 0 || dist[i] > reach) continue;
      const b = near[i],
        v = unit(add(points[i], N[b].p, -1));
      const s = at.get(b);
      if (s) {
        s[0] += v[0];
        s[1] += v[1];
        s[2] += v[2];
        s[3]++;
      } else at.set(b, [...v, 1]);
    }
    if (!at.size) break;
    for (const [b, s] of at) {
      const n = N[b];
      if (n.kids.length > 2) {
        // full: what still pulls here has to look elsewhere, or is given up
        for (let i = 0; i < m; i++) if (near[i] === b) dist[i] = -1;
        continue;
      }
      const v = unit([s[0], s[1], s[2]]),
        d = unit(add(add(v, n.d, keep), UP, rise)),
        p = add(n.p, d, step);
      // two that go the same way are one
      if (n.kids.some((k) => len(add(N[k].p, p, -1)) < step * 0.45)) {
        for (let i = 0; i < m; i++) if (near[i] === b && Math.abs(dist[i]) < step * 2.2) dist[i] = -1;
        if (s[3] < 2) continue;
        d[1] += 0.3;
        const q = add(n.p, unit(d), step);
        if (n.kids.some((k) => len(add(N[k].p, q, -1)) < step * 0.45)) {
          for (let i = 0; i < m; i++) if (near[i] === b) dist[i] = -1;
          continue;
        }
        n.kids.push(N.length);
        N.push({ p: q, up: b, kids: [], d: unit(d) });
        continue;
      }
      n.kids.push(N.length);
      N.push({ p, up: b, kids: [], d });
    }
    if (N.length === fresh) break;
    look(fresh);
  }
  return N;
}
/** takes the zigzag of the steps out of the limbs; the first `keep` nodes stay */
export function calm(N, turns = 2, first = 1) {
  for (let t = 0; t < turns; t++) {
    const Q = N.map((n, i) => {
      if (i < first || !n.kids.length) return n.p;
      let k = n.kids[0];
      for (const c of n.kids) if ((N[c].w || 0) > (N[k].w || 0)) k = c; // along the stronger child
      return mix(n.p, mix(N[n.up].p, N[k].p, 0.5), 0.55);
    });
    N.forEach((n, i) => (n.p = Q[i]));
  }
  for (const n of N) if (n.up >= 0) n.d = unit(add(n.p, N[n.up].p, -1));
}
/** thickness: tip is the radius of a last twig, foot that of the trunk; power 2 is da Vinci's rule, trees come out at 2 to 2.6 */
export function thicken(N, { tip = 0.008, foot, power = 2.3 }) {
  for (let i = N.length - 1; i >= 0; i--) {
    const n = N[i];
    n.w = 1; // twigs carried
    let s = 0;
    for (const k of n.kids) {
      s += N[k].r ** power;
      n.w += N[k].w;
    }
    n.r = n.kids.length ? Math.pow(s, 1 / power) + 0.0004 : tip;
  }
  // the whole is drawn to the girth asked for, the more the thicker the wood
  const have = N[0].r,
    e = Math.log(foot / tip) / Math.log(Math.max(have / tip, 1.01));
  for (const n of N) n.r = tip * Math.pow(n.r / tip, e);
}
/** cuts the tree into limbs, each along its strongest child -> [{ at: [node...], from: node it leaves or -1 }], thick ones first */
export function limbsOf(N) {
  const out = [],
    go = [[0, -1]];
  while (go.length) {
    const [i, from] = go.pop(),
      at = [];
    for (let j = i; j >= 0;) {
      at.push(j);
      const K = N[j].kids.slice().sort((a, b) => N[b].r - N[a].r || N[b].w - N[a].w);
      for (const k of K.slice(1)) go.push([k, j]);
      j = K.length ? K[0] : -1;
    }
    out.push({ at, from });
  }
  return out.sort((a, b) => N[b.at[0]].r - N[a.at[0]].r);
}
export { add, mul, len, unit, mix, clamp, smooth, lerp, TAU };
