// The strings of bulbs over a market and the lamps in its tents burn while something is sold under them and half an hour longer, when the last put their things away.
//   set(key, K, rows, stands, hour, change), drop(key)     change(): called when one has gone on or off
//   update(hour)             every frame;   out(key, x, z) -> true   is the string over that spot off, places as they were at set()
import { KINDS } from './catalog.js';
import { STANDS } from './stands.js';
import { ROW, turn } from './pile.js';
const DARK = { festoon: 'festoonOut', tent: 'tentOut' }, // the same with their bulbs off, as models
  ON = new Map(Object.keys(DARK).map((n) => [KINDS.findIndex((k) => k.name === n), n])),
  UNDER = 22, // metres to the stands of the same market
  cells = new Map(); // key -> { list: [{ i, name, x, z, open: [[from, to], ...], on }], change }
let last = -9;
/** open: hours of the stands, up to 24. Is there light at this hour */
export const burns = (open, hour) => open.some(([a, b]) => (hour >= a - 0.3 && hour < b + 0.5) || hour + 24 < b + 0.5);
export function set(key, K, rows, stands, hour, change) {
  const list = [];
  for (let i = 0; i < K.length; i++) {
    const name = ON.get(K[i]);
    if (!name) continue;
    const x = rows[i * ROW],
      z = rows[i * ROW + 2],
      open = stands
        .filter((s) => Math.hypot(s.x - x, s.z - z) < UNDER && s.open[1] - s.open[0] < 24) // what never shuts has a light of its own
        .flatMap((s) => [s.open, ...s.trades.map(([kind]) => STANDS[kind].open).filter((o) => o[1] < 12)]);
    if (open.length) list.push({ i, name, x, z, open, on: true });
  }
  if (!list.length) return;
  cells.set(key, { list, change });
  look(key, hour);
}
export const drop = (key) => cells.delete(key);
function look(key, hour) {
  const { list, change } = cells.get(key);
  let n = 0;
  for (const s of list) {
    const on = burns(s.open, hour);
    if (on === s.on) continue;
    s.on = on;
    turn(key, s.i, on ? s.name : DARK[s.name]);
    n++;
  }
  if (n) change();
}
export function update(hour) {
  if (Math.abs(hour - last) < 0.02) return;
  last = hour;
  for (const key of cells.keys()) look(key, hour);
}
export function out(key, x, z) {
  const near = (cells.get(key)?.list || []).filter((s) => Math.hypot(s.x - x, s.z - z) < 4);
  return near.length > 0 && near.every((s) => !s.on);
}
