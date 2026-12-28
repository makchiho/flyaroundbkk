// The game in a browser that stays open, so that a story can be watched without waiting for the city each time.
// [CO=chiangrai] says whose checkout, else that of missions
//   node tools/dev/missions/live.cjs open [--w 768 --h 432] [--full] [--port 8810] ["&w=rain"]    in the background; says "up"
//   node tools/dev/missions/live.cjs js "code"          runs it in the page (async; B, play, solid, T, story in reach), prints what it returns
//   node tools/dev/missions/live.cjs shot /abs/out.png [n]     a picture of the page with its interface, n frames smoothed
//   node tools/dev/missions/live.cjs run SECONDS "until"       plays on until the expression holds, in game seconds
//   node tools/dev/missions/live.cjs story bkk/sit /abs/prefix [--every 4] [--from 3] [--to 9] [--pick 1] [--keys] [--slow 60]
//                                              the robot plays it; a picture at every step, every line of a scene and every so many seconds
//   node tools/dev/missions/live.cjs act /abs/prefix "+KeyW 3 @ +KeyD .4 -KeyD 2 @ .KeyE 1 -KeyW"
//                                              with real keys: + down, - up, . one press, a number: game seconds, @ a picture, tap:x,y  hold:x,y,X,Y (a thumb
//                                              that stays, +/-) free  (--phone when it was opened: a touch screen)
//   node tools/dev/missions/live.cjs stack            where the page is stuck, when it does not answer
//   node tools/dev/missions/live.cjs key KeyW+ShiftLeft 3     real keys, held for 3 s of the game (0: a short press); the hands of the robot rest
//   node tools/dev/missions/live.cjs touch 0.2,0.8>0.2,0.6 3 [more fingers]   real fingers on a phone, in shares of the screen: laid down at the first point, slid to the
//                                              second, held for 3 s, lifted. 0: a tap
//   node tools/dev/missions/live.cjs resume east/champion 6 [seconds]    takes a story up again at a step, as after a reload (open a fresh page for each), at the pace of the
//                                              clock on the wall; prints what changes: step, mode, line, whether everybody of the scene is there
//   node tools/dev/missions/live.cjs close
// open --co NAME: which checkout under the page server (missions); --phone: an iPhone 14, with touch
const http = require('http'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { w: 768, h: 432, port: 8810 },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (k === '--full' || k === '--ui' || k === '--phone' || k === '--keys') o[k.slice(2)] = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else rest.push(k);
}
if (what !== 'open') {
  const q = http.request({ port: o.port, method: 'POST' }, (r) => {
    let s = '';
    r.on('data', (d) => (s += d));
    r.on('end', () => console.log(s));
  });
  q.on('error', (e) => console.log('no page open:', e.message));
  q.end(JSON.stringify({ what, rest, o }));
} else open();

