// Round the temple: the lagoon that holds its picture, the path about it, the stair down from the deck on the hill, the boards on which the carvers
// stand, and what sun and salt do to the wood. Lagoon, path and the long workshop after the open map.
import { M } from '../kit/mats.js';
import { shed } from '../kit/houses.js';
import { lampPost } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { afloat, lotusPatch } from '../sukhothai-mahathat/forms.js';
import { ferry } from '../market/boats.js';
import { being, carved, plain, PALE, TEAK } from './wood.js';
const { sin, cos, PI, floor, hypot, round } = Math;
export const LAGOON = [[-117, 59], [-46, 57], [-26, 63], [-18, 70], [-15, 77], [-20, 82], [-34, 82], [-48, 79], [-58, 92], [-80, 92], [-90, 84], [-98, 72], [-111, 69]]; // prettier-ignore
const WATER = -0.7, DECK = 11.8; // prettier-ignore

/** Silver where the sun and the rain reach the wood, brown under the eaves, here and there a piece that was carved anew last year */
export const weather = () => ({
  main: `
  if (id == ${M.carving} || (id == ${M.teak} && abs(vL.y - 2.4) > .02) || id == ${M.shingle}) {
    vec2 a = abs(vL.xz);
    bool within = vL.y > 2.35 && vL.y < 21.5 && ((a.x < 42. && a.y < 9.4) || (a.y < 34. && a.x < 7.9) || a.x + a.y < 18.);
    if (!within && a.x < 60. && a.y < 60.) {
      vec4 w = ns(vL.xz * .023 + vL.y * .013), f = ns(vec2(vL.x + vL.z, vL.y * .45) * .17);
      float grey = (w.r - .45) * 1.5 + (f.g - .5) * .9 + smoothstep(6., 70., vL.y) * .28 + max(N.y, 0.) * .5 - max(-N.y, 0.) * .6 + smoothstep(12., -40., vL.z) * .22;
      grey = clamp(grey, 0., 1.) * .72;
      float l = dot(alb, vec3(.35, .5, .15));
      alb = mix(alb, vec3(1.42, 1.36, 1.25) * l + .012, grey);
      vec3 c = floor(vL / vec3(2.7, 3.9, 2.7));
      float h = fract(sin(dot(c, vec3(12.99, 78.23, 37.72))) * 43758.5);
      if (h > .945) alb = mix(alb, l * vec3(2.5, 1.62, .92) + vec3(.03, .015, .004), .62);
      ro = mix(ro, .95, grey);
    }
  }`,
});

