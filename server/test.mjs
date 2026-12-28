// Tries the whole thing on this machine: starts server/dev.sh itself (port $PORT or 8791, needs wrangler or WRANGLER), then two players who meet, ride
// together and part, private rooms, strangers who send rubbish, lines that break, halls that sleep, a full world, a day that is used up, and
// several halls side by side.     node server/test.mjs [part of a name]
import { spawn, execFileSync } from 'node:child_process';
import { rmSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert';
import { Bot, socket, sleep, ask, URL_ } from './bots.mjs';
import {
  GAMES,
  M,
  BYE,
  MODE,
  MODES,
  VERSION,
  EMPTY,
  Out,
  In,
  writeMove,
  writeLook,
  readMove,
  moveLength,
} from '../js/play/online/wire.js';
import { newCode } from '../js/play/online/words.js';
import { Together, fare } from '../js/play/online/together.js';
const only = process.argv[2] || '';
let server;
const LIVE = (process.env.STATE || '/tmp/flyaround-online-test') + '-live';
async function start(limits, world = 'yes', live = false) {
  const STATE = process.env.STATE || '/tmp/flyaround-online-test';
  rmSync(STATE, { recursive: true, force: true });
  let dev = new URL('./dev.sh', import.meta.url).pathname;
  if (live) {
    // a copy whose settings can be changed while it runs
    rmSync(LIVE, { recursive: true, force: true });
    for (const d of ['server', 'js/play/online'])
      cpSync(new URL('../' + d, import.meta.url), LIVE + '/' + d, { recursive: true });
    dev = LIVE + '/server/dev.sh';
  }
  server = spawn(dev, [process.env.PORT || '8791', JSON.stringify({ door: false, address: 400, ...limits })], { env: { ...process.env, STATE, WORLD: world, CI: '1', WRANGLER_SEND_METRICS: 'false' }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); // prettier-ignore
  server.log = '';
  for (const s of [server.stdout, server.stderr]) s.on('data', (d) => (server.log += d));
  for (let i = 0; i < 80; i++) {
    await sleep(500);
    if (await ask('/day').then(() => true, () => false)) return; // prettier-ignore
  }
  throw new Error('the server does not start: ' + server.log);
}
async function stop() {
  if (!server) return;
  const s = server;
  server = null;
  const over = new Promise((r) => s.on('exit', r));
  process.kill(-s.pid, 'SIGTERM');
  await Promise.race([over, sleep(4000)]);
  try {
    process.kill(-s.pid, 'SIGKILL');
  } catch {
    // it has gone by itself
  }
  await sleep(500);
  const bad = s.log.split('\n').filter((l) => /Error|error/.test(l) && !/cgroup|workerd\/|Network connection lost/.test(l));
  assert.equal(bad.length, 0, 'the server complains: ' + s.log.slice(0, 3000));
}
process.on('exit', () => {
  if (server) process.kill(-server.pid, 'SIGKILL');
});
// a picture 30 times a second for these bots
let running = [];
setInterval(() => running.forEach((b) => b.step()), 33).unref();
const bot = (o) => {
  const b = new Bot(o);
  b.heard = [];
  for (const e of ['join', 'leave', 'say', 'seat', 'answer', 'bump', 'play', 'state']) b.net.on(e, (...a) => b.heard.push([e, ...a])); // prettier-ignore
  b.join();
  running.push(b);
  return b;
};
const until = async (f, what, ms = 8000) => {
  const t = Date.now();
  for (; Date.now() - t < ms; await sleep(30)) if (f()) return Date.now() - t;
  assert.fail('waited in vain: ' + what);
};
const part = (b, why) => (b.net.leave(), (running = running.filter((x) => x !== b)), why);
const all = () => running.forEach((b) => part(b));
const other = (b, c) => b.net.others.get(c.net.tag);
// a bot that takes part in things: what it was told is in b.told; b.at = where it is put, with b.v the speed there
const partner = (o) => {
  const b = bot(o);
  b.told = [];
  b.v = 0;
  b.together = new Together({ net: b.net, clock: b.net.clock, tell: (what, g, ...more) => (b.told.push([what, g, ...more]), what === 'offer' && b.yes?.(g)) }); // prettier-ignore
  b.me = { ...EMPTY, E: o.E, N: o.N, mode: o.mode ?? MODE.drive };
  b.step = () => {
    const dt = 1 / 30;
    if (b.to) {
      const d = Math.hypot(b.to[0] - b.me.E, b.to[1] - b.me.N),
        v = Math.min(b.v, d * 1.5),
        yaw = Math.atan2(b.to[0] - b.me.E, b.to[1] - b.me.N);
      Object.assign(b.me, { yaw, vE: Math.sin(yaw) * v, vN: Math.cos(yaw) * v });
      b.me.E += b.me.vE * dt;
      b.me.N += b.me.vN * dt;
    }
    b.net.step(b.me, dt);
    b.together.step(b.net.riding?.on.s ? { ...b.me, E: b.net.riding.on.s.E, N: b.net.riding.on.s.N } : b.me, b.net.riding?.on);
  };
  return b;
};
// a seat in a car that drives on meanwhile: asked again until it is within reach
const board = async (b, a, seat) => {
  let next = 0;
  const again = () => {
    if (Date.now() < next || b.net.riding) return;
    next = Date.now() + 700;
    b.me = { ...b.me, E: a.me.E, N: a.me.N, jump: true };
    setTimeout(() => ((b.me.jump = false), b.net.riding || b.net.ask(other(b, a), seat)), 100);
  };
  await until(() => (again(), b.net.riding), 'the seat', 12000);
};
const stand = (b) => (b.step = () => b.net.step({ ...b.me, vE: 0, vN: 0, vy: 0, turn: 0 }, 1 / 30));
// a line without any manners
function raw(q = `v=${VERSION}&a=0,0`) {
  const ws = socket(`${URL_}/play?${q}`),
    x = { ws, got: [], code: null };
  ws.binaryType = 'arraybuffer';
  ws.onmessage = (e) => x.got.push(e.data);
  ws.onclose = (e) => (x.code = e.code);
  ws.onerror = () => {};
  x.open = new Promise((r) => ((ws.onopen = r), ws.addEventListener('close', r)));
  x.send = (o) => ws.readyState === 1 && ws.send(o instanceof Out ? o.done() : o);
  x.hello = () => x.send(writeLook(new Out().u8(M.HELLO).u8(VERSION).bytes(crypto.getRandomValues(new Uint8Array(24))), { name: [1, 1, 1], lang: 'en', kind: 255, colour: 0, look: [] })); // prettier-ignore
  return x;
}

const PARTS = {
  open: {
    limits: { players: 300, hall: 300, fill: 300, units: 1e9, awake: 1e9 },
    tests: {
      async 'two meet, see each other move, talk and part'() {
        const a = bot({ seed: 1, E: 100, N: 100 }),
          b = bot({ kind: 'run', seed: 2, E: 103, N: 100 });
        await until(() => other(a, b)?.s && other(b, a)?.s, 'to see each other');
        await sleep(4000);
        const s = other(a, b).s,
          off = Math.hypot(s.E - b.me.E, s.N - b.me.N);
        assert(off < 8, 'shown ' + off + ' m away');
        assert.deepEqual(other(a, b).look.name, b.net.look.name);
        assert(Math.abs(a.net.clock.now() - b.net.clock.now()) < 60, 'the clocks differ');
        a.net.say(3);
        await until(() => b.heard.some((h) => h[0] === 'say' && h[2] === 3), 'the phrase');
        a.net.bump(other(a, b), 2, -1, 0.9, -0.5);
        await until(
          () => b.heard.some((h) => h[0] === 'bump' && h[2] === 2 && h[3] === -1 && h[4] === 0.9 && h[5] === -0.5),
          'the bump',
        );
        // leaning on somebody for five seconds, sixty times a second: told now and then, and nobody is thrown out for it
        const pushes = () => b.heard.filter((h) => h[0] === 'bump').length,
          before = pushes();
        for (let k = 0; k < 300; k++) (a.net.bump(other(a, b), 0.2, 0.1), await sleep(16));
        assert.equal(a.net.state, 'on', 'thrown out for leaning on somebody');
        assert(pushes() > before && pushes() - before < 14, pushes() - before + ' pushes');
        a.net.play({ op: 0, game: 1, id: 77, n: 3, t: a.net.clock.now() + 5000, E: 500, N: 600, x: 42 });
        await until(() => b.heard.some((h) => h[0] === 'play' && h[2].id === 77 && h[2].x === 42 && Math.abs(h[2].t - b.net.clock.now() - 5000) < 500), 'the race'); // prettier-ignore
        part(b);
        await until(() => a.net.others.size === 0, 'the farewell');
      },
      async 'who stands still is seen by those who come later, and costs nothing'() {
        const a = bot({ seed: 1, E: 5000, N: 100 });
        stand(a);
        await until(() => a.net.state === 'on', 'the world');
        await sleep(12000);
        const n = a.net.msgsOut;
        await sleep(4000);
        assert.equal(a.net.msgsOut, n, 'somebody who stands still talks');
        const b = bot({ seed: 2, E: 5020, N: 100 });
        await until(() => other(b, a)?.s, 'the one who stands');
        assert(Math.hypot(other(b, a).s.E - 5000, other(b, a).s.N - 100) < 0.1);
      },
      async 'a race: the same start and the same result for all'() {
        const a = partner({ seed: 31, E: 0, N: 20000 }),
          b = partner({ seed: 32, E: 5, N: 20000 }),
          c = partner({ seed: 33, E: 10, N: 20000 });
        await until(() => a.net.others.size === 2 && b.net.others.size === 2 && c.net.others.size === 2, 'the others');
        await sleep(500);
        b.yes = (g) => b.together.join(g);
        c.yes = (g) => c.together.join(g);
        const g = a.together.offer('race', { E: 0, N: 20300 }, a.me);
        await until(() => g.with.size === 2 && b.together.mine()?.with.size === 2, 'the two others to join');
        a.together.start(g);
        await until(() => [b, c].every((x) => x.told.some((t) => t[0] === 'count' && t[2] === 0)), 'the start');
        assert(Math.abs(b.together.mine().t0 - g.t0) < 50, 'not the same start');
        for (const [x, v] of [[a, 40], [b, 55], [c, 30]]) ((x.to = [x.me.E, 20300]), (x.v = v)); // prettier-ignore
        await until(() => [a, b, c].every((x) => x.told.some((t) => t[0] === 'over' && t[2] === 'done')), 'the finish', 25000);
        const order = (x) => x.told.filter((t) => t[0] === 'over')[0][1].results.map((r) => (r.who === 'me' ? x.net.tag : r.who.tag)).join(); // prettier-ignore
        assert.equal(order(a), [b, a, c].map((x) => x.net.tag).join());
        assert.equal(order(b), order(a));
        assert.equal(order(c), order(a));
      },
      async 'a race of five: all get a place, whoever leaves is not waited for'() {
        const L = [0, 1, 2, 3, 4].map((i) => partner({ seed: 34 + i, E: i * 4, N: 24000 })),
          [a, ...rest] = L,
          of = (x) => x.together.mine();
        await until(() => L.every((x) => x.net.others.size === 4), 'the others');
        await sleep(500);
        for (const [i, x] of rest.entries()) x.yes = (g) => setTimeout(() => x.together.join(g), 200 + 300 * i);
        const g = a.together.offer('race', { E: 0, N: 24300 }, a.me);
        await until(() => g.with.size === 4, 'the four others to join');
        await sleep(300);
        assert.deepEqual(
          L.map((x) => of(x)?.with.size),
          [4, 4, 4, 4, 4],
          'not everybody knows of everybody',
        );
        a.together.start(g);
        await until(() => L.every((x) => x.told.some((t) => t[0] === 'count' && t[2] === 0)), 'the start');
        L.forEach((x, i) => ((x.to = [x.me.E, 24300]), (x.v = 60 - 8 * i)));
        L[4].together.leave(of(L[4]));
        await sleep(500);
        for (const x of [L[0], L[1]]) for (const l of x.net.lines) l.ws.close(); // the line of two of them breaks, also of the one who asked
        await until(
          () => L.slice(0, 4).every((x) => x.told.some((t) => t[0] === 'over' && t[2] === 'done')),
          'the finish',
          25000,
        );
        for (const x of L.slice(0, 4)) assert.equal(x.told.find((t) => t[0] === 'over')[1].results.length, 4);
      },
      async 'driving together lasts as long as they like, and leads to where the first one is'() {
        const a = partner({ seed: 41, E: 0, N: 26000 }),
          b = partner({ seed: 42, E: 20, N: 26000 }),
          c = partner({ seed: 43, E: 40, N: 26000 });
        await until(() => [a, b, c].every((x) => x.net.others.size === 2), 'the others');
        await sleep(500);
        b.yes = (g) => b.together.join(g);
        const g = a.together.offer('convoy', { E: 0, N: 26000 }, a.me);
        await until(() => g.with.size === 1 && b.together.mine() && c.told.some((t) => t[0] === 'offer'), 'the yes of one');
        for (const x of [a, b, c]) for (const q of x.together.games.values()) q.made -= 61e3; // a minute later
        ((a.to = [0, 26200]), (a.v = 40));
        await until(() => b.together.mine()?.N > 26150, 'the goal to go with the first one');
        assert.equal(a.together.mine(), g, 'over for the first one');
        assert.equal(c.together.mine(), undefined);
        b.together.leave(b.together.mine());
        await until(() => g.state === 'over', 'the end when nobody follows');
      },
      async 'an evening is offered to the friends of the room only, and a game nobody knows to no one'() {
        const code = newCode(),
          a = bot({ seed: 51, E: 0, N: 32000, code, open: true }),
          b = bot({ seed: 52, E: -100000, N: 300000, code, open: true }),
          c = bot({ seed: 53, E: 3, N: 32000 }),
          word = (game) => ({ op: 0, game, id: 7, E: 0, N: 32000, t: a.net.clock.now(), x: 1 }),
          heard = (x, game) => x.heard.filter((h) => h[0] === 'play' && h[2].game === game).length,
          eve = GAMES.indexOf('evening');
        await until(() => other(b, a)?.friend && other(c, a)?.s, 'the friend and the stranger');
        assert(a.net.evenings && a.net.world, 'the server does not say what it knows');
        a.net.play(word(eve));
        await until(() => heard(b, eve), 'the evening');
        await sleep(400);
        assert.equal(heard(c, eve), 0, 'a stranger hears of it');
        a.net.play(word(GAMES.length));
        a.net.play(word(GAMES.indexOf('photo')));
        await until(() => heard(c, GAMES.indexOf('photo')), 'the photo');
        assert.equal(heard(b, GAMES.length) + heard(c, GAMES.length), 0, 'passed on what it does not know');
        assert(a.net.state === 'on', 'thrown out for one word');
      },
      async 'a story for two: only the friend hears where it stands, answers, and is back in it after a broken line'() {
        const code = newCode(),
          a = partner({ seed: 61, E: 0, N: 36000, code, open: true }),
          b = partner({ seed: 62, E: 90000, N: 300000, code, open: true, mode: MODE.foot }),
          c = partner({ seed: 63, E: 5, N: 36000 }),
          big = 0xf0a51207, // all 32 bits have to arrive
          of = (x, what) => x.told.filter((t) => t[0] === what && t[1].game === 'story');
        await until(() => other(b, a)?.friend && other(a, b) && other(c, a)?.s, 'the friend and the stranger');
        assert(a.net.stories, 'the server does not say what it knows');
        a.yes = b.yes = c.yes = () => {};
        const g = a.together.offer('story', { E: 0, N: 36000, x: big, n: 201 }, a.me);
        await until(() => of(b, 'offer').length, 'the question');
        const h = of(b, 'offer')[0][1];
        assert.deepEqual([h.x, h.n], [big, 201]);
        // a race goes on beside it
        a.together.offer('race', { E: 0, N: 37000 }, a.me);
        assert.equal(a.together.of('story'), g);
        b.together.join(h);
        await until(() => g.with.size === 1, 'the yes');
        a.together.mark(g, big + 1);
        await until(() => of(b, 'mark').length, 'where it stands');
        assert.equal(of(b, 'mark')[0][3].x, big + 1);
        b.together.mark(h, 7, 2);
        await until(() => of(a, 'mark').length, 'the answer');
        assert.deepEqual([of(a, 'mark')[0][3].x, of(a, 'mark')[0][3].n], [7, 2]);
        for (const l of b.net.lines) l.ws.close();
        await until(() => !other(a, b), 'the break');
        assert.equal(g.state, 'on', 'the driver goes on alone');
        await until(() => other(a, b) && g.with.has(other(a, b)), 'the friend again', 20000);
        await sleep(300);
        a.together.mark(g, big + 2);
        await until(() => of(b, 'mark').some((t) => t[3].x === big + 2), 'where it stands after the break');
        b.together.leave(h);
        await until(() => !g.with.size, 'the friend to leave');
        assert.equal(g.state, 'on', 'the driver goes on when the friend has got off');
        a.together.leave(g);
        assert.equal(of(c, 'offer').length + of(c, 'mark').length, 0, 'a stranger hears of it');
      },
      async 'a taxi for a real guest'() {
        const guest = partner({ seed: 41, E: 0, N: 28000, mode: MODE.foot }),
          a = partner({ seed: 42, E: 40, N: 28000 }),
          b = partner({ seed: 43, E: 60, N: 28000 });
        await until(() => [guest, a, b].every((x) => x.net.others.size === 2), 'the others');
        await sleep(500);
        for (const x of [a, b]) x.yes = (g) => x.together.join(g);
        const g = guest.together.offer('taxi', { E: 0, N: 28700 }, guest.me);
        await until(() => g.driver, 'a driver');
        const taxi = g.driver.tag === a.net.tag ? a : b,
          late = taxi === a ? b : a;
        await until(() => taxi.together.mine()?.driver === 'me' && !late.together.mine(), 'to be told who drives');
        Object.assign(taxi, { to: [3, 28000], v: 15 });
        await until(() => Math.abs(taxi.me.E - 3) < 0.5 && Math.hypot(taxi.me.vE) < 0.5, 'the taxi', 12000);
        guest.net.ask(g.driver, 1);
        await until(() => guest.net.riding, 'the seat');
        Object.assign(taxi, { to: [3, 28700], v: 60 });
        await until(() => taxi.told.some((t) => t[0] === 'over' && t[2] === 'there'), 'to get there', 30000);
        assert.equal(fare(700), 50);
        guest.net.off();
        await until(() => !guest.net.riding, 'to be out again');
      },
      async 'a seat in a friend’s tuk-tuk'() {
        const a = bot({ kind: 'car', seed: 5, E: 0, N: 9000 }),
          b = bot({ seed: 6, E: 3, N: 9003 }),
          c = bot({ seed: 7, E: 6, N: 9003 });
        for (const x of [b, c]) stand(x);
        await until(() => other(b, a)?.s && other(c, b)?.s && other(a, c)?.s && a.me.mode === MODE.drive, 'the others');
        await board(b, a, 1);
        await until(() => other(c, b).host === other(c, a) && other(a, b).host === 'me', 'that all know');
        // asking for the time, a few times after coming in, does not count
        const spoken = () => b.net.msgsOut + b.net.pings.length,
          n = spoken();
        c.net.ask(other(c, a), 1);
        await until(() => c.heard.some((h) => h[0] === 'answer' && h[1] === 3), 'that it is taken');
        await sleep(2500);
        assert(spoken() - n < 4, 'a passenger talks: ' + (spoken() - n));
        const d = bot({ seed: 8, E: 20, N: 9003 }); // comes later and has to know as well
        await until(() => other(d, b)?.host && other(d, b).host === other(d, a), 'the seat for a newcomer');
        a.net.off(other(a, b));
        await until(() => !b.net.riding && other(c, b).host === null, 'the way out');
        await board(b, a, 2);
        part(a);
        await until(() => !b.net.riding && other(c, b).host === null, 'the way out when the driver goes');
      },
      async 'a private room is private, and its people see each other across the country'() {
        const code = newCode(),
          a = bot({ seed: 1, E: 100, N: 100, code }),
          b = bot({ seed: 2, E: -168000, N: 559000, code }),
          c = bot({ seed: 3, E: 105, N: 100 });
        await until(() => other(a, b)?.s && other(b, a)?.s, 'friends');
        assert(other(a, b).friend);
        await sleep(1500);
        assert.equal(a.net.others.size, 1);
        assert(!c.net.others.has(a.net.tag));
        const o = await fetch(URL_.replace('ws', 'http') + '/play?v=1&a=0,0');
        assert.equal(o.status, 404);
        const x = raw(`v=${VERSION}&a=0,0&r=HELLOYOU`);
        await until(() => x.code === BYE.bad, 'that a wrong code is refused');
      },
      async 'strangers further away are told nothing, not even roughly'() {
        const E = 200000,
          a = bot({ seed: 1, E, N: 0 }),
          b = bot({ seed: 2, E: E + 1800, N: 0 }),
          c = bot({ kind: 'car', seed: 3, E: E + 2600, N: 0 });
        stand(a);
        stand(b);
        c.step = () => c.net.step({ ...EMPTY, mode: MODE.drive, E: E + 2600, N: 0 }, 1 / 30);
        await until(() => [a, b, c].every((x) => x.net.state === 'on') && other(b, c)?.s, 'the world');
        await sleep(2000);
        c.net.play({ op: 1, game: 1, id: 5, n: 0, t: Date.now(), E, N: 0, x: 0 }); // nor by something said
        c.net.say(1);
        await sleep(1000);
        assert.equal(a.net.others.size, 0, 'told of somebody 1.8 km away');
        assert(!a.heard.some((h) => ['join', 'play', 'say'].includes(h[0])));
        // whoever flies is seen from further away, but does not see the walker below any better
        c.step = () => c.net.step({ ...EMPTY, mode: MODE.fly, E: E + 2600, N: 0, y: 300 }, 1 / 30);
        await until(() => other(a, c)?.s, 'the one who flies');
        await sleep(500);
        assert(!other(c, a), 'from above everybody is seen');
        c.step = () => c.net.step({ ...EMPTY, mode: MODE.foot, E: E + 2600, N: 0 }, 1 / 30);
        await until(() => !other(a, c), 'the one who has landed to be gone');
      },
      async 'nobody of the open world can ask to come'() {
        const a = bot({ seed: 1, E: 220000, N: 0 }),
          b = bot({ seed: 2, E: 220003, N: 0 });
        let asked = 0;
        b.net.on('visit', () => asked++);
        await until(() => other(a, b)?.s, 'each other');
        a.net.visit(other(a, b));
        a.net.visit(other(a, b), 1);
        await sleep(700);
        assert.equal(asked, 0);
        assert(a.net.world);
      },
      async 'blocked is gone, for both'() {
        const a = bot({ seed: 1, E: 100, N: 20000 }),
          b = bot({ seed: 2, E: 105, N: 20000 });
        await until(() => other(a, b)?.s && other(b, a)?.s, 'each other');
        a.net.block(other(a, b));
        await until(() => !a.net.others.size && !b.net.others.size, 'peace');
        await sleep(2500);
        b.net.say(1);
        await sleep(500);
        assert(!a.net.others.size && !b.net.others.size && !a.heard.some((h) => h[0] === 'say'));
        a.net.forgive();
        await until(() => a.net.others.size && b.net.others.size, 'to be forgiven');
      },
      async 'after a sleep of the hall everybody is still there'() {
        const a = bot({ seed: 1, E: 100, N: 30000 }),
          b = bot({ kind: 'car', seed: 2, E: 105, N: 30000 }),
          c = bot({ seed: 3, E: 108, N: 30000 });
        stand(a);
        stand(c);
        await until(() => other(a, b)?.s && other(c, b)?.s, 'each other');
        c.net.ask(other(c, b), 1);
        await until(() => c.net.riding, 'the seat');
        await ask('/hall?do=forget');
        await sleep(2500);
        assert(Math.hypot(other(a, b).s.E - b.me.E, other(a, b).s.N - b.me.N) < 25);
        assert(other(a, c).host === other(a, b) && c.net.riding);
        a.net.say(4);
        await until(() => b.heard.some((h) => h[0] === 'say'), 'the phrase');
      },
      async 'the line breaks and comes back'() {
        const a = bot({ seed: 1, E: 100, N: 40000 }),
          b = bot({ seed: 2, E: 105, N: 40000 });
        await until(() => other(a, b)?.s, 'each other');
        const tag = b.net.tag;
        // pulled out: no goodbye, and a new line before the server has noticed
        const l = [...b.net.lines][0];
        l.ws.onmessage = null;
        l.ws.onclose = null;
        b.net.closed(l, 1006);
        assert.equal(b.net.state, 'joining');
        const ms = await until(() => b.net.state === 'on' && other(b, a)?.s, 'the way back');
        assert.equal(b.net.tag, tag, 'another person came back');
        await until(() => a.net.others.size === 1 && other(a, b)?.s, 'that it is one person');
        console.log('     back after', ms, 'ms');
      },
      async 'strangers who send rubbish hurt nobody'() {
        const a = bot({ seed: 1, E: 100, N: 100 }),
          b = bot({ seed: 2, E: 105, N: 100 });
        await until(() => other(a, b)?.s, 'each other');
        const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
        const L = [];
        let ends = 0;
        for (let k = 0; k < 40; k++) {
          const x = raw();
          await x.open;
          if (k % 4) x.hello();
          for (let i = 0; i < 60 && x.ws.readyState === 1; i++) {
            const kind = (k + i) % 9;
            if (kind === 0) x.send(rnd(1 + Math.floor(Math.random() * 200)));
            else if (kind === 1) x.send('x'.repeat(i * 10));
            else if (kind === 2) x.send(new Out().u8(M.MOVE).bytes(rnd(25)));
            else if (kind === 3)
              x.send(writeMove(new Out().u8(M.MOVE), { ...EMPTY, t: Date.now(), E: 1e7, N: -1e7, vE: 300, mode: MODE.foot })); // prettier-ignore
            else if (kind === 4) x.send(rnd(20000));
            else if (kind === 5) x.send(new Out().u8(1 + (i % 16)).bytes(rnd(i % 30)));
            else if (kind === 6) x.send(new Uint8Array(0));
            else if (kind === 7) x.send(new Out().u8(M.LOOK).bytes([255, 255, 255, 255, 255, 0, 0, 0, 200]));
            else x.send(new Out().u8(M.ASK).u8(i).u8(i));
          }
          await sleep(20);
          L.push(x);
        }
        await sleep(1500);
        for (const x of L) x.ws.readyState > 1 ? ends++ : x.ws.close();
        assert(ends > 30, 'only ' + ends + ' of 40 were shown the door');
        // and one who floods
        const f = raw();
        await f.open;
        f.hello();
        for (let i = 0; i < 400; i++) f.send(writeMove(new Out().u8(M.MOVE), { ...EMPTY, t: Date.now(), E: 100, N: 100 }));
        await until(() => f.code === BYE.flood, 'the door for the flood');
        assert(a.net.state === 'on' && b.net.state === 'on' && other(a, b)?.s);
        const h = b.net.msgsIn;
        await sleep(3000);
        assert(b.net.msgsIn > h, 'nothing moves any more');
        for (const o of [...a.net.others.values()]) assert(o === other(a, b) || !Number.isNaN(o.s?.E ?? 0));
      },
      async 'a changed page can send neither text nor a name of its own'() {
        const a = bot({ seed: 1, E: 0, N: 60000 }),
          got = [];
        stand(a);
        await until(() => a.net.state === 'on', 'the world');
        for (const e of ['join', 'look', 'say']) a.net.on(e, (...x) => got.push([e, ...x]));
        const good = { name: [1, 1, 1], lang: 'en', kind: 255, colour: 0, look: [] },
          letters = [...'EVILWORD'].map((c) => c.charCodeAt(0)),
          hello = (w) =>
            writeLook(
              new Out(99)
                .u8(M.HELLO)
                .u8(VERSION)
                .bytes(crypto.getRandomValues(new Uint8Array(24))),
              w,
            ),
          here = () => writeMove(new Out().u8(M.MOVE), { ...EMPTY, t: Date.now(), E: 3, N: 60000 });
        // names that are not on the lists, numbers that some use as a sign, letters among the clothes, text behind the end
        for (const w of [
          { name: [250, 1, 1] },
          { name: [1, 250, 1] },
          { name: [1, 1, 0] },
          { name: [1, 1, 69] },
          { name: [1, 1, 88] },
          { name: [1, 1, 200] },
          { look: letters },
        ]) {
          // prettier-ignore
          const x = raw(`v=${VERSION}&a=0,7`);
          await x.open;
          x.send(hello({ ...good, ...w }));
          x.send(here());
          await sleep(120);
          assert.equal(a.net.others.size, 0, 'let in: ' + JSON.stringify(w));
          x.ws.close();
        }
        const x = raw(`v=${VERSION}&a=0,7`);
        await x.open;
        x.send(hello(good));
        x.send(here());
        await until(() => a.net.others.size === 1, 'an honest one');
        x.send('EVILWORD');
        x.send(new Out().u8(M.SAY).bytes(letters)); // the first letter is no phrase
        x.send(new Out().u8(M.SAY).u8(2).bytes(letters)); // a phrase with something behind it
        x.send(writeLook(new Out(99).u8(M.LOOK), { ...good, name: [1, 1, 88] }));
        x.send(writeLook(new Out(99).u8(M.LOOK), good).bytes(letters));
        for (const i of [13, 14, 99]) x.send(new Out().u8(i).bytes(letters));
        await sleep(700);
        assert.deepEqual(
          got.filter((g) => g[0] === 'say').map((g) => g[2]),
          [2],
        );
        assert.deepEqual([...a.net.others.values()][0].look.name, [1, 1, 1]);
        assert.equal(got.filter((g) => g[0] === 'look').length, 0);
        x.ws.close();
      },
      async 'nobody moves faster than one can, or bumps from afar'() {
        const a = bot({ seed: 1, E: 0, N: 50000 }),
          x = raw(`v=${VERSION}&a=0,6`);
        stand(a);
        await until(() => a.net.state === 'on', 'the world');
        await x.open;
        x.hello();
        const at = (E, o) => x.send(writeMove(new Out().u8(M.MOVE), { ...EMPTY, t: Date.now(), E, N: 50000, ...o }));
        at(10);
        await until(() => a.net.others.size === 1 && [...a.net.others.values()][0].s, 'the stranger');
        const o = [...a.net.others.values()][0];
        at(300); // a jump nobody spoke of is shown as one, and only some of them are allowed
        await sleep(300);
        assert(Math.abs(o.s.E - 300) < 1 && o.track.L.at(-1).jump);
        for (let i = 0; i < 12; i++) at(1000 + i * 300);
        await sleep(400);
        assert(o.s.E < 2300, 'jumps as it likes: ' + o.s.E);
        x.send(new Out().u8(M.BUMP).u8(1).i8(40).i8(0));
        await sleep(300);
        assert(!a.heard.some((h) => h[0] === 'bump'), 'bumped from afar');
        x.ws.close();
      },
      async 'who is rowed about sitting is seen all the way'() {
        const a = bot({ seed: 1, E: 0, N: 70000 }),
          b = bot({ seed: 2, E: 5, N: 70000 }),
          t0 = Date.now();
        stand(a);
        b.step = () => b.net.step((b.me = { ...EMPTY, mode: MODE.sit, E: 5 + ((Date.now() - t0) / 1000) * 5, N: 70000, vE: 5, yaw: Math.PI / 2 }), 1 / 30); // prettier-ignore
        await until(() => other(a, b)?.s, 'the one in the boat');
        await sleep(6000);
        const off = Math.abs(other(a, b).s.E - b.me.E);
        assert(off < 3, 'shown ' + off.toFixed(1) + ' m away');
      },
      async 'pages from elsewhere and old pages are refused'() {
        const r = await new Promise((r) => {
          const ws = new WebSocket(`${URL_}/play?v=${VERSION}&a=0,0`, { headers: { Origin: 'https://example.com' } });
          ws.onopen = () => r('open');
          ws.onerror = ws.onclose = () => r('refused');
        });
        assert.equal(r, 'refused');
        const x = raw('v=0&a=0,0');
        await until(() => x.code === BYE.version, 'the word about the version');
      },
    },
  },
  full: {
    limits: { players: 4, hall: 4, fill: 4, units: 24, report: 100 },
    tests: {
      async 'a full world says so, and has room again when somebody leaves'() {
        const L = [1, 2, 3, 4].map((seed) => bot({ seed, E: seed * 5, N: 0 }));
        await until(() => L.every((b) => b.net.state === 'on'), 'four');
        const b = bot({ seed: 9, E: 0, N: 0 });
        await until(() => b.net.state === 'full', 'the word that it is full');
        assert(b.net.retry - performance.now() > 50000, 'it would knock again at once');
        assert(b.net.want);
        L.forEach((x) => part(x));
        await sleep(1000);
        b.net.retry = 0;
        await until(() => b.net.state === 'on', 'a place');
      },
      async 'when the day’s share is used up the world closes until midnight'() {
        const b = bot({ seed: 1, E: 0, N: 0 });
        await until(() => b.net.state === 'on', 'the world');
        const day = await ask('/day');
        for (let i = 0; i < 40 && b.net.state === 'on'; i++) {
          for (let k = 0; k < 10; k++) b.net.all(new Out().u8(M.TIME).u32(1));
          await sleep(1000);
        }
        assert.equal(b.net.state, 'closed', JSON.stringify(day));
        const wait = b.net.retry - performance.now(),
          midnight = (Math.floor(Date.now() / 86400e3) + 1) * 86400e3 - Date.now();
        assert(wait > midnight && wait < midnight + 660e3);
        const c = bot({ seed: 2, E: 0, N: 0 });
        await until(() => c.net.state === 'closed', 'the word for whoever comes now');
      },
    },
  },
  // as it goes out: only rooms
  rooms: {
    world: 'no',
    limits: { units: 1e9, awake: 1e9 },
    tests: {
      async 'there is no open world, and a room that wants to meet in it is a room like any other'() {
        const x = raw(),
          a = bot({ seed: 1, E: 0, N: 0 });
        await until(() => x.code === BYE.rooms && a.net.state === 'rooms', 'to be told so');
        await sleep(2500);
        assert(!a.net.want && !a.net.lines.size, 'it knocks again');
        const code = newCode(),
          b = bot({ seed: 2, E: 0, N: 0, code, open: true }),
          c = bot({ seed: 3, E: 2, N: 0, code }),
          d = bot({ seed: 4, E: 4, N: 0, code: newCode(), open: true });
        await until(() => other(b, c)?.friend && other(c, b)?.friend && d.net.state === 'on', 'the friend');
        await sleep(1500);
        assert(!d.net.others.size && b.net.others.size === 1, 'another room is seen');
        assert(!b.net.world);
      },
      async 'may I come to you: asked and answered in the room, hidden ones cannot even ask'() {
        const code = newCode(),
          a = bot({ seed: 1, E: 0, N: 0, code }),
          b = bot({ seed: 2, E: 50000, N: 0, code }),
          c = bot({ seed: 3, E: 90000, N: 0, code });
        for (const x of [a, b, c]) ((x.asked = []), x.net.on('visit', (o, w) => x.asked.push([o.tag, w])));
        await until(() => other(a, b)?.s && other(b, a)?.s && other(c, b)?.s, 'each other');
        a.net.visit(other(a, b));
        await until(() => b.asked.length, 'the question');
        assert.deepEqual(b.asked, [[a.net.tag, 0]]);
        b.net.visit(other(b, a), 1);
        await until(() => a.asked.length, 'the answer');
        assert.deepEqual(a.asked, [[b.net.tag, 1]]);
        assert.equal(c.asked.length, 0, 'a third one hears of it');
        const slot = [...other(c, b).lines.values()][0];
        b.net.block(other(b, c));
        await until(() => !c.net.others.has(b.net.tag), 'to be hidden');
        c.net.all(new Out().u8(M.VISIT).u8(slot).u8(0)); // a changed page still knows the number
        await sleep(500);
        assert.equal(b.asked.length, 1, 'asked by somebody hidden');
      },
      async 'hidden stays hidden: a new name, a new tab, the next day; both ways'() {
        const code = newCode(),
          mine = crypto.getRandomValues(new Uint8Array(8)),
          theirs = crypto.getRandomValues(new Uint8Array(8)),
          a = bot({ seed: 1, E: 0, N: 0, code, device: mine }),
          b = bot({ seed: 2, E: 3, N: 0, code, device: theirs }),
          c = bot({ seed: 3, E: 6, N: 0, code });
        await until(() => other(a, b)?.s && other(c, b)?.s && other(a, c)?.s, 'each other');
        a.net.block(other(a, b));
        await until(() => a.net.hidden.length === 1 && a.net.others.size === 1, 'the mark');
        const [mark] = a.net.hidden;
        c.net.block(other(c, b));
        await until(() => c.net.hidden.length === 1, 'the mark of the other one');
        assert.notEqual(c.net.hidden[0], mark, 'two people could compare whom they have hidden');
        c.net.forgive();
        // both come back in new tabs, under new names; a brings along what their device has kept
        const [ta, tb] = [a.net.tag, b.net.tag];
        part(a);
        part(b);
        const b2 = bot({ seed: 5, E: 3, N: 0, code, device: theirs }),
          a2 = bot({ seed: 4, E: 0, N: 0, code, device: mine, hidden: [mark] });
        await until(() => other(a2, c)?.s && other(b2, c)?.s && other(c, b2)?.s, 'the third one');
        await sleep(2500);
        assert(a2.net.tag !== ta && b2.net.tag !== tb);
        assert(!other(a2, b2) && !other(b2, a2), 'back with a new name');
        assert(
          ![...a2.heard, ...b2.heard].some((h) => h[0] === 'join' && [a2.net.tag, b2.net.tag].includes(h[1].tag)),
          'seen for a moment',
        );
        await ask('/hall?do=forget'); // also after a sleep of the hall
        await sleep(1500);
        assert(!other(a2, b2) && !other(b2, a2), 'back after a sleep');
        // what it does not hold against: another device, or one that has forgotten everything
        const b3 = bot({ seed: 6, E: 3, N: 0, code });
        await until(() => other(a2, b3)?.s, 'another device');
        a2.net.forgive();
        await until(() => other(a2, b2)?.s, 'to be forgiven');
      },
    },
  },
  // the switch OPEN, turned while people are inside
  closing: {
    world: 'yes',
    live: true,
    limits: { units: 1e9, awake: 1e9 },
    tests: {
      async 'OPEN = no puts everybody out and lets nobody in; yes opens again'() {
        const code = newCode(),
          L = [bot({ seed: 1, E: 0, N: 0 }), bot({ seed: 2, E: 3, N: 0 }), bot({ seed: 3, E: 0, N: 0, code }), bot({ seed: 4, E: 3, N: 0, code })], // prettier-ignore
          still = L[3],
          file = LIVE + '/server/wrangler.jsonc',
          turn = (a, b) => {
            const s = readFileSync(file, 'utf8');
            assert(s.includes(`"OPEN": "${a}"`));
            writeFileSync(file, s.replace(`"OPEN": "${a}"`, `"OPEN": "${b}"`));
          };
        await until(() => other(L[0], L[1])?.s && other(L[2], L[3])?.s, 'all to be in');
        stand(still); // says nothing by itself
        await sleep(1500);
        turn('yes', 'no');
        const ms = await until(() => L.every((b) => b.net.state === 'closed'), 'all to be out', 40000);
        console.log('      all four out', (ms / 1000).toFixed(1), 's after the switch');
        assert(
          L.every((b) => !b.net.others.size && b.net.retry - performance.now() > 3000e3),
          'they would knock again soon',
        );
        const x = raw();
        await until(() => x.code === BYE.day, 'the word for whoever comes now');
        turn('no', 'yes');
        await until(() => (L.forEach((b) => (b.net.retry = Math.min(b.net.retry, performance.now()))), L.every((b) => b.net.state === 'on')), 'to be open again', 40000); // prettier-ignore
      },
    },
  },
  halls: {
    limits: { players: 60, halls: 3, hall: 12, fill: 6, units: 1e9, awake: 1e9, report: 100 },
    tests: {
      async 'several halls: friends always in one, borders without a gap'() {
        // six in one town fill the first hall; the next town gets another one
        const town = [1, 2, 3, 4, 5, 6].map((seed) => bot({ seed, E: 4000 + seed * 4, N: 4000 }));
        await until(() => town.every((b) => b.net.state === 'on'), 'the town');
        const far = [11, 12].map((seed) => bot({ seed, E: 60000 + seed * 4, N: 4000 }));
        await until(() => far.every((b) => b.net.state === 'on'), 'the other town');
        const hall = (b) => [...b.net.lines][0].hall;
        assert(town.every((b) => hall(b) === hall(town[0])) && hall(far[0]) !== hall(town[0]) && hall(far[0]) === hall(far[1]));
        // somebody stands just beyond the edge, in a square of the second hall next to the first town
        const edge = bot({ seed: 21, E: 8100, N: 4000 });
        stand(edge);
        await until(() => edge.net.state === 'on', 'the one at the edge');
        const walker = bot({ kind: 'scooter', seed: 22, E: 6000, N: 4000 });
        walker.step = () => walker.net.step({ ...walker.me, E: 7000, N: 4000, mode: MODE.drive }, 1 / 30);
        // every hall tells the gate how it is doing, twice, so that all know the map
        for (let i = 0; i < 24; i++) {
          for (const b of [town[0], far[0], edge]) for (let k = 0; k < 12; k++) b.net.all(new Out().u8(M.TIME).u32(1));
          await sleep(1000);
        }
        const halls = await ask('/day');
        console.log('     ', Object.entries(halls.halls).map(([k, h]) => k + ': ' + h.n + ' in ' + Object.keys(h.areas).join(' ')).join('; ')); // prettier-ignore
        // drives over the edge at 15 m/s
        const t0 = Date.now();
        let seen = 0,
          most = 0;
        walker.step = () => {
          const t = (Date.now() - t0) / 1000;
          walker.me = { ...EMPTY, mode: MODE.drive, E: 7000 + t * 60, N: 4000, vE: 60, yaw: Math.PI / 2 };
          walker.net.step(walker.me, 1 / 30);
          if (!seen && other(walker, edge)) seen = walker.me.E;
          most = Math.max(most, walker.net.lines.size);
        };
        await sleep(32000);
        assert(seen, 'never saw the one at the edge');
        console.log('      saw the one at the edge from', Math.round(8100 - seen), 'm away, over', most, 'lines');
        assert(walker.net.state === 'on');
      },
    },
  },
};
let failed = 0;
for (const [name, p] of Object.entries(PARTS)) {
  const L = Object.entries(p.tests).filter(([t]) => (name + ' ' + t).includes(only));
  if (!L.length) continue;
  await start(p.limits, p.world, p.live);
  for (const [t, f] of L) {
    const at = Date.now();
    try {
      await f();
      console.log('ok  ', t, `(${((Date.now() - at) / 1000).toFixed(0)} s)`);
    } catch (e) {
      failed++;
      console.log('FAIL', t, '\n', e.stack.slice(0, 900));
    }
    all();
    await sleep(400);
  }
  try {
    await stop();
  } catch (e) {
    failed++;
    console.log('FAIL', e.message);
  }
}
process.exit(failed ? 1 : 0);
