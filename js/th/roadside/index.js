// Everything that stands, hangs or is sold along the roads, in Bangkok as in the rest of the country. js/mod/streets.js calls init() and update(eye).
//   collect.js   what is known about a cell        rules.js   what stands where (in worker.js)      catalog.js, models/   the things
//   pile.js      draws them all                    signs.js   signs with words of their own         signals.js            traffic lights
//   stalls.js    the stands as places to use       solids.js  what one runs into                    sheet.js, prints.js   all that is printed
//   fumes.js     smoke and steam,  glow.js light on the ground   stead.js   for the furniture of Bangkok's hand-made districts
//   loose.js     what a car knocks over    weights.js  what gives way, and its weight    tumble.js  how it tumbles
//   siam.js      the pavements of Rama I Road, set by hand
import { cells, S, Q, alt, hour } from '../../engine.js';
import { hooks, later, sooner, awaited, unseen } from '../../hooks.js';
import { land } from '../../land/index.js';
import { O, toCountry } from '../../land/frame.js';
import { pave } from '../../land/stream.js';
import { cutLand, lieLand } from '../../cut.js';
import { addLamps, dropLamps } from '../../lights.js';
import * as solid from '../../play/solid.js';
import * as cables from '../../mod/cables.js';
import * as pile from './pile.js';
import * as sheet from './sheet.js';
import * as signs from './signs.js';
import * as signals from './signals.js';
import * as stalls from './stalls.js';
import * as company from './company.js';
import * as hours from './hours.js';
import * as strings from './strings.js';
import * as fumes from './fumes.js';
import * as glow from './glow.js';
import { collect } from './collect.js';
import { KINDS, PAVE, TOWN } from './catalog.js';
import { now } from '../../mod/weather.js';
import { lift } from './solids.js';
import * as loose from './loose.js';
const { ROW } = pile,
  gone = [0, 0], // how far the scene has been moved, metres
  REACH = () => (Q.slim ? 420 : 900), // metres from the edge of a cell at which it is furnished
  waiting = new Map(), // key -> [cell, D], cells that have come and are still far away
  around = new Map(), // key -> { cars }, the streets of Bangkok's cells
  done = new Map(); // key -> { ends: the last poles of its lines }, cells that are furnished or being so
let ready = false,
  wanted = true, // a cell near the eye still waits
  busy = 0;
/** the masts with the loudspeakers of the villages: key of the cell -> [{ E, N, y: height of the horns above the sea }], for js/sound/masts.js */
export const masts = new Map();
const LOUD = KINDS.findIndex((k) => k.name === 'loud');
export const stats = {
  cells: 0,
  ms: 0,
  worker: 0,
  waiting: () => [waiting.size, Math.round([...waiting.values()].reduce((n, [, D]) => n + weigh(D), 0) / 1e5) / 10],
};
const weigh = (o) =>
  ArrayBuffer.isView(o) ? o.byteLength : o && typeof o === 'object' ? Object.values(o).reduce((n, v) => n + weigh(v), 0) : 0;

export function init() {
  hooks.roadside = pile.stands; // (x, z) -> is all there that stands along the road at x, z?
  hooks.cell.push((cell, D) => {
    if (cell.wild || D.g) waiting.set(cell.key, [cell, D]);
    if (!cell.wild) around.set(cell.key, { cars: D.cars });
  });
  hooks.drop.push((cell) => {
    around.delete(cell.key);
    waiting.delete(cell.key);
    if (done.has(cell.key)) clear(cell.key);
  });
  hooks.shift.push((dx, dz) => {
    signs.shift(dx, dz);
    stalls.shift(dx, dz);
    company.shift(dx, dz);
    gone[0] += dx;
    gone[1] += dz;
  });
  unseen(pile.wake, true); // with the first picture there, not with the first question: it has much to read first
  sheet
    .init((f) => unseen(f, true))
    .then(() => {
      pile.init({ tInk: sheet.ink, tNames: sheet.names, uSig: signals.uniform });
      signals.init();
      stalls.init();
      fumes.init();
      glow.init();
      ready = true;
    });
}
function clear(key) {
  done.delete(key);
  masts.delete(key);
  pile.drop(key);
  signs.drop(key);
  stalls.drop(key);
  company.drop(key);
  hours.drop(key);
  strings.drop(key);
  cables.drop('@road ' + key);
  dropLamps('@road ' + key);
  glow.drop(key);
  solid.remove('@road ' + key);
  for (const f of hooks.room) f('@road ' + key, null);
  pave('@road ' + key, null);
}
const SLAB = KINDS.findIndex((k) => k.name === 'slab'),
  RAMP = KINDS.findIndex((k) => k.name === 'ramp');
