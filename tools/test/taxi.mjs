// node tools/test/taxi.mjs : taxi rides and deliveries from the first look round to the fare, in the real streets of Bangkok (data/, th/)
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.fetch = async (u) => {
  try {
    return new Response(fs.readFileSync(decodeURI(String(u).replace('file://', ''))));
  } catch {
    return new Response('', { status: 404 });
  }
};
const root = new URL('../../', import.meta.url);
if (!fs.existsSync(new URL('data/major.png', root))) (console.log('taxi: no data here, left out'), process.exit(0));
// the worker that looks things up, without a worker
const wait = new Map();
let id = 0;
globalThis.self = {
  postMessage(d) {
    const [ok, no] = wait.get(d.id);
    wait.delete(d.id);
    d.err ? no(new Error(d.err)) : ok(d.a);
  },
};
await import('../../js/play/hud/desk-worker.js');
const ask = (what, q) => new Promise((ok, no) => (wait.set(++id, [ok, no]), self.onmessage({ data: { id, what, ...q } })));
const { Jobs, rides, deliveries } = await import('../../js/play/hud/jobs.js');
let seed = +(process.argv[2] || 7);
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
for (const [kind, by, E, N] of [
  [rides, 'tuktuk', -2240, -480], // Yaowarat
  [rides, 'car', 900, -300], // Siam
  [deliveries, 'scooter', -3600, 1700], // Banglamphu
  [deliveries, 'scooter', 4600, -2300], // Phra Khanong
]) {
  const me = { E, N, speed: 0, by },
    said = [];
  let way = null,
    slip = null,
    paid = 0;
  const J = new Jobs({
    me,
    hour: () => 12,
    sky: () => 'clear',
    random,
    lead: (a, b) => (way = [a, b]),
    stop: () => (way = null),
    say: (l) => said.push(l[0]),
    pay: (n) => (paid += n),
    tell() {},
    done: (s) => (slip = s),
    near: (a, b, r, n) => ask('near', { E: a, N: b, r, n }),
    snap: (a, b) => ask('snap', { E: a, N: b }),
    route: (from, to, w) => ask('route', { from, to, by: w === 'foot' ? 'car' : w }),
  });
  J.add(kind);
  for (let i = 0; i < 6 && !J.waiting.length; i++) await J.look();
  assert.equal(J.wrong, undefined, String(J.wrong?.stack));
  const j = J.waiting[0];
  assert.ok(j, `${kind.id} at ${E}, ${N}: nobody waits`);
  // the driver: along the way to wherever the job leads, at town speed, slowing down to stop
  const ride = async (goal) => {
    const r = await ask('route', { from: [me.E, me.N], to: goal, by });
    assert.ok(r, 'a way to the next place');
    for (let i = 2; i < r.line.length; i += 2) {
      let d;
      while ((d = Math.hypot(r.line[i] - me.E, r.line[i + 1] - me.N)) > 1) {
        const v = 9,
          s = Math.min(d, v * 0.1);
        me.E += ((r.line[i] - me.E) / d) * s;
        me.N += ((r.line[i + 1] - me.N) / d) * s;
        me.speed = v;
        J.tick(0.1);
      }
    }
    me.speed = 0;
    for (let i = 0; i < 40; i++) J.tick(0.1);
    return r;
  };
  const a = await ride([j.from.E, j.from.N]);
  if (!J.now) J.start(j); // taken from the list instead of at the kerb
  for (let i = 0; i < 40; i++) J.tick(0.1);
  assert.ok(way, 'it leads somewhere');
  const b = await ride(way);
  assert.ok(slip, `done when there: step ${J.now?.step} of ${J.now?.steps.length}, ${J.now?.away} m away`);
  assert.ok(slip.pay >= 25 && slip.pay < 400, `a sensible fare: ${slip.pay}`);
  console.log(`${by}: ${(a.length / 1000).toFixed(1)} km to ${j.from.name || j.from.th}, ${(b.length / 1000).toFixed(1)} km to ${j.to.name || j.to.th}, ฿${slip.pay}, "${said[0]}"`); // prettier-ignore
}
console.log('taxi ok');
