// Wat Chedi Luang, Chiang Mai, with the city pillar and, next door, Wat Phan Tao. Plan from the open map; first height (82 m), earthquake and
// repair from Wikipedia; height of what stands (44 m), steps and niches worked out from the outline; five whole elephants on the south side from
// travel descriptions. Which of the great trees stands where is known for one of them only.
import { altar, hall, offerings, sala } from '../kit/halls.js';
import { chattra, niche } from '../kit/chedi.js';
import { buddha, elephant, naga, singha, yaksha } from '../kit/figures.js';
import { bench, bells, lampPost, pot, precinct, tung } from '../kit/parts.js';
import { indented, lotus, square } from '../kit/outline.js';
import { roof } from '../kit/roof.js';
import { dice, rubble } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
import { balustrade, circle, fence, hedge, incense, lanternStrings, monk, parasol, rect, relic, stairs, vihara, waist, far } from '../lanna/index.js'; // prettier-ignore
import { leaves, relaid, trodden } from '../lanna/wear.js';
export { place } from './place.js';
const { abs, atan2, cos, floor, hypot, max, min, round, sin, PI } = Math;
const WHITE = ['wash', 0xf4efe4, { age: 0.28, glow: 0.7 }],
  CLAY = 0x8a4630;
// the old brickwork: how much plaster is left on it, how much grows on it
const brick = (g, p = 0.12, q = 0.3, o = {}) => g.ink('brick', 0x9f7257, { p, q, age: 0.85, glow: 0.9, ...o });

export function build(P) {
  P.flood(0xffb060, 2.6, 60);
  ground(P);
  chedi(P);
  halls(P);
  pillar(P);
  phanTao(P);
  trees(P);
  life(P);
}

// ---- the broken chedi ----
const TERRACE = 16.4, // where the four stairs end and the relic chamber begins
  EDGE = 17.6; // half the width of that terrace
