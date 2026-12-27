// Wat Rong Khun, Chiang Rai. The plan comes from the open map: the hall 11 x 22 m, the bridge 31 m, ponds, octagon, island and the golden buildings
// stand where their outlines are. Heights are worked out from those outlines and from memory of the silhouette; the meaning of bridge, steps and
// colours: Wikipedia (English and Thai). A model of our own of the buildings from outside: the sculptures and murals of the living artist are left
// out, and plain flames stand in for them. The octagon and the building on the island are guessed above their outlines.
import { hall } from '../kit/halls.js';
import { roof, section } from '../kit/roof.js';
import { naga } from '../kit/figures.js';
import { bench, lampPost } from '../kit/parts.js';
import { cross, indented, lotus, polygon, square, step } from '../kit/outline.js';
import { rings } from '../kit/chedi.js';
import { flame as tongue } from './flame.js';
import { lawn, MOWN } from './lawn.js';
import { glitter } from './glitter.js';
import { lilies } from './lilies.js';
export { place } from './place.js';
const { abs, sin, cos, PI, round, max, hypot } = Math;
const FLOOR = 2; // height of the floor of the hall
const NEW = { age: 0.06, glow: 1 };
const lace = (g, o) => g.ink('frost', 0xfafaf8, { ...NEW, ...o }), // carving edged with bits of mirror
  plaster = (g, o) => g.ink('wash', 0xfaf9f6, { ...NEW, ...o }),
  gilt = (g, o) => g.ink('gold', undefined, { ...NEW, ...o }),
  scroll = (g, o) => g.ink('kanok', undefined, { ...NEW, ...o });
// Flames stand wherever a line ends. They are gathered here and set all in one go, each as fine as one is near to it: build() empties the list
let FLAMES = [];
// a flame h high at x, y, z that bends the way `turn` says (0: to +x)
const flame = (x, y, z, turn, h, w = h * 0.42, t = h * 0.16) => FLAMES.push([x, y, z, turn, [w, h, t]]);
// flames along the line from a to b, all bending to b
function hedge(a, b, gap, h) {
  const l = hypot(b[0] - a[0], b[2] - a[2]), n = max(1, round(l / gap)), turn = (Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / PI; // prettier-ignore
  for (let i = 0; i < n; i++)
    flame(...[0, 1, 2].map((q) => a[q] + ((b[q] - a[q]) * (i + 0.5)) / n), turn, h * (i % 2 ? 0.76 : 1));
}
// what is at x, z in a frame that stands at X, Z and is turned
const seat = (X, Z, turn, x, z) => { const a = (turn * PI) / 180; return [X + x * cos(a) + z * sin(a), Z + z * cos(a) - x * sin(a)]; }; // prettier-ignore
const WHITE = { style: 'central', mat: 'scale', field: 0xe9ecee, border: 'none', bw: 0, board: 'frost', gable: 'frost', ground: 0xfafaf8, frame: 'frost', eave: 'frost', cap: 'frost', soffit: 'wash', soffitColour: 0xf0f0ee, chofa: 'naga', chofaMat: 'frost', age: 0.06 }; // prettier-ignore
const GOLDEN = { ...WHITE, field: 0xd89a28, board: 'gold', gable: 'kanok', ground: 0xffffff, frame: 'gold', eave: 'gold', cap: 'gold', soffit: 'paint', soffitColour: 0xc98f2a, chofaMat: 'gold' }; // prettier-ignore

// ---- the white hall ----
const TOP = { ...WHITE, w: 10.9, l: 22.5, laps: 3, front: 3, back: 3, runs: [2.27, 1.27], h: 7.6, y: 6.15, drop: 0.0734, thin: 0.075, boardHeight: 0.34, comb: 1.45, chofaHeight: 3.3 }; // prettier-ignore
function* ubosot(g) {
  const o = {
    style: 'central', w: 9.4, l: 21, floor: FLOOR, wall: 4.7, bays: 7, porch: [2, 1], aisles: 0, front: 1, back: 1, steps: 0,
    walls: ['wash', 0xfaf9f6, NEW], inner: ['mural', 0xc07a30, { age: 0.05 }], floorMat: ['marble', 0xf4f3f0, { age: 0.05 }],
    columns: { r: 0.21, mat: 'frost', kind: 'round', colour: 0xfafaf8, o: NEW, lotus: false }, frame: { skin: 'frost', colour: 0xfafaf8, door: 'frost', doorColour: 0xf4f4f2, age: 0.05 },
    windows: { w: 0.9, h: 2.5, y: 0.9 }, doors: { w: 2.1, h: 3.5 }, beam: ['frost', 0xfafaf8], brackets: false, altar: true,
  }; // prettier-ignore
  hall(g, { ...o, roof: { ...TOP, mute: true } });
  yield;
  // a painted ceiling, so that nothing of the roofs of the wings is seen from inside
  if (g.fine) g.ink('mural', 0xd29a48, { age: 0.05 }).push().solid(false).box(0, FLOOR + 4.42, -1.5, 8.5, 0.08, 11.5, { under: true }).pop(); // prettier-ignore
  // columns end in a bell of white petals
  if (g.fine) for (const x of [-1, 1]) for (const z of [10.05, 7.18, -10.05]) lace(g).at(x * 4.0, 4.6, z, 0, 1, (g) => g.round([[0.2, -0.5], [0.24, -0.4], [0.21, -0.3], [0.4, 0.1], [0.46, 0.35]], 12)); // prettier-ignore
  yield;
  // the plinth: a second course round the foot of the hall
  plaster(g).courses(square(11.2, 22.8), lotus(0.95, 0.22), { lid: true });
}
function* roofs(g) {
  const R = roof(g, TOP);
  yield;
  // a slender spire in the middle of the ridge
  lace(g).push().move(0, R.ridge - 0.15, 0.2); // prettier-ignore
  g.courses(indented(1.1, 1, 0.16), lotus(0.7, 0.14)).move(0, 0.7, 0);
  g.courses(indented(0.7, 1, 0.16), lotus(0.5, 0.1)).move(0, 0.5, 0);
  g.round([...rings(0.3, 0.1, 1.3, 6, 0, 0.6), [0.07, 1.6], [0.02, 3]], 10);
  g.pop();
  // a gabled bay in the middle of each long side and a smaller one to each side of it, like the wings of a bird that settles
  for (const s of [1, -1])
    for (const [z, w, up, out] of WINGS) {
      g.push().move(s * 4.4, 0, z).turn(s * 90).move(0, 0, out / 2 - 0.8); // prettier-ignore
      roof(g, { ...WHITE, w, l: 3.4 + out, y: 6.65 + up * 0.6, h: w * 0.8, laps: 2, front: 1, back: 0, runs: [0.55, 0], boardHeight: 0.2, comb: 1.3, chofaHeight: w * 0.52 }); // prettier-ignore
      g.pop();
    }
}
const WINGS = [[0, 3.6, 0.55, 1.25], [-4.2, 2.3, 0.2, 0.75], [4.2, 2.3, 0.2, 0.75]]; // prettier-ignore
function flamesOfHall() {
  // where the eaves of each gable end, a flame as high as a man curls outward, and a smaller one over each lap
  const T0 = section(TOP.w / 2, TOP.y, TOP.h, 3), z1 = TOP.l / 2 - 3 * TOP.runs[0], z0 = 3 * TOP.runs[1] - TOP.l / 2; // prettier-ignore
  for (let k = 0; k <= 3; k++)
    for (const [z, way] of [
      [z1 + k * TOP.runs[0], 1],
      [z0 - k * TOP.runs[1], -1],
    ])
      // prettier-ignore
      for (const s of [1, -1]) {
        T0.forEach(([, , x, y], i) => {
          const h = [0.95, 1.2, 2.3][i];
          flame(s * (x * (1 - TOP.thin * k) - 0.05), y - TOP.drop * TOP.w * k - 0.06, z + way * 0.1, s > 0 ? 0 : 180, h, h * 0.5); // prettier-ignore
        });
      }
  // on the front gable flames grow from one stem, taller towards the middle
  const foot = T0[2][3] - TOP.drop * TOP.w * 3, z = TOP.l / 2 - 0.22; // prettier-ignore
  for (const [e, Z] of [[1, z], [-1, -z]]) // prettier-ignore
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) flame(s * (0.42 + i * 0.86), foot + 0.05, Z + e * 0.1, s > 0 ? 180 : 0, 2.5 * 0.68 ** i, 0.95 * 0.84 ** i, 0.16); // prettier-ignore
  // tall ones on the corners of the plinth, a hedge of small ones between
  for (const x of [-1, 1]) {
    for (const [z, h] of [[11.1, 2.6], [7.6, 1.9], [-7.6, 1.9], [-11.1, 2.6]]) flame(x * 5.3, 0.95, z, x > 0 ? 0 : 180, h, h * 0.45, h * 0.14); // prettier-ignore
    hedge([x * 5.35, 0.95, -10.4], [x * 5.35, 0.95, 10.4], 0.62, 0.72);
  }
}

