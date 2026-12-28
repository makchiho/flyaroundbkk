// The river round the old capital: wooden houses on stilts with their lamps, rafts, moored rice barges, kitchens afloat, landings and lift nets. Six places share this
// (js/th/river-*), for each needs the fine land round its own middle. Where things stand: banks-data.js. 0 is the water of the river.
import { BANKS, KINDS } from './banks-data.js';
import { stilt } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { boat } from '../kit/town.js';
import { dice } from '../kit/ruins.js';
import { pot } from '../kit/parts.js';
import { hanging } from '../market/stalls.js';
import { DECK, DEEP, SHEETS, dipnet, float, green, ladder, raft, skiff } from '../sakae-krang/raft.js';
import { LONG } from '../sakae-krang/lay.js';
const { sin, cos, max, min, floor, hypot, PI } = Math;
const DEG = 180 / PI, WARM = 0xffb566, WOODS = [0x7a4a2a, 0x8a6a48, 0x6e5038, 0x94785a, 0x7c6a58, 0x5e4632]; // prettier-ignore
/** a bulb and its hood, hung at y */
const bulb = (g, x, y, z, r = 0.07) => g.ink('lamp', 0xffd9a0).ball(x, y, z, r, r, r, g.fine ? 8 : 4);
/** a string of bulbs from a to b that sags */
function string(g, a, b, n, sag = 0.35) {
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  if (g.fine) g.ink('plain', 0x1c1c1c).tube(Array.from({ length: 7 }, (_, i) => [...at(i / 6), 0.008]), 3, { caps: false }); // prettier-ignore
  for (let i = 0; i < n; i++) ((p) => bulb(g, p[0], p[1] - 0.06, p[2], 0.05))(at((i + 0.5) / n));
}
/** light in the rooms: what one sees through the windows of a house w x l whose middle is at z */
function rooms(g, w, l, z, y = 0.5, h = 1.6) {
  g.push().solid(false).ink('lamp', 0x7c5030, { p: 0.3 });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.28), a = z - l / 2 + 0.3, b = z + l / 2 - 0.3; // prettier-ignore
    g.quad(...(s > 0 ? [[x, y, b], [x, y, a], [x, y + h, a], [x, y + h, b]] : [[x, y, a], [x, y, b], [x, y + h, b], [x, y + h, a]])); // prettier-ignore
  }
  const f = z + l / 2 - 0.3;
  g.quad([-w / 2 + 0.3, y - 0.4, f], [w / 2 - 0.3, y - 0.4, f], [w / 2 - 0.3, y + h, f], [-w / 2 + 0.3, y + h, f]).pop();
}
const STILTS = 5.6; // how far the posts go down from the floor: through the water into the bed of the river
/** a house on stilts, 0 on its floor at the line of the shore; +z looks out over the water. k: which of the four */
export function home(g, k) {
  const out = 2.2, one = (x, w, l, v, o) => g.at(x, -STILTS - 0.16, out - (l + v) / 2, 0, 1, (g) => stilt(g, { w, l, h: STILTS, veranda: v, stairs: false, colour: COPY, ...o })); // prettier-ignore
  const front = out - 0.15;
  if (k === 0) {
    one(0, 6, 5, 3, { style: 'central', wallH: 2.5, seed: 1, age: 0.45, roofColour: 0x8a4a36 });
    rooms(g, 6, 5, out - 5.5);
  } else if (k === 1) {
    // twin gables, the second a kitchen
    one(-1.75, 3.7, 5.2, 2.6, { style: 'central', wallH: 2.3, seed: 2, age: 0.6, roofColour: 0x6e5a4e });
    one(2.05, 3.4, 4.4, 2.6, { style: 'central', wallH: 2.1, seed: 5, age: 0.7, roofMat: 'iron', roofColour: 0x868a88 });
    g.push().move(-1.75, 0, 0), rooms(g, 3.7, 5.2, out - 5.2), g.pop();
    g.push().move(2.05, 0, 0), rooms(g, 3.4, 4.4, out - 4.8, 0.5, 1.4), g.pop();
  } else if (k === 2) {
    one(0, 6.8, 5.6, 2.2, { style: 'plain', wallH: 2.6, seed: 3, age: 0.7, roofMat: 'iron', roofColour: 0x7c625a });
    rooms(g, 6.8, 5.6, out - 5);
  } else {
    one(-0.5, 5.2, 4.6, 3.6, { style: 'plain', wallH: 2.4, seed: 7, age: 0.8, roofMat: 'iron', roofColour: 0x94979a });
    rooms(g.push().move(-0.5, 0, 0), 5.2, 4.6, out - 5.9), g.pop();
  }
  // an awning over the veranda, for the evening is spent there
  const w = [6, 7.6, 6.8, 5.2][k], x0 = k === 3 ? -0.5 : 0, deep = [2.7, 2.3, 2, 3.3][k]; // prettier-ignore
  g.ink('iron', [0x868a88, 0x6c564c, 0xa2a5a2, 0x5f7280][k], { age: 0.6 }).quad([x0 - w / 2 - 0.2, 2.12, front + 0.35], [x0 + w / 2 + 0.2, 2.12, front + 0.35], [x0 + w / 2 + 0.2, 2.55, front - deep], [x0 - w / 2 - 0.2, 2.55, front - deep]); // prettier-ignore
  g.quad([x0 - w / 2 - 0.2, 2.1, front + 0.35], [x0 - w / 2 - 0.2, 2.53, front - deep], [x0 + w / 2 + 0.2, 2.53, front - deep], [x0 + w / 2 + 0.2, 2.1, front + 0.35]); // prettier-ignore
  g.push().solid(false);
  bulb(g, x0 + w * 0.12, 1.92, front - 0.7, 0.09);
  if (k === 1) string(g, [-w / 2, 2.0, front + 0.2], [w / 2, 2.0, front + 0.2], g.fine ? 12 : 6, 0.2);
  g.pop();
  // the ladder down to the boat, and the boards to the land behind
  g.ink('teak', 0x7a6248, { age: 0.8 });
  const lx = x0 - w / 2 + 0.85;
  if (g.fine) {
    for (const s of [-1, 1]) g.beam([lx + s * 0.36, 0.5, front + 0.1], [lx + s * 0.36, -4.4, front + 0.75], 0.07, 0.1);
    for (let i = 0; i < 14; i++) g.box(lx, -0.35 - i * 0.3, front + 0.21 + i * 0.04, 0.7, 0.05, 0.16, { under: true });
  } else g.beam([lx, 0, front + 0.1], [lx, -4.4, front + 0.75], 0.6, 0.06);
  g.box(x0, -0.24, -7.4, 1.5, 0.1, 3.4, { under: true });
  if (g.fine) {
    for (let i = 0; i < 4; i++) g.at(x0 - w * 0.12 + i * w * 0.17, 0, front - 0.32, i * 60, 0.62 + 0.1 * (i % 3), (g) => pot(g, 0.55, [0x3f6a30, 0x5a7a34, 0x2f5a3a][(i + k) % 3])); // prettier-ignore
    if (k > 1) g.push().solid(false).at(x0 + w / 2 - 0.35, 1.95, front - deep * 0.55, 90, 1, (g) => hanging(g, deep * 0.8, 'shirts', k)).pop(); // prettier-ignore
  }
}
/** the rafts of Uthai Thani with their lamps lit: rooms of each [x, z, along the bank, deep] */
const LIT = [[[-1.9, -0.6, 5, 3.9]], [[-3.5, -1.1, 5.4, 4], [2.6, -1.1, 5.4, 4]], [[-1.4, -0.9, 6.4, 4]], [[-0.9, -1, 4.6, 3.8]], [[-2.5, -0.6, 4.6, 4.2], [2.5, -0.6, 4.6, 4.2]], [[-0.6, -1, 11, 4]]]; // prettier-ignore
export function lodge(g, k) {
  raft(g, k);
  for (const [x, z, w, d] of LIT[k]) (rooms(g.push().move(x, DECK, 0), w, d, z), g.pop());
  g.push().solid(false);
  bulb(g, 0.4, DECK + 1.95, 2.4, 0.08);
  g.pop();
}
/** a rice barge at her moorings: she lies along the bank, 21 m long, the family lives under the barrel roof and in the cabin at the stern */
export function barge(g) {
  boat(g, 21, { kind: 'rice', colour: COPY, wood: 0x5e4430 });
  g.push().move(0, 1.05, -6.6);
  g.ink('teak', 0x7a5c40, { age: 0.6 }).box(0, 0, 0, 3.2, 1.9, 3.1);
  g.ink('iron', 0x6c564c, { age: 0.6 }).quad([-1.9, 1.9, 1.9], [1.9, 1.9, 1.9], [1.9, 2.15, -1.9], [-1.9, 2.15, -1.9]).quad([-1.9, 1.88, 1.9], [-1.9, 2.13, -1.9], [1.9, 2.13, -1.9], [1.9, 1.88, 1.9]); // prettier-ignore
  g.push().solid(false).ink('lamp', 0x7c5030, { p: 0.3 });
  for (const s of [-1, 1]) for (const z of [-0.75, 0.75]) g.quad([s * 1.62, 0.85, z + s * 0.4], [s * 1.62, 0.85, z - s * 0.4], [s * 1.62, 1.5, z - s * 0.4], [s * 1.62, 1.5, z + s * 0.4]); // prettier-ignore
  g.quad([-0.4, 0.1, 1.57], [0.4, 0.1, 1.57], [0.4, 1.7, 1.57], [-0.4, 1.7, 1.57]);
  bulb(g, 0, 1.75, 2.2, 0.09);
  g.pop().pop();
  if (!g.fine) return;
  // old tyres along her side, a line of washing, tubs
  g.ink('plain', 0x1c1b1a, { age: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.at(s * 2.62, 0.55, -5 + i * 2.6, 90, 1, (g) => g.tube(Array.from({ length: 11 }, (_, j) => [0.3 * cos((j * PI) / 5), 0.3 * sin((j * PI) / 5), 0, 0.09]), 5)); // prettier-ignore
  g.push().solid(false).at(0, 3.4, -3.2, 90, 1, (g) => hanging(g, 3, 'shirts', 5)).pop();
  for (const x of [-1, 1]) g.at(x, 0.95, 7.4, 0, 0.7, (g) => pot(g, 0.6, 0x3f6a30));
}
/** a kitchen afloat: a raft with a roof, tables under strings of bulbs */
export const TABLES = [[-6.2, 1.5], [-2.9, 1.9], [0.4, 1.5], [3.6, 1.9], [-4.6, -0.9], [-1.2, -0.9], [2.2, -0.9]]; // prettier-ignore
export function kitchen(g) {
  const w = 18, d = 8; // prettier-ignore
  float(g, w, d, { old: 0.55 });
  g.push().move(0, DECK, 0);
  g.ink('teak', 0x6e5438, { age: 0.5 });
  for (const x of [-8.4, -4.2, 0, 4.2, 8.4]) for (const z of [-3.6, 3.4]) g.box(x, 0, z, 0.15, z > 0 ? 2.5 : 2.9, 0.15, { no: 'Y' }); // prettier-ignore
  // a long roof of thatch, the kitchen at one end
  g.ink('thatch', 0x8a7650, { age: 0.5 });
  const R = (z0, y0, z1, y1) => (g.quad([-9.3, y0, z0], [9.3, y0, z0], [9.3, y1, z1], [-9.3, y1, z1]), g.quad([-9.3, y0 - 0.12, z0], [-9.3, y1 - 0.12, z1], [9.3, y1 - 0.12, z1], [9.3, y0 - 0.12, z0])); // prettier-ignore
  R(4.4, 2.3, 0, 4.3);
  g.quad([9.3, 2.5, -4.4], [-9.3, 2.5, -4.4], [-9.3, 4.3, 0], [9.3, 4.3, 0]).quad([9.3, 2.38, -4.4], [9.3, 4.18, 0], [-9.3, 4.18, 0], [-9.3, 2.38, -4.4]); // prettier-ignore
  g.ink('teak', 0x8a6a48, { age: 0.5 }).box(6.6, 0, -1.6, 4, 2.3, 3.8);
  g.push().solid(false).ink('lamp', 0x8a5c34, { p: 0.3 }).quad([5, 0.95, 0.32], [8.2, 0.95, 0.32], [8.2, 2, 0.32], [5, 2, 0.32]).pop();
  g.ink('teak', 0x9a7a54, { age: 0.4 });
  for (const [x, z] of TABLES) {
    g.box(x, 0.7, z, 1.5, 0.05, 0.8, { under: true });
    if (!g.fine) continue;
    for (const s of [-1, 1]) (g.box(x + s * 0.6, 0, z, 0.07, 0.7, 0.6), g.box(x, 0.4, z + s * 0.72, 1.4, 0.05, 0.3, { under: true }), g.box(x - 0.55, 0, z + s * 0.72, 0.06, 0.4, 0.26), g.box(x + 0.55, 0, z + s * 0.72, 0.06, 0.4, 0.26)); // prettier-ignore
  }
  if (g.fine) for (const [x, z] of TABLES) (g.push().solid(false).ink('china', 0xf0ece2).round([[0.13, 0.76], [0.15, 0.79], [0, 0.77]], 10).pop(), g.at(x, 0.75, z, 0, 1, (g) => (g.solid(false).ink('glaze', 0xe8e2d2).ball(-0.4, 0.04, 0.1, 0.11, 0.04, 0.11, 7).ball(0.35, 0.04, -0.12, 0.11, 0.04, 0.11, 7).ink('lamp', 0xffc070).ball(0, 0.1, 0, 0.04, 0.07, 0.04, 6), g.solid(true)))); // prettier-ignore
  g.push().solid(false);
  const n = g.fine ? 16 : 7;
  string(g, [-9.2, 2.25, 4.4], [0, 2.25, 4.4], n);
  string(g, [0, 2.25, 4.4], [9.2, 2.25, 4.4], n);
  if (g.fine) for (const x of [-6, -2, 2]) string(g, [x, 2.6, -3.4], [x, 2.4, 3.4], 8, 0.25);
  g.pop();
  for (let i = 0; i < 9 && g.fine; i++) g.at(-8.4 + i * 2.1, 0, 3.72, i * 50, 0.6, (g) => pot(g, 0.55, [0x3f6a30, 0x5a7a34][i % 2]));
  g.pop();
}
/** a landing: steps down into the water, two posts and a lamp; 0 is the top step */
export function landing(g) {
  g.ink('concrete', 0xa49c8c, { age: 0.7 }).box(0, -1.2, -1.6, 3, 1.2, 2.4);
  for (let i = 0; i < (g.fine ? 11 : 4); i++) {
    const s = g.fine ? 1 : 2.75;
    g.box(0, -1.4 - i * 0.3 * s, -0.2 + i * 0.34 * s, 2.6, 1.4 - 0.12, 0.36 * s);
  }
  g.ink('teak', 0x6a543e, { age: 0.7 });
  for (const s of [-1, 1]) g.box(s * 1.4, -3, -0.3, 0.16, 5.4, 0.16, { no: 'Y' });
  g.box(0, 2.35, -0.3, 3.4, 0.12, 0.14, { under: true });
  g.ink('iron', 0x6c564c, { age: 0.6 }).quad([-1.9, 2.5, 0.5], [1.9, 2.5, 0.5], [1.9, 2.75, -0.5], [-1.9, 2.75, -0.5]).quad([-1.9, 2.48, 0.5], [-1.9, 2.73, -0.5], [1.9, 2.73, -0.5], [1.9, 2.48, 0.5]); // prettier-ignore
  g.push().solid(false);
  bulb(g, 0, 2.12, -0.3, 0.1);
  g.pop();
}
export function build(P, id) {
  const { rows, own } = BANKS[id], r = dice(id.length * 31 + id.charCodeAt(0)), homes = [[], [], [], []], rafts = LONG.map(() => []), barges = [], kitchens = [], piers = [], nets = [], boats = [], leaves = [], ways = [], seats = [], sitters = []; // prettier-ignore
  const HUES = [0x8a6a48, 0x3a7a58, 0x2a708a, 0xb8402c, 0xd0c8b0], pick = (a) => a[floor(r() * a.length)]; // prettier-ignore
  let last = -1;
  rows.forEach(([kind, x, z, turn, up, half, water], i) => {
    const s = sin(turn / DEG), c = cos(turn / DEG), of = (a, b) => [x + a * c + b * s, z - a * s + b * c], what = KINDS[kind]; // prettier-ignore
    const lamp = (a, b, y, k = 0.4) => ((p) => P.lamp(p[0], y, p[1], k, WARM))(of(a, b));
    // the way ashore from something that floats, whose edge lies `edge` metres off the shore: up to where the bank is high enough
    const ashore = (a, edge) => {
      const y = water + DECK + 0.03, high = (d) => ((p) => P.ground(p[0], p[1]))(of(a, edge - d)) - y; // prettier-ignore
      let d = edge + 1;
      while (d < 11 && high(d) < 0.8) d += 0.4;
      const top = max(0.3, min(5, high(d))), [p, q] = of(a, edge - d); // prettier-ignore
      ways.push([p, y + 0.02 + top, q, turn, [1, top / 4.3, d / 8.1]]);
    };
    if (what === 'house') {
      let k = floor(r() * 4);
      if (k === last) k = (k + 1) % 4;
      last = k;
      const y = water + max(2.1, up + 0.45);
      homes[k].push([x, y, z, turn + (r() - 0.5) * 5, 1, pick(WOODS)]);
      // not every house is at home
      if (r() < 0.8) lamp(0.4, 1.4, y + 1.9);
      if (r() < 0.55) boats.push([...((p) => [p[0], water + 0.03, p[1]])(of((r() - 0.5) * 3, half < 14 ? 2.7 : 3.4)), turn + 90 + 8 * (r() - 0.5), 1, pick(HUES)]); // prettier-ignore
      if (r() < 0.4) sitters.push([...((p) => [p[0], y, p[1]])(of(1.2, 1.7)), turn, i]);
    } else if (what === 'raft') {
      let k = floor(r() * LONG.length);
      const q = of(0, 2.4 + DEEP / 2);
      rafts[k].push([q[0], water, q[1], turn + (r() - 0.5) * 4, 1, pick(SHEETS), r() * 0.2]);
      ashore((r() - 0.5) * 6, 2.4);
      lamp(0.4, 2.4 + DEEP / 2 + 2.2, water + DECK + 1.9);
      const b = of((r() - 0.5) * 6, 2.4 + DEEP + 0.8);
      boats.push([b[0], water + 0.03, b[1], turn + 90 * (r() < 0.5 ? 1 : -1), 1, pick(HUES)]);
      if (r() < 0.5) sitters.push([...((p) => [p[0], water + DECK, p[1]])(of((r() - 0.5) * 5, 2.4 + DEEP - 0.1)), turn, i]);
    } else if (what === 'barge') {
      const q = of(0, 5.6), way = r() < 0.5 ? 90 : -90, e = way > 0 ? -1 : 1; // prettier-ignore
      barges.push([q[0], water - 0.1, q[1], turn + way, 1, pick(HUES)]);
      lamp(e * 4.4, 5.6, water + 2.8);
      lamp(e * 9, 5.6, water + 2.2, 0.25);
    } else if (what === 'table') {
      const q = of(0, 6.6);
      kitchens.push([q[0], water, q[1], turn]);
      ashore(-7, 2.6);
      for (const a of [-7, -2.4, 2.4, 7]) lamp(a, 9.8, water + DECK + 2.3, 0.45);
      lamp(0, 5.6, water + DECK + 2.6, 0.5);
      for (const [a, b] of TABLES) for (const s of [-1, 1]) if (r() < 0.72) ((p) => seats.push([p[0], water + DECK + 0.45, p[1], turn + (s > 0 ? 180 : 0)]))(of(a + (r() - 0.5) * 0.5, 6.6 + b + s * 0.72)); // prettier-ignore
    } else if (what === 'pier') {
      piers.push([x, water + max(0.7, min(2.6, up)) + 0.06, z, turn]);
      lamp(0, -0.3, water + max(0.7, min(2.6, up)) + 2.1, 0.5);
    } else nets.push([...((p) => [p[0], water, p[1]])(of(0, 0.8)), turn]);
    // water hyacinth has drifted in between them
    if (r() < 0.5) ((p) => leaves.push([p[0], water, p[1], turn + 10 * (r() - 0.5), [0.7 + 0.5 * r(), 1, 0.6 + 0.4 * r()]]))(of((what === 'house' ? 4.4 : LONG[0] / 2 + 1.4) * (r() < 0.5 ? 1 : -1), 1.3)); // prettier-ignore
  });
  homes.forEach((q, k) => P.copies('home ' + k, { near: 70, close: 12, far: 1500, solid: true }, (g) => home(g, k), q));
  rafts.forEach((q, k) => q.length && P.copies('raft ' + k, { near: 55, close: 10, far: 1500, solid: true }, (g) => lodge(g, k), q));
  if (barges.length) P.copies('barges', { near: 70, close: 12, far: 1500, solid: true }, barge, barges);
  if (kitchens.length) P.copies('kitchens', { near: 80, close: 16, far: 1500, solid: true }, kitchen, kitchens);
  if (piers.length) P.copies('landings', { near: 50, close: 0, far: 700, solid: true }, landing, piers);
  if (nets.length) P.copies('lift nets', { near: 45, close: 12, far: 400 }, dipnet, nets);
  if (ways.length) P.copies('gangways', { near: 50, close: 0, far: 400, solid: true }, ladder, ways);
  P.copies('boats', { near: 40, close: 0, far: 450, rock: 90 }, skiff, boats);
  P.copies('green afloat', { near: 35, close: 8, far: 500, solid: false }, green, leaves);
  if (seats.length) P.seat(seats, { hours: [16.5, 22.5] });
  for (const q of kitchens) P.sound('river kitchen', q[0], q[1] + 1.4, q[2], { r: 45 });
  // water under the landings, and frogs in the reeds here and there where the bank lies between houses
  for (const q of piers) P.sound('water.lap', q[0], q[1] - 0.6, q[2], { r: 30 });
  leaves.forEach((q, i) => i % 9 === 4 && P.sound('frogs', q[0], q[1] + 0.2, q[2], { r: 40, gain: 0.8 }));
  if (own.length) P.here(() => typeof document !== 'undefined' && document.baseURI && import('../airport/rank.js').then((m) => m.rank(P, { cars: own.map(([x, z, turn, y]) => ({ id: 'longtail', x, z, y, turn })) })).catch((e) => console.warn('long-tail', e.message))); // prettier-ignore
  // who sits on the edge of the boards with the feet over the water, in the cool of the evening and of the morning
  let folk = null;
  if (P.look && typeof document !== 'undefined') import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('people of the river', e.message)); // prettier-ignore
  P.tick((dt, eye, t, hour) => {
    if (!folk || !((hour > 5.5 && hour < 9) || (hour > 15.5 && hour < 21))) return;
    for (const [x, y, z, turn, k] of sitters) if (hypot(x - eye.x, z - eye.z) < 110) folk.sit(P, x, y, z, turn, 900 + k, folk.guest(900 + (k % 40))); // prettier-ignore
  });
  return { kitchens };
}
