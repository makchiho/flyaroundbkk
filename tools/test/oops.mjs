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
console.log('oops ok:', n, 'ways to go wrong');
