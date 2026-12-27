// Draws the boats that run to a timetable, and their piers. Where they are: water.js; what they look like: boats.js.
import * as E from '../../engine.js';
import { land } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { old } from '../../land/height.js';
import { Voyage, HEAD, BERTH } from './water.js';
import { emit } from './many.js';
import { board } from './text.js';
import { POSTS, bollards } from './rope.js';
let kit = null,
  routes = [];
export async function init(k) {
  kit = k;
  return (routes = (await kit.ask('water')).map(([d, made]) => new Voyage(d, made)));
}
/** height of the water there, for things that float */
export function level(e, n) {
  if (old(e, n)) return E.WL;
  return land.water(e - O.x, -n - O.z) ?? 0;
}
const SEEN = 3200;
const inReach = (v, e, n, r) => e > v.box[0] - r && e < v.box[2] + r && n > v.box[1] - r && n < v.box[3] + r;
const w = [1, 0, 0, 0],
  at = {};
/** where a boat is: { E, N, h, a: direction of the bow, pitch, roll, v: metres a second, way, s } */
export function placeBoat(v, no, t, out = {}) {
  v.where(no, t, w);
  v.place(w[0], w[1], out);
  const b = v.boat,
    k = no * 1.7 + v.id.length,
    // a small boat dances on what a ship does not notice
    rough = (old(out.E, out.N) ? 0.5 : 1) * Math.min(1.6, 5 / b.half),
    go = Math.min(1, w[2] / v.trade.top);
  out.way = w[0];
  out.s = w[1];
  out.v = w[2];
  out.h = level(out.E, out.N) + 0.05 * rough * Math.sin(t * 0.83 + k);
  out.pitch = 0.016 * rough * Math.sin(t * 1.13 + k * 2) + go * (v.trade.model === 'speed' ? 0.055 : 0.006);
  out.roll = 0.03 * rough * Math.sin(t * 0.91 + k * 3);
  return out;
}
/** the boats within r metres of a point: f(route, number, place) */
export function passing(E0, N0, r, t, f) {
  for (const v of routes)
    if (inReach(v, E0, N0, r))
      for (let no = 0; no < v.boats; no++) {
        placeBoat(v, no, t, here);
        if (Math.hypot(here.E - E0, here.N - N0) < r) f(v, no, here);
      }
}
const here = {};
export function update(eye, t) {
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z),
    far = SEEN * kit.share;
  let count = 0;
  for (const v of routes) {
    if (!inReach(v, E0, N0, far)) continue;
    if (POSTS[v.trade.model]) iron(v, E0, N0);
    for (let no = 0; no < v.boats; no++) {
      placeBoat(v, no, t, at);
      const d = Math.hypot(at.E - E0, at.N - N0) - v.boat.half;
      if (d > far) continue;
      const lod = d < 70 * kit.share ? 0 : d < 420 * kit.share ? 1 : 2,
        p = kit.poolFor(v.trade.model, lod);
      if (!p) continue;
      const { livery, seed } = v.look(no),
        x = at.E - O.x,
        z = -at.N - O.z;
      emit(p, x, at.h, z, at.a, at.pitch, at.roll, livery, (at.v < 0.05 ? 17 : 1) + (kit.mine() === `${v.id}:${no}` ? 4 : 0), seed, at.s % 500, at.astern ? 0.1 : Math.min(1, at.v / v.trade.top)); // prettier-ignore
      if (at.v > 0.5 && d < 1500) ripple(eye, x, z, at.a, at.v);
      count++;
    }
  }
  return count;
}
// bollards on the piers of others
function iron(v, E0, N0) {
  for (const q of v.stations) {
    if (q.own || Math.hypot(q.E - E0, q.N - N0) > 90) continue;
    const p = kit.poolFor('bollard', 0);
    if (p) for (const [e, n, up] of bollards(q)) emit(p, e - O.x, level(e, n) + up, -n - O.z, q.out, 0, 0, 0, 1, 0, 0, 0);
  }
}
// the waves behind a boat, which the city's water knows how to draw: takes the place of a boat further away
function ripple(eye, x, z, a, v) {
  const W = E.G.uWake?.value;
  if (!W) return;
  const far = (q) => (q.w ? Math.hypot(q.x - eye.x, q.y - eye.z) : 1e9);
  let worst = W[0];
  for (const q of W) if (far(q) > far(worst)) worst = q;
  if (Math.hypot(x - eye.x, z - eye.z) < far(worst)) worst.set(x, z, a, v);
}
/** the piers within r metres: [distance, key, make] */
export function piers(E0, N0, r) {
  const out = [];
  for (const v of routes) {
    if (!inReach(v, E0, N0, r)) continue;
    for (const q of v.stations) {
      const d = Math.hypot(q.E - E0, q.N - N0);
      if (d > r || !q.own) continue;
      const key = `${v.id} pier ${q.i}`;
      // inland one has to know the lake first: a pier built before its land has come would lie at the height of the sea
      const known = old(q.E, q.N) || land.ready(q.E0 - O.x, -q.N0 - O.z) || land.at(q.E0 - O.x, -q.N0 - O.z) < 6;
      out.push([known ? d : 1e9, key, () => build(key, v, q)]);
    }
  }
  return out;
}
function build(key, v, q) {
  const c = Math.cos(q.out),
    s = Math.sin(q.out),
    h = level(q.E, q.N),
    // (from afar the land is still a coarse one, in which a hill may reach to the shore; it is never high where a pier begins, unless the route says so: land)
    ground = Math.max(
      0.7,
      q.land !== undefined ? q.land - h : Math.min(h < 1 ? 1.6 : 4, land.at(q.E0 - c * 4 - O.x, -(q.N0 - s * 4) - O.z) - h),
    ),
    // the side the boat lies on; z of the model runs towards the land
    z = q.jetty + (v.kind === 'car' ? 0 : HEAD),
    e = q.E0 + c * z - s * q.berth * BERTH,
    n = q.N0 + s * z + c * q.berth * BERTH,
    how = {
      uv: board(q.th, q.en, 'pier'),
      jetty: q.jetty,
      up: ground,
      colour: [0x2f6a55, 0x3a5f86, 0x9a4a35, 0x6a6f74][(q.i + v.id.length) % 4],
    };
  return kit.stand(key, v.kind === 'car' ? 'slip' : 'pier', how, e, n, h, Math.atan2(-c, s));
}
