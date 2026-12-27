// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/overlap.mjs [-v]: how many vehicles of the traffic stand in one another, and which
import { city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js');
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const dens = sim.busy(17),
  by = new Map(),
  deep = [];
let seen = 0,
  bad = 0;
// the middle of the body: x and y are those of the front axle
const mid = (v, y) => (y ? v.y : v.x) + (y ? Math.sin(v.an) : Math.cos(v.an)) * (v.nose - v.L / 2);
// how far two boxes lie in one another, 0 when they do not: the least way to part them
const into = (a, b) => {
  let least = 1e9;
  for (const an of [a.an, a.an + Math.PI / 2, b.an, b.an + Math.PI / 2]) {
    const x = Math.cos(an),
      y = Math.sin(an),
      half = (v) => (Math.abs(Math.cos(v.an - an)) * v.L + Math.abs(Math.sin(v.an - an)) * v.W) / 2,
      g = half(a) + half(b) - Math.abs((mid(a, 0) - mid(b, 0)) * x + (mid(a, 1) - mid(b, 1)) * y);
    if (g <= 0) return 0;
    least = Math.min(least, g);
  }
  return least;
};
for (const [x, y] of [
  [-2500, 0],
  [100, -1500],
  [600, 1000],
  [748, 2250],
  [3200, -800],
  [-1500, 900],
]) {
  // prettier-ignore
  sim.focus(x, y, 430, dens);
  for (let t = 0; t < 180; t += 1 / 15) {
    sim.regulate(dens, () => false, false, 1 / 15);
    sim.step(1 / 15);
    if (t < 40 || Math.round(t * 15) % 75) continue;
    const l = [...sim.cars];
    seen += l.length;
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const a = l[i],
          b = l[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) > 14 || Math.abs((a.h || 0) - (b.h || 0)) > 2.5) continue;
        const d = into(a, b);
        if (d < 0.15) continue;
        bad++;
        const how = a.lane === b.lane ? 'one behind the other' : a.lane.way === b.lane.way ? 'side by side' : Math.cos(a.an - b.an) > 0.6 ? 'merging' : 'crossing', // prettier-ignore
          k =
            how +
            (a.lane.moto || b.lane.moto ? ', a motorbike' : '') +
            (a.lane.way.inner || b.lane.way.inner ? ', in a junction' : '');
        by.set(k, (by.get(k) || 0) + 1);
        deep.push([d, a.k, b.k, k, a.x.toFixed(0), a.y.toFixed(0), 'v', a.v.toFixed(1), b.v.toFixed(1), 'ed', a.ed.toFixed(0), b.ed.toFixed(0), 'p', a.p.toFixed(1), b.p.toFixed(1), 'of', a.lane.way.len.toFixed(0), b.lane.way.len.toFixed(0), 'j', a.j.toFixed(1), b.j.toFixed(1)]); // prettier-ignore
      }
  }
}
console.log(`${bad} overlaps of more than 15 cm among ${seen} vehicles looked at: ${((200 * bad) / seen).toFixed(1)} % of them`);
console.log([...by].sort((a, b) => b[1] - a[1]).map(([k, n]) => `  ${n} ${k}`).join('\n')); // prettier-ignore
if (process.argv.includes('-v')) console.log(deep.sort((a, b) => b[0] - a[0]).filter((_, i) => i % Math.ceil(deep.length / 40) === 0).map((d) => d[0].toFixed(2) + ' ' + d.slice(1).join(' ')).join('\n')); // prettier-ignore
process.exit(0);
