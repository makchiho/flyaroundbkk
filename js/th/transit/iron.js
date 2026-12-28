// What the city's trains run on: the viaducts of the map are bare slabs, so here are the rails on their plinths with the third rail that gives the current,
// and the beams of the monorails. A stretch at a time, as a Shape round its middle. Runs in Node and off the page.
//   iron({ mono, tracks: [[x, y, z, x, y, z ...] a point every ten metres, y the top of the rail], inner: [side of the other track, +1 left, -1 right], narrow: the metre gauge of the railway, no third rail })
import { Shape } from './shape.js';
import { K } from './kinds.js';
const GAUGE = 0.7535, // from the middle to a rail
  DECK = -0.37; // the slab below the top of the rail, and a little into it
/** of line l from a to b: what iron() wants, and the middle; made: a stretch whose rails somebody else has laid */
export function bedOf(l, a, b, STEP = 10, lie = (x, way) => l.lie(x, way), made = (x) => l.made(x)) {
  const Q = [0, 0, 0, 0, 0],
    A = [0, 0, 0, 0, 0];
  l.course.at((a + b) / 2, A);
  const tracks = [],
    inner = [];
  for (const way of [1, -1]) {
    let P = [];
    const end = () => (P.length > 3 && (tracks.push(P), inner.push(-way)), (P = []));
    for (let s = a; s < b + STEP - 0.01; s += STEP) {
      const x = Math.min(s, b, l.len),
        [o, h] = lie(x, way);
      if (h < 1 || made(x)) {
        end();
        continue;
      }
      l.course.at(x, Q);
      P.push(Q[0] - Q[3] * o - A[0], h, -(Q[1] + Q[2] * o - A[1]));
    }
    end();
  }
  return tracks.length ? { E: A[0], N: A[1], how: { mono: l.kind === 'mono', tracks, inner } } : null;
}
export function iron({ mono, narrow, tracks, inner }) {
  const S = new Shape();
  tracks.forEach((P, t) => {
    const n = P.length / 3,
      // square to the track at each point, to the left
      L = Array.from({ length: n }, (_, i) => {
        const a = Math.max(0, i - 1) * 3,
          b = Math.min(n - 1, i + 1) * 3,
          x = P[b] - P[a],
          z = P[b + 2] - P[a + 2],
          l = Math.hypot(x, z) || 1;
        return [z / l, -x / l];
      }),
      at = (i, left, up) => [P[i * 3] + L[i][0] * left, P[i * 3 + 1] + up, P[i * 3 + 2] + L[i][1] * left],
      // a bar with a flat top: from left - w to left + w, from low to high
      bar = (i, left, w, low, high, sides = true) => {
        const s0 = i * 10,
          s1 = s0 + 10,
          p = (o, up) => [at(i, left + o, up), at(i + 1, left + o, up)],
          [a, a1] = p(w, high),
          [b, b1] = p(-w, high),
          [c, c1] = p(w, low),
          [d, d1] = p(-w, low),
          h = high - low;
        S.face([b, b1, a1, a], [[s0, 0], [s1, 0], [s1, 2 * w], [s0, 2 * w]]); // prettier-ignore
        if (sides) S.face([a, a1, c1, c], [[s0, h], [s1, h], [s1, 0], [s0, 0]]).face([d, d1, b1, b], [[s0, 0], [s1, 0], [s1, h], [s0, h]]); // prettier-ignore
      };
    for (let i = 0; i + 1 < n; i++) {
      if (mono) {
        S.ink(K.concrete, 0xb9b6ad, { light: 0.2 });
        bar(i, 0, 0.42, DECK, 0);
        // the rubber leaves two dark tracks
        S.ink(K.concrete, 0x77756f);
        for (const o of [0.2, -0.2]) bar(i, o, 0.09, 0.004, 0.004, false);
        continue;
      }
      const g = narrow ? 0.5335 : GAUGE;
      for (const r of [g, -g]) {
        S.ink(K.concrete, 0xa5a29a, { light: 0.1 });
        bar(i, r, 0.21, DECK, -0.155);
        S.ink(K.rail, 0x4d3527);
        bar(i, r, 0.036, -0.155, -0.001);
        S.ink(K.rail, 0xa8a49c, { more: 1 });
        bar(i, r, 0.034, 0, 0, false);
      }
      if (narrow) continue;
      S.ink(K.paint, 0xcfc9b4, { light: 0.2 });
      bar(i, inner[t] * 1.38, 0.07, 0.06, 0.2);
    }
  });
  return S;
}
