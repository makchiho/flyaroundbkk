// Where the stories let people stand and talk: the ground there stays free of whatever chance would put down.
import places from '../../play/missions/places.js';
const STAND = new Set(['side', 'path', 'field', 'beach', 'shore']),
  SPOTS = Object.values(places).filter((p) => STAND.has(p[2]));
/** those of a cell: [[x, y], ...] in metres from its middle ([E, N]), x east, y north; half: half its side */
export const standing = ([E, N], half) =>
  SPOTS.map((p) => [p[0] - E, p[1] - N]).filter(([x, y]) => Math.abs(x) < half + 2 && Math.abs(y) < half + 2);
