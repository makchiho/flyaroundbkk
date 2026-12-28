// Beaches: lay.js says what stands on the sand, the pile of the roadside draws it (js/th/roadside/pile.js, models/beach.js) without a draw
// call of its own. Square by square round the eye; js/mod/streets.js calls update(eye) once a frame.
import { land, cover } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { WEST, SOUTH } from '../../land/height.js';
import { old } from '../../border.js';
import { cutLand } from '../../cut.js';
import { alt, hour } from '../../engine.js';
import { kept, guests } from '../pads.js';
import { stands } from '../index.js';
import * as people from '../../mod/people.js';
import * as solid from '../../play/solid.js';
import * as pile from '../roadside/pile.js';
import * as glow from '../roadside/glow.js';
import { addLamps, dropLamps } from '../../lights.js';
import { shapes, lift } from '../roadside/solids.js';
import { KINDS } from '../roadside/catalog.js';
import { hash } from '../../land/noise.js';
import { lay, SIDE } from './lay.js';
import * as life from './life.js';
import * as prints from './prints.js';
const { ROW } = pile,
  REACH = 520,
  names = KINDS.map((k) => k.name),
  done = new Map(); // 'i_j' -> what lay() made of it, or null
export const all = done;
// The same squares by a number, for every picture asks after a hundred and more of them and words would have to be made for each
const id = (i, j) => (i + 32768) * 65536 + j + 32768,
  held = new Map(), // id -> { i, j, key }
  wait = new Map(); // squares whose place does not stand yet, by id -> when to ask again
