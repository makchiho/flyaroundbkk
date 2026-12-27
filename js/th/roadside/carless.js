// Islands without cars: what has a motor, serves one or speaks to a driver is taken out again there, whichever rule has set it.
import { KINDS } from './catalog.js';
// east, north, radius, in kilometres of the country
const ISLANDS = [
  [-191, -665, 8], // Phi Phi Don and Phi Phi Leh
];
export const carless = (E, N) => ISLANDS.some(([e, n, r]) => Math.hypot(E / 1000 - e, N / 1000 - n) < r);
const MOTOR = new Set('pickup fruitTruck caneTruck tractor carport scooter scooterBox scooterBasket winStand tyreShop tyreBin bottleRack handPump coinPump pump totem apron shelter zebra signal signal2 signRound signWarn signSquare signStop signGive signBig chevron chevronL guide gantry shield stone jersey billboard'.split(' ')), // prettier-ignore
  BOARDS = new Set(['tourBoard', 'lightBox']),
  RIDES = new Set([0, 9]); // of the block `tour`: motorbikes for rent, taxis
/** K, R: kinds and rows as furnish() of rules.js has them, W numbers a row. The same without all that, and what points into them set right */
export function without({ K, R, stalls, signs, lamps, lampOf }, W) {
  const at = new Map(),
    k = [],
    r = [];
  K.forEach((kind, i) => {
    const { name } = KINDS[kind];
    if (MOTOR.has(name) || (BOARDS.has(name) && RIDES.has(R[i * W + 7]))) return;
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
