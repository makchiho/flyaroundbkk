// Where a street has a kerb, grass and pillars down its middle, the lane next to them lies further out than the map says, which knows only the
// middle of the whole street. How many metres to the left the drawn way has to move so that a vehicle has room beside it.
//   kind(E, N)   what the ground is made of there; E, N: a point of the way; lx, ly: a step of one metre to the left
export const ROOM = 1.7, // from the way to the kerb on its right
  MOST = 4.5,
  OUT = 1.1, // and to its left edge
  BACK = 2.5;
export function clear(kind, E, N, lx, ly) {
  const road = (d) => kind(E + lx * d, N + ly * d) === 'asphalt';
  // a road narrower than others of its kind, up a mountain: back towards its middle until there is asphalt under the outer wheels, too
  if (road(-ROOM)) {
    if (!road(OUT)) for (let d = 0.5; d <= BACK; d += 0.5) if (road(OUT - d)) return -d;
    return 0;
  }
  // no road further out either: a bridge, a yard, a street of concrete. Then it stays where it is
  for (let d = 0.5; d <= MOST; d += 0.5) if (road(d - ROOM)) return road(d) && road(d + 0.8) ? d : 0;
  return 0;
}
