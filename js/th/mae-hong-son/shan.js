// Halls and roofs as the Shan build them: sheets of zinc in many tiers, each with an edge of cut metal like lace, towers of small roofs over the
// holy places, and white chedis with golden tops.
import { pyramid } from '../kit/roof.js';
import { chattra, niche, rings } from '../kit/chedi.js';
import { column, frame, wall } from '../kit/halls.js';
import { singha } from '../kit/figures.js';
import { lotus, octagon, square, step } from '../kit/outline.js';
const { max, min, round } = Math;
const ZINC = { style: 'plain', mat: 'iron', field: 0xc6cbcb, border: 'none', bw: 0, board: null, comb: false, sag: 0, age: 0.12, soffitColour: 0x74452a, eave: 'wash', rib: 'wash' }; // prettier-ignore
export const LACE = 0xf4eed8,
  LIGHT = 0xffdc98;
export const white = (g, o) => g.ink('wash', 0xf4f1e8, { age: 0.18, glow: 0.8, ...o });
export const gilt = (g, o) => g.ink('gold', undefined, { age: 0.12, glow: 1, ...o });
const SIDES = (w, l) => [[0, l / 2, w], [90, w / 2, l], [180, l / 2, w], [270, w / 2, l]]; // prettier-ignore

/** the lace round an eave: a hanging strip, a leaf that curls up at each corner, a crest over the middle of each side, a string of lights */
export function lace(g, w, l, y, { h = 0.34, colour = LACE, light = true, crest = 1 } = {}) {
  for (const [a, d, s] of SIDES(w, l)) {
    g.push().turn(a);
    if (g.shows(h)) {
      g.ink(g.fine ? 'lattice' : 'wash', colour, { age: 0.1, glow: 0.9 });
      const Q = [[-s / 2, y - h, d + 0.03], [s / 2, y - h, d + 0.03], [s / 2, y + 0.06, d + 0.03], [-s / 2, y + 0.06, d + 0.03]]; // prettier-ignore
      g.quad(...Q, { E: false });
      if (g.fine) g.quad(Q[1], Q[0], Q[3], Q[2], { E: false });
    }
    if (g.fine) {
      const k = h * 2.1;
      g.ink('kanok', undefined, { age: 0.1, glow: 1 });
      g.push().move(s / 2, y, d).turn(-45).plate([[-0.1, 0], [0.32, 0.1], [0.62, 0.42], [0.66, 1.05], [0.34, 0.66], [0.02, 0.5], [-0.3, 0.24]].map(([x, q]) => [x * k, q * k]), 0, 0.05).pop(); // prettier-ignore
      if (crest && s > 2) g.push().move(0, y, d).plate([[-1, 0], [1, 0], [0.62, 0.22], [0.5, 0.55], [0.22, 0.62], [0, 1.25], [-0.22, 0.62], [-0.5, 0.55], [-0.62, 0.22]].map(([x, q]) => [x * k * crest, q * k * crest]), 0, 0.05).pop(); // prettier-ignore
    }
    if (light) g.ink('lamp', LIGHT).quad([-s / 2, y + 0.06, d + 0.05], [s / 2, y + 0.06, d + 0.05], [s / 2, y + 0.13, d + 0.04], [-s / 2, y + 0.13, d + 0.04], { E: false }); // prettier-ignore
    g.pop();
  }
}
/** Tiers of roof over w x l, the lowest eave at y. T: [[run inwards, slope, height of the wall above it, how far the next eave stands out], ...]. -> [y, w, l] over the last wall */
export function tiers(g, w, l, y, T, { skin = (g) => white(g), light = true, h = 0.34, crest = 1 } = {}) {
  T.forEach(([run, slope, up, out], i) => {
    const W = max(0.02, w - 2 * run), L = max(0.02, l - 2 * run), rise = (min(run, w / 2, l / 2)) * slope; // prettier-ignore
    pyramid(g, w, l, y, rise, W, L, ZINC);
    lace(g, w, l, y, { h: h * (1 - i * 0.12), light, crest });
    y += rise;
    if (up) {
      skin(g).box(0, y - 0.15, 0, W, up + 0.35, L, { no: 'yY' });
      // painted panels in the wall between two roofs
      if (g.fine)
        for (const [a, d, s] of SIDES(W, L)) {
          const n = max(1, round(s / 1.5));
          g.push().turn(a).ink('lattice', 0xb8862c, { age: 0.1, glow: 0.8 });
          for (let k = 0; k < n; k++) g.quad([((k + 0.12) / n - 0.5) * s, y + 0.08, d + 0.02], [((k + 0.88) / n - 0.5) * s, y + 0.08, d + 0.02], [((k + 0.88) / n - 0.5) * s, y + up * 0.86, d + 0.02], [((k + 0.12) / n - 0.5) * s, y + up * 0.86, d + 0.02], { E: false }); // prettier-ignore
          g.pop();
        }
      y += up;
      w = W + 2 * out;
      l = L + 2 * out;
    } else [w, l] = [W, L];
  });
  // what is left open at the top gets a small hipped roof, out of which a tower can rise
  const q = T[T.length - 1][2] ? min(w, l) : 0;
  if (q) (pyramid(g, w, l, y, q * 0.3, w - q + 0.02, l - q + 0.02, ZINC), lace(g, w, l, y, { h: h * 0.65, light: false, crest }));
  return [y, w, l];
}
/** A tower of small square roofs, w wide at its foot, n tiers, with a gilded bud and parasol: twice as high as it is wide */
export function tower(g, w, y, n, { light = true } = {}) {
  for (let i = 0; i < n; i++) {
    const run = w * 0.17, up = w * 0.13; // prettier-ignore
    pyramid(g, w, w, y, run * 1.05, w - 2 * run, w - 2 * run, ZINC);
    lace(g, w, w, y, { h: max(0.12, w * 0.075), light: light && i % 2 === 0, crest: 0.9 });
    y += run * 1.05;
    (i % 2 ? white(g) : gilt(g)).box(0, y - 0.1, 0, w - 2 * run, up + 0.14, w - 2 * run, { no: 'yY' });
    y += up;
    w *= 0.77;
  }
  const r = w * 0.36;
  gilt(g).push().move(0, y - 0.04, 0).round([[r * 1.3, 0], [r * 1.35, r * 0.3], [r * 0.9, r * 0.5], [r * 1.1, r], [r * 0.95, r * 1.6], [r * 0.5, r * 2.3], [r * 0.3, r * 3], [r * 0.42, r * 3.6], [r * 0.2, r * 4.6], [r * 0.06, r * 6]], 12).pop(); // prettier-ignore
  g.at(0, y + r * 5, 0, 0, 1, (g) => chattra(g, r * 1.1, r * 4.4, 4));
  return y + r * 9;
}
const PANES = 0x2f6a5c;
/** A hall w x l over its eaves on a white plinth. o: floor, high: of the walls to the eave; over: from eave to wall; T: tiers; porches: [{ x, w, d, n }] in front (z +), each with its own stair and tower;
 *  spire: [w, n, z]; cols: ink of the columns; inside(g, room): what stands in it; ceil: height of the ceiling over the floor.
 *  only: 'house', 'roof' or 'inside' draws one of these three, so that each can be as fine as one is near to it */