function chedi(P) {
  P.part('chedi', { near: far(P, 620), close: 40 }, function* (g) {
    // three great steps and between them the wall out of which the elephants come
    brick(g, 0.38, 0.4);
    g.courses(square(56), [[0.8, 0], [0.8, 0.5], [0.4, 0.62], [0.4, 1.05], [0, 1.2], [0, 3.9], [0.3, 4.05], [0.3, 4.5], [0.6, 4.7], [0.6, 5.2]], { lid: false }); // prettier-ignore
    g.push().move(0, 5.2, 0).courses(square(50.4), [[0.2, 0], [0.2, 0.4], [0, 0.5], [0, 1.4]], { lid: false }).pop(); // prettier-ignore
    g.push().move(0, 6.6, 0).courses(square(44.6), [[0.5, 0], [0.5, 0.45], [0.2, 0.6], [0.2, 0.9], [0, 1.0], [0, 4.4], [0.25, 4.55], [0.25, 4.9], [0.6, 5.2], [0.6, 5.8]], { lid: false }).pop(); // prettier-ignore
    for (const [w, a, b] of [[41, 12.4, 13.7], [38, 13.7, 15], [EDGE * 2, 15, TERRACE]]) g.push().move(0, a, 0).courses(square(w), [[0.15, 0], [0.15, 0.35], [0, 0.45], [0, b - a - 0.25], [0.2, b - a - 0.2], [0.2, b - a]], { lid: false }).pop(); // prettier-ignore
    // what lies level is grown over: grass and dry earth on the brick
    g.ink('lawn', 0x7d7446, { p: 0.7, age: 0.6 });
    ring(g, 28.6, 25.4, 5.2);
    brick(g, 0, 0.75);
    ring(g, 25.2, 22.8, 6.6);
    g.ink('lawn', 0x857448, { p: 0.85, age: 0.6 });
    ring(g, 22.9, 20.65, 12.4);
    brick(g, 0, 0.6);
    ring(g, 20.7, 19.15, 13.7);
    ring(g, 19.2, 17.75, 15);
    ring(g, 17.8, 10, TERRACE);
    yield;
    // floodlights stand on the terrace too
    g.push().base(TERRACE - 0.5);
    chamber(g);
    g.pop();
  });
  // what one sees from three metres: bricks that have worked loose, joints washed out, ferns and grass that live in them
  for (let side = 0; side < 4; side++)
    P.part('wear ' + side, { near: 34, solid: false }, (g) => {
      if (g.level === 0) return;
      const r = dice(1391 + side);
      g.push().turn(side * 90);
      for (let i = 0; i < 260; i++) {
        const x = (r() * 2 - 1) * 27.6, y = 1.27 + ((r() * 40) | 0) * 0.065, w = 0.16 + r() * 0.16, out = r() < 0.6; // prettier-ignore
        if (abs(x) < 7) continue; // the stair
        if (out) brick(g, 0, 0.2).box(x, y, 28 + 0.01 + r() * 0.02, w, 0.055, 0.05 + r() * 0.05);
        else g.ink('brick', 0x3a2a22, { age: 1 }).box(x, y, 28.003, w, 0.055, 0.008);
      }
      for (let i = 0; i < 90; i++) {
        const k = (r() * 4) | 0, x = (r() * 2 - 1) * 28, [y, z] = [[0.5, 28.45], [1.05, 28.06], [1.3 + r() * 2.4, 28.01], [5.2, 28.5]][k], h = (k === 2 ? 0.1 : 0.16) + r() * 0.2; // prettier-ignore
        if (abs(x) < 7) continue;
        g.ink('plain', [0x4c6a2c, 0x5f7a34, 0x7d7a3c, 0x3f5c2a][(r() * 4) | 0]);
        for (let j = 0; j < 7; j++) {
          const a = r() * 2 * PI, l = h * (0.6 + r() * 0.6), b = 0.012 + r() * 0.01, X = x + sin(a) * l * 0.7, Z = z + abs(cos(a)) * l * 0.6, Y = y + l * (0.5 + r() * 0.5); // prettier-ignore
          g.tri([x - b, y, z], [x + b, y, z], [X, Y, Z]).tri([x + b, y, z], [x - b, y, z], [X, Y, Z]);
        }
      }
      g.pop();
    });
  P.part('elephants', { near: far(P, 200), close: 20 }, function* (g) {
    for (let side = 0; side < 4; side++) {
      const r = dice(side * 17 + 5);
      for (let i = 0; i < 8; i++) {
        const x = (i < 4 ? -1 : 1) * (7.4 + (i < 4 ? 3 - i : i - 4) * 4.45);
        g.at(0, 6.6, 0, side * 90, 1, (g) =>
          g.at(x, 0, 22.4, 0, 1, (g) => {
            // to the south five are whole: four made new, and the old one furthest to the right
            const whole = side === 3 && (i < 4 || i === 7);
            brick(g, 0.2, 0.3).box(0, 0, 1, 2.3, 0.35, 2.6);
            if (whole && !g.fine)
              g.ink(i === 7 ? 'brick' : 'wash', 0xb9b0a0, { age: 0.8 }).box(0, 0.35, 0.7, 2.1, 3.1, 1.9, { top: 0.8 }).box(0, 1.6, 2, 0.9, 2.2, 1.3); // prettier-ignore
            else if (whole)
              g.at(0, 0.35, 0.2, 0, 1, (g) => {
                // it comes out of the wall: the body goes on into the brick
                const skin = i === 7 ? 'brick' : 'wash', colour = i === 7 ? 0xa8785a : 0xb9b0a0, o = i === 7 ? { p: 0.42, q: 0.1, age: 0.8 } : { age: 0.75 }; // prettier-ignore
                g.ink(skin, colour, { glow: 0.7, ...o }).tube([[0, 2.24, -1.4, 1.02], [0, 2.24, -0.4, 1.02], [0, 2.26, 0.7, 0.98]], 12, { smooth: 2 }); // prettier-ignore
                elephant(g, 3.25, { half: true, skin, colour, o });
              });
            else stub(g, r);
          }),
        );
      }
      yield;
    }
  });
  // each by itself: only the one people stand at is there in full
  for (const [s, side] of ['east', 'north', 'west', 'south'].entries()) {
    P.part('stair to the ' + side, { near: far(P, 220), close: 10 }, (g) => g.at(0, 0, 0, s * 90, 1, (g) => flight(g, s)));
    // high above whoever stands at the foot
    P.part('portal to the ' + side, { near: far(P, 220), close: 14 }, (g) =>
      g.at(0, 0, 0, s * 90, 1, (g) => portal(g.base(TERRACE - 0.5), s)),
    );
  }
  P.part('fallen bricks', { near: far(P, 90) }, (g) => {
    for (const [x, z, r, s] of [[31, 14, 2.2, 1], [-31.5, -17, 2.4, 2], [16, -31.5, 2.6, 3], [-14, -31, 1.8, 4], [31, -20, 1.8, 5]]) g.at(x, 0, z, 0, 1, (g) => rubble(g, r, 18, { seed: s })); // prettier-ignore
  });
}
// a level strip round a square: a and b are half its outer and inner width
function ring(g, a, b, y) {
  for (let i = 0; i < 4; i++) g.at(0, y, 0, i * 90, 1, (g) => g.quad([-a, 0, a], [a, 0, a], [b, 0, b], [-b, 0, b], { E: false }));
}
// what is left where an elephant stood: a leg or two of brick, a lump of its chest
function stub(g, r) {
  const h = r();
  if (h < 0.15) return;
  brick(g, 0.25 * r(), 0.45);
  g.box(0, 0.35, 0.35, 1.7, 0.7 + 2.0 * h, 1.1, { top: [0.6 + 0.3 * r(), 0.7] });
  if (h > 0.4) g.both((g) => g.box(0.55, 0.35, 1.2, 0.5, 0.4 + 1.2 * r(), 0.55, { top: 0.8 }));
  if (h > 0.75) g.box(0.1, 2.4, 0.7, 1.1, 0.7, 1.4, { top: 0.6 });
}
// the relic chamber, many-cornered, and above its cornice the storeys the earthquake broke off
function chamber(g) {
  const plan = indented(20.6, 3, 0.09), y0 = 27.6, y1 = 43.6; // prettier-ignore
  brick(g, 0.28, 0.16);
  g.push().move(0, TERRACE, 0).courses(plan, [[1.5, 0], [1.5, 0.7], [1.25, 0.8], [1.25, 1.3], [0.85, 1.7], [0.4, 2.1], [0.3, 2.3], [0.3, 2.6], [0, 2.75], [0, 5.4], [0.22, 5.55], [0.22, 5.95], [0, 6.1], [0, y0 - TERRACE]], { lid: false }).pop(); // prettier-ignore
  // from here on every point of the outline has its own height at which the wall ends; behind it the core rises in steps
  const n = g.fine ? 1.25 : 3.4, dy = g.fine ? 0.52 : 1.9, P = []; // prettier-ignore
  plan.forEach((a, i) => {
    const b = plan[(i + 1) % plan.length], l = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, round(l / n)); // prettier-ignore
    for (let j = 0; j < k; j++) P.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  });
  // the outline as it was built: cornice, then storeys that draw in
  const was = (y) => { const h = y - y0; return h < 0.6 ? 0 : h < 1.2 ? 0.35 : h < 2 ? 0.7 : h < 3 ? 1.15 : h < 3.6 ? -0.4 : h < 6 ? -1.3 : h < 6.8 ? -0.9 : h < 9.4 ? -1.9 : h < 10 ? -1.5 : -2.6; }; // prettier-ignore
  const wave = (a, s) => sin(a * 2 + s) * 0.5 + sin(a * 3 + s * 2.3) * 0.3 + sin(a * 7 + s * 4.1) * 0.2;
  const ends = P.map(([x, z]) => {
    // the south and east sides fell deepest, the north-west corner stands highest
    const a = atan2(x, z);
    return y0 + 6.4 + 3 * wave(a, 1.3) + 4.2 * cos(a - 2.5) + (((floor(a * 5 + 40) * 37) % 11) / 11 - 0.5) * 1.9;
  });
  const at = (i, y) => {
    const [x, z] = P[i], R = hypot(x, z), a = atan2(x, z), over = max(0, y - ends[i]), top = (y - y0) / (y1 - y0); // prettier-ignore
    const back = over ? 0.7 + over * (0.42 + 0.3 * wave(a, y * 0.13)) + 0.8 * wave(a * 2, floor(y / 1.6)) : 0,
      r = max(R * (0.2 - 0.12 * top), min(R + was(y) * (R / max(abs(x), abs(z))), R + 1.2) - round(back / 0.36) * 0.36);
    return [(x / R) * r, (z / R) * r];
  };
  const N = P.length, F = { E: false }; // prettier-ignore
  let y = y0, A = P.map((_, i) => at(i, y)); // prettier-ignore
  while (y < y1 - 0.01) {
    const Y = min(y1, y + dy);
    // above the cornice nothing leans out over what is below it
    const B = P.map((_, i) => ((p, q) => (Y > y0 + 3 && hypot(...p) > hypot(...q) ? q : p))(at(i, Y), A[i]));
    brick(g, 0.3 * max(0, 1 - (y - y0) / 5), 0.12 + 0.03 * (y - y0));
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = A[i], b = A[j], c = B[i], d = B[j]; // prettier-ignore
      g.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]], F);
      // the ledge between this course and the next, seen from above or, under the cornice, from below
      const wide = hypot(...a) + hypot(...b) - hypot(...c) - hypot(...d);
      if (wide > 0.02) g.quad([a[0], Y, a[1]], [b[0], Y, b[1]], [d[0], Y, d[1]], [c[0], Y, c[1]], F);
      else if (wide < -0.02) g.quad([c[0], Y, c[1]], [d[0], Y, d[1]], [b[0], Y, b[1]], [a[0], Y, a[1]], { ...F, ao: 0.6 });
    }
    A = B;
    y = Y;
  }
  brick(g, 0, 0.6).flat(A, y1);
}
// a stair from the ground to the terrace: too steep and too worn to climb, and closed off; a naga of five heads lies along either side
function flight(g, side) {
  const H = TERRACE, run = 14.4, n = g.fine ? 52 : 1, w = 5.2, t = run / n; // prettier-ignore
  g.push().move(0, 0, EDGE);
  brick(g, 0.3, 0.12, { age: 0.6 });
  if (n === 1) g.quad([-w / 2, 0, run], [w / 2, 0, run], [w / 2, H, 0], [-w / 2, H, 0]);
  else for (let i = 0; i < n; i++) g.box(0, (H * i) / n - 0.3, (n - i) * t - t * 1.5, w, H / n + 0.3, t * 3, { no: 'zxX' });
  g.both((g) => {
    brick(g, 0.45, 0.12, { age: 0.65 });
    g.push().move(w / 2 + 0.75, 0, 0).turn(-90).plate([[-0.3, 0], [run + 1.9, 0], [run + 1.9, 0.9], [run + 0.4, 1.1], [0.3, H + 0.95], [-0.3, H + 0.95]], 0, 1.5).pop(); // prettier-ignore
    // the sides of the stair go down to the terraces the flight cuts through
    if (!g.fine)
      g.ink('concrete', 0xb9ab95, { glow: 1 }).beam([w / 2 + 0.75, H + 1.2, 0], [w / 2 + 0.75, 1.5, run + 0.4], 0.9).box(w / 2 + 0.75, 0.9, run + 1.4, 1.5, 3.9, 1, { top: [1.3, 0.6] }); // prettier-ignore
    else
      g.at(
        w / 2 + 0.75,
        0,
        0,
        0,
        1,
        (g) =>
      naga(g, [[0, H + 1.2, -1.2], [0, H + 1.35, 0.2], [0, H * 0.5 + 1.6, run * 0.5], [0, 1.65, run + 0.2], [0, 1.35, run + 1.1]], 0.52, 3.7, { heads: side === 0 || side === 3 ? 5 : 3, skin: 'concrete', colour: 0xb9ab95, trim: 'concrete', belly: 0xcabda8, o: { age: 0.6, glow: 1 } }), // prettier-ignore
      );
  });
  // a rail across the foot
  if (g.fine) g.ink('metal', 0x4a3a2c).both((g) => g.box(2.2, 0, run + 0.7, 0.1, 1, 0.1)).box(0, 0.86, run + 0.7, 4.4, 0.06, 0.06).box(0, 0.45, run + 0.7, 4.4, 0.05, 0.05); // prettier-ignore
  g.pop();
}
// the gate of the chamber at the head of each stair: jambs in steps, a gable of many flames, an image in its shade
function portal(g, side) {
  const w = 9.2, h = 13.4, d = 3.4, lime = (o) => g.ink('stucco', 0xc9b598, { age: 0.7, glow: 1, ...o }); // prettier-ignore
  g.push().move(0, TERRACE, 9.4);
  brick(g, 0.35, 0.14);
  const arch = (a, s, t) => { const Q = []; for (let i = 0; i <= 6; i++) Q.push([a * (1 - i / 6) ** 0.6, s + (t - s) * (i / 6) ** 0.8]); return [[a, 0], ...Q, ...Q.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-a, 0]]; }; // prettier-ignore
  const front = (w, h, a, z, t) => {
    // a front with its opening cut out of the foot: outline from the left foot round the outside and back round the arch
    const O = arch(a, h * 0.42, h * 0.62), out = [[-w / 2, 0], ...O.slice().reverse(), [w / 2, 0], [w / 2, h * 0.56], [w * 0.36, h * 0.7], [w * 0.2, h * 0.86], [0, h], [-w * 0.2, h * 0.86], [-w * 0.36, h * 0.7], [-w / 2, h * 0.56]]; // prettier-ignore
    g.plate(out, z, t);
  };
  g.box(0, 0, 1, w + 1, 1.5, 4.4);
  g.push().move(0, 1.5, 0);
  front(w, h - 1.5, 2.2, d / 2, d);
  if (g.fine) {
    brick(g, 0.55, 0.08);
    front(w * 0.8, (h - 1.5) * 0.88, 1.95, d + 0.2, 0.4);
    front(w * 0.62, (h - 1.5) * 0.76, 1.7, d + 0.5, 0.3);
    lime().both((g) => {
      for (const [x, z, r] of [[w * 0.46, d + 0.15, 0.32], [w * 0.35, d + 0.5, 0.28], [w * 0.265, d + 0.8, 0.24]]) g.box(x, 0, z, r * 1.5, (h - 1.5) * 0.43, r * 1.2).box(x, (h - 1.5) * 0.43, z, r * 2.3, 0.35, r * 1.8, { under: true }).box(x, 0, z, r * 2.2, 0.5, r * 1.8); // prettier-ignore
      // the ribs of the gable end below in the curled heads of nagas
      const rib = (k, z, r) => g.tube([[w * 0.5 * k + 0.55, (h - 1.5) * 0.6 * k, z, r * 0.4], [w * 0.5 * k + 0.2, (h - 1.5) * 0.52 * k, z, r], [w * 0.47 * k, (h - 1.5) * 0.6 * k, z, r], [w * 0.36 * k, (h - 1.5) * 0.72 * k, z, r], [w * 0.2 * k, (h - 1.5) * 0.88 * k, z, r], [0, (h - 1.5) * 1.03 * k, z, r * 0.8]], 6, { smooth: 2 }); // prettier-ignore
      rib(1, d + 0.05, 0.2);
      rib(0.86, d + 0.45, 0.17);
    });
  }
  // the room behind: dark, the image on its throne; to the east a copy in black jade of the one that sat here for 80 years
  g.ink('room', 0x2a1c14).quad([-2.2, 0, 0.1], [2.2, 0, 0.1], [2.2, 8, 0.1], [-2.2, 8, 0.1]);
  if (g.fine)
    g.at(0, 0, 1.5, 0, 1, (g) => {
      g.ink(side ? 'wash' : 'gold', undefined, { age: 0.4, glow: 1 }).courses(square(3, 2), lotus(1.1, 0.2));
      g.at(0, 1.1, 0, 0, 1, (g) => (side ? buddha(g, 3.4, { manner: 'lanna', skin: 'white', robe: 0xd98a28, base: 0.1, o: { age: 0.4, glow: 1 } }) : (buddha(g, 1.7, { manner: 'lanna', skin: 'black', base: 0.3, robe: 0xd9a030, o: { glow: 1 } }), g.both((g) => g.at(1.15, 0, 0.3, 0, 1, (g) => parasol(g, 2.6, 0.3)))))); // prettier-ignore
    });
  g.pop();
  g.pop();
}

