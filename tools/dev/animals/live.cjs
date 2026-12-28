// The game in a browser that stays open, so that a story can be watched without waiting for the city each time.
//   node tools/dev/missions/live.cjs open [--w 768 --h 432] [--full] [--port 8810] ["&w=rain"]    in the background; says "up"
//   node tools/dev/missions/live.cjs js "code"          runs it in the page (async; B, play, solid, T, story in reach), prints what it returns
//   node tools/dev/missions/live.cjs shot /abs/out.png [n]     a picture of the page with its interface, n frames smoothed
//   node tools/dev/missions/live.cjs run SECONDS "until"       plays on until the expression holds, in game seconds
//   node tools/dev/missions/live.cjs story bkk/sit /abs/prefix [--every 4] [--from 3] [--to 9] [--pick 1]
//                                              the robot plays it; a picture at every step, every line of a scene and every so many seconds
//   node tools/dev/missions/live.cjs stack            where the page is stuck, when it does not answer
//   node tools/dev/missions/live.cjs close
const http = require('http'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { w: 768, h: 432, port: 8840 },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (k === '--full' || k === '--ui' || (k === '--phone' && a[0] !== 'tall')) o[k.slice(2)] = 1;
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
    phone = o.phone && (({ defaultBrowserType, ...q }) => q)(devices[o.phone === 'tall' ? 'iPhone 14' : 'iPhone 14 landscape']),
    p = await (
      await b.newContext(phone ? { ...phone, deviceScaleFactor: 1 } : { viewport: { width: +o.w, height: +o.h } })
    ).newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) said.push(m.type() + ' ' + m.text().replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1').slice(0, 500)); // prettier-ignore
  });
  await p.goto(
    `http://localhost:8800/animals/index.html?still&hud&n=1${o.full ? '' : '&lite'}${rest[0] ?? ''}&at=100.5123,13.7435,160,0,25`,
  );
  await p.waitForFunction(() => document.title === 'ready');
  await p.evaluate(async () => {
    const imp = (f) => import(new URL(f, document.baseURI).href),
      { play, walk, solid, camera } = await imp('js/play/index.js'),
      { updateMods } = await imp('js/mods.js'),
      { E, C, Tr } = B,
      T = { t: 0, hand: { move: [0, 0], look: [0, 0] } };
    let hand = T.hand;
    Object.assign(window, { play, walk, solid, camera, T });
    // the hands of the robot press the real keys, or put real thumbs on the glass
    const real = play.read,
      held = new Set(),
      PHONE = matchMedia('(pointer: coarse)').matches,
      canvas = document.querySelector('canvas'),
      touch = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 })), // prettier-ignore
      missing = (T.missing = {}),
      key = (code, on) => {
        if (on === held.has(code)) return;
        on ? held.add(code) : held.delete(code);
        (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true })); // prettier-ignore
      },
      // a button under the thumb: found where it can be seen, and only if nothing lies over it
      button = (name, on) => {
        const id = 'b' + name;
        if (on === held.has(id)) return;
        const e = document.querySelector(name === 'use' ? '.pads .use:not(.also)' : '.pads .p-' + name);
        const q = e?.getBoundingClientRect();
        if (!q?.width) return void (on && (missing[name + ' ' + play.mode] = (missing[name + ' ' + play.mode] || 0) + 1));
        const x = q.x + q.width / 2, y = q.y + q.height / 2, top = document.elementFromPoint(x, y); // prettier-ignore
        if (on && !e.contains(top)) return void (missing['covered ' + name + ' by ' + (top?.className || top?.tagName)] = 1);
        on ? held.add(id) : held.delete(id);
        touch(on ? top : e, on ? 'pointerdown' : 'pointerup', 20 + name.length, x, y);
      };
    let stick = false, sweep = 0; // prettier-ignore
    let beat = 0;
    play.read = (dt) => {
      beat = (beat + 1) % 12; // a key that is held asks once: whoever wants it again lets go first
      if (beat > 6) hand = { ...T.hand, use: false };
      else hand = T.hand;
      const drive = play.mode === 'drive',
        x = drive ? (hand.steer ?? hand.move[0]) : hand.move[0],
        gas = drive ? (hand.gas ?? Math.max(0, hand.move[1])) : 0,
        back = drive ? (hand.back ?? Math.max(0, -hand.move[1])) : 0,
        y = drive ? gas - back : hand.move[1];
      sweep = (sweep + 0.27) % 1; // a key is down or up: half the way is every other moment
      if (!PHONE) {
        (key('KeyD', x > 0.12 + sweep * 0.7), key('KeyA', x < -0.12 - sweep * 0.7));
        (key('KeyW', y > 0.05 + sweep * 0.5), key('KeyS', y < -0.05 - sweep * 0.5));
        (key('KeyE', !!hand.use),
          key('Space', !!(hand.jump || hand.brake)),
          key('ShiftLeft', !!hand.run),
          key('KeyH', !!hand.horn));
      } else {
        const go = Math.hypot(x, drive ? 0 : y) > 0.05,
          X = 110, Y = innerHeight - 100; // prettier-ignore
        if (go && !stick) (touch(canvas, 'pointerdown', 11, X, Y), (stick = true));
        if (go) touch(canvas, 'pointermove', 11, X + 60 * x, Y - (drive ? 0 : 60 * y));
        else if (stick) (touch(canvas, 'pointerup', 11, X, Y), (stick = false));
        (button('gas', gas > 0.05 + sweep * 0.5), button('back', back > 0.05 + sweep * 0.5));
        (button('use', !!hand.use), button('run', !!hand.run && !drive), button('jump', !!hand.jump));
      }
      real(dt);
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
        T.view?.(E.camera); // somebody else looks on: set T.view from the page to film from beside the road
        E.frame(k ? 0 : 0.016, C.t, C.d);
      }
      // the light through a row of doors goes out unless it is asked for before every picture
      for (let k = 3; k < n; k++) (updateMods(0, E.camera.position), T.view?.(E.camera), E.frame(0, C.t, C.d));
      return { calls: E.stat.calls, tris: E.stat.tris };
    };
    await imp('tools/dev/missions/auto.js');
    window.story = B.mods.missions.story;
    // a still bakes the whole sky for every step of the clock, thirteen seconds each: here the hour jumps
    const { W } = await imp('js/play/missions/world.js');
    W.clock = (h) => E.setHour(h);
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
    async story([id, pre], q) {
      const every = +(q.every ?? 6),
        out = [],
        end = Date.now() + 1000 * (q.real ?? 100);
      if (id !== '-') {
        await p.evaluate(({ id, pick, from }) => { if (id === 'bkk/sit') play.enter('fly', { auto: true, fresh: true }); if (T.plain) T.step = T.plain; T.shown = 0; auto(from ? null : id, { pick }); if (from) { B.mods.bird.steer?.(); story.quit(); story.book.open = () => true; story.book.s.at = { id, i: from, v: {}, a: [], t: 0, r: 0 }; story.start(id); } }, { id, pick: +(q.pick ?? 0), from: +(q.from ?? 0) }); // prettier-ignore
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
          out.push(`${f.functionName || '-'} ${f.url.split('/missions/')[1] ?? ''}:${f.location.lineNumber + 1}`);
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
