// Aeroplanes and what else flies. y = 0 at the wheels (skids, feet, the floor of the basket), x forward from the main wheels, z to the right.
// make(lod) -> Shape. Pure sums, runs in Node.
import { Shape } from './shape.js';
import { K } from './kinds.js';
const DARK = 0x1d1e20,
  GREY = 0xb9bec2,
  TAU = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
/** a lamp that is seen from far away; when: see lamp() in skin.js; phase 0..1 */
export function lamp(S, x, y, z, colour, size, when, phase = 0) {
  S.ink(K.glow, colour, { seed: when, more: Math.round(size * 50), light: phase });
  S.face([[x, y, z], [x, y, z], [x, y, z], [x, y, z]], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [0, 1, 0]); // prettier-ignore
}
// A round body: rows [x, radius, height of the middle, how high it is against its width]
function body(S, rows, n, ink) {
  const ring = ([x, r, y, tall = 1]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      return [x, y + Math.sin(a) * r * tall, -Math.cos(a) * r];
    });
  S.ink(...ink);
  S.loft(rows.map(ring), { sharp: 0.3 });
}
// A wing, a tail plane or (stand: true) a fin: stations from the root to the tip, [x of the front edge, y, z, chord, thickness]
const FOIL = [[0, 0], [0.03, 0.5], [0.13, 0.86], [0.35, 1], [0.68, 0.62], [1, 0.02], [0.68, -0.32], [0.35, -0.55], [0.13, -0.5], [0.03, -0.3]]; // prettier-ignore
const LESS = [FOIL[0], FOIL[2], FOIL[4], FOIL[5], FOIL[7]];
function wing(S, rows, side, lod, stand = false, F = lod ? LESS : FOIL, tip = true) {
  const R = rows.map(([x, y, z, c, t]) =>
      F.map(([u, v]) => (stand ? [x - u * c, y, z + (v - (v > 0 ? 0.2 : -0.2)) * t * side] : [x - u * c, y + v * t, z * side])),
    ),
    flip = stand ? side < 0 : side > 0;
  S.loft(R, { sharp: 0.55, flip: !flip });
  const end = R[R.length - 1];
  if (tip) S.face(flip ? end : [...end].reverse());
}
// The wing as one sees it from a window: flaps behind it that go down, and plates on its back that stand up when it has touched the ground. How far, is told
// by the second number of iC, see skin.js: seed 2 the flaps, 3 the plates
const CUT = [[0, 0], [0.03, 0.5], [0.13, 0.86], [0.35, 1], [0.68, 0.62], [0.735, 0.51], [0.735, -0.26], [0.68, -0.32], [0.35, -0.55], [0.13, -0.5], [0.03, -0.3]], // prettier-ignore
  TAIL = [[0.74, 0.5], [0.87, 0.27], [1, 0.02], [0.87, -0.12], [0.74, -0.25]]; // prettier-ignore
