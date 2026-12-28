// Grows the bodies of the animals off the page's own thread, one kind at a time, in the order they are asked for.
import { grow } from './flesh.js';
import { KINDS } from './kinds/index.js';
onmessage = ({ data: [id, slim] }) => {
  const A = grow(KINDS[id], undefined, slim),
    give = A.levels.flatMap((l) => Object.values(l).map((a) => a.buffer));
  postMessage({ id, A }, give);
};