// ---- the halls ----
function halls(P) {
  // the great hall, seen first from the gate: 21 by 65 m under its roofs
  P.part('great hall', { near: far(P, 230), close: 12 }, function* (g) {
    g.push().move(0.6, 0, 80.6);
    const o = { w: 17.6, l: 62, floor: 1.4, wall: 7.4, bays: 13, porch: [2, 1], front: 3, back: 1, steps: 0, altar: false, walls: WHITE, inner: ['wash', 0xf0e6d2, { age: 0.12 }], columns: { r: 0.46, mat: 'stencil', colour: 0x2a1410 }, windows: { w: 1.6, h: 3.2, y: 1.4 }, doors: { w: 2.3, h: 4.4 }, brow: 1.5, frame: { crown: 'flame', skin: 'gold' }, floorMat: ['granite', 0xb8a894, { age: 0.1 }] }; // prettier-ignore
    vihara(g, { ...o, roof: { h: 10.6, front: 2, back: 1, field: 0xa04e2c, board: 'gold', comb: 0.7, gable: 'gable', ground: 0x5c1712, head: 6.5, bands: 4, age: 0.35, chofaHeight: 3, capColour: 0xf0e8d8 } }); // prettier-ignore
    yield;
    // the stair; its nagas and lions follow below
    g.push().move(0, 0, 31);
    stairs(g, 6.4, 1.4, 8);
    g.pop();
    g.push().move(0, 0, -31).turn(180);
    stairs(g, 3.2, 1.4, 8);
    for (const s of [-1, 1]) balustrade(g, s * 1.85, 1.4, 8, 0.28, null);
    g.pop();
    g.pop();
  });
  // apart from the hall: whoever stands at its back door has them sixty metres away
  P.part('beasts of the great stair', { near: far(P, 230), close: 12 }, (g) => {
    // two nagas covered with mirror, their tails crossed high over the door
    g.push().move(0.6, 0, 111.6);
    for (const s of [-1, 1]) balustrade(g, s * 3.7, 1.4, 8, 0.42, { skin: 'mosaic', colour: 0x2f7a54, head: 3.1, heads: 5 }); // prettier-ignore
    g.both((g) => g.at(6, 0, 1.6, 0, 1, (g) => (g.ink('wash', undefined, { age: 0.3 }).courses(square(1.5, 2), lotus(1, 0.16)), g.at(0, 1, -0.1, 0, 1, (g) => singha(g, 2.1, { o: { age: 0.3, glow: 0.8 } }))))); // prettier-ignore
    g.pop();
  });
  P.part('images in the great hall', { near: 60, close: 7 }, function* (g) {
    if (!g.fine) return;
    g.push().move(0.6, 0, 80.6);
    // the tall standing image, a hand raised, and a disciple at either side
    g.at(0, 1.4, -23, 0, 1, (g) => {
      if (g.fine) g.ink('stencil', 0x7a1610, { age: 0.1, glow: 0.7 }).quad([-8.4, 0, -2.6], [8.4, 0, -2.6], [8.4, 7.2, -2.6], [-8.4, 7.2, -2.6]); // prettier-ignore
      g.ink('gold', undefined, { age: 0.2, glow: 0.7 }).courses(square(9, 3.4), lotus(1.1, 0.2));
      g.at(0, 1.1, 0, 0, 1, (g) =>
        buddha(g, 7.2, { pose: 'standing', manner: 'lanna', skin: 'gold', o: { age: 0.1, glow: 0.8 } }),
      );
      if (!g.fine) return;
      g.both((g) => g.at(2.7, 1.1, 0.4, 0, 1, (g) => monk(g, 3.4, { skin: ['gold'], robe: ['gold'] })));
      g.at(0, 0, 3.4, 0, 1, (g) => (g.ink('door', 0x5a1410, { age: 0.2 }).box(0, 0, 0, 5, 0.8, 0.8), g.at(0, 0.8, 0, 0, 1, (g) => offerings(g, 4.6)))); // prettier-ignore
    });
    if (g.fine) for (let i = 0; i < 5; i++) g.ink('carpet', undefined, { age: 0.4 + 0.1 * i }).box([0, 0.04, -0.03, 0.02, -0.02][i], 1.4, -12 + i * 7.4, 6.4, 0.018, 6.9); // prettier-ignore
    // chandeliers down the middle
    if (g.fine) for (let i = 0; i < 5; i++) g.at(0, 7.4, -14 + i * 7.6, 0, 1, (g) => chandelier(g, 0.9));
    g.pop();
  });
  // small images of many sizes on steps before it
  for (const odd of [0, 1])
    P.copies('small images of ' + (odd ? 'gold' : 'bronze'), { near: 18, close: 1.2, far: 60 }, (g) => buddha(g, 0.8, { manner: 'lanna', skin: odd ? 'gold' : 'bronze', base: 0.2 }), [0, 1, 2, 3, 4, 5, 6].filter((i) => i % 2 === odd).map((i) => [0.6 + (i - 3) * 0.95, 2.5, 58.95 - abs(i - 3) * 0.05, 0, i === 3 ? 1.375 : 0.875 + ((i * 5) % 3) * 0.125])); // prettier-ignore
  for (let i = 0; i < 5; i++) P.lamp(0.6, 7.2, 66.6 + i * 7.6, 0.55, 0xffcb8c, { spark: false });
  P.lamp(0.6, 6, 57, 1, 0xffbe70, { spark: false });
  P.lamp(0.6, 5.6, 109, 0.7, 0xffcf98, { spark: false });

  // the small halls that look at the chedi from the west: the reclining image, the stout monk, a shrine
  P.part('halls to the west', { near: far(P, 110), close: 3 }, function* (g) {
    const o = { style: 'lanna', bays: 3, porch: [0, 0], aisles: 0, front: 0, altar: false, walls: WHITE, columns: { r: 0.2, mat: 'stencil', colour: 0x6a1812 } }; // prettier-ignore
    const R = { field: CLAY, board: 'gold', gable: 'gable', ground: 0x5a1812 };
    // the reclining image lies along a hall open to the chedi, its roof across
    g.at(4.8, 0, -48.2, 90, 1, (g) => {
      hall(g, { ...o, w: 8, l: 19.6, bays: 6, floor: 0.7, wall: 3.6, open: true, steps: 0, columns: { r: 0.24, mat: 'stencil', colour: 0x6a1812 }, roof: { ...R, h: 4.6, front: 1, back: 1, chofaHeight: 1.4 } }); // prettier-ignore
      g.ink(...WHITE).box(3.7, 0.7, 0, 0.3, 3.6, 18.6);
    });
    g.at(4.8, 0, -44.2, 0, 1, (g) => stairs(g, 4, 0.7, 4));
    yield;
    g.at(-12.4, 0, -47.4, 0, 1, (g) => {
      hall(g, { ...o, w: 4.6, l: 7.6, floor: 0.7, wall: 3.2, open: 'half', steps: 2.2, roof: { ...R, h: 3.4, front: 1, back: 0, chofaHeight: 1.1 } }); // prettier-ignore
    });
    g.at(20.9, 0, -48.3, 0, 1, (g) => {
      hall(g, { ...o, w: 4.2, l: 4.8, bays: 2, floor: 0.6, wall: 2.8, open: 'half', steps: 1.8, roof: { ...R, h: 3, front: 0, back: 0, chofaHeight: 1 } }); // prettier-ignore
    });
  });
  P.part('reclining image', { near: 60, close: 4 }, (g) => g.at(4.8, 0, -48.2, 90, 1, (g) => g.at(1.5, 0.7, 0, -90, 1, (g) => (g.ink('gold', undefined, { age: 0.25, glow: 0.8 }).courses(square(10.4, 2.4), lotus(0.8, 0.14)), g.at(0, 0.8, 0, 0, 1, (g) => buddha(g, 9, { pose: 'reclining', manner: 'lanna', skin: 'gold', o: { glow: 0.8 } })))))); // prettier-ignore
  P.part('stout disciple', { near: 30, close: 2.5 }, (g) => g.at(-12.4, 0.7, -48.8, 0, 1, (g) => (g.ink('gold', undefined, { age: 0.25 }).courses(square(2.6), lotus(0.7, 0.12)), g.at(0, 0.7, 0, 0, 1, (g) => stoutMonk(g, 2))))); // prettier-ignore
  P.part('altar of the small hall', { near: 30, close: 2.5 }, (g) =>
    g.at(20.9, 0.6, -49.1, 0, 1, (g) => altar(g, 2.6, 1.5, { manner: 'lanna' })),
  );
  P.lamp(4.8, 3.4, -46, 0.5, 0xffc070, { spark: false });
  P.lamp(-12.4, 3, -45, 0.3, 0xffc070, { spark: false });
  // behind them: the hall of teak for the forest monk Luang Pu Mun, the old ordination hall, two smaller ones
  P.part('halls behind', { near: far(P, 100), close: 3 }, function* (g) {
    g.at(-31.4, 0, -65.7, 8.4, 1, (g) => {
      vihara(g, { w: 7.8, l: 18.6, floor: 1.5, wall: 3.6, bays: 6, porch: [1, 0], steps: 2.4, base: 'wash', walls: ['teak', 0x5a3420, { age: 0.25, glow: 0.7 }], inner: ['teak', 0x6a4028, { age: 0.1 }], altar: false, windows: { w: 0.9, h: 1.6, y: 0.8 }, doors: { w: 1.5, h: 2.6 }, brow: 0.8, dress: 0x4a1c10, floorMat: ['teak', 0x6a4028, {}], roof: { h: 5.4, front: 2, back: 1, field: 0x6e4434, board: 'gold', gable: 'gable', ground: 0x3e1c10, head: 3.8, chofaHeight: 1.6 } }); // prettier-ignore
    });
    yield;
  });
  P.part('altar of the hall behind', { near: 30, close: 2.5 }, (g) => g.at(-31.4, 0, -65.7, 8.4, 1, (g) => g.at(0, 1.5, -7.27, 0, 1, (g) => altar(g, 3.28, 2.23, { manner: 'lanna' })))); // prettier-ignore
  P.part('old ordination hall', { near: far(P, 92), close: 4 }, function* (g) {
    g.at(-19.8, 0, -67.4, 0, 1, (g) => {
      hall(g, { style: 'lanna', w: 7.6, l: 20, floor: 1.1, wall: 3.8, bays: 6, porch: [2, 0], aisles: 2, front: 1, steps: 2.2, walls: ['wash', 0xeee6d6, { age: 0.45, glow: 0.7 }], roof: { h: 5.2, front: 2, back: 1, field: 0x744432, board: 'gold', ground: 0x4a1a12, chofaHeight: 1.5 } }); // prettier-ignore
    });
    g.at(0.1, 0, -69.4, 0, 1, (g) => hall(g, { style: 'lanna', w: 6.2, l: 17, floor: 0.6, wall: 3.4, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 1.8, walls: WHITE, roof: { h: 4, laps: 2, front: 1, back: 0, field: CLAY, board: 'teak', comb: 0, chofa: null } })); // prettier-ignore
    g.at(-44.8, 0, -65.5, 0, 1, (g) => sala(g, { style: 'lanna', w: 5, l: 6, floor: 0.4, wall: 2.8, steps: 1.6, columns: { r: 0.14, mat: 'teak', lotus: false }, roof: { front: 0, back: 0, chofa: null, board: 'teak', comb: 0, field: CLAY } })); // prettier-ignore
  });
  P.lamp(-31, 3.6, -68, 0.45, 0xffc070, { spark: false });
  P.lamp(-19.8, 3.4, -70, 0.35, 0xffc070, { spark: false });
  // open pavilions: beside the hall, and to the south of the chedi with a row of bells
  P.part('pavilions', { near: far(P, 170) }, (g) => {
    const plain = { style: 'lanna', floor: 0.35, wall: 2.8, steps: 0, columns: { r: 0.14, mat: 'teak', lotus: false }, floorMat: ['tiles', 0xb0a08a, { age: 0.3 }] }; // prettier-ignore
    const R = { laps: 2, front: 0, back: 0, chofa: null, board: 'teak', comb: 0, field: CLAY, gable: 'teak' };
    g.at(22.6, 0, 61.3, 0, 1, (g) => (sala(g, { ...plain, w: 4.4, l: 14, bays: 5, roof: R }), [-5, -1.8, 1.8, 5].forEach((z) => g.at(1.4, 0.35, z, -90, 1, (g) => bench(g, 2, 'teak'))))); // prettier-ignore
    g.at(-45.5, 0, -7.8, 90, 1, (g) => (sala(g, { ...plain, w: 5, l: 6, bays: 2, roof: { ...R, board: 'gold', chofaHeight: 1 } }), g.at(0, 0.35, 0, 0, 1, (g) => bench(g, 2.4, 'teak')))); // prettier-ignore
    g.at(-39.4, 0, 20, 90, 1, (g) => bells(g, 6));
  });
}
// a hoop of small lamps on a chain, r its radius, hanging from 0
function chandelier(g, r) {
  g.push().solid(false).ink('gold', undefined, { age: 0.2 }).tube([[0, 2.6, 0, 0.02], [0, 0, 0, 0.02]], 4).round([[r, -0.06], [r * 1.04, 0], [r, 0.06], [r * 0.9, 0]], 16).round([[0.05, -0.5], [0.16, -0.3], [0.08, 0], [0, 0.1]], 8); // prettier-ignore
  g.ink('lamp', 0xffdca0).ring(8, (g) => g.ball(r, 0.12, 0, 0.055, 0.1, 0.055, 5));
  return g.pop();
}
// Phra Kachai, the disciple who made himself fat: he sits, laughing, both hands on his belly
function stoutMonk(g, h) {
  g.push().size(h).ink('gold', undefined, { age: 0.2, glow: 0.8 });
  g.ball(0, 0.34, 0.02, 0.36, 0.34, 0.31, 16)
    .ball(0, 0.62, -0.01, 0.27, 0.2, 0.22, 14)
    .ball(0, 0.86, 0.02, 0.135, 0.145, 0.14, 13);
  g.both((g) => g.tube([[0.12, 0.09, -0.02, 0.12], [0.4, 0.09, 0.12, 0.12], [0.3, 0.07, 0.34, 0.09], [0.02, 0.06, 0.36, 0.06]], 9, { smooth: 2 }).tube([[0.25, 0.7, -0.02, 0.09], [0.38, 0.5, 0.06, 0.085], [0.27, 0.36, 0.26, 0.065], [0.12, 0.35, 0.33, 0.045]], 8, { smooth: 2 }).ball(0.14, 0.84, 0.0, 0.02, 0.055, 0.03, 6)); // prettier-ignore
  return g.pop();
}