// ---- the bridge ----
// height of its deck along z: from the ground up to a gentle crown and on to the door of the hall
const Z0 = 11.4, Z1 = 44; // prettier-ignore
const deck = (z) => {
  const t = Math.min(1, max(0, (z - Z0) / (Z1 - Z0)));
  return 1.2 * (1 - t ** 2.6) + 0.75 * sin(PI * t) ** 1.5 + 0.03;
};
const wide = (z) => 1.65 + 0.9 * max(0, (z - 39) / 5) ** 2;
// a way over water with a parapet on both sides; from: z it starts at, to: z it ends at
function span(g, from, to, n, y, w, h, t = 0.42, deep = 0.75) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, p = y(a), q = y(b), u = w(a), v = w(b); // prettier-ignore
    g.ink('marble', 0xf2f1ec, { age: 0.12 }).quad([-u, p, a], [u, p, a], [v, q, b], [-v, q, b], { U: [[-u, -a], [u, -a], [v, -b], [-v, -b]] }); // prettier-ignore
    for (const s of [1, -1]) {
      const face = (A, B, C, D, side) => (side * s > 0 ? g.quad(A, B, C, D) : g.quad(B, A, D, C)),
        e = (x, y, z) => [s * x, y, z];
      plaster(g);
      face(e(u, p, a), e(v, q, b), e(v, q + h, b), e(u, p + h, a), -1); // towards the walkers
      face(e(u, p + h, a), e(v, q + h, b), e(v + t, q + h, b), e(u + t, p + h, a), -1);
      lace(g);
      face(e(u + t, max(-0.2, p - deep), a), e(v + t, max(-0.2, q - deep), b), e(v + t, q + h, b), e(u + t, p + h, a), 1);
    }
  }
}
function bridge(g) {
  span(g, Z1, Z0, g.sides(26, 8), deck, wide, 0.62);
  plaster(g); // its piers, and the last three steps up to the door
  for (const z of [15.2, 19.4, 23.6, 27.8, 32, 36.2]) g.box(0, -0.3, z, 3.9, deck(z) + 0.2, 0.9, { no: 'Y' });
  g.solid(false); // one walks on a slope, see build
  for (let i = 0; i < 3; i++) g.box(0, 1.2, 10.7 + (3 - i) * 0.18, 3.4, 0.27 * (i + 1), (3 - i) * 0.36, { no: 'z' });
  g.solid(true);
}

