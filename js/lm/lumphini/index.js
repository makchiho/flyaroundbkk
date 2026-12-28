// Lumphini Park: 57 hectares of lakes, lawns and old trees between Silom and Wireless Road.
//   plan.js     outlines, trees, lamps and seats, from the map and measured crown heights     lay.js      reads them; heights, bridges
//   ground.js   the ground, the banks of the lakes, bridge decks and the cycle lane; land.js: their shapes     grove.js    the trees
//   yard.js     all shapes that are built off the page, in a worker
//   halls.js    the larger houses       pavilions.js  clock tower, salas, kiosks              works.js    bridges, gates, Green Mile, play
//   lake.js     fountains, swan boats, lizards, mist                                          life.js     runners, dancers, picnics
//   furniture.js lamps, seats, fence, lotus     make.js  walls and roofs     skin.js  how models are shown: near by, far away, in copies
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { addLamps } from '../../lights.js';
import * as ground from './ground.js';
import { grove } from './grove.js';
import { furnish } from './furniture.js';
import { lakes, lakesUpdate } from './lake.js';
import { people, lifeUpdate } from './life.js';
import { turf, turfUpdate } from './turf.js';
import { beams, beamsUpdate } from './light.js';
import { names, namesUpdate } from './names.js';
import { lights, setShores, level } from './lay.js';
import { ask, shop } from '../yard.js';
import { K, Quarter, distant, pickCopies, hideCopies } from './skin.js';
export const at = [1200, -1550];
export const range = 0;
export const replaces = [];
export const landmarks = [];
const quarters = [],
  small = () => E.Q.near < 2000;
let far = null,
  low = [], // what lies in or on the ground and is too fine to see from high up
  still = false;
function* build(o) {
  const few = small(),
    { trees } = o,
    lamps = lights();
  setShores(o.shores);
  yield* ground.paint(
    few,
    trees,
    lamps.map(([x, y, k]) => (k ? [x, y, 7, 0.75] : [x, y, 15, 1])),
  );
  yield ground.flat(o.flat);
  yield low.push(ground.lane(o.lane));
  yield low.push(ground.solid(o.solid));
  yield* grove(trees, few);
  yield;
  yield beams(trees, few);
  addLamps(
    'lumphini',
    lamps.map(([x, y, k]) => [x, level(x, y) + (k ? 0.85 : 4.3), -y, k ? 0.1 : 0.36]),
  );
  yield;
  // plain models first, then one part after the other in full
  far = distant(o.far);
  yield;
  for (const [i, q] of o.quarters.entries()) yield quarters.push(new Quarter(q.shape, q.tris, i));
  const { seats } = yield* furnish(few);
  yield;
  yield* lakes(few);
  yield;
  yield* people(o.Q, seats, trees, few);
  yield;
  turf(few);
  names();
  E.shadowsDirty();
}
export async function init(ctx) {
  still = !!ctx?.still;
  // the lakes mirror their trees
  E.setRiver([
    [1000, -1350],
    [1250, -1500],
    [1400, -1750],
  ]);
  const go = (o) => {
    const it = build(o),
      step = () => it.next().done || later(step);
    still ? later(step) : step();
  };
  if (still) go((await shop('lumphini')).park());
  else ask('lumphini', 'park', [], at, go);
}
export function update(dt, eye) {
  if (!far) return;
  K.v = small() ? 0.55 : 1;
  // metres from the edge of the park
  const d = Math.hypot(Math.max(0, Math.abs(eye.x - 1190) - 430), eye.y, Math.max(0, Math.abs(eye.z - 1550) - 420)),
    here = d < 900 * K.v;
  for (const o of low) o.a.visible = here;
  for (const q of quarters) q.update(eye, dt, still);
  if (d < 1100) pickCopies(eye);
  else hideCopies();
  lakesUpdate(dt, eye, here);
  lifeUpdate(dt, eye, here);
  namesUpdate(eye);
  turfUpdate(eye, here);
  beamsUpdate(eye, here);
}
