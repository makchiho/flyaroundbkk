// Why does a place not get on? What waits in the queue, whose it is, and what the place says of itself. For play.js:
//   js=return (await import('/NAME/tools/dev/isan/stuck.mjs')).stuck()
import * as hooks from '../../../js/hooks.js';
import { standing } from '../../../js/th/index.js';
export const stuck = () => {
  const eye = window.B.E.camera.position, jobs = hooks.jobs.slice(0, 5).map((j) => [j.of, String(j.f).replace(/\s+/g, ' ').slice(0, 90)]); // prettier-ignore
  return JSON.stringify({ left: hooks.queue().left, rest: hooks.apart.reach, work: hooks.atWork(), jobs, places: [...standing].map(([k, o]) => [k, o.state, o.passed, hooks.places.get('th:' + k)]), eye: [eye.x, eye.z] }); // prettier-ignore
};
