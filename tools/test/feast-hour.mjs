// node tools/test/feast-hour.mjs : the day of a feast (js/th/lanna/evening.js) that came with a story. When one goes on from there into another
// story, the feast takes its date back and leaves the hour alone: the other story has set its own by then. Without a story the old hour comes back.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const w = (globalThis.world = {
  hour: 9,
  day: 9858,
  follow: false,
  play: { me: { x: 0, z: 0 }, mode: 'foot', tell() {}, on() {} },
});
const fake = (code) => 'data:text/javascript,' + encodeURIComponent('const w = globalThis.world;' + code);
const FAKES = [
  [/\/engine\.js$/, fake('export let hour = w.hour; export const following = () => w.follow; export const setHour = (h) => ((hour = w.hour = h)); export const setDay = (d) => ((w.day = d)); export const followClock = (f, h) => ((w.follow = f), (hour = w.hour = h));')], // prettier-ignore
  [/\/play\/index\.js$/, fake('export const play = w.play;')],
  [/\/sky\/index\.js$/, fake('export const here = { get day() { return w.day; } };')],
  [/\/yipeng\.js$/, fake('export const fullMoon = () => 9800;')],
  [/\/(feast|day)\.js$/, fake('export const next = () => 9700;')],
];
registerHooks({
  resolve: (s, c, next) => {
    const f = FAKES.find(([r]) => r.test(s));
    return f ? { url: f[1], format: 'module', shortCircuit: true } : next(s, c);
  },
});
const { go, evenings, now } = await import('../../js/th/lanna/evening.js'),
  { toScene } = await import('../../js/land/frame.js'),
  wait = (s) => new Promise((f) => setTimeout(f, s * 1000)),
  { E, N } = evenings['dan-sai'],
  stand = (e, n) => ([w.play.me.x, w.play.me.z] = toScene(e, n));
for (const next of [true, false]) {
  Object.assign(w, { day: 9858, follow: false });
  (await import('../../js/engine.js')).setHour(9);
  stand(E, N);
  w.play.story = { run: { id: 'side/loei' } };
  assert(await go('dan-sai', { quiet: true }), 'the feast comes');
  assert.equal(w.hour, 16);
  assert.notEqual(w.day, 9858);
  await wait(0.7);
  if (next) (await import('../../js/engine.js')).setHour(18.75);
  else w.play.story.run = null;
  stand(E + 300e3, N);
  await wait(1.2);
  assert.equal(now(), null, 'the feast is over');
  assert.equal(w.day, 9858, 'its own date again');
  if (next) assert.equal(w.hour, 18.75, 'the hour of the next story stays');
  else assert(Math.abs(w.hour - 9) < 0.01, 'the hour from before: ' + w.hour);
}
console.log('feast-hour ok');
process.exit(0);
