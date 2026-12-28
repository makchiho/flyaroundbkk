// node tools/test/oops.mjs : whatever goes wrong in a story, it is said what, in both languages (js/play/missions/engine.js, fail)
import assert from 'node:assert/strict';
import * as engine from '../../js/play/missions/engine.js';
const { OOPS } = engine,
  Run = Object.values(engine).find((c) => typeof c === 'function' && c.prototype?.fail && c.prototype?.retry);
assert(Run, 'the engine has a class that can fail');
let n = 0;
for (const why of [...Object.keys(OOPS), 'something new'])
  for (const step of [{}, { carry: 'soup' }, { carry: 'garland' }, { oops: { [why]: ['ไทย', 'its own words'] } }]) {
    const run = { step_: step, tries: 0, fails: 0, W: { cue() {} }, ui: {} };
    Run.prototype.fail.call(run, why);
    const { th, en } = run.ui.again;
    assert(th && en, `"${why}" with ${JSON.stringify(step)} says nothing`);
    if (step.oops) assert.equal(en, 'its own words');
    n++;
  }
// out of the vehicle the way leads back to it, not on along the road it was to be driven; and nobody is sent "back to the Number One"
for (const [by, say, far] of [
  ['flytuk', 'Back to Number One', 90],
  ['scooter', 'Back to the scooter', 90],
  ['scooter', 'Back to the scooter', 5000],
]) {
  const ui = { route: { E: 1, N: 2, by }, marks: [] },
    run = { ui, t: 0, m: {}, W: { me: { E: 0, N: 0, ride: null }, vehicle: Object.assign(() => {}, { where: () => ({ E: far, N: 0 }) }) }, mark: () => ui.marks.push(1) }; // prettier-ignore
  assert.equal(Run.prototype.aboard.call(run, { by }), false);
  assert.equal(ui.goal[1], say);
  if (far < 600)
    assert(ui.marks.length === 1 && ui.route?.by === 'foot' && ui.route.E === far, `off the ${by}: the way does not lead back`);
  else assert.equal(ui.route, null, 'far from it no way is shown that nobody can take');
}
console.log('oops ok:', n, 'ways to go wrong');
