// The kit's one shader paints sixty materials, and a place may lay a skin of its own over it: the compiler of Windows works on that for half a
// minute. Three shaders, each for some of the materials, take it a third of that, and it works on them at once. So for Windows the triangles of
// a model are sorted by what they are made of, and each sort is drawn with its own shader. Elsewhere there is one sort: everything.
import { WIN } from '../../glsl.js';
import { KIND, TABLE } from './mats.js';
const kinds = Object.values(TABLE).map((t) => KIND[t.kind]);
const SOFT = ['gold', 'mirror', 'china', 'glass', 'lamp', 'neon', 'room', 'sign', 'cloth', 'leaf'].map((k) => KIND[k]);
// of each material: 0 stone, tiles, wood, earth; 1 what shines, glows or hangs; 2 water
const sortOf = kinds.map((k) => (k === KIND.water ? 2 : SOFT.includes(k) ? 1 : 0));
export const WATER = 2;
export const SORTS = WIN ? [0, 1, WATER] : [0];
/** the shader for the materials of one sort: every question whether it is another one is answered already, and what hangs on it falls away */
export function only(text, sort) {
  if (!WIN) return text;
  const mine = new Set(kinds.filter((k, i) => sortOf[i] === sort)),
    names = new Map([...text.matchAll(/^\s*#define (\w+) (\d+)\s*$/gm)].map(([, k, i]) => [k, +i])), // a skin may have names for them
    id = (w) => (/^\d+$/.test(w) ? +w : names.get(w)),
    out = (w) => sortOf[id(w)] !== undefined && sortOf[id(w)] !== sort;
  return text
    .replace(/\bid (==|!=) (\w+)\b/g, (t, is, w) => (out(w) ? String(is === '!=') : t))
    .replace(/\bIS\((\d+)\.\)/g, (t, k) => (mine.has(+k) ? t : 'false'))
    .replace(/\babs\(kind - (\d+)\.\) < \.5/g, (t, k) => (mine.has(+k) ? t : 'false'));
}
/** sorts the count corners from `from` on in the index; aC: colour and material of each corner. -> how many of each sort */
export function sorted(index, from, count, aC) {
  if (!WIN) return [count];
  const heaps = SORTS.map(() => []);
  for (let i = from; i < from + count; i += 3)
    heaps[sortOf[aC[index[i] * 4 + 3] & 127]].push(index[i], index[i + 1], index[i + 2]);
  let at = from;
  for (const h of heaps) for (const i of h) index[at++] = i;
  return heaps.map((h) => h.length);
}
