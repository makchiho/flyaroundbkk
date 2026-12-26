// the bridge at Kanchanaburi: height of the rails, what is built there, how long a train takes across
import { root } from './stub.mjs';
const M = await import(root + 'js/th/transit/index.js'),
  W = await import(root + 'js/th/transit/way.js');
await M.init();
const l = M.transit.lines.find((q) => q.id === 'namtok');
l.take(await M.ask('line', { line: 'namtok' }));
const ground = () => 23;
for (const [a, b] of [
  [119000, 119222],
  [119222, 119545],
  [119545, 119700],
]) {
  const w = W.stretch(l, a, b, (s) => M.railTop(l, s), ground),
    A = w.shape.arrays(),
    k = {};
  for (let i = 0; i < A.aK.length; i += 4) k[A.aK[i]] = (k[A.aK[i]] || 0) + 1;
  console.log(a, b, 'ties', w.ties.length / 5, 'corners by kind', JSON.stringify(k));
}
for (const s of [119100, 119150, 119200, 119222, 119400, 119545, 119600, 119650]) console.log(s, M.railTop(l, s).toFixed(2));
// time a train takes across
let t0 = null,
  t1 = null;
for (let t = 3e7; t < 3e7 + 9000 && t1 === null; t += 1) {
  let hit = false;
  l.each(t, 119222, 119470, () => (hit = true));
  if (hit && t0 === null) t0 = t;
  if (!hit && t0 !== null) t1 = t;
}
console.log('a train is on the bridge for', t1 - t0, 's');
// how the line lies in the bridge built by hand: x should be -0.3 on the steel, z 123.7 to -123.7
const bridge = await import(root + 'js/th/kwai-bridge/place.js').catch(() => null);
if (bridge) {
  const { site } = await import(root + 'js/th/site.js'),
    at = site(bridge.place);
  for (const s of [119182, 119222, 119260, 119300, 119346, 119400, 119440, 119470, 119545, 119600]) {
    const [E, N] = l.course.at(s, []);
    console.log(s, 'x', at.toPlace(E, N)[0].toFixed(2), 'z', at.toPlace(E, N)[1].toFixed(1), 'top', M.railTop(l, s).toFixed(2));
  }
}
process.exit(0);