// ---- the tower for relics behind the hall ----
const oct = (r) => polygon(r / cos(PI / 8), 8, 22.5);
function relics(g) {
  plaster(g).courses(oct(6.6), lotus(0.7, 0.2)).courses(oct(5.6), [[0, 0.7], [0, 1.4]]); // prettier-ignore
  g.push().move(0, 1.4, 0);
  plaster(g).courses(oct(4.3), [[0.18, 0], [0.18, 0.3], [0, 0.4], [0, 3.9], [0.2, 4.1], [0.2, 4.3]]); // prettier-ignore
  g.ring(8, (g, i) => {
    g.move(0, 0, 4.3);
    lace(g);
    if (g.fine) {
      g.box(0, 0.1, 0.18, 1.75, 0.35, 0.36);
      g.both((g) => g.box(0.72, 0.4, 0.14, 0.2, 2.2, 0.28));
      g.plate([[-1, 2.5], [1, 2.5], [0.8, 3], [0.42, 3.7], [0, 5], [-0.42, 3.7], [-0.8, 3]], 0.2, 0.16); // prettier-ignore
    }
    g.ink(i % 2 ? 'frost' : 'room', i % 2 ? 0xfafaf8 : 0x8a7a68, { glow: 0.6 });
    g.quad([-0.62, 0.42, 0.04], [0.62, 0.42, 0.04], [0.62, 2.55, 0.04], [-0.62, 2.55, 0.04]);
  });
  let y = 4.3, r = 4.9; // prettier-ignore
  for (const [k, h] of [
    [0.72, 1.7],
    [0.7, 1.4],
    [0.68, 1.2],
  ]) {
    g.ink('scale', 0xe9ecee, NEW).loft([[r, y], [r * 0.86, y + h * 0.26], [r * k, y + h * 0.82]], oct(1)); // prettier-ignore
    lace(g);
    // a small gable over each side; the flames on its corners: flamesOfRelics
    g.ring(8, (g) => {
      g.at(0, y + 0.05, r * 0.93, 0, 1, (g) => g.plate([[-r * 0.24, 0], [r * 0.24, 0], [r * 0.12, h * 0.55], [0, h * 1.25], [-r * 0.12, h * 0.55]], 0, 0.12)); // prettier-ignore
    });
    g.push().move(0, y + h * 0.8, 0).courses(oct(r * k * 0.94), [[0, 0], [0, h * 0.18], [0.1, h * 0.24], [0.1, h * 0.32]]).pop(); // prettier-ignore
    y += h * 1.08;
    r *= k;
  }
  lace(g).round([[r * 1.1, y], [r * 1.25, y + 0.3], [r * 0.8, y + 0.8], ...rings(r * 0.7, r * 0.22, 2.6, 8, y + 0.8, 0.6), [r * 0.16, y + 3.9], [0.02, y + 6]], 14); // prettier-ignore
  g.pop();
}

function flamesOfRelics(X, Z) {
  let y = 5.7, r = 4.9; // prettier-ignore
  for (const [k, h] of [
    [0.72, 1.7],
    [0.7, 1.4],
    [0.68, 1.2],
  ]) {
    // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const a = 22.5 + i * 45, d = r / cos(PI / 8) - 0.05; // prettier-ignore
      flame(...((q) => [q[0], y - 0.05, q[1]])(seat(X, Z, a, 0, d)), a - 90, h * 1.05);
    }
    y += h * 1.08;
    r *= k;
  }
}
// tiers of a square tower that grow smaller, a small gable on each side of each, and a spire: at y, w wide, one height per tier
function tower(g, y, w, tiers, body, trim, shrink, tall) {
  for (const h of tiers) {
    body(g).push().move(0, y, 0).courses(indented(w, 2, 0.12), [[0, 0], [0, h * 0.5], [0.12, h * 0.6], [0.3, h * 0.68], [0.3, h * 0.76], [-w * 0.09, h]]).pop(); // prettier-ignore
    trim(g);
    for (let i = 0; i < 4; i++)
      g.at(0, y + h * 0.7, 0, i * 90, 1, (g) => {
        g.plate([[-w * 0.24, 0], [w * 0.24, 0], [w * 0.1, h * 0.45], [0, h], [-w * 0.1, h * 0.45]], w / 2 + 0.18, 0.12); // prettier-ignore
      });
    y += h;
    w *= shrink;
  }
  trim(g).round([[w * 0.5, y], [w * 0.62, y + 0.4], [w * 0.4, y + 1], ...rings(w * 0.34, w * 0.1, tall * 0.4, 8, y + 1, 0.6), [w * 0.07, y + tall * 0.7], [0.02, y + tall]], 12); // prettier-ignore
}

// the flames on the corners of tower(), for one that stands at X, Z and is turned
function flamesOfTower(X, Z, turn, y, w, tiers, shrink) {
  for (const h of tiers) {
    for (let i = 0; i < 4; i++) {
      const [x, z] = seat(X, Z, turn + 45 + i * 90, 0, w * 0.62);
      flame(x, y + h * 0.7, z, turn + i * 90 - 45, h * 0.85);
    }
    y += h;
    w *= shrink;
  }
}

// ---- the white building on the island: four gables round a tower ----
const ISLAND = [2, 1.6, 1.3, 1.05], GOLD = [1.6, 1.3, 1.05]; // prettier-ignore
function* island(g) {
  const F = 1.3;
  plaster(g).courses(cross(5.4, 3.5, 3.6), lotus(F, 0.24));
  g.push().move(0, F, 0);
  // the room in the middle, open porches on all four sides
  plaster(g).courses(square(7.6), [[0.12, 0], [0.12, 0.4], [0, 0.5], [0, 4.4]]); // prettier-ignore
  g.ring(4, (g) => {
    g.ink('room', 0x9a8a78).quad([-1, 0.05, 3.84], [1, 0.05, 3.84], [1, 3, 3.84], [-1, 3, 3.84]);
    lace(g);
    if (g.fine) g.plate([[-1.3, 3], [1.3, 3], [0.7, 3.7], [0, 4.7], [-0.7, 3.7]], 3.95, 0.16).both((g) => g.box(1.15, 0, 3.95, 0.26, 3.1, 0.24)); // prettier-ignore
    g.both((g) => {
      for (const z of [6, 8.5]) g.box(2.9, 0, z, 0.42, 3.5, 0.42);
    });
    plaster(g);
    for (let k = 0; k < 5; k++) g.box(0, -F, 9.1 + (5 - k) * 0.16, 3, (F * (k + 1)) / 5, (5 - k) * 0.32, { no: 'z' });
  });
  yield;
  for (const a of [0, 90]) {
    g.push().turn(a);
    roof(g, { ...WHITE, w: 7.9, l: 18.6, y: 3.5, h: 5, laps: 3, front: 2, back: 2, runs: [2.2, 2.2], drop: 0.09, thin: 0.07, boardHeight: 0.28, comb: 1.4, chofaHeight: 2.3 }); // prettier-ignore
    g.pop();
    yield;
  }
  tower(g, 7.4, 4.4, ISLAND, plaster, lace, 0.74, 6);
  g.pop();
}

