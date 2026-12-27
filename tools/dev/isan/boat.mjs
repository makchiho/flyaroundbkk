// The long-tail boats of Sam Phan Bok in the game without the wait: moves the clock of the page to a moment of their timetable.
//   play.js … "js=return (await import('/NAME/tools/dev/isan/boat.mjs')).at(20)"   boat 0 has lain at the holes for 20 s (it leaves after 75)
//   … .skip(200)  200 s later;  … .say()  where the boats and the player are
import { clock } from '../../../js/play/online/clock.js';
import { standing } from '../../../js/th/index.js';
import { timetable } from '../../../js/th/sam-phan-bok/boat.js';
const plan = timetable(),
  now = Date.now.bind(Date);
let off = 0;
export function skip(s) {
  off += s * 1000;
  Date.now = () => now() + off;
  return say();
}
export const at = (t) => skip((((t - clock.time()) % plan.LAP) + plan.LAP) % plan.LAP);
export function say() {
  const P = [...standing.values()].find((p) => p.spec.id === 'sam-phan-bok'),
    r = (v) => Math.round(v * 10) / 10;
  return JSON.stringify({ rides: P?.rides?.length ?? 0, boats: [0, 1, 2].map((i) => Object.values(plan.where(clock.time(), i)).map(r)) }); // prettier-ignore
}