// ---- the city pillar, and the two shrines of the giants who watch over it ----
function pillar(P) {
  P.part('city pillar', { near: 60, close: 14 }, function* (g) {
    g.push().move(-23.2, 0, 130.7);
    const o = { style: 'lanna', floor: 1.1, wall: 3.7, aisles: 0, altar: false, walls: ['wash', 0xf3ecdd, { age: 0.2, glow: 0.9 }], inner: ['mural', 0x8a6a48, { age: 0.1 }], columns: { r: 0.2, mat: 'stencil', colour: 0x7a1812 }, frame: { crown: 'flame', skin: 'gold' } }; // prettier-ignore
    const R = { h: 4.4, field: 0xa04e2c, board: 'gold', gable: 'gable', ground: 0x6a1812, chofaHeight: 1.3, laps: 3 };
    hall(g, { ...o, w: 5.4, l: 11.6, bays: 5, porch: [1, 0], front: 1, steps: 2, doors: { w: 1.5, h: 2.6 }, windows: { w: 0.7, h: 1.5, y: 0.9 }, roof: { ...R, front: 1, back: 1 } }); // prettier-ignore
    yield;
    // the arms of the cross: walls and a roof of the same height across the middle
    g.push().turn(90);
    g.ink('wash', 0xf3ecdd, { age: 0.25, glow: 0.9 });
    g.both((g) => g.push().turn(90).move(0, 0, 4.1).pop());
    for (const s of [-1, 1]) {
      g.box(0, 0, s * 4.1, 5.4, 1.1, 2.9).box(0, 1.1, s * 4, 4.8, 3.7, 2.3);
      if (g.fine) g.at(0, 1.1, s * 5.15, s > 0 ? 0 : 180, 1, (g) => (niche(g, 2.2, 3.2, 0.3, { skin: 'gold', o: { age: 0.2 }, back: 0x7a1812 }), g.both((g) => g.ink('stencil', 0x7a1812, { glow: 0.8 }).box(2.2, 0, 0.05, 0.3, 3.6, 0.25)))); // prettier-ignore
    }
    roof(g, { style: 'lanna', w: 6.5, l: 12.2, y: 4.55, ...R, front: 1, back: 1 });
    g.pop();
    // a spire of roofs over the crossing
    let y = 8.6, w = 2.3; // prettier-ignore
    for (let i = 0; i < 4; i++) {
      g.ink('gold', undefined, { age: 0.15, glow: 1 }).push().move(0, y, 0).courses(indented(w, 1, 0.14), [[-0.2, 0], [-0.2, 0.3], [0.05, 0.42], [0.05, 0.52], [-w * 0.16, 0.8]]).pop(); // prettier-ignore
      y += 0.78;
      w *= 0.72;
    }
    g.round([[0.34, y - 0.1], [0.42, y + 0.12], [0.2, y + 0.5], [0.08, y + 1.3], [0.04, y + 1.8]], 12); // prettier-ignore
    g.at(0, y + 1.2, 0, 0, 1, (g) => chattra(g, 0.42, 1.1, 5));
    yield;
    // inside a gilded post under a canopy, on it a standing image
    g.at(0, 1.1, -1.2, 0, 1, (g) => {
      g.ink('gold', undefined, { age: 0.15, glow: 0.9 }).courses(indented(2.1, 1, 0.12), lotus(0.7, 0.12)).round([[0.42, 0.7], [0.36, 0.85], [0.33, 2], [0.42, 2.1], [0.44, 2.2], [0, 2.2]], 16); // prettier-ignore
      if (g.fine) (g.at(0, 2.2, 0, 0, 1, (g) => buddha(g, 1.3, { pose: 'standing', manner: 'lanna' })), g.both((g) => g.at(1.5, 0, 0.3, 0, 1, (g) => parasol(g, 2.6, 0.4)))); // prettier-ignore
      g.at(0, 0, 1.7, 0, 1, (g) => (g.ink('door', 0x5a1410).box(0, 0, 0, 2.4, 0.7, 0.5), g.at(0, 0.7, 0, 0, 1, (g) => offerings(g, 2.2)))); // prettier-ignore
    });
    g.pop();
    precinct(P, g, [[-20.8, 138.4], [-15.4, 138.4], [-15.4, 122.8], [-31, 122.8], [-31, 138.4], [-25.6, 138.4]], { h: 1, t: 0.25, posts: 2.6, coping: 'round', cap: 'bud', ink: { age: 0.25 } }); // prettier-ignore
  });
  P.lamp(-23.2, 3.8, 130, 0.5, 0xffb860, { spark: false });
  P.part('shrines of the giants', { near: far(P, 90), close: 5 }, (g) => {
    for (const [x, z, c, k] of [
      [-22, 112.7, 0x2a7a4a, 0],
      [25.7, 102.7, 0x9a2a20, 1],
    ])
      // prettier-ignore
      g.at(x, 0, z, 0, 1, (g) => {
        hall(g, { style: 'lanna', w: 4.8, l: 5, bays: 2, floor: 0.6, wall: 3.6, porch: [0, 0], aisles: 0, front: 0, open: true, altar: false, steps: 1.8, base: 'wash', columns: { r: 0.17, mat: 'stencil', colour: 0x7a1812 }, roof: { h: 3, front: 0, back: 0, laps: 2, field: 0xa04e2c, board: 'gold', chofaHeight: 1 } }); // prettier-ignore
        if (!g.fine) return;
        g.at(0, 0.6, -0.9, 0, 1, (g) => (g.ink('granite', 0x8a8076).courses(square(1.7), lotus(0.6, 0.1)), g.at(0, 0.6, 0, 0, 1, (g) => yaksha(g, 2.2, { colour: c, coat: k ? 0x2a5a8a : 0x8a2a5a })))); // prettier-ignore
        g.at(0, 0.6, 1.3, 0, 1, (g) => (g.ink('door', 0x5a1410).box(0, 0, 0, 1.6, 0.65, 0.45), g.at(0, 0.65, 0, 0, 1, (g) => offerings(g, 1.4)))); // prettier-ignore
      });
  });
}

