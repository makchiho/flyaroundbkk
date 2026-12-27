// Which places of the missions lie on land tiles that this workshop does not have (th-samples holds a part of the country):
// what is seen or measured there is made from the coarse squares and says nothing: node tools/dev/missions/lacking.mjs
import { existsSync } from 'node:fs';
import P from '../../../js/play/missions/places.js';
import { TILE, WEST, SOUTH } from '../../../js/land/files.js';
export const lacks = (name) => {
  const t = Math.floor((P[name][0] - WEST) / TILE) + '_' + Math.floor((P[name][1] - SOUTH) / TILE);
  return existsSync(new URL(`../../../th/land/g/${t}.png`, import.meta.url)) ? null : t;
};
if (import.meta.filename === process.argv[1]) {
  const by = {};
  for (const k in P) if (lacks(k)) (by[lacks(k)] ??= []).push(k);
  for (const t in by) console.log(t, by[t].join(' '));
  console.log(Object.keys(by).length, 'tiles are not here');
}
