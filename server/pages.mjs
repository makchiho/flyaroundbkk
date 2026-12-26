// The client as the game has it (js/play/online/index.js), twice, without a picture: two players meet through the server, walk and drive side by
// side, one rides with the other, they talk, hide and part.     server/dev.sh in one window, in the other: node server/pages.mjs
import { registerHooks } from 'node:module';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url).href,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
      const t = Date.now();
      await f();
      console.log('ok  ', what, `(${((Date.now() - t) / 1000).toFixed(0)} s)`);
    };
  try {
    await test('two meet and walk side by side', async () => {
      await a((g) => g.go({ mode: 'foot', E: 0, N: 0, yaw: 0, v: 1.4 }));
      await b((g) => g.go({ mode: 'foot', E: 1.6, N: 0, yaw: 0, v: 1.4 }));
      for (const p of two) await until(p, (g) => g.online.on && g.online.near.length === 1, 'the other one');
      await sleep(5000);
      // both walk in step, so over there one has to be 1.6 m to the side and level; the pictures are a little late, evenly for both
      const [p, q] = await Promise.all(two.map((x) => x((g) => ({ ...g.online.near[0], me: g.S })))),
        [i, j] = [p, q].map((o) => Math.hypot(o.E - o.me.E, o.N - o.me.N));
      assert(Math.abs(i - 1.6) < 0.6 && Math.abs(j - 1.6) < 0.6, `${i.toFixed(2)} and ${j.toFixed(2)} m apart instead of 1.6`);
      console.log('      seen', i.toFixed(2), 'and', j.toFixed(2), 'm away, really 1.60');
      assert((await a((g) => g.led)) > 0, 'nobody is drawn');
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
      await until(b, (g) => g.play.mode === 'ride', 'the seat');
      await a((g) => g.go({ v: 12 }));
      await sleep(4000);
      const d = await b((g) => Math.hypot(g.play.me.vx, g.play.me.vz));
      assert(d > 8, 'the guest does not move: ' + d);
      await a((g) => g.go({ v: 0 }));
      await sleep(1500);
      await b((g) => g.play.enter('foot', {}));
      await until(a, (g) => g.online.near[0]?.vehicle === null, 'the guest out again');
    });
    await test('a race to the marker', async () => {
      await a((g) => ((g.S.v = 0), g.go({ mode: 'drive', id: 'tuktuk', v: 0 })));
      await b((g) => g.go({ mode: 'drive', id: 'motorbike', v: 0 }));
      await a((g) => (g.hud.way.goal = { E: g.S.E, N: g.S.N + 260 }));
      await sleep(1500);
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
      for (const p of two) await until(p, (g) => g.online.near[0]?.friend, 'the friend');
      await b((g) => g.online.visit(g.online.near[0].id));
      assert(await b((g) => Math.hypot(g.play.me.x - g.online.near[0].E, g.play.me.z + g.online.near[0].N) < 20 || g.play.mode === 'foot')); // prettier-ignore
    });
    console.log('bytes', await a((g) => g.online.traffic));
  } catch (e) {
    console.log('FAIL', e.message);
    process.exit(1);
  }
  process.exit(0);
}

// ---- one player ----
registerHooks({
  resolve: (s, c, next) => (s === 'three' ? next(root + 'lib/three.module.min.js', c) : next(s, c)),
});
const { i } = workerData,
  box = () => ((m) => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }))(new Map()), // prettier-ignore
  ears = {},
  on = (e, f) => (ears[e] ??= []).push(f);