// ---- next door: Wat Phan Tao, its hall all of teak panels, once a royal house; its chedi in a ring of small ones ----
function phanTao(P) {
  P.part('teak hall', { near: far(P, 66), close: 10 }, function* (g) {
    g.push().move(88.4, 0, 127.5);
    const teak = (c = 0x4e2e1c) => ['teak', c, { age: 0.3, glow: 0.8 }];
    const H = vihara(g, { w: 11.6, l: 27.6, floor: 1, wall: 4.2, bays: 8, porch: [0, 0], aisles: 2, front: 1, back: 0, steps: 2.6, base: 'wash', walls: teak(), inner: teak(0x6a4028), columns: { r: 0.3, mat: 'teak', colour: 0x3c2216 }, windows: { w: 1.0, h: 1.7, y: 1.0 }, doors: { w: 1.9, h: 3.2 }, altar: (g) => altar(g, 6, 3.2, { manner: 'lanna' }), dress: 0x3c2014, floorMat: ['teak', 0x7a4c2c, {}], frame: { crown: 'flame', skin: 'gold' }, roof: { h: 7.4, front: 2, back: 2, field: 0x6e4232, board: 'gold', gable: 'gable', ground: 0x3a1e12, head: 4.6, bands: 3, age: 0.45, chofaHeight: 1.8 } }); // prettier-ignore
    yield;
    // the panels between the posts
    if (g.fine)
      for (const s of [1, -1])
        g.at(0, 1, 0, s * 90, 1, (g) => {
          g.ink('teak', 0x3a2014, { age: 0.3, glow: 0.8 });
          for (let i = 0; i <= 8; i++) g.box((i / 8 - 0.5) * (H.walls.z1 - H.walls.z0), 0, H.walls.x + 0.02, 0.24, 4.2, 0.16);
          for (const y of [0.05, 0.75, 3]) g.box(0, y, H.walls.x + 0.02, H.walls.z1 - H.walls.z0, 0.12, 0.12, { under: true });
        });
    // over the door a peacock of wood and mirror under an arch
    g.at(0, 5.0, 14.9, 0, 1, (g) => peacock(g));
    g.pop();
  });
  P.lamp(88.4, 4.2, 120, 0.6, 0xffb860, { spark: false });
  P.part('chedi of Phan Tao', { near: far(P, 260), close: 24 }, (g) => {
    g.push().move(86.7, 0, 102.7);
    g.ink('wash', 0xf0e9da, { age: 0.45, glow: 0.9 }).round([[8.4, 0], [8.4, 0.7], [8.1, 0.8]], 32).flat(circle(8.1, 32), 0.8); // prettier-ignore
    g.at(0, 0.8, 0, 0, 1, (g) => relic(g, { steps: [[8.4, 0.5], [7.4, 1.8, 0.22]], body: [5.4, 2.6], tiers: [3, 2.3, 1.7, 3], eight: true, bell: [1.5, 2], spire: 7, parasol: 0.7, skin: 'gold', foot: 'wash', o: { age: 0.3 } })); // prettier-ignore
    g.pop();
  });
  const ring = circle(7, 12, 86.7, 102.7).map(([x, z], i) => [x, 0.8, z, i * 30, 1]);
  P.copies('small chedis', { near: 50, close: 14, far: 700, solid: true }, (g) => relic(g, { steps: [[1.5, 0.4]], body: [1.1, 0.6], corners: 1, tiers: [2, 0.48, 0.38, 0.5], bell: [0.33, 0.44], spire: 1.8, parasol: 0.18, skin: 'wash', o: { age: 0.45 } }), ring); // prettier-ignore
}
// a peacock with its tail spread, 2.4 m across, in relief
function peacock(g) {
  if (!g.fine) return;
  g.ink('kanok', undefined, { age: 0.2, glow: 1 }).plate([[-1.5, -0.2], [1.5, -0.2], [1.35, 0.9], [0.7, 1.6], [0, 2], [-0.7, 1.6], [-1.35, 0.9]], 0.02, 0.06); // prettier-ignore
  for (let i = 0; i < 11; i++) {
    const a = ((i / 10 - 0.5) * 165 * PI) / 180, x = sin(a), y = cos(a); // prettier-ignore
    g.ink('mosaic', i % 2 ? 0x1c6a5a : 0x2a4a9a, { glow: 1 }).plate([[x * 0.3 - y * 0.05, y * 0.3 + x * 0.05], [x * 0.3 + y * 0.05, y * 0.3 - x * 0.05], [x * 1.15 + y * 0.16, y * 1.15 - x * 0.16], [x * 1.3, y * 1.3], [x * 1.15 - y * 0.16, y * 1.15 + x * 0.16]], 0.1, 0.05); // prettier-ignore
  }
  g.ink('gold', undefined, { glow: 1 }).ball(0, 0.18, 0.2, 0.18, 0.28, 0.14, 9).tube([[0, 0.38, 0.2, 0.09], [0.04, 0.66, 0.26, 0.06], [0, 0.82, 0.3, 0.07], [-0.02, 0.8, 0.42, 0]], 7, { smooth: 2 }); // prettier-ignore
}