function fine(S, rows, grey) {
  // the place of the wing z metres from the middle
  const at = (z) => {
    const i = z < rows[1][2] ? 0 : 1,
      [a, b] = [rows[i], rows[i + 1]],
      k = (z - a[2]) / (b[2] - a[2]);
    return a.map((v, n) => mix(v, b[n], k));
  };
  const outer = 11.2,
    top = (z, u) => {
      const [x, y, , c, t] = at(z);
      return [x - u * c, y + (0.62 + ((0.68 - u) / 0.33) * 0.38) * t, z];
    };
  for (const s of [1, -1]) {
    S.ink(K.hull, grey);
    wing(S, [rows[0], rows[1], at(outer)], s, 0, false, CUT, false);
    wing(S, [at(outer), rows[2]], s, 0);
    const [x, y, z, c, t] = at(outer);
    S.face(s > 0 ? TAIL.map(([u, v]) => [x - u * c, y + v * t, z]).reverse() : TAIL.map(([u, v]) => [x - u * c, y + v * t, -z])); // prettier-ignore
    // two flaps, each about its own front edge
    for (const [z0, z1] of [
      [2.15, 6.35],
      [6.43, outer - 0.05],
    ]) {
      S.ink(K.flap, 0xc4c9cd, { seed: 2, more: 128 + Math.round(0.62 / 0.02) });
      const Z = [z0, z1].map(at),
        ring = ([x, y, z, c, t]) => TAIL.map(([u, v]) => [x - u * c, y + v * t, s * z]),
        off = ([x, , , c, t], [u, v]) => [-(u - 0.74) * c, (v - 0.1) * t],
        rings = Z.map(ring);
      S.loft(rings, { sharp: 0.55, flip: s < 0, uv: (r, i) => [[0, i], [0, (i + 1) % 5], [1, (i + 1) % 5], [1, i]].map(([a, j]) => off(Z[a], TAIL[j])) }); // prettier-ignore
      Z.forEach((q, n) => {
        const f = rings[n],
          o = TAIL.map((p) => off(q, p)),
          back = n === 1 ? s > 0 : s < 0;
        S.face(back ? [...f].reverse() : f, back ? o.reverse() : o);
      });
      // what carries them, in long drops under the wing
      S.ink(K.hull, grey);
      const [x, y, zz, c, t] = at((z0 + z1) / 2);
      S.put(0, 0, s * zz, 0, () => body(S, [[x - c * 1.12, 0.02, y - t * 0.3], [x - c * 0.95, 0.12, y - t * 0.42], [x - c * 0.7, 0.17, y - t * 0.55], [x - c * 0.45, 0.02, y - t * 0.5]], 8, [K.hull, grey])); // prettier-ignore
    }
    // five plates in front of them
    for (let i = 0; i < 5; i++) {
      const z0 = 2.9 + i * 1.62,
        z1 = z0 + 1.56,
        A = [top(z0, 0.6), top(z1, 0.6), top(z1, 0.725), top(z0, 0.725)],
        o = [A[0], A[1], A[1], A[0]],
        up = (d) => A.map(([x, y, z]) => [x, y + d, s * z]),
        S2 = (d) => A.map((p, n) => [p[0] - o[n][0], p[1] + d - o[n][1]]),
        P1 = up(0.02),
        P0 = up(-0.01),
        turned = (L) => (s > 0 ? L.reverse() : L);
      S.ink(K.flap, 0xb4babf, { seed: 3, more: 128 - Math.round(0.95 / 0.02) });
      S.face(turned([...P1]), turned(S2(0.02)));
      S.ink(K.flap, 0x8d3b2c, { seed: 3, more: 128 - Math.round(0.95 / 0.02) }); // painted red below, as one sees when they stand
      S.face(turned([...P0]).reverse(), turned(S2(-0.01)).reverse());
      // and the dark well they leave
      S.ink(K.gear, 0x2c2f31).face(turned(up(0.006)));
    }
  }
  // a walkway line near the body, and the little hook in it
  S.ink(K.hull, 0x23262a);
  for (const s of [1, -1])
    for (const u of [0.3, 0.56]) {
      const q = [at(2.0), at(5.4)].map(([x, y, z, c, t]) => [x - u * c, y + (u < 0.35 ? 0.975 : 0.77) * t + 0.012, s * z]),
        w = [q[0], q[1], [q[1][0] - 0.05, q[1][1], q[1][2]], [q[0][0] - 0.05, q[0][1], q[0][2]]];
      S.face(s > 0 ? w.reverse() : w);
    }
}
// one half of a wing after the other, both sides
const wings = (S, rows, lod) => (wing(S, rows, 1, lod), wing(S, rows, -1, lod));
function wheels(S, x, z, r, w, leg, { twin = 0.5, rows = 1, step = 1.4 } = {}, lod = 0) {
  for (let k = 0; k < rows; k++)
    for (const o of twin ? [twin, -twin] : [0]) {
      S.ink(K.leg, 0x17181a);
      S.wheel(x + (k - (rows - 1) / 2) * step, r, z + o - w / 2, z + o + w / 2, r, { n: lod ? 7 : 14 });
    }
  S.ink(K.leg, 0xa9adb0).rod([x, r, z], [x, leg, z], 0.11, { n: lod ? 4 : 8 });
}
// Airliners. R radius of the body, y its middle, nose and tail; W: wing; E: engines
// open: the middle of the body and the wings are left out, for cabin.js builds them so that one can sit in there
export function airliner(P, lod, text, open = false) {
  const S = new Shape(),
    { R, y, nose, tail, line } = P,
    n = [20, 12, 7][lod],
    L = nose - tail,
    at = (t) => tail + t * L,
    // the row of windows runs from behind the cockpit to where the body tapers off
    row = Math.round(line / 0.05);
  const T = [
      [0, 0.1, 0.62],
      [0.05, 0.3, 0.5],
      [0.13, 0.6, 0.3],
      [0.22, 0.86, 0.11],
      [0.31, 1, 0],
    ],
    N = [[0.9, 1, 0], [0.935, 0.93, -0.035], [0.965, 0.75, -0.12], [0.987, 0.47, -0.23], [0.997, 0.22, -0.3], [1, 0.03, -0.32]], // prettier-ignore
    rows = (A) => A.map(([t, r, o]) => [at(t), r * R, y + o * R]);
  body(S, rows(lod === 2 ? [T[0], T[2], T[4]] : T), n, [K.hull, 0xffffff, { slot: 1 }]);
  if (!open) body(S, rows([T[4], N[0]]), n, [K.hull, 0xffffff, { slot: 1, more: row }]);
  body(S, rows(lod === 2 ? [N[0], N[2], N[5]] : N), n, [K.hull, 0xffffff, { slot: 1 }]);
  // a place on the nose, a little outside the skin; a: angle from straight up
  const skin = (t, a, out = 0.035) => {
    let i = 0;
    while (i < N.length - 2 && N[i + 1][0] < t) i++;
    const k = (t - N[i][0]) / (N[i + 1][0] - N[i][0]),
      r = mix(N[i][1], N[i + 1][1], k) * R + out;
    return [at(t), y + mix(N[i][2], N[i + 1][2], k) * R + Math.cos(a) * r, Math.sin(a) * r];
  };
  // windows of the cockpit
  S.ink(K.dark, DARK, { seed: 3 });
  const p0 = P.glass || 0.952,
    p1 = p0 + 1.55 / L;
  const m = lod ? 1 : 3; // pieces, so that a pane follows the round nose
  if (lod < 2)
    for (const s of [1, -1])
      for (const [a, b, lean] of [
        [0.06, 0.5, 0],
        [0.54, 0.98, -0.35],
        [1.02, 1.32, -0.8],
      ])
        for (let i = 0; i < m; i++)
          for (let j = 0; j < m; j++) {
            const X = (k) => mix(p0, p1, k / m) + (lean * 1.2) / L,
              A = (k) => s * mix(b, a, k / m),
              q = [skin(X(i), A(j)), skin(X(i + 1), A(j)), skin(X(i + 1), A(j + 1)), skin(X(i), A(j + 1))];
            S.face(s > 0 ? q : q.reverse());
          }
  // doors, a thin frame of shade
  if (!lod)
    for (const s of [1, -1])
      for (const t of P.doors) {
        S.ink(K.paint, 0x8d9296);
        const x = at(t);
        for (const [x0, y0, x1, y1] of [
          [-0.45, -0.75, -0.42, 1.05],
          [0.42, -0.75, 0.45, 1.05],
          [-0.45, 1.02, 0.45, 1.05],
        ]) {
          const z = (h) => Math.sqrt(Math.max(0, (R + 0.008) ** 2 - (h + line - y) ** 2)),
            q = [[x + x0, line + y0, s * z(y0)], [x + x1, line + y0, s * z(y0)], [x + x1, line + y1, s * z(y1)], [x + x0, line + y1, s * z(y1)]]; // prettier-ignore
          S.face(s > 0 ? q : q.reverse());
        }
      }
  // the name of the airline above the windows
  if (text && lod < 2) {
    const [u0, v0, u1, v1, wide] = text(P.name, 'livery'),
      h = P.letters,
      w = h * wide,
      x1 = at(0.86),
      m = 4;
    S.ink(K.text, 0xffffff, { slot: 2, more: 2 });
    for (const s of [1, -1])
      for (let i = 0; i < m; i++) {
        const y0 = line + 0.42 + (h * i) / m,
          y1 = line + 0.42 + (h * (i + 1)) / m,
          z = (q) => s * Math.sqrt((R + 0.012) ** 2 - (q - y) ** 2),
          a = x1 - w,
          V = (k) => mix(v0, v1, k / m),
          q = s > 0
            ? [[a, y0, z(y0)], [x1, y0, z(y0)], [x1, y1, z(y1)], [a, y1, z(y1)]]
            : [[x1, y0, z(y0)], [a, y0, z(y0)], [a, y1, z(y1)], [x1, y1, z(y1)]]; // prettier-ignore
        S.face(q, [
          [u0, V(i)],
          [u1, V(i)],
          [u1, V(i + 1)],
          [u0, V(i + 1)],
        ]);
      }
  }
  // wings
  S.ink(K.hull, GREY);
  const [, w1, w2] = P.wing,
    // seen from inside it begins at the wall
    w0 = open ? P.wing[0].map((v, i) => mix(v, w1[i], (P.R - 0.04 - P.wing[0][2]) / (w1[2] - P.wing[0][2]))) : P.wing[0];
  if (open) fine(S, [w0, w1, w2], GREY);
  else wings(S, [w0, w1, w2], lod);
  if (P.winglet) {
    S.ink(K.hull, 0xffffff, { slot: 2 });
    const [x, h, z, c, t] = w2;
    wings(
      S,
      [w2, [x - 0.5, h + 0.5, z + 0.35, c * 0.75, t], [x - P.winglet * 0.75, h + P.winglet, z + 0.75, c * 0.4, t * 0.7]],
      lod,
    );
  }
  if (P.belly && !open) body(S, [[P.belly[0], 0.2, y - R * 0.8], [P.belly[0] + 2, R * 0.72, y - R * 0.55], [P.belly[1] - 2, R * 0.72, y - R * 0.55], [P.belly[1], 0.2, y - R * 0.8]], n, [K.hull, GREY]); // prettier-ignore
  // tail
  S.ink(K.hull, 0xffffff, { slot: 2 });
  wing(S, P.fin, 1, lod, true);
  wing(S, P.fin, -1, lod, true);
  S.ink(K.hull, P.tee ? 0xffffff : GREY, P.tee ? { slot: 2 } : {});
  wings(S, P.level, lod);
  // engines
  const [ex, ey, ez, er, el] = P.engine;
  for (const s of [1, -1]) {
    const z = s * ez,
      m = [16, 10, 6][lod],
      E = (rows, ink) => S.put(0, 0, z, 0, () => body(S, rows, m, ink));
    if (P.blades) {
      E([[ex - el, 0.16, ey + 0.1], [ex - el * 0.6, er * 0.8, ey], [ex - el * 0.15, er, ey - 0.05], [ex - 0.1, er * 0.62, ey], [ex, er * 0.4, ey]], [K.hull, 0xffffff, { slot: 1 }]); // prettier-ignore
      E(
        [
          [ex, er * 0.42, ey],
          [ex + 0.35, er * 0.3, ey],
          [ex + 0.6, 0.02, ey],
        ],
        [K.hull, GREY],
      );
      S.ink(K.prop, 0x2a2c2e);
      for (let b = 0; b < P.blades; b++) {
        const a = (b / P.blades) * TAU,
          c = Math.cos(a),
          q = Math.sin(a),
          B = [
            [0.35, 0.09],
            [1.1, 0.17],
            [1.75, 0.15],
            [1.96, 0.05],
          ]; // radius and half the width
        for (let i = 0; i + 1 < B.length; i++) {
          const [r0, h0] = B[i],
            [r1, h1] = B[i + 1],
            V = (r, h) => [c * r - q * h, q * r + c * h], // in the plane of the disc: up, right
            C = [V(r0, -h0), V(r1, -h1), V(r1, h1), V(r0, h0)];
          S.face(C.map(([u, v], j) => [ex + 0.22 + (j < 2 ? 0.06 : -0.06), ey + v, z + u]).reverse(), C.reverse(), [1, 0, 0]);
        }
      }
    } else {
      E([[ex - el, er * 0.62, ey], [ex - el * 0.55, er * 0.92, ey], [ex - el * 0.2, er, ey], [ex - 0.12, er * 0.95, ey], [ex, er * 0.86, ey]], [K.hull, 0xffffff, { slot: 2 }]); // prettier-ignore
      E(
        [
          [ex, er * 0.86, ey],
          [ex - 0.1, er * 0.8, ey],
          [ex - 0.75, er * 0.78, ey],
        ],
        [K.steel, GREY],
      );
      E(
        [
          [ex - el - 0.7, er * 0.24, ey],
          [ex - el, er * 0.5, ey],
          [ex - el + 0.02, er * 0.62, ey],
        ],
        [K.gear, 0x54504b],
      );
      const F = m;
      for (let i = 0; i < F; i++) {
        // the fan, every other blade a little lighter so that one sees it turn
        S.ink(K.prop, i % 2 ? 0x3a3d40 : 0x1b1c1e);
        const a = (i / F) * TAU,
          b = ((i + 1) / F) * TAU,
          r = er * 0.79,
          C = [[0, 0], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * r, Math.sin(b) * r]]; // prettier-ignore
        S.face(C.map(([u, v]) => [ex - 0.7, ey + v, z + u]).reverse(), C.reverse(), [1, 0, 0]);
      }
      if (lod < 2)
        E(
          [
            [ex - 0.7, er * 0.26, ey],
            [ex - 0.45, er * 0.18, ey],
            [ex - 0.25, 0.02, ey],
          ],
          [K.hull, 0xd9dcde],
        );
      // what holds it under the wing
      S.ink(K.hull, GREY);
      const px = ex - el * 0.3,
        top = P.pylon;
      for (const o of [1, -1]) {
        const q = [[px - el * 0.9, ey + er * 0.7, z + o * 0.12], [px, ey + er * 0.9, z + o * 0.12], [px - el * 0.35, top, z + o * 0.12], [px - el * 1.1, top, z + o * 0.12]]; // prettier-ignore
        S.face(o > 0 ? q.reverse() : q);
      }
    }
  }
  // undercarriage
  const G = P.gear;
  for (const s of [1, -1])
    wheels(S, 0, s * G.z, G.r, G.r * 0.7, G.leg, { twin: G.twin, rows: G.rows || 1, step: G.r * 2.35 }, lod);
  wheels(S, P.base, 0, G.r * 0.72, G.r * 0.4, y - R * 0.6, { twin: G.twin * 0.55 }, lod);
  // lamps
  const [tx, th, tz] = w2;
  lamp(S, tx - 0.2, th + 0.1, tz + 0.1, 0x20ff50, 0.35, 0);
  lamp(S, tx - 0.2, th + 0.1, -tz - 0.1, 0xff2818, 0.35, 0);
  for (const s of [1, -1]) lamp(S, tx - 0.9, th + 0.1, s * (tz + 0.1), 0xffffff, 0.9, 4, 0.1);
  lamp(S, tail - 0.1, y + 0.6 * R, 0, 0xffffff, 0.35, 0);
  lamp(S, at(0.55), y + R + 0.12, 0, 0xff2010, 0.6, 4, 0.75);
  lamp(S, at(0.5), y - R - 0.12, 0, 0xff2010, 0.6, 4, 0.75);
  for (const s of [1, -1]) lamp(S, w0[0] - 0.4, w0[1] - 0.1, s * (w0[2] + 0.6), 0xfff6e2, 1.5, 1);
  lamp(S, P.base + 0.3, G.leg * 0.62, 0, 0xfff6e2, 1.1, 1);
  return S;
}
export const JET = {
    name: 'LOM TAI AIR', letters: 0.95, R: 1.98, y: 3.62, nose: 17.6, tail: -19.9, line: 4.0, base: 12.6, doors: [0.855, 0.18],
    wing: [[7.2, 2.55, 1.2, 7.6, 0.8], [2.8, 2.95, 6.4, 4.3, 0.5], [-3.6, 4.0, 16.6, 1.6, 0.2]], winglet: 2.2, belly: [-5.5, 8.5],
    fin: [[-10.6, 5.2, 0, 7.6, 0.5], [-13.0, 6.6, 0, 5.8, 0.42], [-17.6, 11.8, 0, 2.3, 0.24]],
    level: [[-14.2, 4.45, 0.5, 4.2, 0.36], [-17.9, 5.0, 6.2, 1.5, 0.16]],
    engine: [8.3, 1.55, 5.75, 1.12, 3.9], pylon: 2.75, gear: { z: 3.8, r: 0.58, leg: 2.6, twin: 0.46 },
  }, // prettier-ignore
  WIDE = {
    name: 'MEKHALA', letters: 1.7, R: 3.0, y: 5.5, nose: 30.5, tail: -33, line: 6.1, base: 25, glass: 0.962, doors: [0.88, 0.68, 0.42, 0.17],
    wing: [[12.5, 3.9, 1.8, 13.2, 1.45], [4.4, 4.7, 10, 7.6, 0.85], [-11, 7.2, 30.2, 2.2, 0.28]], belly: [-9, 14],
    fin: [[-17.5, 8.0, 0, 11.5, 0.8], [-20.5, 10, 0, 9.4, 0.7], [-28.8, 18.4, 0, 4.0, 0.36]],
    level: [[-22.5, 6.7, 0.8, 7.4, 0.62], [-29.6, 7.7, 10.6, 2.6, 0.25]],
    engine: [12.2, 2.45, 9.8, 1.85, 6.2], pylon: 4.5, gear: { z: 5.4, r: 0.66, leg: 4, twin: 0.7, rows: 3 },
  }, // prettier-ignore
  PROP = {
    name: 'KAEW ISLANDS', letters: 0.62, R: 1.42, y: 2.35, nose: 12.4, tail: -14.6, line: 2.62, base: 10.8, glass: 0.945, doors: [0.86, 0.2],
    wing: [[2.4, 3.72, 0.4, 2.75, 0.46], [2.4, 3.75, 4.6, 2.75, 0.44], [1.5, 3.9, 13.5, 1.5, 0.22]],
    fin: [[-7.2, 3.6, 0, 5.4, 0.36], [-10.2, 5.0, 0, 3.4, 0.34], [-11.6, 7.55, 0, 2.7, 0.3]], tee: true,
    level: [[-11.4, 7.55, 0.0, 2.6, 0.3], [-12.2, 7.6, 3.65, 1.4, 0.16]],
    engine: [4.4, 3.35, 4.05, 0.56, 4.9], blades: 6, gear: { z: 2.05, r: 0.43, leg: 1.4, twin: 0.24 },
  }; // prettier-ignore
