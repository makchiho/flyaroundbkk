// Seated images of brick, stone and stucco as rain and war have left them. A masonry image is one mass: the arms lie against the body and centuries have rounded
// all of it. So it is not put together from parts but drawn as one skin round rounded limbs that run into one another, with bits broken off and robes laid on.
import { Shape } from '../kit/mesh.js';
import { head } from '../kit/figures.js';
import { keep } from '../kit/keep.js';
import { bump, noise, whole } from './worn.js';
const { max, min, sqrt, abs, floor, ceil } = Math;
// ---- limbs of an image 1 m high to the crown, looking towards +z: from x, y, z, radius to x, y, z, radius ----
const both = (L) => L.flatMap((q) => [q, [-q[0], q[1], q[2], q[3], -q[4], q[5], q[6], q[7]]]);
const LIMBS = {
  body: [...both([[0.06, 0.1, -0.05, 0.14, 0.06, 0.22, -0.045, 0.122], [0.06, 0.22, -0.045, 0.122, 0.07, 0.32, -0.035, 0.108], [0.07, 0.32, -0.035, 0.108, 0.105, 0.48, -0.028, 0.105]]), [-0.13, 0.55, -0.032, 0.075, 0.13, 0.55, -0.032, 0.075], [-0.05, 0.58, -0.034, 0.07, 0.05, 0.58, -0.034, 0.07], [0, 0.6, -0.034, 0.068, 0, 0.74, -0.022, 0.058]], // prettier-ignore
  legs: [...both([[0.08, 0.1, -0.05, 0.125, 0.33, 0.092, 0.1, 0.095], [0.33, 0.092, 0.1, 0.095, 0.4, 0.082, 0.18, 0.08]]), [0.4, 0.078, 0.18, 0.078, 0.05, 0.055, 0.31, 0.056], [-0.4, 0.082, 0.18, 0.078, -0.2, 0.1, 0.29, 0.066], [-0.2, 0.1, 0.29, 0.066, 0.17, 0.145, 0.265, 0.048], [-0.1, 0.05, 0.32, 0.05, 0.05, 0.05, 0.32, 0.05], [0, 0.07, 0.05, 0.12, 0, 0.07, 0.17, 0.1]], // prettier-ignore
  right: [[-0.185, 0.548, -0.032, 0.07, -0.25, 0.41, -0.03, 0.057], [-0.25, 0.41, -0.03, 0.057, -0.295, 0.29, 0.07, 0.046], [-0.295, 0.29, 0.07, 0.046, -0.32, 0.2, 0.19, 0.036], [-0.32, 0.2, 0.19, 0.04, -0.32, 0.08, 0.255, 0.03]], // prettier-ignore
  left: [[0.185, 0.548, -0.032, 0.07, 0.25, 0.4, -0.03, 0.057], [0.25, 0.4, -0.03, 0.057, 0.215, 0.28, 0.09, 0.047], [0.215, 0.28, 0.09, 0.047, 0.09, 0.215, 0.185, 0.038], [0.09, 0.212, 0.19, 0.042, -0.07, 0.2, 0.225, 0.034]], // prettier-ignore
  stumps: [
    [-0.185, 0.548, -0.032, 0.07, -0.235, 0.44, -0.032, 0.058],
    [0.185, 0.548, -0.032, 0.07, 0.228, 0.46, -0.032, 0.058],
  ],
};
const K = 0.05; // how far limbs run into one another
export function limbs(L, x, y, z) {
  let d = 9;
  for (let i = 0; i < L.length; i++) {
    const q = L[i], ux = q[4] - q[0], uy = q[5] - q[1], uz = q[6] - q[2], px = x - q[0], py = y - q[1], pz = z - q[2], l = ux * ux + uy * uy + uz * uz, t = l > 0 ? max(0, min(1, (px * ux + py * uy + pz * uz) / l)) : 0; // prettier-ignore
    const a = px - ux * t, b = py - uy * t, c = pz - uz * t, e = sqrt(a * a + b * b + c * c) - q[3] - (q[7] - q[3]) * t, k = max(0, K - abs(d - e)) / K; // prettier-ignore
    d = min(d, e) - k * k * K * 0.25;
  }
  return d;
}
/** the skin of a body of limbs within a box [x0, y0, z0, x1, y1, z1], in cells of the size s: -> { P: corners, N: normals, Q: faces of four }
 *  alter(d, x, y, z): what weather makes of the distance d to the skin (less than nought inside); slack: how much that can be. A generator: it works block by block and
 *  leaves out those the skin does not pass through */
