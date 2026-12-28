// The old town: Golden Mount and Wat Saket (mount.js); Loha Prasat, Wat Thepthidaram, Mahakan fort (loha.js); Wat Suthat, Giant Swing, City Hall
// square (suthat.js); Democracy Monument (demo.js) and the blocks along its avenue (avenue.js).
// Own meshes: mk.js draws, halls.js knows temple architecture, models.js holds what is repeated, mat.js the surfaces, stage.js what is shown when.
import { later } from '../../hooks.js';
import { plant } from '../../trees.js';
import { camera } from '../../engine.js';
import { sheets } from './art.js';
import { tArt } from './mat.js';
import { showFar, showNear, showCopies, rest, watch } from './stage.js';
import { footing, C as HILL, TURN } from './mount.js';
import { avenue } from './avenue.js';
import { PAUSE, inOrder } from '../steps.js';
import { ask, shop } from '../yard.js';
import { grounds, lights } from './grounds.js';
export const at = [-2880, 1060];
export const range = 1500;
export const replaces = ['Golden Mount', 'Loha Prasat', 'Wat Suthat', 'Giant Swing', 'Democracy Monument'];
export const landmarks = [];
// height of the hill under a place in the world
const ground = (x, z) => {
  const c = Math.cos(TURN),
    s = Math.sin(TURN),
    e = x - HILL[0],
    n = -z - HILL[1];
  return footing(e * c + n * s, e * s - n * c);
};
function* build(o) {
  yield* sheets((t) => (tArt.value = t));
  for (const q of o.near) yield showNear(q);
  yield showFar(o.far, o.lod);
  yield* showCopies(o.copies);
  yield plant('golden mount', o.onHill, { ground, far: 7000 });
  plant('old town', o.flat);
  rest();
}
export async function init(ctx) {
  const go = (o) => {
    const it = build(o),
      step = () => !it.next().done && later(step);
    later(step);
  };
  if (ctx?.still) go((await shop('oldtown')).town());
  else ask('oldtown', 'town', [], at, go);
}
export const update = (dt, eye) => watch(eye, camera);
export default (k) => inOrder(k, fine(k));
function* fine(k) {
  yield* grounds(k);
  lights(k);
  yield PAUSE;
  yield* avenue(k);
}