// ---- the golden buildings: the body and its wants, over against the white of the mind ----
// a storey of golden wall w by l with openings all round
function storey(g, w, l, h, bay = 2.6) {
  g.ink('paint', 0xe2aa3a, NEW).courses(square(w, l), [[0.12, 0], [0.12, 0.35], [0, 0.45], [0, h - 0.4], [0.14, h - 0.25], [0.14, h]]); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const [d, s] = i % 2 ? [w / 2, l] : [l / 2, w],
      n = max(1, round(s / bay));
    g.push().turn(i * 90).move(0, 0, d); // prettier-ignore
    gilt(g);
    for (let k = 0; k <= n; k++) g.box((k / n - 0.5) * (s - 0.3), 0, 0.08, 0.32, h - 0.1, 0.3);
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * s,
        o = h * 0.56;
      g.ink('room', 0x8a5a28).quad([x - 0.5, 0.5, 0.03], [x + 0.5, 0.5, 0.03], [x + 0.5, o, 0.03], [x - 0.5, o, 0.03]);
      if (!g.fine) continue;
      scroll(g).plate([[x - 0.82, o], [x + 0.82, o], [x + 0.4, o + h * 0.12], [x, o + h * 0.32], [x - 0.4, o + h * 0.12]], 0.12, 0.1); // prettier-ignore
      g.box(x - 0.62, 0.4, 0.08, 0.16, o - 0.4, 0.14).box(x + 0.62, 0.4, 0.08, 0.16, o - 0.4, 0.14);
    }
    g.pop();
  }
}
// the hall by the well: a cross with a gable to each side and a spire
function* golden(g) {
  g.ink('marble', 0xe6d3a0, { age: 0.1 }).courses(cross(8.6, 4, 2.6), step(0.9, 0.2));
  g.push().move(0, 0.9, 0);
  storey(g, 16, 16, 5.6, 2.9);
  yield;
  g.ring(4, (g) => {
    g.both((g) => {
      gilt(g);
      for (const x of [1.5, 3.2]) g.box(x, 0, 10.4, 0.44, 4.9, 0.44);
    });
    g.ink('room', 0x8a5a28).quad([-1.1, 0, 8.18], [1.1, 0, 8.18], [1.1, 3.4, 8.18], [-1.1, 3.4, 8.18]);
    g.ink('marble', 0xe6d3a0);
    for (let k = 0; k < 4; k++) g.box(0, -0.9, 11.2 + (4 - k) * 0.17, 3.4, (0.9 * (k + 1)) / 4, (4 - k) * 0.34, { no: 'z' });
  });
  yield;
  for (const a of [0, 90]) {
    g.push().turn(a);
    roof(g, { ...GOLDEN, w: 10.4, l: 23, y: 4.7, h: 6.6, laps: 3, front: 3, back: 3, runs: [2, 2], drop: 0.075, thin: 0.075, boardHeight: 0.32, comb: 1.4, chofaHeight: 2.6 }); // prettier-ignore
    g.pop();
    yield;
  }
  // low roofs over the four corners
  g.ring(4, (g) => {
    g.move(5.7, 0, 5.2);
    roof(g, { ...GOLDEN, w: 5.4, l: 6.6, y: 5.3, h: 3.2, laps: 2, front: 1, back: 0, runs: [0.8, 0], boardHeight: 0.24, comb: 1.3, chofaHeight: 1.8 }); // prettier-ignore
  });
  tower(g, 10.4, 3.8, GOLD, gilt, scroll, 0.72, 5);
  g.pop();
}
// the famous golden washrooms: 20 m wide towards +z, two storeys, a high gable in the middle and one at each end
function* washrooms(g) {
  g.ink('marble', 0xe6d3a0, { age: 0.1 }).box(0, 0, 0, 21, 0.45, 11);
  g.push().move(0, 0.45, 0);
  storey(g, 19.4, 9, 3.5);
  g.push().move(0, 3.5, 0);
  storey(g, 18.6, 8.2, 3);
  g.pop();
  yield;
  g.push().turn(90);
  roof(g, { ...GOLDEN, w: 10.6, l: 22.4, y: 5.8, h: 5.2, laps: 3, front: 2, back: 2, runs: [2.4, 2.4], drop: 0.08, boardHeight: 0.3, comb: 1.4, chofaHeight: 2.4 }); // prettier-ignore
  g.pop();
  yield;
  for (const [x, w, y, h, out] of [
    [0, 7.4, 6.2, 6, 7],
    [-6.9, 4.4, 5.6, 3.9, 6],
    [6.9, 4.4, 5.6, 3.9, 6],
  ]) {
    g.push().move(x, 0, out - 4.5);
    roof(g, { ...GOLDEN, w, l: 9, y, h, laps: x ? 2 : 3, front: x ? 1 : 2, back: 0, runs: [0.9, 0], boardHeight: 0.28, comb: 1.4, chofaHeight: w * 0.36 }); // prettier-ignore
    g.pop();
    g.push().move(x, 0, 4.6);
    gilt(g).both((g) => g.box(w * 0.36, 0, 1, 0.4, 6.1, 0.4));
    scroll(g).box(0, 3.4, 0.6, w * 0.8, 0.5, 1.2, { under: true });
    g.ink('room', 0x8a5a28).quad([-w * 0.16, 0, 0.03], [w * 0.16, 0, 0.03], [w * 0.16, 2.6, 0.03], [-w * 0.16, 2.6, 0.03]);
    g.pop();
  }
  g.pop();
}
// the wishing well under its golden crown
function well(g) {
  g.ink('marble', 0xf0e6c8, NEW).round([[3.4, 0], [3.4, 0.18], [3.1, 0.18], [3.1, 0.36], [2.8, 0.36]], 28).round([[2.8, 0.36], [0, 0.36]], 20); // prettier-ignore
  gilt(g).round([[1.25, 0.36], [1.3, 0.5], [1.12, 0.62], [1.12, 1.05], [1.32, 1.18], [1.32, 1.28], [1, 1.28], [0.95, 0.7]], 24); // prettier-ignore
  g.ink('room').round([[0.96, 0.75], [0, 0.75]], 14); // prettier-ignore
  g.ring(8, (g) => gilt(g).at(0, 0.36, 2.3, 0, 1, (g) => g.round([[0.2, 0], [0.16, 0.2], [0.13, 0.3], [0.11, 2.7], [0.2, 2.95], [0.2, 3.05]], 8))); // prettier-ignore
  let y = 3.4, r = 3; // prettier-ignore
  for (const h of [1.1, 0.95, 0.8]) {
    g.ink('scale', 0xd89a28, NEW).loft([[r, y], [r * 0.86, y + h * 0.3], [r * 0.62, y + h]], oct(1)); // prettier-ignore
    scroll(g).ring(8, (g) => g.at(0, y, r * 0.9, 0, 1, (g) => g.plate([[-r * 0.26, 0], [r * 0.26, 0], [r * 0.12, h * 0.6], [0, h * 1.3], [-r * 0.12, h * 0.6]], 0, 0.08))); // prettier-ignore
    y += h;
    r *= 0.62;
  }
  gilt(g).round([[r, y], [r * 1.1, y + 0.2], ...rings(r * 0.7, r * 0.2, 1.3, 6, y + 0.3, 0.6), [0.02, y + 3]], 12);
}
// the plainer houses of the temple: white walls, a white roof with flames at its ends
function white(g, w, l, h, bay = 4) {
  plaster(g, { age: 0.2 }).courses(square(w, l), [[0.1, 0], [0.1, 0.4], [0, 0.5], [0, h]], { lid: false }); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const [d, s] = i % 2 ? [w / 2, l] : [l / 2, w],
      n = max(1, round(s / bay));
    g.push().turn(i * 90).move(0, 0, d); // prettier-ignore
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * s,
        door = i === 0 && k === n >> 1,
        y = door ? 0 : 1;
      g.ink(door ? 'room' : 'glass', door ? 0x8a7a68 : 0x55656a, { p: 0.6 });
      g.quad([x - 0.8, y, 0.03], [x + 0.8, y, 0.03], [x + 0.8, h * 0.72, 0.03], [x - 0.8, h * 0.72, 0.03]);
      if (g.fine) lace(g).plate([[x - 1.05, h * 0.72], [x + 1.05, h * 0.72], [x + 0.45, h * 0.8], [x, h * 0.96], [x - 0.45, h * 0.8]], 0.1, 0.1); // prettier-ignore
    }
    g.pop();
  }
  roof(g, { ...WHITE, w: w + 1.4, l: l + 1.6, y: h - 0.25, h: w * 0.42, laps: 2, front: 1, back: 1, runs: [2, 2], drop: 0.05, boardHeight: 0.24, comb: 0.9, chofaHeight: 1.7 }); // prettier-ignore
}

