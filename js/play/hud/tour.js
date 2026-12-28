// Something to do for whoever flies: the nearest place worth seeing, by name, "Fly to Wat Arun" with how far it is, and a mark over it. Reached,
// it says in one line what that is, and a little later names the next one. Quiet while a story runs or one has chosen a goal oneself.
//   next(me, seen)   which one, from a point and a heading: known.js's entry or null (pure, for tools/test/tour.mjs)
//   tour.tick(me, on, dt)   ten times a second    tour.task()   what stands at the side    tour.marks()   what stands in the world
import { known } from './known.js';
import { t, own, metres } from './say.js';
const { hypot, sin, cos, min, max } = Math,
  NEAR = 700, // closer than that one is there already
  FAR = 30000,
  REST = 11; // seconds to look at a place before the next one is named
// stations and airports are no sights from above, and nobody is sent low over the Grand Palace
const SIGHTS = known.filter((p) => p.famous && !/[sa]/.test(p.kind) && p.id !== 'grand-palace');
/** So close that one is there: a hill or an island is larger than a temple */
export const reach = (p) => max(260, min(700, p.size / 2));
export function next(me, seen = new Set()) {
  let best = null,
    least = 1 / 0;
  for (const p of SIGHTS) {
    if (seen.has(p.id)) continue;
    const x = p.E - me.E,
      y = p.N - me.N,
      d = hypot(x, y);
    if (d > FAR || d < NEAR) continue;
    // what lies ahead comes before what one would have to turn round for
    const c = d * (1.5 - (0.5 * (x * sin(me.yaw) + y * cos(me.yaw))) / d);
    if (c < least) ((least = c), (best = p));
  }
  return best;
}
export function begin({ S }) {
  const seen = new Set();
  let goal = null,
    far = 0,
    rest = 9, // the page is still saying how one steers
    off = false,
    on = false;
  const name = (p) => own([p.name, p.th]);
  return {
    tick(me, may, dt) {
      on = may && !off;
      if (!on) return;
      if (goal) {
        const d = hypot(goal.E - me.E, goal.N - me.N);
        if (d < reach(goal)) {
          seen.add(goal.id);
          S.line(t('flown_to', { name: name(goal), line: own(goal.line) }), 7);
          ((goal = null), (rest = REST));
        } else if (d > far + 2500)
          goal = null; // they fly somewhere else: what is near there?
        else far = min(far, d);
        return;
      }
      if ((rest -= dt) > 0) return;
      rest = 3;
      goal = next(me, seen);
      if (goal) far = hypot(goal.E - me.E, goal.N - me.N);
    },
    task: (me) =>
      on && goal
        ? { title: t('fly_to', { name: name(goal) }), words: metres(hypot(goal.E - me.E, goal.N - me.N)), quit: t('no_goal'), leave: () => ((off = true), (goal = null)) } // prettier-ignore
        : null,
    marks: () => (on && goal ? [{ E: goal.E, N: goal.N, h: 60, kind: 'go', words: [goal.name, goal.th], note: '' }] : []),
  };
}