const ring = [[-2, 58], [1, 69], [-6, 84], [-18, 92], [-49, 98], [-100, 99], [-106, 86], [-121, 66], [-124, 44], [-116, 12], [-90, 2], [-62, 14]]; // prettier-ignore
export function lagoon(P) {
  P.part('lagoon', { near: 300, close: 0, solid: true }, (g) => {
    P.basin(g, LAGOON, WATER, {
      rim: 0.45,
      high: 0.78,
      deep: 2,
      mat: 'laterite',
      ink: { age: 0.35 },
      colour: 0x1c3a34,
      calm: 0.4,
    });
  });
  P.part('path round the lagoon', { near: 220, close: 0, solid: false }, (g) => {
    P.path(g, ring, 3.4, { mat: 'slabs', colour: 0xb09c80, ink: { age: 0.6 }, lift: 0.06, step: 5, smooth: 3 });
  });
  // the deck on the hill, whence one sees it first, and the long stair down to the water
  P.part('deck', { near: 240, close: 14 }, (g) => {
    g.push().move(-45, DECK, 126.6);
    plain(g, 0x7a5a40, { age: 0.6, q: 1 }).box(0, -0.18, 0, 19, 0.2, 16, { under: true });
    plain(g, 0x5c4230, { age: 0.5 });
    for (const x of [-9, -4.5, 0, 4.5, 9]) for (const z of [-7.7, -4, 0, 5]) g.box(x, -5.4, z, 0.3, 5.3, 0.3, { no: 'yY' });
    const rail = (x0, a, x1, b) => {
      const n = round(hypot(x1 - x0, b - a) / 1.6);
      for (let i = 0; i <= n; i++) g.box(x0 + ((x1 - x0) * i) / n, 0, a + ((b - a) * i) / n, 0.13, 1.08, 0.13);
      for (const y of [0.45, 0.98]) g.beam([x0, y, a], [x1, y, b], 0.09);
    };
    (rail(-9.4, -7.9, -2.4, -7.9), rail(2.4, -7.9, 9.4, -7.9), rail(-9.4, -7.9, -9.4, 7.9), rail(9.4, -7.9, 9.4, 7.9));
    // two carved posts where the stair begins
    for (const s of [-1, 1]) carved(g, PALE, { age: 0.4 }).box(s * 2.5, 0, -7.9, 0.34, 1.7, 0.34).box(s * 2.5, 1.7, -7.9, 0.46, 0.2, 0.46).box(s * 2.5, 1.9, -7.9, 0.4, 0.6, 0.4, { top: 0.05 }); // prettier-ignore
    for (const x of [-6, 6]) { plain(g, 0x7a5a40, { q: 1 }).box(x, 0.4, 2.4, 3, 0.09, 0.5, { under: true }); for (const e of [-1.2, 1.2]) g.box(x + e, 0, 2.4, 0.12, 0.4, 0.4); } // prettier-ignore
    g.pop();
  });
  P.part('stair of the hill', { near: 160, close: 0 }, (g) => {
    P.steps(g, { x: -45, z: 118.6, turn: 180, w: 4.4, y: DECK, rise: 0.18, tread: 0.32, mat: 'laterite', ink: { age: 0.4 }, cheeks: 0.5, cheekMat: 'laterite' }); // prettier-ignore
  });
  // a jetty with boats
  P.part('jetty', { near: 120, close: 10 }, (g) => {
    g.push().move(-40, 0.12, 60.2);
    plain(g, 0x7a5a40, { age: 0.6, q: 1 }).box(0, -0.12, 0, 9, 0.14, 5.4, { under: true });
    plain(g, 0x5c4230, { age: 0.6 });
    for (const x of [-4.2, 0, 4.2]) g.box(x, -3, 2.5, 0.24, 3.9, 0.24);
    g.pop();
  });
  P.copies('boat of the lagoon', { near: 60, close: 8, far: 260, solid: false }, (g) => ferry(g, 7.2), [[-45.6, WATER, 65.2, 88, 1, 0x9a3a2a], [-36.4, WATER, 65.6, 93, 1, 0x2a6a5a], [-74, WATER, 74, 40, 1, 0xc8983a]]); // prettier-ignore
  const pads = [], posts = [], r = dice(11); // prettier-ignore
  for (const [x, z, n] of [[-104, 63, 5], [-84, 88, 6], [-62, 87, 5], [-24, 77, 5], [-60, 60, 3], [-93, 78, 4]]) for (let i = 0; i < n; i++) { const a = r() * 6.28, q = 1 + 4 * r(); pads.push([x + cos(a) * q, WATER + 0.02, z + sin(a) * q * 0.45, r() * 360, 0.8 + r() * 0.5]); } // prettier-ignore
  P.copies('lotus', { near: 30, far: 170, solid: false }, (g) => lotusPatch(g, 4, undefined, true), afloat(pads, LAGOON));
  for (let i = 0; i < ring.length - 1; i++) { const [a, b] = ring[i], [c, d] = ring[i + 1], l = hypot(c - a, d - b), n = round(l / 15) || 1; for (let k = 0; k < n; k++) posts.push([a + ((c - a) * k) / n + ((d - b) / l) * 2.4, 0, b + ((d - b) * k) / n - ((c - a) / l) * 2.4]); } // prettier-ignore
  P.copies('lamp post', { near: 50, far: 300 }, (g) => lampPost(g, 3.4, { colour: 0x4a3626 }), posts);
  for (const [x, y, z] of posts) P.lamp(x, y + 3.4, z, 0.55, 0xffdca8);
  P.lamp(-45, DECK + 3, 131, 0.7, 0xffdca8);
  P.crowd(-45, 123.5, 9, 4, { y: DECK + 0.02, turn: 180 });
  P.crowd(-40, 59, 4, 1.8, { y: 0.14, turn: 0 });
  P.walk(ring.slice(0, 6), { width: 2.4, perMetre: 0.1 });
  P.walk(ring.slice(5), { width: 2.4, perMetre: 0.06 });
  P.sound('birds', -70, 4, 98, { r: 60 });
  P.point({ id: 'deck', name: 'The deck on the hill', local: 'จุดชมวิว', x: -45, y: DECK, z: 130, r: 6, kind: 'view', about: 'From here one looks down on the whole temple and its picture in the lagoon. The stair leads to the water.' }); // prettier-ignore
}

