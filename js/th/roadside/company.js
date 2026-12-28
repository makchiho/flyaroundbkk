// Who belongs to the things at the roadside, besides those who sell (stalls.js): whoever gives stands behind the table with alms, a volunteer with
// a flag at the kerb before a school, and people eat at the tables beside a stand that is open. Only the nearest few, as js/th/folk/ draws them.
//
//   tables(x, z, r) -> [{ x, y, z, yaw, from, to, there, E, N }]   where food for the monks stands, nearest first: scene metres, yaw as three.js
//                      turns (its front, + z, looks at the street), from .. to: the hours it is there, there: now
import { hour, Q } from '../../engine.js';
import { toCountry } from '../../land/frame.js';
import { clock } from '../../play/online/clock.js';
import { play } from '../../play/index.js';
import { holiday } from '../folk/who.js';
import { KINDS, LATE } from './catalog.js';
import { ROW } from './pile.js';
import { there } from './hours.js';
import { goHome } from './homeward.js';

const NEAR = 150, // metres within which they are there
  MOST = Q.slim
    ? { alms: 2, schoolKerb: 2, tables: 9, iceTruck: 1, greenTruck: 1, sandTable: 6 }
    : { alms: 4, schoolKerb: 3, tables: 30, iceTruck: 1, greenTruck: 1, sandTable: 14 },
  FED = new Set(['noodle', 'porridge', 'dough', 'curry', 'roti', 'somtam', 'oldcoffee']),
  STOOLS = [[-0.28, 0.58], [0.28, 0.6], [-0.26, -0.6], [0.3, -0.57]]; // prettier-ignore
const NUMBER = new Map(Object.keys(MOST).map((k) => [KINDS.findIndex((q) => q.name === k), k]));
const sets = new Map(), // cell -> [{ kind, x, y, z, yaw, seed }]
  out = new Map(), // id -> who is there
  whose = new Map(); // id -> the thing they belong to
