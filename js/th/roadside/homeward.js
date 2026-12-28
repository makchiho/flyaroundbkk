// Whoever has nothing left to do at a stand walks home: they get up, step on to the pavement and go along it until nobody sees them any more.
//   goHome(who, seed)   who: what folk.put gave; if there is no way, or nobody is near, they are simply gone
//   update()            every half second or so
import { land } from '../../land/index.js';
import { toCountry } from '../../land/frame.js';
import { play } from '../../play/index.js';
import * as solid from '../../play/solid.js';
import { watched } from './hours.js';
const NEAR = 45, // metres from the player: further away nobody sees them go
  FAR = 60, // metres of pavement they have before them
  STEP = 3,
  LOOKS = [0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1],
  WIDE = 0.28, // of a body among poles and pots
  G = {},
  OUT = [0, 0, 0];
const going = new Set(); // { who, x, z: where they were, still: for how many turns, way: which way they last went }
const ground = (x, z) => solid.ground(x, z, land.at(x, z) + 1, G).y;
const free = (x, z) => solid.push(x, z, WIDE, ground(x, z), 1.6, OUT)[2] === 0;
/** the way from x, z along the street on this side of it, first to the side dir (1 or -1): [[x, z], ...], up to where something bars it.
    behind: they stand behind a stand, whose own things do not count for the first step */
export function wayAlong(x, z, dir, behind = false, street = solid.street, open = free) {
  const s = street(x, z, 30);
  if (!s) return [];
  const side = (x - s.x) * -s.dz + (z - s.z) * s.dx < 0 ? -1 : 1,
    out = [];
  let [dx, dz] = [s.dx * dir, s.dz * dir],
    [px, pz] = [x, z],
    k = side * dir; // which hand the street's own side lies on, seen along the way
  for (let d = 0; d < FAR; d += STEP) {
    const t = street(px + dx * STEP, pz + dz * STEP, 12);
    if (!t) break;
    // the street may bend, and its next piece may be drawn the other way round
    const same = t.dx * dx + t.dz * dz;
    if (Math.abs(same) < 0.5) break;
    [dx, dz] = same > 0 ? [t.dx, t.dz] : [-t.dx, -t.dz];
    let next = null;
    // round whatever stands on the pavement: at last along the edge of the carriageway
    for (const off of [1.3, 0.8, 1.9, 2.6, 3.4, 0.3, -0.5]) {
      const nx = t.x - dz * k * (t.half + off),
        nz = t.z + dx * k * (t.half + off),
        clear = LOOKS.every((q) => (!out.length && (behind ? q < 0.9 : q < 0.2)) || open(px + (nx - px) * q, pz + (nz - pz) * q));
      if (clear) {
        next = [nx, nz];
        break;
      }
    }
    if (!next) break;
    [px, pz] = next;
    out.push(next);
  }
  return out;
}
let leapt = -9999;
/** another time of day was picked: whoever has gone by then is gone */
export const leap = () => (leapt = performance.now());
export function goHome(who, seed = 0) {
  const p = who?.person,
    { me } = play;
  if (!p || !who.walk || play.mode === 'map' || performance.now() - leapt < 2000 || Math.hypot(p.x - me.x, p.z - me.z) > NEAR)
    return void who?.remove?.();
  const dir = seed % 2 ? 1 : -1,
    ways = [wayAlong(p.x, p.z, dir, true), wayAlong(p.x, p.z, -dir, true)],
    way = ways[0].length >= 5 || ways[0].length >= ways[1].length ? ways[0] : ways[1];
  if (way.length < 3) return void who.remove();
  // on their feet, with nothing in their hands
  p.seat = 0;
  p.mode = 2;
  who.act(null);
  const [E, N] = toCountry(p.x, p.z);
  who.goes(E, N, null, p.yaw);
  who.walk(way.map(([x, z]) => toCountry(x, z)), 1.05 + (seed % 5) * 0.06); // prettier-ignore
  going.add({ who, x: p.x, z: p.z, still: 0 });
}
/** on to the next stretch, the same way they came; false if there is none */
function onward(g, p) {
  const [E, N] = toCountry(p.x, p.z),
    s = solid.street(p.x, p.z, 30);
  if (!s || !g.way) return false;
  const dir = s.dx * g.way[0] + s.dz * g.way[1] < 0 ? -1 : 1;
  let way = [];
  // who stands right before something steps back to get round it
  for (const back of [0, 1.2, 2.4, 4]) {
    const from = [p.x - g.way[0] * back, p.z - g.way[1] * back];
    if (back && !free(...from)) continue;
    way = wayAlong(...from, dir);
    if (back) way.unshift(from);
    if (way.length > 4) break;
  }
  // and turns round once, but does not wander to and fro
  if (way.length < 3 && !g.turned) ((g.turned = true), (way = wayAlong(p.x, p.z, -dir)));
  if (way.length < 2) return false;
  g.who.goes(E, N, null, p.yaw);
  g.who.walk(way.map(([x, z]) => toCountry(x, z)), 1.15); // prettier-ignore
  return true;
}
export function update() {
  for (const g of going) {
    const p = g.who.person;
    if (p) {
      const d = Math.hypot(p.x - play.me.x, p.z - play.me.z),
        far = Math.hypot(p.x - g.x, p.z - g.z);
      if (far > 0.1 && far < 5) g.way = [(p.x - g.x) / far, (p.z - g.z) / far];
      g.still = far > 0.1 ? 0 : g.still + 1;
      [g.x, g.z] = [p.x, p.z];
      // things further off are only known once one is nearer: they may stand before one that was not there when they set out.
      // At the end of their way they go on along the street; where there is no more of it they wait until nobody looks
      if (g.still % 4 === 2) onward(g, p);
      if (play.mode !== 'map' && d < FAR && (d < 8 || watched(p.x, p.z))) continue;
    }
    g.who.remove();
    going.delete(g);
  }
}
export const count = () => going.size;
