// Built things of town, road and water: clock towers, bridges of steel, piers, long boats, statues' pedestals. Fronts look towards +z.
import { indented, lotus, octagon, polygon, square } from './outline.js';
import { pyramid } from './roof.js';
import { chedi } from './chedi.js';
const { max, round, sin, cos, PI, hypot, min } = Math;
/** a dial d wide that stands at z = 0 and faces +z; P.moves() can turn hands of your own, these stand at the given time */
export function dial(g, d, { hour = 10.2, back = 0xf4f0e4, ink = 0x2a2018, night = true } = {}) {
  const r = d / 2;
  g.ink('gold').push().move(0, 0, 0).tilt(90).round([[r * 1.12, -0.02], [r * 1.12, d * 0.05], [r, d * 0.07]], 28).pop(); // prettier-ignore
  g.ink(night ? 'lamp' : 'plain', back).push().move(0, 0, d * 0.03).tilt(90).round([[r, 0], [0, 0.004]], 28).pop(); // prettier-ignore
  g.ink('plain', ink);
  for (let i = 0; i < 12; i++)
    g.at(0, 0, d * 0.045, 0, 1, (g) => g.roll(-i * 30).box(0, r * 0.78, 0, r * (i % 3 ? 0.04 : 0.08), r * 0.14, 0.01));
  const hand = (a, l, w) => g.at(0, 0, d * 0.06, 0, 1, (g) => g.roll(-a).box(0, -r * 0.12, 0, w, l, 0.015));
  hand((hour % 12) * 30, r * 0.6, r * 0.09);
  hand((hour % 1) * 360, r * 0.9, r * 0.055);
  return g;
}
/** A clock tower h high. style: 'gold' (ornate, as at Chiang Rai), 'plain' (four-square, of a provincial town), 'sino' */
export function clockTower(g, h = 12, { style = 'plain', colour = 0xf0e4c4, hour = 10.2 } = {}) {
  const w = h * 0.19, wash = (o) => g.ink('paint', colour, { age: 0.3, glow: 0.9, ...o }); // prettier-ignore
  if (style === 'gold') {
    const gilt = () => g.ink('kanok', undefined, { glow: 1, age: 0.1 }), leaf = () => g.ink('gold', undefined, { glow: 1, age: 0.1 }); // prettier-ignore
    leaf();
    g.courses(octagon(w * 3), lotus(h * 0.07, w * 0.14)).push().move(0, h * 0.07, 0).courses(indented(w * 1.7, 2, 0.13), lotus(h * 0.16, w * 0.24)).pop(); // prettier-ignore
    gilt();
    g.push().move(0, h * 0.23, 0).loft([[w * 0.42, 0], [w * 0.36, h * 0.05], [w * 0.36, h * 0.18], [w * 0.62, h * 0.25]], indented(2, 2, 0.13)).pop(); // prettier-ignore
    if (g.fine) for (let i = 0; i < 4; i++) g.at(0, h * 0.2, 0, i * 90 + 45, 1, (g) => (leaf(), g.tube([[0, 0, w * 0.8, 0.09], [0, h * 0.09, w * 0.95, 0.08], [0, h * 0.2, w * 0.72, 0.07], [0, h * 0.27, w * 0.95, 0.05], [0, h * 0.34, w * 1.2, 0]], 6, { smooth: 3 }))); // prettier-ignore
    leaf();
    g.push().move(0, h * 0.48, 0).courses(square(w * 1.35), [[0, 0], [w * 0.1, h * 0.015], [0, h * 0.03], [0, h * 0.18], [w * 0.12, h * 0.2]]).pop(); // prettier-ignore
    for (let i = 0; i < 4; i++) g.at(0, h * 0.585, 0, i * 90, 1, (g) => g.at(0, 0, w * 0.69, 0, 1, (g) => (dial(g, w * 0.95, { hour }), gilt(), g.plate([[-w * 0.75, h * 0.09], [w * 0.75, h * 0.09], [w * 0.42, h * 0.15], [0, h * 0.27], [-w * 0.42, h * 0.15]], 0.02, 0.06)))); // prettier-ignore
    g.at(0, h * 0.68, 0, 0, 1, (g) => chedi(g, h * 0.32, { terraces: 0, base: 'indented', foot: 0.55 }));
    return g;
  }
  wash();
  g.courses(square(w * 1.9), lotus(h * 0.06, w * 0.08)).push().move(0, h * 0.06, 0).courses(square(w * 1.25), [[w * 0.12, 0], [w * 0.12, h * 0.1], [0, h * 0.12], [0, h * 0.52], [w * 0.05, h * 0.53], [w * 0.05, h * 0.55], [0, h * 0.56], [0, h * 0.74], [w * 0.22, h * 0.77], [w * 0.22, h * 0.785]]).pop(); // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.at(0, 0, 0, i * 90, 1, (g) => {
      g.at(0, h * 0.71, w * 0.63, 0, 1, (g) => dial(g, w * 0.92, { hour }));
      if (!g.fine) return;
      g.ink('paint', 0xfaf6ea, { age: 0.3, glow: 0.9 }).both((g) => g.box(w * 0.55, h * 0.18, w * 0.63, w * 0.14, h * 0.4, 0.06));
      g.ink('room').box(0, h * 0.24, w * 0.62, w * 0.3, h * 0.2, 0.04);
      if (style === 'sino') g.ink('stucco', undefined, { glow: 0.9 }).plate([[-w * 0.6, h * 0.8], [w * 0.6, h * 0.8], [w * 0.4, h * 0.86], [0, h * 0.91], [-w * 0.4, h * 0.86]], w * 0.7, 0.1); // prettier-ignore
    });
  if (style === 'sino')
    g.ink('paint', 0xb04a3a, { age: 0.3 }).push().move(0, h * 0.84, 0).round([[w * 0.62, 0], [w * 0.62, h * 0.03], [w * 0.5, h * 0.08], [w * 0.28, h * 0.12], [0.05, h * 0.135], [0, h * 0.16]], 16).pop(); // prettier-ignore
  else pyramid(g, w * 2.1, w * 2.1, h * 0.845, h * 0.13, 0, 0, { style: 'central' });
  return g;
}
/** One span of a truss bridge, l long along z from 0 to -l, w wide between the trusses, its deck at y = 0. kind: 'arch' (a curved upper chord, as over the Khwae Yai), 'flat', 'pony' (low). rail: a railway with planks; road: a paved deck */
export function truss(
  g,
  l,
  w = 4.2,
  {
    kind = 'arch',
    h = kind === 'pony' ? 2 : l * 0.19,
    deck = 'rail',
    colour = 0x3c4448,
    mat = 'metal',
    panels,
    age = 0.4,
    bow = 0.55,
  } = {},
) {
  const n = 2 * max(2, round((panels ?? l / 4.2) / 2)), p = l / n, t = max(0.12, h * 0.04), Y = (i) => (i <= 0 || i >= n ? 0 : kind === 'arch' ? h * (bow + (1 - bow) * sin(((i - 1) / (n - 2)) * PI)) : h); // prettier-ignore
  g.push().ink(mat, colour, { age });
  const bar = (a, b, k = 1, m = 1) => g.beam(a, b, t * k, t * k * m);
  g.both((g) => {
    const x = w / 2;
    bar([x, 0, 0], [x, 0, -l], 1.1, 1.4);
    for (let i = 0; i < n; i++) {
      bar([x, Y(i), -i * p], [x, Y(i + 1), -(i + 1) * p], 1.1, 1.1);
      if (i) bar([x, 0, -i * p], [x, Y(i), -i * p], 0.7);
      if (g.fine) i < n / 2 ? i && bar([x, Y(i), -i * p], [x, 0, -(i + 1) * p], 0.55) : i < n - 1 && bar([x, 0, -i * p], [x, Y(i + 1), -(i + 1) * p], 0.55); // prettier-ignore
    }
  });
  if (kind !== 'pony' && g.fine) for (let i = 1; i < n; i++) if (Y(i) > 3.6) { bar([-w / 2, Y(i), -i * p], [w / 2, Y(i), -i * p], 0.8); if (i < n - 1 && Y(i + 1) > 3.6) { bar([-w / 2, Y(i), -i * p], [w / 2, Y(i + 1), -(i + 1) * p], 0.4); bar([w / 2, Y(i), -i * p], [-w / 2, Y(i + 1), -(i + 1) * p], 0.4); } } // prettier-ignore
  if (g.fine) for (let i = 0; i <= n; i++) bar([-w / 2, -0.25, -i * p], [w / 2, -0.25, -i * p], 1, 1.6);
  if (deck === 'rail') rails(g, l, w * 0.62);
  else if (deck) g.ink('concrete', 0x8a867c, { age: 0.5 }).box(0, -0.22, -l / 2, w * 0.96, 0.22, l, { under: true });
  return g.pop();
}
/** a metre-gauge track on sleepers along z from 0 to -l, with a walk of planks between and beside the rails; the top of the rails at y = 0.12 */
export function rails(g, l, wide = 2.6, planks = true) {
  if (g.fine) {
    g.ink('teak', 0x4a3a2c, { age: 0.8 });
    const n = round(l / 0.62);
    for (let i = 0; i < n; i++) g.box(0, -0.14, -((i + 0.5) * l) / n, 2.0, 0.14, 0.22);
  } else g.ink('teak', 0x4a3a2c, { age: 0.8 }).quad([-1, -0.02, 0], [1, -0.02, 0], [1, -0.02, -l], [-1, -0.02, -l]);
  if (planks) g.ink('iron', 0x6a6a66, { age: 0.6 }).box(0, -0.0, -l / 2, 0.7, 0.03, l).both((g) => g.box(0.5 + wide * 0.25 + 0.12, 0, -l / 2, wide * 0.5 - 0.35, 0.03, l)); // prettier-ignore
  return g.ink('steel', 0x9a948c, { age: 0.4 }).both((g) => g.box(0.53, 0, -l / 2, 0.065, 0.12, l));
}
/** a pier of masonry for a bridge: its top at y = 0, h deep, w across the bridge, d along it */
export const pillar = (g, h, w = 5, d = 2, { mat = 'concrete', colour } = {}) => g.push().ink(mat, colour, { age: 0.6 }).move(0, -h, 0).loft([[1.14, 0], [1, h - 0.7], [1.1, h - 0.5], [1.1, h]], [[w / 2, d * 0.3], [w / 2, -d * 0.3], [w * 0.36, -d / 2], [-w * 0.36, -d / 2], [-w / 2, -d * 0.3], [-w / 2, d * 0.3], [-w * 0.36, d / 2], [w * 0.36, d / 2]], { lid: true }).pop(); // prettier-ignore
/** A pier or walkway of wood on posts along points [x, z], its deck at height y, w wide. down: how far the posts go below the deck; rail: height of a handrail or 0; lamps: metres between posts of lamps -> [[x, y, z]] */
export function jetty(
  g,
  line,
  y,
  w = 2,
  { down = 4, rail = 0, mat = 'teak', colour = 0x8a7258, age = 0.7, every = 3, lamps = 0 } = {},
) {
  const spots = [];
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), turn = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI, n = max(1, round(l / every)); // prettier-ignore
    g.at(a[0], y, a[1], turn, 1, (g) => {
      g.ink(mat, colour, { age, q: 1 });
      g.quad([-w / 2, 0, l], [w / 2, 0, l], [w / 2, 0, 0], [-w / 2, 0, 0], { U: [[0, -l], [w, -l], [w, 0], [0, 0]].map(([u, v]) => [v, u]) }); // prettier-ignore
      g.ink(mat, colour, { age }).box(0, -0.16, l / 2, w, 0.155, l, { no: 'Y', under: true });
      for (let k = 0; k <= n; k++) {
        const z = (l * k) / n;
        g.both((g) => g.box(w / 2 - 0.09, -down, z, 0.17, down + (rail && k % 1 === 0 ? rail : 0), 0.17));
        if (g.fine && down > 1.4) g.beam([-w / 2, -down * 0.5, z], [w / 2, -0.3, z], 0.06, 0.12);
      }
      if (rail)
        g.both((g) =>
          g
            .beam([w / 2 - 0.09, rail, 0], [w / 2 - 0.09, rail, l], 0.09, 0.07)
            .beam([w / 2 - 0.09, rail * 0.5, 0], [w / 2 - 0.09, rail * 0.5, l], 0.05, 0.07),
        );
    });
    if (lamps)
      for (let s = lamps - (run % lamps); s < l; s += lamps)
        spots.push([a[0] + ((b[0] - a[0]) * s) / l, y + 2.6, a[1] + ((b[1] - a[1]) * s) / l]);
    run += l;
  }
  return spots;
}
/** A long boat, l from stem to stern, its bow to +z, floating at y = 0. kind: 'longtail' (roof and an engine on its pole), 'paddle' (a small one with goods), 'rice' (a barge with a barrel roof); colour of its band */
export function boat(g, l = 9, { kind = 'longtail', colour = 0x2a6a9a, wood = 0x7a5030, goods = 0, ribbons = true } = {}) {
  const w = l * (kind === 'rice' ? 0.24 : 0.145), dep = l * (kind === 'rice' ? 0.09 : 0.055), up = kind === 'rice' ? 0.06 : kind === 'paddle' ? 0.05 : 0.17; // prettier-ignore
  const half = (t) => (w / 2) * sin(PI * min(1, 0.06 + t * 0.94)) ** 0.55 * (t > 0.75 ? 1 - ((t - 0.75) / 0.25) ** 1.8 * 0.94 : 1), sheer = (t) => dep * 0.55 + l * up * max(0, (t - 0.6) / 0.4) ** 2 + l * 0.02 * max(0, (0.25 - t) / 0.25) ** 2, keel = (t) => -dep * 0.45 + l * up * 0.8 * max(0, (t - 0.72) / 0.28) ** 2.2; // prettier-ignore
  const skin = (o) => (u, v) => { const t = v, a = (u - 0.5) * PI, x = sin(a) * abs_(sin(a)) ** -0.35 * half(t) * o, k = cos(a) ** 0.8; return [x, sheer(t) + (keel(t) - sheer(t)) * k * o, (t - 0.5) * l]; }; // prettier-ignore
  const abs_ = (x) => Math.max(1e-3, Math.abs(x));
  g.push()
    .ink('teak', wood, { age: 0.35 })
    .sheet(skin(1), 10, 16, { U: (u, v) => [u * w, v * l] });
  if (g.fine) {
    g.ink('teak', wood, { age: 0.4, q: 1 }).sheet((u, v) => skin(0.93)(1 - u, v), 8, 14, { ao: () => 0.7 });
    g.ink('glaze', colour).both((g) => g.tube(Array.from({ length: 15 }, (_, i) => ((t) => [half(t), sheer(t), (t - 0.5) * l, 0.045])(i / 14)), 5)); // prettier-ignore
    for (const t of kind === 'paddle' ? [0.3, 0.7] : [0.3, 0.42, 0.54, 0.66])
      g.ink('teak', wood, { q: 1 }).box(0, sheer(t) - 0.12, (t - 0.5) * l, half(t) * 1.9, 0.04, 0.24, { under: true });
  }
  if (kind === 'longtail') {
    const z0 = -l * 0.3, z1 = l * 0.16, y = dep + 1.15; // prettier-ignore
    g.ink('steel').both((g) => { for (const z of [z0, (z0 + z1) / 2, z1]) g.tube([[w * 0.44, dep * 0.5, z, 0.02], [w * 0.44, y, z, 0.02]], 5); }); // prettier-ignore
    g.ink('cloth', colour).sheet((u, v) => { const a = (u - 0.5) * 2.2; return [sin(a) * w * 0.62, y - 0.25 + cos(a) * 0.38, z1 + (z0 - z1) * v]; }, 6, 2); // prettier-ignore
    // the engine on its swivel and the long shaft behind
    g.ink('metal', 0x7a8084).box(0, dep * 0.6 + 0.1, -l * 0.43, 0.42, 0.4, 0.6, { under: true }).ink('steel').tube([[0, dep * 0.6 + 0.35, -l * 0.46, 0.035], [0, -0.35, -l * 0.46 - 3.2, 0.03]], 6); // prettier-ignore
    if (ribbons) [0xe0457a, 0xf0c030, 0x3a9a5a].forEach((c, i) => g.ink('cloth', c, { p: 0.3 }).tube([[0, sheer(0.985) - 0.1 - i * 0.12, l * 0.49 - i * 0.05, 0.09 - i * 0.01], [0.05, sheer(0.985) - 0.5 - i * 0.12, l * 0.49 + 0.1, 0.05], [0, sheer(0.985) - 0.85 - i * 0.1, l * 0.49 + 0.06, 0.02]], 6)); // prettier-ignore
  }
  if (kind === 'rice') g.ink('bamboo', undefined, { age: 0.5 }).sheet((u, v) => { const a = (u - 0.5) * PI; return [sin(a) * w * 0.47, sheer(0.4) - 0.05 + cos(a) * w * 0.42, l * (0.22 - 0.5 * v)]; }, 10, 3); // prettier-ignore
  if (goods && g.fine) for (let i = 0; i < 8; i++) g.ink('plain', [0xe0902a, 0xc83a2a, 0x8ab040, 0xe8c840, 0xe8e0d0][(i + goods) % 5], { age: 0.2 }).ball(((i % 2) - 0.5) * w * 0.4, sheer(0.5) - 0.05, (0.33 + 0.045 * i - 0.5) * l, w * 0.19, 0.12, 0.17, 7); // prettier-ignore
  return g.pop();
}
/** a pedestal of steps for a statue or a pillar */
export const pedestal = (g, w = 3, h = 1.6, mat = 'granite', colour) => g.ink(mat, colour, { age: 0.3, glow: 0.7 }).courses(square(w), [[w * 0.12, 0], [w * 0.12, h * 0.1], [w * 0.05, h * 0.1], [w * 0.05, h * 0.2], [0, h * 0.24], [-w * 0.03, h * 0.85], [w * 0.05, h * 0.92], [w * 0.05, h]]); // prettier-ignore
void [cos, polygon];
