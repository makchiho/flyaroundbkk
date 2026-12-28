// The client as the game has it (js/play/online/index.js), twice, without a picture: two players meet through the server, walk and drive side by
// side, one rides with the other, they talk, hide and part.     server/dev.sh in one window, in the other: node server/pages.mjs
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import assert from 'node:assert/strict';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (isMainThread) {
  const two = ['a', 'b'].map((name, i) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { name, i } }),
      wait = new Map();
    let n = 0;
    w.on('message', ({ id, ok, bad }) => (bad ? wait.get(id)[1](new Error(name + ': ' + bad)) : wait.get(id)[0](ok)));
    w.on('error', (e) => (console.log(name, e.stack ?? e), process.exit(1)));
    return (f, ...a) => new Promise((yes, no) => (wait.set(++n, [yes, no]), w.postMessage({ id: n, f: String(f), a })));
  });
  const [a, b] = two,
    until = async (p, f, what, ms = 10000, ...args) => {
      for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await p(f, ...args)) return;
      assert.fail(`waited in vain: ${what}\n${JSON.stringify(await p((g) => ({ state: g.online.state, near: g.online.near, hints: g.hints, levels: g.online.levels, mode: g.play.mode })))}`); // prettier-ignore
    },
    test = async (what, f) => {
      if (only && !what.includes(only) && !what.includes('two meet')) return;
      const t = Date.now();
      await f();
      console.log('ok  ', what, `(${((Date.now() - t) / 1000).toFixed(0)} s)`);
    };
  const only = process.argv[2]; // a word of the name of the only part to try, after the first
  try {
    if (only === 'rooms') {
      // the server as it goes out, without an open world
      await a((g) => g.go({ mode: 'foot', E: 0, N: 0, yaw: 0, v: 0 }));
      await b((g) => g.go({ mode: 'foot', E: 900, N: 0, yaw: 0, v: 0 }));
      for (const p of two) await until(p, (g) => g.online.state === 'rooms', 'to be told that there are only rooms');
      assert.deepEqual(await a((g) => [g.online.world, g.online.riders]), [false, 'friends']);
      const link = await a((g) => (g.online.makeRoom({ open: true }), g.online.room.link));
      assert(link.includes('#room='), link);
      await b((g, code) => g.online.joinRoom(code), link.slice(-8));
      for (const p of two) await until(p, (g) => g.online.near[0]?.friend, 'the friend');
      const far = () => b((g) => Math.hypot(g.S.E, g.S.N)),
        visit = () => b((g) => g.online.visit(g.online.near[0].id));
      // no
      assert.equal(await visit(), true);
      await until(a, (g) => g.online.asks?.visit, 'the question');
      console.log('     ', await a((g) => g.online.asks.words.en));
      assert((await far()) > 800, 'came without waiting for an answer');
      await a((g) => g.online.asks.answer(false));
      await until(b, (g) => g.hints.includes('Not now, they say'), 'the no');
      assert((await far()) > 800);
      // asked again at once: they are not bothered
      await sleep(11000);
      await visit();
      await sleep(1500);
      assert(!(await a((g) => !!g.online.asks)), 'pestered');
      // the other way round, and yes
      await a((g) => g.online.visit(g.online.near[0].id));
      await until(b, (g) => g.online.asks?.visit, 'the question');
      await b((g) => g.online.asks.answer(true));
      await until(a, (g) => g.S.E > 880, 'to be there');
      console.log('ok   only rooms; may I come: no, not again, yes');
      // both press the same word and arrive at the same spot: one steps aside, the other stays
      for (const p of two) await p((g) => (g.go({ mode: 'foot', E: 300, N: 40, yaw: 0, v: 0 }), g.play.tell('place', g.play.me)));
      const gap = async () => {
        const [p, q] = await Promise.all(two.map((x) => x((g) => [g.S.E, g.S.N])));
        return Math.hypot(p[0] - q[0], p[1] - q[1]);
      };
      for (const t = Date.now(); Date.now() - t < 5000 && (await gap()) < 1; ) await sleep(100);
      await sleep(1500);
      assert((await gap()) > 1 && (await gap()) < 1.6, 'one in the other: ' + (await gap()));
      assert((await Promise.all(two.map((x) => x((g) => g.S.E === 300)))).filter(Boolean).length === 1, 'both have moved, or none');
      console.log('ok   two who arrive at one spot stand beside each other');
      // hidden: remembered on the device, not only in the tab
      await b((g) => g.online.hide(g.online.near[0].id));
      await until(a, (g) => g.online.near.length === 0, 'to be hidden');
      await until(b, (g) => JSON.parse(localStorage.getItem('flyaround.hidden') ?? '[]').length === 1 && g.online.hidden === 1, 'to be remembered'); // prettier-ignore
      await b((g) => g.online.forgive());
      await until(a, (g) => g.online.near.length === 1, 'to be forgiven');
      assert.equal(await b(() => localStorage.getItem('flyaround.hidden')), '[]');
      await b((g) => g.online.leaveRoom());
      await until(b, (g) => g.online.state === 'rooms' && !g.online.near.length, 'to be by themselves again');
      console.log('ok   hidden is remembered on the device');
      process.exit(0);
    }
    await test('two meet and walk side by side', async () => {
      await a((g) => g.go({ mode: 'foot', E: 0, N: 0, yaw: 0, v: 1.4 }));
      await b((g) => g.go({ mode: 'foot', E: 1.6, N: 0, yaw: 0, v: 1.4 }));
      for (const p of two) await until(p, (g) => g.online.on && g.online.near.length === 1, 'the other one');
      // strangers with the settings one begins with: no going there, no seats
      assert.deepEqual(await b((g) => [g.online.world, g.online.riders, g.online.visit(g.online.near[0].id)]), [true, 'friends', false]); // prettier-ignore
      for (const p of two) await p((g) => g.online.setRiders('all'));
      await sleep(5000);
      // both walk in step, so over there one has to be 1.6 m to the side and level; the pictures are a little late, evenly for both
      const [p, q] = await Promise.all(two.map((x) => x((g) => ({ ...g.online.near[0], me: g.S })))),
        [i, j] = [p, q].map((o) => Math.hypot(o.E - o.me.E, o.N - o.me.N));
      assert(Math.abs(i - 1.6) < 0.6 && Math.abs(j - 1.6) < 0.6, `${i.toFixed(2)} and ${j.toFixed(2)} m apart instead of 1.6`);
      console.log('      seen', i.toFixed(2), 'and', j.toFixed(2), 'm away, really 1.60');
    });
    await test('one clock for both, though that of a device is 47 s slow', async () => {
      // against the machine's own, which both can read: trains, weather and passers-by follow from it (tools/test/online-same.mjs)
      const [p, q] = await Promise.all(two.map((x) => x((g) => [g.online.clock.now() - performance.timeOrigin - performance.now(), g.online.clock.source]))); // prettier-ignore
      console.log('      ', Math.abs(p[0] - q[0]).toFixed(0), 'ms apart');
      assert(p[1] === 'world' && q[1] === 'world' && Math.abs(p[0] - q[0]) < 80, JSON.stringify([p, q]));
    });
    await test('they drive side by side at 60 km/h', async () => {
      await a((g) => g.go({ mode: 'drive', id: 'tuktuk', E: 0, N: 500, v: 16.7 }));
      await b((g) => g.go({ mode: 'drive', id: 'scooter', E: 3, N: 500, v: 16.7 }));
      await until(a, (g) => g.online.near[0]?.vehicle === 'scooter', 'the scooter');
      await until(b, (g) => g.online.near[0]?.vehicle === 'tuktuk', 'the tuk-tuk');
      await sleep(5000);
      const [p, q] = await Promise.all(two.map((x) => x((g) => ({ ...g.online.near[0], me: g.S, shown: g.shown() }))));
      for (const o of [p, q]) {
        const d = Math.hypot(o.E - o.me.E, o.N - o.me.N);
        console.log('      seen', d.toFixed(2), 'm away, really 3.00;', o.shown);
        assert(Math.abs(d - 3) < 2, 'too far off');
        assert(o.shown, 'no vehicle is drawn');
        assert(Math.abs((o.colour >> 16) - 190) < 3 && ((o.colour >> 8) & 255) < 45, 'another colour: ' + o.colour.toString(16));
        assert(
          o.of.variant === 1 && o.of.tone === 5 && Math.abs(o.of.seed - 0.7391) < 1e-6,
          'another make: ' + JSON.stringify(o.of),
        );
      }
    });
    await test('a bump arrives as a push', async () => {
      await b((g) => (g.solids = g.online.solids(g.play.me.x, g.play.me.z, 20, []))[0].hit({ jx: 1500, jz: 0 }));
      await until(a, (g) => g.heard.some((h) => h[0] === 'pushed'), 'the push');
    });
    await test('a phrase, a gesture', async () => {
      await a((g) => g.online.say(g.online.groups[0].say[0]));
      await until(b, (g) => g.online.near[0].say?.en && g.heard.some((h) => h[0] === 'player'), 'the phrase');
      assert(await a((g) => !!g.online.said?.th));
    });
    await test('a seat in the back', async () => {
      await a((g) => g.go({ v: 0 }));
      await b((g) => g.go({ mode: 'foot', E: g.online.near[0].E + 2, N: g.online.near[0].N, v: 0 }));
      await sleep(1500);
      assert(await b((g) => g.offers().some((o) => o?.id === 'in')), 'no seat is offered');
      await b((g) =>
        g
          .offers()
          .find((o) => o?.id === 'in')
          .go(),
      );
      await until(b, (g) => g.play.mode === 'guest', 'the seat');
      await a((g) => g.go({ v: 12 }));
      await sleep(4000);
      const d = await b((g) => Math.hypot(g.play.me.vx, g.play.me.vz));
      assert(d > 8, 'the guest does not move: ' + d);
      const seats = [await a((g) => [g.sat, g.seat, g.online.levels]), await b((g) => [g.sat, g.seat, g.online.levels])];
      assert(seats[0][1] === 1 && seats[1][0] > 10, 'nobody is seen in the seats: ' + JSON.stringify(seats));
      const own = await b((g) => g.mine);
      assert(own === 1, 'the guest sees themselves on seat ' + own + ', the driver’s is 0');
      await b((g) => g.online.act('wave'));
      await until(a, (g) => g.act === 'wave', 'the guest to wave');
      await a((g) => g.go({ v: 0 }));
      await sleep(1500);
      await b((g) => g.play.enter('foot', {}));
      await until(a, (g) => g.online.near[0]?.vehicle === null, 'the guest out again');
    });
    await test('nobody is kept on a seat, and no stranger keeps one', async () => {
      const on = async () => {
        await a((g) => g.go({ mode: 'drive', v: 0 }));
        await b((g) => g.go({ mode: 'foot', E: g.online.near[0].E + 2, N: g.online.near[0].N, v: 0 }));
        await until(b, (g) => g.offers().some((o) => o?.id === 'in'), 'a seat');
        await b((g) => g.offers().find((o) => o?.id === 'in').go()); // prettier-ignore
        await until(b, (g) => g.play.mode === 'guest', 'to sit');
        await a((g) => g.go({ v: 12 }));
        await until(b, (g) => g.play.ride?.speed > 8, 'the ride');
      };
      await on(); // the driver does not stop
      await b((g) => ((g.play.input ??= {}).use = true));
      await until(b, (g) => g.play.mode === 'foot', 'to get off at full speed', 2000);
      await b((g) => (g.play.input.use = false));
      await on(); // the driver wants friends only
      await a((g) => g.online.setRiders('friends'));
      await until(b, (g) => g.play.mode === 'foot', 'the stranger to be put down', 2000);
      await a((g) => g.online.setRiders('all'));
      await sleep(2000); // to climb out, before the next part begins far away
    });
    await test('a taxi with a guest: asked, fetched, driven, paid', async () => {
      await a((g) => g.go({ mode: 'drive', id: 'tuktuk', E: 0, N: 9000, yaw: 0, v: 0 }));
      await b((g) => ((g.hud.way.goal = { E: 0, N: 9600 }), g.go({ mode: 'foot', E: 2, N: 9000, v: 0 })));
      await sleep(2000);
      await b((g) => g.online.say('do taxi'));
      await until(a, (g) => g.online.asks, 'somebody who wants a taxi');
      console.log('     ', await a((g) => g.online.asks.name.en + ': ' + g.online.asks.words.en));
      await a((g) => g.online.asks.answer(true));
      await until(b, (g) => g.hints.some((h) => /is coming for you/.test(h)), 'a driver');
      await b((g) => g.online.sit(g.online.near[0].id));
      await until(b, (g) => g.play.mode === 'guest', 'the seat');
      await until(a, (g) => g.goal?.[1] === 9600, 'the way to be shown to the driver');
      await a((g) => g.go({ v: 45 }));
      await until(a, (g) => g.S.N > 9560, 'the way there', 20000);
      await a((g) => g.go({ v: 0 }));
      await until(a, (g) => g.paid === 50, 'the fare');
      await until(b, (g) => g.hints.includes('Here we are!'), 'the end of the ride');
      await b((g) => g.play.enter('foot', {}));
    });
    await test('a photo together, a convoy', async () => {
      await sleep(1500);
      await a((g) => g.online.say('do photo'));
      await until(b, (g) => g.online.asks, 'the question');
      await b((g) => g.online.asks.answer(true));
      for (const p of two) await until(p, (g) => g.heard.some((h) => h[0] === 'photo'), 'the moment');
      await sleep(6000); // one question in ten seconds from the same person
      await a((g) => g.online.say('do convoy'));
      await until(b, (g) => g.online.asks, 'the question');
      await b((g) => (g.go({ mode: 'drive', id: 'scooter' }), g.online.asks.answer(true)));
      await a((g) => (g.online.start(), g.go({ v: 30 })));
      await until(b, (g) => g.goal?.[1] > g.S.N + 150, 'the way after the one who leads', 15000);
      await b((g) => g.online.quit());
      await a((g) => (g.online.quit(), g.go({ v: 0 })));
    });
    await test('a race to the marker', async () => {
      await a((g) => ((g.S.v = 0), g.go({ mode: 'drive', id: 'tuktuk', v: 0 })));
      await b((g) => g.go({ mode: 'drive', id: 'motorbike', v: 0 }));
      await a((g) => (g.hud.way.goal = { E: g.S.E, N: g.S.N + 260 }));
      await sleep(9000);
      await a((g) => g.online.say('do race'));
      await until(b, (g) => g.online.asks, 'the question');
      console.log('     ', await b((g) => g.online.asks.name.en + ': ' + g.online.asks.words.en));
      await b((g) => g.online.asks.answer(true));
      await until(a, (g) => g.online.game?.with.size === 1, 'the answer');
      await a((g) => g.online.start());
      await until(b, (g) => g.hints.includes('Go!'), 'the start');
      await a((g) => g.go({ yaw: Math.atan2(g.online.game.E - g.S.E, g.online.game.N - g.S.N), v: 25 }));
      await b((g) => g.go({ yaw: Math.atan2(g.online.game.E - g.S.E, g.online.game.N - g.S.N), v: 20 }));
      await until(b, (g) => g.hints.some((h) => /^Number 2/.test(h)), 'the finish', 25000);
      console.log('     ', (await b((g) => g.hints.slice(-3))).join(' | '));
    });
    await test('hidden is gone, for both; alone is alone', async () => {
      await b((g) => g.online.hide(g.online.near[0].id));
      await until(a, (g) => g.online.near.length === 0, 'to be hidden');
      await b((g) => g.online.forgive());
      await until(a, (g) => g.online.near.length === 1, 'to be forgiven');
      await b((g) => g.online.setAlone(true));
      await until(a, (g) => g.online.near.length === 0, 'the farewell');
      assert.equal(await b((g) => g.online.state), 'alone');
    });
    await test('a room by link', async () => {
      const link = await a((g) => (g.online.makeRoom(), g.online.room.link));
      console.log('     ', link);
      await b((g, h) => ((location.hash = h), g.hash()), link.slice(link.indexOf('#')));
      // that one plays alone just now: a link asks, only the button joins
      await sleep(2500);
      assert.deepEqual(await b((g) => [g.online.invited, g.online.state]), [true, 'alone'], 'pulled in by a link');
      assert.equal(await a((g) => g.online.near.length), 0, 'seen before saying yes');
      await b((g) => g.online.meet());
      for (const p of two) await until(p, (g) => g.online.near[0]?.friend, 'the friend');
      await b((g) => g.online.visit(g.online.near[0].id));
      await until(a, (g) => g.online.asks, 'the question');
      await a((g) => g.online.asks.answer(true));
      await sleep(700);
      assert(await b((g) => Math.hypot(g.play.me.x - g.online.near[0].E, g.play.me.z + g.online.near[0].N) < 20 || g.play.mode === 'foot')); // prettier-ignore
    });
    await test('two friends in one train stay in their places', async () => {
      // the same train for both, from the timetable: one sits, the other one stands two metres away and then walks up to them
      const on = (p, seat, same) => p(async (g, seat, same) => {
        g.T ??= await g.trains((n) => import('node:fs/promises').then((f) => f.readFile(new URL('../js/th/transit/data/' + n, 'file://' + process.cwd() + '/server/'))), ['south']);
        const { transit, trains } = g.T, l = transit.lines.find((q) => q.id === 'south');
        let best = same;
        // the first one that runs now and in ten seconds as well; they all stand at their stations at the same time, for up to 116 s
        const runs = (t) => { const L = new Map(); l.each(t, 0, l.len, (no, way, _, s, v) => Math.abs(v) > 10 && l.kindOf(no) !== 'freight' && L.set(no * 2 + way, [no, way])); return L; };
        for (let k = 0; k < 1500 && !best; k++) {
          const later = runs(transit.time() + 10);
          for (const [q, a] of runs(transit.time())) if (later.has(q)) { best = [0, ...a]; break; }
          if (!best) await new Promise((r) => setTimeout(r, 100));
        }
        const trip = trains.train(l, best[1], best[2]);
        trains.aboard(trip, { x: 0, z: 0 });
        transit.me.seat = seat;
        return [...best, trip.key];
      }, seat, same); // prettier-ignore
      const which = await on(a, { hip: [1, 1.7, 0.9], f: 1 });
      await on(b, null, which);
      const inside = (p) => p((g) => {
        const o = g.online.near[0], c = g.online.carrier(g.online.aboard().id), q = c.clone().invert(), f = (E, y, N) => { const v = g.play.ctx_v(E, y, N).applyMatrix4(q); return [v.x, v.y, v.z]; };
        return { v: Math.hypot(g.play.me.vx, g.play.me.vz), me: [g.online.aboard().x, g.online.aboard().z], o: f(o.E, o.y, o.N), taken: g.online.taken(...g.play.ctx_v(o.E, o.y + 0.52, o.N).toArray()) };
      }); // prettier-ignore
      for (const p of two)
        await until(p, (g) => g.online.near.length === 1 && g.online.near[0].d < 12, 'the friend in the train');
      await sleep(3000);
      let worst = 0;
      for (let k = 0; k < 20; k++, await sleep(100)) {
        const [p, q] = await Promise.all([inside(a), inside(b)]);
        assert(p.v > 5, 'the train stands');
        worst = Math.max(worst, Math.hypot(p.o[0] - q.me[0], p.o[2] - q.me[1]), Math.hypot(q.o[0] - p.me[0], q.o[2] - p.me[1]));
        assert(q.taken && !p.taken, 'the seat of the one who sits is taken, the place of the other one is not');
      }
      console.log('      at', (await inside(a)).v.toFixed(0), 'm/s nobody is further than', (worst * 100).toFixed(1), 'cm from their place in the carriage'); // prettier-ignore
      assert(worst < 0.06);
      for (const p of two) await p((g) => (g.play.enter('foot', { x: 0, z: 0 }), g.go({ mode: 'foot', E: 0, N: 0, v: 0 })));
    });
    console.log('bytes', await a((g) => g.online.traffic));
  } catch (e) {
    console.log('FAIL', e.message);
    process.exit(1);
  }
  process.exit(0);
}

// ---- one player ----
// the clock of the second one's device is 47 s slow
const right = Date.now;
if (workerData.i) Date.now = () => right() - 47000;
const { page } = await import('../tools/test/online-page.mjs'),
  Plain = globalThis.WebSocket,
  G = await page(class extends Plain { constructor(u) { super(u, { headers: { origin: 'http://localhost:8800' } }); } }); // prettier-ignore
let last = performance.now();
setInterval(() => {
  const t = performance.now();
  G.step(Math.min(0.1, (t - last) / 1000));
  last = t;
}, 16);
parentPort.on('message', async ({ id, f, a }) => {
  try {
    const r = await (0, eval)(`(${f})`)(G, ...a);
    parentPort.postMessage({ id, ok: r === undefined ? null : JSON.parse(JSON.stringify(r) ?? 'null') });
  } catch (e) {
    parentPort.postMessage({ id, bad: e.stack.slice(0, 500) });
  }
});