// ---- the ground ----
function ground(P) {
  trodden(P, 'ways in the grass', [[[31.4, -33], [31.8, -12], [31.2, 9], [31.9, 33.6]], [[-31.6, -33.6], [-31.2, 4], [-32, 33.4]], [[-33.6, 31.4], [-12, 31.8], [-8.4, 33.8]], [[33.4, -31.5], [10, -31], [-33, -31.8]], [[-19, 62.4], [-24, 78], [-22, 103]]], { y: 0.125 }); // prettier-ignore
  relaid(P, 'slabs laid anew', [-29, 42, 29, 150], 60, { colour: 0xc0b6a4, keep: (x, z) => !(abs(x - 0.6) < 11 && z > 52 && z < 120) && !(x < -16 && z < 106) }); // prettier-ignore
  P.part('court', { solid: false, near: far(P, 220) }, (g) => {
    P.paving(g, rect(-41, -41.5, 41, 41.5), { mat: 'slabs', colour: 0xb9ac96, ink: { age: 0.45 }, lift: 0.05 });
    P.paving(g, rect(-34.6, -34.6, 34.6, 34.6), { mat: 'lawn', ink: { p: 0.25 }, lift: 0.09 });
    P.paving(g, [[-30, 41.5], [29.6, 41.5], [29.6, 151], [-35, 151], [-35, 106], [-30, 60]], { mat: 'slabs', colour: 0xc0b6a4, ink: { age: 0.4 }, lift: 0.05 }); // prettier-ignore
    P.paving(g, rect(-48, -79, 24, -41.5), { mat: 'lawn', ink: { p: 0.2 }, lift: 0.04 });
    P.paving(g, rect(-15.6, -45, 24, -41.5), { mat: 'slabs', colour: 0xb9ac96, ink: { age: 0.45 }, lift: 0.055 });
    P.path(g, [[-29.8, -55], [-28.6, -41]], 2.6, { mat: 'bricks', lift: 0.08, edge: 0.1 }); // prettier-ignore
    P.path(g, [[-19.8, -55.8], [-19.8, -41]], 2.4, { mat: 'bricks', lift: 0.08, edge: 0.1 }); // prettier-ignore
    P.paving(g, [[75, 92], [97.5, 92], [97.5, 145], [75, 145]], { mat: 'slabs', colour: 0xb4a894, ink: { age: 0.5 }, lift: 0.05 }); // prettier-ignore
    // the round garden before the hall, lawns under the trees
    P.paving(g, circle(5.4, 28, 1, 132.4), { mat: 'lawn', ink: { p: 0.1 }, lift: 0.14, kerb: 0.12 });
    P.paving(g, circle(6.5, 24, -28, 144.6), { mat: 'lawn', ink: { p: 0.3 }, lift: 0.12, kerb: 0.12 });
    P.paving(g, circle(6, 24, 20, 143), { mat: 'lawn', ink: { p: 0.3 }, lift: 0.12, kerb: 0.12 });
    P.paving(g, rect(-28, 62, -17, 104), { mat: 'lawn', ink: { p: 0.15 }, lift: 0.11, kerb: 0.12 });
  });
}

