// The shadow theatre of Phatthalung: a hut on posts with a white cloth for its front, mats on the grass, a few carts at the edge; by day the carver's
// table under the rain tree and fresh hides on a line. What happens on the cloth follows from the clock everybody shares.
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { arm, clown, giant, hermit, jaw, kit, rider, roof, tree } from './puppets.js';
import { keepers } from '../market/keepers.js';
import { CLOTH, LOOP, SHOW, speaks, told } from './play.js';
export { place } from './place.js';
const { sin, cos, PI, min, max, floor } = Math;
const { z: Z, foot: FOOT, wide: WIDE, high: HIGH } = CLOTH, // the cloth, its lower edge and its size
  FLOOR = 1.75,
  W = 5.6, // the hut, and how deep
  D = 4.2;
const DAY = [8.5, 17.5];
const between = (h, [a, b]) => h >= a && h < b;
const ease = (t) => { const x = min(1, max(0, t)); return x * x * (3 - 2 * x); }; // prettier-ignore
/** up from behind the lower edge at a, down again at b, seconds of the loop */
const up = (t, a, b) => ease((t - a) / 1.6) * (1 - ease((t - b + 1.6) / 1.6));
// mats before the stage: [x, z], people on them [x, z, turn]
const MATS = [[-4.3, -4.6], [-1.5, -4.7], [1.5, -4.6], [4.3, -4.7], [-3, -1.9], [3.1, -2]], // prettier-ignore
  COLOURS = [0xb8323a, 0x2f7a5a, 0x2a5a9a, 0xc8862a, 0x7a3a7a, 0xb8323a],
  ON = MATS.flatMap(([x, z], m) => [[-0.75, -0.4], [0.05, -0.5], [0.8, -0.35], [-0.4, 0.5], [0.5, 0.55]].map(([a, b], i) => [x + a, z + b, (Math.atan2(-x - a, Z - z - b) * 180) / PI + 6 * sin(m * 5 + i * 3), m * 5 + i])).filter(([, , , n]) => (n * 7) % 11 !== 3); // prettier-ignore
const CHAIRS = [-5.4, -4.6, -3.8, -2.2, 2.6, 3.4, 4.6, 5.4].flatMap((x, i) => [[x, 0.8 + 0.12 * sin(i * 3)], ...(i % 3 ? [[x + 0.2, 2.2 + 0.1 * cos(i * 2)]] : [])]); // prettier-ignore
const TABLE = [11.2, -5.4]; // of the carver

