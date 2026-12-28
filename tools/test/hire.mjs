// node tools/test/hire.mjs: questions about the land put to the one worker that holds it (js/land/hire.js) are answered as if one had looked oneself, to
// the last digit; and whoever finds nobody, or one that goes away in the middle, does the work himself
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
globalThis.fetch = async (u) => {
  try {
    return new Response(readFileSync(fileURLToPath(String(u).split('?')[0])));
  } catch {
    return new Response(null, { status: 404 });
  }
};
const { party, points, asked } = await import('../../js/land/hire.js'),
  H = await import('../../js/land/height.js'),
  { look } = await import('../../js/th/roadside/terrain.js'),
  { ready, knot } = await import('../../js/th/transit/grade.js'),
  { readLines } = await import('../../js/th/transit/lines.js'),
  { geo } = await import('../../js/land/frame.js');
const read = async (n) => (await fetch(new URL('../../js/th/transit/data/' + n, import.meta.url))).arrayBuffer(),
  wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
// as if between two workers: nothing but copies
const cell = () => {
  const [E, N] = geo(98.2965, 7.8965);
  return {
    mid: [E, N],
    boxes: Float32Array.from([10, 20, 12, 8, 0.3, 5, 0, -80, 40, 9, 9, 1, 4, 2]),
    floors: Float32Array.from([1, 3]),
    bars: [1, 2],
    roads: [
      { x: [-300, -100, 200], y: [0, 40, 90], g: [2, 2, 3], w: 6, c: 3 },
      { x: [0, 1], y: [0, 1], w: 6, c: 3 },
    ],
  };
};
const mine = await look(cell());
{
  const a = party(BroadcastChannel),
    b = party(BroadcastChannel);
  a.offer({ survey: look, points: (l) => points(l, H), bad: () => Promise.reject(new Error('on purpose')) }, true);
  let own = 0;
  const theirs = await b.hire('survey', cell(), () => own++);
  assert.equal(own, 0, 'somebody else did it');
  assert(isDeepStrictEqual(structuredClone(theirs), structuredClone(mine)), 'a cell seen by another is the same');
  const warn = console.warn;
  console.warn = () => 0;
  assert.equal(await b.hire('bad', 0, () => 'own'), 'own', 'what goes wrong there is done here');
  console.warn = warn;
  a.close();
  b.close();
}
{
  // several workers for the land: at once by oneself
  const a = party(BroadcastChannel),
    b = party(BroadcastChannel);
  a.offer({ survey: look }, false);
  await wait(50);
  const t = Date.now();
  assert.equal(await b.hire('survey', cell(), () => 'own'), 'own');
  assert(Date.now() - t < 200, 'nobody is waited for');
  a.close();
  b.close();
}
{
  // nobody there, and then somebody
  const b = party(BroadcastChannel),
    t = Date.now();
  assert.equal(await b.hire('x', 0, () => 'own'), 'own');
  assert(Date.now() - t < 2500, 'not long');
  const a = party(BroadcastChannel);
  a.offer({ x: (d) => d + 1 }, true);
  await wait(50);
  assert.equal(await b.hire('x', 1, () => 'own'), 2, 'who comes later is asked too');
  a.close();
  // it has gone without a word
  const s = Date.now();
  assert.equal(await b.hire('x', 1, () => 'own'), 'own');
  assert(Date.now() - s < 25000);
  b.close();
}
// with locks: one that is too busy to say a word is found all the same, and one that has gone is not waited for
{
  const held = [],
    locks = {
      query: async () => ({ held: held.map((name) => ({ name })) }),
      request: async (name, _, f) => (held.push(name), await f(), held.splice(held.indexOf(name), 1)),
    },
    a = party(BroadcastChannel, locks);
  a.offer({ x: (d) => d + 1, never: () => new Promise(() => 0) }, true);
  const b = party(BroadcastChannel, locks);
  setTimeout(() => {
    const t = Date.now();
    while (Date.now() - t < 2500);
  });
  assert.equal(await b.hire('x', 1, () => 'own'), 2, 'a busy one is found');
  const t = Date.now(),
    p = b.hire('never', 1, () => 'own');
  await wait(100);
  a.close();
  assert.equal(await p, 'own');
  assert(Date.now() - t < 5000, 'one that has gone is not waited for');
  b.close();
}
// rails: the knots of two lines, asked in one go, are those of js/th/transit/grade.js
const L = await readLines(read);
let n = 0;
for (const id of ['north', 'south']) {
  const l = L.find((q) => q.id === id);
  await l.load(read);
  const list = Array.from({ length: 60 }, (_, i) => Math.floor((i * l.len) / 100 / 61)),
    f = async (i, h) => (await ready(l, i, h), knot(l, i, h)),
    got = await asked(list, f, () => H);
  for (const [k, i] of list.entries()) assert.equal(got[k], await f(i, H), `${id}, knot ${i}`);
  n += list.length;
}
console.log(`hire ok: a cell, ${n} knots`);
process.exit(0);