// ---- the grounds ----
const POND = [[13, 17], [13, 31.4], [9.4, 38], [4, 41.4], [-4, 41.6], [-9, 43], [-10.8, 47], [-11, 52.6], [-7.9, 57.8], [-4.2, 60.6], [-10, 63.3], [-15.4, 61.9], [-20.4, 59.2], [-22.7, 56.5], [-21.8, 51.8], [-20.5, 47.3], [-22.2, 44.2], [-26.7, 42.9], [-28.6, 39.5], [-28.2, 34.6], [-24.3, 30.6], [-20.3, 28.4], [-14.2, 27.4], [-14.2, 17]]; // prettier-ignore
const CANAL = [[21.1, -52.7], [3.9, -53.1], [-5.1, -53.4], [-10.2, -55.2], [-14.3, -57.1], [-18.9, -59], [-22.5, -58.9], [-27.4, -56.8], [-31.7, -52.7], [-31.8, -49.4], [-31.6, -46.6], [-29.4, -43.9], [-26.5, -41.8], [-21.9, -41.1], [-15.4, -42.3], [-6.8, -45.7], [6.5, -45.6], [21.5, -45.6], [23.7, -46], [25.1, -47.6], [25.3, -49.6], [24.5, -51.4]]; // prettier-ignore
const MOAT = [[10.2, -95.4], [15.5, -96.6], [21, -94.8], [25.6, -90.8], [28.6, -85.4], [29.7, -78.8], [29.4, -74.8], [27.6, -70.5], [25.1, -66.9], [22.2, -64.8], [19.5, -63], [15.8, -62.5], [12.5, -61.6], [9.8, -62.8], [9.5, -65.2], [10.7, -67.4], [14.4, -69.5], [15.7, -71.9], [20.4, -73.8], [22.8, -77.3], [23.2, -80.1], [22.1, -82.5], [20.6, -84.5], [15.9, -85.7], [15.2, -90]]; // prettier-ignore

