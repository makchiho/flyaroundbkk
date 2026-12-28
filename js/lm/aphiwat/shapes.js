// The shapes of the station. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Mk, names } from './kit.js';
import { world, ANG } from './plan.js';
import { here } from './shape.js';
import * as hall from './hall.js';
import * as wings from './wings.js';
import * as decks from './decks.js';
import * as inside from './inside.js';
import * as foyer from './foyer.js';
import * as yard from './yard.js';
import * as fine from './fine.js';
import * as standing from './standing.js';
import { STOCK, plain, slab } from './trains.js';
import { FADE, WAGONS } from './reach.js';
import { ballOfBox } from '../ready.js';
import { all } from '../steps.js';
const { row } = yard,
  kit = () => here(new Mk()),
  put = (s, y, t, yaw = 0, size, kind = 0, colour = 0xffffff, seed = 0) => {
    const [x, n] = world(s, t);
    return row(x, y, -n, ANG + yaw, kind, colour, seed, size);
  },
  model = (f) => {
    const b = new Mk();
    f(b);
    return b.raw();
  };
// Long things are cut into pieces of `size` metres, which share their corners, so that only those in reach are drawn
function pieces(o, size) {
  const I = o.i,
    P = o.a.position[0],
    by = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const k = I[i] * 3,
      key = Math.round(P[k] / size) + '_' + Math.round(P[k + 2] / size);
    by.has(key) || by.set(key, []);
    by.get(key).push(I[i], I[i + 1], I[i + 2]);
  }
  o.pieces = [...by.values()].map((J) => ({ i: Uint32Array.from(J), ball: ballOfBox(P, J) }));
}
/** signs: where each stands on the sheet of letters. near, copies: [what, how], as stage.js takes them */
export function station(signs) {
  Object.assign(names, signs);
  const o = { count: {}, near: [], copies: [] },
    { count } = o,
    showNear = (b, how) => {
      if (!b.i) return;
      const q = b.raw();
      if (how?.size) pieces(q, how.size);
      o.near.push([q, how]);
    },
    // steps: [[model, from, to, casts a shadow], ...] in metres from the eye
    copies = (rows, steps, how) => {
      if (!rows.length) return;
      const solid = how.shade === false ? null : model(steps.at(-1)[0]);
      o.copies.push([{ rows: Float32Array.from(rows), solid, steps: steps.map(([f, ...r]) => [model(f), ...r]) }, how]);
    };
  const b = kit(),
    lod = kit();
  hall.far(b);
  wings.far(b);
  decks.far(b);
  yard.far(b);
  count.far = b.tris;
  o.far = b.raw();
  hall.lod(lod);
  wings.lod(lod);
  decks.lod(lod);
  count.lod = lod.tris;
  o.lod = lod.raw();
  const n = kit();
  for (const f of [fine.near, inside.near, foyer.near, yard.near]) {
    const it = f(n);
    if (it) all(it);
  }
  count.near = n.tris;
  showNear(n);
  const piers = kit();
  decks.near(piers);
  count.piers = piers.tris;
  showNear(piers, { size: 600, name: 'piers' });
  const bed = new Mk(),
    steel = new Mk();
  all(yard.tracks(bed, steel));
  count.tracks = bed.tris + steel.tris;
  yard.rakes(bed);
  yard.pavement(bed);
  showNear(bed, { reach: [2400, 3000], shade: false, name: 'beds' });
  showNear(steel, { reach: [110, 170], shade: false, size: 1100, name: 'rails' });
  const stock = {};
  yard.wagons(stock);
  standing.standing(stock);
  // near by every kind has its model; further off all share two plain ones
  const round = [],
    square = [];
  for (const kind in stock) {
    const R = stock[kind],
      s = STOCK[kind].L / 19.8;
    // goods wagons borrow the plainest livery
    if (kind === 'van' || kind === 'flat' || kind === 'tank') for (let i = 7; i < R.length; i += 12) R[i] = 9;
    copies(R, [[STOCK[kind].near, 0, 220]], { name: 'aphiwat ' + kind });
    for (let i = 0; i < R.length; i += 12) {
      const r = R.slice(i, i + 12);
      r[4] = s;
      (kind === 'tank' ? round : square).push(...r);
    }
    count[kind] = R.length / 12;
  }
  copies(
    round,
    [
      [plain(true), 220, 640, false],
      [slab(true), 640, WAGONS, false],
    ],
    { name: 'aphiwat tanks far' },
  );
  copies(
    square,
    [
      [plain(false), 220, 640, false],
      [slab(false), 640, WAGONS, false],
    ],
    { name: 'aphiwat wagons far' },
  );
  copies([...inside.PILLARS, ...foyer.PILLARS].flatMap(([s, t, y, h]) => put(s, y, t, 0, [0.72, h, 0.72], 16)), [[(b) => inside.pillar(b, 8), 0, 330]], { name: 'aphiwat pillars', shade: false }); // prettier-ignore
  copies(wings.COLUMNS.flatMap(([s, t, h]) => put(s, 0.3, t, 0, [0.95, h, 0.95])), [[inside.pillar, 0, FADE[1]]], { name: 'aphiwat columns' }); // prettier-ignore
  copies(
    standing.LAMPS.flatMap(([s, t, a]) => put(s, 0, t, a)),
    [[fine.lamp, 0, 420]],
    { name: 'aphiwat lamps' },
  );
  copies(yard.stops().flatMap(([x, y, a]) => row(x, 0.05, -y, a, 0, 0xffffff, 0)), [[yard.stop, 0, 240]], { name: 'aphiwat stops', shade: false }); // prettier-ignore
  const wires = new Mk(),
    masts = [];
  for (const [P, side, a, c] of standing.WIRED) decks.overhead(wires, P, side, (x, y, h, yaw) => masts.push(...row(x, h, -y, yaw, 0, 0xffffff, 0)), a, c); // prettier-ignore
  count.wires = wires.tris;
  showNear(wires, { reach: [200, 300], shade: false, size: 1100, name: 'wires' });
  copies(masts, [[fine.catenary, 0, 520]], { name: 'aphiwat masts', shade: false });
  return o;
}
