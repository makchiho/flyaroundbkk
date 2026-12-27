// node --import ./tools/dev/drive/hook-game.mjs tools/test/mouths.mjs [-v]: every street that is closed to traffic at certain hours, with its real
// surroundings: whoever is inside gets out at each barrier, nobody gets in past one, no way of the traffic leads through one, and none stands
// on the carriageway of a street that is open
import assert from 'node:assert/strict';
import '../dev/drive/game.mjs';
import { country, tile } from './city.mjs';
const D = new URL('../../js/', import.meta.url).href,
  { land } = await import(D + 'land/index.js'),
  [sim, net, closed, mouths, solid, { geo, O, frameOf }, engine] = await Promise.all(
    [
      'traffic/sim.js',
      'traffic/net.js',
      'traffic/closed.js',
      'traffic/mouths.js',
      'play/solid.js',
      'land/frame.js',
      'engine.js',
    ].map((f) => import(D + f)),
  ),
  loud = process.argv.includes('-v');
// longitude and latitude of a place in country metres
function lonlat(E, N) {
  let [a, b] = [100.5, 13.7];
  for (let i = 0; i < 40; i++) {
    const [x, y] = geo(a, b);
    a += (E - x) / 107000;
    b += (N - y) / 110700;
  }
  return [a, b];
}
let all = 0;
for (const c of closed.CLOSED) {
  for (const k of [...net.edges.keys()]) sim.exit(k);
  const m = Math.floor(c.line.length / 4) * 2,
    at = [c.line[m], c.line[m + 1]],
    old = Math.abs(at[0]) < 20000 && Math.abs(at[1]) < 20000;
  engine.shift(...frameOf(...at));
  const cells = old
    ? await tile(at.map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000)).join('_'))
    : (await country(...lonlat(...at))).cells;
  for (const [q, d] of cells) sim.enter({ ...q, wild: d.wild, key: q.cx + '_' + q.cy, cars: d.cars || [] }, net.minor(d));
  if (c.only) c.only = () => true; // on a day of the feast
  closed.tick(c.from + 0.5, c.days[0]);
  sim.close((e) => [0, e.X.length >> 1, e.X.length - 1].every((i) => closed.on(e.X[i] + O.x, e.Y[i] - O.z)));
  mouths.place();
  const list = mouths.list(),
    hit = (x, y, h) =>
      Math.hypot(...solid.push(x, -y, 0.8, Math.max(h, land.at(x, -y)) + 0.3, 0.6, [0, 0, 0], false).slice(0, 2)) > 0.01;
  // a street the traffic may use must not come near the middle or the ends of a barrier
  for (const l of net.edges.values())
    for (const e of l)
      if (!e.shut && !e.still)
        for (let s = 0; s <= e.len; s += 0.5) {
          const q = net.at(e.ways[0], s, 0, [0, 0, 0, 0]);
          for (const g of list)
            for (const k of [-1, 0, 1]) {
              const far = Math.hypot(q[0] - g.x + g.iy * g.half * k, q[1] - g.y - g.ix * g.half * k);
              assert(far > e.w / 2 + 0.1, `${c.id}: traffic runs into the barrier at ${(g.x + O.x).toFixed()},${(g.y - O.z).toFixed()}: ${far.toFixed(1)} m from the middle of a street of ${e.w.toFixed(1)}`); // prettier-ignore
            }
        }
  // those of a street made by hand find their place when the houses are there; then nothing as wide as a car gets round them, 8 m to either side
  if (list.some((g) => g.asks)) for (const [q, d] of cells) solid.cell(q, d);
  for (const g of list) if (g.asks) solid.load(g.x, -g.y, 40);
  for (let i = 0; i < 60; i++) mouths.tick(0.05);
  for (const g of list) {
    if (!g.key) continue;
    assert(!(g.asks > 0), c.id + ': a barrier waits for its houses');
    solid.load(g.x, -g.y, 20);
    // (a single free point is the very middle between two things, where the pushes from both sides cancel out)
    let free = 0;
    for (let d = -8; d <= 8; d += 0.1) {
      const x = g.x - g.iy * d,
        y = g.y + g.ix * d;
      free = hit(x, y, land.at(x, -y)) ? 0 : free + 1;
      assert(
        free < 2,
        `${c.id}: a way round at ${(g.x + O.x).toFixed()},${(g.y - O.z).toFixed()}, ${d.toFixed(1)} m to the side`,
      );
    }
  }
  let [out, kept, shut] = [0, 0, 0];
  for (const g of list) {
    const drive = (from, to) => {
      const way = Math.sign(to - from);
      for (let s = from; s * way < to * way; s += way * 0.25) {
        const x = g.x + g.ix * s,
          y = g.y + g.iy * s;
        sim.driver.at = { x, y, an: Math.atan2(g.iy * way, g.ix * way), v: 5 };
        mouths.tick(0.05);
        solid.load(x, -y, 20);
        if (hit(x, y, g.h)) return false;
      }
      return true;
    };
    out += drive(7, -9); // from the middle of the junction: across it can be another
    // on it goes, and they close
    sim.driver.at = { x: g.x - g.ix * 40, y: g.y - g.iy * 40, an: 0, v: 5 };
    for (let i = 0; i < 40; i++) mouths.tick(0.05);
    shut += g.open === 0;
    kept += !drive(-14, 9);
    sim.driver.at = null;
    for (let i = 0; i < 40; i++) mouths.tick(0.05);
  }
  all += list.length;
  if (loud)
    console.log(`${c.name[0]}: ${list.length} barriers, out through ${out}, ${shut} shut again behind, ${kept} let nobody in`);
  // a ring round a temple has no ends, and its lanes are too narrow for the traffic: a barrier where a wider street comes in will do
  const ring = c.line[0] === c.line.at(-2) && c.line[1] === c.line.at(-1);
  assert(list.length >= (ring ? 1 : 2), c.id + ' has barriers at both ends');
  assert.equal(out, list.length, c.id + ': somebody is locked in');
  assert.equal(shut, list.length, c.id + ': stays open');
  assert.equal(kept, list.length, c.id + ': one can drive in');
}
console.log(`mouths ok: ${closed.CLOSED.length} closed streets, ${all} barriers`);
process.exit(0);