export function* skins(L, box, s, alter = (d) => d, slack = 0.08) {
  const [x0, y0, z0] = box, B = 5, nx = ceil((box[3] - x0) / s) + 1, ny = ceil((box[4] - y0) / s) + 1, nz = ceil((box[5] - z0) / s) + 1, V = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i, C = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], Q = []; // prettier-ignore
  const bx = ceil(nx / B), by = ceil(ny / B), bz = ceil(nz / B), some = new Array(bx * by * bz), R = B * 0.5 * s * 1.75 + s, half = (B - 1) * 0.5; // prettier-ignore
  let work = 0;
  for (let c = 0; c < bz; c++)
    for (let b = 0; b < by; b++)
      for (let a = 0; a < bx; a++) {
        const x = x0 + (a * B + half) * s, y = y0 + (b * B + half) * s, z = z0 + (c * B + half) * s, d = limbs(L, x, y, z), off = abs(d) > R + slack; // prettier-ignore
        // only the limbs that count here
        const M = off ? null : (some[(c * by + b) * bx + a] = L.filter((q) => limbs([q], x, y, z) < d + 2 * R + K + 0.02));
        for (let k = c * B; k < min(nz, c * B + B); k++) for (let j = b * B; j < min(ny, b * B + B); j++) for (let i = a * B; i < min(nx, a * B + B); i++) V[at(i, j, k)] = off ? d : ((x, y, z) => alter(limbs(M, x, y, z), x, y, z))(x0 + i * s, y0 + j * s, z0 + k * s); // prettier-ignore
        if (!off && ++work % 6 === 0) yield;
      }
  for (let k = 0; k + 1 < nz; k++) {
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        const M = some[(floor(k / B) * by + floor(j / B)) * bx + floor(i / B)] ?? L, p0 = V[at(i, j, k)]; // prettier-ignore
        if (abs(p0) > s * 2.6 + slack) continue;
        let n = 0, x = 0, y = 0, z = 0; // prettier-ignore
        // where the skin crosses the twelve edges of the cell, on average
        for (let e = 0; e < 12; e++) {
          const ax = e >> 2, a = e & 1, b = (e >> 1) & 1, px = ax === 0 ? 0 : a, py = ax === 1 ? 0 : ax === 0 ? a : b, pz = ax === 2 ? 0 : b, u = V[at(i + px, j + py, k + pz)], v = V[at(i + px + (ax === 0), j + py + (ax === 1), k + pz + (ax === 2))]; // prettier-ignore
          if (u < 0 === v < 0) continue;
          const t = u / (u - v);
          ((x += ax === 0 ? t : px), (y += ax === 1 ? t : py), (z += ax === 2 ? t : pz), n++);
        }
        if (!n) continue;
        const p = [x0 + (i + x / n) * s, y0 + (j + y / n) * s, z0 + (k + z / n) * s], h = s * 0.4, f = (a, b, c) => alter(limbs(M, a, b, c), a, b, c), g = [f(p[0] + h, p[1], p[2]) - f(p[0] - h, p[1], p[2]), f(p[0], p[1] + h, p[2]) - f(p[0], p[1] - h, p[2]), f(p[0], p[1], p[2] + h) - f(p[0], p[1], p[2] - h)], l = Math.hypot(...g) || 1; // prettier-ignore
        C[at(i, j, k)] = P.length;
        P.push(p);
        N.push(g.map((q) => q / l));
        if (P.length % 160 === 0) yield;
      }
  }
  for (let k = 1; k + 1 < nz; k++)
    for (let j = 1; j + 1 < ny; j++)
      for (let i = 1; i + 1 < nx; i++) {
        const v = V[at(i, j, k)] < 0;
        // the three edges that start here: a face of four where the skin crosses one
        for (let e = 0; e < 3; e++) {
          if (V[e === 0 ? at(i + 1, j, k) : e === 1 ? at(i, j + 1, k) : at(i, j, k + 1)] < 0 === v) continue;
          const q = e === 0 ? [C[at(i, j, k)], C[at(i, j - 1, k)], C[at(i, j - 1, k - 1)], C[at(i, j, k - 1)]] : e === 1 ? [C[at(i, j, k)], C[at(i, j, k - 1)], C[at(i - 1, j, k - 1)], C[at(i - 1, j, k)]] : [C[at(i, j, k)], C[at(i - 1, j, k)], C[at(i - 1, j - 1, k)], C[at(i, j - 1, k)]]; // prettier-ignore
          if (q[0] < 0 || q[1] < 0 || q[2] < 0 || q[3] < 0) continue;
          Q.push(v ? q.reverse() : q);
        }
      }
  return { P, N, Q };
}
/** draws a skin: within(p): more than nought where it is wanted, cut off cleanly where it is nought; ao(p): open sky */
export function drape(g, { P, N, Q }, { within, ao } = {}) {
  const have = new Map(),
    on = within && P.map(within),
    put = (p, n) => g.v(p, n, p[0] + p[2] * 0.7, p[1], undefined, ao ? ao(p) : 1);
  const v = (i) => {
    let k = have.get(i);
    if (k === undefined) have.set(i, (k = put(P[i], N[i])));
    return k;
  };
  const mid = (a, b, t) => a.map((q, e) => q + (b[e] - q) * t);
  for (const q of Q) {
    const n = on ? (on[q[0]] > 0) + (on[q[1]] > 0) + (on[q[2]] > 0) + (on[q[3]] > 0) : 4;
    if (!n) continue;
    const C = [];
    if (n === 4) C.push(...q.map(v));
    else
      for (let e = 0; e < 4; e++) {
        const a = q[e], b = q[(e + 1) % 4], s = on[a], t = on[b]; // prettier-ignore
        if (s > 0) C.push(v(a));
        if (s > 0 !== t > 0) C.push(put(mid(P[a], P[b], s / (s - t)), mid(N[a], N[b], s / (s - t))));
      }
    for (let e = 2; e < C.length; e++) g.face(C[0], C[e - 1], C[e]);
  }
  return g;
}
const skinsOf = keep(() => new Map()); // skins already worked out: many images are drawn, few are different
// They wait flat: as lists of small lists they take five times as much, and the worker of a phone has little to give
const pack = ({ P, N, Q }) => ({ P: Float32Array.from(P.flat()), N: Float32Array.from(N.flat()), Q: Uint32Array.from(Q.flat()) }); // prettier-ignore
const rows = (F, n) => Array.from({ length: F.length / n }, (_, i) => Array.from(F.subarray(i * n, i * n + n)));
const unpack = ({ P, N, Q }) => ({ P: rows(P, 3), N: rows(N, 3), Q: rows(Q, 4) });
function* made(key, f) {
  const store = skinsOf();
  if (!store.has(key)) {
    if (store.size > 60) store.delete(store.keys().next().value);
    const skin = yield* f();
    store.set(key, pack(skin));
    return skin;
  }
  return unpack(store.get(key));
}
/** A seated image, h high if it still had its head. left: height at which it broke, 0.7: at the neck, 0.5: without shoulders, 0.25: only the lap; arms: 0, 1 or 2 left whole;
 *  worn: how much rain has taken; robe: colour of a cloth laid over it; plaster: share of stucco on the brick; cell: how fine */