// ---- trees ----
// the yang trees of the old town: Dipterocarpus alatus, straight pale trunks 35 m high; cloths of many colours round them
const YANG = [[-28.6, 144.6, 36, 1.75], [20, 143, 34, 1.45], [-44.4, -55.5, 35, 1.55]]; // prettier-ignore
function trees(P) {
  for (const [x, z, h] of YANG) P.tree('angsana', x, z, h * 0.5, { y: h * 0.5, wide: 5, lamp: 10 });
  P.part('trunks', { near: far(P, 200) }, (g) => {
    for (const [x, z, h, r] of YANG)
      g.at(x, 0, z, 0, 1, (g) => {
        // buttresses at the foot, then a shaft that hardly tapers
        g.ink('bark', 0x9a8c78, { age: 0.3, glow: 0.8 }).round([[r * 1.25, -0.2], [r * 1.02, 0.5], [r * 0.9, 1.5], [r * 0.82, 4], [r * 0.72, h * 0.35], [r * 0.5, h * 0.64]], 16); // prettier-ignore
        if (!g.fine) return;
        // the first boughs, up in the crown
        for (let i = 0; i < 5; i++) g.at(0, h * (0.54 + i * 0.022), 0, i * 137, 1, (g) => g.tube([[0, 0, 0, r * 0.3], [0, 2, 2.4, r * 0.2], [0, 3, 5, r * 0.09]], 6, { smooth: 2 })); // prettier-ignore
        g.ring(7, (g) =>
          g.tube(
            [
              [0, 2.2, r * 0.8, 0.1],
              [0, 0.7, r * 1.05, 0.26],
              [0, -0.1, r * 1.6, 0.22],
            ],
            6,
            { smooth: 2 },
          ),
        );
        [0xe8b83a, 0xd8543a, 0xf0ece0, 0x3a8a5a, 0xd86a9a].forEach((c, i) => g.ink('cloth', c, { age: 0.2 }).round([[r * 0.93, 1.5 + i * 0.22], [r * 0.95, 1.6 + i * 0.22], [r * 0.92, 1.72 + i * 0.22]], 16)); // prettier-ignore
      });
  });
  const TREES = [['fig', -38, -24, 13], ['frangipani', -37.8, 34, 5], ['frangipani', 38, 34.6, 5.2], ['frangipani', 38, -34, 5], ['mango', 14, -62, 10], ['tamarind', 18, -72, 12], ['mango', -8.6, -60, 9], ['angsana', -40, -76, 13], ['rain', -23, 72, 14, 5], ['mango', -24, 84, 10], ['frangipani', -20, 94, 5], ['frangipani', -14.5, 121, 4.8], ['frangipani', 16, 122, 5], ['shower', 26, 118, 8], ['tamarind', 26, 131, 11], ['mango', -33, 116, 9], ['frangipani', 80, 113, 4.6], ['tamarind', 95, 113.5, 9, 2]]; // prettier-ignore
  for (const [k, x, z, h, wide = 4] of TREES) P.tree(k, x, z, h, { wide });
  // an avenue along the lane east of the hall, where the map has bare shelters; every one a little out of line
  const KINDS = [['rain', 11, 5], ['tamarind', 10, 4], ['mango', 8.5, 4], ['shower', 8, 4], ['tamarind', 11.5, 4], ['frangipani', 5, 4]]; // prettier-ignore
  for (let i = 0; i < 15; i++) {
    const east = i % 2, [k, h, wide] = KINDS[(i * 5 + (east ? 2 : 0)) % KINDS.length]; // prettier-ignore
    P.tree(
      k,
      (east ? 57.4 : 39.6) + 1.2 * sin(i * 5.3),
      58 + i * 6.1 + 1.4 * sin(i * 2.9),
      h * (0.92 + 0.12 * abs(sin(i * 1.7))),
      { wide },
    );
  }
  for (const [k, x, z, h] of [['mango', 66, 70, 9], ['tamarind', 69, 88, 10], ['rain', 66, 134, 11]]) P.tree(k, x, z, h, { wide: 4 }); // prettier-ignore
  leaves(P, TREES, (x, z) => (z < -41.5 ? 0.045 : abs(x) < 34.6 && abs(z) < 34.6 ? 0.095 : x > -28 && x < -17 && z > 62 && z < 104 ? 0.115 : z > 41.5 && hypot(x + 28, z - 144.6) > 6.5 && hypot(x - 20, z - 143) > 6 ? 0.055 : 0.125)); // prettier-ignore
}

