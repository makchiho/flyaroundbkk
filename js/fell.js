// Takes a shape that Bangkok's hand-made parts have put up (stay() or thin() in js/engine.js) out of the scene and off the graphics card, but
// leaves alone the way it is painted: many shapes share that, and making it anew would hold up the picture when they come back.
import { kill } from './engine.js';
const kept = { dispose() {} };
export function fell(o) {
  if (!o) return;
  for (const m of [o.a, o.b]) if (m) m.material = kept;
  kill(o);
  // away from Bangkok its shapes are not in the scene's list any more, and are still its children by name: the shadows go by that
  for (const m of [o.a, o.b]) if (m) m.parent = null;
}
