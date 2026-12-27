// Manners of a temple, for the crowd that js/mod/people.js lays out and for tools/test/temple.mjs. Plain numbers, Node as well.
//
//   modest(row)          -> the twelve numbers of the wardrobe with shoulders and knees covered, no hat, no dark glasses, no bag, no shoes
//   visitor(r, role)     -> twelve numbers for somebody in a hall: grown, never a monk, the hands folded
//   places(r, n, radius, facing) -> [[east, north, facing], ...] where n people kneel: in loose rows, all with their face to the image and so their feet away from it
//   apart(rows, roles, again)    whoever stands within reach of a monk and is a woman: he is somebody else then, again(i) gives his new numbers
import { read, redress, dressFor } from './cast.js';
import { ACT } from '../../traffic/wardrobe-acts.js';
import { number as N } from '../../traffic/figure.js';

const { hypot, sin, cos, ceil, sqrt, floor, max } = Math,
  part = (x, from, size) => floor(x / from) % size,
  W = 24;
export const KNEELS = 8, // js/traffic/gait.js: the pose of somebody on their knees
  REACH = 1.7, // metres: nearer than this nobody stands beside a monk who is a woman
  ROOM = 0.95; // between two who kneel
const BARE = new Set(['none', 'cap']), // sleeves that leave the shoulder free
  SHORT = new Set(['slim', 'hose', 'shorts', 'brief', 'cropped']),
  HIGH = new Set(['pencil', 'aline', 'mini', 'midi', 'pleats']),
  key = (kind, i) => Object.keys(N[kind]).find((k) => N[kind][k] === i);
/** what somebody has on arms, legs and feet */
export const worn = (row, at = 0) => ({
  ...read(row, at),
  arm: key('arm', part(row[at + 1], 1, 8)),
  leg: key('leg', part(row[at + 1], 1024, 16)),
  foot: key('foot', part(row[at + 1], 262144, 8)),
});
export function modest(row) {
  const q = worn(row),
    o = { foot: 'bare', wear: 0 };
  if (q.hair !== 'scarf') o.hat = 0;
  if (['singlet', 'bodice', 'slipped', 'open'].includes(q.trunk)) o.trunk = 'loose';
  if (BARE.has(q.arm) || o.trunk) o.arm = q.arm === 'long' || q.arm === 'rolled' ? q.arm : 'tee';
  if (HIGH.has(q.skirt)) o.skirt = 'sarong';
  else if (q.skirt === 'seat' && (SHORT.has(q.leg) || q.leg === 'bare')) o.leg = 'wide';
  row = redress(row, o);
  row[2] += 63 - part(row[2], 1, 64) - 1048576 * part(row[2], 1048576, 2); // bags stand by the door with the shoes, no sunshade
  return row;
}
export const covered = (row, at = 0) => {
  const q = worn(row, at);
  return !BARE.has(q.arm) && !HIGH.has(q.skirt) && !(q.skirt === 'seat' && (SHORT.has(q.leg) || q.leg === 'bare')) && !['singlet', 'bodice', 'open'].includes(q.trunk); // prettier-ignore
};
export function visitor(r, role) {
  if (!role || ['monk', 'school', 'beach', 'surfer', 'diver', 'football', 'fisher'].includes(role)) role = 'walker';
  for (let i = 0; ; i++) {
    const row = dressFor(r, i < 12 ? role : 'giver', 'stand', ACT.clasp),
      q = read(row);
    if ((q.years >= 8 && q.head !== 'child' && q.hair !== 'scarf' && q.trunk !== 'robe' && q.skirt !== 'pleats') || i > 40) return modest(row);
  }
}
export function places(r, n, radius, facing) {
  // rows square to the way they look, the first one a little emptier; the middle of the aisle stays free
  const wide = max(2, ceil(sqrt(n * 1.6))),
    step = Math.min(1.3, max(ROOM, (2 * radius) / wide)),
    ahead = [cos(facing), sin(facing)],
    list = [];
  for (let i = 0; i < n; i++) {
    const row = floor(i / wide),
      many = Math.min(wide, n - row * wide),
      side = ((i % wide) - (many - 1) / 2) * step + (row % 2) * 0.2 + (r() - 0.5) * 0.12,
      back = row * 1.25 + (r() - 0.5) * 0.2 - 0.5;
    list.push([-ahead[1] * side - ahead[0] * back, ahead[0] * side - ahead[1] * back, facing + (r() - 0.5) * 0.12]);
  }
  return list;
}
const monk = (o, i) => read(o, i + 12).trunk === 'robe',
  woman = (o, i) => read(o, i + 12).fem > 0.5;
/** two rows of a crowd are within reach of each other: both stand or sit, or they walk side by side */
export const near = (o, i, j) =>
  o[i + 10] > 1.5
    ? o[j + 10] > 1.5 && hypot(o[i] - o[j], o[i + 2] - o[j + 2]) < REACH && Math.abs(o[i + 1] - o[j + 1]) < 1.5
    : o[j + 10] < 0.5 && o[i + 3] === o[j + 3] && o[i] === o[j] && o[i + 2] === o[j + 2];
export function apart(o, again) {
  // whoever comes in his place may be a woman beside the next monk: once more, until nobody changes. There are fewer monks each time
  for (let more = true; more;) {
    more = false;
    for (let i = 0; i < o.length; i += W) {
      if ((o[i + 10] > 0.5 && o[i + 10] < 1.5) || !monk(o, i)) continue;
      for (let j = 0; j < o.length; j += W)
        if (j !== i && woman(o, j) && !monk(o, j) && near(o, i, j)) {
          const d = again(i);
          for (let k = 0; k < 12; k++) o[i + 12 + k] = d[k];
          more = true;
          break;
        }
    }
  }
  return o;
}
