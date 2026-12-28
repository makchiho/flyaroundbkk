// node tools/test/online-same.mjs [map] [-v] : do two players side by side see the same world? Two pages with the game's own modules and real map
// tiles, each with a clock of its own. One has been standing at the western edge of Bangkok for ten minutes; the clock of the other's device is 47 s slow, its frames
// come slowly and stumble, and it comes from far away, over the edge where the scene is measured from another point. Then: the same trains, the
// same rain and lightning, the same passers-by, the same traffic lights at the same moment. No browser and no server; time is made up here.
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFile } from 'node:fs/promises';
import { page } from './online-same-page.mjs';
const root = new URL('../../', import.meta.url),
  loud = process.argv.includes('-v');
if (!isMainThread) {
  if (workerData.tiles) await tiles(workerData.tiles);
  else await page(workerData, parentPort);
  process.exit(0);
}
// the map, as js/worker.js cuts it up
async function tiles(ids) {
  globalThis.fetch = async (u) => new Response(await readFile(new URL(String(u).split('?')[0], root)).catch(() => null));
  let answer;
  globalThis.self = { name: '', postMessage: (m) => answer(m) };
  globalThis.document = { baseURI: root.href };
  (await import('../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
  await import('../../js/worker.js');
  const out = [];
  for (const id of ids) {
    const r = await new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } }))),
      [a, b] = id.split('_').map(Number);
    if (r.err) throw new Error(id + ': ' + r.err);
    r.cells.forEach((D, k) => out.push({ cx: a * 4 + (k % 4), cy: b * 4 + (k >> 2), cars: D.cars, lanes: D.lanes, a: D.a, b: D.b, poly: D.poly && { p: D.poly.p, n: D.poly.n, i: D.poly.i }, wild: D.wild })); // prettier-ignore
  }
  parentPort.postMessage(out);
}
const start = (data) => {
    const w = new Worker(new URL(import.meta.url), { workerData: data, argv: process.argv.slice(2) });
    w.on('error', (e) => (console.error(e), process.exit(1)));
    return w;
  },
  answer = (w) => new Promise((ok) => w.once('message', ok));

const id = '-2_1', // west of Bangkok, where one may be in the frame of the city or in the next, depending on where one comes from
  cells = await answer(start({ tiles: [id] }));
// a corner of big streets with people about, near the place that had the most of them
const main = cells.flatMap((D) => (D.cars || []).filter((L) => L.c < 4.5 && !(L.f & 4)).flatMap((L) => [...L.x].map((x, i) => [-25500 + (D.cx + 0.5) * 1250 + x, -30000 + (D.cy + 0.5) * 1250 + L.y[i]]))), // prettier-ignore
  AT = main.map((p) => [Math.hypot(p[0] + 34577, p[1] + 23603), p]).sort((a, b) => a[0] - b[0])[0][1];
console.log(
  '     map:',
  id,
  cells.length,
  'cells,',
  main.length,
  'corners of big streets; the two meet at',
  AT.map(Math.round).join(', '),
);
// an afternoon of the wet months when it pours where they meet
const { climate } = await import('../../js/sky/climate.js'),
  { dayOf } = await import('../../js/sky/almanac.js'),
  START = Date.UTC(2026, 0, 1);
let T0 = 0;
for (let d = 1; !T0 && d < 60; d++)
  for (let m = 0; !T0 && m < 240; m += 10) {
    const t = Date.UTC(2026, 7, d, 7, m),
      rain = (s) => climate(...AT, dayOf(2026, 8, 1) + d - 1, 14 + (m + s / 60) / 60, (t - START) / 1000 + s).rain;
    if (rain(603) > 0.3 && rain(630) > 0.3 && rain(200) > 0.1) T0 = t;
  }
assert(T0, 'it never rains');
console.log('     the clock:', new Date(T0 + 7 * 3600e3).toISOString().slice(0, 16), 'in Thailand');
const map = process.argv.includes('map'), // the second comes from the map instead of from far away
  one = start({ who: 'a', T0, cells, skew: 0.4, at: AT, from: null, frame: [0, 0], fps: 60 }),
  two = start({
    who: 'b',
    T0,
    cells,
    skew: -47,
    at: [AT[0] + 2, AT[1] + 1],
    from: [-233000, -640000],
    frame: [-80000, 0],
    fps: 17,
    back: true,
    map,
  });
const [A, B] = await Promise.all([answer(one), answer(two)]);