function hut(g) {
  // posts, joists, boards
  g.ink('teak', 0x6a4c34, { age: 0.7 });
  for (const x of [-W / 2, 0, W / 2]) for (const z of [Z, Z - D / 2, Z - D]) if (x || z !== Z - D / 2) g.tube([[x, 0, z, 0.075], [x, z === Z && x ? 5.05 : z === Z ? FLOOR : 4.35 - (z < Z - D / 2 - 0.1 ? 0.4 : 0), z, 0.06]], 8); // prettier-ignore
  for (const z of [Z, Z - D / 2, Z - D]) g.box(0, FLOOR - 0.16, z, W + 0.3, 0.12, 0.1);
  g.ink('teak', 0x8a6a48, { age: 0.6 });
  for (let i = 0; i < (g.fine ? 14 : 1); i++) { const n = g.fine ? 14 : 1, d = D / n; g.box(0, FLOOR - 0.04, Z - d * (i + 0.5), W, 0.04, d - (g.fine ? 0.014 : 0)); } // prettier-ignore
  // walls of woven bamboo on three sides, the back half open for the ladder and the breeze
  g.ink('bamboo', 0xb09a62, { age: 0.5 });
  for (const s of [-1, 1]) g.box((s * W) / 2, FLOOR, Z - D / 2, 0.03, 1.9, D);
  g.box(-W / 4 - 0.35, FLOOR, Z - D, W / 2 - 0.7, 1.7, 0.03);
  // a lean-to of palm leaf, high in front
  g.ink('thatch', undefined, { age: 0.5 });
  const a = [Z + 0.75, 5.25], b = [Z - D - 0.6, 3.75], w = W / 2 + 0.55; // prettier-ignore
  g.quad([-w, a[1], a[0]], [w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]]);
  g.quad([-w, a[1] - 0.1, a[0]], [-w, b[1] - 0.1, b[0]], [w, b[1] - 0.1, b[0]], [w, a[1] - 0.1, a[0]]);
  if (g.fine) for (let i = 0; i < 44; i++) g.tri([-w + (i * 2 * w) / 44, a[1], a[0]], [-w + ((i + 0.5) * 2 * w) / 44, a[1] - 0.34 - 0.08 * sin(i * 7), a[0] + 0.02], [-w + ((i + 1) * 2 * w) / 44, a[1], a[0]]); // prettier-ignore
  // the front: a red cloth below and at the sides, a border, the name
  g.ink('cloth', 0x4a1016);
  const n = g.fine ? 26 : 6;
  for (let i = 0; i < n; i++) { const x = -W / 2 + (i * W) / n, q = W / n, d = (k) => Z + 0.13 + 0.03 * (k % 2); g.quad([x, 0.03, d(i)], [x + q, 0.03, d(i + 1)], [x + q, FOOT - 0.1, d(i + 1)], [x, FOOT - 0.1, d(i)]); } // prettier-ignore
  for (const s of [-1, 1]) g.box(s * (WIDE / 4 + W / 4), FOOT - 0.1, Z + 0.1, (W - WIDE) / 2, HIGH + 0.7, 0.03);
  const y = FOOT + HIGH;
  g.ink('cloth', 0x1f3f7a).box(0, FOOT - 0.12, Z + 0.13, WIDE + 0.24, 0.14, 0.03).box(0, y - 0.02, Z + 0.13, WIDE + 0.24, 0.14, 0.03); // prettier-ignore
  for (const s of [-1, 1]) g.box(s * (WIDE / 2 + 0.05), FOOT, Z + 0.13, 0.14, HIGH, 0.03);
  g.ink('cloth', 0xe8b84a);
  if (g.fine) for (let i = 0; i < 22; i++) { const x = (-0.5 + (i + 0.5) / 22) * WIDE; for (const [v, k] of [[y + 0.01, 1], [FOOT + 0.01, -1]]) g.tri([x - 0.08, v, Z + 0.165], [x + 0.08 * k, v + (k < 0 ? -0.09 : 0), Z + 0.165], [x + (k < 0 ? 0.08 : 0), v + (k < 0 ? 0 : 0.09), Z + 0.165]); } // prettier-ignore
}