let clock = 0;
// Looked through anew only when the eye has moved some steps, when something is missing or when a square is to be asked about again
const STEP = 6; // metres
let rest = 0; // pictures to wait for ground that has not come yet
const at = { E: 1e18, N: 1e18, until: 0 }; // the last look that found nothing to do, and how long that holds
const away = (i, j, E, N) => {
  const x = (i + 0.5) * SIDE - E,
    y = (j + 0.5) * SIDE - N;
  return Math.sqrt(x * x + y * y);
};
const sc = (E, N) => [E - O.x, -N - O.z];
// on the beach of a place made by hand: nothing of what the place has put there (js/play/solid.js), which stands by then
const roomy = (E, N, r) => {
  const [x, z] = sc(E, N);
  return !solid.inside(x, z, r + 0.3, land.at(x, z) + 0.3, 1.6).length;
};
const w = {
  own: guests,
  at: (E, N) => land.at(...sc(E, N)),
  kind: (E, N) => land.kind(...sc(E, N)),
  wet: (E, N) => land.water(...sc(E, N)),
  town: (E, N) => {
    const k = land.kind(...sc(E, N));
    return k === 6 || k >= 25;
  },
  // not in a place made by hand, not on a road, a yard or a wall
  free: (E, N, r) => {
    if (guests(E, N)) return roomy(E, N, r);
    if (!kept(E, N, 'house') || !kept(E, N, 'tree')) return false;
    for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (land.kind(...sc(E + a, N + b)) >= 25) return false; // prettier-ignore
    const [x, z] = sc(E, N);
    return Math.abs(cutLand(x, z) - land.at(x, z)) < 0.05;
  },
};
// the cover of the ground is known there, and the fine heights
const known = (E, N) => {
  const i = Math.floor((E - WEST) / cover.step),
    j = Math.floor((N - SOUTH) / cover.step);
  return cover.a && i >= cover.i0 && i < cover.i1 && j >= cover.j0 && j < cover.j1;
};
const shut = () => hour > 19.5 || hour < 7;
let was = null; // were the loungers put away when this was last looked at?
function set(key, made) {
  const list = made.list.filter((t) => guests(t.E, t.N) || kept(t.E, t.N, 'house')),
    n = list.length;
  if (!n) return;
  const kinds = new Uint16Array(n),
    rows = new Float32Array(n * ROW),
    H = new Float32Array(n);
  list.forEach((t, i) => {
    const [x, z] = sc(t.E, t.N),
      yaw = Math.PI - t.a, // +z of the model looks along a (0 north, clockwise)
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      afloat = t.y !== undefined,
      reach = { longtail: 3, gulfBoat: 2, tideLine: 2, loungers: 0.7, kayaks: 1.2 }[t.name] || 1,
      h = (a, b) => cutLand(x + a * c + b * s, z - a * s + b * c),
      slope = (d) => Math.max(-0.4, Math.min(0.4, d / (2 * reach)));
    let y = t.y,
      gx = 0,
      gz = 0;
    if (afloat) gx = 100;
    else {
      const upright =
        t.name === 'beachBar' || t.name === 'swingPalm' || t.name === 'volley' || t.name === 'beachFlag' || t.name === 'bulbs';
      const L = h(-reach, 0),
        R = h(reach, 0),
        A = h(0, -reach),
        B = h(0, reach);
      y = upright ? h(0, 0) : (L + R + A + B) / 4;
      if (!upright) ((gx = slope(R - L)), (gz = slope(B - A)));
      y -= t.sink || 0;
    }
    kinds[i] = names.indexOf(shut() && t.night ? t.night : t.name);
    H[i] = y;
    rows.set([x, y, z, yaw, t.s, t.s, t.s, 0, ...t.paint, t.seed, gx, gz, 0, 0], i * ROW);
  });
  pile.set('@beach ' + key, { kinds, rows });
  // what the strings of bulbs throw on the sand (small pools: it bends), and how they look from far away
  const bulbs = list.flatMap((t, i) => (t.name === 'bulbs' ? [-1.6, 0, 1.6].map((s) => [rows[i * ROW] + s * Math.cos(t.a), H[i], rows[i * ROW + 2] + s * Math.sin(t.a)]) : [])); // prettier-ignore
  if (bulbs.length) glow.light('@beach ' + key, Float32Array.from(bulbs.flatMap(([x, y, z]) => [x, y + 1.3, z, 0.4, y])));
  if (bulbs.length) addLamps('@beach ' + key, Float32Array.from(bulbs.flatMap(([x, y, z]) => [x, y + 2.4, z, 0.3])));
  visit(key, made, list, H);
  const [x, z] = sc((+key.split('_')[0] + 0.5) * SIDE, (+key.split('_')[1] + 0.5) * SIDE);
  // shapes() counts from the ground, lift() moves by x, z: the rows are where they belong already
  const hard = lift(shapes(names, kinds, rows, ROW), 0, 0, H, 0);
  if (hard.posts.length || hard.boxes.length)
    solid.add('@beach ' + key, { posts: hard.posts, boxes: hard.boxes, box: [x - 250, 0, z - 250, x + 250, 0, z + 250] });
}
// Guests: at the bar and behind it, on the edge of a lounger, two or three who stroll along the water
function visit(key, made, list, H) {
  const id = '@beach ' + key,
    seats = [],
    late = shut();
  people.remove(id);
  life.set(key, made.folk);
  list.forEach((t, i) => {
    const [x, z] = sc(t.E, t.N),
      c = Math.cos(t.a),
      s = Math.sin(t.a),
      // u to the right and v to the front of a thing that looks along t.a; people count the way they face from the east, anticlockwise
      at = (u, v, h, turn) => [x - u * c + v * s, -(z - u * s - v * c), H[i] + h, Math.PI / 2 - t.a - turn];
    if (t.name === 'beachBar') {
      for (let k = 0; k < 4; k++)
        if (hash(i, k, Math.round(t.E)) < 0.55) seats.push(at(-1.65 + k * 1.1, 1.75, 0.68 - 0.47, Math.PI));
      const [a, b, h, f] = at(0.4, 0.2, 0, 0);
      people.crowd(id, a, b, h, 1, 0.2, f);
    }
  });
  if (seats.length) people.seat(id, seats);
  const { edge } = made;
  if (late || made.theme === 'lonely' || edge.length < 4) return;
  const n = hash(edge.length, Math.round(edge[0][0]), 9) < made.busy ? 1 + Math.round(made.busy) : 0;
  if (!n) return;
  // along the wet sand between two points of the edge, if it is dry and open between them
  const a = edge[0],
    b = edge.reduce((q, e) => (Math.hypot(e[0] - a[0], e[1] - a[1]) > Math.hypot(q[0] - a[0], q[1] - a[1]) ? e : q)),
    p = [a, b].map(([e, n, x, y]) => [e + x * 2.6, n + y * 2.6]);
  for (let k = 0; k <= 12; k++) {
    const E = p[0][0] + ((p[1][0] - p[0][0]) * k) / 12,
      N = p[0][1] + ((p[1][1] - p[0][1]) * k) / 12;
    if (
      w.wet(E, N) !== null ||
      w.kind(E, N) !== 8 ||
      // they walk straight from end to end: not through a mound that a place has heaped up between them
      Math.abs(w.at(E, N) - w.at(...p[0]) - ((w.at(...p[1]) - w.at(...p[0])) * k) / 12) > 0.3 ||
      list.some((t) => /Boat|long|bar|lounger/i.test(t.name) && Math.hypot(t.E - E, t.N - N) < 4)
    )
      return;
  }
  const plan = ([E, N]) => [E - O.x, N + O.z, land.at(...sc(E, N))];
  people.file(id, plan(p[0]), plan(p[1]), n, { who: 'beach', gap: 1.4, pace: 0.8, at: hash(n, edge.length, 4) });
}
const drop = (key) => {
  people.remove('@beach ' + key);
  life.drop(key);
  pile.drop('@beach ' + key);
  glow.drop('@beach ' + key);
  dropLamps('@beach ' + key);
  solid.remove('@beach ' + key);
};
const keep = (i, j, key, made) => {
  held.set(id(i, j), { i, j, key });
  wait.delete(id(i, j));
  done.set(key, made);
};
export function update(eye, dt = 0) {
  if (!cover.a || alt() > 900) return;
  clock += dt;
  prints.update(dt);
  life.update(eye, hour);
  const E = eye.x + O.x,
    N = -(eye.z + O.z);
  if (was !== shut()) {
    was = shut();
    for (const [k, m] of done) if (m) (drop(k), set(k, m));
  }
  if (rest > 0) return void rest--;
  if (clock < at.until && Math.abs(at.E - E) < STEP && Math.abs(at.N - N) < STEP) return;
  for (const [q, { i, j, key }] of held) {
    if (away(i, j, E, N) < REACH + 160) continue;
    if (done.get(key)) drop(key);
    done.delete(key);
    held.delete(q);
  }
  const r = Math.ceil(REACH / SIDE),
    I = Math.floor(E / SIDE),
    J = Math.floor(N / SIDE);
  let i = 0,
    j = 0,
    near = REACH,
    until = Infinity;
  for (let v = J - r; v <= J + r; v++)
    for (let u = I - r; u <= I + r; u++) {
      const d = away(u, v, E, N),
        q = id(u, v);
      if (d >= REACH || held.has(q)) continue;
      const w = wait.get(q);
      if (w > clock) until = Math.min(until, w);
      else if (d < near) ((near = d), (i = u), (j = v));
    }
  if (near === REACH) {
    ((at.E = E), (at.N = N), (at.until = until));
    return;
  }
  at.until = 0;
  const key = i + '_' + j,
    e = i * SIDE,
    n = j * SIDE;
  if (old(e, n) || old(e + SIDE, n + SIDE)) return void keep(i, j, key, null);
  if (!known(e - 20, n - 20) || !known(e + SIDE + 20, n + SIDE + 20) || !land.ready(...sc(e + SIDE / 2, n + SIDE / 2)))
    return void (rest = 5);
  // the beach of a place: once the place is complete, with its trees and boats
  const mine = [];
  for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) mine.push([e + ((u + 0.5) * SIDE) / 5, n + ((v + 0.5) * SIDE) / 5]); // prettier-ignore
  if (mine.some((q) => guests(...q)) && !stands(...sc(e + SIDE / 2, n + SIDE / 2), 1000)) return void wait.set(id(i, j), clock + 1); // prettier-ignore
  const made = lay(i, j, w);
  keep(i, j, key, made);
  if (made) set(key, made);
}