let bad = 0;
const say = (good, what, words) => ((bad += !good), console.log((good ? 'ok   ' : 'FAIL ') + what + ': ' + words));
for (let i = 0; i < A.length; i++) {
  const [a, b] = [A[i], B[i]],
    after = `${a.after} s after the meeting`;
  // trains: every one in the country
  const far = a.trains.map((t, k) => (b.trains[k]?.[0] === t[0] ? Math.abs(t[1] - b.trains[k][1]) : 1e9));
  say(a.trains.length > 20 && a.trains.length === b.trains.length && Math.max(...far) < 1, 'trains', `${a.trains.length}, ${Math.max(...far).toFixed(2)} m apart at most, ${after}`); // prettier-ignore
  // on the water, in the air, on four legs
  for (const [k, least] of [
    ['boats', 20],
    ['planes', 10],
    ['balloons', 3],
    ['animals', 200],
  ]) {
    const L = new Map(b.run[k].map((q) => [q[0], q])),
      lost = a.run[k].filter((q) => !L.has(q[0])).length + Math.abs(a.run[k].length - b.run[k].length),
      d = a.run[k]
        .filter((q) => L.has(q[0]))
        .map((q) => Math.hypot(...q.slice(1).map((v, i) => v - L.get(q[0])[i + 1])))
        .sort((p, q) => p - q);
    // a fast one is up to 9 m further on in the 32 ms by which the two clocks differ here
    say(a.run[k].length >= least && lost <= a.run[k].length * 0.01 && d.at(-1) < (k === 'planes' ? 9 : 1), k, `${a.run[k].length}, ${lost} only on one side, ${d.at(-1)?.toFixed(2)} m apart at most, ${after}`); // prettier-ignore
  }
  // the sky
  const off = Object.keys(a.air).map((k) => [k, Math.abs(a.air[k] - b.air[k]), a.air[k], b.air[k]]).sort((p, q) => q[1] - p[1]); // prettier-ignore
  say((off[0][1] < 0.06 || (map && !i)) && (i > 1 || a.air.rain > 0.2), 'weather', `rain ${a.air.rain.toFixed(2)} and ${b.air.rain.toFixed(2)}, furthest apart: ${off.slice(0, 3).map((o) => `${o[0]} ${o[2].toFixed(2)} ${o[3].toFixed(2)}`).join(', ')}, ${after}`); // prettier-ignore
  // passers-by: the same person, at the same place
  const names = new Map(b.folk.map((p) => [p[0], p])),
    same = a.folk.filter((p) => names.has(p[0])),
    // each page looks 45 m round its own player, and those stand 2 m apart: whoever is at the edge may be missing in one
    inner = (L) => L.filter((p) => Math.hypot(p[1] - AT[0], p[2] - AT[1]) < 42),
    theirs = new Set(a.folk.map((p) => p[0])),
    lost = inner(a.folk).filter((p) => !names.has(p[0])).length + inner(b.folk).filter((p) => !theirs.has(p[0])).length,
    d = same.map((p) => Math.hypot(p[1] - names.get(p[0])[1], p[2] - names.get(p[0])[2])).sort((p, q) => p - q);
  // one may be turning round just then, which the sums do in one step to the other side of the pavement
  // whoever is in the picture stays though the hour or the rain would send them home (js/mod/people.js): one in ten may be there for one of us only
  say(a.folk.length > 7 && lost <= Math.ceil(a.folk.length / 10) && d.at(-2) < 0.2 && d.at(-1) < 1, 'passers-by', `${a.folk.length} and ${b.folk.length}, ${same.length} of them the same, ${d.at(-1)?.toFixed(2)} m apart at most, ${after}`); // prettier-ignore
  const L = new Map(b.lights.map((l) => [l[0], l])),
    lit = a.lights.filter((l) => L.has(l[0])),
    agree = lit.filter((l) => l[1] === L.get(l[0])[1]).length;
  say(lit.length > 3 && agree >= lit.length - 1, 'traffic lights', `${agree} of ${lit.length} show the same, ${after}`);
}
if (loud)
  for (const [k, a] of A[0].rows) {
    const b = B[0].rows.find((r) => r[0] === k)[1],
      i = a.findIndex((v, i) => Math.abs(v - b[i]) > 0.02 && !(i % 24 === 3 && Math.abs(v - b[i]) > 0.98));
    console.log(
      '     ',
      k,
      a.length / 24,
      b.length / 24,
      i < 0 ? 'the same' : `differ from row ${(i / 24) | 0}, number ${i % 24}: ${a[i]} ${b[i]}`,
    );
  }
const strokes = (s) => s.at(-1).strokes.filter((q) => q[0] > 603); // since they are together
{
  const [a, b] = [strokes(A), strokes(B)],
    hit = a.filter((q) => b.some((r) => Math.abs(q[0] - r[0]) < 0.6 && Math.hypot(q[1] - r[1], q[2] - r[2]) < 30)).length;
  say(
    a.length > 0 && hit >= Math.max(a.length, b.length) - 1,
    'lightning',
    `${a.length} and ${b.length} strokes, ${hit} the same`,
  );
}
say(
  Math.max(...[A, B].map((s) => Math.abs(s.at(-1).late))) < 0.1,
  'a clock put right',
  `the crowd is ${B.at(-1).late.toFixed(2)} s behind half a second later`,
);
if (loud) console.log(JSON.stringify([A, B].map((s) => s.map((q) => ({ after: q.after, air: q.air })))));
console.log(bad ? `${bad} things differ` : 'the same world');
process.exit(bad ? 1 : 0);
