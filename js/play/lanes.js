// Do cars drive there? A wide road is one line on the map and two carriageways on the ground: solid.street() knows the line only, the traffic
// (js/traffic/net.js) knows where it drives. Whoever puts somebody or something down somewhere asks here.
//   among(x, z, y)   on the asphalt of a carriageway, among cars that drive (not the small lanes, where people walk too)
//   against(x, z, yaw)  in a one-way street, and pointing the wrong way
//   traffic(net)     js/play/index.js hands it over: { edges, on }; before that nothing is known, and the answer is no
import * as solid from './solid.js';
import { O } from '../land/frame.js';
const SIDE = 40;
let edges = new Map(),
  on = null,
  seen = null, // the streets of each square of SIDE metres
  size = -1,
  since = 0;
const boxes = new WeakMap(); // of each street, in country metres: those stay when the scene is measured from another point
export const traffic = (net) => (({ edges, on } = net), (seen = null));
const box = (e) => {
  let b = boxes.get(e);
  if (!b) {
    const r = e.w / 2 + 1;
    b = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < e.X.length; i++) {
      const E = e.X[i] + O.x,
        Z = O.z - e.Y[i];
      b = [Math.min(b[0], E - r), Math.min(b[1], Z - r), Math.max(b[2], E + r), Math.max(b[3], Z + r)];
    }
    boxes.set(e, b);
  }
  return b;
};
function round(x, z) {
  // streets come and go with the cells of the city
  const t = performance.now();
  if (!seen || size !== edges.size || t > since + 2000) ((seen = new Map()), (size = edges.size), (since = t));
  const i = Math.floor((x + O.x) / SIDE),
    j = Math.floor((z + O.z) / SIDE),
    k = i + ',' + j;
  let list = seen.get(k);
  if (!list) {
    const [x0, z0] = [i * SIDE, j * SIDE];
    list = [];
    for (const l of edges.values())
      for (const e of l) {
        if (e.c >= 5 || (e.over && Math.max(...e.over) > 2.5)) continue; // a lane, or up on a viaduct
        const b = box(e);
        if (b[0] < x0 + SIDE && b[2] > x0 && b[1] < z0 + SIDE && b[3] > z0) list.push(e);
      }
    seen.set(k, list);
  }
  return list;
}
export function among(x, z, y, kind = solid.ground(x, z, y + 0.4).kind) {
  if (kind !== 'asphalt' || !on) return false;
  for (const e of round(x, z)) {
    const q = on(e, x, -z);
    if (q && Math.abs(q.o) < e.w / 2 + 0.4) return true;
  }
  return false;
}
export function against(x, z, yaw) {
  if (!on) return false;
  for (const e of round(x, z)) {
    const q = e.f & 2 && on(e, x, -z);
    if (q && Math.abs(q.o) < e.w / 2 + 0.4 && Math.cos(Math.PI / 2 - yaw - q.a) < 0) return true;
  }
  return false;
}