// What nobody lays or sets on a bank: how steep the ground may be under it. On steeper ground it goes far below, out of sight and out of the way
const STEEP = { slab: 0.24, tables: 0.27, umbrella: 0.27, tourBoard: 0.3, laundry: 0.3, bench: 0.3, scooter: 0.3, schoolRide: 0.3, gasRider: 0.3, iceTruck: 0.27, greenTruck: 0.27, iceSacks: 0.3, sandTable: 0.27, scooterBox: 0.3, scooterBasket: 0.3, swimRings: 0.27, kayaks: 0.27, planter: 0.35, potsLotus: 0.3 }, // prettier-ignore
  BANK = KINDS.map((k) => STEEP[k.name.replace(/^laundry.*/, 'laundry')] || 9),
  GONE = -1000;
// nothing grows through concrete
function floor(cell, K, rows, { roads, homes }) {
  const { key } = cell;
  const spots = [];
  K.forEach((k, i) => {
    if (k !== SLAB) return;
    const [x, y, z, turn, l, , w] = rows.subarray(i * ROW, i * ROW + 7);
    if (y < GONE / 2) return;
    spots.push(...toCountry(x, z), Math.cos(turn), Math.sin(turn), l * 2, w * 2);
  });
  pavements(cell, roads, homes, spots);
  if (spots.length) pave('@road ' + key, Float64Array.from(spots));
}
// the pavements that js/mod/citystreets.js draws beside the streets of a town, by the same rule
function pavements({ mid }, roads, homes, spots) {
  for (const l of roads) {
    const w = PAVE[Math.round(l.c)];
    if (!w || l.f & (4 | 8 | 64 | 128 | 256) || (homes < TOWN && l.c > 3.5)) continue;
    for (let i = 1; i < l.x.length; i++) {
      const dx = l.x[i] - l.x[i - 1],
        dy = l.y[i] - l.y[i - 1],
        d = Math.hypot(dx, dy);
      if (d < 0.1) continue;
      for (const side of [1, -1]) {
        const o = (side * (l.w + w)) / 2,
          [E, N] = toCountry(mid.x + (l.x[i] + l.x[i - 1]) / 2 - (dy / d) * o, mid.z - (l.y[i] + l.y[i - 1]) / 2 - (dx / d) * o);
        spots.push(E, N, dx / d, dy / d, d / 2, w / 2 - 0.3);
      }
    }
  }
}
// The country's trees grow without knowing where a village has its hall and a school its gate: they are told, and keep clear of them and of the
// view from the road. Kind -> how far from its middle, and how far that lies towards the road, a circle each
const ROOM = { hall: [[9.5, 0], [6, 9]], school: [[7.5, 0], [6, 7]] }; // prettier-ignore
const CLEAR = KINDS.map((k) => ROOM[k.name]);
function room(key, K, rows) {
  const spots = [];
  K.forEach((k, i) => {
    if (!CLEAR[k]) return;
    const [x, , z, turn] = rows.subarray(i * ROW, i * ROW + 4);
    for (const [r, v] of CLEAR[k]) spots.push(...toCountry(x + Math.sin(turn) * v, z + Math.cos(turn) * v), r);
  });
  if (spots.length) for (const f of hooks.room) f('@road ' + key, Float64Array.from(spots));
}
hooks.cut.push((eye) => ready && pile.update(eye, alt()));
export function update(eye, dt = 0) {
  if (!ready) return;
  const up = alt();
  // the first drops send people out for their washing, one house after another; it hangs again when the ground is drying
  if (now.rain > 0.03) pile.indoors(now.rain * 4);
  else if (now.wet < 0.3) pile.indoors(0);
  hours.update(hour, company.school());
  strings.update(hour);
  pile.update(eye, up);
  loose.update(dt, eye);
  signs.update(eye, up);
  signals.update(eye);
  stalls.update();
  fumes.update(eye, up);
  glow.update(eye, up);
  if (busy) return;
  wanted = false;
  if (!waiting.size || up > 1200) return;
  let best = null,
    near = REACH();
  const at = awaited.at || eye; // where somebody is about to be set down, before what the eye sees
  const town = near * 0.7; // Bangkok is dense, and has a haze of roofs between
  for (const [k, [cell]] of waiting) {
    const d = Math.hypot(Math.max(Math.abs(cell.mid.x - at.x) - S / 2, 0), Math.max(Math.abs(cell.mid.z - at.z) - S / 2, 0));
    if (d < (cell.wild ? near : Math.min(near, town)) && (cell.wild ? land.ready(cell.mid.x, cell.mid.z) : cell.full))
      [near, best] = [d, k];
  }
  if (!best) return;
  wanted = true;
  const [cell, D] = waiting.get(best);
  waiting.delete(best);
  busy++;
  done.set(best, { ends: [] });
  sooner(() => furnish(cell, D).finally(() => busy--));
}
const frame = () => new Promise((go) => sooner(go));
const there = (cell) => cells.get(cell.key) === cell && done.has(cell.key);
async function furnish(cell, D) {
  if (!there(cell)) return;
  let from = performance.now();
  const rest = async () => {
    if (performance.now() - from < 1.5) return there(cell);
    stats.ms = Math.max(stats.ms, performance.now() - from);
    await frame();
    from = performance.now();
    return there(cell);
  };
  const known = await collect(cell, D, rest, around);
  if (!known) return;
  const { cell: what, move } = known,
    t = performance.now(),
    answer = await pile.ask({ cell: what }, move);
  stats.worker = performance.now() - t;
  if (!there(cell)) return;
  if (!answer) {
    // the worker was let go or stumbled: the cell takes its place in the line again, but not for ever
    if ((cell.unasked = (cell.unasked || 0) + 1) < 4) (done.delete(cell.key), waiting.set(cell.key, [cell, D]));
    return;
  }
  const { K, rows, blocks, wires, stalls: stands, signs: words, lamps, lampOf, solid: hard } = answer;
  // from the middle of the cell to the scene, and down on to the ground: a slice at a time
  const n = K.length,
    SLICE = 16, // few, as each may ask for the height of the ground three times
    H = new Float32Array(n);
  const high = cell.wild ? cutLand : () => 0; // Bangkok is level
  await slices(n, SLICE, (i) => {
    const o = i * ROW,
      x = rows[o] + cell.mid.x,
      z = rows[o + 2] + cell.mid.z,
      level = rows[o + 14];
    if (rows[o + 15]) H[i] = rows[o + 1];
    else if (level) H[i] = H[level - 1] + rows[o + 1];
    else {
      let y = high(x, z);
      H[i] = y + rows[o + 1];
      if (cell.wild && rows[o + 5] > 0) {
        // what lies follows the slope: how much it rises along its own x and z
        const c = Math.cos(rows[o + 3]),
          s = Math.sin(rows[o + 3]);
        const half = LONG[K[i]] * rows[o + 4];
        if (half) {
          // one length joins the next: it lies from end to end
          const a = cutLand(x - c * half, z + s * half),
            b = cutLand(x + c * half, z - s * half);
          y = (a + b) / 2;
          H[i] = y + rows[o + 1];
          rows[o + 12] = Math.max(-0.5, Math.min(0.5, (b - a) / (2 * half)));
          rows[o + 13] = 0;
          return;
        }
        if (K[i] === SLAB || K[i] === RAMP) {
          // from edge to edge both ways, so that one meets the next and the last the kerb
          const p = 2 * rows[o + 4],
            q = (K[i] === RAMP ? 0.3 : 2) * rows[o + 6],
            [w, e, n, t] = [
              lieLand(x - c * p, z + s * p),
              lieLand(x + c * p, z - s * p),
              lieLand(x - s * q, z - c * q),
              lieLand(x + s * q, z + c * q),
            ];
          H[i] = Math.max(Math.abs(e - w) / (2 * p), Math.abs(t - n) / (2 * q)) > BANK[SLAB] ? GONE : (n + t) / 2 + rows[o + 1];
          rows[o + 12] = Math.max(-0.5, Math.min(0.5, (e - w) / (2 * p)));
          rows[o + 13] = Math.max(-0.5, Math.min(0.5, (t - n) / (2 * q)));
          return;
        }
        const a = cutLand(x + c * 0.7, z - s * 0.7) - y,
          b = cutLand(x + s * 0.7, z + c * 0.7) - y;
        rows[o + 12] = slope(a);
        rows[o + 13] = slope(b);
        if (Math.max(Math.abs(a), Math.abs(b)) > BANK[K[i]] * 0.7) H[i] = GONE;
      }
    }
  });
  if (!there(cell)) return;
  const ox = cell.mid.x,
    oz = cell.mid.z;
  for (let i = 0; i < n; i++) {
    const o = i * ROW;
    rows[o] += ox;
    rows[o + 1] = H[i];
    rows[o + 2] += oz;
    rows[o + 14] = rows[o + 15] = 0;
  }
  const key = cell.key,
    name = '@road ' + key;
  const horns = [];
  for (let i = 0; i < n; i++)
    if (K[i] === LOUD) {
      const [x, y, z] = rows.subarray(i * ROW, i * ROW + 3),
        [E, N] = toCountry(x, z);
      horns.push({ E, N, y: y + 11 });
    }
  if (horns.length) masts.set(key, horns);
  for (const b of blocks) ((b.x += ox), (b.z += oz));
  if (cell.wild) (room(key, K, rows), floor(cell, K, rows, what));
  pile.set(key, { kinds: K, rows, blocks });
  hours.set(key, K, rows);
  sooner(() => {
    if (!there(cell)) return;
    const all = lift(hard, cell.mid.x, cell.mid.z, H, S / 2 + 30);
    solid.add(name, all);
    const more = hours.reserved(key),
      both = (a, b) => {
        if (!b.length) return a;
        const o = new Float32Array(a.length + b.length);
        return (o.set(a), o.set(b, a.length), o);
      };
    for (const f of hooks.stuff) f(key, { posts: both(all.posts, more.posts), boxes: both(all.boxes, more.boxes) });
  });
  const under = new Float32Array(lamps.length / 4); // the ground below each lamp
  if (lamps.length) {
    for (let i = 0; i < lamps.length; i += 4) {
      const x = lamps[i] + ox,
        z = oz - lamps[i + 1];
      under[i / 4] = high(x, z);
      lamps.set([x, under[i / 4] + lamps[i + 2], z], i);
    }
  }
  signs.set(
    key,
    words.map((w) => ({ ...w, key, x: w.x + ox, z: oz - w.y, slot: 0 })),
  );
  await frame();
  if (!there(cell)) return;
  // the lamps of those stands that are open, where they are after the scene has moved with the player
  const [gx, gz] = gone;
  const light = (list) => {
    if (!lamps.length) return;
    const on = [],
      pools = [];
    lampOf.forEach((s, i) => {
      if (s >= 0 && (!list[s].shown || list[s].down)) return;
      const l = lamps.subarray(i * 4, i * 4 + 4);
      if (s < 0 && strings.out(key, l[0], l[2])) return;
      const [x, z] = [l[0] + gone[0] - gx, l[2] + gone[1] - gz];
      if (l[3] > 0) on.push(x, l[1], z, l[3]); // coloured light is but a glow on the ground
      pools.push(x, l[1], z, l[3], under[i]);
    });
    addLamps(name, Float32Array.from(on));
    glow.light(key, Float32Array.from(pools));
  };
  stalls.set(key, stands, rows, light);
  company.set(key, K, rows);
  strings.set(key, K, rows, stalls.at(key), hour, () => light(stalls.at(key)));
  light(stalls.at(key));
  await string(cell, wires);
  stats.cells = done.size;
}
// things that are set end to end, with half their length
const LONG = KINDS.map((k) => ({ rail: 2, jersey: 1.5, kerb: 1, bridgeRail: 2, wallBlock: 1.5, wallIron: 1.5 })[k.name] || 0);
const slope = (d) => Math.max(-0.5, Math.min(0.5, d / 0.7));
// f(i) for every i below n, so many a frame
const slices = (n, size, f) =>
  new Promise((end) => {
    let i = 0;
    const go = () => {
      const t = performance.now();
      do for (const to = Math.min(n, i + size); i < to; i++) f(i);
      while (i < n && performance.now() - t < 1.5);
      stats.ms = Math.max(stats.ms, performance.now() - t);
      i < n ? sooner(go) : end();
    };
    sooner(go);
  });