export function build(P) {
  P.part('hut', { near: 130, close: 24 }, hut);
  P.part('name', { near: 60, far: 160, solid: false }, (g) => {
    g.at(0, FOOT + HIGH + 0.13, Z + 0.14, 0, 1, (g) => P.sign(g, ['หนังตะลุง คณะเงาจันทร์', 'SHADOWS OF THE MOON · NANG TALUNG'], WIDE + 0.2, 0.5, { back: 0x7a1822, ink: 0xffd88a, night: true })); // prettier-ignore
  });
  P.part('ladder', { near: 50 }, (g) => {
    g.ink('bamboo', 0x9a8450, { age: 0.5 });
    for (const s of [-1, 1]) g.tube([[1.4 + s * 0.3, 0, Z - D - 1.1, 0.035], [1.4 + s * 0.3, FLOOR + 0.5, Z - D - 0.02, 0.03]], 6); // prettier-ignore
    for (let i = 1; i < 6; i++) g.box(1.4, i * 0.3 - 0.02, Z - D - 1.1 + i * 0.145 * 1.02, 0.66, 0.04, 0.09);
  });
  // behind the cloth: the lamp, the banana stem the puppets are stuck in, drums, gongs, the puppets still to come
  P.part('behind', { near: 40, far: 90, solid: false }, (g) => {
    g.ink('leaf', 0x8a9a5a).tube(
      [
        [-2.2, FLOOR + 0.12, Z - 0.35, 0.11],
        [2.2, FLOOR + 0.12, Z - 0.35, 0.1],
      ],
      10,
    );
    g.ink('iron', 0x2a2a2a).tube([[0, 4.3, Z - 0.6, 0.008], [0, FOOT + 1.45, Z - 0.6, 0.008]], 4).at(0, FOOT + 1.35, Z - 0.6, 0, 1, (g) => g.round([[0.14, 0.1], [0.05, 0.14], [0, 0.15]], 12)); // prettier-ignore
    g.ink('lamp', 0xffe2a0).ball(0, FOOT + 1.36, Z - 0.6, 0.05, 0.07, 0.05, 10);
    for (const [x, z, r] of [[-1.9, Z - 1.8, 0.16], [-1.45, Z - 1.95, 0.14]]) g.ink('lacquer', 0x5a2418).at(x, FLOOR, z, 0, 1, (g) => g.round([[r * 0.8, 0], [r * 1.05, 0.2], [r * 0.7, 0.38], [r * 0.85, 0.5]], 14).ink('plain', 0xe0d2b0).round([[r * 0.85, 0.5], [0, 0.505]], 14)); // prettier-ignore
    for (const x of [1.7, 2.1]) g.ink('bronze', 0xa8823a).at(x, FLOOR + 0.16, Z - 1.9, 0, 1, (g) => g.round([[0.17, 0], [0.17, 0.08], [0.06, 0.1], [0, 0.14]], 14)); // prettier-ignore
    [hermit, giant, clown, tree, rider].forEach((f, i) => g.at(-W / 2 + 0.05, FLOOR + 0.75, Z - 0.9 - i * 0.62, 90, 0.72, (g) => f(g, false))); // prettier-ignore
  });
  // ---- the cloth and what moves on it ----
  let hour = 12;
  // what a story asks for, 0..1 each and moving over from one to the next: how far up the rider, the roof, the clerk are, and where the rider is
  const tale = { act: null, since: 0, rider: 0, roof: 0, clerk: 0, x: -1.5, y: 0.4, r: 0 };
  P.tick((dt, eye, t, h) => {
    hour = h;
    if (told.act !== tale.act) {
      if (!tale.act) Object.assign(tale, { rider: 0, roof: 0, clerk: 0, x: -1.5, y: 0.4 });
      Object.assign(tale, { act: told.act, since: t });
    }
    const { act } = tale, u = t - tale.since, down = act !== 'pilot' && act !== 'blur'; // prettier-ignore
    if (!act) return;
    const to = { rider: 1, roof: down ? 1 : 0, clerk: act === 'counter' || act === 'low' ? 1 : 0, x: act === 'pilot' ? -1.1 + 1.5 * (1 - Math.exp(-u / 4)) : 0.45, y: down ? 0.42 : 0.4 + 0.06 * sin(t * 2.2), r: down ? -0.04 : act === 'blur' ? -0.1 + 0.12 * sin(t * 1.9) : 0.05 * sin(t * 1.6) }; // prettier-ignore
    if (act === 'land' && u < 2.2) to.y = 0.5; // once round the roof
    for (const k in to) tale[k] += (to[k] - tale[k]) * (1 - Math.exp(-dt * (k === 'x' || k === 'y' ? 1.8 : 3.2)));
  });
  const live = () => (told.act ? told.act !== 'dark' : between(hour, SHOW)),
    thick = () => told.act === 'blur' || told.act === 'fog'; // the lamp behind mist
  P.part('cloth', { near: 200, solid: false }, (g) => g.ink('cloth', 0xe6dfcc).quad([-WIDE / 2, FOOT, Z + 0.02], [WIDE / 2, FOOT, Z + 0.02], [WIDE / 2, FOOT + HIGH, Z + 0.02], [-WIDE / 2, FOOT + HIGH, Z + 0.02])); // prettier-ignore
  P.moves('light', { at: [0, FOOT, Z + 0.03], far: 420 }, (g) => {
    // brighter round the lamp, as a flame behind cotton is
    const N = 64, M = 28, c = (x, y) => { const d = Math.hypot(x * 1.15, (y - 0.62) * 1.0), k = 0.2 + 0.8 * Math.exp(-d * d * 3.4); return [255 * k, 205 * k * (0.86 + 0.14 * k), 128 * k * (0.7 + 0.3 * k)].reduce((s, v) => s * 256 + floor(v), 0); }; // prettier-ignore
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) g.ink('lamp', c(((i + 0.5) / N) * 2 - 1, (j + 0.5) / M), { p: 0.2 }).quad([(i / N - 0.5) * WIDE, (j / M) * HIGH, 0], [((i + 1) / N - 0.5) * WIDE, (j / M) * HIGH, 0], [((i + 1) / N - 0.5) * WIDE, ((j + 1) / M) * HIGH, 0], [(i / N - 0.5) * WIDE, ((j + 1) / M) * HIGH, 0]); // prettier-ignore
  }, (o) => o.scale.setScalar(live() && !thick() ? 1 : 1e-4)); // prettier-ignore
  // the same behind mist: grey, in banks
  P.moves('mist', { at: [0, FOOT, Z + 0.03], far: 60 }, (g) => {
    const N = 72, M = 32, c = (x, y) => { const k = (0.36 + 0.055 * sin(y * 8 + 1.3 * sin(x * 3.1) + x) + 0.04 * sin(x * 4 - y * 3)) * (0.5 + 0.5 * Math.exp(-x * x * 1.6)); return [228 * k, 196 * k, 154 * k].reduce((s, v) => s * 256 + floor(v), 0); }; // prettier-ignore
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) g.ink('lamp', c(((i + 0.5) / N) * 2 - 1, (j + 0.5) / M), { p: 0.2 }).quad([(i / N - 0.5) * WIDE, (j / M) * HIGH, 0], [((i + 1) / N - 0.5) * WIDE, (j / M) * HIGH, 0], [((i + 1) / N - 0.5) * WIDE, ((j + 1) / M) * HIGH, 0], [(i / N - 0.5) * WIDE, ((j + 1) / M) * HIGH, 0]); // prettier-ignore
  }, (o) => o.scale.setScalar(live() && thick() ? 1 : 1e-4)); // prettier-ignore
  // and the lamp put out
  P.moves('no light', { at: [0, FOOT, Z + 0.03], far: 60 }, (g) => g.ink('lamp', 0x2a2622, { p: 0.1 }).quad([-WIDE / 2, 0, 0], [WIDE / 2, 0, 0], [WIDE / 2, HIGH, 0], [-WIDE / 2, HIGH, 0]), (o) => o.scale.setScalar(told.act === 'dark' ? 1 : 1e-4)); // prettier-ignore
  // story: what it does in a story instead, or nothing
  const act = (name, model, move, d = 0.045, story = null) => P.moves(name, { at: [0, FOOT, Z + d], far: 90 }, model, (o, t) => { // prettier-ignore
    const s = !live() ? 0 : !told.act ? move(o, t % LOOP) : story ? story(o, t) : 0; // move() says how far it is up, 0..1
    o.scale.setScalar(s > 0.002 ? (BIG[name] ?? TALL) : 1e-4);
    if (s <= 0.002) o.position.y = 0;
  }); // prettier-ignore
  const BIG = { tree: 1.12, giant: 1.28, roof: 1 },
    TALL = 1.55; // the figures against their drawings
  const HID = 1.85; // so far below the edge nothing is seen of it
  act('tree', (g) => tree(g, true), (o, t) => { const s = max(up(t, 0, 13), up(t, 107, 120)); (o.position.set(0.05 * sin(t * 0.9), FOOT + 0.06 - HID * (1 - s), Z + 0.045), (o.rotation.z = 0.05 * sin(t * 2.3) + 0.02 * sin(t * 7))); return s; }); // prettier-ignore
  act('hermit', (g) => hermit(g, true), (o, t) => { const s = up(t, 12, 32), x = -1.7 + ((t - 12) / 20) * 3.2; (o.position.set(x, FOOT + 0.05 + 0.03 * Math.abs(sin(t * 3.2)) - HID * (1 - s), Z + 0.05), (o.rotation.z = 0.06 * sin(t * 3.2))); return s; }); // prettier-ignore
  // two who talk: a, the one on the left, b on the right and turned round. One speaks for some seconds, then the other
  const chat = (t) => Math.abs(sin(t * 9.3)) * (0.5 + 0.5 * sin(t * 2.1)); // prettier-ignore
  [0, 1].forEach((who) => {
    const side = who ? -1 : 1, h = who ? 0.8 : 1; // prettier-ignore
    const stand = (t) => { if (told.act) return { s: tale.clerk, x: 1.78, y: FOOT + 0.05 + 0.03 * Math.abs(sin(t * 5)) - HID * (1 - tale.clerk), r: side * 0.04 * sin(t * 1.7), on: told.act === 'counter' }; const s = max(up(t, 31, 66), up(t, 92 + who, 106)), on = speaks(t) === who; return { s, x: -side * (0.95 + 0.12 * sin(t * 0.7 + who * 2)), y: FOOT + 0.05 + (on ? 0.035 * Math.abs(sin(t * 5)) : 0) - HID * (1 - s), r: side * (0.05 * sin(t * 1.7 + who) + (on ? 0.05 : -0.03)), on }; }; // prettier-ignore
    const joint = (o, q, X, Y, z, turn) => { const c = cos(q.r), n = sin(q.r); (o.position.set(q.x + (side * X * c - Y * n) * TALL, q.y + (side * X * n + Y * c) * TALL, Z + z), o.rotation.set(0, who ? PI : 0, 0)); (o.rotation.order = 'ZYX'), (o.rotation.z = q.r + side * turn); return q.s; }; // prettier-ignore
    // whoever is turned round shows the other face of the hide: drawn on both, a hair apart
    const two = (f) => (g) => (f(g), g.push().size(1, 1, -1), f(g), g.pop());
    const perform = (name, model, move, d) => act(name, two(model), move, d, who ? move : null); // the clerk of a story is the one on the right
    perform('clown ' + who, (g) => clown(g, true, who), (o, t) => joint(o, stand(t), 0, 0, 0.05, 0), 0.05); // prettier-ignore
    perform('jaw ' + who, jaw, (o, t) => { const q = stand(t); return joint(o, q, 0.07, 0.885 * h + 0.0, 0.052, q.on ? -0.55 * chat(t) : 0); }, 0.052); // prettier-ignore
    perform('arm ' + who, arm, (o, t) => { const q = stand(t); return joint(o, q, 0.05, 0.74 * h, 0.06, q.on ? 0.25 + 0.55 * sin(t * 4.1) : -1.1 + 0.08 * sin(t)); }, 0.06); // prettier-ignore
  });
  act('giant', (g) => giant(g, true), (o, t) => { const s = up(t, 66, 82), j = max(0, sin(t * 2.6)); (o.position.set(-1.5 + ((t - 66) / 16) * 2.6, FOOT + 0.05 + 0.09 * j - HID * (1 - s), Z + 0.05), (o.rotation.z = 0.1 * sin(t * 2.6))); return s; }); // prettier-ignore
  act('rider', (g) => rider(g, true), (o, t) => { const s = up(t, 80, 95), u = (t - 80) / 15; (o.position.set(-1.65 + u * 3.3, FOOT + 0.12 + 0.42 * sin(u * PI) + 0.05 * sin(t * 2.4) - (HID + 0.7) * (1 - s), Z + 0.055), (o.rotation.z = 0.14 * cos(u * PI) + 0.03 * sin(t * 3))); return s; }, 0.055, (o) => (o.position.set(tale.x, FOOT + tale.y - (HID + 0.7) * (1 - tale.rider), Z + 0.055), (o.rotation.z = tale.r), tale.rider)); // prettier-ignore
  act('roof', (g) => roof(g, true), () => 0, 0.045, (o) => (o.position.set(0.5, FOOT - 1.4 * (1 - tale.roof), Z + 0.045), tale.roof)); // prettier-ignore
  P.lamp(0, FOOT + 0.2, Z + 3.4, 0.42, 0xffc680, { spark: false });

  // ---- the audience ----
  P.copies('mats', { near: 60, far: 160, solid: 'floor' }, (g) => {
    g.ink('carpet', COPY).box(0, 0.005, 0, 2.5, 0.014, 1.9);
  }, MATS.map(([x, z], i) => [x, 0, z, 3 * sin(i * 4), 1, COLOURS[i]])); // prettier-ignore
  P.copies('chairs', { near: 45, far: 150, solid: true }, (g) => {
    g.ink('plain', COPY).box(0, 0.42, 0, 0.42, 0.04, 0.42, { under: true });
    g.push().move(0, 0.44, -0.2).tilt(-9).box(0, 0, 0, 0.4, 0.42, 0.03).pop(); // prettier-ignore
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.18, 0, b * 0.18, 0.035, 0.42, 0.035);
  }, CHAIRS.map(([x, z], i) => [x, 0, z, 180 - x * 2, 1, i % 4 ? 0xb8302a : 0x2f62a8])); // prettier-ignore
  P.seat(CHAIRS.filter((_, i) => i % 5 !== 3).map(([x, z]) => [x, 0.46, z, 180 - x * 2]), { hours: SHOW, snap: { share: 0.15, hours: SHOW } }); // prettier-ignore
  P.crowd(-7.6, 3.4, 4, 1.3, { hours: SHOW, turn: 155 });
  P.crowd(9.4, 6.2, 5, 1.6, { hours: [18, 23] });
  P.walk([[-7, 14], [-6.6, 9], [-6.9, 5]], { width: 1.6, perMetre: 0.12, hours: [18, 23] }); // prettier-ignore

  // ---- carts at the road ----
  const CARTS = [[-10.6, 7.6, 66, 'food', 0xd84a3a], [-12.2, 3.6, 80, 'fruit', 0x2f8a5a], [11.8, 8.4, -62, 'food', 0xf0b828], [13.4, 4.2, -80, 'sweets', 0x2f62a8]]; // prettier-ignore
  CARTS.forEach(([x, z, a, goods, colour], i) => {
    P.part('cart ' + i, { near: 70, far: 220 }, (g) => g.at(x, 0, z, a, 1, (g) => stall(g, 2.1, { goods: goods === 'sweets' ? 'fruit' : goods, cover: 'parasol', colour, seed: i * 5 + 2 }))); // prettier-ignore
    P.lamp(x, 2.0, z, 0.34, 0xffe2b0, { spark: false });
  });
  keepers(P, CARTS.map(([x, z, a]) => [x, z, a, 0]), [16.5, 23], 840); // prettier-ignore
  P.smoke([[-10.4, 1.05, 7.5, 0.6, 1], [11.6, 1.05, 8.3, 0.5, 0]]); // prettier-ignore
  // bulbs from the hut to the trees
  const POLES = [[-W / 2 - 0.2, Z + 0.4, 4.7], [-9.2, -2, 3.7], [-9, 9.6, 3.7], [W / 2 + 0.2, Z + 0.4, 4.7], [9.2, -2, 3.7], [9, 9.6, 3.7]], // prettier-ignore
    ROPES = [[0, 1], [1, 2], [3, 4], [4, 5]], // prettier-ignore
    sag = (A, B, u) => [A[0] + (B[0] - A[0]) * u, A[2] + (B[2] - A[2]) * u - 2.4 * u * (1 - u), A[1] + (B[1] - A[1]) * u];
  P.copies('bulbs', { near: 40, far: 400 }, (g) => g.ink('lamp', COPY).ball(0, -0.07, 0, 0.05, 0.07, 0.05, g.fine ? 8 : 4), ROPES.flatMap(([a, b], l) => Array.from({ length: 13 }, (_, i) => [...sag(POLES[a], POLES[b], (i + 0.5) / 13), 0, 1, [0xffd48a, 0xffc060, 0xff7a4a][(i + l) % 3]]))); // prettier-ignore
  P.part('ropes', { near: 60, far: 150, solid: false }, (g) => {
    g.ink('plain', 0x181818);
    for (const [a, b] of ROPES)
      g.tube(
        Array.from({ length: 13 }, (_, i) => [...sag(POLES[a], POLES[b], i / 12), 0.007]),
        3,
      );
    g.ink('bamboo', 0xa08a50, { age: 0.4 });
    for (const i of [1, 2, 4, 5])
      g.tube(
        [
          [POLES[i][0], 0, POLES[i][1], 0.045],
          [POLES[i][0], POLES[i][2] + 0.15, POLES[i][1], 0.03],
        ],
        7,
      );
  });
  for (const i of [1, 2, 4, 5]) P.lamp(POLES[i][0] * 0.93, 3.1, POLES[i][1], 0.3, 0xffc27a, { spark: false });

  // ---- by day: the carver ----
  P.part('table', { near: 60, close: 14, far: 160 }, (g) => {
    const [X, V] = TABLE;
    g.at(X, 0, V, -70, 1, (g) => {
      g.ink('teak', 0x7a5636, { age: 0.6 }).box(0, 0.68, 0, 1.9, 0.05, 0.85);
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.85, 0, b * 0.34, 0.07, 0.68, 0.07);
      g.ink('teak', 0x8a6a48, { age: 0.5 }).box(0, 0.4, -0.85, 1.5, 0.05, 0.34);
      for (const a of [-1, 1]) g.box(a * 0.65, 0, -0.85, 0.06, 0.4, 0.3);
      if (!g.fine) return;
      g.push().move(-0.35, 0.742, 0.32).tilt(-90).size(0.62);
      giant(g, false);
      g.pop();
      for (let i = 0; i < 9; i++)
        g.ink('steel', 0x9a9a98).tube(
          [
            [0.42 + i * 0.045, 0.745, 0.05, 0.007],
            [0.44 + i * 0.045, 0.745, 0.22 + 0.02 * (i % 3), 0.004],
          ],
          5,
        ); // the punches
      g.ink('teak', 0x5a3a22).tube([[0.5, 0.76, -0.24, 0.03], [0.62, 0.76, -0.2, 0.03]], 8).tube([[0.62, 0.76, -0.2, 0.012], [0.82, 0.76, -0.12, 0.012]], 6); // prettier-ignore
      [0xc8281e, 0x1f7a3a, 0xe0a020, 0x2a4a9a].forEach((c, i) => g.ink('glaze', 0xe8e4d8).at(-0.8 + i * 0.13, 0.73, -0.28, 0, 1, (g) => g.round([[0.035, 0], [0.045, 0.05], [0.038, 0.05], [0.034, 0.012]], 10).ink('plain', c).round([[0.036, 0.035], [0, 0.036]], 10))); // prettier-ignore
    });
  });
  // finished figures on a line between two poles, a hide stretched to dry in a frame
  P.part('line', { near: 60, close: 20, far: 160 }, (g) => {
    g.ink('bamboo', 0xa89050, { age: 0.4 });
    for (const z of [-9.6, -2.2])
      g.tube(
        [
          [14.6, 0, z, 0.04],
          [14.6, 2.35, z, 0.032],
        ],
        7,
      );
    g.tube(
      [
        [14.6, 2.25, -9.7, 0.024],
        [14.6, 2.25, -2.1, 0.022],
      ],
      6,
    );
    [rider, hermit, tree, clown, giant].forEach((f, i) => {
      g.ink('plain', 0x2a2018).box(14.6, 2.05, -8.7 + i * 1.36, 0.008, 0.22, 0.008);
      g.at(14.57, i === 2 ? 0.55 : 0.9, -8.7 + i * 1.36, -90, i === 2 ? 0.95 : 1, (g) => (f(g, false), g.push().size(1, 1, -1), f(g, false), g.pop())); // prettier-ignore
    });
    g.ink('bamboo', 0xa89050, { age: 0.4 });
    const F = (x, y) => [8.9 + x, y, -9.3 - y * 0.16];
    for (const [a, b] of [[F(-0.85, 0), F(-0.85, 2.1)], [F(0.85, 0), F(0.85, 2.1)], [F(-1, 0.35), F(1, 0.35)], [F(-1, 2), F(1, 2)]]) g.tube([[...a, 0.035], [...b, 0.03]], 7); // prettier-ignore
    const k = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI, r = 0.62 + 0.09 * cos(a * 4) + 0.04 * sin(a * 7); return F(r * sin(a), 1.18 + r * 1.05 * cos(a)); }); // prettier-ignore
    g.ink('cloth', 0xb08a5a);
    for (let i = 0; i < 24; i++) (g.tri(F(0, 1.18), k[(i + 1) % 24], k[i]), g.tri(F(0, 1.18), k[i], k[(i + 1) % 24])); // prettier-ignore
    g.ink('plain', 0xd8c8a0);
    for (let i = 0; i < 24; i += 2) { const a = (i / 24) * 2 * PI, e = F(max(-0.85, min(0.85, 1.3 * sin(a))), max(0.35, min(2, 1.18 + 1.3 * cos(a)))); g.tube([[...k[i], 0.005], [...e, 0.005]], 3); } // prettier-ignore
  });
  P.tree('rain2', 12.6, -11.6, 11, { lamp: 0 });
  P.tree('mango', -12.4, -8.4, 7, { lamp: 0 });
  // a row behind it, before the long blocks of the college
  P.tree('rain', -8.4, -17.4, 12, { lamp: 0 });
  P.tree('angsana', 4.6, -18.2, 11, { lamp: 0 });
  P.tree('mango', -16.6, -13.5, 8, { lamp: 0 });
  P.crowd(9, -4.4, 2, 0.5, { hours: DAY, turn: 100 });
  P.here((P) => {
    import('../market/folk.js').then(({ sit, guest, seller }) => P.tick((dt, eye, t, h) => { // prettier-ignore
      if (Math.hypot(eye.x, eye.z) > 110) return;
      if (between(h, [SHOW[0] - 0.4, SHOW[1]])) {
        const full = ease((h - SHOW[0] + 0.4) / 0.7) * ON.length; // they come one after the other
        for (const [x, z, a, n] of ON) if ((n * 13) % ON.length < full) sit(P, x, 0.02, z, a, n + 700, guest(n + 700), 3); // prettier-ignore
        // the company behind the cloth
        for (const [x, z, a, n] of [[-1.6, Z - 2.5, 20, 1], [1.9, Z - 2.5, -20, 2], [0.4, Z - 3, 0, 3]]) sit(P, x, FLOOR, z, a, n + 760, guest(n + 760), 3); // prettier-ignore
      } else if (between(h, DAY)) {
        const a = (-70 * PI) / 180;
        sit(P, TABLE[0] - 0.85 * sin(a), 0.46, TABLE[1] - 0.85 * cos(a), -70, 770, seller(770, false), 7);
      }
    })).catch((e) => console.warn('nang talung', e)); // prettier-ignore
  });
  P.sound('shadow play', 0, FOOT + 0.8, Z - 0.8, { r: 60 }); // what they play and say: js/sound/shadow.js
  P.sound('crickets', 0, 0.5, -15, { r: 45, gain: 0.6 });
  P.point({ id: 'nang-talung-cloth', name: 'The cloth', local: 'จอหนัง', x: 0, z: Z + 3.2, r: 3.5, about: 'One person moves every figure and speaks every voice, often until two in the morning. The clowns talk about whoever is in the audience.' }); // prettier-ignore
  P.point({ id: 'nang-talung-carver', name: 'The carver', local: 'ช่างแกะหนัง', x: TABLE[0] - 1.6, z: TABLE[1], r: 2.2, about: 'Hide of cattle, scraped until light comes through, then cut with dozens of small punches and stained on both sides.' }); // prettier-ignore
}