/** is it a day on which children go to school */
export function school() {
  const d = clock.date();
  return d.weekday > 0 && d.weekday < 6 && !holiday({ ...d, hour });
}
export function set(key, K, rows) {
  const list = [];
  for (let i = 0; i < K.length; i++) {
    const kind = NUMBER.get(K[i]);
    if (!kind) continue;
    const [x, y, z, yaw] = rows.subarray(i * ROW, i * ROW + 4);
    if (y < -900) continue; // left out, as the ground is too steep
    list.push({ key, i, kind, x, y, z, yaw, seed: rows[i * ROW + 11] });
  }
  if (list.length) sets.set(key, list);
}
export const drop = (key) => sets.delete(key);
/** Thing i of a cell has been knocked over (loose.js), or stands again: whoever sat there gets up and goes */
export function fell(key, i, down) {
  const o = sets.get(key)?.find((q) => q.i === i);
  if (o) o.down = down;
}
export function shift(dx, dz) {
  for (const list of sets.values()) for (const o of list) ((o.x += dx), (o.z += dz));
}
const hoursOf = (kind) => KINDS.find((k) => k.name === kind).hours;
// what stands within r metres, by kind, nearest first; with what has been knocked over
function gather(x, z, r) {
  const found = Object.fromEntries(Object.keys(MOST).map((k) => [k, []]));
  for (const list of sets.values())
    for (const o of list) {
      const dx = o.x - x,
        dz = o.z - z;
      if (dx * dx + dz * dz < r * r) found[o.kind].push([Math.hypot(dx, dz), o]);
    }
  for (const k in found) found[k] = found[k].sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  return found;
}
const standing = (o) => !o.down;
export function tables(x, z, r = 60) {
  const h = hoursOf('alms');
  return gather(x, z, r)
    .alms.filter(standing)
    .map((o) => {
      const [E, N] = toCountry(o.x, o.z);
      const late = (o.seed - 0.5) * LATE;
      return { x: o.x, y: o.y, z: o.z, yaw: o.yaw, E, N, from: h[0] + late, to: h[1] + late, there: there(o.key, o.i) };
    });
}
// a place u to the right and w to the front of a thing; look: radians to turn away from its front
function spot(o, u, w, look = 0) {
  const c = Math.cos(o.yaw),
    s = Math.sin(o.yaw),
    [E, N] = toCountry(o.x + u * c + w * s, o.z - u * s + w * c);
  return { E, N, y: o.y, yaw: Math.PI - o.yaw + look };
}
/** stands: those of the neighbourhood that are open */
export function update(stands) {
  const { folk, me } = play;
  if (!folk?.put) return;
  const want = new Map(),
    all = gather(me.x, me.z, NEAR),
    near = (kind) => all[kind].filter(standing);
  if (play.mode !== 'map') {
    let n = 0;
    for (const o of near('alms'))
      if (n < MOST.alms && there(o.key, o.i)) {
        n++;
        want.set(o, [{ ...spot(o, 0, -0.62), role: 'giver', act: 'clasp' }]);
      }
    n = 0;
    for (const o of near('schoolKerb'))
      if (n < MOST.schoolKerb && there(o.key, o.i)) {
        n++;
        want.set(o, [{ ...spot(o, 0.1, 0.42), role: 'warden', prop: ['paddle', 'R'] }]);
      }
    n = 0;
    // whoever brings the ice lifts it off; the greengrocer waits by the pickup, and a neighbour chooses
    for (const kind of ['iceTruck', 'greenTruck']) {
      const o = near(kind).find((q) => there(q.key, q.i));
      if (!o) continue;
      if (kind === 'iceTruck') want.set(o, [{ ...spot(o, -3.25, -0.1, Math.PI / 2), role: 'win' }]);
      else want.set(o, [{ ...spot(o, -0.6, -1.5, Math.PI), role: 'market' }, { ...spot(o, -2.1, -1.65), role: 'keeper' }]); // prettier-ignore
    }
    n = 0;
    for (const o of near('sandTable')) {
      if (n >= MOST.sandTable) break;
      if (hour < 15 || !there(o.key, o.i) || o.seed < 0.35) continue;
      n += 2;
      // side by side, both look at the sea
      want.set(o, [-1, 1].map((s) => ({ ...spot(o, s * 0.78, -0.1), role: 'tourist', sit: 0.3, act: o.seed * 7 % 1 < 0.5 === s > 0 ? 'drink' : 'talk' }))); // prettier-ignore
    }
    n = 0;
    const open = stands.filter((s) => FED.has(s.sells));
    if (open.length)
      for (const o of near('tables')) {
        if (n >= MOST.tables) break;
        const by = open.find((s) => Math.hypot(s.x - o.x, s.z - o.z) < 10);
        const guests = by ? Math.min(MOST.tables - n, 3, Math.floor(o.seed * 3.2)) : 0; // some tables wait for somebody
        if (!guests) continue;
        n += guests;
        want.set(
          o,
          Array.from({ length: guests }, (_, i) => {
            const [u, w] = STOOLS[(Math.floor(o.seed * 97) + i * 2 + (i > 1 ? 1 : 0)) % 4];
            return { ...spot(o, u, w, w > 0 ? Math.PI : 0), role: 'eater', sit: 0.45, act: i === 1 ? 'talk' : 'eat' };
          }),
        );
      }
  }
  const ids = new Set(),
    round = new Set(all.tables);
  for (const [o, people] of want)
    people.forEach((p, i) => {
      const id = `beside ${o.kind} ${Math.round(p.E * 2)}_${Math.round(p.N * 2)} ${i}`;
      ids.add(id);
      if (!out.has(id)) (out.set(id, folk.put({ id, ...p }) || {}), whose.set(id, o));
    });
  // nobody vanishes from the table when its stand shuts; only if the player has gone
  for (const [id, who] of out)
    if (!ids.has(id)) {
      out.delete(id);
      if (round.has(whose.get(id))) goHome(who, id.charCodeAt(id.length - 1) + id.charCodeAt(id.length - 3));
      else who.remove?.();
      whose.delete(id);
    }
}