export function* image(
  g,
  h,
  { seed = 1, left = 0.7, arms = 2, worn = 1, robe, mat = 'brick', colour, plaster = 0.85, grass = 0.1, age = 0.6, hem = true, cell = 1, glow = 0.08 } = {}, // prettier-ignore
) {
  const L = [...LIMBS.body, ...LIMBS.legs, ...(arms > 1 ? LIMBS.right : [LIMBS.stumps[0]]), ...(arms > 0 ? LIMBS.left : [LIMBS.stumps[1]])], s = [0.105, 0.046, g.thrift ? 0.035 : 0.026][g.level] * cell; // prettier-ignore
  const f = (d, x, y, z) => {
    if (d > 0.09) return d;
    if (hem && z > -0.02 && y > 0.24 && y < 0.64 && abs(x) < 0.2) {
      // the folded cloth that hangs from the left shoulder, and the edge of the robe under the right breast
      d -= 0.009 * bump(0.036, 0.022, abs(x - 0.085 - (y - 0.4) * 0.12)) * bump(0.25, 0.3, y);
      d -= 0.007 * bump(-0.014, 0.0, 0.555 - 0.5 * (0.1 - x) - y) * bump(0.36, 0.4, y);
    }
    if (worn) d += worn * (0.016 * noise(x * 9, y * 9, z * 9, seed) - 0.006 + 0.028 * bump(0.66, 0.8, noise(x * 4.5, y * 4.5, z * 4.5, seed + 3))); // prettier-ignore
    if (left < 1) d = max(d, y - left + 0.1 * (noise(x * 6, 1, z * 6, seed + 5) - 0.3) * (left < 0.6 ? 1.6 : 0.4));
    return d;
  };
  const b = [-0.54, -0.04, -0.26, 0.54, min(left, 0.82) + 0.08, 0.46],
    body = yield* made([seed, left, arms, worn, s, hem].join(), () => skins(L, b, s, f));
  const cloth = robe && (yield* made([seed, left, arms, worn, s, 'robe'].join(), () => skins(L, b, s * 0.9, (d, x, y) => d - 0.013 - 0.004 * Math.sin(y * 60 + x * 25)))); // prettier-ignore
  g.push().size(h);
  g.ink(mat, colour, { p: plaster, q: grass, age, glow });
  drape(g, body, { ao: (p) => (p[2] > 0.02 && p[1] > 0.14 && p[1] < 0.3 ? 0.72 : 1) });
  if (robe) {
    // the same skin a finger's breadth further out, cut along the lines a robe has: from the left shoulder under the right arm, down to the lap
    g.ink('cloth', robe, { glow: glow * 1.5 });
    drape(g, cloth, { within: ([x, y, z]) => min(0.553 + 0.62 * x + 0.05 * bump(0.03, -0.05, z) - y, y - 0.17, 0.605 + max(0, x) * 0.3 - y, left - y, max(x + 0.2, y - 0.5)) }); // prettier-ignore
  }
  return g.pop();
}
/** A whole image as people care for it today: limewashed, wrapped in yellow cloth. h: from its seat to the crown */
export function* robed(g, h, { robe = 0xe6a21c, tone = 0xd8cfbd, age = 0.45, cell = 1, worn = 0.25, seed = 1, glow = 0.08 } = {}) {
  yield* image(g, h, {
    left: 1,
    arms: 2,
    worn,
    hem: false,
    robe,
    mat: 'concrete',
    colour: tone,
    age,
    plaster: 1,
    grass: 0,
    cell,
    seed,
    glow,
  });
  g.push().move(0, h * 0.685, h * 0.005);
  head(g, h * 0.265, { ink: (g, what) => g.ink('concrete', what === 'hair' ? 0x4c4640 : tone, { age: what === 'hair' ? 0.2 : age * 0.8, glow: glow * 1.5 }), manner: 'ayutthaya', flame: 1.2 }); // prettier-ignore
  g.pop();
}
/** the same drawn at once */
export const seated = (g, h, o) => whole(image(g, h, o));
/** works out the skins of images that P.copies will draw, in slices: yield* before([options, ...]) in build() */
export function* before(list, f = image) {
  for (const o of list) for (const level of [0, 1, 2]) yield* f(new Shape(level), 1, o);
}
