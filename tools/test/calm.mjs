// While a scene of the story is on nothing of the city is built, and afterwards all of it, in its old order: node tools/test/calm.mjs
import './dummy/files.mjs';
import assert from 'node:assert/strict';
const { calm, buildLater, later, from, runJobs, jobs, load, room, told } = await import('../../js/hooks.js');
const did = [],
  ask = (name, of) => (of ? from(of, () => later(() => did.push(name))) : later(() => did.push(name))),
  run = () => runJobs(50);
ask('street 1');
ask('temple 1', 'th:temple');
ask('temple 2', 'th:temple');
ask('street 2');
buildLater(true);
buildLater(true); // twice does no harm
run();
assert.deepEqual(did, [], 'what waited before the curtain rose is not done behind it');
ask('coat');
ask('market 1', 'th:market');
ask('temple 3', 'th:temple');
run();
assert.deepEqual(did, ['coat'], 'clothes are, places are not');
calm.dark = true;
run();
assert.deepEqual(did, ['coat', 'market 1'], 'in the dark a place is, unless older work of its own lies aside');
calm.dark = false;
buildLater(false);
buildLater(false);
run();
assert.equal(jobs.length, 0, 'nothing is forgotten');
assert.deepEqual(did.filter((n) => n.startsWith('temple')), ['temple 1', 'temple 2', 'temple 3'], 'in its old order'); // prettier-ignore
assert.deepEqual(did.filter((n) => n.startsWith('street')), ['street 1', 'street 2']); // prettier-ignore
assert.ok(calm.over > 0 && !calm.on);
// building gets what a picture has left, and never nothing
const after = (ms, built) => {
  for (let i = 0; i < 100; i++) ((load.jobs = built), told(ms));
  return room();
};
assert.ok(after(5, 0) > 8, 'an easy picture has much room');
assert.ok(after(11, 6) > 8, 'what was built in it does not count as its own');
assert.equal(after(30, 0), 2.5, 'a full one next to none');
assert.equal(after(900, 0), 2.5);
console.log('calm ok');
process.exit(0);
