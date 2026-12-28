// Islands without cars: what has a motor, serves one or speaks to a driver is taken out again there, whichever rule has set it.
import { KINDS } from './catalog.js';
import { ANY, ways } from '../../traffic/isles.js'; // the one list of such places
const HALF = 625; // of a cell
/** whether any part of the cell round this middle lies in a place without cars or motorbikes */
export const carless = (E, N) =>
  [[0, 0], [-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]].some(([x, y]) => ways(E + x, N + y) !== ANY); // prettier-ignore
const MOTOR = new Set('pickup fruitTruck caneTruck tractor carport scooter schoolRide gasRider iceTruck greenTruck scooterBox scooterBasket winStand tyreShop tyreBin bottleRack handPump coinPump pump totem apron shelter zebra signal signal2 signRound signWarn signSquare signStop signGive signBig chevron chevronL guide gantry shield stone jersey billboard'.split(' ')), // prettier-ignore
  BOARDS = new Set(['tourBoard', 'lightBox']),
  CARS = new Set(
    'pickup fruitTruck caneTruck carport signBig gantry shield stone jersey rail railEnd guide chevron chevronL cone billboard signal signal2'.split(
      ' ',
    ),
  ), // no place for these where only motorbikes go
  RIDES = new Set([0, 9]), // of the block `tour`: motorbikes for rent, taxis
  MENDED = new Set([11, 14]); // of the block `menu`: tyres, the motorcycle taxis
/** K, R: kinds and rows as furnish() of rules.js has them, W numbers a row; E, N: the middle of the cell. The same without all that, and what points into them set right */
export function without({ K, R, stalls, signs, lamps, lampOf }, W, E, N) {
  const at = new Map(),
    k = [],
    r = [];
  K.forEach((kind, i) => {
    const { name } = KINDS[kind];
    const go = ways(E + R[i * W], N - R[i * W + 2]);
    if (!go.trucks && CARS.has(name)) return;
    if (
      !go.bikes &&
      (MOTOR.has(name) || (BOARDS.has(name) && RIDES.has(R[i * W + 7])) || (name === 'aboard' && MENDED.has(R[i * W + 7])))
    )
      return;
    at.set(i, k.length);
    k.push(kind);
    for (let j = 0; j < W; j++) r.push(R[i * W + j]);
  });
  const stays = (l) => l.filter((s) => at.has(s.row)).map((s) => ({ ...s, row: at.get(s.row) })),
    open = new Map(),
    light = [],
    of = [];
  stalls.forEach((s, i) => at.has(s.row) && open.set(i, open.size));
  for (let i = 0; i < lamps.length / 4; i++) {
    const s = lampOf[i];
    if (s !== undefined && !open.has(s)) continue;
    if (s !== undefined) of[light.length / 4] = open.get(s);
    light.push(...lamps.slice(i * 4, i * 4 + 4));
  }
  return { K: k, R: r, stalls: stays(stalls), signs: stays(signs), lamps: light, lampOf: of };
}