// ---- lamps, banners, people ----
function life(P) {
  P.part('fence', { near: far(P, 100), close: 4 }, (g) => {
    fence(P, g, rect(-34.8, -34.8, 34.8, 34.8), { h: 0.8, every: 2.9, mat: 'wash', colour: 0xd8cebc, top: 'wash' });
    hedge(g, [...circle(5, 26, 1, 132.4), circle(5, 26, 1, 132.4)[0]], 0.5, 0.5, 0x4a6a2c, 0.4);
  });
  P.part('incense before the chedi', { near: far(P, 80), close: 5 }, (g) => {
    for (const [x, z, a] of [[0, 37.6, 180], [37.6, 0, -90], [-37.6, 0, 90]]) g.at(x, 0, z, a, 1, (g) => incense(g)); // prettier-ignore
  });
  P.part('entrance', { near: far(P, 200) }, (g) => {
    const wall = (line) => precinct(P, g, line, { h: 1.3, t: 0.4, posts: 4.2, coping: 'round', cap: 'bud', ink: { age: 0.3 } });
    wall([[29.6, 150.6], [6, 151.2]]); // prettier-ignore
    wall([[-2.6, 151.4], [-5.4, 151.4]]); // prettier-ignore
    for (const x of [6, -2.6])
      g.at(x, 0, 151.3, 0, 1, (g) => {
        g.ink('wash', undefined, { age: 0.25, glow: 0.9 }).courses(indented(1.4, 2, 0.14), waist(3.9, 0.18, { bands: [0.75] }));
        g.at(0, 3.9, 0, 0, 1, (g) => relic(g, { steps: [[1.4, 0.25]], body: [1.1, 0.6], corners: 1, tiers: [2, 0.5, 0.4, 0.42], bell: [0.34, 0.42], spire: 1.7, parasol: 0.2, o: { age: 0.15 } })); // prettier-ignore
      });
    g.at(13.5, 0, 151.3, 0, 1, (g) => {
      g.ink('wash', 0xf4ecdc, { age: 0.2, glow: 0.8 }).box(0, 0, -0.1, 8.4, 2.3, 0.5);
      P.sign(g.move(0, 0.55, 0.18), ['วัดเจดีย์หลวงวรวิหาร', 'WAT CHEDI LUANG'], 7.4, 1.35, { back: 0x6a1a14, ink: 0xf0cc70, night: 0.5 }); // prettier-ignore
    });
  });
  const strings = lanternStrings(P, 'lanterns', [0, 1, 2, 3, 4].map((i) => [[12.6, 4.4, 72 + i * 5], [27.6, 4.4, 72 + i * 5]])); // prettier-ignore
  P.part('lantern frames', { near: far(P, 90), solid: false }, (g) => {
    strings(g);
    g.ink('bamboo', undefined, { age: 0.4 });
    for (const x of [12.6, 27.6]) g.beam([x, 4.5, 71.6], [x, 4.5, 92.4], 0.08).each([71.8, 82, 92.2].map((z) => [x, 0, z, 0, 1]), (g) => g.tube([[0, 0, 0, 0.05], [0, 4.6, 0, 0.04]], 6)); // prettier-ignore
  });
  P.copies('banners', { near: 80, far: 500 }, (g) => tung(g, 8, 0.5, COPY), [-1, 1].flatMap((s) => [0, 1, 2].map((i) => [0.6 + s * (8.4 + i * 2), 0, 114.6 + i * 0.6, s * 14, 1 - 0.06 * i, [0xe8b84a, 0xf0ece0, 0xd8543a][i]]))); // prettier-ignore
  const posts = [[-37.6, 37.6], [37.6, 37.6], [37.6, -37.6], [-37.6, -37.6], [0, -37.8], [37.8, 12], [-37.8, -12], [-14.4, 56], [14.6, 56], [-14.4, 96], [14.6, 96], [-10, 138], [12, 138], [-24, -50], [4, 147], [78, 112]]; // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3.4, z, 0.55, 0xffcf96);
  P.copies('lamp posts', { near: 60, far: 500 }, (g) => lampPost(g, 3.4, { style: 'lantern', colour: 0x3a2a18 }), posts.map(([x, z]) => [x, 0, z])); // prettier-ignore
  // floodlights in the grass at the foot of the chedi
  const spots = [0, 1, 2, 3].flatMap((s) => [-18, 18].map((x) => [[x, 32.4], [32.4, -x], [-x, -32.4], [-32.4, x]][s]).map(([x, z]) => [x, 0, z, s * 90])); // prettier-ignore
  P.copies('floodlights', { near: 40, far: 120 }, (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.4, 0.14, 0.3).box(0, 0.14, 0, 0.5, 0.36, 0.2).ink('lamp', 0xffd090).box(0, 0.18, -0.11, 0.42, 0.28, 0.02), spots); // prettier-ignore
  for (const [x, , z] of spots) P.lamp(x * 0.95, 1, z * 0.95, 0.4, 0xffb060, { spark: false });
  P.part('small things', { near: far(P, 80) }, (g) => {
    for (const [x, z, a] of [[39.4, 18, -90], [39.4, -20, -90], [-20, 39.6, 180], [20, 39.6, 180], [-39.6, 6, 90], [-13, 68, 90], [-13, 88, 90]]) g.at(x, 0.05, z, a, 1, (g) => bench(g, 1.7)); // prettier-ignore
    for (const s of [-1, 1]) for (const z of [115.6, 117.6]) g.at(0.6 + s * 5, 0, z, 0, 1, (g) => pot(g, 0.8, 0x4c7a36)); // prettier-ignore
  });
  P.crowd(2, 121.5, 7, 4);
  P.crowd(0, 38.6, 6, 3.4, { turn: 180 });
  P.crowd(-37.8, 12, 4, 2.4, { turn: 90 });
  P.crowd(37.8, -6, 3, 2, { turn: -90 });
  P.crowd(4, -42.6, 4, 2.4, { turn: 180 });
  P.crowd(-20.6, 140.4, 4, 2, { turn: 180 });
  P.crowd(0.6, 74, 5, 2.4, { y: 1.4, turn: 180, hall: true });
  P.walk([[2, 150], [9, 138], [10, 126], [13, 118], [13.4, 60], [13.6, 46], [37.8, 38], [38, -38], [-38, -38], [-38, 38], [-13, 44], [-13, 58], [-13, 104], [-11, 124], [-8, 138], [2, 150]], { width: 2.6, perMetre: 0.05 }); // prettier-ignore
  P.seat([[39.15, 0.51, 17.6, -90], [-20.4, 0.51, 39.35, 180], [-39.35, 0.51, 6.3, 90], [-12.75, 0.51, 67.6, 90], [23.8, 0.86, 59.5, -90]]); // prettier-ignore
  P.sound('birds', -28, 24, 144, { r: 60 });
  P.sound('birds', -40, 20, -55, { r: 60 });
  P.sound('chant', 0.6, 3, 62, { r: 38 });
  P.sound('bell', -39, 1.5, 20, { r: 40, every: 50 });
  P.point({ id: 'chedi', name: 'The great chedi', local: 'พระธาตุเจดีย์หลวง', x: 0, z: 38, r: 6, kind: 'view', about: { en: 'Finished in the middle of the fifteenth century at about 82 metres, the tallest building of the old north. The earthquake of 1545 brought down its upper part; the stairs, the lower steps and the eastern niche were repaired in the early 1990s.', th: 'สร้างเสร็จราวกลางคริสต์ศตวรรษที่ 15 สูงประมาณ 82 เมตร เป็นสิ่งก่อสร้างที่สูงที่สุดของล้านนา แผ่นดินไหวใน พ.ศ. 2088 ทำให้ส่วนยอดพังลง บันได ฐานชั้นล่าง และซุ้มด้านตะวันออกได้รับการบูรณะในช่วงต้นทศวรรษ 2530' } }); // prettier-ignore
  P.point({ id: 'niche', name: 'The eastern niche', local: 'ซุ้มจระนำด้านตะวันออก', x: 7, z: 37.4, r: 3.4, kind: 'shrine', about: { en: 'The Emerald Buddha, now in Bangkok, sat up there from 1468. The black jade image in its place was set there in 1995.', th: 'พระแก้วมรกตซึ่งปัจจุบันอยู่ที่กรุงเทพฯ เคยประดิษฐานที่นี่ตั้งแต่ พ.ศ. 2011 พระหยกสีดำที่เห็นอยู่นำมาประดิษฐานแทนใน พ.ศ. 2538' } }); // prettier-ignore
  P.point({ id: 'elephants', name: 'The elephants', local: 'ช้างรอบฐาน', x: -37.4, z: 14, r: 5, kind: 'view', about: { en: 'Elephants of brick and stucco once came out of the wall on every side. Of the five on the south side four are new, the one furthest to the right is old.', th: 'เดิมมีช้างก่ออิฐถือปูนโผล่จากฐานทุกด้าน ด้านใต้มีห้าเชือก สี่เชือกทำขึ้นใหม่ เชือกขวาสุดเป็นของเดิม' } }); // prettier-ignore
  P.point({ id: 'pillar', name: 'The city pillar', local: 'เสาอินทขีล', x: -22, z: 140.4, r: 4, kind: 'shrine', about: { en: 'Sao Inthakhin, the post in which the luck of the city lives, was brought here in 1800. Every year in May or June the people bring it flowers for a week.', th: 'เสาอินทขีลซึ่งเชื่อว่าเป็นมิ่งเมืองย้ายมาไว้ที่นี่ใน พ.ศ. 2343 ทุกปีราวเดือนพฤษภาคมหรือมิถุนายน ชาวเมืองนำดอกไม้มาใส่ขันบูชาเป็นเวลาเจ็ดวัน' } }); // prettier-ignore
  P.point({ id: 'yang', name: 'The yang tree', local: 'ต้นยางนา', x: -25, z: 141, r: 3.4, kind: 'view', about: { en: 'As long as the great yang tree stands, they say, the city is safe.', th: 'เล่ากันว่าตราบใดที่ต้นยางใหญ่ยังยืนต้นอยู่ เมืองก็จะปลอดภัย' } }); // prettier-ignore
  P.point({ id: 'hall', name: 'The great hall', local: 'วิหารหลวง', x: 0.6, z: 116, r: 6, kind: 'shrine', about: { en: 'Phra Chao Attarot, the tall standing image inside, was cast in the late fourteenth century.', th: 'พระเจ้าอัฏฐารส พระพุทธรูปยืนองค์สูงภายในวิหาร หล่อขึ้นในปลายคริสต์ศตวรรษที่ 14' } }); // prettier-ignore
  P.point({ id: 'phan-tao', name: 'Wat Phan Tao', local: 'วัดพันเตา', x: 88.4, z: 143.4, r: 4, kind: 'shrine', about: { en: 'The hall is put together from the teak panels of a palace of the nineteenth century, taken down and given to the temple.', th: 'วิหารประกอบขึ้นจากฝาไม้สักของหอคำสมัยคริสต์ศตวรรษที่ 19 ที่รื้อมาถวายวัด' } }); // prettier-ignore
}
