// Krung Thep Aphiwat Central Terminal, the depot beside it and the viaducts that lead to it.
// plan.js holds the measures, hall.js the roof and walls, wings.js the colonnades, decks.js the viaducts, inside.js the platforms,
// yard.js the depot, trains.js the rolling stock, fine.js and life.js what is seen close by; stage.js decides what is drawn when.
import { from, later } from '../../hooks.js';
import { camera, hour, shadowsDirty } from '../../engine.js';
import { steps } from '../../lightmap.js';
import { ask, shop } from '../yard.js';
import { lettering, letters, uHour } from './mat.js';
import { names } from './kit.js';
import { O } from './plan.js';
import * as life from './life.js';
import { showFar, showLod, showNear, copies, rest, watch } from './stage.js';
export const at = O;
export const range = 1400;
export const replaces = ['Krung Thep Aphiwat Station'];
export const landmarks = [];
const kit = () => here(new Mk());
export const count = {};
function* build(o) {
  Object.assign(count, o.count);
  showFar(o.far);
  yield;
  showLod(o.lod);
  yield;
  for (const [q, how] of o.near) yield showNear(q, how);
  for (const [q, how] of o.copies) yield copies(q, how);
  life.vehicles();
  yield;
  yield* life.people();
  yield;
  life.green();
  yield;
  life.light();
  shadowsDirty();
  rest();
}
export async function init(ctx) {
  await lettering();
  known = true;
  if (ctx?.still) for (const _ of build((await shop('aphiwat')).station(names)));
  else from('aphiwat', () => ask('aphiwat', 'station', [names], O, (o) => steps(build(o))));
}
let known = false, // the places on the sheet of letters
  painted = false;
export function update(dt, eye) {
  uHour.value = hour % 12;
  if (known && !painted && Math.hypot(eye.x - O[0], eye.z + O[1], eye.y) < 4000) {
    painted = true;
    later(letters);
  }
  watch(eye, camera);
}