// a building that is drawn in several steps, set down at x, z
function* set(g, x, z, turn, size, f) {
  g.push().move(x, 0, z).turn(turn).size(size);
  yield* f(g);
  g.pop();
}
export function build(P) {
  const mirror = glitter();
  P.skin({ ...mirror, main: mirror.main + MOWN });
  P.flood(0xdfe9ff, 0.62, 24);
  FLAMES = [];
  P.part('hall', { near: 340, close: 34 }, ubosot);
  P.part('roofs of the hall', { near: 340, close: 9 }, roofs);
  flamesOfHall();
  // the last three steps are too steep for risers one bumps into: a slope from the bridge to the floor of the hall
  const s0 = [11.95, deck(11.95)], s1 = [10.6, FLOOR + 0.02]; // prettier-ignore
  P.bump({ floors: [[[1.7, s0[1], s0[0]], [-1.7, s0[1], s0[0]], [-1.7, s1[1], s1[0]]], [[1.7, s0[1], s0[0]], [-1.7, s1[1], s1[0]], [1.7, s1[1], s1[0]]]] }); // prettier-ignore
  P.part('bridge', { near: 220, close: 30 }, (g) => {
    bridge(g);
    // on the parapets two nagas come down to meet whoever arrives
    for (const s of [1, -1]) {
      const line = Array.from({ length: 12 }, (_, i) => 13.2 + (i * 30.6) / 11).map((z) => [
        s * (wide(z) + 0.21),
        deck(z) + 0.78,
        z,
      ]);
      naga(g, line, 0.2, 2.1, { heads: 5, skin: 'frost', colour: 0xfafaf8, trim: 'frost', belly: 0xfafaf8 });
    }
    // two pylons like flames, half way over
    for (const s of [1, -1]) g.at(s * 2.75, 0, 33, 0, 1, (g) => plaster(g).courses(indented(1.5, 1, 0.16), lotus(1.2, 0.2)));
  });
  for (const s of [1, -1]) {
    const [x, z, a] = [s * 2.75, 33, s > 0 ? 180 : 0];
    flame(x, 1.2, z, a, 4.8, 1.9, 0.62);
    flame(x, 1.2, z, a + 90, 3.7, 1.5, 0.5);
    flame(x, 1.2, z, a - 90, 3.7, 1.5, 0.5);
    for (const q of [45, -45, 135, -135]) flame(x, 1.2, z, a + q, 2.2, 1.2, 0.34);
  }
  // eight flames to each side of the bridge
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) flame(s * 2.0, deck(14.6 + i * 3.4) + 0.9, 14.6 + i * 3.4, s * 90, 1.35, 0.56, 0.2); // prettier-ignore
  // the pits of longing on both sides of the way: pale tongues reach up out of the dark
  const pits = (g) => {
    for (const s of [1, -1]) {
      const edge = [[s * 1.95, 44.6], ...Array.from({ length: 13 }, (_, i) => ((-62 + (i * 124) / 12) * PI) / 180).map((a) => [s * cos(a) * 6.4, 50.3 + sin(a) * 6.4]), [s * 1.95, 56]]; // prettier-ignore
      if (s < 0) edge.reverse();
      g.ink('plain', 0x26241f).push().solid(false).flat(edge, 0.1).pop(); // prettier-ignore
      plaster(g).sweep([[-0.15, -0.2], [-0.15, 0.55], [0.15, 0.55], [0.15, -0.2]], edge.map(([x, z]) => [x, 0, z]), { closed: true }); // prettier-ignore
    }
  };
  const tongues = [];
  P.scatter([[-6.2, 44], [6.2, 44], [6.2, 57], [-6.2, 57]], 0.62, (x, z, q, r) => {
    if (Math.abs(x) > 2.3 && hypot(x, z - 50.3) < 5.9) tongues.push([x, 0.05, z, r() * 360, 0.75 + q * 0.75]);
  }, { seed: 4 }); // prettier-ignore
  P.copies('tongues', { near: 45, close: 9, far: 220 }, (g) => {
    plaster(g, { glow: 0.5 }).solid(false);
    if (!g.fine) return g.tri([-0.09, 0, 0], [0.09, 0, 0], [0.06, 1, 0], { E: false });
    g.tube([[0, 0, 0, 0.075], [0.05, 0.36, 0.02, 0.06], [-0.02, 0.7, 0.04, 0.045], [0.08, 1, 0, 0.006]], 6, { smooth: 2 }); // prettier-ignore
    g.tube([[0, 0.1, 0, 0.05], [-0.1, 0.4, 0.03, 0.035], [-0.08, 0.66, -0.03, 0.005]], 5);
  }, tongues); // prettier-ignore

  P.part('relics', { near: 260 }, (g) => g.at(0.2, 0, -23.8, 0, 1, relics));
  flamesOfRelics(0.2, -23.8);
  const y = (z) => 0.05 + 0.85 * max(0, sin((PI * (-38.4 - z)) / 21)) ** 1.4;
  for (const s of [1, -1]) for (let z = -39.4; z > -59; z -= 1.75) flame(s * 1.9, y(z) + 0.78, z, 90, 0.85); // prettier-ignore
  P.part('second bridge', { near: 160 }, (g) => {
    span(g, -38.4, -59.4, g.sides(12, 5), y, () => 1.7, 0.8, 0.4, 0.5);
  });
  P.part('island', { near: 300, close: 12 }, (g) => set(g, 1.2, -79.7, 0, 1, island));
  P.part('golden hall', { near: 260, close: 10 }, (g) => set(g, -63.6, -27, -8, 0.93, golden)); // prettier-ignore
  P.part('washrooms', { near: 240, close: 10 }, (g) => set(g, -69.2, 30.6, 82, 0.98, washrooms)); // prettier-ignore
  flamesOfTower(1.2, -79.7, 0, 8.7, 4.4, ISLAND, 0.74);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const [x, z] = seat(1.2, -79.7, i * 90, s * 2.95, 8.9); flame(x, 1.3, z, i * 90 + (s > 0 ? 0 : 180), 1.5); } // prettier-ignore
  P.part('well', { near: 160 }, (g) => g.at(-54.7, 0, -5.5, 0, 1, well));
  const houses = (name, L) => P.part(name, { near: 110, close: 0 }, (g) => { for (const [x, z, turn, ...o] of L) g.at(x, 0, z, turn, 1, (g) => white(g, ...o)); }); // prettier-ignore
  houses('gallery', [
    [-83, 0.9, 80, 23, 26, 6.4],
    [-67.4, -1.6, 80, 6.6, 6, 4.4],
    [-87.6, -25.9, 80, 4.4, 15, 3.4],
  ]);
  houses('houses west', [
    [-94.7, -50.4, -7, 15, 34, 4.6],
    [-73.5, -62, 80, 7, 15, 3.6],
    [-72, -40.5, 80, 6, 15, 3.6],
    [-83, -51, -7, 6, 15, 3.6],
  ]);
  houses('houses east', [
    [-67.1, 57.8, -7, 14, 27, 5],
    [-51.8, 55.4, 0, 9, 11.6, 4],
    [-58.4, 16.1, 80, 6.4, 6.4, 3.4],
    [-82.6, 31, 14, 7, 17, 3.6],
    [-95, 27, 100, 6.6, 13, 3.4],
    [-83, 57.6, 13, 10.6, 11, 3.6],
  ]);
  // the covered way hung with leaves of tin on which people have written a wish
  P.part('covered way', { near: 160 }, (g) => {
    g.push().move(-38.7, 0, -74.4).turn(-2);
    plaster(g);
    for (let i = 0; i <= 10; i++) g.both((g) => g.box(1.45, 0, (i - 5) * 3.4, 0.24, 2.9, 0.24));
    roof(g, { ...WHITE, w: 4.4, l: 36, y: 2.8, h: 1.5, laps: 1, front: 0, back: 0, boardHeight: 0.2, comb: 0.9, chofaHeight: 1.2 }); // prettier-ignore
    g.pop();
  });
  const wishes = [];
  for (let i = 0; i < 42; i++) for (const s of [-1, 0, 1]) wishes.push([-38.7 + s * 1.05, 2.72, -57.4 - i * 0.82, (i * 53) % 90, 0.9 + ((i * 7) % 5) * 0.05]); // prettier-ignore
  P.copies('wishes', { near: 34, close: 7, far: 160 }, (g) => {
    g.solid(false).ink('steel', 0xe4e8ea, { glow: 0.7 });
    const n = [2, 7, 13][g.level], h = [0.45, 0.16, 0.085][g.level]; // prettier-ignore
    for (let i = 0; i < n; i++)
      g.at(0, -((i + 0.6) * 1.15) / n, 0, i * 67, 1, (g) => {
        g.tri([-h * 0.42, 0, 0.02], [h * 0.42, 0, 0.02], [0, -h, 0.05]).tri([h * 0.42, 0, 0.02], [-h * 0.42, 0, 0.02], [0, h * 0.4, 0]);
      });
  }, wishes); // prettier-ignore

  // ---- lawns, ways, water ----
  const WAYS = [
    [[[-33, 76], [-33.3, 1], [-33.7, -80], [-34.9, -106]], 5],
    [[[-45, 77], [-46, 27], [-46.5, 0], [-44.7, -57], [-43.8, -88], [-35.3, -105.7]], 3.4, { smooth: 3 }],
    [[[-34.9, -105.8], [0, -105.8], [36.7, -106.6]], 3],
    [[[-33.4, 1.2], [-9, 0.6]], 2.6],
    [[[-33.4, -21.1], [-15.1, -22.6], [-8.4, -27.4], [-0.5, -35], [-0.2, -38.4]], 2.6, { smooth: 4 }],
    [[[0, -59.2], [0, -63]], 3.4],
    [[[0, 44], [0, 66]], 3.8],
    [[[0, 65], [-9.4, 66], [-16.8, 65.3], [-25.6, 58.6], [-29, 55], [-44.8, 55]], 3, { smooth: 3 }],
    [[[-0.4, -62.3], [16.2, -79.5], [0.1, -97.5], [-13.8, -80.6], [-0.4, -62.3]], 2.8],
    [[[-13.8, -80.6], [-33.7, -80.6]], 2.4],
    [[[-46.6, 27], [-63, 27.6]], 3.4],
    [[[-46, -14], [-52, -27]], 3],
  ]; // prettier-ignore
  P.part('ground', { solid: false, near: 260 }, (g) => {
    P.paving(g, [[-103, -106], [35, -106], [26, -20], [11, 68], [-100, 72]], { mat: 'lawn', colour: 0x5a7a34, ink: { p: 0.05 }, lift: 0.03, holes: [POND, CANAL, MOAT] }); // prettier-ignore
    P.paving(g, [[-13.9, 11], [-13.9, 17], [13, 17], [13, 11], [9.4, 11], [9.4, -34], [-9.4, -34], [-9.4, 11]], { mat: 'slabs', colour: 0xd6d4cc, lift: 0.055 }); // prettier-ignore
    for (const [line, w, o] of WAYS) P.path(g, line, w, { mat: 'slabs', colour: 0xcfcbc0, lift: 0.07, ...o });
    P.paving(g, polygon(9.4, 20).map(([x, z]) => [x - 54.7, z - 5.5]), { mat: 'slabs', colour: 0xdcd0b0, lift: 0.08 }); // prettier-ignore
    P.paving(g, [[-74, 18], [-62, 16.5], [-59.4, 41], [-71, 43]], { mat: 'slabs', colour: 0xdcd0b0, lift: 0.065 }); // prettier-ignore
  });
  // the middle of the pond stays free: there lies the hall
  lilies(P, 'lilies', POND, 0.125, { open: (x, z) => x > -9 || (z > 34 && z < 56 && x > -19), seed: 5 });
  // the white fence towards the road, with a flame on every post; the way in is left open
  const rail = [[-29.5, 69.6], [-3.4, 68.8], null, [3.8, 68.6], [8.6, 68.4], [11.6, 65.4], [19.6, 27], [27.5, -20], [35.4, -104]], fence = []; // prettier-ignore
  for (let i = 0; i < rail.length - 1; i++) {
    const [a, b] = [rail[i], rail[i + 1]];
    if (!a) continue;
    if (!b) {
      fence.push([...a, 0, 0]);
      continue;
    }
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.6)); // prettier-ignore
    for (let k = 0; k < n; k++) fence.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / PI, l / n]); // prettier-ignore
  }
  P.part('water, pits and fence', { near: 180, close: 0 }, (g) => {
    pits(g);
    P.basin(g, POND, 0.12, { calm: 0.93, rim: 0.4, high: 0.12, deep: 0.3, mat: 'wash', ink: 0xe2dccd, colour: 0x3a5a52 });
    P.basin(g, CANAL, 0.12, { calm: 0.93, rim: 0.35, high: 0.1, deep: 0.3, mat: 'wash', ink: 0xe2dccd, colour: 0x35524a });
    P.basin(g, MOAT, 0.12, { calm: 0.93, rim: 0.35, high: 0.1, deep: 0.3, mat: 'wash', ink: 0xe2dccd, colour: 0x35524a });
    plaster(g, { age: 0.25 });
    for (const [x, z, turn, l] of fence) if (l) g.at(x, 0, z, turn, 1, (g) => g.box(l / 2, 0, 0, l, 0.75, 0.16, { no: 'xX' }).box(l / 2, 0.75, 0, l, 0.09, 0.28, { no: 'xX', under: true })); // prettier-ignore
  });
  P.copies('posts', { near: 420, far: 420 }, (g) => plaster(g, { age: 0.2 }).box(0, 0, 0, 0.3, 1.05, 0.3), fence.map(([x, z, turn]) => [x, 0, z, turn])); // prettier-ignore
  for (const [x, z, turn] of fence) flame(x, 1.05, z, turn, 0.8, 0.36, 0.14);
  P.copies('flames', { near: 26, close: 9, far: 330 }, (g) => tongue(lace(g).solid(false)), FLAMES);

  // ---- trees, lamps, people ----
  const TREES = [
    ['frangipani', -27, 8, 4.6], ['frangipani', -27, -6, 5], ['frangipani', -26, 20, 4.8], ['frangipani', -27, -30, 4.6], ['frangipani', 16, 4, 4.6], ['frangipani', 17, -8, 5],
    ['shrub', -30, 2, 1.6], ['shrub', -30, 14, 1.5], ['shrub', -30, 26, 1.5], ['shrub', -30, -12, 1.6],
    ['rain', -40, 40, 10], ['mango', -40, 14, 7.5], ['mango', -40, -12, 7.5], ['rain', -39.5, -32, 10], ['angsana', -52, -44, 9], ['rain', 21, -34, 11], ['tamarind', 24, -14, 9],
    ['angsana', 18, 12, 8], ['bamboo', 31, -60, 9], ['rain', -18, -70, 11], ['tamarind', -20, -92, 10], ['flame', 20, -101, 8], ['mango', -60, -88, 8], ['rain', -72, -92, 12], ['bamboo', -90, -92, 10],
    ['rain', -88, -78, 12], ['angsana', -50, 38, 8], ['coconut', -24, 66, 9],
  ]; // prettier-ignore
  for (const [k, x, z, h] of TREES) P.tree(k, x, z, h);
  const court = (x, z) => (abs(x) < 9.5 && z > -34 && z < 17) || (abs(x) < 14 && z > 11 && z < 17) || hypot(x + 54.7, z + 5.5) < 9.6 || (x > -74 && x < -59 && z > 16 && z < 43); // prettier-ignore
  lawn(P, { ponds: [POND, CANAL, MOAT], ways: WAYS, trees: TREES.filter((t) => t[0] !== 'shrub').map(([, x, z, h]) => [x, z, h]), free: court });
  const posts = [66, 50, 34, 18, 2, -14, -32, -48].flatMap((z) => [[-29.9, 0, z], [-42, 0, z - 6]]); // prettier-ignore
  posts.push([5, 0, 62], [-5, 0, 64], [-13, 0, -62], [12, 0, -58], [-12, 0, -98], [14, 0, -98]); // prettier-ignore
  P.copies('lamp posts', { near: 60, far: 420, solid: true }, (g) => lampPost(g, 3, { colour: 0xe8e8e4 }), posts);
  for (const [x, , z] of posts) P.lamp(x, 3, z, 0.4, 0xffe2b8);
  for (const [x, y, z] of [[0, 5.4, 6], [0, 5, -4], [0, 4, 12.5]]) P.lamp(x, y, z, 0.45, 0xffc890, { spark: false }); // prettier-ignore
  for (const [x, z] of [[-55, 27], [-50, -27], [-54.7, -5.5]]) P.lamp(x, 3.6, z, 0.6, 0xffb860, { spark: false }); // prettier-ignore
  P.copies('benches', { near: 200, far: 200, solid: true }, (g) => bench(g, 1.7, 'wash', 0xf4f2ec), [46, 40, 33, 27, 21, 8, -10, -24].map((z) => [-36.6, 0, z, 90])); // prettier-ignore
  P.seat([[-36.5, 0.46, 39.6, 90], [-36.5, 0.46, 40.4, 90], [-36.5, 0.46, 20.6, 90], [-36.5, 0.46, -10.3, 90]]); // prettier-ignore
  P.crowd(0, 61, 9, 3.4, { turn: 180 });
  P.crowd(-17, 66.4, 7, 2.4, { turn: 150 }); // where everybody takes the picture: over the water
  P.crowd(-52, 20, 5, 3);
  P.crowd(-48, -6, 5, 2.6);
  P.crowd(-31, -20, 4, 2);
  P.crowd(-30.4, 56.6, 3, 1.2, { turn: 120 });
  P.crowd(-14, 0.9, 3, 1.3);
  P.crowd(-15, -22.8, 2, 1);
  P.walk([[0, 0.07, 60], ...[43, 38, 33, 28, 23, 18, 13].map((z) => [0, deck(z), z])], { width: 2.2, perMetre: 0.22 }); // prettier-ignore
  P.walk([[-33, 74], [-33.2, 20], [-33.5, -40], [-34.4, -100]], { width: 4, perMetre: 0.1 }); // prettier-ignore
  P.walk([[0, 64], [-9, 65.8], [-17, 65], [-28, 55], [-44, 55], [-46, 28], [-46.4, 2]], { width: 2.4, perMetre: 0.16 }); // prettier-ignore
  P.walk([[-33.2, 24], [-33.4, 1.2], [-9.6, 0.6], [-9.6, -20], [-15.1, -22.6], [-33.4, -21.1]], { width: 2, perMetre: 0.13 }); // prettier-ignore
  P.sound('bell', 0, 5, -20, { r: 60, every: 40 });
  P.sound('water', -16, 0, 44, { r: 25 });
  P.point({ id: 'bridge', name: 'The bridge', local: 'สะพาน', x: 0, z: 46, r: 4, kind: 'view', about: 'It leads out of the round of birth and death, past longing and pain, up to the house of the Buddha.' }); // prettier-ignore
  P.point({ id: 'pond', name: 'Over the water', local: 'มุมถ่ายภาพริมสระ', x: -17, z: 66, r: 4, kind: 'view', about: 'The picture everybody knows. Bits of mirror are set in the white plaster, so the hall glitters as one walks by.' }); // prettier-ignore
  P.point({ id: 'hall', name: 'The white hall', local: 'พระอุโบสถ', x: 0, z: 9.5, y: FLOOR, r: 4, kind: 'shrine', about: 'Three steps lead in. Shoes off, and no photographs inside.' }); // prettier-ignore
  P.point({ id: 'golden', name: 'The golden building', local: 'อาคารสีทอง', x: -59, z: 28, r: 5, kind: 'view', about: 'White stands for the mind, gold for the body and what people run after. Behind the gold are washrooms.' }); // prettier-ignore
  P.point({ id: 'wishes', name: 'The way of wishes', local: 'ใบโพธิ์อธิษฐาน', x: -36, z: -66, r: 5, kind: 'view', about: 'Leaves of the bodhi tree cut from tin, each with a name and a wish, hang here by the thousand.' }); // prettier-ignore
}
