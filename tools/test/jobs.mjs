// The small jobs from start to finish, with a player who goes where he is told: node tools/test/jobs.mjs
import assert from 'node:assert/strict';
import {
  Jobs,
  rides,
  deliveries,
  ride,
  delivery,
  trial,
  meter,
  agreed,
  sightAt,
  judge,
  cards,
  trials,
  course,
} from '../../js/play/hud/jobs.js';
import { RIDERS, FOOD, REMARKS, BROUGHT, TRIALS, DISHES } from '../../js/play/hud/jobs-data.js';
import { geo } from '../../js/land/frame.js';
// the meter: 35 for the first kilometre, 6.50 for each up to ten
assert.equal(meter(800), 35);
assert.equal(meter(5000), 61);
assert.ok(meter(30000) > 230 && meter(30000) < 262, String(meter(30000)));
assert.ok(meter(5000, 600) > meter(5000) + 25);
assert.equal(agreed(1000), 50);

const said = [],
  slips = [],
  told = [],
  places = [
    [0, 0, 'Corner shop'],
    [400, 100, 'Noodle shop'],
    [2500, 0, 'Temple'],
    [-1800, 900, 'Pier'],
    [300, -2600, 'Park'],
    [1200, 1700, 'School'], // prettier-ignore
  ].map(([E, N, name]) => ({ E, N, name, th: 'ไทย' + name, kind: 'l', size: 50 }));
let paid = 0,
  goal = null,
  seed = 7;
const w = {
  me: { E: 200, N: 0, speed: 0, by: 'tuktuk' },
  hour: () => 9,
  sky: () => 'rain',
  random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  lead: (E, N) => (goal = [E, N]),
  stop: () => (goal = null),
  say: (l) => (assert.ok(l[0] && l[1], 'a line in both languages'), said.push(l)),
  pay: (n) => (paid += n),
  tell: (e) => told.push(e),
  done: (s) => (slips.push(s), (paid += s.pay)),
  near: async (E, N, r, n) => places.filter((p) => Math.hypot(p.E - E, p.N - N) < r).slice(0, n),
  snap: async (E, N) => ({ E: E + 5, N, name: null }),
  route: async (a, b) => {
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    return { length: l * 1.3, seconds: (l * 1.3) / 9, line: Float64Array.of(...a, ...b) };
  },
};
const J = new Jobs(w);
J.add(rides);
J.add(deliveries);
// goes straight to where it is sent, stops there
const go = (sec, v = 11, bumps = 0) => {
  for (let t = 0; t < sec; t += 0.1) {
    if (goal) {
      const dE = goal[0] - w.me.E,
        dN = goal[1] - w.me.N,
        d = Math.hypot(dE, dN);
      w.me.speed = d > 6 ? v : 0;
      if (d > 6) ((w.me.E += (dE / d) * v * 0.1), (w.me.N += (dN / d) * v * 0.1));
    } else w.me.speed = 0;
    if (bumps && w.random() < bumps * 0.1) J.bump(0.6);
    J.tick(0.1);
    if (!J.now && t > 1) return t;
  }
  return sec;
};
J.tick(1);
await J.look();
for (let i = 0; i < 20 && !J.waiting.length; i++) await J.look();
const j = J.waiting.find((q) => q.kind === 'ride');
assert.ok(j, 'somebody waits');
// drives up to them and stops: it begins by itself
Object.assign(w.me, { E: j.from.E + 4, N: j.from.N, speed: 0 });
for (let i = 0; i < 12; i++) J.tick(0.1);
assert.equal(J.now, j);
go(900);
assert.ok(!J.now && slips.length === 1, 'driven to the end');
assert.ok(slips[0].pay >= 40 && slips[0].good, JSON.stringify(slips[0]));
assert.deepEqual(told, ['begin', 'board', 'alight', 'end']);
// the same ride through every wall of the town
const way = { from: { ...places[0] }, to: { ...places[2] }, length: 3250, seconds: 360 },
  care = RIDERS.find((r) => r.care);
J.start(ride(way, care, true));
go(900, 11, 0.3);
assert.ok(!slips[1].good && slips[1].pay === agreed(3250), JSON.stringify(slips[1]));
// supper by scooter: in time and whole, late, spilt
w.me.by = 'scooter';
const cake = FOOD.find((f) => f.id === 'cake');
const run = (v, bumps) => (Object.assign(w.me, { E: 0, N: 0 }), J.start(delivery(way, cake)), go(5000, v, bumps), slips.at(-1));
const A = run(12, 0),
  B = run(3, 0),
  C = run(12, 0.25);
assert.ok(A.good && A.pay > B.pay && A.pay > C.pay, [A.pay, B.pay, C.pay].join());
// left half way
J.start(delivery(way, cake));
go(5);
J.quit();
assert.ok(!J.now && goal === null && told.at(-1) === 'quit');
// against the clock
const T = trial(TRIALS[0], { line: Float64Array.of(0, 0, 3000, 0, 3000, 3000), length: 6000, seconds: 500 }, null);
assert.equal(T.steps.filter((s) => s.gate).length, 9);
Object.assign(w.me, { E: 0, N: 0 });
J.start(T);
go(2000, 20);
const M = slips.at(-1);
assert.equal(M.medal, 'gold');
assert.ok(M.record && Math.abs(M.time - 300) < 12, String(M.time));
assert.ok(await course(trials[0], w.route));
// stamps and postcards
assert.equal(sightAt(...geo(100.4889, 13.7437)).id, 'wat-arun');
assert.equal(sightAt(...geo(101, 13)), null);
const arun = cards.find((c) => c.id === 'wat-arun'),
  shot = { E: arun.E + 330, N: arun.N + 60, y: 3, yaw: Math.atan2(-330, -60), pit: 0.08, fov: 45, aspect: 1.6, hour: 18 };
assert.ok(judge(shot).ok);
assert.equal(judge({ ...shot, hour: 11 }).why, 'hour');
assert.equal(judge({ ...shot, yaw: 1 }), null);
// every line in both languages
for (const l of [
  ...Object.values(REMARKS).flat(),
  ...Object.values(BROUGHT).flat(),
  ...RIDERS.flatMap((r) => [r.who, r.in]),
  ...FOOD.flatMap((f) => [f.dish, f.note]),
])
  assert.ok(l.length === 2 && /[a-z]/i.test(l[0]) && /[ก-๙]/.test(l[1]), String(l));
assert.equal(new Set(DISHES.map((d) => d[0])).size, DISHES.length);
console.log('jobs ok', `${slips.length} jobs, ฿${paid}, ${said.length} lines said`);
process.exit(0);