/** poles and boards before a wall under repair, on three heights; carvers at work */
export function scaffold(P) {
  const L = [-36.5, -17.5], z0 = 12.6, z1 = 14.2, H = [3.1, 6.2, 9.3], n = 7; // prettier-ignore
  P.part('scaffold', { near: 170, close: 3 }, (g) => {
    const pole = (a, b, r) => (g.fine ? g.ink('bamboo', 0xb89a5a, { age: 0.5 }).tube([[...a, r], [...b, r]], 4) : g.ink('teak', 0xa88a50).beam(a, b, r * 2)); // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const x = L[0] + ((L[1] - L[0]) * i) / n;
      for (const z of [z0, z1]) pole([x, 0, z], [x, 11.2 + ((i * 7) % 3) * 0.3, z], 0.055);
      if (g.fine) for (const y of H) pole([x, y - 0.1, z0 - 0.2], [x, y - 0.1, z1 + 0.3], 0.045);
    }
    for (const y of H) {
      for (const z of [z0, z1]) for (const u of [-0.1, 1]) if (g.fine || u > 0) pole([L[0] - 0.5, y + u, z], [L[1] + 0.5, y + u, z], 0.045); // prettier-ignore
      plain(g, 0xa07c50, { age: 0.3, q: 1 }).box((L[0] + L[1]) / 2, y - 0.04, (z0 + z1) / 2, L[1] - L[0], 0.06, 1.35, { under: true }); // prettier-ignore
    }
    if (g.fine) for (let i = 0; i < n; i += 2) { const x = L[0] + ((L[1] - L[0]) * i) / n, w = (L[1] - L[0]) / n; pole([x, 0, z1 + 0.08], [x + w * 2, 9.2, z1 + 0.08], 0.045); } // prettier-ignore
    // a net of green against the dust over a part of it, new pieces waiting to be pegged in
    g.solid(false).ink('cloth', 0x3a6a4a, { p: 0.4, age: 0.3 }).quad([L[0], 6.3, z1 + 0.12], [L[0] + 8.1, 6.3, z1 + 0.12], [L[0] + 8.1, 11, z1 + 0.12], [L[0], 11, z1 + 0.12], { E: false }); // prettier-ignore
    if (g.fine) for (const [x, y] of [[-20, 6.2], [-22.4, 6.2], [-25, 3.1]]) g.at(x, y, z0 + 0.35, 0, 1.5, (g) => being(g, floor(-x) % 3)); // prettier-ignore
    g.solid(true);
  });
  for (const [x, y] of [[-20.5, H[0]], [-28, H[0]], [-24, H[1]], [-19, H[2]]]) P.crowd(x, 13.6, 1, 0.3, { y: y + 0.03, turn: 180 }); // prettier-ignore
  P.sound('birds', -27, 9, 14, { r: 30 });
}

/** the long hall in which the large pieces are made */
export function workshops(P) {
  P.roof(-92, 35, 7, 13, 34, 4.6);
  P.part('long workshop', { near: 150, close: 16 }, (g) => {
    g.at(-92, 0, 35, 7, 1, (g) => {
      shed(g, 13, 34, { h: 4.6, posts: 5.6, age: 0.6 });
      const r = dice(9);
      for (let i = 0; i < 10; i++)
        g.at(i % 2 ? 3 : -3, 0, -14 + floor(i / 2) * 6.8, 90 + 10 * (r() - 0.5), 1, (g) => {
          plain(g, 0xa87848, { age: 0.1 }).both((g) => g.box(1.4, 0, 0, 0.16, 0.6, 1));
          if (i % 3) return carved(g, 0xb58a58, { age: 0.05 }).box(0, 0.6, 0, 3.6, 0.3 + 0.3 * r(), 0.8);
          if (g.fine) (g.push().move(-1.9, 0.85, 0).roll(-90).size(3.6), being(g, i % 4), g.pop());
        });
      // trunks that lie ready
      for (let i = 0; i < 12; i++) plain(g, 0x9a6e48, { age: 0.35 }).at(9 + (i % 4) * 0.8 + 0.4 * (floor(i / 4) % 2), 0.38 + floor(i / 4) * 0.68, 4, 0, 1, (g) => g.push().tilt(90).round([[0, -4], [0.38, -4], [0.36, 4], [0, 4]], g.sides(12, 6)).pop()); // prettier-ignore
    });
  });
  P.crowd(-92, 35, 6, 5);
}