const set = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
set('location', { search: '?online=8791', hostname: 'localhost', origin: 'http://localhost:8800', pathname: '/', hash: '' });
set('document', { hidden: false, baseURI: 'http://localhost:8800/',  addEventListener: on, createElement: () => ({ style: {}, getContext: () => null }), querySelector: () => null, body: {} }); // prettier-ignore
set('window', globalThis);
set('matchMedia', () => ({ matches: false, addEventListener() {} }));
set('addEventListener', on);
set('history', { replaceState: (_, __, u) => (location.hash = u.includes('#') ? u.slice(u.indexOf('#')) : '') });
set('localStorage', box());
set('sessionStorage', box());
const Plain = globalThis.WebSocket;
set('WebSocket', class extends Plain { constructor(u) { super(u, { headers: { origin: 'http://localhost:8800' } }); } }); // prettier-ignore
const THREE = await import(root + 'lib/three.module.min.js'),
  E = await import('../js/engine.js'),
  { play } = await import('../js/play/index.js'),
  { hooks } = await import('../js/hooks.js'),
  { O } = await import('../js/land/frame.js'),
  { index, place } = { index: await import('../js/play/online/index.js'), ...(await import('../js/play/online/others.js')) },
  { hud } = await import('../js/play/hud/index.js').catch(
    (e) => (console.log('no hud here:', e.message.slice(0, 100)), { hud: {} }),
  );
const S = { mode: 'foot', E: 0, N: 0, yaw: 0, v: 0, id: 'tuktuk' },
  M = new THREE.Matrix4(),
  strays = [],
  G = { S, play, hooks, hud, led: 0, hints: [], heard: [], uses: [], hash: () => ears.hashchange?.forEach((f) => f()) };
for (const m of ['foot', 'drive']) play.mode_(m, { start: (how = {}) => (S.mode = m) && how.x !== undefined && Object.assign(S, { E: how.x + O.x, N: -how.z - O.z }) }); // prettier-ignore
const use = play.use;
play.use = (n, f) => (G.uses.push(f), use?.call(play, n, f));
const tell = play.tell;
play.tell = (what, ...a) => (what === 'hint' ? G.hints.push(a[0].en) : G.heard.push([what]), tell.call(play, what, ...a));
G.offers = () => G.uses.map((f) => f(play.me, 3));
G.shown = () => {
  let s = '';
  for (const f of strays) f((k, d, x, y, z) => (s += `${k} at ${Math.sqrt(d).toFixed(1)} m `), E.camera?.position ?? new THREE.Vector3()); // prettier-ignore
  return s;
};
G.go = (o) => {
  Object.assign(S, o);
  if (play.mode !== S.mode) play.enter(S.mode, {});
};
const camera = new THREE.PerspectiveCamera();
G.online = await index.init({
  E: { ...E, camera },
  C: { t: new THREE.Vector3(), d: 10 },
  Tr: { strays, sim: { cars: [] }, parked: new Map() },
  mods: { people: { lead: () => G.led++, outfitOf: () => 0, strideOf: () => 1.4 }, bird: null },
});
let last = performance.now();
setInterval(() => {
  const t = performance.now(),
    dt = Math.min(0.1, (t - last) / 1000),
    { me } = play;
  last = t;
  if (play.mode === 'ride') play.step(dt);
  else {
    S.E += Math.sin(S.yaw) * S.v * dt;
    S.N += Math.cos(S.yaw) * S.v * dt;
    Object.assign(me, { x: S.E - O.x, y: 0, z: -S.N - O.z, yaw: S.yaw, vx: Math.sin(S.yaw) * S.v, vy: 0, vz: -Math.cos(S.yaw) * S.v }); // prettier-ignore
    if (play.mode === 'drive') {
      place(M, me.x, me.y, me.z, S.yaw, 0, 0);
      play.ride = { id: S.id, matrix: M.elements, speed: S.v, colour: 0xc02020, look: [0, 0] };
    } else play.ride = null;
  }
  camera.position.set(me.x, me.y + 2, me.z + 5);
  index.update(dt);
}, 16);
parentPort.on('message', async ({ id, f, a }) => {
  try {
    const r = await (0, eval)(`(${f})`)(G, ...a);
    parentPort.postMessage({ id, ok: r === undefined ? null : JSON.parse(JSON.stringify(r) ?? 'null') });
  } catch (e) {
    parentPort.postMessage({ id, bad: e.stack.slice(0, 500) });
  }
});