async function open() {
  const { chromium, devices } = require('playwright'),
    t0 = Date.now(),
    said = [],
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    { defaultBrowserType, ...iphone } = devices['iPhone 14'],
    p = await b.newPage(o.phone ? { ...iphone, deviceScaleFactor: 1 } : { viewport: { width: +o.w, height: +o.h } });
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) said.push(m.type() + ' ' + m.text().replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1').slice(0, 500)); // prettier-ignore
  });
  await p.goto(
    `http://localhost:8800/${o.co ?? process.env.CO ?? 'missions'}/index.html?still&hud&n=1${o.full ? '' : '&lite'}${rest[0] ?? ''}&at=100.5123,13.7435,160,0,25`,
  );
  await p.waitForFunction(() => document.title === 'ready');
  await p.evaluate(async () => {
    const imp = (f) => import(new URL(f, document.baseURI).href),
      { play, walk, solid, camera } = await imp('js/play/index.js'),
      { updateMods } = await imp('js/mods.js'),
      { E, C, Tr } = B,
      hand = { move: [0, 0], look: [0, 0] },
      T = { t: 0, hand };
    Object.assign(window, { play, walk, solid, camera, T });
    T.eyes = play.read; // what the page itself makes of keys and fingers
    const real = play.read;
    T.robot = play.read = (dt) => {
      if (T.real) return real?.(dt);
      // the robot at a keyboard: what it wants becomes keys that are down or up, short taps for a little steering
      if (T.keys) {
        const st = hand.steer ?? hand.move[0], up = hand.gas ?? Math.max(0, hand.move[1]), down = hand.back ?? Math.max(0, -hand.move[1]); // prettier-ignore
        T.sum = Math.max(-0.12, Math.min(0.12, (T.sum ?? 0) + dt * (st - (T.on?.KeyD ? 1 : 0) + (T.on?.KeyA ? 1 : 0))));
        const last = T.on ?? {}, on = { KeyW: up > 0.12, KeyS: down > 0.2, KeyD: T.sum > (last.KeyD ? 0 : 0.05), KeyA: T.sum < (last.KeyA ? 0 : -0.05), KeyE: !!hand.use, ShiftLeft: !!hand.run }; // prettier-ignore
        for (const k in on)
          if (!!on[k] !== !!last[k]) dispatchEvent(new KeyboardEvent(on[k] ? 'keydown' : 'keyup', { code: k, key: k.at(-1).toLowerCase(), bubbles: true })); // prettier-ignore
        T.on = on;
        return real?.(dt);
      }
      const i = play.input;
      for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
      i.move = [...hand.move];
      i.look = [...hand.look];
      i.steer = hand.steer ?? hand.move[0];
      i.gas = hand.gas ?? Math.max(0, hand.move[1]);
      i.back = hand.back ?? Math.max(0, -hand.move[1]);
      i.kind = 'keys';
    };
    T.step = (dt) => {
      updateMods(dt, E.camera.position);
      C.update(dt);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
      E.camera.updateMatrixWorld();
      T.t += dt;
    };
    T.run = async (sec, until = 'false', dt = 1 / 30) => {
      const f = new Function('return ' + until),
        n = Math.round(sec / dt);
      let k = 0;
      for (; k < n && !f(); k++) {
        T.step(dt);
        if (k % 6 === 5) await new Promise((r) => setTimeout(r, E.stat.want > 3 ? 20 : 0));
      }
      return k * dt;
    };
    T.draw = async (n = 5) => {
      for (let k = 0; k < 40 && (E.stat.want || !E.idle()); k++) {
        updateMods(0, E.camera.position);
        E.stream(E.camera.position, C.t);
        await new Promise((r) => setTimeout(r, 25));
      }
      for (let k = 0; k < Math.min(n, 3); k++) {
        updateMods(k ? 0 : 0.0001, E.camera.position);
        C.update(0); // as the game does: in a scene nobody fades for standing before the player
        E.frame(k ? 0 : 0.016, C.t, C.d);
      }
      // the light through a row of doors goes out unless it is asked for before every picture
      for (let k = 3; k < n; k++) (updateMods(0, E.camera.position), C.update(0), E.frame(0, C.t, C.d));
      return { calls: E.stat.calls, tris: E.stat.tris };
    };
    await imp('tools/dev/missions/auto.js');
    window.story = B.mods.missions.story;
    // a still bakes the whole sky for every step of the clock, thirteen seconds each: here the hour jumps
    const { W } = await imp('js/play/missions/world.js');
    const clock = W.clock; // with its own correction: the stories mean the sun of the day and the place
    W.clock = (h) => clock(h, 0);
    document.body.classList.replace('clean', 'rest'); // as after a few seconds without a hand on the mouse
  });
  const js = (c) => p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), c),
    shot = async (f, n = 5) => {
      const c = await p.evaluate((n) => T.draw(n), +n);
      await p.screenshot({ path: f });
      return c;
    },
    say = () => p.evaluate(() => { const r = story.run, u = r?.ui; return r ? { i: r.i, do: r.step_?.do, over: r.over, goal: u.goal?.[1], line: u.line && `${u.line.who}: ${u.line.en}`, n: u.line?.n, ask: !!u.ask, wide: u.wide, title: !!u.title } : null; }); // prettier-ignore
  const DO = {
    js: ([c]) => js(c),
    shot: ([f, n]) => shot(f, n),
    run: ([s, u]) => p.evaluate(([s, u]) => T.run(s, u), [+s, u || 'false']),
    resume: ([id, i, sec]) =>
      p.evaluate(
        async ([id, i, sec]) => {
          story.quit();
          story.book.open = () => true;
          story.book.s.at = { id, i, v: {}, a: [], t: 0, r: 0 };
          story.start(id);
          const out = [],
            t0 = performance.now();
          for (let t = 0, last = ''; t < sec && story.run; t += 1 / 30) {
            T.step(1 / 30);
            await new Promise((r) => setTimeout(r, Math.max(0, t * 1000 - (performance.now() - t0))));
            const r = story.run,
              cast = Object.keys(r?.step_?.spec?.cast ?? {}),
              k = r && [r.i, play.mode, r.ui.line?.n ?? '-', cast.filter((c) => !r.W.where(c)?.api?.person).join('+') || 'all there'].join(' '); // prettier-ignore
            if (k && k !== last) out.push(t.toFixed(1) + ': ' + (last = k));
          }
          return out.join('\n');
        },
        [id, +i, +(sec ?? 30)],
      ),
    async story([id, pre], q) {
      await js('play.read = T.robot');
      const every = +(q.every ?? 6),
        out = [],
        end = Date.now() + 1000 * (q.real ?? 100);
      if (id !== '-') {
        await p.evaluate(({ id, pick, from, keys, slow }) => { if (id === 'bkk/sit') play.enter('fly', { auto: true, fresh: true }); if (T.plain) T.step = T.plain; T.shown = 0; T.keys = !!keys; T.real = false; auto(from ? null : id, { pick, slow }); if (from) { B.mods.bird.steer?.(); story.quit(); story.book.open = () => true; story.book.s.at = { id, i: from, v: {}, a: [], t: 0, r: 0 }; story.start(id); } }, { id, pick: +(q.pick ?? 0), from: +(q.from ?? 0), keys: q.keys, slow: +(q.slow ?? 40) }); // prettier-ignore
        DO.k = 0;
      }
      for (;;) {
        // on to the next thing worth a picture
        const was = JSON.stringify(await say()).replace(/"goal.*?,/, '');
        await p.evaluate(
          async ([every]) => {
            const key = () => { const r = story.run, u = r?.ui; return [r?.i, u?.wide ? u.line?.n : 0, r?.over, !!u?.ask, !!u?.again].join(); }, k = key(); // prettier-ignore
            let t = 0;
            while (t < every && key() === k) t += await T.run(0.2);
            await T.run(1.1);
          },
          [every],
        );
        const s = await say(),
          f = `${pre}-${String(DO.k++).padStart(2, '0')}.png`;
        const c = await shot(f, q.n ?? 1);
        out.push(`${f.split('/').at(-1)} ${JSON.stringify(s)} ${play_(await js('return [play.mode, T.t.toFixed(1)]'))} ${c.calls} calls ${(c.tris / 1e6).toFixed(1)}M`); // prettier-ignore
        if (!s || s.over || (q.to && s.i > +q.to) || Date.now() > end) break;
      }
      out.push(...(await js('const l = AUTO.log.slice(T.shown); T.shown = AUTO.log.length; return l')));
      return out.join('\n');
    },
    async key([keys, sec = 0]) {
      const l = keys.split('+');
      await js('play.read = T.eyes; if (T.plain) T.step = T.plain');
      for (const k of l) await p.keyboard.down(k);
      await js(`await T.run(${Math.max(+sec, 0.1)})`);
      for (const k of l.reverse()) await p.keyboard.up(k);
      await js('await T.run(0.1)');
      return JSON.stringify(await say());
    },
    async touch([way, sec = 0, ...more]) {
      const v = p.viewportSize(),
        F = [way, ...more].map((w) => w.split('>').map((q) => q.split(',').map(Number))),
        at = (k) => F.map((f, id) => ({ id, x: (f[k] ?? f[0])[0] * v.width, y: (f[k] ?? f[0])[1] * v.height })),
        send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await js('play.read = T.eyes; if (T.plain) T.step = T.plain');
      await send('touchStart', at(0));
      await js('await T.run(0.07)');
      if (F.some((f) => f[1])) await send('touchMove', at(1));
      await js(`await T.run(${Math.max(+sec, 0.07)})`);
      await send('touchEnd', []);
      await js('await T.run(0.1)');
      return JSON.stringify(await say());
    },
    async act([pre, script]) {
      await js('T.real = true; if (T.plain) T.step = T.plain');
      const out = [], touch = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l }); // prettier-ignore
      for (const w of script.trim().split(/\s+/)) {
        if (w === '@') {
          const f = `${pre}-${String((DO.n = (DO.n ?? 0) + 1)).padStart(3, '0')}.png`;
          await shot(f, 3);
          out.push(`${f.split('/').at(-1)} ${JSON.stringify(await say())} ${await js('const m = play.me; return [play.mode, T.t.toFixed(1), m.x.toFixed(1), m.y.toFixed(1), (-m.z).toFixed(1), ((m.v ?? 0) * 3.6).toFixed(0)].join(" ")')}`); // prettier-ignore
        } else if (/^[\d.]+$/.test(w)) await p.evaluate((s) => T.run(s), +w);
        else if (w.startsWith('tap:')) {
          const [x, y] = w.slice(4).split(',').map(Number);
          await p.touchscreen.tap(x, y);
        } else if (w.startsWith('hold:')) {
          const [x, y, X, Y] = w.slice(5).split(',').map(Number);
          await touch('touchStart', [{ x, y }]);
          await touch('touchMove', [{ x: X, y: Y }]);
        } else if (w === 'free') await touch('touchEnd', []);
        else if (w[0] === '+') await p.keyboard.down(w.slice(1));
        else if (w[0] === '-') await p.keyboard.up(w.slice(1));
        else if (w[0] === '.')
          (await p.keyboard.down(w.slice(1)), await p.evaluate(() => T.run(0.15)), await p.keyboard.up(w.slice(1)));
        else out.push('? ' + w);
      }
      return out.join('\n');
    },
    close: () => (setTimeout(() => b.close().then(() => process.exit(0)), 50), 'closed'),
  };
  const play_ = (v) => v.join(' ');
  // where the page is at this moment, for when it does not answer
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Debugger.enable');
  const stack = () =>
    new Promise((ok) => {
      const late = setTimeout(() => ok('nothing runs'), 8000);
      cdp.once('Debugger.paused', async (e) => {
        clearTimeout(late);
        const out = [];
        for (const f of e.callFrames.slice(0, 14))
          out.push(`${f.functionName || '-'} ${f.url.split(/\/(?=js\/|tools\/)/)[1] ?? ''}:${f.location.lineNumber + 1}`);
        const v = await cdp.send('Debugger.evaluateOnCallFrame', { callFrameId: e.callFrames[0].callFrameId, expression: 'JSON.stringify([...arguments]).slice(0,300)', silent: true }).catch(() => null); // prettier-ignore
        await cdp.send('Debugger.resume').catch(() => null);
        ok(out.join('\n') + '\n' + (v?.result?.value ?? ''));
      });
      cdp.send('Debugger.pause').catch(() => null);
    });
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        const { what, rest, o } = JSON.parse(s);
        if (what === 'stack') return void stack().then((v) => r.end(v)); // past the queue: the page may hang
        line = line.then(async () => {
          let v;
          try {
            v = await DO[what](rest, o);
            if (typeof v !== 'string') v = JSON.stringify(v) ?? '';
          } catch (e) {
            v = 'FAIL ' + e.message.slice(0, 900);
          }
          r.end(v + (said.length ? '\n!! ' + [...new Set(said.splice(0))].slice(0, 12).join('\n!! ') : ''));
        });
      });
    })
    .listen(+o.port, '127.0.0.1', () => console.log('up', ((Date.now() - t0) / 1000).toFixed(0) + 's'));
}