export function* chong(
  g,
  {
    w,
    l,
    floor: F = 1.4,
    high = 3,
    over = 1.3,
    T,
    porches = [],
    spire,
    cols = ['gold'],
    inside,
    trim = 0xb8862c,
    back = false,
    pane = PANES,
    every = 3.1,
    only,
  },
) {
  // prettier-ignore
  const W = w - 2 * over, L = l - 2 * over, t = 0.3, H = high + over * T[0][1] - 0.12; // prettier-ignore
  const [run, slope, up] = T[0], X = w / 2 - run - 0.1, Z = l / 2 - run - 0.1, C = high + run * slope, draws = (what) => !only || only === what; // prettier-ignore
  if (draws('inside') && inside) g.at(0, F, 0, 0, 1, (g) => inside(g, { w: W - 2 * t, l: L - 2 * t, x: X, z: Z, h: C }));
  if (only === 'inside') return;
  if (draws('house')) yield* house();
  if (draws('roof')) yield* roofs();
  function* house() {
    white(g, { age: 0.35 }).courses(square(W + 0.5, L + 0.5), [
      [0.18, 0],
      [0.18, 0.25],
      [0, 0.4],
      [0, F - 0.3],
      [0.16, F - 0.18],
      [0.16, F],
    ]);
    g.ink('teak', 0x8a5530, { age: 0.05 }).flat(square(W - 0.2, L - 0.2), F + 0.01);
    // walls with windows all round, and a door behind every porch
    for (const [a, d, s] of SIDES(W, L)) {
      const D =
        a === 0
          ? porches.map((p) => ({ x: p.x, y: 0, w: 2.6, h: 2.7 }))
          : a === 180 && back
            ? [{ x: back === true ? 0 : back, y: 0, w: 1.8, h: 2.5 }]
            : [];
      const n = max(1, round(s / every)), N = Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * s).filter((x) => D.every((q) => Math.abs(q.x - x) > 2.6)).map((x) => ({ x, y: 0.85, w: 1.25, h: 1.75, arch: 0.35 })); // prettier-ignore
      g.push().turn(a).move(0, F, d);
      wall(g, s, H, t, [...D, ...N], {
        mat: 'wash',
        colour: 0xf4f1e8,
        o: { age: 0.2, glow: 0.7 },
        inside: ['wash', 0xeae0c4, { age: 0.1 }],
      });
      if (g.fine) {
        for (const q of N)
          g.at(q.x, q.y, 0, 0, 1, (g) =>
            frame(g, q.w, q.h, {
              crown: 'plain',
              leaves: 'open',
              skin: 'teak',
              colour: trim,
              door: 'teak',
              doorColour: pane,
              t,
              age: 0.15,
            }),
          );
        for (const q of D)
          g.at(q.x, q.y, 0, 0, 1, (g) =>
            frame(g, q.w, q.h, {
              crown: 'flame',
              leaves: 'open',
              skin: 'gold',
              door: 'door',
              doorColour: 0x6a1a12,
              sill: false,
              t,
            }),
          );
        g.ink('stencil', 0x7a1e14, { age: 0.1 }).box(0, H - 0.34, 0.03, s, 0.22, 0.08, { under: true, no: 'xX' });
      }
      g.pop();
    }
    yield;
    // columns under the edge of the upper roof, a painted ceiling over the middle
    if (g.fine) {
      const nx = max(2, round((2 * X) / 4.4)), nz = max(2, round((2 * Z) / 4.4)); // prettier-ignore
      for (let i = 0; i <= nx; i++)
        for (let k = 0; k <= nz; k++) {
          const x = X - (2 * X * i) / nx, edge = i === 0 || i === nx; // prettier-ignore
          // a way stays open from each door, and from the altar down the middle
          if (!edge && (k === 0 || Math.abs(x) < 2.8 || X < 5)) continue;
          if (k >= nz - 1 && porches.some((p) => Math.abs(p.x - x) < 1.9)) continue;
          g.push().move(x, F, -Z + (2 * Z * k) / nz);
          column(g, 0.2, C, { mat: cols[0], colour: cols[1], o: { age: 0.1, glow: 0.7, ...cols[2] } });
          g.pop();
        }
      g.ink('stencil', 0x7a1a12, { age: 0.05, glow: 0.6 }).push().move(0, F + C + (up || 0) * 0.75, 0).quad([-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z], { E: false }); // prettier-ignore
      // gilded beams under it, a lamp between them
      g.ink('kanok', undefined, { age: 0.1, glow: 0.6 });
      for (let i = 0; i <= nx; i++) g.box(X - (2 * X * i) / nx, -0.14, 0, 0.26, 0.14, 2 * Z, { under: true, no: 'YzZ' });
      for (let k = 0; k <= nz; k++) g.box(0, -0.12, -Z + (2 * Z * k) / nz, 2 * X, 0.12, 0.26, { under: true, no: 'YxX' });
      for (let k = 1; k < nz; k += 2) g.ink('lamp', 0xffe0a8, { p: 0.3 }).ball(0, -0.5, -Z + (2 * Z * k) / nz, 0.2, 0.28, 0.2, 10).ink('bronze').box(0, -0.25, -Z + (2 * Z * k) / nz, 0.03, 0.25, 0.03); // prettier-ignore
      g.pop();
      white(g)
        .push()
        .move(0, F + C - 0.1, 0); // the inner face of the wall between the roofs
      for (const [a, d, s] of SIDES(2 * X, 2 * Z)) g.push().turn(a).quad([s / 2, 0, d], [-s / 2, 0, d], [-s / 2, (up || 0) * 0.75 + 0.1, d], [s / 2, (up || 0) * 0.75 + 0.1, d], { E: false }).pop(); // prettier-ignore
      g.pop();
    }
    for (const p of porches) {
      yield;
      // a stair of white masonry under a roof with a tower of its own
      const z0 = L / 2, z1 = l / 2 + p.d - 0.3, n = round(F / 0.175), stair = n * 0.32, zf = l / 2 + p.d - stair, a = p.w / 2 - 0.4; // prettier-ignore
      g.push().move(p.x, 0, 0);
      white(g, { age: 0.3 }).box(0, 0, (z0 + zf) / 2, p.w - 0.8, F, zf - z0, { no: 'YZ' });
      g.ink('tiles', 0x9a5a40, { age: 0.2 }).quad([-a, F + 0.01, zf], [a, F + 0.01, zf], [a, F + 0.01, z0], [-a, F + 0.01, z0]);
      g.ink('terrazzo', 0xb8b0a0, { age: 0.3 });
      if (g.fine)
        for (let i = 0; i < n; i++) g.box(0, 0, zf + (i + 0.5) * 0.32, 2 * a - 1.4, F - i * 0.175, 0.32, { no: 'yxXz' }); // prettier-ignore
      else g.quad([-a, 0, zf + stair], [a, 0, zf + stair], [a, F, zf], [-a, F, zf]);
      g.both((g) => {
        white(g, { age: 0.3 }).push().move(a - 0.35, 0, 0).turn(-90).plate([[zf, 0], [zf + stair + 0.3, 0], [zf + stair + 0.3, 0.75], [zf, F + 0.75]], -0.35, 0.7).pop(); // prettier-ignore
        for (const z of [z1, (z1 + zf) / 2, zf - 0.1]) column(g.push().move(a - 0.35, z > zf ? max(0, F * (1 - (z - zf) / stair)) + 0.6 : F, z), 0.16, (z > zf ? F - max(0, F * (1 - (z - zf) / stair)) - 0.6 : 0) + high + 0.35, { mat: 'wash', colour: 0xf4f1e8, lotus: true }), g.pop(); // prettier-ignore
        if (g.fine) g.push().move(a - 0.35, 0.75, zf + stair + 0.15), singha(g, 1.15, { skin: 'wash', colour: 0xf4f1e8 }), g.pop(); // prettier-ignore
      });
      g.pop();
    }
  }
  function* roofs() {
    const [y] = tiers(g, w, l, F + high, T);
    if (spire) g.at(0, 0, spire[2] || 0, 0, 1, (g) => tower(g, spire[0], y - (spire[3] || 0), spire[1]));
    for (const p of porches) {
      yield;
      const z0 = L / 2, z1 = l / 2 + p.d - 0.3, pl = z1 + 0.7 - (z0 - 0.6), pc = (z1 + 0.7 + z0 - 0.6) / 2; // prettier-ignore
      g.push().move(p.x, 0, pc);
      const m = min(p.w, pl), [q] = tiers(g, p.w + 0.5, pl, F + high + 0.25, [[m * 0.17, 0.62, 0.5, 0.5], [m * 0.17, 0.75, 0.4, 0.4]]); // prettier-ignore
      tower(g, p.s ?? m * 0.52, q - 0.1, p.n ?? 4);
      g.pop();
    }
  }
}
/** A white chedi with a golden top, r: radius of its lowest terrace; 2.6 r high */
export function shanChedi(g, r, { niches = true, light = true } = {}) {
  const k = r / 6;
  g.push().grow(k);
  white(g).courses(octagon(12), step(1, 0.14));
  g.push().move(0, 1, 0);
  white(g).courses(octagon(10.4), lotus(1.1, 0.22)).pop();
  g.push().move(0, 2.1, 0);
  white(g).courses(octagon(8.9), lotus(1.1, 0.2)).pop();
  white(g).round([[4.1, 3.2], [4.15, 3.45], [3.9, 3.6], [3.95, 3.85], [3.65, 4], [3.7, 4.3], [3.4, 4.45], [3.45, 4.7], [3.2, 4.8]], 36); // prettier-ignore
  gilt(g).round(
    [
      [3.3, 4.75],
      [3.42, 4.85],
      [3.42, 5],
      [3.25, 5.1],
    ],
    36,
  );
  white(g).round(
    [
      [3.2, 5.05],
      [3.1, 5.4],
      [2.75, 6.2],
      [2.5, 7],
      [2.25, 7.7],
      [1.85, 8.3],
    ],
    36,
  );
  gilt(g).round(
    [
      [2.62, 6.75],
      [2.72, 6.85],
      [2.66, 7.05],
      [2.5, 7.1],
    ],
    36,
  );
  gilt(g).round(rings(2, 0.95, 2.7, 7, 8.2), 28);
  g.push().move(0, 10.85, 0).ink('petal', undefined, { age: 0.1, glow: 1 }).round([[0.85, 0], [1.12, 0.25], [1.05, 0.4], [0.7, 0.5], [1, 0.8], [0.78, 0.95]], 24); // prettier-ignore
  gilt(g).round(
    [
      [0.72, 0.9],
      [0.86, 1.3],
      [0.74, 2],
      [0.42, 2.9],
      [0.2, 3.5],
    ],
    24,
  );
  chattra(g.move(0, 3.3, 0), 0.62, 2, 5);
  g.pop();
  if (light)
    for (const [q, y] of [[5.6, 1.06], [4.7, 2.2], [4.05, 3.95], [3.45, 5.02], [2.72, 7.08], [1.9, 8.75], [1.5, 9.9]]) g.ink('lamp', LIGHT).push().move(0, y, 0).round([[q + 0.03, 0], [q + 0.05, 0.05], [q, 0.09]], g.sides(28, 10)).pop(); // prettier-ignore
  if (niches)
    g.ring(4, (g) => {
      g.move(0, 0.95, 4.5);
      niche(g, 2.2, 4.4, 0.9, { skin: (g, where) => (where === 'base' || where === 'body' ? white(g) : gilt(g)), back: 0x7a1e14, inside: (g) => g.fine && gilt(g).round([[0.42, 0], [0.45, 0.2], [0.3, 0.35], [0.26, 0.8], [0.12, 1], [0.15, 1.2], [0, 1.5]], 12) }); // prettier-ignore
    });
  g.pop();
}
