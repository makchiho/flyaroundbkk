// For play.js, at the rocket feast of Yasothon:  js=return (await import('/isan/tools/dev/isan/rockets.mjs')).state()
//   feast()    it is the day of the feast, whatever the date      at(T)   second T of the 810 at the ramp (times.js; fires at 0, 165, 330, 495 = the one that stays)
//   hold(T)  the same, and it stands still there
//   come()     as the card of the map does it                     state() what is going on, and where the player stands
const get = (p) => import(new URL('../../../js/' + p, import.meta.url).href);
export const feast = async () => ((await get('th/yasothon-rockets/day.js')).force.on = true);
export async function at(T) {
  const { clock } = await get('play/online/clock.js');
  (await get('th/yasothon-rockets/times.js')).start(clock.time(), T);
  return T;
}
/** the ramp stands still at second T, however slow the pictures come; null: it goes on */
let still = 0;
export async function hold(T) {
  const { clock } = await get('play/online/clock.js'),
    { start } = await get('th/yasothon-rockets/times.js'),
    n = ++still;
  const f = () => n === still && T !== null && (start(clock.time(), T), requestAnimationFrame(f));
  f();
  return T;
}
export const come = async () => void (await get('th/lanna/evening.js')).go('yasothon').then((r) => (window.WENT = r));
export async function state() {
  const { clock } = await get('play/online/clock.js'),
    times = await get('th/yasothon-rockets/times.js'),
    way = await get('th/yasothon-rockets/way.js'),
    { here } = await get('sky/index.js'),
    P = (await get('th/index.js')).standing.get('yasothon-rockets'),
    b = (await get('play/walk.js')).body,
    T = times.now(clock.time());
  const local = P?.toLocal(b.x, b.z).map((v) => +v.toFixed(1)),
    wagon = way.lane(way.head(clock.time())[0]).map(Math.round);
  return JSON.stringify({ went: window.WENT, day: here.day, state: P?.state, local, wagon, T: Math.round(T), ...times.fire(T) });
}