// ---- small ones, to fly oneself ----
// an airscrew of n blades about the axis along x at x, y; r: its radius
function screw(S, x, y, r, n, colour, w = 0.07) {
  S.ink(K.prop, colour);
  for (let b = 0; b < n; b++) {
    const a = (b / n) * TAU,
      V = (d, h) => [Math.cos(a) * d - Math.sin(a) * h, Math.sin(a) * d + Math.cos(a) * h],
      B = [[0.06, w * 0.8], [r * 0.45, w * 1.25], [r * 0.85, w], [r, w * 0.35]]; // prettier-ignore
    for (let i = 0; i + 1 < B.length; i++) {
      const C = [V(B[i][0], -B[i][1]), V(B[i + 1][0], -B[i + 1][1]), V(B[i + 1][0], B[i + 1][1]), V(B[i][0], B[i][1])];
      S.face(C.map(([u, v], j) => [x + (j < 2 ? 0.025 : -0.025), y + v, u]).reverse(), C.reverse(), [1, 0, 0]);
    }
  }
}
// a person sitting, seen from outside only: dark trousers, a bright shirt, a helmet
export function pilot(S, x, y, z, shirt = 0xd9a62b, { helmet = 0xe9e7e0, arms = 0.35, lod = 0 } = {}) {
  const n = lod ? 5 : 8,
    from = S.at;
  S.ink(K.curtain, shirt);
  S.put(x, y, z, 0, () => {
    S.loft([[0.05, 0.17], [0.3, 0.2], [0.48, 0.21], [0.56, 0.08]].map(([h, r]) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r * 0.62 - 0.02, h, -Math.sin((i / n) * TAU) * r]))); // prettier-ignore
    for (const s of [1, -1]) {
      S.ink(K.curtain, shirt).rod([0, 0.48, s * 0.2], [0.12, 0.26, s * 0.27], 0.05, { n: 5 });
      S.ink(K.curtain, 0xb98a63).rod([0.12, 0.26, s * 0.27], [0.12 + arms, 0.3, s * 0.2], 0.036, { n: 5, cap: true });
      S.ink(K.curtain, 0x2b3240).rod([0, 0.08, s * 0.1], [0.46, 0.12, s * 0.13], 0.075, { n: 5 });
      S.rod([0.46, 0.12, s * 0.13], [0.55, -0.32, s * 0.13], 0.058, { n: 5 });
      S.ink(K.paint, 0x24211f).box(0.48, -0.42, s * 0.13 - 0.05, 0.74, -0.33, s * 0.13 + 0.05);
    }
    body(
      S,
      [
        [-0.13, 0.02, 0.72],
        [-0.09, 0.1, 0.72],
        [0.0, 0.135, 0.73],
        [0.08, 0.11, 0.73],
        [0.13, 0.02, 0.72],
      ],
      n,
      [K.hull, helmet],
    );
    S.ink(K.dark, DARK).box(0.075, 0.66, -0.07, 0.125, 0.75, 0.07);
  });
  // slot 7: only there while somebody flies it, see skin.js
  for (let i = from; i < S.at; i++) S.k[i * 4 + 2] = 7;
}
// a high-winged two-seater of tube and cloth; the main wheels at x = 0
function light(lod) {
  const S = new Shape(),
    n = [12, 8, 6][lod];
  const B = [[1.62, 0.2, 1.02], [1.5, 0.33, 1.02], [1.05, 0.42, 1.0, 1.05], [0.55, 0.5, 1.04, 1.1]]; // prettier-ignore
  body(S, B.slice().reverse(), n, [K.hull, 0xffffff, { slot: 1 }]);
  body(S, [[-4.75, 0.07, 1.28], [-3.2, 0.2, 1.22, 1.2], [-1.3, 0.42, 1.14, 1.35], [-0.9, 0.5, 1.12, 1.4]], n, [K.hull, 0xffffff, { slot: 1 }]); // prettier-ignore
  // the cabin: a tub, posts, and glass between
  for (const s of [1, -1]) {
    S.ink(K.hull, 0xffffff, { slot: 1 });
    const side = [[-0.9, 0.55, s * 0.36], [0.55, 0.52, s * 0.36], [0.55, 1.12, s * 0.52], [-0.9, 1.12, s * 0.52]]; // prettier-ignore
    S.face(s > 0 ? side : side.slice().reverse());
    S.face(s > 0 ? side.slice().reverse() : side);
    S.ink(K.steel, 0xd2d4d4);
    S.rod([0.55, 1.12, s * 0.5], [0.12, 1.92, s * 0.42], 0.022, { n: 5 });
    S.rod([-0.9, 1.12, s * 0.5], [-0.75, 1.92, s * 0.42], 0.022, { n: 5 });
    S.ink(K.pane, 0xe4eef0, { more: 16 });
    const w = [[-0.88, 1.12, s * 0.51], [0.54, 1.12, s * 0.51], [0.13, 1.9, s * 0.43], [-0.74, 1.9, s * 0.43]]; // prettier-ignore
    S.face(s > 0 ? w : w.reverse(), [[0, 0], [1.4, 0], [1, 0.8], [0.2, 0.8]]); // prettier-ignore
    // struts from the floor to the wing
    S.ink(K.hull, GREY).rod([0.1, 0.62, s * 0.4], [-0.05, 1.9, s * 2.7], 0.03, { n: 5 });
    S.rod([-0.6, 0.62, s * 0.4], [-0.62, 1.9, s * 2.7], 0.025, { n: 5 });
  }
  S.ink(K.pane, 0xe4eef0, { more: 14 }).face([[0.56, 1.14, -0.5], [0.56, 1.14, 0.5], [0.13, 1.9, 0.43], [0.13, 1.9, -0.43]].reverse(), [[0, 0], [1, 0], [0.9, 0.9], [0.1, 0.9]]); // prettier-ignore
  S.ink(K.dark, 0x24272a).box(0.35, 1.0, -0.46, 0.54, 1.16, 0.46);
  S.ink(K.hull, 0xffffff, { slot: 1 });
  wings(S, [[0.35, 1.94, 0, 1.5, 0.2], [0.35, 2.0, 3.4, 1.5, 0.19], [0.18, 2.06, 5.2, 1.1, 0.1]], lod); // prettier-ignore
  S.ink(K.hull, 0xffffff, { slot: 2 });
  wings(
    S,
    [
      [0.18, 2.06, 5.2, 1.1, 0.1],
      [0.05, 2.1, 5.5, 0.6, 0.04],
    ],
    lod,
  );
  wing(
    S,
    [
      [-3.35, 1.3, 0, 1.4, 0.08],
      [-4.05, 2.15, 0, 0.95, 0.06],
      [-4.35, 2.5, 0, 0.6, 0.03],
    ],
    1,
    lod,
    true,
  );
  wing(
    S,
    [
      [-3.35, 1.3, 0, 1.4, 0.08],
      [-4.05, 2.15, 0, 0.95, 0.06],
      [-4.35, 2.5, 0, 0.6, 0.03],
    ],
    -1,
    lod,
    true,
  );
  wings(
    S,
    [
      [-3.7, 1.28, 0.05, 1.1, 0.07],
      [-3.95, 1.3, 1.45, 0.75, 0.04],
    ],
    lod,
  );
  // stripe
  S.ink(K.hull, 0xffffff, { slot: 2 });
  body(S, [[1.5, 0.335, 1.02], [1.625, 0.205, 1.02]].reverse().map((q) => q).reverse(), n, [K.hull, 0xffffff, { slot: 2 }]); // prettier-ignore
  body(
    S,
    [
      [1.62, 0.17, 1.02],
      [1.76, 0.13, 1.02],
      [1.9, 0.02, 1.02],
    ],
    n,
    [K.hull, 0xffffff, { slot: 2 }],
  );
  screw(S, 1.72, 1.02, 0.93, 2, 0x2a2624);
  for (const z of [0.95, -0.95]) {
    S.ink(K.gear, 0x17181a).wheel(0, 0.24, z - 0.07, z + 0.07, 0.24, { n: lod ? 7 : 14 });
    S.ink(K.hull, GREY).rod([0, 0.24, z], [-0.05, 0.66, Math.sign(z) * 0.3], 0.035, { n: 5 });
  }
  S.ink(K.gear, 0x17181a).wheel(1.35, 0.19, -0.05, 0.05, 0.19, { n: lod ? 6 : 12 });
  S.ink(K.hull, GREY).rod([1.35, 0.19, 0], [1.2, 0.72, 0], 0.03, { n: 5 });
  if (lod < 2) pilot(S, -0.32, 0.78, 0.22, 0x3e6a8c, { helmet: 0x2c2a28, lod });
  S.ink(K.seat, 0x5a2f28).box(-0.72, 0.62, -0.42, -0.2, 0.78, 0.42).box(-0.76, 0.62, -0.42, -0.66, 1.3, 0.42);
  lamp(S, 0, 2.06, 5.55, 0x20ff50, 0.16, 0);
  lamp(S, 0, 2.06, -5.55, 0xff2818, 0.16, 0);
  lamp(S, -4.4, 2.55, 0, 0xffffff, 0.3, 4, 0.2);
  lamp(S, 1.6, 0.78, 0, 0xfff6e2, 0.5, 1);
  return S;
}
// a wing of cloth, full of air: span b, depth c, bent downwards; the hands of the pilot are at 0, 0, 0 and it hangs `up` above
function canopy(S, b, c, up, bend, lod, slots = [2, 1, 3]) {
  const cells = [22, 12, 6][lod],
    F = lod ? LESS : FOIL,
    ring = (i) => {
      const u = (i / cells) * 2 - 1,
        a = u * bend,
        r = b / 2 / Math.sin(bend),
        z = Math.sin(a) * r,
        y = up - r + Math.cos(a) * r,
        k = c * Math.sqrt(1 - 0.78 * u * u * u * u);
      return F.map(([s, v]) => {
        const h = v * k * 0.15;
        return [c * 0.32 - (1 - Math.sqrt(1 - 0.5 * u * u)) * c * 0.35 - s * k, y + Math.cos(a) * h, z + Math.sin(a) * h];
      });
    };
  for (let i = 0; i < cells; i++) {
    const m = Math.abs(((i + 0.5) / cells) * 2 - 1);
    S.ink(K.net, 0xffffff, { slot: m > 0.72 ? slots[0] : m > 0.34 ? slots[1] : slots[2] });
    S.loft([ring(i), ring(i + 1)], { sharp: 0.3, flip: true });
  }
  S.face(ring(0));
  S.face(ring(cells).reverse());
  // lines: they gather above the shoulders
  S.ink(K.net, 0x4c4a46);
  const step = [2, 3, 6][lod];
  for (let i = step / 2; i < cells + 0.1; i += step) {
    const R = ring(i),
      s = Math.sign((i / cells) * 2 - 1) || 1;
    for (const q of [F.length - 2, Math.floor(F.length / 2) + 1])
      S.rod(R[q], [0.05, 0.62, s * 0.24], lod ? 0.012 : 0.006, { n: 3 });
  }
}
function paramotor(lod) {
  const S = new Shape();
  // the wing hangs above a seat with an engine behind, 0.75 m above the feet
  S.put(0, 0.75, 0, 0, () => {
    canopy(S, 10.4, 2.5, 7.2, 0.9, lod);
    pilot(S, 0, 0, 0, 0xd9573a, { arms: 0.02, lod });
    S.ink(K.seat, 0x2c2e33).box(-0.22, -0.02, -0.2, 0.32, 0.06, 0.2).box(-0.26, 0, -0.2, -0.18, 0.62, 0.2);
    S.ink(K.gear, 0x8b8f92).box(-0.52, 0.18, -0.13, -0.28, 0.5, 0.13);
    S.ink(K.paint, 0xe8e4da).box(-0.42, -0.16, -0.18, -0.26, 0.12, 0.18);
    // the cage
    S.ink(K.steel, 0xd8dadb);
    const n = [24, 14, 8][lod],
      P = (i, r, x) => [x, 0.42 + Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r];
    for (let i = 0; i < n; i++) S.rod(P(i, 0.78, -0.6), P(i + 1, 0.78, -0.6), 0.013, { n: 4 });
    if (lod < 2) for (let i = 0; i < n; i++) S.rod(P(i, 0.5, -0.45), P(i + 1, 0.5, -0.45), 0.009, { n: 3 });
    for (let i = 0; i < 6; i++) S.rod(P((i / 6) * n, 0.12, -0.42), P((i / 6) * n, 0.78, -0.6), 0.011, { n: 4 });
    screw(S, -0.62, 0.42, 0.68, 2, 0x201d1b, 0.05);
  });
  return S;
}
function parachute(lod) {
  const S = new Shape();
  S.put(0, 0.75, 0, 0, () => {
    canopy(S, 7.4, 2.9, 4.6, 0.75, lod, [2, 3, 2]);
    pilot(S, 0, 0, 0, 0x3a5f86, { arms: 0.02, lod });
    S.ink(K.seat, 0x9a4a35).box(-0.3, 0.08, -0.17, -0.16, 0.58, 0.17);
  });
  return S;
}
// somebody falling, before the parachute is open: flat on the wind, arms and legs spread
function diver(lod) {
  const S = new Shape(),
    n = lod ? 5 : 8;
  body(
    S,
    [
      [-0.3, 0.13, 0.75, 0.6],
      [0, 0.17, 0.75, 0.6],
      [0.28, 0.2, 0.76, 0.6],
      [0.38, 0.08, 0.77, 0.6],
    ],
    n,
    [K.curtain, 0x3a5f86],
  );
  S.ink(K.seat, 0x9a4a35).box(-0.22, 0.84, -0.15, 0.28, 0.98, 0.15);
  for (const s of [1, -1]) {
    S.ink(K.curtain, 0x3a5f86).pipe(
      [
        [0.3, 0.77, s * 0.18],
        [0.4, 0.8, s * 0.5],
        [0.68, 0.86, s * 0.56],
      ],
      0.05,
      5,
    );
    S.ink(K.curtain, 0x2b3240).pipe(
      [
        [-0.28, 0.75, s * 0.1],
        [-0.68, 0.78, s * 0.3],
        [-1.02, 0.98, s * 0.36],
      ],
      0.07,
      5,
    );
  }
  body(
    S,
    [
      [0.4, 0.02, 0.8],
      [0.45, 0.11, 0.8],
      [0.53, 0.135, 0.8],
      [0.62, 0.1, 0.8],
      [0.66, 0.02, 0.8],
    ],
    n,
    [K.hull, 0xe9e7e0],
  );
  // slot 7: left out in the view from inside, like every pilot
  for (let k = 0; k < S.at; k++) S.k[k * 4 + 2] = 7;
  return S;
}
// a light helicopter with a glass nose, on skids
function helicopter(lod) {
  const S = new Shape(),
    n = [16, 10, 7][lod];
  body(S, [[-1.6, 0.34, 1.62, 1], [-1.2, 0.62, 1.5, 1.1], [-0.5, 0.78, 1.36, 1.08], [0.35, 0.8, 1.28, 1.02]], n, [K.hull, 0xffffff, { slot: 1 }]); // prettier-ignore
  // chin and floor of the cabin below the glass
  const G = [[0.35, 0.8, 1.28, 1.02], [1.0, 0.74, 1.24, 1.0], [1.5, 0.56, 1.18, 0.95], [1.82, 0.28, 1.08, 0.9], [1.92, 0.03, 1.02]]; // prettier-ignore
  const half = (rows, a0, a1, m, ink, flip) => {
    S.ink(...ink);
    S.loft(rows.map(([x, r, y, tall = 1]) => Array.from({ length: m + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / m; return [x, y + Math.sin(a) * r * tall, -Math.cos(a) * r]; })), { closed: false, sharp: 0.3, flip }); // prettier-ignore
  };
  half(G, Math.PI + 0.25, TAU - 0.25, n >> 1, [K.hull, 0xffffff, { slot: 2 }], false);
  half(G, -0.25, Math.PI + 0.25, n, [K.pane, 0xdfe9ec, { more: 26 }], false);
  S.ink(K.floor, 0x3a3c3e).box(-0.4, 0.86, -0.62, 1.3, 0.92, 0.62);
  S.ink(K.seat, 0x3a2f2c).box(-0.38, 0.92, -0.6, 0.12, 1.1, 0.6).box(-0.46, 0.92, -0.6, -0.34, 1.72, 0.6);
  S.ink(K.dark, 0x202224).box(0.95, 0.92, -0.2, 1.25, 1.32, 0.2);
  if (lod < 2) pilot(S, -0.1, 1.08, 0.32, 0xe9e6dc, { helmet: 0x24364f, lod });
  // boom, fin, tail rotor
  body(
    S,
    [
      [-6.2, 0.1, 1.98],
      [-1.5, 0.24, 1.72],
    ],
    n >> 1,
    [K.hull, 0xffffff, { slot: 1 }],
  );
  S.ink(K.hull, 0xffffff, { slot: 2 });
  for (const s of [1, -1])
    wing(
      S,
      [
        [-5.7, 1.2, 0, 0.7, 0.05],
        [-5.6, 1.98, 0, 0.75, 0.07],
        [-6.3, 3.0, 0, 0.5, 0.05],
      ],
      s,
      lod,
      true,
    );
  wings(
    S,
    [
      [-4.3, 1.85, 0.05, 0.55, 0.05],
      [-4.35, 1.85, 0.95, 0.45, 0.03],
    ],
    lod,
  );
  // housing of the engine and the mast
  S.ink(K.hull, 0xffffff, { slot: 2 }).box(-1.25, 2.0, -0.3, 0.25, 2.42, 0.3);
  S.ink(K.steel, 0x9da1a4).rod([-0.2, 2.4, 0], [-0.2, 2.86, 0], 0.06, { n: 6 });
  S.ink(K.rotor, 0x26282a);
  for (let b = 0; b < 3; b++) {
    const a = (b / 3) * TAU,
      V = (d, h) => [Math.cos(a) * d - Math.sin(a) * h, Math.sin(a) * d + Math.cos(a) * h],
      C = [V(0.1, -0.09), V(5.0, -0.1), V(5.0, 0.1), V(0.1, 0.09)];
    for (const [q, y] of [[C, 2.87], [[...C].reverse(), 2.85]]) S.face(q.map(([u, v]) => [-0.2 + u, y, v]).reverse(), [...q].reverse(), [0, y > 2.86 ? 1 : -1, 0]); // prettier-ignore
  }
  // skids
  S.ink(K.steel, 0x8f9396);
  for (const s of [1, -1]) {
    S.pipe(
      [
        [-1.5, 0.06, s * 0.95],
        [1.3, 0.06, s * 0.95],
        [1.62, 0.24, s * 0.95],
      ],
      0.045,
      lod ? 4 : 7,
    );
    for (const x of [-0.95, 0.75]) S.rod([x, 0.08, s * 0.95], [x, 0.75, s * 0.42], 0.035, { n: 5 });
  }
  lamp(S, 0.2, 1.3, 0.85, 0x20ff50, 0.16, 0);
  lamp(S, 0.2, 1.3, -0.85, 0xff2818, 0.16, 0);
  lamp(S, -6.4, 2.0, 0, 0xffffff, 0.2, 0);
  lamp(S, -1.2, 2.5, 0, 0xff2010, 0.45, 4, 0.6);
  lamp(S, 1.5, 0.62, 0, 0xfff6e2, 0.7, 1);
  return S;
}
// a hot-air balloon; y = 0 under the basket. The flame shows while the burner is on (headlamp bit)
function balloon(lod) {
  const S = new Shape(),
    n = [24, 16, 10][lod],
    P = [[0.95, 5.2], [2.2, 6.6], [4.3, 8.8], [6.3, 11.4], [7.6, 14.2], [8.0, 16.6], [7.55, 19.2], [6.1, 21.4], [3.8, 22.9], [1.6, 23.55], [0.05, 23.7]]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const w = i % 4;
    S.ink(K.net, 0xffffff, { slot: w === 0 ? 2 : w === 2 ? 3 : 1 });
    const row = ([r, y], a) => {
      const b = r * (1 + 0.012 * (i % 2));
      return [Math.cos(a) * b, y, -Math.sin(a) * b];
    };
    const a0 = (i / n) * TAU,
      a1 = ((i + 1) / n) * TAU;
    for (let k = 0; k + 1 < P.length; k++) {
      const q = [row(P[k], a0), row(P[k], a1), row(P[k + 1], a1), row(P[k + 1], a0)],
        N = (a, j) => {
          const [r0, y0] = P[Math.max(0, j - 1)],
            [r1, y1] = P[Math.min(P.length - 1, j + 1)],
            l = Math.hypot(r1 - r0, y1 - y0);
          return [(Math.cos(a) * (y1 - y0)) / l, -(r1 - r0) / l, (-Math.sin(a) * (y1 - y0)) / l];
        };
      S.face(q, [[0, 0], [1, 0], [1, 1], [0, 1]], [N(a0, k), N(a1, k), N(a1, k + 1), N(a0, k + 1)]); // prettier-ignore
    }
  }
  // basket of wicker with a padded rim, posts, burner, ropes
  S.ink(K.wood, 0x9a6a34);
  S.box(-0.75, 0.05, -0.6, 0.75, 1.1, -0.54).box(-0.75, 0.05, 0.54, 0.75, 1.1, 0.6);
  S.box(-0.75, 0.05, -0.54, -0.69, 1.1, 0.54).box(0.69, 0.05, -0.54, 0.75, 1.1, 0.54);
  S.ink(K.floor, 0x6b4a2a).box(-0.75, 0, -0.6, 0.75, 0.06, 0.6);
  S.ink(K.seat, 0x5a2f28);
  const c = [[-0.72, 1.12, -0.57], [0.72, 1.12, -0.57], [0.72, 1.12, 0.57], [-0.72, 1.12, 0.57], [-0.72, 1.12, -0.57]]; // prettier-ignore
  S.pipe(c, 0.05, lod ? 4 : 7);
  S.ink(K.steel, 0xb9bcbe);
  for (const x of [0.7, -0.7]) for (const z of [0.55, -0.55]) S.rod([x, 1.1, z], [x * 0.55, 2.35, z * 0.55], 0.022, { n: 5 });
  S.box(-0.3, 2.32, -0.22, 0.3, 2.4, 0.22);
  for (const z of [0.12, -0.12]) S.wheel(0, 2.55, z - 0.02, z + 0.02, 0.12, { n: 8 });
  S.ink(K.gear, 0x4a4844);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    S.rod([Math.sign(Math.cos(a)) * 0.38, 2.36, Math.sign(-Math.sin(a) || 1) * 0.3], [Math.cos(a) * 0.95, 5.2, -Math.sin(a) * 0.95], lod ? 0.014 : 0.008, { n: 3 }); // prettier-ignore
  }
  lamp(S, 0, 3.3, 0, 0xffa030, 1.6, 1);
  lamp(S, 0, 2.9, 0, 0x7fb0ff, 0.7, 1);
  return S;
}
export const AIRCRAFT = {
  jet: { half: 19, make: (lod = 0, text = null) => airliner(JET, lod, text), look: ['coral', 'jade'] },
  wide: { half: 32, make: (lod = 0, text = null) => airliner(WIDE, lod, text), look: ['night', 'sky'] },
  prop: { half: 14, make: (lod = 0, text = null) => airliner(PROP, lod, text), look: ['jade', 'yellow'] },
  light: { half: 6, make: light, look: ['yellow', 'coral', 'sky'], eye: [-0.3, 1.62, 0.2] },
  paramotor: { half: 6, make: paramotor, look: ['coral', 'yellow', 'sky'], eye: [0.1, 1.5, 0] },
  parachute: { half: 4, make: parachute, look: ['coral', 'jade'], eye: [0.1, 1.5, 0] },
  diver: { half: 1, make: diver, look: ['coral'], eye: [0.6, 0.85, 0] },
  helicopter: { half: 6, make: helicopter, look: ['night', 'yellow', 'jade'], eye: [0.05, 1.85, 0.32] },
  balloon: { half: 9, make: balloon, look: ['coral', 'yellow', 'jade', 'sky', 'purple', 'night'], eye: [0, 1.75, 0] },
};