// Wires from pole to pole, and over the edge of the cell to the last pole of the same line in the next one
function string(cell, wires) {
  const key = '@road ' + cell.key;
  return slices(wires.length, 1, (w) => {
    if (!there(cell)) return;
    const { how, c, pts } = wires[w],
      { ends } = done.get(cell.key),
      { x: ox, z: oz } = cell.mid;
    const line = [];
    for (let i = 0; i < pts.length; i += 4) {
      const x = pts[i] + ox,
        y = pts[i + 1] - oz;
      line.push([x, y, cell.wild ? cutLand(x, -y) : 0, pts[i + 2], pts[i + 3]]);
    }
    if (line.length > 1) cables.run(key, line, 0, c < 4.5 ? 1 : 0.75, how);
    for (const first of [true, false]) {
      const p = first ? line[0] : line.at(-1),
        q = first ? line[1] : line.at(-2);
      if (Math.max(Math.abs(p[0] - ox), Math.abs(p[1] + oz)) < S / 2 - 50) continue;
      const l = q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 1,
        me = {
          p,
          how,
          first,
          dx: q ? (p[0] - q[0]) / l : 0,
          dy: q ? (p[1] - q[1]) / l : 0,
          x: p[0] + O.x,
          y: p[1] - O.z,
          used: false,
        };
      let best = null,
        near = 62;
      for (const [k, d] of done)
        if (k !== cell.key)
          for (const e of d.ends) {
            if (e.used || e.how !== how || e.first === first) continue;
            const ex = e.x - me.x,
              ey = e.y - me.y,
              d = Math.hypot(ex, ey);
            if (d < near && d > 4 && (!q || (ex * me.dx + ey * me.dy) / d > 0.8) && (!e.dx || (ex * e.dx + ey * e.dy) / d < -0.8))
              [near, best] = [d, e];
          }
      if (best) {
        best.used = me.used = true;
        const other = [best.x - O.x, best.y + O.z, ...best.p.slice(2)];
        cables.run(key, first ? [other, p] : [p, other], 0, c < 4.5 ? 1 : 0.75, how);
      }
      ends.push(me);
    }
  });
}
export { stalls };

// for tests and pictures: set up, and nothing under way or wanted near the eye
export const isReady = () => ready,
  idle = () => ready && !busy && !wanted;
