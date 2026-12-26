// node tools/test/route.mjs : finding the way on a drawn town, in Bangkok's own streets, and across a made-up country of half a million roads
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Net, Guide, find, ONEWAY, LINK } from '../../js/play/route.js';
import { linesOf, mainLines, netOf } from '../../js/play/hud/roads.js';
import { table } from '../../js/data.js';
const root = path.resolve(import.meta.dirname, '../..'),
  ms = (t) => (performance.now() - t).toFixed(0) + ' ms',
  line = (pts, c, o = {}) => ({ x: pts.map((p) => p[0]), y: pts.map((p) => p[1]), h: null, c, f: 0, ...o }),
  words = (r) => r.steps.map((s) => s.kind + '@' + Math.round(s.at)).join(' ');

// ---- a town: a main road west to east, two streets off it, a one-way street, a motorway above without a way up ----
{
  const names = [['Main Road', 'ถนนใหญ่'], ['Soi 1', 'ซอย 1'], ['Soi 2', 'ซอย 2'], ['Back Lane', 'ซอยหลัง']], // prettier-ignore
    town = [
      line(
        [
          [0, 0],
          [1000, 0],
        ],
        2,
        { name: 0 },
      ),
      line(
        [
          [300, 0],
          [300, 400],
        ],
        5,
        { name: 1 },
      ), // begins in the middle of the main road
      line(
        [
          [700, 0],
          [700, 400],
        ],
        5,
        { name: 2, f: ONEWAY },
      ), // only away from it
      line(
        [
          [0, 400],
          [1000, 400],
        ],
        5,
        { name: 3 },
      ),
      line(
        [
          [500, -500],
          [500, 900],
        ],
        0,
        { h: [12, 12], f: ONEWAY },
      ), // passes overhead
    ],
    net = Net.fromLines(town, names),
    go = (a, b, o) => find({ main: null, fine: [net] }, a, b, o);
  assert.equal(net.nodes, 10);
  const there = go([10, 2], [690, 380]);
  assert.equal(words(there), 'left@690 arrive@1070');
  assert.deepEqual(there.steps[0].name, names[2]);
  // back again the one-way street is closed
  const back = go([690, 380], [10, 2], { heading: -Math.PI / 2 });
  assert(back.length > 1000 && back.line.every((v, i) => i % 2 || Math.abs(v - 700) > 1 || back.line[i + 1] > 370), words(back));
  // on foot it is not
  assert(go([690, 380], [10, 2], { by: 'foot' }).length < 1100);
  // two places on the same road
  const near = go([100, 1], [200, -1]);
  assert(Math.abs(near.length - 100) < 1 && near.steps.length === 1);
  const G = new Guide(there);
  const g = G.at(500, 3);
  assert(Math.abs(g.to - 200) < 2 && Math.abs(g.off - 3) < 0.1 && g.step.kind === 'left', JSON.stringify(g));
  assert(G.at(702, 200).step.kind === 'arrive');
  assert(G.at(300, 200).off > 150);
}
// ---- a divided road: over to the other side by a turn back ----
{
  const net = Net.fromLines([
      line(
        [
          [0, 0],
          [400, 0],
          [800, 0],
        ],
        1,
        { f: ONEWAY },
      ),
      line(
        [
          [800, 14],
          [400, 14],
          [0, 14],
        ],
        1,
        { f: ONEWAY },
      ),
      line(
        [
          [400, 0],
          [400, 14],
        ],
        1,
        { f: ONEWAY | LINK },
      ),
    ]),
    r = find({ fine: [net] }, [50, 0], [60, 14]);
  assert.equal(words(r), 'uturn@350 arrive@704');
}
// ---- out of a lane into a one-way street: one can only go right, and still wants to be told ----
{
  const one = (pts) => line(pts, 2, { f: ONEWAY, name: 2 }),
    net = Net.fromLines(
      [
        line(
          [
            [0, -300],
            [0, 0],
          ],
          4,
          { name: 1 },
        ),
        one([
          [-400, 0],
          [0, 0],
        ]),
        one([
          [0, 0],
          [400, 0],
        ]),
      ],
      [null, ['Lane', 'ซอย'], ['Street', 'ถนน']],
    ),
    r = find({ fine: [net] }, [0, -250], [300, 0]);
  assert.equal(words(r), 'right@250 arrive@550');
}
// ---- Bangkok, from the map tiles of the live site ----
const file = (f) => ({ ok: true, url: f, arrayBuffer: () => new Uint8Array(fs.readFileSync(path.join(root, f))).buffer });
if (fs.existsSync(path.join(root, 'data/t5_5.png'))) {
  let t = performance.now();
  const L = [];
  for (const [a, b] of [[4, 5], [5, 5], [4, 6], [5, 6]]) L.push(...linesOf(await table(file(`data/t${a}_${b}.png`)), a, b)); // prettier-ignore
  const read = ms(t);
  t = performance.now();
  const fine = netOf(L),
    built = ms(t);
  t = performance.now();
  const main = netOf(mainLines(await table(file('data/major.png'))));
  console.log(
    `four tiles read ${read}, joined ${built}: ${fine.nodes} junctions, ${fine.edges} streets; main roads ${main.edges}, ${ms(t)}`,
  );
  // Yaowarat to Wat Pho, by tuk-tuk; Siam to Yaowarat; Siam to Suvarnabhumi over the main roads
  for (const [name, a, b, by, lo, hi] of [
    ['Yaowarat to Wat Pho', [-2380, -400], [-4000, 200], 'tuktuk', 1600, 4500],
    ['Siam to Yaowarat', [300, 170], [-2300, -450], 'car', 2700, 6000],
    ['Siam to the airport', [300, 170], [24300, -5000], 'car', 24000, 45000],
    ['Siam to Victory Monument by scooter', [300, 170], [840, 2100], 'scooter', 1900, 6000],
  ]) {
    t = performance.now();
    const r = find({ main, fine: [fine] }, a, b, { by });
    assert(r, name);
    console.log(
      `${name}: ${(r.length / 1000).toFixed(1)} km, ${(r.seconds / 60).toFixed(0)} min, ${r.steps.length} corners, ${ms(t)}`,
    );
    assert(r.length > lo && r.length < hi, `${name} ${r.length}`);
    for (let i = 2; i < r.line.length; i += 2)
      assert(Math.hypot(r.line[i] - r.line[i - 2], r.line[i + 1] - r.line[i - 1]) < 3000, 'a jump in the line');
    if (by === 'scooter') assert(r.parts.every((p) => p.c > 0));
  }
}
// ---- a country: 800 x 550 junctions 2 km apart, slightly bent, every tenth road a fast one ----
{
  const W = 550,
    H = 800,
    n = W * H,
    rnd = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 600,
    x = new Float32Array(n),
    y = new Float32Array(n),
    A = [],
    B = [],
    C = [];
  for (let i = 0; i < n; i++) ((x[i] = (i % W) * 2000 + rnd(i)), (y[i] = Math.floor(i / W) * 2000 + rnd(i + 7)));
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (i + 1 < W && (rnd(k) > -500 || !(j % 10))) (A.push(k), B.push(k + 1), C.push(j % 40 ? (j % 10 ? 4 : 2) : 1));
      if (j + 1 < H && (rnd(k + 3) > -500 || !(i % 10))) (A.push(k), B.push(k + W), C.push(i % 40 ? (i % 10 ? 4 : 2) : 1));
    }
  const m = A.length,
    at = new Uint32Array(m + 1),
    px = new Float32Array(m * 2),
    py = new Float32Array(m * 2);
  for (let e = 0; e < m; e++) {
    at[e + 1] = e * 2 + 2;
    ((px[e * 2] = x[A[e]]), (py[e * 2] = y[A[e]]), (px[e * 2 + 1] = x[B[e]]), (py[e * 2 + 1] = y[B[e]]));
  }
  let t = performance.now();
  const net = new Net({
    x,
    y,
    a: Uint32Array.from(A),
    b: Uint32Array.from(B),
    c: Uint8Array.from(C),
    f: new Uint8Array(m),
    at,
    px,
    py,
  });
  net.index();
  console.log(`${net.edges} roads made ready in ${ms(t)}`);
  for (const [a, b] of [
    [
      [30000, 1500000],
      [900000, 40000],
    ],
    [
      [500000, 800000],
      [520000, 1500000],
    ],
    [
      [500000, 800000],
      [540000, 830000],
    ],
  ]) {
    // prettier-ignore
    // the processor's time, not the clock on the wall: the machine may have other things to do
    const t0 = process.cpuUsage(),
      r = find({ main: net }, a, b),
      { user, system } = process.cpuUsage(t0),
      took = (user + system) / 1000;
    console.log(`${(r.length / 1000).toFixed(0)} km in ${took.toFixed(0)} ms, ${r.steps.length} corners`);
    assert(took < 1500);
  }
}
console.log('route ok');
